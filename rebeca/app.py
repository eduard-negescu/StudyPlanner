import tkinter as tk
from tkinter import ttk, messagebox
from datetime import date, time, timedelta
from pathlib import Path
import sqlite3

from study import KINDS, IMPORTANCE, Repository, Task, make_schedule

BACKGROUND = "#f2f4fb"
SURFACE = "#ffffff"
INK = "#202449"
MUTED = "#565f83"
BORDER = "#dbe1f1"
ACCENT = "#5545c6"


class StudyPlanner:
    def __init__(self, root, repo):
        self.root, self.repo = root, repo
        self.edit_id = None
        root.title("StudyPlanner")
        root.geometry("1060x760")
        root.minsize(790, 640)
        root.configure(bg=BACKGROUND)
        self.configure_styles(root)

        header = tk.Frame(root, bg=INK, padx=26, pady=19)
        header.pack(fill="x")
        mark = tk.Label(header, text="SP", bg="#7161dc", fg="white", width=4,
                        font=("Segoe UI", 14, "bold"), pady=7)
        mark.pack(side="left", padx=(0, 15))
        heading = tk.Frame(header, bg=INK)
        heading.pack(side="left")
        tk.Label(heading, text="StudyPlanner", font=("Segoe UI", 26, "bold"),
                 bg=INK, fg="white").pack(anchor="w")
        tk.Label(heading, text="Organizează examenele, temele și timpul de studiu",
                 font=("Segoe UI", 10), bg=INK, fg="#dce0ff").pack(anchor="w")
        tk.Frame(root, height=4, bg="#8272ed").pack(fill="x")

        tabs = ttk.Notebook(root)
        tabs.pack(fill="both", expand=True, padx=20, pady=(16, 8))
        task_tab = ttk.Frame(tabs, padding=12)
        plan_tab = ttk.Frame(tabs, padding=12)
        catalog_tab = ttk.Frame(tabs, padding=12)
        tabs.add(task_tab, text="Sarcini")
        tabs.add(catalog_tab, text="Opere pentru Bac")
        tabs.add(plan_tab, text="Plan de studiu")
        self.status = tk.StringVar()
        ttk.Label(root, textvariable=self.status, style="Muted.TLabel").pack(
            anchor="w", padx=24, pady=(0, 13)
        )
        self.tabs = tabs
        self.task_tab = task_tab
        self.build_tasks(task_tab)
        self.build_catalog(catalog_tab)
        self.build_plan(plan_tab)
        self.refresh()
        self.title_entry.focus_set()

    @staticmethod
    def configure_styles(root):
        style = ttk.Style(root)
        style.theme_use("clam")
        style.configure(".", font=("Segoe UI", 10), foreground=INK, background=BACKGROUND)
        style.configure("Muted.TLabel", foreground=MUTED)
        style.configure("Card.TFrame", background=SURFACE)
        style.configure("Card.TLabel", background=SURFACE, foreground=MUTED)
        style.configure("TLabelframe", background=SURFACE, bordercolor=BORDER, relief="solid")
        style.configure("TLabelframe.Label", background=SURFACE, foreground=INK,
                        font=("Segoe UI", 11, "bold"))
        style.configure("TNotebook", background=BACKGROUND, borderwidth=0, tabmargins=(0, 0, 0, 0))
        style.configure("TNotebook.Tab", background="#e7eafa", foreground=MUTED,
                        borderwidth=0, padding=(20, 10), font=("Segoe UI", 10, "bold"))
        style.map("TNotebook.Tab", background=[("selected", ACCENT), ("active", "#dddafa")],
                  foreground=[("selected", "white")], expand=[("selected", (0, 0, 0, 0))])

        style.configure("TEntry", fieldbackground=SURFACE, bordercolor=BORDER, lightcolor=BORDER,
                        darkcolor=BORDER, padding=(8, 5), insertcolor=INK)
        style.map("TEntry", bordercolor=[("focus", ACCENT)], lightcolor=[("focus", ACCENT)],
                  darkcolor=[("focus", ACCENT)])
        style.configure("TCombobox", padding=(7, 5), bordercolor=BORDER, arrowcolor=ACCENT,
                        lightcolor=BORDER, darkcolor=BORDER)
        style.map("TCombobox", fieldbackground=[("readonly", SURFACE)],
                  selectbackground=[("readonly", SURFACE)], selectforeground=[("readonly", INK)],
                  background=[("readonly", "#ece9ff")], bordercolor=[("focus", ACCENT)])
        root.option_add("*TCombobox*Listbox.font", ("Segoe UI", 10))
        root.option_add("*TCombobox*Listbox.selectBackground", ACCENT)
        root.option_add("*TCombobox*Listbox.selectForeground", SURFACE)

        buttons = (
            ("Accent", ACCENT, "white", "#4939ab", "#3d308e"),
            ("Edit", "#e9e6ff", "#4634a0", "#dcd5ff", "#cec3ff"),
            ("Success", "#dff5eb", "#14634d", "#c7eddd", "#afe3cf"),
            ("Danger", "#fce7ed", "#a32d4a", "#f9d5e0", "#f6c4d4"),
            ("Neutral", "#e9edf8", INK, "#dce2f3", "#ccd6ed"),
        )
        for name, background, foreground, hover, pressed in buttons:
            name += ".TButton"
            style.configure(name, background=background, foreground=foreground, borderwidth=1,
                            lightcolor=background, darkcolor=background, bordercolor=background,
                            focuscolor=foreground, focusthickness=1, padding=(12, 7),
                            font=("Segoe UI", 10, "bold"))
            style.map(name, background=[("pressed", pressed), ("active", hover)])

        style.configure("Treeview", background=SURFACE, fieldbackground=SURFACE, rowheight=34,
                        bordercolor=BORDER, lightcolor=BORDER, darkcolor=BORDER)
        style.map("Treeview", background=[("selected", "#ded8ff")],
                  foreground=[("selected", "#302566")])
        style.configure("Treeview.Heading", background="#e9edfb", foreground=INK,
                        bordercolor="#e9edfb", lightcolor="#e9edfb", darkcolor="#e9edfb",
                        padding=(7, 8), font=("Segoe UI", 10, "bold"))
        style.map("Treeview.Heading", background=[("active", "#e9edfb")])
        for direction in ("Vertical", "Horizontal"):
            style.configure(f"{direction}.TScrollbar", arrowsize=12, troughcolor=BACKGROUND,
                            background="#d4d9ee", bordercolor=BACKGROUND, lightcolor="#d4d9ee",
                            darkcolor="#d4d9ee", arrowcolor=MUTED)

    @staticmethod
    def table(parent, columns):
        box = ttk.Frame(parent)
        box.pack(fill="both", expand=True)
        names = [key for key, _, _ in columns]
        table = ttk.Treeview(box, columns=names, show="headings", selectmode="browse")
        for key, label, width in columns:
            anchor = "w" if key in ("title", "kind", "state", "slot") else "center"
            table.heading(key, text=label, anchor=anchor)
            table.column(key, width=width, minwidth=56, stretch=key == "title", anchor=anchor)
        vertical = ttk.Scrollbar(box, orient="vertical", command=table.yview)
        horizontal = ttk.Scrollbar(box, orient="horizontal", command=table.xview)
        table.configure(yscrollcommand=vertical.set, xscrollcommand=horizontal.set)
        table.grid(row=0, column=0, sticky="nsew")
        vertical.grid(row=0, column=1, sticky="ns")
        horizontal.grid(row=1, column=0, sticky="ew")
        box.columnconfigure(0, weight=1)
        box.rowconfigure(0, weight=1)
        return table

    def build_tasks(self, parent):
        form = ttk.LabelFrame(parent, text="Sarcină nouă", padding=12)
        form.pack(fill="x", pady=(0, 12))
        self.form = form
        self.title = tk.StringVar()
        self.kind = tk.StringVar(value=KINDS[0])
        self.due = tk.StringVar(value=date.today().isoformat())
        self.importance = tk.StringVar(value=IMPORTANCE[1])
        self.minutes = tk.StringVar(value="60")
        self.title_entry = ttk.Entry(form, textvariable=self.title)
        fields = (
            ("Titlu", self.title_entry),
            ("Tip", ttk.Combobox(form, textvariable=self.kind, values=KINDS, state="readonly", width=16)),
            ("Termen (AAAA-LL-ZZ)", ttk.Entry(form, textvariable=self.due, width=17)),
            ("Importanță", ttk.Combobox(form, textvariable=self.importance, values=IMPORTANCE,
                                       state="readonly", width=12)),
            ("Durată (min)", ttk.Entry(form, textvariable=self.minutes, width=10)),
        )
        for column, (label, widget) in enumerate(fields):
            ttk.Label(form, text=label, style="Card.TLabel").grid(row=0, column=column, sticky="w", padx=(0, 8))
            widget.grid(row=1, column=column, sticky="ew", padx=(0, 8), pady=(3, 8))
        form.columnconfigure(0, weight=1)
        self.save_button = ttk.Button(form, text="Adaugă", command=self.save, style="Accent.TButton")
        self.save_button.grid(row=2, column=0, sticky="w")
        self.cancel_button = ttk.Button(form, text="Renunță la editare", command=self.reset_form,
                                        style="Neutral.TButton")
        self.cancel_button.grid(row=2, column=1, columnspan=2, sticky="w")
        self.cancel_button.grid_remove()

        actions = ttk.Frame(parent)
        actions.pack(fill="x", pady=(0, 8))
        ttk.Label(actions, text="Afișează").pack(side="left", padx=(0, 6))
        self.filter = tk.StringVar(value="Toate")
        filters = ttk.Combobox(actions, textvariable=self.filter, width=13, state="readonly",
                               values=("Toate", "Rămase", "Finalizate"))
        filters.pack(side="left", padx=(0, 14))
        filters.bind("<<ComboboxSelected>>", lambda event: self.refresh())
        for label, action, style in (("Editează", self.edit, "Edit"),
                                     ("Finalizează / redeschide", self.toggle, "Success"),
                                     ("Șterge", self.delete, "Danger")):
            ttk.Button(actions, text=label, command=action, style=f"{style}.TButton").pack(
                side="left", padx=(0, 8)
            )
        columns = (("title", "Titlu", 230), ("kind", "Tip", 135), ("due", "Termen", 105),
                   ("importance", "Importanță", 100), ("minutes", "Minute", 75), ("state", "Stare", 105))
        self.tasks = self.table(parent, columns)
        self.tasks.bind("<Double-1>", self.edit_row)
        self.tasks.tag_configure("stripe", background="#f7f8fd")
        self.tasks.tag_configure("done", background="#ecf8f2", foreground="#14634d")
        self.tasks.tag_configure("late", background="#fff0f3", foreground="#962a45")
        self.empty_tasks = tk.Label(self.tasks, bg=SURFACE, fg=MUTED, font=("Segoe UI", 11))

    def build_catalog(self, parent):
        ttk.Label(parent, text="Alege operele pe care vrei să le pregătești. Duratele sunt estimative.",
                  style="Muted.TLabel").pack(anchor="w", pady=(0, 8))
        controls = ttk.Frame(parent, padding=10, style="Card.TFrame")
        controls.pack(fill="x", pady=(0, 10))
        self.catalog_due = tk.StringVar(value=(date.today() + timedelta(days=7)).isoformat())
        ttk.Label(controls, text="Termen comun (AAAA-LL-ZZ)", style="Card.TLabel").pack(
            side="left", padx=(0, 8)
        )
        ttk.Entry(controls, textvariable=self.catalog_due, width=13).pack(side="left", padx=(0, 10))
        ttk.Button(controls, text="Adaugă selecția", command=self.add_works,
                   style="Accent.TButton").pack(side="left", padx=(0, 8))
        ttk.Button(controls, text="Selectează toate", command=self.select_all_works,
                   style="Edit.TButton").pack(side="left")
        self.catalog_message = tk.StringVar(value="Ține apăsat Ctrl pentru a alege mai multe opere.")
        ttk.Label(parent, textvariable=self.catalog_message, style="Muted.TLabel").pack(
            anchor="w", pady=(0, 8)
        )
        self.catalog = self.table(parent, (
            ("title", "Operă", 420), ("author", "Autor", 210), ("minutes", "Minute estimate", 135)
        ))
        self.catalog.configure(selectmode="extended")
        self.catalog.tag_configure("stripe", background="#f7f8fd")
        for index, work in enumerate(self.run_db(self.repo.catalog) or []):
            self.catalog.insert("", "end", values=work, tags=("stripe",) if index % 2 else ())

    def select_all_works(self):
        self.catalog.selection_set(self.catalog.get_children())

    def add_works(self):
        titles = [self.catalog.item(item, "values")[0] for item in self.catalog.selection()]
        if not titles:
            self.catalog_message.set("Selectează una sau mai multe opere din tabel.")
            return
        try:
            due = self.read_date(self.catalog_due.get())
        except ValueError:
            self.catalog_message.set("Introdu un termen valid în formatul AAAA-LL-ZZ.")
            return
        count = self.run_db(lambda: self.repo.import_works(titles, due))
        if count is None:
            return
        if not count:
            self.catalog_message.set("Operele selectate există deja în lista de sarcini.")
            return
        self.catalog_message.set(f"Opere adăugate: {count} din {len(titles)} selectate.")
        self.changed()
        self.tabs.select(self.task_tab)

    @staticmethod
    def read_date(value):
        value = value.strip()
        result = date.fromisoformat(value)
        if result.isoformat() != value:
            raise ValueError
        return result

    def build_plan(self, parent):
        controls = ttk.LabelFrame(parent, padding=10, text="Programul zilnic")
        controls.pack(fill="x", pady=(0, 10))
        self.plan_start = tk.StringVar(value=date.today().isoformat())
        self.plan_days = tk.StringVar(value="7")
        self.plan_hour = tk.StringVar(value="16:00")
        self.budget = tk.StringVar(value="120")
        self.block_minutes = tk.StringVar(value="25")
        self.break_minutes = tk.StringVar(value="5")
        fields = (
            ("Data de început", self.plan_start, 13), ("Zile", self.plan_days, 5),
            ("Ora (HH:MM)", self.plan_hour, 8), ("Total zilnic (min)", self.budget, 10),
            ("Bloc studiu (min)", self.block_minutes, 10), ("Pauză (min)", self.break_minutes, 8),
        )
        for column, (label, var, width) in enumerate(fields):
            ttk.Label(controls, text=label, style="Card.TLabel").grid(
                row=0, column=column, sticky="w", padx=(0, 8)
            )
            entry = ttk.Entry(controls, textvariable=var, width=width)
            entry.grid(row=1, column=column, sticky="ew", padx=(0, 8), pady=(3, 8))
            entry.bind("<Return>", lambda event: self.generate())
            controls.columnconfigure(column, weight=1)
        ttk.Button(controls, text="Generează planul", command=self.generate, style="Accent.TButton").grid(
            row=2, column=0, columnspan=2, sticky="w"
        )
        ttk.Label(controls, text="Totalul zilnic include studiul și pauzele.", style="Card.TLabel").grid(
            row=2, column=2, columnspan=4, sticky="w"
        )
        self.plan_summary = tk.StringVar(value="Alege perioada și generează planul.")
        tk.Label(parent, textvariable=self.plan_summary, wraplength=720, anchor="w", justify="left",
                 bg="#e9e6ff", fg="#4634a0", padx=13, pady=8, font=("Segoe UI", 10, "bold")).pack(
            fill="x", pady=(0, 8)
        )
        columns = (("slot", "Interval / zi", 165), ("title", "Activitate", 410),
                   ("minutes", "Minute", 75), ("state", "Detalii", 180))
        self.plan = self.table(parent, columns)
        self.plan.tag_configure("day", background="#e9edfb", foreground=INK,
                                font=("Segoe UI", 10, "bold"))
        self.plan.tag_configure("study", background="#ecf8f2", foreground="#14634d")
        self.plan.tag_configure("pause", background="#fff4da", foreground="#754d06")
        self.plan.tag_configure("pending", background="#fff0f3", foreground="#962a45")
        for _, var, _ in fields:
            var.trace_add("write", lambda *_: self.invalidate())

    def run_db(self, action):
        try:
            return action()
        except sqlite3.Error as error:
            messagebox.showerror("Eroare SQLite", str(error), parent=self.root)
            return None

    def refresh(self):
        tasks = self.run_db(self.repo.all)
        if tasks is None:
            return
        selection = self.tasks.selection()
        self.tasks.delete(*self.tasks.get_children())
        self.by_id = {task.id: task for task in tasks}
        today = date.today()
        visible_count = 0
        for task in tasks:
            if self.filter.get() == "Rămase" and task.done:
                continue
            if self.filter.get() == "Finalizate" and not task.done:
                continue
            state = "Finalizată" if task.done else "Rămasă"
            tag = "done" if task.done else ("stripe" if visible_count % 2 else "")
            visible_count += 1
            if not task.done and task.due < today:
                state, tag = "Întârziată", "late"
            self.tasks.insert("", "end", iid=str(task.id), tags=(tag,),
                              values=(task.title, task.kind, task.due.isoformat(),
                                      IMPORTANCE[task.importance - 1], task.minutes, state))
        if selection and self.tasks.exists(selection[0]):
            self.tasks.selection_set(selection[0])
        if visible_count:
            self.empty_tasks.place_forget()
        else:
            self.empty_tasks.configure(
                text="Adaugă prima sarcină din formular." if self.filter.get() == "Toate"
                else "Nu există sarcini pentru filtrul ales."
            )
            self.empty_tasks.place(relx=0.5, rely=0.5, anchor="center")
        completed = sum(task.done for task in tasks)
        self.status.set(f"{len(tasks) - completed} rămase  •  {completed} finalizate")

    def reset_form(self):
        self.edit_id = None
        self.title.set("")
        self.kind.set(KINDS[0])
        self.due.set(date.today().isoformat())
        self.importance.set(IMPORTANCE[1])
        self.minutes.set("60")
        self.form.configure(text="Sarcină nouă")
        self.save_button.configure(text="Adaugă")
        self.cancel_button.grid_remove()
        self.title_entry.focus_set()

    def selected(self):
        selection = self.tasks.selection()
        if selection:
            return self.by_id[int(selection[0])]
        messagebox.showinfo("Selectează o sarcină", "Alege o sarcină din listă.", parent=self.root)
        return None

    def edit_row(self, event):
        item = self.tasks.identify_row(event.y)
        if item:
            self.tasks.selection_set(item)
            self.edit()

    def edit(self):
        task = self.selected()
        if task is None:
            return
        self.edit_id = task.id
        self.title.set(task.title)
        self.kind.set(task.kind)
        self.due.set(task.due.isoformat())
        self.importance.set(IMPORTANCE[task.importance - 1])
        self.minutes.set(str(task.minutes))
        self.form.configure(text="Editează sarcina")
        self.save_button.configure(text="Salvează")
        self.cancel_button.grid()
        self.title_entry.focus_set()

    def save(self):
        try:
            due = self.read_date(self.due.get())
        except ValueError:
            messagebox.showerror("Termen invalid", "Introdu o dată validă în formatul AAAA-LL-ZZ.",
                                 parent=self.root)
            return
        try:
            minutes = int(self.minutes.get())
        except ValueError:
            messagebox.showerror("Durată invalidă", "Introdu durata ca număr întreg de minute.",
                                 parent=self.root)
            return
        try:
            task = Task(self.edit_id, self.title.get().strip(), self.kind.get(), due,
                        IMPORTANCE.index(self.importance.get()) + 1, minutes)
        except ValueError as error:
            messagebox.showerror("Date invalide", str(error), parent=self.root)
            return
        task_id = self.run_db(lambda: self.repo.save(task))
        if task_id is not None:
            self.reset_form()
            self.changed()
            if self.tasks.exists(str(task_id)):
                self.tasks.selection_set(str(task_id))
                self.tasks.see(str(task_id))

    def changed(self):
        self.refresh()
        self.invalidate()

    def toggle(self):
        task = self.selected()
        if task and self.run_db(lambda: (self.repo.toggle(task.id), True)[1]):
            self.changed()

    def delete(self):
        task = self.selected()
        if task and messagebox.askyesno("Ștergere", f"Ștergi sarcina „{task.title}”?",
                                        parent=self.root):
            if self.run_db(lambda: (self.repo.delete(task.id), True)[1]):
                if self.edit_id == task.id:
                    self.reset_form()
                self.changed()

    def invalidate(self):
        self.plan.delete(*self.plan.get_children())
        self.plan_summary.set("Apasă «Generează planul» pentru a actualiza prioritățile.")

    @staticmethod
    def clock(minutes):
        return f"{minutes // 60:02d}:{minutes % 60:02d}"

    def generate(self):
        try:
            start = self.read_date(self.plan_start.get())
            hour_text = self.plan_hour.get().strip()
            hour = time.fromisoformat(hour_text)
            if hour.strftime("%H:%M") != hour_text:
                raise ValueError
        except ValueError:
            messagebox.showerror("Dată sau oră invalidă", "Folosește AAAA-LL-ZZ pentru dată și HH:MM pentru oră.",
                                 parent=self.root)
            return
        try:
            days, daily, block, pause = (int(var.get()) for var in
                                         (self.plan_days, self.budget, self.block_minutes, self.break_minutes))
        except ValueError:
            messagebox.showerror("Valori invalide", "Introdu numere întregi pentru zile și minute.",
                                 parent=self.root)
            return
        tasks = self.run_db(self.repo.all)
        if tasks is None:
            return
        try:
            schedule, pending = make_schedule(tasks, start, days, hour.hour * 60 + hour.minute,
                                              daily, block, pause)
        except ValueError as error:
            messagebox.showerror("Program invalid", str(error), parent=self.root)
            return
        self.plan.delete(*self.plan.get_children())
        total_study = total_pause = 0
        weekdays = ("Luni", "Marți", "Miercuri", "Joi", "Vineri", "Sâmbătă", "Duminică")
        for day in schedule:
            study = sum(item.minutes for item in day.blocks if item.task is not None)
            rest = sum(item.minutes for item in day.blocks if item.task is None)
            total_study += study
            total_pause += rest
            title = f"{study} min studiu  •  {rest} min pauză" if day.blocks else "Zi fără studiu planificat"
            label = f"{weekdays[day.day.weekday()]} {day.day:%d.%m.%Y}"
            self.plan.insert("", "end", tags=("day",), values=(label, title, "", ""))
            for item in day.blocks:
                interval = f"{self.clock(item.start)}–{self.clock(item.start + item.minutes)}"
                if item.task is None:
                    self.plan.insert("", "end", tags=("pause",), values=(interval, "Pauză", item.minutes, ""))
                    continue
                detail = f"Termen {item.task.due:%d.%m.%Y}"
                if day.day > item.task.due:
                    detail = "După termen"
                self.plan.insert("", "end", tags=("study",),
                                 values=(interval, item.task.title, item.minutes, detail))
        if pending:
            self.plan.insert("", "end", tags=("day",), values=("", "Rămase de programat", "", ""))
            for task, minutes in pending:
                self.plan.insert("", "end", tags=("pending",),
                                 values=("", task.title, minutes, f"Termen {task.due:%d.%m.%Y}"))
        self.plan_summary.set(f"{total_study} min studiu  •  {total_pause} min pauză  •  "
                              f"{sum(minutes for _, minutes in pending)} min rămase de programat")


def main():
    root = tk.Tk()
    try:
        database = Path(__file__).resolve().with_name("studyplanner.db")
        StudyPlanner(root, Repository(database))
    except sqlite3.Error as error:
        messagebox.showerror("Baza de date nu a putut fi deschisă", str(error), parent=root)
        root.destroy()
        return
    root.mainloop()


if __name__ == "__main__":
    main()
