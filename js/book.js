/* ===================== book.js : the ☰ menu and the book view =====================
   Shared by every GUB course site. Source: GUB/_tools/book (book.py copies it to <site>/js/).

   Every page: the top bar keeps only the main links; Dark mode, language, full screen, Help,
   Feedback and the less-used pages move into one ☰ menu (the buttons are moved, not rebuilt,
   so their own scripts keep working).

   Deck pages: a Slides | Book switch. Book view shows the whole chapter as one scrolling page,
   with the contents on the left: chapters → topics (the chapter's Outline) → sub-topics (slide
   titles). "… (cont.)" slides join the slide before them. The choice is remembered per site.
   The slide in view gets the class "active", so progress, analytics and the tools that follow
   the current slide keep working. Needs js/book-data.js (window.BOOK_DATA) for the other chapters. */
(function () {
  'use strict';
  if (window.__bookView) return;
  window.__bookView = true;

  var D = window.BOOK_DATA || { chapters: [], pages: [] };
  var me = (document.currentScript && document.currentScript.src) || '';
  var ROOT = me.replace(/js\/book\.js(\?.*)?$/, '');
  var ROOTP = ROOT ? new URL(ROOT, location.href).pathname : '/';
  var K_VIEW = 'course-view:' + ROOTP, K_LAST = 'course-book-last:' + ROOTP, K_SIDE = 'course-book-side:' + ROOTP;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------- words (Bengali follows lang.js: <html data-lang="bn">) ---------- */
  var BN = {
    'Menu': 'মেনু', 'Book': 'বই', 'Slides': 'স্লাইড', 'Book view': 'বই আকারে', 'Contents': 'সূচিপত্র',
    'Settings': 'সেটিংস', 'Level': 'স্তর', 'More: level, theme, pages, feedback': 'আরও: স্তর, থিম, পৃষ্ঠা, মতামত', 'Pages': 'পৃষ্ঠা', 'Help and feedback': 'সাহায্য ও মতামত', 'Feedback': 'মতামত', 'Slide list': 'স্লাইড তালিকা',
    'Next chapter': 'পরের অধ্যায়', 'Previous chapter': 'আগের অধ্যায়', 'All chapters': 'সব অধ্যায়',
    'Introduction': 'ভূমিকা', 'Practice and review': 'অনুশীলন ও পুনরালোচনা', 'Slide': 'স্লাইড', 'Home': 'হোম',
    'Read as slides': 'স্লাইড আকারে পড়ুন', 'Read as a book: the whole chapter on one page': 'বই আকারে পড়ুন: পুরো অধ্যায় এক পাতায়',
    'Show or hide the contents': 'সূচিপত্র দেখান বা লুকান', 'More: settings, pages, help': 'আরও: সেটিংস, পৃষ্ঠা, সাহায্য', 'More: theme, pages, feedback': 'আরও: থিম, পৃষ্ঠা, মতামত',
    'Open this part as a slide': 'এই অংশটি স্লাইডে খুলুন', 'Hide the sidebar': 'পাশের তালিকা লুকান', 'Show the sidebar': 'পাশের তালিকা দেখান', 'Show the topics': 'টপিকগুলো দেখান', 'Show the sub-topics': 'উপ-টপিকগুলো দেখান', 'End of chapter': 'অধ্যায় শেষ'
  };
  var isBn = function () { return document.documentElement.getAttribute('data-lang') === 'bn'; };
  var L = function (s) { return (isBn() && BN[s]) || s; };
  function relabel() {
    document.querySelectorAll('[data-bk-l]').forEach(function (el) { el.textContent = L(el.getAttribute('data-bk-l')); });
    document.querySelectorAll('[data-bk-t]').forEach(function (el) { var t = L(el.getAttribute('data-bk-t')); el.title = t; el.setAttribute('aria-label', t); });
    document.querySelectorAll('[data-bk-n]').forEach(function (el) { el.textContent = L('Slide') + ' ' + el.getAttribute('data-bk-n'); });
  }
  new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  /* ---------- tiny DOM helpers ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    for (var k in attrs || {}) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'html') el.innerHTML = attrs[k]; else el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null) continue;
      (Array.isArray(c) ? c : [c]).forEach(function (x) { if (x != null) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
    }
    return el;
  }
  var lbl = function (s) { return h('span', { 'data-bk-l': s, 'data-no-i18n': true }, L(s)); };
  var SVG = function (d) { return '<svg class="btn-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    menu: SVG('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    book: SVG('<path d="M12 6.5C10.3 5.2 7.8 4.5 4 4.5v13c3.8 0 6.3.7 8 2 1.7-1.3 4.2-2 8-2v-13c-3.8 0-6.3.7-8 2Z"/><path d="M12 6.5v13"/>'),
    slides: SVG('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>'),
    sideOn: SVG('<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16"/><path d="M5.5 8h1.5M5.5 11h1.5M5.5 14h1.5" stroke-width="1.6"/><path d="m15.5 10-2 2 2 2"/>'),
    chevL: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    sideOff: SVG('<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16"/><path d="m13.5 10 2 2-2 2"/>'),
    chev: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>'
  };
  var url = function (f) { return ROOT + f; };

  /* which chapter is this page? */
  var here = decodeURIComponent(location.pathname);
  var curIdx = -1;
  D.chapters.forEach(function (c, i) { if (curIdx < 0 && here.slice(-c.f.length - 1) === '/' + c.f) curIdx = i; });

  /* ============================ the ☰ menu ============================ */
  var pop = null, popBtn = null;
  function section(title, items) {
    items = items.filter(Boolean);
    if (!items.length) return null;
    return h('div', { class: 'bk-sec' }, h('p', { class: 'bk-sec-h' }, lbl(title)), items);
  }
  function openPop(show) {
    if (!pop) return;
    var on = typeof show === 'boolean' ? show : pop.hidden;
    if (on) {
      var r = popBtn.getBoundingClientRect();
      pop.style.top = Math.round(r.bottom + 6) + 'px';
      pop.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
    }
    pop.hidden = !on;
    popBtn.setAttribute('aria-expanded', String(on));
  }
  /* learning levels (_tools/levels/levels.js): Beginner | Intermediate | Expert, first in the menu */
  function levelSec() { return window.LV && window.LV.control ? section('Level', [window.LV.control()]) : null; }
  function buildMenu(bar, groups) {
    popBtn = h('button', { type: 'button', class: 'btn sm bk-menu-btn', id: 'bk-menu-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-controls': 'bk-pop', 'data-bk-t': window.LV ? 'More: level, theme, pages, feedback' : 'More: theme, pages, feedback', 'data-no-i18n': true, html: IC.menu }, lbl('Menu'));
    pop = h('div', { class: 'bk-pop', id: 'bk-pop', role: 'menu', hidden: true }, groups);
    bar.appendChild(popBtn);
    popBtn.classList.add('bk-bar-b'); iconOnly(popBtn);
    var host = bar.classList.contains('bk-tools') ? bar.parentNode : bar;
    host.parentNode.insertBefore(pop, host.nextSibling);
    popBtn.addEventListener('click', function (e) { e.stopPropagation(); openPop(); });
    document.addEventListener('click', function (e) {
      if (pop.hidden || pop.contains(e.target) || popBtn.contains(e.target)) return;
      openPop(false);
    });
    pop.addEventListener('click', function (e) {
      var t = e.target.closest('a, button');
      if (!t) return;
      /* keep the menu open for the switches people may flip twice (theme, language) */
      if (t.id === 'btn-theme' || t.id === 'btn-lang') return;
      setTimeout(function () { openPop(false); }, 0);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) { openPop(false); popBtn.focus(); } });
    window.addEventListener('resize', function () { openPop(false); });
  }
  var take = function (id) { return document.getElementById(id); };
  /* The bar's tools are icons only, in one group styled like the Slides | Book switch; resting on one shows what it
     does (data-bk-tip, drawn by book.css). The button's own title becomes that label, and stays in step when another
     script changes it (lang.js retitles its button when the language changes). */
  var tipObs = typeof MutationObserver === 'function' ? new MutationObserver(function (ms) {
    ms.forEach(function (m) { if (m.target.hasAttribute('title')) tipify(m.target); });
  }) : null;
  function tipify(b) {
    var t = (b.hasAttribute('data-bk-t') ? L(b.getAttribute('data-bk-t')) : '') || b.getAttribute('title') || b.getAttribute('aria-label') || (b.textContent || '').trim();
    if (!t) return;
    b.setAttribute('data-bk-tip', t);
    if (!b.hasAttribute('aria-label') || b.dataset.bkAria) { b.setAttribute('aria-label', t); b.dataset.bkAria = '1'; }
    b.removeAttribute('title');   /* no second, browser-drawn tooltip */
  }
  function iconOnly(b) {
    if (!b) return;
    tipify(b);
    if (tipObs) tipObs.observe(b, { attributes: true, attributeFilter: ['title'] });
  }
  function toolGroup(bar, btns) {
    var g = h('div', { class: 'bk-seg bk-tools', role: 'group', 'aria-label': 'Tools' });
    btns.forEach(function (b) { if (b) { b.classList.add('bk-bar-b'); g.appendChild(b); iconOnly(b); } });
    bar.appendChild(g);
    return g;
  }
  var pageLink = function (p) { return h('a', { class: 'bk-link', href: url(p.f), role: 'menuitem' }, p.t); };

  /* ============================ deck pages ============================ */
  var deck = document.getElementById('deck');
  var deckBar = document.querySelector('.deck-bar');
  var actions = document.querySelector('.deck-actions');
  if (deck && deckBar && actions) deckPage();
  else siteHeader();

  function siteHeader() {
    var head = document.querySelector('.site-header');
    if (!head) return;
    var tools = head.querySelector('.head-tools');
    var nav = head.querySelector('.topnav');
    if (!tools) { tools = h('div', { class: 'head-tools' }); head.insertBefore(tools, nav || null); }
    /* the first three links stay in the bar (and the page you are on); the rest go into the menu */
    var more = [];
    if (nav) {
      Array.prototype.slice.call(nav.querySelectorAll('a')).forEach(function (a, i) {
        if (i < 3 || a.getAttribute('aria-current') === 'page') return;
        a.classList.add('bk-link'); a.setAttribute('role', 'menuitem'); more.push(a);
      });
    }
    var navHrefs = nav ? Array.prototype.map.call(nav.querySelectorAll('a'), function (a) { return a.href; }) : [];
    (D.pages || []).forEach(function (p) {
      if (navHrefs.indexOf(new URL(url(p.f), location.href).href) < 0) more.push(pageLink(p));
    });
    var bookLink = null;
    if (D.chapters.length) {
      var last = store.get(K_LAST);
      var first = D.chapters.some(function (c) { return c.f === last; }) ? last : D.chapters[0].f;
      bookLink = h('a', { class: 'btn sm bk-book-link', href: url(first) + '?view=book', 'data-bk-t': 'Read as a book: the whole chapter on one page', 'data-no-i18n': true, html: IC.book }, lbl('Book view'));
    }
    var group = toolGroup(tools, [bookLink, take('btn-lang'), take('btn-help')]);
    buildMenu(group, [levelSec(), section('Pages', more), section('Settings', [take('btn-theme')]), section('Feedback', [take('btn-feedback')])]);
  }

  function deckPage() {
    var slides = Array.prototype.slice.call(deck.querySelectorAll('.slide'));
    if (!slides.length) return;
    var engine = null;
    Object.keys(window).some(function (k) { if (/Slides$/.test(k) && window[k] && typeof window[k].go === 'function') { engine = window[k]; return true; } return false; });
    var titleOf = function (s) { return s.getAttribute('data-title') || ''; };
    var CONT = /\s*\((?:cont\.?|continued)\)\s*$|\s+\(continued\)$/i;
    var base = function (t) { return t.replace(CONT, '').trim(); };

    /* ---- the chapter's structure: outline → topics; slide titles → sub-topics ---- */
    var outlineIdx = -1;
    slides.some(function (s, i) {
      if (s.querySelector('.outline-list') || (/^(Outline|Contents|Topics in this chapter|In this chapter)$/.test(titleOf(s)) && s.querySelector('a[href^="#s="]'))) { outlineIdx = i; return true; }
      return false;
    });
    slides.forEach(function (s, i) {
      if (i === outlineIdx) s.classList.add('bk-skip');
      var t = titleOf(s);
      if (i > 0 && CONT.test(t) && base(t) === base(titleOf(slides[i - 1]))) s.classList.add('bk-cont');
    });
    var groups = [], last = 0;
    /* some outlines point at stale slide numbers: when the target slide belongs to another section,
       use the first slide whose kicker (section name) or title is the entry's name (same rule as book.py) */
    var norm = function (s) { return String(s || '').replace(/\( \)/g, '()').replace(/’/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); };
    var kick = slides.map(function (s) { var k = s.querySelector('.kicker'); return norm(k && k.textContent); });
    var ntit = slides.map(function (s) { return norm(titleOf(s)); });
    var find = function (arr, key) { for (var i = 0; i < arr.length; i++) if (arr[i] === key) return i + 1; return 0; };
    var shift = 0, prev = 0;
    if (outlineIdx >= 0) {
      Array.prototype.forEach.call(slides[outlineIdx].querySelectorAll('a[href^="#s="]'), function (a) {
        var n0 = parseInt(a.getAttribute('href').slice(3), 10), n = n0, key = norm(a.textContent);
        if (!(n > 0 && n <= slides.length && (ntit[n - 1] === key || kick[n - 1] === key))) {
          var hit = find(kick, key) || find(ntit, key);
          if (hit) n = hit; else if (n <= prev) n += shift;   /* stale and nameless: move it as far as the entry before it moved */
        }
        shift = n - n0; prev = n;
        if (!(n > outlineIdx + 1) || n > slides.length || n <= last) return;
        groups.push({ n: n, html: a.innerHTML }); last = n;
      });
    }
    if (!groups.length) {   /* no outline: every slide is a topic */
      slides.forEach(function (s, i) { if (i > 0 && !s.classList.contains('bk-skip') && !s.classList.contains('bk-cont')) groups.push({ n: i + 1, html: null }); });
    } else {
      var firstN = outlineIdx === 1 ? 3 : 2;
      if (firstN < groups[0].n) groups.unshift({ n: firstN, key: 'Introduction' });
      for (var i = Math.max(last, 1); i < slides.length; i++) {
        if (/^(Worked example|Practice \(|Practice$)/.test(titleOf(slides[i]))) { if (i + 1 > last) groups.push({ n: i + 1, key: 'Practice and review' }); break; }
      }
    }
    var headHtml = function (s) { var h2 = s.querySelector('.slide-inner > h2, .slide-inner h2'); return h2 ? h2.innerHTML : null; };

    /* ---- the contents (inside #deck, so lang.js translates the titles with the slides) ----
       chapters → topics (6.1, 6.2 …) → sub-topics (6.1.1 …); chapters and topics open and close */
    var itemFor = {};   /* slide number → its link in the contents */
    var chapNo = function (c, ci) { var m = /^\d+$/.exec(String(c && c.n || '').trim()); return m ? m[0] : (c ? '' : String(ci + 1)); };
    var num = function (prefix, k) { return prefix ? prefix + '.' + k : String(k); };
    var numSpan = function (t) { return h('span', { class: 'bk-n', 'data-no-i18n': true }, t); };
    var chev = function (label, open) { return h('button', { type: 'button', class: 'bk-exp', 'aria-expanded': String(!!open), 'data-bk-t': label, 'data-no-i18n': true, html: IC.chev }); };
    function topic(no, label, href, subs) {   /* label: a node, or html; subs: [{no, html|text, href, n}] */
      var ga = h('a', { class: 'bk-g-a', href: href }, numSpan(no));
      var gt = h('span', { class: 'bk-t' });
      if (typeof label === 'string') gt.innerHTML = label; else gt.appendChild(label);
      ga.appendChild(gt);
      var li = h('li', { class: 'bk-g' });
      var row = h('div', { class: 'bk-g-row' });
      li.appendChild(row);
      if (subs.length) {
        var exp = chev('Show the sub-topics', false);
        exp.addEventListener('click', function () { var o = li.classList.toggle('open'); exp.setAttribute('aria-expanded', String(o)); delete li.dataset.auto; });
        row.appendChild(exp);
        var items = h('ol', { class: 'bk-is' });
        subs.forEach(function (x) {
          var a = h('a', { href: x.href }, numSpan(x.no));
          var t = h('span', { class: 'bk-t' });
          if (x.html != null) t.innerHTML = x.html; else t.textContent = x.text;
          a.appendChild(t);
          if (x.n) itemFor[x.n] = a;
          items.appendChild(h('li', null, a));
        });
        row.appendChild(ga); li.appendChild(items);
      } else { row.appendChild(h('span', { class: 'bk-exp-sp' })); row.appendChild(ga); }
      return { li: li, a: ga };
    }
    var openTopic = function (li, o) { li.classList.toggle('open', o); var b = li.querySelector('.bk-g-row > .bk-exp'); if (b) b.setAttribute('aria-expanded', String(o)); };
    var cno = chapNo(D.chapters[curIdx], curIdx);
    var secHead = {};   /* slide number → the topic heading drawn above it in the book */
    function currentTopics(gl) {
      groups.forEach(function (g, gi) {
        var end = gi + 1 < groups.length ? groups[gi + 1].n - 1 : slides.length;
        var no = num(cno, gi + 1);
        var label = g.key ? lbl(g.key) : (g.html || headHtml(slides[g.n - 1]) || titleOf(slides[g.n - 1]));
        var probe = h('span'); if (typeof label === 'string') probe.innerHTML = label; else probe.textContent = label.textContent;
        var gName = norm(probe.textContent);
        var subs = [], k = 0, firstSame = false;
        for (var n = g.n; n <= end; n++) {
          var s = slides[n - 1];
          if (s.classList.contains('bk-skip') || s.classList.contains('bk-cont')) continue;
          var hh = headHtml(s) || titleOf(s);
          probe.innerHTML = hh;
          if (n === g.n && norm(probe.textContent) === gName) { firstSame = true; continue; }
          k++;
          subs.push({ no: num(no, k), html: hh, href: '#s=' + n, n: n });
          var h2 = s.querySelector('.slide-inner > h2, .slide-inner h2'); if (h2) h2.setAttribute('data-bk-num', num(no, k));
        }
        var t = topic(no, label, '#s=' + g.n, subs);
        itemFor[g.n] = t.a;
        if (firstSame) { var fh = slides[g.n - 1].querySelector('.slide-inner > h2, .slide-inner h2'); if (fh) fh.setAttribute('data-bk-num', no); }
        else {   /* the topic's own heading, shown in the book above its first part */
          var sec = h('h2', { class: 'bk-topic' }, h('span', { class: 'bk-topic-n', 'data-no-i18n': true }, no));
          var st = h('span'); if (typeof label === 'string') st.innerHTML = label; else st.appendChild(lbl(g.key));
          sec.appendChild(st);
          slides[g.n - 1].parentNode.insertBefore(sec, slides[g.n - 1]);
          secHead[g.n] = sec;
        }
        gl.appendChild(t.li);
      });
    }
    var chapterList = h('ol', { class: 'bk-chs' });
    D.chapters.forEach(function (c, ci) {
      var cur = ci === curIdx;
      var gl = h('ol', { class: 'bk-gs' });
      var exp = chev('Show the topics', cur);
      var li = h('li', { class: 'bk-ch' + (cur ? ' cur open' : '') },
        h('div', { class: 'bk-ch-row' }, exp,
          h('a', { class: 'bk-ch-a', href: cur ? '#s=1' : url(c.f) }, c.n ? h('span', { class: 'bk-n', 'data-no-i18n': true }, c.n) : null, h('span', { class: 'bk-ch-t' }, c.t))),
        gl);
      if (cur) { itemFor[1] = li.querySelector('.bk-ch-a'); }
      exp.addEventListener('click', function () { var o = li.classList.toggle('open'); exp.setAttribute('aria-expanded', String(o)); });
      if (cur) currentTopics(gl);
      else {
        var pre = chapNo(c, ci);
        (c.g || []).forEach(function (g, gi) {
          var no = num(pre, gi + 1);
          var label = g[1] === 'Introduction' || g[1] === 'Practice and review' ? lbl(g[1]) : h('span', null, g[1]);
          /* another chapter: its numbers are full-deck numbers, so with learning levels they go as #n= (levels.js maps them) */
          var HN = window.LV ? '#n=' : '#s=';
          var subs = (g[2] || []).map(function (x, k) { return { no: num(no, k + 1), text: x[1], href: url(c.f) + HN + x[0] }; });
          gl.appendChild(topic(no, label, url(c.f) + HN + g[0], subs).li);
        });
      }
      chapterList.appendChild(li);
    });
    if (curIdx < 0) {   /* a deck the data does not know: list this chapter alone */
      var only = h('li', { class: 'bk-ch cur open' }, h('div', { class: 'bk-ch-row' }, h('a', { class: 'bk-ch-a', href: '#s=1' }, h('span', { class: 'bk-ch-t' }, titleOf(slides[0])))), h('ol', { class: 'bk-gs' }));
      currentTopics(only.lastChild);
      chapterList.appendChild(only);
    }
    /* the sidebar's own hide button (top right of the sidebar) and a handle on the line between sidebar and page */
    var tocBtn = h('button', { type: 'button', class: 'bk-side-btn', id: 'bk-side-btn', 'aria-controls': 'bk-toc', 'aria-expanded': 'true', 'data-bk-t': 'Hide the sidebar', 'data-no-i18n': true, html: IC.sideOn });
    var rail = h('button', { type: 'button', class: 'bk-rail', id: 'bk-rail', 'aria-controls': 'bk-toc', 'aria-expanded': 'true', 'data-bk-t': 'Hide the sidebar', 'data-no-i18n': true },
      h('span', { class: 'bk-knob', html: IC.chevL }));
    var toc = h('nav', { class: 'bk-toc', id: 'bk-toc', 'aria-label': 'Contents' },
      h('div', { class: 'bk-toc-head' },
        h('div', { class: 'bk-toc-id' }, h('a', { class: 'bk-home', href: url('index.html') }, lbl('All chapters')), D.course ? h('p', { class: 'bk-course' }, D.course) : null),
        tocBtn),
      chapterList);
    deck.insertBefore(toc, deck.firstChild);
    deck.insertBefore(rail, toc.nextSibling);

    /* "Slide N" on each part, and the chapter links at the end */
    slides.forEach(function (s, i) {
      if (i === 0 || s.classList.contains('bk-skip') || s.classList.contains('bk-cont')) return;
      var a = h('a', { class: 'bk-slno', href: '#s=' + (i + 1), 'data-bk-to': String(i + 1), 'data-bk-n': String(i + 1), 'data-bk-t': 'Open this part as a slide', 'data-no-i18n': true });
      s.insertBefore(a, s.firstChild);
    });
    var prevC = curIdx > 0 ? D.chapters[curIdx - 1] : null, nextC = curIdx >= 0 && curIdx + 1 < D.chapters.length ? D.chapters[curIdx + 1] : null;
    var endNav = h('nav', { class: 'bk-end', 'aria-label': 'Chapters' },
      h('p', { class: 'bk-end-h' }, lbl('End of chapter')),
      h('div', { class: 'bk-end-row' },
        prevC ? h('a', { class: 'bk-end-a prev', href: url(prevC.f) }, h('small', null, lbl('Previous chapter')), h('b', null, (prevC.n ? prevC.n + ' · ' : '') + prevC.t)) : h('span'),
        nextC ? h('a', { class: 'bk-end-a next', href: url(nextC.f) }, h('small', null, lbl('Next chapter')), h('b', null, (nextC.n ? nextC.n + ' · ' : '') + nextC.t))
          : h('a', { class: 'bk-end-a next', href: url('index.html') }, h('small', null, lbl('Home')), h('b', null, lbl('All chapters')))));
    deck.appendChild(endNav);

    /* ---- top bar: Slides | Book, Contents, ☰ ---- */
    var bSlides = h('button', { type: 'button', class: 'bk-seg-b', 'data-view': 'slides', 'aria-pressed': 'true', 'data-bk-t': 'Read as slides', 'data-no-i18n': true, html: IC.slides }, lbl('Slides'));
    var bBook = h('button', { type: 'button', class: 'bk-seg-b', 'data-view': 'book', 'aria-pressed': 'false', 'data-bk-t': 'Read as a book: the whole chapter on one page', 'data-no-i18n': true, html: IC.book }, lbl('Book'));
    /* data-scroll-ok: core.js's scroll guard (steady) must not put the page back where it was when the switch was pressed */
    var seg = h('div', { class: 'bk-seg', role: 'group', 'aria-label': 'View', 'data-scroll-ok': true }, bSlides, bBook);
    var listBtn = take('btn-menu');
    if (listBtn) {   /* the slide list keeps its button, renamed, in the menu */
      Array.prototype.forEach.call(listBtn.querySelectorAll('span'), function (sp) { sp.classList.add('bk-hide-l'); });
      listBtn.appendChild(lbl('Slide list'));
    }
    var settings = [take('btn-theme'), listBtn];
    var pages = [h('a', { class: 'bk-link', href: url('index.html'), role: 'menuitem' }, lbl('All chapters'))].concat((D.pages || []).slice(1).map(pageLink));
    actions.insertBefore(seg, actions.firstChild);
    [bSlides, bBook].forEach(iconOnly);
    var group = toolGroup(actions, [take('btn-lang'), take('btn-fs'), take('btn-help')]);
    buildMenu(group, [levelSec(), section('Settings', settings), section('Pages', pages), section('Feedback', [take('btn-feedback')])]);

    /* ---- switching ---- */
    var on = false, spied = 1;
    var root = document.documentElement;
    function barH() { return Math.round(deckBar.getBoundingClientRect().height); }
    function measure() {
      root.style.setProperty('--bk-bar', barH() + 'px');
      var p = document.querySelector('.deck-progress');
      root.style.setProperty('--bk-top', (barH() + (p ? Math.round(p.getBoundingClientRect().height) : 0)) + 'px');
    }
    function slideTop(n) { var s = secHead[n] || slides[n - 1]; return s.getBoundingClientRect().top + window.pageYOffset - parseFloat(getComputedStyle(root).getPropertyValue('--bk-top') || 0) - 6; }
    function visible(n) { var s = slides[n - 1]; return s && !s.classList.contains('bk-skip'); }
    function goTo(n, smooth) {
      n = Math.max(1, Math.min(slides.length, n || 1));
      while (n > 1 && !visible(n)) n--;
      while (n < slides.length && !visible(n)) n++;
      if (n === 1) window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' });
      else window.scrollTo({ top: Math.max(0, slideTop(n)), behavior: smooth ? 'smooth' : 'instant' });
      spy(n);
      if (!smooth) pin(n);
    }
    /* Right after switching to the book, pictures, demos and fitted boxes still change size for a moment, which
       would leave the reader above or below the part they were on. For 1.5 s the page is kept on that part,
       unless the reader scrolls, taps or presses a key first. */
    var pinN = 0, pinT = 0;
    function pin(n) {
      pinN = n; clearInterval(pinT);
      var t0 = Date.now();
      pinT = setInterval(function () {
        if (!on || !pinN || Date.now() - t0 > 1500) { clearInterval(pinT); pinN = 0; return; }
        var y = pinN === 1 ? 0 : Math.max(0, slideTop(pinN));
        if (Math.abs(window.pageYOffset - y) > 2) { window.scrollTo({ top: y, behavior: 'instant' }); spy(pinN); }
      }, 80);
    }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) {
      window.addEventListener(t, function (e) { if (pinN && !(e.target && e.target.closest && e.target.closest('.bk-seg'))) pinN = 0; }, { capture: true, passive: true });
    });
    /* a part wider than the reading column (two code boxes side by side…) scrolls sideways on its own */
    function markWide() {
      if (!on) return;
      slides.forEach(function (s) {
        s.classList.remove('bk-wide');
        var inner = s.querySelector('.slide-inner') || s;
        if (inner.scrollWidth > inner.clientWidth + 2) s.classList.add('bk-wide');
      });
    }
    function paintSwitch() {
      bSlides.setAttribute('aria-pressed', String(!on)); bBook.setAttribute('aria-pressed', String(on));
      paintSide();
    }
    var narrow = function () { return window.matchMedia('(max-width: 900px)').matches; };
    function sideShown() { var b = document.body.classList; return narrow() ? b.contains('bk-toc-open') : !b.contains('bk-toc-off'); }
    function paintSide() {
      var shown = sideShown(), t = shown ? 'Hide the sidebar' : 'Show the sidebar';
      [tocBtn, rail].forEach(function (b) {
        b.setAttribute('aria-expanded', String(shown));
        b.setAttribute('data-bk-t', t); b.title = L(t); b.setAttribute('aria-label', L(t));
      });
      rail.classList.toggle('closed', !shown);
    }
    function currentSlide() {
      var a = deck.querySelector('.slide.active');
      return a ? slides.indexOf(a) + 1 : 1;
    }
    function hashN() { var m = /s=(\d+)/.exec(location.hash || ''); return m ? parseInt(m[1], 10) : 0; }
    function enter(n, save) {
      if (!on) {
        on = true;
        document.body.classList.add('book-on');
        var sm = take('slide-menu'); if (sm) sm.setAttribute('hidden', '');
        if (listBtn) listBtn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('presenting');
        slides.forEach(function (s) { s.removeAttribute('aria-hidden'); });
        /* drop the sizes the slide-mode fitters gave to pictures (CSE-315, DP II/III) */
        deck.querySelectorAll('[data-fitted]').forEach(function (p) { p.style.maxHeight = ''; p.style.maxWidth = ''; delete p.dataset.fitted; });
        deck.querySelectorAll('.gm-main').forEach(function (m) { m.style.zoom = ''; });
        measure();
        window.dispatchEvent(new Event('resize'));
        setTimeout(markWide, 50);
      }
      paintSwitch();
      if (save) store.set(K_VIEW, 'book');
      if (curIdx >= 0) store.set(K_LAST, D.chapters[curIdx].f);
      goTo(n || currentSlide(), false);
    }
    function leave(n, save) {
      n = n || spied || 1;
      on = false;
      document.body.classList.remove('book-on', 'bk-toc-open');
      paintSwitch();
      if (save) store.set(K_VIEW, 'slides');
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (engine) engine.go(n); else location.hash = 's=' + n;
      window.dispatchEvent(new Event('resize'));
    }
    bSlides.addEventListener('click', function () { if (on) leave(spied, true); });
    bBook.addEventListener('click', function () { if (!on) enter(currentSlide(), true); });
    function toggleSide() {
      if (narrow()) document.body.classList.toggle('bk-toc-open');
      else store.set(K_SIDE, document.body.classList.toggle('bk-toc-off') ? 'off' : 'on');
      paintSide();
      window.dispatchEvent(new Event('resize'));
    }
    tocBtn.addEventListener('click', toggleSide);
    rail.addEventListener('click', toggleSide);
    if (store.get(K_SIDE) === 'off') document.body.classList.add('bk-toc-off');
    document.addEventListener('click', function (e) {   /* the drawer closes when you tap beside it */
      if (!document.body.classList.contains('bk-toc-open') || toc.contains(e.target) || rail.contains(e.target)) return;
      document.body.classList.remove('bk-toc-open'); paintSide();
    });

    /* ---- which part is in view ---- */
    var raf = 0, curLink = null, autoLi = null;
    var progress = document.getElementById('progress-fill');
    function spy(force) {
      raf = 0;
      if (!on) return;
      var n = force || 1;
      if (!force) {
        var line = parseFloat(getComputedStyle(root).getPropertyValue('--bk-top') || 0) + 90;
        for (var i = 0; i < slides.length; i++) {
          if (!visible(i + 1)) continue;
          if (slides[i].getBoundingClientRect().top <= line) n = i + 1; else break;
        }
        if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) {
          for (var j = slides.length; j > 0; j--) if (visible(j)) { if (slides[j - 1].getBoundingClientRect().top < window.innerHeight) n = Math.max(n, j); break; }
        }
      }
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = (max > 0 ? Math.min(100, window.pageYOffset / max * 100) : 100) + '%';
      }
      if (n === spied && deck.querySelector('.slide.active') === slides[n - 1]) return;
      spied = n;
      slides.forEach(function (s, k) { s.classList.toggle('active', k === n - 1); });
      try { history.replaceState(history.state, '', location.pathname + location.search + '#s=' + n); } catch (e) { /* ignore */ }
      var k = n;
      while (k > 1 && !itemFor[k]) k--;
      var link = itemFor[k] || null;
      if (link !== curLink) {
        if (curLink) curLink.classList.remove('cur');
        curLink = link;
        var tli = link && link.closest('.bk-g');
        if (autoLi && autoLi !== tli && autoLi.dataset.auto) { openTopic(autoLi, false); delete autoLi.dataset.auto; }
        autoLi = null;
        if (tli && !tli.classList.contains('open') && tli.querySelector('.bk-is')) { openTopic(tli, true); tli.dataset.auto = '1'; autoLi = tli; }
        else if (tli && tli.dataset.auto) autoLi = tli;
        if (link) {
          link.classList.add('cur');
          var tr = toc.getBoundingClientRect(), lr = link.getBoundingClientRect();
          if (lr.top < tr.top + 40 || lr.bottom > tr.bottom - 40) toc.scrollTop += lr.top - tr.top - tr.height / 3;
        }
      }
      var live = document.getElementById('live');
      if (live) live.textContent = '';
    }
    window.addEventListener('scroll', function () { if (on && !raf) raf = requestAnimationFrame(function () { spy(0); }); }, { passive: true });
    var wideT = 0;
    window.addEventListener('resize', function () { if (on) { measure(); clearTimeout(wideT); wideT = setTimeout(markWide, 200); if (!raf) raf = requestAnimationFrame(function () { spy(0); }); } });
    window.addEventListener('load', function () { setTimeout(markWide, 100); });

    /* ---- in book view the page scrolls: keep the slide keys, links and swipes from turning slides ---- */
    var inTool = function (t) { return !!(t && t.closest && t.closest('input, textarea, select, [contenteditable], .demo, .gm-host, .anno-bar, dialog')); };
    window.addEventListener('keydown', function (e) {
      if (!on || e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key;
      if (!/^(ArrowLeft|ArrowRight|PageUp|PageDown| |Home|End)$/.test(k) || inTool(e.target)) return;
      e.stopPropagation();   /* the browser still scrolls */
      if (k === 'ArrowRight' || k === 'ArrowLeft') {
        e.preventDefault();
        var step = k === 'ArrowRight' ? 1 : -1, n = spied + step;
        while (n > 1 && n < slides.length && (!visible(n) || slides[n - 1].classList.contains('bk-cont'))) n += step;
        goTo(n, true);
      }
    }, true);
    window.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#s="]');
      if (!a) return;
      if (a.hasAttribute('data-bk-to')) { e.preventDefault(); e.stopPropagation(); leave(parseInt(a.getAttribute('data-bk-to'), 10), true); return; }
      if (!on) return;
      e.preventDefault(); e.stopPropagation();
      goTo(parseInt(a.getAttribute('href').slice(3), 10), true);
      if (document.body.classList.contains('bk-toc-open')) { document.body.classList.remove('bk-toc-open'); paintSide(); }
    }, true);
    ['touchstart', 'touchend'].forEach(function (t) {
      window.addEventListener(t, function (e) { if (on && !inTool(e.target)) e.stopPropagation(); }, { capture: true, passive: true });
    });
    window.addEventListener('hashchange', function () { if (on) { slides.forEach(function (s) { s.removeAttribute('aria-hidden'); }); var n = hashN(); if (n && n !== spied) goTo(n, false); } });

    /* ---- start in the view the reader chose ---- */
    var q = /[?&]view=(book|slides)\b/.exec(location.search);
    var want = q ? q[1] : store.get(K_VIEW);
    if (q) store.set(K_VIEW, q[1]);
    paintSwitch();
    if (want === 'book') {
      var start = hashN() || 1;
      enter(start, false);
      /* fonts, pictures and the Bengali text change heights after load: settle on the same part again */
      var settled = false;
      var settle = function () { if (!settled && on && spied === start) goTo(start, false); };
      window.addEventListener('load', function () { setTimeout(settle, 60); });
      setTimeout(settle, 700);
      window.addEventListener('wheel', function () { settled = true; }, { once: true, passive: true });
      window.addEventListener('touchmove', function () { settled = true; }, { once: true, passive: true });
    }
  }
})();
