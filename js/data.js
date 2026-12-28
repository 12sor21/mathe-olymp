/* ==========================================================================
   Mathe Olymp — Datenzugriff

   Die Inhalte stehen in data/aufgaben.js und liegen nach deren <script>-Tag
   als window.MO_DATEN bereit. Kein fetch: So funktioniert die Seite auch,
   wenn man index.html per Doppelklick öffnet (file://) — dort blockiert der
   Browser jeden fetch auf Nachbardateien.

   B.laden() gibt trotzdem ein Promise zurück, damit die aufrufenden Seiten
   unverändert bleiben.
   ========================================================================== */

window.MO = window.MO || {};

(function (B) {
  'use strict';

  var versprechen = null;

  function leereDaten(grund) {
    return {
      meta: { aufgabenGesamt: 484, fehler: grund },
      taxonomie: { runden: [], klassenstufen: [], themen: [], schwierigkeit: [], olympiaden: [] },
      aufgaben: [],
      arbeiten: []
    };
  }

  B.laden = function () {
    if (versprechen) return versprechen;

    var d = window.MO_DATEN;
    if (!d) {
      var grund = 'window.MO_DATEN fehlt — steht <script src="data/aufgaben.js"> vor js/data.js?';
      console.error('[Mathe Olymp] ' + grund);
      d = leereDaten(grund);
    }

    d.aufgaben = Array.isArray(d.aufgaben) ? d.aufgaben : [];
    d.arbeiten = Array.isArray(d.arbeiten) ? d.arbeiten : [];
    d.taxonomie = d.taxonomie || {};
    B.daten = d;
    versprechen = Promise.resolve(d);
    return versprechen;
  };

  /* --- Abgeleitete Werte -------------------------------------------------- */

  B.rundeInfo = function (nr) {
    var r = (B.daten && B.daten.taxonomie.runden) || [];
    for (var i = 0; i < r.length; i++) if (r[i].nr === Number(nr)) return r[i];
    return { nr: Number(nr), name: 'Runde ' + nr, kurz: 'R' + nr };
  };

  B.themaName = function (id) {
    var t = (B.daten && B.daten.taxonomie.themen) || [];
    for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i].name;
    return id;
  };

  B.olympiadeInfo = function (nr) {
    var o = (B.daten && B.daten.taxonomie.olympiaden) || [];
    for (var i = 0; i < o.length; i++) if (o[i].nr === Number(nr)) return o[i];
    return { nr: Number(nr), schuljahr: '' };
  };

  B.klasseLabel = function (id) {
    var k = (B.daten && B.daten.taxonomie.klassenstufen) || [];
    for (var i = 0; i < k.length; i++) if (k[i].id === id) return k[i].label;
    return id;
  };

  /** Aufgaben je Olympiade und Runde, für die Matrix. */
  B.zaehleZellen = function (aufgaben) {
    var m = {};
    (aufgaben || []).forEach(function (a) {
      var k = a.olympiade + ':' + a.runde;
      m[k] = (m[k] || 0) + 1;
    });
    return m;
  };

  /* --- Arbeiten (ganze Klausuren) ----------------------------------------- */

  /** Alle Arbeiten einer Zelle der Matrix, in Reihenfolge der Klausurtage. */
  B.arbeitenFuer = function (olympiade, runde) {
    return ((B.daten && B.daten.arbeiten) || []).filter(function (w) {
      return w.olympiade === Number(olympiade) && w.runde === Number(runde);
    });
  };

  /** Anzahl der Arbeiten je Olympiade und Runde, für die Matrix. */
  B.zaehleArbeiten = function () {
    var m = {};
    ((B.daten && B.daten.arbeiten) || []).forEach(function (w) {
      var k = w.olympiade + ':' + w.runde;
      m[k] = (m[k] || 0) + 1;
    });
    return m;
  };

  /** „MO 65 · Landesrunde · Tag A" */
  B.arbeitLabel = function (w) {
    return 'MO ' + w.olympiade + ' · ' + B.rundeInfo(w.runde).name +
           (w.tag ? ' · Tag ' + w.tag : '');
  };

  /* --- Das offizielle Aufgabenarchiv -------------------------------------
     Diese Seite enthält keine Aufgabentexte. Jede Arbeit kennt den Dateinamen
     ihres Blattes im Archiv des Mathematik-Olympiaden e. V. und verlinkt es. */
  B.ARCHIV = 'https://www.mathematik-olympiaden.de/moev/aufgaben/aufgabenarchiv-2?view=aufgabenarchiv';

  B.blattUrl = function (w) {
    return 'https://www.mathematik-olympiaden.de/moev/index.php?option=com_download&thema=a&datei=' +
      encodeURIComponent(w.blatt) + '&format=raw';
  };

  B.arbeitVon = function (a) {
    var alle = (B.daten && B.daten.arbeiten) || [];
    for (var i = 0; i < alle.length; i++) if (alle[i].id === a.arbeit) return alle[i];
    return null;
  };

  /** Pfeil nach außen: kennzeichnet jeden Link, der diese Seite verlässt. */
  B.EXTERN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

  /** Eine Arbeit als Zeile: Links zu den Lösungen, daneben das offizielle Blatt. */
  B.arbeitZeile = function (w, kurz) {
    var r = B.rundeInfo(w.runde);
    var o = B.olympiadeInfo(w.olympiade);
    var meta = [kurz === true ? '' : 'MO ' + w.olympiade + (o.schuljahr ? ' · ' + o.schuljahr : ''),
                'Klasse ' + B.klasseLabel(w.klassenstufe)].filter(Boolean);
    var loesungen = B.daten.aufgaben.filter(function (a) { return a.arbeit === w.id; })
      .sort(function (a, b) { return a.aufgabe - b.aufgabe; })
      .map(function (a) {
        return '<a href="aufgabe.html?nr=' + encodeURIComponent(a.nummer) + '" title="' + B.esc(a.titel) +
          '" aria-label="' + B.esc('Lösung ' + a.nummer + ': ' + a.titel) + '">' + a.aufgabe + '</a>';
      }).join('');

    return '<div class="work-row" data-runde="' + w.runde + '">' +
      '<span class="work-row__mark" aria-hidden="true">' + B.esc(r.kurz) + '</span>' +
      '<span class="work-row__body">' +
        '<span class="work-row__title">' + B.esc(r.name) +
          (w.tag ? ' · Tag&nbsp;' + w.tag : '') + '</span>' +
        '<span class="work-row__meta">' + B.esc(meta.join(' · ')) + '</span>' +
      '</span>' +
      '<span class="work-row__nrs"><span>Lösung</span>' + loesungen + '</span>' +
      '<a class="work-row__side" href="' + B.esc(B.blattUrl(w)) + '" target="_blank" rel="noopener"' +
        ' title="' + B.esc(B.arbeitLabel(w) + ' — Aufgabenblatt im offiziellen Archiv (PDF)') + '">' +
        'Aufgaben' + B.EXTERN + '</a></div>';
  };

  /** Eine Aufgabe als Listenzeile, für Archiv und Startseite. */
  B.aufgabeZeile = function (a) {
    var r = B.rundeInfo(a.runde);
    var themen = (a.themen || []).map(function (id) {
      return '<span class="tag">' + B.esc(B.themaName(id)) + '</span>';
    }).join('');
    return '<a class="task-row" href="aufgabe.html?nr=' + encodeURIComponent(a.nummer) + '">' +
      B.moNummer(a.nummer) +
      '<span><span class="task-row__title">' + B.esc(a.titel || 'Ohne Titel') + '</span>' +
      '<span class="task-row__meta">' +
        '<span class="badge" data-runde="' + a.runde + '">' + B.esc(r.name) + '</span>' +
        '<span>Klasse ' + B.esc(B.klasseLabel(a.klassenstufe)) + '</span>' + themen +
      '</span></span>' +
      '<span class="task-row__side">' +
        B.schwierigkeit(a.schwierigkeit) +
      '</span></a>';
  };

  B.findeAufgabe = function (nummer) {
    var a = (B.daten && B.daten.aufgaben) || [];
    for (var i = 0; i < a.length; i++) if (String(a[i].nummer) === String(nummer)) return a[i];
    return null;
  };
})(window.MO);
