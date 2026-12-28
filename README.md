# Mathe Olymp — öffentliche Fassung

Lösungen zu 484 Aufgaben der deutschen Mathematik-Olympiade
(Klassenstufen 11 und 12, 48. bis 65. Olympiade), jede in drei Stufen: Hinweis,
Ansatz, vollständige Lösung.

**Die Lösungen hat eine KI geschrieben** (Claude von Anthropic, überwiegend Opus 5.5).
Sie können Fehler enthalten und sind nicht die offiziellen Musterlösungen.

**Aufgabentexte und Originalblätter sind nicht enthalten.** Jede Lösung verlinkt
das passende Blatt im offiziellen Aufgabenarchiv des Mathematik-Olympiaden e. V.
Diese Seite ist ein privates Projekt ohne Verbindung zum Verein.

## Öffnen

`index.html` doppelklicken genügt. Mit lokalem Server (dann stehen die Filter in
der Adresszeile):

```bash
python -m http.server 8142
```

## Aufbau

| Pfad | Inhalt |
|------|--------|
| `index.html`, `aufgaben.html`, `aufgabe.html` | Start, Sammlung mit Filtern, einzelne Lösung |
| `arbeiten.html` | Links zu allen 149 offiziellen Aufgabenblättern |
| `runden.html`, `ueber.html` | Wettbewerb, Projekt, Rechte und Quellen |
| `impressum.html`, `datenschutz.html` | Rechtsseiten; Angaben eintragen, siehe unten |
| `data/aufgaben.js` | Alle Inhalte als `window.MO_DATEN`, erzeugt |
| `abb/` | Figuren zu den Lösungen, erzeugt |
| `tools/oeffentlich_bauen.py` | Erzeugt `data/` und `abb/` aus der lokalen Vollversion |
| `vendor/` | KaTeX und Latin Modern, jeweils mit Lizenztext |

## Inhalte erneuern

```bash
python tools/oeffentlich_bauen.py
```

Das Skript liest `../mathe-olympiade-web` und ändert dort nichts. Es lässt
Aufgabentexte, PDFs und Aufgabenfiguren weg und bricht mit Code 1 ab, wenn eine
Lösung zehn oder mehr Wörter am Stück aus der Aufgabe übernimmt. Neue
Lösungsfiguren vergleicht es nicht mit dem Original: Das bleibt Handarbeit
(Liste `NACHGEZEICHNET` im Skript).

## Vor dem Veröffentlichen

1. `python tools/angaben_eintragen.py` ausführen: trägt Name, Anschrift und E-Mail
   in beide Rechtsseiten ein. Gelb markierte Felder sind noch leer.
2. Der Abschnitt „Aufruf der Seite“ in `datenschutz.html` gilt für GitHub Pages.
   Bei einem anderen Hoster anpassen (Kommentar `HOSTER`).
   Der Abschnitt zur E-Mail gilt für eine Weiterleitung über addy.io an Gmail
   (Kommentar `E-MAIL-ANBIETER`).
3. Prüfen, dass keine Angabe mehr leer ist: `python tools/oeffentlich_bauen.py`
   darf „NOCH NICHT VERÖFFENTLICHEN“ nicht mehr melden.

Die Seite läuft ohne Build-Schritt auf GitHub Pages (Branch `main`, Ordner `/`).
`.nojekyll` schaltet die Jekyll-Verarbeitung ab.
