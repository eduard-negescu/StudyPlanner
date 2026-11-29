# StudyPlanner — Aplicație pentru organizarea studiului

**Pestrițu Rebeca-Alexandra și Negescu Eduard**  
Master, anul II, grupa 2IEM

StudyPlanner organizează examenele, temele și operele pentru Bac într-un program de studiu pe zile, cu intervale orare și pauze.

## Pornire

Dezarhivați proiectul într-un folder în care aveți drept de scriere. Cu Python 3.10 sau mai nou și Tkinter, deschideți un terminal în folderul StudyPlanner și rulați:

```powershell
py app.py
```

Dacă instalarea de Python folosește comanda `python`, rulați `python app.py`. Aplicația folosește biblioteca standard. Fișierul SQLite `studyplanner.db` se creează lângă `app.py`. Dacă actualizați o copie existentă, înlocuiți `app.py` și `study.py` și păstrați baza de date.

## Cum se folosește

1. În **Opere pentru Bac**, selectați operele dorite cu Ctrl sau apăsați **Selectează toate**. Introduceți un termen comun și apăsați **Adaugă selecția**. Biblioteca include exemple și durate orientative de recapitulare.
2. În **Sarcini**, ajustați durata, termenul și importanța fiecărei opere. Puteți adăuga și opere proprii, examene sau teme. Folosiți filtrele pentru a vedea sarcinile rămase ori finalizate.
3. În **Plan de studiu**, introduceți data de început, numărul de zile, ora zilnică de începere, timpul total zilnic, durata maximă a unui bloc și durata pauzei. Timpul total include și pauzele, iar ultimele blocuri pot fi mai scurte pentru a încăpea.
4. Apăsați **Generează planul**. Tabelul afișează pentru fiecare zi minutele de studiu și de pauză, intervalele orare și sarcina alocată fiecărui bloc. La final apar activitățile și minutele care rămân de programat. Blocurile programate după termen sunt marcate.
5. După ce terminați o sarcină, marcați-o ca finalizată și generați din nou planul. Pentru o sarcină parcursă parțial, editați durata la numărul de minute rămase înainte de a regenera. Sarcinile se păstrează în SQLite, iar programul se recalculează din ele și din parametrii sesiunii.

## Algoritmul Greedy

La începutul fiecărei zile, aplicația recalculează scorul sarcinilor nefinalizate care mai au minute de programat.

```text
scor = 4 × importanță + 30 / (1 + max(0, zile_până_la_termen))
                     + 30 / (30 + durată_estimată)
```

Importanța are valori de la 1 la 3. La egalitate, departajarea folosește termenul, durata, identificatorul și titlul, în această ordine. Algoritmul alocă următorul bloc sarcinii cu prioritatea cea mai mare. Între blocuri adaugă pauza configurată dacă mai rămâne timp pentru studiu. Dacă o sarcină nu încape în ziua curentă, minutele rămase intră în calculul zilei următoare. Ponderile sunt alese pentru proiect. Programul este orientativ și nu garantează încadrarea tuturor sarcinilor în termene.

Pentru `D` zile, maximum `N` sarcini candidate și `B` blocuri rezultate, complexitatea în timp este `O(D × N log N + B + D)`, iar spațiul este `O(N + D + B)`.

## Scenariu pentru demonstrație

Adăugați din bibliotecă opera **Ion** (120 min). Alegeți două zile, ora 16:00, 90 min pe zi, blocuri de 25 min și pauze de 5 min.

| Ziua | Program | Total |
|---|---|---|
| 1 | 16:00–16:25 Ion, 16:25–16:30 pauză, 16:30–16:55 Ion, 16:55–17:00 pauză, 17:00–17:25 Ion | 75 min studiu, 10 min pauză |
| 2 | 16:00–16:25 Ion, 16:25–16:30 pauză, 16:30–16:50 Ion | 45 min studiu, 5 min pauză |

## Structura proiectului

- `app.py` conține interfața Tkinter.
- `study.py` conține modelul de date, algoritmul Greedy și operațiile SQLite.
- Tabela `tasks` stochează sarcinile, iar `bac_works` stochează biblioteca de opere.
