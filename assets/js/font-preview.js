/*
 * Font previewer (temporary, for choosing fonts).
 *   Open any page with  ?fonts      -> a small panel appears (bottom-right) to switch font pairs live.
 *   Open any page with  ?fonts=off  -> panel and preview choice are removed.
 * The choice is stored only in *your* browser (localStorage); visitors always get the default
 * pair defined in _includes/head/custom.html and _sass/_custom.scss.
 * Once you pick one, tell Claude (or edit those two files) and this script can be deleted.
 */
(function () {
  'use strict';
  var ON = 'fontPreview', PAIR = 'fontPreviewPair';
  var root = document.documentElement;
  var store;
  try { store = window.localStorage; } catch (e) { return; }

  var params = new URLSearchParams(window.location.search);
  if (params.has('fonts')) {
    if (params.get('fonts') === 'off') { store.removeItem(ON); store.removeItem(PAIR); }
    else store.setItem(ON, '1');
  }
  if (!store.getItem(ON)) return;

  var SYS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  var PAIRS = [
    { id: 'inter-sourceserif', name: 'Inter + Source Serif 4', note: 'default', body: '"Inter"', head: '"Source Serif 4"' },
    { id: 'inter', name: 'Inter (sans everywhere)', body: '"Inter"', head: '"Inter"' },
    { id: 'plex', name: 'IBM Plex Sans + IBM Plex Serif', q: 'IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Serif:wght@500;600;700', body: '"IBM Plex Sans"', head: '"IBM Plex Serif"' },
    { id: 'sourcesans-lora', name: 'Source Sans 3 + Lora', q: 'Source+Sans+3:wght@400;500;600;700&family=Lora:wght@500;600;700', body: '"Source Sans 3"', head: '"Lora"' },
    { id: 'manrope-fraunces', name: 'Manrope + Fraunces', q: 'Manrope:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700', body: '"Manrope"', head: '"Fraunces"' },
    { id: 'dmsans-dmserif', name: 'DM Sans + DM Serif Display', q: 'DM+Sans:wght@400;500;700&family=DM+Serif+Display', body: '"DM Sans"', head: '"DM Serif Display"' },
    { id: 'newsreader', name: 'Newsreader (serif everywhere)', q: 'Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600;6..72,700', body: '"Newsreader"', head: '"Newsreader"' },
    { id: 'atkinson', name: 'Atkinson Hyperlegible + Literata', q: 'Atkinson+Hyperlegible:wght@400;700&family=Literata:opsz,wght@7..72,500;7..72,600;7..72,700', body: '"Atkinson Hyperlegible"', head: '"Literata"' },
    { id: 'system', name: 'System fonts (old site)', body: SYS, head: SYS }
  ];

  var loaded = {};
  function load(p) {
    if (!p.q || loaded[p.id]) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + p.q + '&display=swap';
    document.head.appendChild(l);
    loaded[p.id] = true;
  }
  function apply(id) {
    var p = PAIRS.filter(function (x) { return x.id === id; })[0] || PAIRS[0];
    load(p);
    root.style.setProperty('--font-body', p.body + ', ' + SYS);
    root.style.setProperty('--font-head', p.head + ', Georgia, serif');
    store.setItem(PAIR, p.id);
    return p.id;
  }

  var current = apply(store.getItem(PAIR) || PAIRS[0].id);

  function buildPanel() {
    var panel = document.createElement('div');
    panel.className = 'font-preview';
    var html = '<div class="font-preview__head"><strong>Font preview</strong>' +
      '<button type="button" class="font-preview__min" aria-label="Minimize">–</button></div>' +
      '<div class="font-preview__list">';
    PAIRS.forEach(function (p) {
      html += '<label><input type="radio" name="fp" value="' + p.id + '"' + (p.id === current ? ' checked' : '') + '> ' +
        p.name + (p.note ? ' <em>(' + p.note + ')</em>' : '') + '</label>';
    });
    html += '</div><p class="font-preview__note">Only visible to you. Use <code>?fonts=off</code> to close.</p>';
    panel.innerHTML = html;
    panel.addEventListener('change', function (e) {
      if (e.target.name === 'fp') {
        PAIRS.forEach(load); // warm up the rest so switching feels instant
        current = apply(e.target.value);
      }
    });
    panel.querySelector('.font-preview__min').addEventListener('click', function () {
      panel.classList.toggle('is-min');
    });
    document.body.appendChild(panel);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildPanel);
  else buildPanel();
})();
