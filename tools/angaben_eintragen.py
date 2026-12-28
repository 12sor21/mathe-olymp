"""Trägt Name, Anschrift und E-Mail in impressum.html und datenschutz.html ein.

    python tools/angaben_eintragen.py

Fragt die vier Angaben ab und schreibt sie in beide Seiten. Lässt sich jederzeit
wiederholen, wenn sich etwas ändert. Die Angaben stehen danach nur in diesen Seiten.
"""

import html
import re
import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent.parent
SEITEN = ("impressum.html", "datenschutz.html")
FRAGEN = (("name", "Vor- und Nachname"), ("strasse", "Straße und Hausnummer"),
          ("ort", "PLZ und Ort"), ("email", "E-Mail-Adresse"))


def einsetzen(text, feld, wert):
    wert = html.escape(wert)
    if feld == "email":
        neu = '<a data-angabe="email" href="mailto:%s">%s</a>' % (wert, wert)
        muster = r'<a data-angabe="email"[^>]*>.*?</a>'
    else:
        neu = '<span data-angabe="%s">%s</span>' % (feld, wert)
        muster = r'<span data-angabe="%s"[^>]*>.*?</span>' % feld
    return re.subn(muster, lambda _: neu, text, flags=re.S)


def main():
    werte = {feld: input(frage + ": ").strip() for feld, frage in FRAGEN}
    if not all(werte.values()):
        print("Abgebrochen: Alle vier Angaben werden gebraucht. Nichts geändert.")
        return 1
    if not re.match(r"\d{4,5}\s+[^\W\d]", werte["ort"]):
        print("Abgebrochen: Bei „PLZ und Ort“ fehlt die Postleitzahl oder der Ort. Nichts geändert.")
        return 1
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", werte["email"]):
        print("Abgebrochen: Das ist keine E-Mail-Adresse. Nichts geändert.")
        return 1

    fertig = {}
    for seite in SEITEN:
        text = (HIER / seite).read_text(encoding="utf-8")
        for feld, wert in werte.items():
            text, n = einsetzen(text, feld, wert)
            if n != 1:
                print("Abgebrochen: Feld „%s“ in %s nicht genau einmal gefunden. Nichts geändert." % (feld, seite))
                return 1
        fertig[seite] = text
    for seite, text in fertig.items():
        (HIER / seite).write_text(text, encoding="utf-8", newline="\n")
        print("Eingetragen:", seite)
    if not werte["email"].lower().endswith(".anonaddy.com"):
        print("ACHTUNG: datenschutz.html nennt addy.io (Weiterleitung) und Gmail (Postfach). "
              "Abschnitt „Wenn du mir schreibst“ anpassen.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
