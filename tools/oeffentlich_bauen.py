"""Erzeugt data/aufgaben.js und abb/ dieser öffentlichen Fassung.

Quelle ist die lokale Vollversion ../mathe-olympiade-web. Sie wird nur gelesen.
Hierher kommen ausschließlich die eigenen Lösungen; Aufgabentexte, Original-PDFs
und nachgezeichnete Aufgabenfiguren bleiben draußen. Statt dessen kennt jede
Arbeit den Dateinamen ihres Blattes im offiziellen Archiv (Feld "blatt").

    python tools/oeffentlich_bauen.py [ORDNER DER VOLLVERSION]

Endet mit Code 1, wenn doch etwas Fremdes in die Ausgabe geraten ist.
"""

import json
import re
import shutil
import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent.parent
QUELLE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HIER.parent / "mathe-olympiade-web"

# Figuren, die in der Vollversion unter der Aufgabe stehen, auf dem Originalblatt
# aber nicht vorkommen: eigene Zeichnungen. Sie wandern an den Anfang der Lösung.
# Jede andere Aufgabenfigur wird weggelassen, auch eine künftig neu dazukommende.
EIGENE_FIGUR = set("""
651146 651246 631145 631245 621145 621245 611223 611143 611243 611145 611245
581223 571146 571246 541223 491312
""".split())

# Lösungsfiguren, die im Wesentlichen die Figur des Originalblatts wiederholen.
NACHGEZEICHNET = set("641234 621235 611235 571212 581142 581242 501343".split())

# Beweisschlüsse, die den Wortlaut der Aufgabe wiederholten, anders formuliert.
UMFORMULIERT = {
    "621223": ('Damit sind die Umkreise der Dreiecke <span class="math tex">ABS</span> und '
               '<span class="math tex">CDS</span> genau dann kongruent, wenn '
               '<span class="math tex">a=c</span> gilt.',
               'Die beiden Umkreise stimmen also genau im Fall '
               '<span class="math tex">a=c</span> in ihrer Größe überein.'),
    "491142": ('die Folge enthält mindestens eine Zahl, die größer als '
               '<span class="math tex">1</span> ist.',
               'irgendein Folgenglied übertrifft <span class="math tex">1</span>.'),
}

# Gemeinsame Arbeiten liegen im Archiv unter der höchsten Klassenstufe.
KLASSE = {"11-12": "12", "11": "11", "12": "12", "11-13": "13", "13": "13"}

TEXTFELDER = ("hinweis", "ansatz", "loesung", "ergebnis")
FIGUR = re.compile(r'<figure class="tikz-figur">.*?</figure>', re.S)
BILD = re.compile(r'abb/([^"]+)')
MAX_WORTFOLGE = 10  # so viele gleiche Wörter am Stück gelten als übernommen


def laden(pfad):
    text = re.sub(r"^\s*/\*.*?\*/", "", pfad.read_text(encoding="utf-8"), flags=re.S | re.M)
    return json.loads(text[text.index("=", text.index("window.MO_DATEN")) + 1:].strip().rstrip(";"))


def blatt(w):
    return "A%d%s%d%s.pdf" % (w["olympiade"], KLASSE[w["klassenstufe"]], w["runde"],
                              (w["tag"] or "").lower())


def woerter(html):
    html = re.sub(r'<span class="[^"]*tex">.*?</span>', " § ", html or "", flags=re.S)
    return re.findall(r"[a-zäöüß§]+", re.sub(r"<[^>]*>|&[a-z]+;", " ", html).lower())


def folgen(liste):
    n = MAX_WORTFOLGE
    return {tuple(liste[i:i + n]) for i in range(len(liste) - n + 1)
            if "§" not in liste[i:i + n] or sum(x != "§" for x in liste[i:i + n]) >= n - 2}


def aufgabe(a):
    nr = a["nummer"]
    neu = {k: v for k, v in a.items() if k not in ("aufgabenstellung", "abbildung", "pdf", "status")}
    fremde_figur = bool(a.get("abbildung")) and nr not in EIGENE_FIGUR
    if nr in NACHGEZEICHNET:
        neu["loesung"], n = FIGUR.subn("", a["loesung"])
        assert n == 1, "%s: %d Figuren statt einer" % (nr, n)
        fremde_figur = True
    if nr in EIGENE_FIGUR:
        neu["loesung"] = '<figure class="tikz-figur">%s</figure>%s' % (a["abbildung"], a["loesung"])
    if nr in UMFORMULIERT:
        alt, ersatz = UMFORMULIERT[nr]
        assert neu["loesung"].count(alt) == 1, nr
        neu["loesung"] = neu["loesung"].replace(alt, ersatz)
    if fremde_figur:
        neu["blattFigur"] = True
    return neu


def main():
    d = laden(QUELLE / "data" / "aufgaben.js")
    aufgaben = [aufgabe(a) for a in d["aufgaben"]]
    arbeiten = [{**{k: w[k] for k in ("id", "olympiade", "klassenstufe", "runde", "tag")},
                 "blatt": blatt(w)} for w in d["arbeiten"]]
    d["taxonomie"].pop("status", None)
    aus = {
        "meta": {
            "titel": "Mathe Olymp — Lösungen zur Mathematik-Olympiade",
            "stand": d["meta"]["stand"],
            "texMakros": d["meta"]["texMakros"],
            "aufgabenGesamt": len(aufgaben),
        },
        "taxonomie": d["taxonomie"],
        "arbeiten": arbeiten,
        "aufgaben": aufgaben,
    }

    # --- Schreiben -----------------------------------------------------------
    (HIER / "data").mkdir(exist_ok=True)
    (HIER / "data" / "aufgaben.js").write_text(
        "window.MO_DATEN =\n" + json.dumps(aus, ensure_ascii=False, indent=1) + ";\n",
        encoding="utf-8", newline="\n")

    gebraucht = {b for a in aufgaben for f in TEXTFELDER for b in BILD.findall(a.get(f) or "")}
    abb = HIER / "abb"
    abb.mkdir(exist_ok=True)
    for alt in abb.glob("*.svg"):
        if alt.name not in gebraucht:
            alt.unlink()
    for name in gebraucht:
        shutil.copyfile(QUELLE / "abb" / name, abb / name)

    # --- Prüfen --------------------------------------------------------------
    fehler = []
    for orig, neu in zip(d["aufgaben"], aufgaben):
        text = folgen(woerter(orig["aufgabenstellung"]))
        for feld in ("titel",) + TEXTFELDER:
            for treffer in text & folgen(woerter(neu.get(feld))):
                fehler.append("%s %s: übernommen „%s“" % (orig["nummer"], feld, " ".join(treffer)))
        for name in BILD.findall(orig.get("abbildung") or ""):
            if orig["nummer"] not in EIGENE_FIGUR and name in gebraucht:
                fehler.append("%s: Aufgabenfigur %s in der Ausgabe" % (orig["nummer"], name))
    ids = {w["id"] for w in arbeiten}
    fehler += ["%s: Arbeit %s fehlt" % (a["nummer"], a["arbeit"]) for a in aufgaben if a["arbeit"] not in ids]
    fehler += ["Fremde PDF-Datei: %s" % p for p in HIER.rglob("*.pdf")]

    print("%d Lösungen, %d verlinkte Blätter, %d eigene Figuren" % (len(aufgaben), len(arbeiten), len(gebraucht)))
    print("%d Aufgabenfiguren und %d nachgezeichnete Lösungsfiguren weggelassen" % (
        sum(1 for a in d["aufgaben"] if a.get("abbildung")) - len(EIGENE_FIGUR), len(NACHGEZEICHNET)))
    for f in fehler:
        print("FEHLER", f)
    offen = [p.name for p in sorted(HIER.glob("*.html")) if "data-offen" in p.read_text(encoding="utf-8")]
    if offen:
        print("NOCH NICHT VERÖFFENTLICHEN: leere Angaben in %s (tools/angaben_eintragen.py)" % ", ".join(offen))
    return 1 if fehler else 0


if __name__ == "__main__":
    sys.exit(main())
