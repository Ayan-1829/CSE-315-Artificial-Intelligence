/* ===================== gamekeys.js : keys reach the game you are playing (shared by every GUB course site) =====================
   Installed by GUB/_tools/book/book.py (which already adds its scripts to every page), before book.js.

   Each site's games listen for keys on their own board or box (gmKeys / gKeys, which give it tabindex="0"), so the keys
   only worked while that element had the focus: after clicking Start, a level button or anything that redraws, the focus
   fell back to the page and the arrow keys turned the slides instead of moving Pac-Man.

   This remembers the game box you last clicked (or the one in full screen). When a key arrives and the focus is not
   already inside that game's key element, the key is handed to it as a copy of the event. If the game uses the key, the
   original key is stopped (no slide change, no page scroll) and the game's key element gets the focus; if not, the key
   goes on as usual (slide keys, menus …).
   Clicking anywhere outside a game gives the keys back to the slides. Typing in a field and open dialogs are left alone. */
(function () {
  if (window.__gameKeys) return;
  window.__gameKeys = { box: function () { return current(); } };   /* for testing: the game that gets the keys */
  var BOX = '.demo, .g-scene';
  var engaged = null, lastTarget = null, routed = {};
  var stopAt = typeof WeakSet === 'function' ? new WeakSet() : null;

  function outerBox(t) {
    if (!t || !t.closest) return null;
    var b = t.closest(BOX), up;
    while (b && b.parentElement && (up = b.parentElement.closest(BOX))) b = up;   /* the whole game, not a part of it */
    return b;
  }
  function shown(el) {
    if (!el || !document.contains(el) || !el.getClientRects().length) return false;
    var s = el.closest('.slide');
    return !s || document.body.classList.contains('book-on') || s.classList.contains('active');
  }
  function targets(box) {
    var all = Array.prototype.slice.call(box.querySelectorAll('[tabindex="0"]'));
    if (box.getAttribute('tabindex') === '0') all.unshift(box);
    return all.filter(function (t) { return t.getClientRects().length && !t.matches('button, a, input, select, textarea'); });
  }
  function current() {
    var fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs && fs.querySelector) return outerBox(fs) || fs;
    var pseudo = document.querySelector('.gm-host.pseudo .demo, .gm-host .demo.gm');
    if (pseudo && shown(pseudo)) return pseudo;
    return engaged && shown(engaged) ? engaged : null;
  }

  document.addEventListener('pointerdown', function (e) {
    var b = outerBox(e.target);
    engaged = b && targets(b).length ? b : null;
    var t = e.target.closest && e.target.closest('[tabindex="0"]');
    lastTarget = engaged && t && engaged.contains(t) ? t : null;
  }, true);

  function hand(e) {
    if (e.__gk || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.key === 'Escape' || e.key === 'Tab') return;
    if (e.type === 'keyup' && !routed[e.key]) return;
    var box = current();
    if (!box) return;
    if (document.querySelector('dialog[open], .gm-help:not([hidden]), .help-panel:not([hidden])')) return;
    var t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    var list = targets(box);
    if (!list.length) return;
    /* the focus is already on (or inside) one of the game's key elements: its own listener gets the key */
    for (var i = 0; i < list.length; i++) if (t && list[i].contains(t)) { if (e.type === 'keyup') delete routed[e.key]; return; }
    var dest = lastTarget && list.indexOf(lastTarget) >= 0 ? lastTarget
      : list.filter(function (x) { return !list.some(function (y) { return y !== x && x.contains(y); }); })[0] || list[0];
    if (stopAt && !stopAt.has(box)) {   /* the copy stops at the game box, so the page never sees it twice */
      stopAt.add(box);
      box.addEventListener('keydown', function (ev) { if (ev.__gk) ev.stopPropagation(); });
      box.addEventListener('keyup', function (ev) { if (ev.__gk) ev.stopPropagation(); });
    }
    var copy = new KeyboardEvent(e.type, { key: e.key, code: e.code, location: e.location, repeat: e.repeat,
      shiftKey: e.shiftKey, bubbles: true, cancelable: true, composed: true });
    copy.__gk = true;
    dest.dispatchEvent(copy);
    if (e.type === 'keydown') routed[e.key] = copy.defaultPrevented;
    if (copy.defaultPrevented || (e.type === 'keyup' && routed[e.key])) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === 'keyup') delete routed[e.key];
      /* the game used the key: give it the focus too, so the next keys go straight to it (some games, such as
         CSE-202's Code Commando, only move while their canvas has the focus) */
      else if (dest.focus && document.activeElement !== dest) { try { dest.focus({ preventScroll: true }); } catch (x) { dest.focus(); } }
    }
  }
  window.addEventListener('keydown', hand, true);
  window.addEventListener('keyup', hand, true);
})();
