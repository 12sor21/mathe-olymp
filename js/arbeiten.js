/* ==========================================================================
   Mathe Olymp — Aufgabenblätter: Links ins offizielle Archiv, nach Olympiade

   Liest ausschliesslich window.MO_DATEN.arbeiten. Die Blätter selbst
   liegen beim Mathematik-Olympiaden e. V., hier steht nur der Link.
   ========================================================================== */

(function (B) {
  'use strict';

  var zustand = { runden: new Set() };
  var el = {};

  function start() {
    el.ausgabe = document.querySelector('[data-arbeiten]');
    el.filter  = document.querySelector('[data-arbeiten-filter]');
    el.anzahl  = document.querySelector('[data-arbeiten-anzahl]');
    if (!el.ausgabe) return;

    B.laden().then(function () {
      kennzahlen();
      baueFilter();
      zeichne();
    });
  }

  /* --- Kennzahlen im Band -------------------------------------------------- */
  function kennzahlen() {
    var alle = B.daten.arbeiten;
    var olympiaden = {};
    alle.forEach(function (w) {
      olympiaden[w.olympiade] = true;
    });

    setze('[data-kz-arbeiten]', alle.length);
    setze('[data-kz-olympiaden]', Object.keys(olympiaden).length);
    setze('[data-kz-aufgaben]', B.daten.aufgaben.length);
  }

  function setze(sel, wert) {
    var n = document.querySelector(sel);
    if (n) n.textContent = wert;
  }

  /* --- Filter nach Runde --------------------------------------------------- */
  function baueFilter() {
    if (!el.filter) return;
    var vorhanden = {};
    B.daten.arbeiten.forEach(function (w) { vorhanden[w.runde] = true; });

    el.filter.innerHTML = B.daten.taxonomie.runden.map(function (r) {
      var da = !!vorhanden[r.nr];
      return '<button type="button" class="chip" data-runde="' + r.nr + '" data-runde-filter="' + r.nr + '"' +
        (da ? '' : ' disabled') +
        ' aria-pressed="false" title="' + B.esc(r.etappe) + '">' +
        B.esc(r.name) + '</button>';
    }).join('');

    el.filter.addEventListener('click', function (e) {
      var c = e.target.closest('[data-runde-filter]');
      if (!c || c.disabled) return;
      var v = c.dataset.rundeFilter;
      zustand.runden.has(v) ? zustand.runden.delete(v) : zustand.runden.add(v);
      c.setAttribute('aria-pressed', zustand.runden.has(v) ? 'true' : 'false');
      zeichne();
    });
  }

  /* --- Zeichnen ------------------------------------------------------------ */
  function zeichne() {
    var alle = B.daten.arbeiten;
    var liste = alle.filter(function (w) {
      return !zustand.runden.size || zustand.runden.has(String(w.runde));
    });

    if (el.anzahl) {
      el.anzahl.textContent = liste.length === alle.length
        ? alle.length + ' Blätter'
        : liste.length + ' von ' + alle.length + ' Blätter';
    }

    el.ausgabe.innerHTML = liste.length ? gruppenHtml(liste) : leerHtml();
  }

  /** Nach Olympiade gruppiert, neueste zuerst; innerhalb nach Runde und Tag. */
  function gruppenHtml(liste) {
    var nach = {};
    liste.forEach(function (w) {
      (nach[w.olympiade] = nach[w.olympiade] || []).push(w);
    });

    return Object.keys(nach)
      .map(Number)
      .sort(function (a, b) { return b - a; })
      .map(function (nr) {
        var o = B.olympiadeInfo(nr);
        var arbeiten = nach[nr].slice().sort(function (a, b) {
          return a.runde - b.runde || String(a.tag || '').localeCompare(String(b.tag || ''));
        });
        return '<section class="workgroup">' +
          '<h2 class="workgroup__head">' +
            '<span class="workgroup__nr">MO ' + nr + '</span>' +
            '<span class="workgroup__jahr">' + B.esc(o.schuljahr) + '</span>' +
            '<span class="workgroup__zahl">' + arbeiten.length +
              (arbeiten.length === 1 ? ' Blatt' : ' Blätter') + '</span>' +
          '</h2>' +
          '<div class="worklist__items">' + arbeiten.map(ohneOlympiade).join('') + '</div>' +
          '</section>';
      }).join('');
  }

  /* Olympiade und Schuljahr stehen schon im Gruppenkopf. */
  function ohneOlympiade(w) { return B.arbeitZeile(w, true); }

  function leerHtml() {
    return '<div class="empty">' +
      '<h3>Kein Blatt passt zu dieser Auswahl</h3>' +
      '</div>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else { start(); }
})(window.MO);
