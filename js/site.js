/* ==========================================================================
   Mathe Olymp — Grundverhalten: Thema, Navigation, Tastatur, kleine Helfer
   ========================================================================== */

window.MO = window.MO || {};

(function (B) {
  'use strict';

  /* --- Thema ------------------------------------------------------------- */
  var KEY = 'mo:theme';
  var root = document.documentElement;

  function gespeichertesThema() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function setzeThema(t) {
    if (t) { root.setAttribute('data-theme', t); }
    else { root.removeAttribute('data-theme'); }
    try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch (e) {}
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      var dunkel = aktuellDunkel();
      btn.setAttribute('aria-label', dunkel ? 'Zu hellem Thema wechseln' : 'Zu dunklem Thema wechseln');
      btn.setAttribute('title', dunkel ? 'Helles Thema (T)' : 'Dunkles Thema (T)');
    });
  }

  function aktuellDunkel() {
    var explizit = root.getAttribute('data-theme');
    if (explizit) return explizit === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  B.toggleThema = function () { setzeThema(aktuellDunkel() ? 'light' : 'dark'); };

  /* --- Helfer ------------------------------------------------------------- */

  B.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  /**
   * Die MO-Nummer als vier lesbare Gruppen: OO KK R A.
   * 651211 -> 65 | 12 | 1 | 1
   */
  B.moNummer = function (nr, gross) {
    var s = String(nr || '');
    if (s.length !== 6) return '<span class="mo-nr">' + B.esc(s) + '</span>';
    var o = s.slice(0, 2), k = s.slice(2, 4), r = s.slice(4, 5), a = s.slice(5, 6);
    var titel = o + '. Olympiade · Klassenstufe ' + k + ' · Runde ' + r + ' · Aufgabe ' + a;
    return '<span class="mo-nr' + (gross ? ' mo-nr--lg' : '') + '" title="' + B.esc(titel) + '">' +
      '<span class="g-o">' + o + '</span>' +
      '<span class="g-k">' + k + '</span>' +
      '<span class="g-r">' + r + '</span>' +
      '<span class="g-a">' + a + '</span>' +
      '</span>';
  };

  B.schwierigkeit = function (stufe) {
    var out = '<span class="diff" title="Schwierigkeit ' + (stufe || 0) + ' von 5" aria-label="Schwierigkeit ' + (stufe || 0) + ' von 5">';
    for (var i = 1; i <= 5; i++) out += '<i' + (i <= (stufe || 0) ? ' data-on' : '') + '></i>';
    return out + '</span>';
  };

  /**
   * Hakt KaTeX ein, sobald es vorhanden ist. Ohne KaTeX passiert nichts —
   * die Seite bleibt lesbar, siehe data/SCHEMA.md.
   */
  B.renderMath = function (wurzel) {
    if (!window.katex) return;
    /* Die Makros der LaTeX-Präambel (\N, \abs, \Strecke …) liefert der
       Konverter in meta.texMakros mit, damit Formeln wie im PDF aussehen. */
    var meta = (window.MO_DATEN && window.MO_DATEN.meta) || {};
    (wurzel || document).querySelectorAll('.tex:not([data-gesetzt])').forEach(function (el) {
      try {
        window.katex.render(el.textContent, el, {
          throwOnError: false,
          strict: 'ignore',
          macros: Object.assign({}, meta.texMakros || {}),
          displayMode: el.classList.contains('display-math')
        });
        el.setAttribute('data-gesetzt', '');
      } catch (e) { /* Rohtext stehen lassen */ }
    });
  };

  /* --- Kopfzeile, Navigation, Tastatur ------------------------------------ */

  function init() {
    setzeThema(gespeichertesThema());

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', B.toggleThema);
    });

    var header = document.querySelector('.site-header');
    if (header) {
      var onScroll = function () {
        header.setAttribute('data-scrolled', window.scrollY > 4 ? 'true' : 'false');
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    var toggle = document.querySelector('[data-nav-toggle]');
    var nav = document.querySelector('.nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var offen = nav.getAttribute('data-open') === 'true';
        nav.setAttribute('data-open', offen ? 'false' : 'true');
        toggle.setAttribute('aria-expanded', offen ? 'false' : 'true');
      });
    }

    /* Aktuelle Seite in der Navigation markieren */
    var datei = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav__link').forEach(function (a) {
      if (a.getAttribute('href') === datei) a.setAttribute('aria-current', 'page');
    });

    var jahr = document.querySelector('[data-jahr]');
    if (jahr) jahr.textContent = new Date().getFullYear();

    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target;
      var tippt = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

      if (e.key === '/' && !tippt) {
        var suche = document.querySelector('[data-suche]');
        if (suche) { e.preventDefault(); suche.focus(); suche.select(); }
      } else if ((e.key === 't' || e.key === 'T') && !tippt) {
        B.toggleThema();
      } else if (e.key === 'Escape' && tippt && t.hasAttribute('data-suche')) {
        t.value = '';
        t.dispatchEvent(new Event('input', { bubbles: true }));
        t.blur();
      }
    });

    B.renderMath(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.MO);
