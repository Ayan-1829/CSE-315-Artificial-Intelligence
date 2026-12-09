/* Three learning levels: 1 Beginner, 2 Intermediate (default), 3 Expert.
   Markup (written by _tools/levels/apply.py):
     data-lv="2|3"        on a slide or any element: shown from that level up (Beginner hides 2 and 3, Intermediate hides 3)
     data-lv-only="1"     shown only at the listed level(s), e.g. "1" or "1,2" (a shorter wording for Beginner)
     #n=N                 a link to slide N of the FULL deck (Expert numbering); turned into the slide's place at this level
   The script runs before core.js / slides.js / book.js and simply removes what the reader's level leaves out, so the
   slide engine, counters, book view and fitters see an ordinary, shorter deck. #s=N keeps meaning "Nth slide shown". */
(function () {
  var me = (document.currentScript && document.currentScript.getAttribute('src')) || '';
  var ROOT = me.replace(/js\/levels\.js(\?.*)?$/, '');
  var ROOTP = ROOT ? new URL(ROOT, location.href).pathname : '/';
  var K = 'course-level:' + ROOTP;
  var NAMES = { 1: 'Beginner', 2: 'Intermediate', 3: 'Expert' };
  var BN = { 'Beginner': 'প্রাথমিক', 'Intermediate': 'মধ্যম', 'Expert': 'বিশেষজ্ঞ', 'Level': 'স্তর',
    'Beginner: only the essentials': 'প্রাথমিক: শুধু মূল বিষয়গুলো',
    'Intermediate: the full course (default)': 'মধ্যম: পুরো কোর্স (ডিফল্ট)',
    'Expert: everything, plus in-depth slides': 'বিশেষজ্ঞ: সবকিছু, সাথে গভীর আলোচনার স্লাইড',
    'Learning level': 'শেখার স্তর',
    'Only the essentials': 'শুধু মূল বিষয়গুলো', 'The full course': 'পুরো কোর্স', 'Everything, in depth': 'সবকিছু, গভীরভাবে' };
  var DESC = { 1: 'Only the essentials', 2: 'The full course', 3: 'Everything, in depth' };
  var isBn = function () {
    var l = document.documentElement.getAttribute('data-lang') || document.documentElement.lang || '';
    return /^bn/.test(l);
  };
  var L = function (s) { return isBn() && BN[s] ? BN[s] : s; };

  function parse(v) {
    v = String(v || '').toLowerCase();
    if (v === '1' || v === 'beginner' || v === 'easy' || v === 'b') return 1;
    if (v === '3' || v === 'expert' || v === 'hard' || v === 'x') return 3;
    if (v === '2' || v === 'intermediate' || v === 'mid' || v === 'medium' || v === 'i') return 2;
    return 0;
  }
  var q = /[?&]level=([^&#]+)/.exec(location.search);
  var lv = q ? parse(decodeURIComponent(q[1])) : 0;
  try {
    if (lv) localStorage.setItem(K, String(lv));
    else lv = parse(localStorage.getItem(K));
  } catch (e) { /* storage blocked */ }
  if (!lv) lv = 2;
  document.documentElement.setAttribute('data-level', String(lv));

  function shown(el) {
    var a = el.getAttribute('data-lv');
    if (a && +a > lv) return false;
    var o = el.getAttribute('data-lv-only');
    if (o && (',' + o.replace(/\s/g, '') + ',').indexOf(',' + lv + ',') < 0) return false;
    return true;
  }

  /* ---- slides ---- */
  var all = Array.prototype.slice.call(document.querySelectorAll('section.slide'));
  all.forEach(function (s, i) { s.setAttribute('data-n0', String(i + 1)); });
  var vis = all.filter(shown);
  if (all.length && !vis.length) vis = all.slice(0, 1);
  all.forEach(function (s) { if (vis.indexOf(s) < 0 && s.parentNode) s.parentNode.removeChild(s); });
  /* pieces inside the slides that are kept */
  Array.prototype.slice.call(document.querySelectorAll('[data-lv],[data-lv-only]')).forEach(function (el) {
    if (el.matches && el.matches('section.slide')) return;
    if (!shown(el) && el.parentNode) el.parentNode.removeChild(el);
  });

  /* full-deck number N -> place among the slides shown (the next slide shown when N itself is left out) */
  function toVis(N, back) {
    if (!vis.length) return 1;
    if (back) { for (var b = vis.length - 1; b >= 0; b--) if (+vis[b].getAttribute('data-n0') <= N) return b + 1; return 1; }
    for (var i = 0; i < vis.length; i++) if (+vis[i].getAttribute('data-n0') >= N) return i + 1;
    return vis.length;
  }
  function isShownN(N) {
    for (var i = 0; i < vis.length; i++) if (+vis[i].getAttribute('data-n0') === N) return true;
    return false;
  }
  if (all.length) {
    /* #n=N&back (a level switch): the nearest slide shown at or before N, so the reader does not skip ahead */
    var m = /[#&]n=(\d+)(&back)?/.exec(location.hash || '');
    if (m) {
      var v = toVis(+m[1], !!m[2]);
      try { history.replaceState(history.state, '', location.pathname + location.search + '#s=' + v); }
      catch (e) { location.hash = 's=' + v; }
    }
    /* outline lists: a topic whose slides are all left out at this level disappears from the list */
    Array.prototype.slice.call(document.querySelectorAll('.outline-list')).forEach(function (ol) {
      var items = Array.prototype.slice.call(ol.querySelectorAll('li > a[href^="#n="]'));
      items.forEach(function (a, k) {
        var N = +a.getAttribute('href').slice(3);
        if (isShownN(N)) return;
        var nextN = k + 1 < items.length ? +items[k + 1].getAttribute('href').slice(3) : 1e9;
        /* a topic also ends at the chapter's closing slides (quiz, summary, practice) */
        for (var j = N; j < all.length && j + 1 < nextN; j++) {
          var sj = all[j];
          if (sj.querySelector('.quiz-host') || /^(Quiz|Summary|Key takeaways|Practice|Exercises|Wrap-up|Recap)\b/i.test(sj.getAttribute('data-title') || '')) { nextN = j + 1; break; }
        }
        var v = toVis(N), sv = vis[v - 1];
        if (!sv || +sv.getAttribute('data-n0') >= nextN || +sv.getAttribute('data-n0') < N) {
          var li = a.parentNode; if (li && li.parentNode) li.parentNode.removeChild(li);
        }
      });
    });
    Array.prototype.slice.call(document.querySelectorAll('a[href^="#n="]')).forEach(function (a) {
      a.setAttribute('href', '#s=' + toVis(+a.getAttribute('href').slice(3)));
    });
  }

  /* ---- switching level: reload on the same place ---- */
  function currentN() {
    var s = document.querySelector('section.slide.active') || null;
    return s ? +s.getAttribute('data-n0') : 0;
  }
  function setLevel(n) {
    n = parse(n) || 2;
    try { localStorage.setItem(K, String(n)); } catch (e) { /* ignore */ }
    var N = currentN();
    var search = location.search.replace(/([?&])level=[^&#]*&?/, '$1').replace(/[?&]$/, '');
    var hash = N ? '#n=' + N + '&back' : location.hash;
    try { history.replaceState(history.state, '', location.pathname + search + hash); } catch (e) { /* ignore */ }
    location.reload();
  }

  /* the Level switch that book.js puts in the ☰ menu */
  function control() {
    var wrap = document.createElement('div');
    wrap.className = 'lv-ctl';
    wrap.setAttribute('role', 'radiogroup');
    wrap.setAttribute('aria-label', L('Learning level'));
    wrap.setAttribute('data-new', 'levels');
    [1, 2, 3].forEach(function (n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lv-b';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(n === lv));
      b.setAttribute('data-no-i18n', '');
      var tip = n === 1 ? 'Beginner: only the essentials' : n === 2 ? 'Intermediate: the full course (default)' : 'Expert: everything, plus in-depth slides';
      b.title = L(tip);
      b.innerHTML = '<span class="lv-bars" aria-hidden="true">' + [1, 2, 3].map(function (k) { return '<i class="' + (k <= n ? 'on' : '') + '"></i>'; }).join('') + '</span><span class="lv-txt"><span class="lv-name"></span><span class="lv-desc"></span></span>';
      b.querySelector('.lv-name').textContent = L(NAMES[n]);
      b.querySelector('.lv-desc').textContent = L(DESC[n]);
      b.addEventListener('click', function (e) { e.stopPropagation(); if (n !== lv) setLevel(n); });
      wrap.appendChild(b);
    });
    return wrap;
  }
  /* small note beside the slide counter, so a reader knows some slides are left out */
  function footNote() {
    var c = document.getElementById('counter');
    if (!c || document.getElementById('lv-now')) return;
    var t = document.createElement('span');
    t.id = 'lv-now';
    t.className = 'lv-now';
    t.setAttribute('data-no-i18n', '');
    t.textContent = L(NAMES[lv]);
    t.title = L('Learning level');
    /* keep the tag next to the counter: the footer spreads its own children apart */
    var w = document.createElement('span');
    w.className = 'lv-cwrap';
    c.parentNode.insertBefore(w, c);
    w.appendChild(c);
    w.appendChild(t);
  }
  function relabel() {
    var t = document.getElementById('lv-now'); if (t) t.textContent = L(NAMES[lv]);
    Array.prototype.forEach.call(document.querySelectorAll('.lv-ctl .lv-b'), function (b, i) {
      b.querySelector('.lv-name').textContent = L(NAMES[i + 1]);
      b.querySelector('.lv-desc').textContent = L(DESC[i + 1]);
      b.title = L(i === 0 ? 'Beginner: only the essentials' : i === 1 ? 'Intermediate: the full course (default)' : 'Expert: everything, plus in-depth slides');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.lv-ctl'), function (w) { w.setAttribute('aria-label', L('Learning level')); });
  }
  if (typeof MutationObserver === 'function') {
    new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang', 'lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', footNote); else footNote();

  /* ---- "new" dots (user, 2026-12-08: "For any new updates, use small red circular notification on the area") ----
     A small red dot marks a new feature until the reader has seen it. NEWS lists each feature with the last day it
     counts as new; mark its place with data-new="<key>" (the Level switch is marked here). The ☰ button carries a dot
     while its menu holds an unseen feature; opening the menu and closing it again (or clicking the marked item) counts
     as seen, remembered per course in this browser. To announce a later update, add a key and put data-new on it. */
  var NEWS = { levels: '2027-03-08' };
  var NK = 'course-new-seen:' + ROOTP;
  function seenList() { try { return JSON.parse(localStorage.getItem(NK) || '[]') || []; } catch (e) { return []; } }
  function isNew(k) {
    var u = NEWS[k];
    return !!u && Date.now() <= new Date(u + 'T23:59:59').getTime() && seenList().indexOf(k) < 0;
  }
  function markSeen(keys) {
    var s = seenList(), ch = false;
    keys.forEach(function (k) { if (k && s.indexOf(k) < 0) { s.push(k); ch = true; } });
    if (ch) try { localStorage.setItem(NK, JSON.stringify(s)); } catch (e) { /* ignore */ }
  }
  function dot(el, on) {
    var d = el.querySelector(':scope > i.nd-dot'), s = el.querySelector(':scope > .nd-sr');
    var al = el.getAttribute('aria-label');
    if (on && !d) {
      d = document.createElement('i');
      d.className = 'nd-dot';
      d.setAttribute('aria-hidden', 'true');
      el.appendChild(d);
      /* the dot is colour only: screen readers hear "(new)" instead */
      s = document.createElement('span');
      s.className = 'nd-sr';
      s.textContent = ' (new)';
      el.appendChild(s);
      if (al && !/ \(new\)$/.test(al)) el.setAttribute('aria-label', al + ' (new)');
    } else if (!on && d) {
      d.parentNode.removeChild(d);
      if (s) s.parentNode.removeChild(s);
      if (al) el.setAttribute('aria-label', al.replace(/ \(new\)$/, ''));
    }
    el.classList.toggle('nd-on', !!on);
  }
  function paintNew() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-new]'), function (el) {
      var on = isNew(el.getAttribute('data-new'));
      /* in the ☰ menu the dot sits after the section's heading ("LEVEL ●") */
      var sec = el.closest && el.closest('.bk-sec'), h = sec && sec.querySelector('.bk-sec-h');
      if (h) { dot(h, on); el.classList.toggle('nd-on', on); } else dot(el, on);
    });
    var btn = document.getElementById('bk-menu-btn'), pop = document.getElementById('bk-pop');
    if (btn && pop) dot(btn, !!pop.querySelector('[data-new].nd-on'));
  }
  var hooked = false;
  function hookMenu() {
    var btn = document.getElementById('bk-menu-btn'), pop = document.getElementById('bk-pop');
    if (!btn || !pop || hooked) return !!hooked;
    hooked = true;
    var wasOpen = false;
    new MutationObserver(function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      if (wasOpen && !open) {
        markSeen(Array.prototype.map.call(pop.querySelectorAll('[data-new].nd-on'), function (el) { return el.getAttribute('data-new'); }));
        paintNew();
      }
      wasOpen = open;
    }).observe(btn, { attributes: true, attributeFilter: ['aria-expanded'] });
    paintNew();
    return true;
  }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('[data-new]');
    if (el) { markSeen([el.getAttribute('data-new')]); paintNew(); }
  }, true);
  function startNew() {
    paintNew();
    if (hookMenu() || typeof MutationObserver !== 'function') return;
    /* book.js builds the ☰ menu after this script has run */
    var mo = new MutationObserver(function () { if (hookMenu()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 10000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startNew); else startNew();

  window.LV = { level: lv, name: NAMES[lv], set: setLevel, control: control, toVis: toVis, label: L, paintNew: paintNew };
})();
