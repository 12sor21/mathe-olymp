/* ==========================================================================
   Mathe Olymp — Archiv: Filter, Suche, Matrix- und Listenansicht
   ========================================================================== */

(function (B) {
  'use strict';

  var zustand = {
    q: '',
    ansicht: 'matrix',
    runden: new Set(),
    olympiaden: new Set(),
    klassen: new Set(),
    themen: new Set(),
    schwierigkeit: new Set()
  };

  var el = {};

  /* ---------------------------------------------------------------- Start */
  function start() {
    el.rail        = document.querySelector('[data-rail]');
    el.suche       = document.querySelector('[data-suche]');
    el.anzahl      = document.querySelector('[data-anzahl]');
    el.ausgabe     = document.querySelector('[data-ausgabe]');
    el.reset       = document.querySelector('[data-reset]');
    el.railToggle  = document.querySelector('[data-rail-toggle]');
    if (!el.ausgabe) return;

    B.laden().then(function () {
      ausUrlLesen();
      baueFilter();
      verdrahte();
      zeichne();
    });
  }

  /* --------------------------------------------------------------- Filter */
  function baueFilter() {
    var t = B.daten.taxonomie;
    var teile = [];

    teile.push(gruppe('Runde', t.runden.map(function (r) {
      return chip('runden', String(r.nr), r.name, { runde: r.nr });
    })));

    teile.push(gruppe('Olympiade', t.olympiaden.map(function (o) {
      return chip('olympiaden', String(o.nr), String(o.nr), {}, 'chip--num', o.schuljahr);
    })));

    teile.push(gruppe('Klassenstufe', t.klassenstufen.map(function (k) {
      return chip('klassen', k.id, k.label, {}, '', k.beschreibung);
    })));

    teile.push(gruppe('Thema', t.themen.map(function (th) {
      return chip('themen', th.id, th.name);
    })));

    teile.push(gruppe('Schwierigkeit', t.schwierigkeit.map(function (s) {
      return chip('schwierigkeit', String(s.stufe), s.stufe + ' · ' + s.label);
    })));

    el.rail.querySelector('[data-filter-slot]').innerHTML = teile.join('');
  }

  function gruppe(titel, chips) {
    return '<fieldset class="filter-group"><legend>' + B.esc(titel) + '</legend>' +
           '<div class="chips">' + chips.join('') + '</div></fieldset>';
  }

  function chip(feld, wert, label, daten, extra, titel) {
    var attrs = '';
    for (var k in (daten || {})) attrs += ' data-' + k + '="' + B.esc(daten[k]) + '"';
    return '<button type="button" class="chip ' + (extra || '') + '"' + attrs +
      ' data-feld="' + feld + '" data-wert="' + B.esc(wert) + '"' +
      (titel ? ' title="' + B.esc(titel) + '"' : '') +
      ' aria-pressed="' + (zustand[feld].has(String(wert)) ? 'true' : 'false') + '">' +
      B.esc(label) + '</button>';
  }

  /* ------------------------------------------------------------ Ereignisse */
  function verdrahte() {
    el.rail.addEventListener('click', function (e) {
      var c = e.target.closest('.chip');
      if (!c) return;
      var feld = c.dataset.feld, wert = c.dataset.wert;
      var menge = zustand[feld];
      menge.has(wert) ? menge.delete(wert) : menge.add(wert);
      c.setAttribute('aria-pressed', menge.has(wert) ? 'true' : 'false');
      zeichne();
    });

    if (el.suche) {
      el.suche.addEventListener('input', function () {
        zustand.q = el.suche.value.trim();
        zeichne();
      });
    }

    document.querySelectorAll('[data-ansicht]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        zustand.ansicht = btn.dataset.ansicht;
        zeichne();
      });
    });

    if (el.reset) el.reset.addEventListener('click', alleZuruecksetzen);

    if (el.railToggle) {
      el.railToggle.addEventListener('click', function () {
        var zu = el.rail.hasAttribute('hidden');
        zu ? el.rail.removeAttribute('hidden') : el.rail.setAttribute('hidden', '');
        el.railToggle.setAttribute('aria-expanded', zu ? 'true' : 'false');
      });
    }
  }

  function alleZuruecksetzen() {
    ['runden', 'olympiaden', 'klassen', 'themen', 'schwierigkeit'].forEach(function (f) {
      zustand[f].clear();
    });
    zustand.q = '';
    if (el.suche) el.suche.value = '';
    el.rail.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    zeichne();
  }

  /* ---------------------------------------------------------------- Filter */
  function gefiltert() {
    var q = zustand.q.toLowerCase();
    return B.daten.aufgaben.filter(function (a) {
      if (zustand.runden.size && !zustand.runden.has(String(a.runde))) return false;
      if (zustand.olympiaden.size && !zustand.olympiaden.has(String(a.olympiade))) return false;
      if (zustand.klassen.size && !zustand.klassen.has(String(a.klassenstufe))) return false;
      if (zustand.schwierigkeit.size && !zustand.schwierigkeit.has(String(a.schwierigkeit))) return false;
      if (zustand.themen.size) {
        var treffer = (a.themen || []).some(function (t) { return zustand.themen.has(t); });
        if (!treffer) return false;
      }
      if (q) {
        var heu = [a.nummer, a.titel, (a.themen || []).map(B.themaName).join(' '),
                   textOhneTags(a.hinweis), textOhneTags(a.ansatz)].join(' ').toLowerCase();
        if (heu.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function textOhneTags(html) {
    return String(html || '').replace(/<[^>]*>/g, ' ');
  }

  /* --------------------------------------------------------------- Zeichnen */
  function zeichne() {
    var liste = gefiltert();
    var gesamt = B.daten.aufgaben.length;

    if (el.anzahl) {
      el.anzahl.textContent = liste.length + ' von ' + gesamt + ' Lösungen';
    }

    document.querySelectorAll('[data-ansicht]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.ansicht === zustand.ansicht ? 'true' : 'false');
    });

    if (el.railToggle) {
      var aktiv = ['runden', 'olympiaden', 'klassen', 'themen', 'schwierigkeit']
        .reduce(function (s, f) { return s + zustand[f].size; }, 0);
      el.railToggle.textContent = aktiv ? 'Filter (' + aktiv + ' aktiv)' : 'Filter';
    }

    var html = matrixHtml(liste);
    if (zustand.ansicht !== 'matrix') {
      html = listeHtml(liste);
      /* Ist auf eine Arbeit gefiltert, gehört ihr Aufgabenblatt unter die Trefferliste. */
      if (liste.length && (zustand.olympiaden.size || zustand.runden.size)) {
        html += arbeitenBlockHtml(arbeitenNachFilter());
      }
    }
    el.ausgabe.innerHTML = html;
    inUrlSchreiben();
    B.renderMath(el.ausgabe);
  }

  /* --- Matrix: 18 Olympiaden × 4 Runden, ein Quadrat je Lösung -------------
     Gefüllt ist ein Quadrat, wenn die Aufgabe zu den Filtern passt. So zeigt
     die Matrix, wo in der Sammlung zum Beispiel die Geometrie sitzt. */
  function matrixHtml(liste) {
    var t = B.daten.taxonomie;
    var treffer = new Set(liste.map(function (a) { return a.nummer; }));
    var zellenInhalt = {};
    B.daten.aufgaben.forEach(function (a) {
      var k = a.olympiade + ':' + a.runde;
      (zellenInhalt[k] = zellenInhalt[k] || []).push(a.nummer);
    });

    var kopf = '<tr><th scope="col">Olympiade</th>' +
      t.runden.map(function (r) {
        return '<th scope="col"><span class="badge" data-runde="' + r.nr + '">' +
          '<span class="lang">' + B.esc(r.name) + '</span>' +
          '<span class="kurz" aria-hidden="true">' + B.esc(r.kurz) + '</span></span></th>';
      }).join('') + '</tr>';

    var zeilen = t.olympiaden.filter(function (o) {
      return !zustand.olympiaden.size || zustand.olympiaden.has(String(o.nr));
    }).map(function (o) {
      var zellen = t.runden.map(function (r) {
        if (zustand.runden.size && !zustand.runden.has(String(r.nr))) {
          return '<td></td>';
        }
        var alle = (zellenInhalt[o.nr + ':' + r.nr] || []).slice().sort();
        var n = alle.filter(function (nr) { return treffer.has(nr); }).length;
        var stand = !alle.length ? 'leer' : n ? 'gefuellt' : 'ausgefiltert';
        var titel = o.nr + '. Olympiade · ' + r.name + ' · ' +
          (!alle.length ? 'noch keine Lösungen'
            : n === alle.length ? n + ' Lösungen'
            : n + ' von ' + alle.length + ' Lösungen passen');
        return '<td>' +
          '<button type="button" class="cellbtn" data-runde="' + r.nr + '"' +
          ' data-state="' + stand + '"' +
          ' data-o="' + o.nr + '" data-r="' + r.nr + '"' +
          ' title="' + B.esc(titel) + '">' +
          '<span class="cellbtn__units" aria-hidden="true">' + alle.map(function (nr) {
            return treffer.has(nr) ? '<i data-an></i>' : '<i></i>';
          }).join('') + '</span>' +
          '<span class="cellbtn__zahl" aria-hidden="true">' + n + '</span>' +
          '<span class="sr-only">' + B.esc(titel) + '</span>' +
          '</button></td>';
      }).join('');
      return '<tr><th scope="row">MO ' + o.nr + '<span>' + B.esc(o.schuljahr) + '</span></th>' + zellen + '</tr>';
    }).join('');

    var teilweise = liste.length < B.daten.aufgaben.length;
    return '<div class="matrix-scroll"><table class="matrix">' +
      '<caption class="sr-only">Lösungen je Olympiade und Runde</caption>' +
      '<thead>' + kopf + '</thead><tbody>' + zeilen + '</tbody></table></div>' +
      '<div class="matrix-legend">' +
        '<span><i data-an></i> eine Lösung</span>' +
        (teilweise ? '<span><i></i> passt nicht zu den Filtern</span>' : '') +
        '<span>Ein Klick auf eine Zelle öffnet ihre Lösungen und die Links zu den Aufgabenblättern.</span>' +
      '</div>';
  }

  /* --- Liste ---------------------------------------------------------------- */
  function listeHtml(liste) {
    if (!liste.length) return leerHtml();

    return '<div class="results-list">' + liste.map(B.aufgabeZeile).join('') + '</div>';
  }

  /* --- Leerzustand ---------------------------------------------------------- */
  function leerHtml() {
    return '<div class="empty">' + symbolHtml() +
      '<h3>Keine Lösung passt zu diesen Filtern</h3>' +
      '<p>Setze die Auswahl zurück oder suche nach etwas anderem.</p>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-reset-inline>Filter zurücksetzen</button>' +
      '</div>';
  }

  /** Arbeiten, die zur aktuellen Auswahl von Olympiade, Runde und Klasse passen. */
  function arbeitenNachFilter() {
    return (B.daten.arbeiten || []).filter(function (w) {
      if (zustand.olympiaden.size && !zustand.olympiaden.has(String(w.olympiade))) return false;
      if (zustand.runden.size && !zustand.runden.has(String(w.runde))) return false;
      if (zustand.klassen.size && !zustand.klassen.has(String(w.klassenstufe))) return false;
      return true;
    });
  }

  function arbeitenBlockHtml(arbeiten) {
    if (!arbeiten.length) return '';
    var alle = (B.daten.arbeiten || []).length;
    var teil = arbeiten.length < alle;
    return '<section class="worklist" aria-label="Aufgabenblätter">' +
      '<h3 class="worklist__head">' +
        (teil ? 'Passende Aufgabenblätter' : 'Alle ' + alle + ' Aufgabenblätter') +
        '<span class="worklist__count">' + arbeiten.length + '</span>' +
      '</h3>' +
      '<div class="worklist__items">' + arbeiten.map(function (w) { return B.arbeitZeile(w); }).join('') + '</div>' +
      '<p class="small muted worklist__foot">' +
        '„Aufgaben“ öffnet das Blatt im offiziellen Archiv des Mathematik-Olympiaden e.&nbsp;V. ' +
        'Alle Blätter stehen auf der Seite <a href="arbeiten.html">Aufgabenblätter</a>.' +
      '</p></section>';
  }

  function symbolHtml() {
    return '<svg class="empty__icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" ' +
      'stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="24" cy="24" r="16"/><path d="M8 24h32M24 8v32"/>' +
      '<path d="M13 35 35 13" stroke-dasharray="3 3"/></svg>';
  }

  /* --- Klicks in der Ausgabe ------------------------------------------------ */
  document.addEventListener('click', function (e) {
    var zelle = e.target.closest('.cellbtn');
    if (zelle) {
      zustand.olympiaden = new Set([zelle.dataset.o]);
      zustand.runden = new Set([zelle.dataset.r]);
      zustand.ansicht = 'liste';
      el.rail.querySelectorAll('.chip').forEach(function (c) {
        var an = (c.dataset.feld === 'olympiaden' && c.dataset.wert === zelle.dataset.o) ||
                 (c.dataset.feld === 'runden' && c.dataset.wert === zelle.dataset.r);
        if (c.dataset.feld === 'olympiaden' || c.dataset.feld === 'runden') {
          c.setAttribute('aria-pressed', an ? 'true' : 'false');
        }
      });
      zeichne();
      return;
    }
    if (e.target.closest('[data-reset-inline]')) alleZuruecksetzen();
  });

  /* --- URL ------------------------------------------------------------------ */
  /* Unter file:// hat das Dokument den Ursprung "null"; replaceState wirft dort.
     Die Filter funktionieren trotzdem, nur die Adresszeile bleibt stehen. */
  function inUrlSchreiben() {
    if (location.protocol === 'file:') return;
    var p = new URLSearchParams();
    if (zustand.q) p.set('q', zustand.q);
    if (zustand.ansicht !== 'matrix') p.set('v', zustand.ansicht);
    ['runden', 'olympiaden', 'klassen', 'themen', 'schwierigkeit'].forEach(function (f) {
      if (zustand[f].size) p.set(f, Array.from(zustand[f]).join(','));
    });
    var s = p.toString();
    try {
      history.replaceState(null, '', s ? '?' + s : location.pathname);
    } catch (e) { /* Adresszeile ist nur Komfort */ }
  }

  function ausUrlLesen() {
    var p = new URLSearchParams(location.search);
    zustand.q = p.get('q') || '';
    if (el.suche) el.suche.value = zustand.q;
    if (p.get('v') === 'liste') zustand.ansicht = 'liste';
    ['runden', 'olympiaden', 'klassen', 'themen', 'schwierigkeit'].forEach(function (f) {
      var v = p.get(f);
      if (v) zustand[f] = new Set(v.split(',').filter(Boolean));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else { start(); }
})(window.MO);
