/* ===================== feedback.js : the Feedback button and form (shared by every GUB course site) =====================
   Installed by GUB/_tools/help/help.py next to help.js. Adds a "Feedback" button beside Help (top right of a page,
   or in a deck's top bar) and opens a small form. Any link with data-feedback (or href="#feedback") opens it too.

   The message goes to the same Cloudflare Worker as js/analytics.js: the address and the course name are read from
   analytics.js's own <script data-endpoint data-project> tag, so nothing is configured here and nothing secret is in
   this file. The Worker adds the approximate location (city, region, country) and the browser, and stores the
   message in the Feedback tab of the Course Analytics Sheet. Before anyone can send, the form asks the Worker
   (GET) whether it accepts course feedback ({courseFeedback:true}); if not, it offers the e-mail address instead.

   Sent: course, kind (mistake / suggestion / question / other), message, optional e-mail for a reply, the page,
   the slide (number and title), the language and theme in use, and phone or computer.
   The form follows the English / Bengali switch (localStorage "course-lang") and is skipped by lang.js.

   RATING POP-UP. Once a student has read a course for 15 minutes or 30 pages (counted in this browser, per course,
   across visits), a small window asks for 1 to 5 stars and an optional comment. Time counts only while the tab is
   visible and someone has touched the page in the last 3 minutes; a page (a slide, in a deck or the book view, or a
   site page) counts once it has stayed on screen for 4 seconds. The window never opens over another window, while
   typing, in full screen / presenting, while drawing on a slide or in game mode: it waits for the next moment.
   "Not now" asks again after 30 more minutes or 60 more pages, at most 3 times; "Don't ask again" or a rating
   stops it for good (localStorage "course-rate:<course>"). It appears only when the Worker answers
   {courseRatings:true}, and sends {event:'rating', rating, message, asked, minutes, pages, page, slide, lang, theme,
   device} to the Ratings tab of the Course Analytics Sheet. window.openRating() opens it at once (for testing). */
(function () {
  if (window.__courseFeedback || typeof HTMLDialogElement === 'undefined') return;
  window.__courseFeedback = true;
  const tag = document.querySelector('script[data-endpoint][data-project]');
  const ENDPOINT = tag && tag.dataset.endpoint, PROJECT = tag && tag.dataset.project;
  const MAIL = 'ayan@cse.green.edu.bd', MAX = 1000, COOLDOWN = 20000;
  const isBn = () => { try { return localStorage.getItem('course-lang') === 'bn'; } catch (_) { return false; } };

  const T = {
    en: {
      btn: 'Feedback', title: 'Send feedback', intro: 'Found a mistake, something unclear, or have an idea? Tell me.',
      kind: 'Kind', kinds: [['mistake', 'A mistake'], ['suggestion', 'A suggestion'], ['question', 'A question'], ['other', 'Something else']],
      msg: 'Your message', ph: 'What should be fixed or added? Say which part if you can.',
      email: 'Your e-mail (optional, only if you want a reply)',
      send: 'Send', cancel: 'Cancel', close: 'Close', sending: 'Sending…',
      ok: 'Thank you! Your feedback has been received.', empty: 'Write a message first.', bademail: 'Check the e-mail address.',
      wait: 'Please wait a few seconds before sending again.',
      err: 'It could not be sent. Try again later, or e-mail ' + MAIL + '.',
      off: 'Feedback can’t be sent from this page right now. Please e-mail ' + MAIL + '.',
      rTitle: 'How are you finding this course?',
      rIntro: 'You have been reading for a while. A quick rating helps me make the slides better.',
      rStars: 'Your rating, out of 5', rWords: ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'], rOf: 'of 5',
      rMsg: 'Anything to add? (optional)', rPh: 'What helps you most, or what should be better?',
      rLater: 'Not now', rNever: 'Don’t ask again', rSend: 'Send rating',
      rPick: 'Choose 1 to 5 stars first.', rOk: 'Thank you for the rating!', rErr: 'It could not be sent. Try again later.'
    },
    bn: {
      btn: 'মতামত', title: 'মতামত পাঠান', intro: 'কোনো ভুল বা অস্পষ্ট কিছু পেয়েছেন, বা কোনো ভাবনা আছে? জানান।',
      kind: 'ধরন', kinds: [['mistake', 'একটি ভুল'], ['suggestion', 'একটি পরামর্শ'], ['question', 'একটি প্রশ্ন'], ['other', 'অন্য কিছু']],
      msg: 'আপনার বার্তা', ph: 'কী ঠিক করা বা যোগ করা দরকার? পারলে কোন অংশ, তা লিখুন।',
      email: 'আপনার ইমেইল (ঐচ্ছিক, শুধু উত্তর চাইলে)',
      send: 'পাঠান', cancel: 'বাতিল', close: 'বন্ধ করুন', sending: 'পাঠানো হচ্ছে…',
      ok: 'ধন্যবাদ! আপনার মতামত পৌঁছেছে।', empty: 'আগে একটি বার্তা লিখুন।', bademail: 'ইমেইল ঠিকানাটি দেখে নিন।',
      wait: 'আবার পাঠানোর আগে কয়েক সেকেন্ড অপেক্ষা করুন।',
      err: 'পাঠানো যায়নি। পরে আবার চেষ্টা করুন, অথবা ' + MAIL + '-এ ইমেইল করুন।',
      off: 'এই মুহূর্তে এখান থেকে মতামত পাঠানো যাচ্ছে না। ' + MAIL + '-এ ইমেইল করুন।',
      rTitle: 'কোর্সটি কেমন লাগছে?',
      rIntro: 'আপনি বেশ কিছুক্ষণ ধরে পড়ছেন। ছোট একটি রেটিং দিলে স্লাইডগুলো আরও ভালো করতে সাহায্য হবে।',
      rStars: '৫-এর মধ্যে আপনার রেটিং', rWords: ['খারাপ', 'মোটামুটি', 'ভালো', 'খুব ভালো', 'চমৎকার'], rOf: '৫-এর মধ্যে',
      rMsg: 'আর কিছু বলতে চান? (ঐচ্ছিক)', rPh: 'কোনটা সবচেয়ে কাজে লাগছে, বা কী আরও ভালো হওয়া উচিত?',
      rLater: 'এখন নয়', rNever: 'আর জিজ্ঞেস করবেন না', rSend: 'রেটিং পাঠান',
      rPick: 'আগে ১ থেকে ৫টি তারা বেছে নিন।', rOk: 'রেটিংয়ের জন্য ধন্যবাদ!', rErr: 'পাঠানো যায়নি। পরে আবার চেষ্টা করুন।'
    }
  };
  const L = () => T[isBn() ? 'bn' : 'en'];

  const css = `
#btn-feedback .btn-ic{width:16px;height:16px}
.fb-dlg{width:min(520px,calc(100vw - 28px));max-height:calc(100vh - 40px);padding:0;border:1px solid var(--line);border-radius:4px;background:var(--sheet);color:var(--ink);
  box-shadow:0 20px 60px -20px rgba(0,0,0,.45);font:16px/1.5 var(--f-body,Georgia,serif);text-align:left}
.fb-dlg::backdrop{background:rgba(10,15,25,.45)}
.fb-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 22px 6px;border-bottom:1px solid var(--line)}
.fb-head h2{margin:0;font:700 22px/1.25 var(--f-head,var(--f-display,Georgia,serif))}
.fb-head p{margin:4px 0 10px;color:var(--ink-2);font-size:15px;text-align:left}
.fb-x{flex:none}
.fb-form{padding:14px 22px 20px;display:grid;gap:12px}
.fb-form label{display:block;font:600 14px var(--f-head,var(--f-ui,Georgia,serif));margin-bottom:4px;color:var(--ink)}
.fb-form select,.fb-form textarea,.fb-form input[type=email]{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:4px;background:var(--paper);color:var(--ink);font:16px/1.45 var(--f-body,Georgia,serif);padding:8px 10px}
.fb-form textarea{min-height:130px;resize:vertical}
.fb-form :is(select,textarea,input):focus{outline:2px solid var(--ac);outline-offset:1px}
.fb-count{display:block;text-align:right;font-size:13px;color:var(--ink-3);margin-top:2px}
.fb-status{margin:0;min-height:1.4em;font-size:14.5px;line-height:1.4;text-align:left}
.fb-status.err{color:var(--bad,#a64b00)}.fb-status.ok{color:var(--ok,#15803d);font-weight:700}
.fb-actions{display:flex;gap:10px;justify-content:flex-end}
.fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.fb-fab{position:fixed;left:16px;bottom:62px;z-index:50}
.rt-stars{display:flex;gap:6px;justify-content:center;margin:4px 0 0}
.rt-star{appearance:none;border:0;background:none;padding:2px;cursor:pointer;color:var(--line-2,#c9c2b3);line-height:0;border-radius:4px}
.rt-star svg{width:40px;height:40px;display:block}
.rt-star.on{color:#e0a100}
.rt-star:hover{transform:scale(1.08)}
.rt-star:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.rt-dlg:focus{outline:none}
.rt-word{text-align:center;min-height:1.4em;margin:2px 0 0;font:600 15px var(--f-head,var(--f-ui,Georgia,serif));color:var(--ink-2)}
.fb-form .rt-msg{min-height:84px}
.rt-actions{display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap}
.rt-never{margin-right:auto;border:0;background:none;padding:4px 0;color:var(--ink-3);font:14px var(--f-ui,var(--f-head,Georgia,serif));text-decoration:underline;cursor:pointer}
@media (max-width:480px){.rt-star svg{width:34px;height:34px}}
@media print{#btn-feedback,.fb-dlg{display:none!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ICON = '<svg class="btn-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"></path><path d="M8 9.5h8M8 12.5h5"></path></svg>';
  const XICON = '<svg class="btn-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>';

  /* ---------- the button, after Help ---------- */
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn sm'; btn.id = 'btn-feedback';
  btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('data-no-i18n', '');
  const label = () => { btn.innerHTML = ICON + '<span>' + L().btn + '</span>'; btn.setAttribute('aria-label', L().title); btn.title = L().title; };
  label();
  function place() {
    const help = document.getElementById('btn-help');
    if (help && help.parentNode) { help.parentNode.insertBefore(btn, help.nextSibling); return; }
    const host = document.querySelector('.head-tools') || document.querySelector('.deck-actions') || document.querySelector('.topnav');
    if (host) host.appendChild(btn); else { btn.classList.add('fb-fab'); document.body.appendChild(btn); }
  }
  place();

  /* ---------- the form ---------- */
  const dlg = document.createElement('dialog');
  dlg.className = 'fb-dlg'; dlg.setAttribute('data-no-i18n', ''); dlg.setAttribute('aria-labelledby', 'fb-title');
  document.body.appendChild(dlg);
  let state = 'unknown', rateOK = false, last = 0, kind = 'mistake';

  function render() {
    const t = L();
    dlg.innerHTML =
      `<div class="fb-head"><div><h2 id="fb-title">${t.title}</h2><p>${t.intro}</p></div>` +
      `<button type="button" class="btn sm fb-x" aria-label="${t.close}">${XICON}</button></div>` +
      `<form class="fb-form" novalidate>` +
      `<div><label for="fb-kind">${t.kind}</label><select id="fb-kind">${t.kinds.map(([v, n]) => `<option value="${v}"${v === kind ? ' selected' : ''}>${n}</option>`).join('')}</select></div>` +
      `<div><label for="fb-msg">${t.msg}</label><textarea id="fb-msg" maxlength="${MAX}" placeholder="${t.ph}"></textarea><span class="fb-count">0 / ${MAX}</span></div>` +
      `<div><label for="fb-email">${t.email}</label><input id="fb-email" type="email" autocomplete="email" maxlength="200" inputmode="email"></div>` +
      `<input class="fb-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">` +
      `<p class="fb-status" role="status" aria-live="polite"></p>` +
      `<div class="fb-actions"><button type="button" class="btn fb-cancel">${t.cancel}</button><button type="submit" class="btn pri fb-send">${t.send}</button></div>` +
      `</form>`;
    const msg = dlg.querySelector('#fb-msg'), count = dlg.querySelector('.fb-count');
    msg.addEventListener('input', () => { count.textContent = msg.value.length + ' / ' + MAX; });
    dlg.querySelector('#fb-kind').addEventListener('change', (e) => { kind = e.target.value; });
    dlg.querySelector('.fb-x').addEventListener('click', () => dlg.close());
    dlg.querySelector('.fb-cancel').addEventListener('click', () => dlg.close());
    dlg.querySelector('form').addEventListener('submit', submit);
    if (state === 'off') status(t.off, 'err', true);
  }
  function status(text, cls, disable) {
    const s = dlg.querySelector('.fb-status'); if (!s) return;
    s.textContent = text; s.className = 'fb-status' + (cls ? ' ' + cls : '');
    const b = dlg.querySelector('.fb-send'); if (b && disable !== undefined) b.disabled = !!disable;
  }

  /* does the Worker store course feedback? asked once per page */
  function check() {
    if (!ENDPOINT || !PROJECT) { state = 'off'; return Promise.resolve(); }
    if (state !== 'unknown') return Promise.resolve();
    return fetch(ENDPOINT, { method: 'GET', cache: 'no-store' }).then((r) => r.json())
      .then((j) => { state = j && j.courseFeedback === true ? 'on' : 'off'; rateOK = !!(j && j.courseRatings === true); })
      .catch(() => { state = 'off'; });
  }

  function slideInfo() {
    const s = document.querySelector('.slide.active');
    if (!s) return '';
    const all = Array.prototype.indexOf.call(document.querySelectorAll('.slide'), s) + 1;
    return all + ': ' + String(s.getAttribute('data-title') || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  }

  function submit(e) {
    e.preventDefault();
    const t = L();
    if (state !== 'on') { status(t.off, 'err', true); return; }
    const message = dlg.querySelector('#fb-msg').value.trim();
    const email = dlg.querySelector('#fb-email').value.trim();
    if (!message) { status(t.empty, 'err'); dlg.querySelector('#fb-msg').focus(); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status(t.bademail, 'err'); dlg.querySelector('#fb-email').focus(); return; }
    if (Date.now() - last < COOLDOWN) { status(t.wait, 'err'); return; }
    status(t.sending, '', true);
    let theme = document.documentElement.getAttribute('data-theme') || '';
    if (!theme) theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const body = {
      project: PROJECT, event: 'feedback', kind, message, email,
      page: location.pathname + location.hash, slide: slideInfo(),
      lang: isBn() ? 'bn' : 'en', theme, device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
      website: dlg.querySelector('.fb-hp').value
    };
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then((r) => r.json())
      .then((j) => {
        if (!j || j.ok !== true) throw new Error('not stored');
        last = Date.now();
        dlg.querySelector('#fb-msg').value = ''; dlg.querySelector('.fb-count').textContent = '0 / ' + MAX;
        status(t.ok, 'ok', false);
      })
      .catch(() => status(t.err, 'err', false));
  }

  function open() {
    document.querySelectorAll('dialog[open]').forEach((d) => { if (d !== dlg) d.close(); });
    render();
    dlg.showModal();
    dlg.querySelector('#fb-msg').focus();
    check().then(() => { if (state === 'off') status(L().off, 'err', true); });
  }
  /* ---------- the rating pop-up: after 15 minutes or 30 pages of reading ---------- */
  const FIRST_SEC = 15 * 60, FIRST_PAGES = 30, AGAIN_SEC = 30 * 60, AGAIN_PAGES = 60, MAX_ASKS = 3;
  const IDLE = 3 * 60 * 1000, DWELL = 4, KEEP = 400;
  const RKEY = 'course-rate:' + (PROJECT || location.pathname.split('/')[1] || 'site');
  const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
  const num = (n) => isBn() ? String(n).replace(/\d/g, (d) => BN_DIGITS[d]) : String(n);
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>';
  function readRate() {
    let r = null;
    try { r = JSON.parse(localStorage.getItem(RKEY) || 'null'); } catch (_) { }
    r = r && typeof r === 'object' ? r : {};
    return { s: +r.s || 0, c: +r.c || 0, k: Array.isArray(r.k) ? r.k : [], n: +r.n || 0,
      a: +r.a || FIRST_SEC, b: +r.b || FIRST_PAGES, done: r.done || '' };
  }
  let R = readRate(), dSec = 0, dKeys = [], dirty = false;
  /* add this tab's new seconds and pages to what is stored (another tab may have added its own meanwhile) */
  function saveRate(extra) {
    const cur = readRate();
    cur.s += dSec;
    dKeys.forEach((k) => { if (cur.k.indexOf(k) < 0) { cur.k.push(k); cur.c++; } });
    if (cur.k.length > KEEP) cur.k = cur.k.slice(-KEEP);
    if (extra) Object.assign(cur, extra);
    dSec = 0; dKeys = []; dirty = false; R = cur;
    try { localStorage.setItem(RKEY, JSON.stringify(cur)); } catch (_) { }
  }
  const total = () => ({ sec: R.s + dSec, pages: R.c + dKeys.filter((k) => R.k.indexOf(k) < 0).length });

  let lastAct = Date.now();
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart'].forEach((t) =>
    addEventListener(t, () => { lastAct = Date.now(); }, { passive: true, capture: true }));

  function pageKey() {
    const file = location.pathname.split('/').pop() || 'index.html';
    const s = document.querySelector('.slide.active');
    if (!s) return file;
    return file + '#' + (Array.prototype.indexOf.call(document.querySelectorAll('.slide'), s) + 1);
  }
  function busy() {
    const b = document.body.classList, a = document.activeElement;
    return document.hidden || !!document.fullscreenElement || b.contains('presenting') || b.contains('is-fs') ||
      b.contains('anno-drawing') || !!document.querySelector('dialog[open], .gm-on') ||
      !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable));
  }

  let curKey = '', dwell = 0, ticks = 0, asking = false;
  function tick() {
    if (R.done || document.hidden) return;
    if (Date.now() - lastAct < IDLE) { dSec++; dirty = true; }
    const k = pageKey();
    if (k !== curKey) { curKey = k; dwell = 0; }
    else if (++dwell === DWELL && R.k.indexOf(k) < 0 && dKeys.indexOf(k) < 0) { dKeys.push(k); dirty = true; }
    if (++ticks % 10 === 0 && dirty) saveRate();
    const t = total();
    if (!asking && (t.sec >= R.a || t.pages >= R.b) && !busy()) {
      asking = true;
      check().then(() => { if (rateOK && !busy()) openRate(t.sec >= R.a ? Math.round(R.a / 60) + ' minutes' : R.b + ' pages'); else asking = !rateOK; });
    }
  }
  setInterval(tick, 1000);
  addEventListener('pagehide', () => { if (dirty) saveRate(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) saveRate(); });

  const rdlg = document.createElement('dialog');
  rdlg.className = 'fb-dlg rt-dlg'; rdlg.setAttribute('data-no-i18n', ''); rdlg.setAttribute('aria-labelledby', 'rt-title');
  document.body.appendChild(rdlg);
  let stars = 0, asked = '', sent = false;

  function renderRate() {
    const t = L();
    rdlg.innerHTML =
      `<div class="fb-head"><div><h2 id="rt-title">${t.rTitle}</h2><p>${t.rIntro}</p></div>` +
      `<button type="button" class="btn sm fb-x" aria-label="${t.close}">${XICON}</button></div>` +
      `<form class="fb-form" novalidate>` +
      `<div><div class="rt-stars" role="radiogroup" aria-label="${t.rStars}">` +
      [1, 2, 3, 4, 5].map((i) => `<button type="button" class="rt-star${i <= stars ? ' on' : ''}" role="radio" aria-checked="${i === stars}" data-v="${i}" aria-label="${num(i)} ${t.rOf}: ${t.rWords[i - 1]}" title="${t.rWords[i - 1]}" tabindex="${i === (stars || 1) ? 0 : -1}">${STAR}</button>`).join('') +
      `</div><p class="rt-word" aria-hidden="true">${stars ? t.rWords[stars - 1] : ''}</p></div>` +
      `<div><label for="rt-msg">${t.rMsg}</label><textarea id="rt-msg" class="rt-msg" maxlength="${MAX}" placeholder="${t.rPh}"></textarea></div>` +
      `<input class="fb-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">` +
      `<p class="fb-status" role="status" aria-live="polite"></p>` +
      `<div class="rt-actions"><button type="button" class="rt-never">${t.rNever}</button>` +
      `<button type="button" class="btn rt-later">${t.rLater}</button><button type="submit" class="btn pri rt-send">${t.rSend}</button></div>` +
      `</form>`;
    const btns = rdlg.querySelectorAll('.rt-star'), word = rdlg.querySelector('.rt-word');
    const paint = (v) => btns.forEach((b, i) => b.classList.toggle('on', i < v));
    const pick = (v, focus) => {
      stars = v; paint(v); word.textContent = t.rWords[v - 1];
      btns.forEach((b, i) => { b.setAttribute('aria-checked', String(i + 1 === v)); b.tabIndex = i + 1 === v ? 0 : -1; });
      if (focus) btns[v - 1].focus();
      rstatus('', '');
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => pick(i + 1));
      b.addEventListener('mouseenter', () => { paint(i + 1); word.textContent = t.rWords[i]; });
      b.addEventListener('mouseleave', () => { paint(stars); word.textContent = stars ? t.rWords[stars - 1] : ''; });
      b.addEventListener('keydown', (e) => {
        const v = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(5, (stars || 0) + 1)
          : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(1, (stars || 2) - 1)
          : /^[1-5]$/.test(e.key) ? +e.key : 0;
        if (v) { e.preventDefault(); pick(v, true); }
        if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation();   // the slides behind must not move
      });
      b.addEventListener('keyup', (e) => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });
    });
    rdlg.querySelector('.fb-x').addEventListener('click', () => later());
    rdlg.querySelector('.rt-later').addEventListener('click', () => later());
    rdlg.querySelector('.rt-never').addEventListener('click', () => { saveRate({ done: 'never' }); rdlg.close(); });
    rdlg.querySelector('form').addEventListener('submit', sendRate);
  }
  function rstatus(text, cls, disable) {
    const s = rdlg.querySelector('.fb-status'); if (!s) return;
    s.textContent = text; s.className = 'fb-status' + (cls ? ' ' + cls : '');
    const b = rdlg.querySelector('.rt-send'); if (b && disable !== undefined) b.disabled = !!disable;
  }
  /* closed without a rating: ask again later, at most MAX_ASKS times */
  function later() {
    if (rdlg.open) rdlg.close();
  }
  rdlg.addEventListener('close', () => {
    asking = false;
    if (sent || R.done) return;
    const n = R.n + 1, t = total();
    saveRate(n >= MAX_ASKS ? { n, done: 'dismissed' } : { n, a: t.sec + AGAIN_SEC, b: t.pages + AGAIN_PAGES });
  });
  rdlg.addEventListener('click', (e) => { if (e.target === rdlg) later(); });

  function sendRate(e) {
    e.preventDefault();
    const t = L();
    if (!stars) { rstatus(t.rPick, 'err'); const b = rdlg.querySelector('.rt-star'); if (b) b.focus(); return; }
    rstatus(t.sending, '', true);
    let theme = document.documentElement.getAttribute('data-theme') || '';
    if (!theme) theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const tt = total();
    const body = {
      project: PROJECT, event: 'rating', rating: stars, message: rdlg.querySelector('#rt-msg').value.trim().slice(0, MAX),
      asked, minutes: Math.round(tt.sec / 60), pages: tt.pages,
      page: location.pathname + location.hash, slide: slideInfo(),
      lang: isBn() ? 'bn' : 'en', theme, device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
      website: rdlg.querySelector('.fb-hp').value
    };
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then((r) => r.json())
      .then((j) => {
        if (!j || j.ok !== true) throw new Error('not stored');
        sent = true; saveRate({ done: 'rated' });
        rstatus(t.rOk, 'ok', true);
        setTimeout(() => { if (rdlg.open) rdlg.close(); }, 1800);
      })
      .catch(() => rstatus(t.rErr, 'err', false));
  }

  function openRate(why) {
    asked = why || 'manual'; stars = 0; sent = false;
    renderRate();
    rdlg.showModal();
    /* focus the dialog, not a star: a reader still pressing the arrow keys to turn slides must not pick a rating by accident
       (Tab reaches the stars, and keys never reach the slides behind while it is open) */
    rdlg.tabIndex = -1; rdlg.focus({ preventScroll: true });
  }
  window.openRating = () => { if (!rdlg.open) { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); asking = true; openRate('manual'); } };

  window.openFeedback = open;
  btn.addEventListener('click', open);
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-feedback], a[href="#feedback"]');
    if (!a) return;
    e.preventDefault(); open();
  });
  if (location.hash === '#feedback') setTimeout(open, 300);

  /* keys typed in the form must not move the slides behind it */
  ['keydown', 'keyup'].forEach((type) => addEventListener(type, (e) => {
    if ((dlg.open || rdlg.open) && e.key !== 'Escape' && e.key !== 'Tab' && !(e.target.closest && e.target.closest('.rt-star'))) e.stopPropagation();
  }, true));
  /* a click on the dimmed backdrop closes the form */
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  /* follow the language switch (L key or the বাংলা button) */
  const relabel = () => setTimeout(() => {
    label();
    if (dlg.open) { const m = dlg.querySelector('#fb-msg').value; render(); dlg.querySelector('#fb-msg').value = m; }
    if (rdlg.open) { const m = rdlg.querySelector('#rt-msg').value; renderRate(); rdlg.querySelector('#rt-msg').value = m; }
  }, 0);
  addEventListener('keydown', (e) => { if ((e.key === 'l' || e.key === 'L') && !dlg.open && !rdlg.open && !/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) relabel(); });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#btn-lang')) relabel(); });
})();
