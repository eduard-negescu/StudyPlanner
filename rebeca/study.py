from dataclasses import dataclass
from datetime import date, timedelta
from fractions import Fraction
import sqlite3
from contextlib import closing

KINDS = ("Examen", "Temă", "Altă activitate", "Operă pentru Bac")
IMPORTANCE = ("Scăzută", "Medie", "Ridicată")
BAC_WORKS = (
    ("Amintiri din copilărie", "Ion Creangă", 75),
    ("Baltagul", "Mihail Sadoveanu", 100),
    ("Enigma Otiliei", "George Călinescu", 100),
    ("Eu nu strivesc corola de minuni a lumii", "Lucian Blaga", 60),
    ("Ion", "Liviu Rebreanu", 120),
    ("Luceafărul", "Mihai Eminescu", 90),
    ("Moara cu noroc", "Ioan Slavici", 90),
    ("Moromeții", "Marin Preda", 100),
    ("O scrisoare pierdută", "Ion Luca Caragiale", 90),
    ("Povestea lui Harap-Alb", "Ion Creangă", 90),
    ("Plumb", "George Bacovia", 60),
    ("Riga Crypto și lapona Enigel", "Ion Barbu", 75),
    ("Testament", "Tudor Arghezi", 70),
    ("Ultima noapte de dragoste, întâia noapte de război", "Camil Petrescu", 110),
)


@dataclass(frozen=True)
class Task:
    id: int | None
    title: str
    kind: str
    due: date
    importance: int
    minutes: int
    done: bool = False

    def __post_init__(self):
        if not self.title.strip():
            raise ValueError("Introdu un titlu.")
        if self.kind not in KINDS or self.importance not in (1, 2, 3):
            raise ValueError("Alege tipul și importanța.")
        if not 1 <= self.minutes <= 10080:
            raise ValueError("Durata trebuie să fie între 1 și 10 080 de minute.")


def priority(task, today):
    days = (task.due - today).days
    return 4 * task.importance + Fraction(30, 1 + max(0, days)) + Fraction(30, 30 + task.minutes)


@dataclass(frozen=True)
class Block:
    start: int
    minutes: int
    task: Task | None = None


@dataclass(frozen=True)
class StudyDay:
    day: date
    blocks: tuple[Block, ...]


def make_schedule(tasks, start, days, start_minute, daily_minutes, block_minutes, break_minutes):
    if not 1 <= days <= 31:
        raise ValueError("Alege între 1 și 31 de zile.")
    if not 0 <= start_minute < 1440 or not 1 <= daily_minutes <= 1440 - start_minute:
        raise ValueError("Bugetul zilnic trebuie să fie pozitiv, iar sesiunea să se termine până la miezul nopții.")
    if not 1 <= block_minutes <= 240 or not 0 <= break_minutes <= 120:
        raise ValueError("Un bloc poate avea 1–240 min, iar o pauză 0–120 min.")
    if (date.max - start).days < days - 1:
        raise ValueError("Intervalul depășește ultima dată acceptată.")

    pending = {task: task.minutes for task in tasks if not task.done}
    schedule = []
    for offset in range(days):
        day = start + timedelta(days=offset)
        ordered = sorted(pending, key=lambda task: (
            -priority(task, day), task.due, task.minutes, task.id or 0, task.title
        ))
        blocks = []
        cursor = start_minute
        end = start_minute + daily_minutes
        for task in ordered:
            while pending[task]:
                pause = break_minutes if blocks else 0
                duration = min(block_minutes, pending[task], end - cursor - pause)
                if duration <= 0:
                    break
                if pause:
                    blocks.append(Block(cursor, pause))
                    cursor += pause
                blocks.append(Block(cursor, duration, task))
                cursor += duration
                pending[task] -= duration
            if pending[task] == 0:
                del pending[task]
            if cursor + break_minutes >= end:
                break
        schedule.append(StudyDay(day, tuple(blocks)))
    return schedule, list(pending.items())


class Repository:
    def __init__(self, path):
        self.path = path
        with closing(sqlite3.connect(self.path)) as connection, connection:
            connection.execute("""CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL,
                due TEXT NOT NULL, importance INTEGER NOT NULL CHECK (importance BETWEEN 1 AND 3),
                minutes INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 10080),
                done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1))
            )""")
            connection.execute("""CREATE TABLE IF NOT EXISTS bac_works (
                title TEXT PRIMARY KEY, author TEXT NOT NULL, minutes INTEGER NOT NULL
            )""")
            connection.executemany(
                "INSERT OR IGNORE INTO bac_works(title, author, minutes) VALUES (?, ?, ?)", BAC_WORKS
            )

    def catalog(self):
        with closing(sqlite3.connect(self.path)) as connection:
            return connection.execute("SELECT title, author, minutes FROM bac_works ORDER BY title").fetchall()

    def import_works(self, titles, due):
        with closing(sqlite3.connect(self.path)) as connection, connection:
            count = 0
            for title in titles:
                count += connection.execute(
                    """INSERT INTO tasks(title, kind, due, importance, minutes)
                       SELECT title, ?, ?, 2, minutes FROM bac_works WHERE title=?
                       AND NOT EXISTS (SELECT 1 FROM tasks WHERE title=? AND kind=?)""",
                    (KINDS[-1], due.isoformat(), title, title, KINDS[-1])
                ).rowcount
            return count

    def write(self, sql, params=()):
        with closing(sqlite3.connect(self.path)) as connection, connection:
            return connection.execute(sql, params).lastrowid

    def all(self):
        with closing(sqlite3.connect(self.path)) as connection:
            rows = connection.execute(
                "SELECT id, title, kind, due, importance, minutes, done FROM tasks ORDER BY due, id"
            ).fetchall()
        return [Task(i, title, kind, date.fromisoformat(due), importance, minutes, bool(done))
                for i, title, kind, due, importance, minutes, done in rows]

    def save(self, task):
        values = (task.title.strip(), task.kind, task.due.isoformat(), task.importance, task.minutes)
        if task.id is None:
            return self.write(
                "INSERT INTO tasks(title, kind, due, importance, minutes) VALUES (?, ?, ?, ?, ?)", values
            )
        self.write("UPDATE tasks SET title=?, kind=?, due=?, importance=?, minutes=? WHERE id=?",
                   (*values, task.id))
        return task.id

    def toggle(self, task_id):
        self.write("UPDATE tasks SET done=1-done WHERE id=?", (task_id,))

    def delete(self, task_id):
        self.write("DELETE FROM tasks WHERE id=?", (task_id,))
