/* ==========================================================================
   Mathe Olymp — Aufgabenseite
   Mit ?nr=651211 wird die Lösung aus data/aufgaben.js gerendert.
   Der Aufgabentext steht hier bewusst nicht, nur der Link zum offiziellen Blatt.
   ========================================================================== */

(function (B) {
  'use strict';

  function start() {
    var ziel = document.querySelector('[data-aufgabe]');
    if (!ziel) return;

    B.laden().then(function () {
      var nr = new URLSearchParams(location.search).get('nr');
      var a = nr ? B.findeAufgabe(nr) : null;
      if (!a) { ziel.innerHTML = fehltHtml(nr); return; }

      document.title = a.titel + ' — Mathe Olymp';
      ziel.innerHTML = seiteHtml(a);
      B.renderMath(ziel);
      /* aufgabe.html?nr=…#stufe-1 klappt diese Stufe gleich auf. */
      var stufe = /^#stufe-[123]$/.test(location.hash) && document.querySelector(location.hash);
      if (stufe) { stufe.open = true; stufe.scrollIntoView({ block: 'center' }); }
    });

    /* Beim Drucken alle Stufen aufklappen und danach zurückstellen. */
    var gemerkt = [];
    window.addEventListener('beforeprint', function () {
      gemerkt = [];
      document.querySelectorAll('details.stage').forEach(function (d) {
        gemerkt.push(d.open);
        d.open = true;
      });
    });
    window.addEventListener('afterprint', function () {
      document.querySelectorAll('details.stage').forEach(function (d, i) {
        if (gemerkt[i] !== undefined) d.open = gemerkt[i];
      });
    });
  }

  function seiteHtml(a) {
    var r = B.rundeInfo(a.runde);
    var themen = (a.themen || []).map(function (id) {
      return '<span class="tag">' + B.esc(B.themaName(id)) + '</span>';
    }).join(' ');

    return '<div class="task">' +
        '<article>' +
          '<header class="task__head">' +
            '<nav class="task__crumbs" aria-label="Pfad">' +
              '<a href="aufgaben.html">Lösungen</a><span aria-hidden="true">/</span>' +
              '<a href="aufgaben.html?olympiaden=' + a.olympiade + '">MO ' + a.olympiade + '</a>' +
              '<span aria-hidden="true">/</span>' +
              '<a href="aufgaben.html?runden=' + a.runde + '&v=liste">' + B.esc(r.name) + '</a>' +
              '<span aria-hidden="true">/</span><span>Aufgabe ' + a.aufgabe + '</span>' +
            '</nav>' +
            B.moNummer(a.nummer, true) +
            '<h1 class="task__title">' + B.esc(a.titel) + '</h1>' +
            '<div class="task__badges">' +
              '<span class="badge" data-runde="' + a.runde + '">' + B.esc(r.name) + '</span>' +
              themen +
            '</div>' +
          '</header>' +

          quelleHtml(a, r) +

          stufenHtml(a) +

          '<nav class="pager" aria-label="Weiter">' +
            '<a class="btn btn--ghost btn--sm" href="aufgaben.html">Alle Lösungen</a>' +
            '<a class="btn btn--quiet btn--sm" href="runden.html">Die vier Runden erklärt</a>' +
          '</nav>' +
        '</article>' +

        asideHtml(a, r) +
      '</div>';
  }

  function stufenHtml(a) {
    var stufen = [];
    if (a.hinweis) stufen.push({ n: 1, name: 'Hinweis', hint: 'ein Satz, mehr nicht', inhalt: a.hinweis });
    if (a.ansatz)  stufen.push({ n: 2, name: 'Ansatz',  hint: 'die Idee ohne Rechnung', inhalt: a.ansatz });
    if (a.loesung) stufen.push({ n: 3, name: 'Vollständige Lösung', hint: 'der ganze Beweis', inhalt: a.loesung });

    var chev = '<svg class="stage__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="m6 9 6 6 6-6"/></svg>';

    var html = '<div class="stages">' +
      '<p class="stages__intro">' +
      'In drei Stufen — so viel aufdecken, wie man wirklich braucht.</p>' +
      '<p class="stages__ki">Diese Lösung hat eine KI geschrieben (Claude) und kann Fehler enthalten. ' +
      '<a href="ueber.html#ki">Mehr dazu</a></p>' +
      stufen.map(function (s) {
        return '<details class="stage" id="stufe-' + s.n + '">' +
          '<summary><span class="stage__step">' + s.n + '</span>' +
          '<span class="stage__name">' + B.esc(s.name) + '</span>' +
          '<span class="stage__hint">' + B.esc(s.hint) + '</span>' + chev + '</summary>' +
          '<div class="stage__body">' + s.inhalt +
          (s.n === 3 && a.ergebnis
            ? '<div class="result-box"><b>Ergebnis</b><span>' + a.ergebnis + '</span></div>'
            : '') +
          '</div></details>';
      }).join('') + '</div>';

    return html;
  }

  /* Statt des Aufgabentexts: der Weg zum offiziellen Blatt. */
  function quelleHtml(a, r) {
    var w = B.arbeitVon(a);
    return '<section class="statement statement--link" aria-label="Aufgabe im offiziellen Archiv">' +
      '<p>Die Aufgabe steht unter der Nummer <strong>' + B.esc(a.nummer) + '</strong> auf dem offiziellen ' +
        'Aufgabenblatt der ' + a.olympiade + '. Olympiade: ' + B.esc(r.name) + ', Klasse ' +
        B.esc(B.klasseLabel(a.klassenstufe)) + (a.tag ? ', Tag ' + B.esc(a.tag) : '') + '.</p>' +
      (a.blattFigur ? '<p>Zum Blatt gehört eine Figur. „Abbildung“ in der Lösung kann sie meinen.</p>' : '') +
      '<p class="statement__links"><a class="btn btn--primary" href="' + B.esc(B.blattUrl(w)) +
        '" target="_blank" rel="noopener">Aufgabe öffnen (PDF)' + B.EXTERN + '</a>' +
        '<a href="' + B.esc(B.ARCHIV) + '" target="_blank" rel="noopener">Zum Aufgabenarchiv des Vereins</a></p>' +
      '</section>';
  }

  function fehltHtml(nr) {
    return '<div class="empty"><h1>' +
      (nr ? 'Zur Nummer ' + B.esc(nr) + ' gibt es hier keine Lösung' : 'Keine Aufgabe ausgewählt') + '</h1>' +
      '<p>Die Sammlung reicht von der 48. bis zur 65. Olympiade, Klassenstufen 11 bis 13.</p>' +
      '<a class="btn btn--ghost btn--sm" href="aufgaben.html">Zu allen Lösungen</a></div>';
  }

  function asideHtml(a, r) {
    return '<aside class="task-aside">' +
      '<div><h2 class="sr-only">Steckbrief</h2>' +
        '<dl class="meta-list">' +
          '<div><dt>Olympiade</dt><dd>MO ' + a.olympiade + '</dd></div>' +
          '<div><dt>Runde</dt><dd>' + B.esc(r.name) + '</dd></div>' +
          '<div><dt>Klassenstufe</dt><dd>' + B.esc(B.klasseLabel(a.klassenstufe)) + '</dd></div>' +
          '<div><dt>Aufgabe</dt><dd>' + a.aufgabe + '</dd></div>' +
          (a.tag ? '<div><dt>Klausurtag</dt><dd>' + B.esc(a.tag) + '</dd></div>' : '') +
          '<div><dt>Schwierigkeit</dt><dd>' + B.schwierigkeit(a.schwierigkeit) + '</dd></div>' +
        '</dl>' +
      '</div>' +
      '<p class="muted">Nicht die offizielle Musterlösung.</p>' +
      '<p class="muted"><kbd>T</kbd> Thema wechseln · <kbd>/</kbd> Suche · Strg+P druckt die Lösung mit allen Stufen.</p>' +
    '</aside>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else { start(); }
})(window.MO);
