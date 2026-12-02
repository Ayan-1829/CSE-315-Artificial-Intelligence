/* ===================== games-ai.js : play-first games (needs core.js, demos-a.js, demos-b.js) =====================
   Each game is a DEMOS[id] placed on its own slide just before the slide that explains the AI behind it.
   Keys used by a game are handled only while the game has focus, and stopped there so the slide keys still work elsewhere. */

/* shared helpers */
function gmKeys(el, map) {
  el.setAttribute('tabindex', '0');
  el.addEventListener('keydown', (e) => { const f = map[e.key]; if (f) { e.preventDefault(); e.stopPropagation(); f(e); } });
}
const gmWin = (title, ...rest) => h('div', { class: 'gm-win' }, h('b', null, title), ' ', ...rest);
function gmTimer() {
  let t0 = 0, done = 0;
  return { start() { if (!t0) t0 = Date.now(); }, stop() { if (t0 && !done) done = Date.now(); }, reset() { t0 = 0; done = 0; },
    secs() { return t0 ? Math.round(((done || Date.now()) - t0) / 1000) : 0; } };
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/* ================= Pac-Man (Topic 1) ================= */
DEMOS['pacman'] = (root) => {
  const MAP = ['###############', '#o.....#.....o#', '#.###.###.###.#', '#.............#', '#.#.##.#.##.#.#', '#.#....G....#.#',
    '#.###.###.###.#', '#......P......#', '#.##.#####.##.#', '#o...........o#', '###############'];
  const H = MAP.length, W = MAP[0].length, wall = (x, y) => MAP[y][x] === '#';
  const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  let S, timer = null;
  function fresh(keepScore) {
    const food = new Set(), pellets = new Set();
    MAP.forEach((row, y) => [...row].forEach((c, x) => { if (c === '.') food.add(y * W + x); if (c === 'o') pellets.add(y * W + x); }));
    const old = S;
    S = { pac: { x: 7, y: 7, d: [0, 0], want: [0, 0] }, ghosts: [{ x: 6, y: 5, sx: 6, sy: 5, d: [-1, 0], kind: 'chase', wait: 8 }, { x: 8, y: 5, sx: 8, sy: 5, d: [1, 0], kind: 'wander', wait: 16 }],
      food, pellets, score: keepScore ? old.score : 0, lives: 3, power: 0, tick: 0, over: false, won: false, started: false };
  }
  function resetPositions() {
    S.pac = { x: 7, y: 7, d: [0, 0], want: [0, 0] };
    S.ghosts.forEach((g, i) => { g.x = g.sx; g.y = g.sy; g.wait = 8 + i * 8; }); S.power = 0;
  }
  function distFrom(x0, y0) {   /* BFS distances through the maze: the chasing ghost's "search" */
    const D = new Map([[y0 * W + x0, 0]]), q = [[x0, y0]];
    while (q.length) { const [x, y] = q.shift(), d = D.get(y * W + x); Object.values(DIRS).forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (!wall(nx, ny) && !D.has(k)) { D.set(k, d + 1); q.push([nx, ny]); } }); }
    return D;
  }
  function hit() {
    S.ghosts.forEach((g) => {
      if (g.x !== S.pac.x || g.y !== S.pac.y) return;
      if (S.power) { S.score += 200; g.x = g.sx; g.y = g.sy; g.wait = 10; }
      else if (!S.over) { S.lives--; if (S.lives <= 0) { S.over = true; stopT(); } else resetPositions(); }
    });
  }
  function step() {
    if (S.over || S.won) return;
    if (root.offsetParent === null) return;   /* the slide is not showing: pause */
    S.tick++;
    const p = S.pac;
    if (!wall(p.x + p.want[0], p.y + p.want[1])) p.d = p.want;
    if (!wall(p.x + p.d[0], p.y + p.d[1])) { p.x += p.d[0]; p.y += p.d[1]; }
    const k = p.y * W + p.x;
    if (S.food.delete(k)) S.score += 10;
    if (S.pellets.delete(k)) { S.score += 50; S.power = 40; }
    hit();
    if (S.power) S.power--;
    const D = distFrom(p.x, p.y);
    S.ghosts.forEach((g) => {
      if (g.wait > 0) { g.wait--; return; }
      if (S.tick % 3 === 0 || (S.power && S.tick % 2 === 0)) return;   /* ghosts are a little slower than Pac-Man */
      const opts = Object.values(DIRS).filter(([dx, dy]) => !wall(g.x + dx, g.y + dy) && !(dx === -g.d[0] && dy === -g.d[1]));
      const all = opts.length ? opts : Object.values(DIRS).filter(([dx, dy]) => !wall(g.x + dx, g.y + dy));
      const score = ([dx, dy]) => D.get((g.y + dy) * W + g.x + dx) ?? 99;
      let ch;
      if (S.power) ch = all.slice().sort((a, b) => score(b) - score(a))[0];
      else if (g.kind === 'chase' || Math.random() < 0.4) ch = all.slice().sort((a, b) => score(a) - score(b))[0];
      else ch = pick(all);
      g.d = ch; g.x += ch[0]; g.y += ch[1];
    });
    hit();
    if (!S.food.size && !S.pellets.size) { S.won = true; stopT(); }
    paint();
  }
  const board = h('div', { class: 'pm-board', style: { gridTemplateColumns: `repeat(${W}, 1fr)` } }), stats = h('div', { class: 'row tight' }), msg = h('div');
  function paint() {
    const cells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, g = S.ghosts.find((q) => q.x === x && q.y === y);
      let cls = 'pm-c' + (wall(x, y) ? ' w' : '');
      let inner = null;
      if (S.pac.x === x && S.pac.y === y) { cls += ' pac'; inner = h('i', { class: 'pm-pac', style: { transform: `rotate(${({ '1,0': 0, '0,1': 90, '-1,0': 180, '0,-1': 270 })[S.pac.d.join()] || 0}deg)` } }); }
      else if (g) inner = h('i', { class: 'pm-ghost ' + (S.power ? 'scared' : g.kind) });
      else if (S.food.has(k)) inner = h('i', { class: 'pm-dot' });
      else if (S.pellets.has(k)) inner = h('i', { class: 'pm-pel' });
      cells.push(h('div', { class: cls }, inner));
    }
    put(board, cells);
    put(stats, kv('score', S.score), kv('dots left', S.food.size + S.pellets.size), kv('lives', '♥'.repeat(Math.max(0, S.lives)) || '0'), S.power ? kv('power', S.power, 'ok') : null);
    put(msg, S.won ? gmWin('You cleared the maze!', `Score ${S.score}. You were the agent: you perceived the whole screen and chose N, S, E or W every step. Next slide: how an AI agent does the same.`, btn('Play again', () => { fresh(); start(); }, 'pri'))
      : S.over ? gmWin('Game over.', `Score ${S.score}. The red ghost plans the shortest path to you through the maze (a search); the pink one mostly wanders. `, btn('Try again', () => { fresh(); start(); }, 'pri'))
      : !S.started ? h('p', { class: 'small' }, h('b', null, 'Click the maze, then use the arrow keys'), ' (or the buttons). Eat every dot; big dots let you eat the ghosts for a while.') : null);
  }
  function start() { S.started = true; stopT(); timer = setInterval(step, 170); paint(); board.focus(); }
  function stopT() { if (timer) clearInterval(timer); timer = null; }
  const turn = (d) => { if (!S.started) start(); S.pac.want = d; };
  gmKeys(board, Object.fromEntries(Object.entries(DIRS).map(([k, d]) => [k, () => turn(d)])));
  board.addEventListener('click', () => { if (!S.started) start(); });
  const pad = h('div', { class: 'gm-pad' }, btn('▲', () => turn([0, -1])), h('div', null, btn('◀', () => turn([-1, 0])), btn('▼', () => turn([0, 1])), btn('▶', () => turn([1, 0]))));
  fresh();
  root.append(demoBox('Play Pac-Man', 'You are the agent. Eat all the dots without being caught. Afterwards, think about what you looked at and what you decided each step.',
    h('div', { class: 'row' }, btn('Start ▶', start, 'pri'), btn('New game', () => { fresh(); stopT(); paint(); })), stats, h('div', { class: 'pm-wrap' }, board, pad), msg));
  paint();
  root.querySelector('.demo').gmState = () => ({ MAP, pac: { x: S.pac.x, y: S.pac.y }, ghost: (() => { const g = S.ghosts.find((q) => q.kind === 'chase'); return { x: g.x, y: g.y }; })() });
};

/* ================= Route to Bucharest (Topic 2) ================= */
DEMOS['route-game'] = (root) => {
  const G = ROMANIA, BEST = 418;
  let path, cost;
  const pic = h('div', { class: 'ai-graph-box rg-map' }), side = h('div', { class: 'rg-top' });
  const nb = (s) => succ(G, s);
  function reset() { path = ['Arad']; cost = 0; paint(); }
  function go(t, c) { if (path[path.length - 1] === 'Bucharest') return; path.push(t); cost += c; paint(); }
  function paint() {
    const cur = path[path.length - 1], R = G.r, k = [], done = cur === 'Bucharest';
    const near = new Map(done ? [] : nb(cur).map(([t, c]) => [t, c]));
    const onPath = (a, b) => path.some((p, i) => i && ((path[i - 1] === a && p === b) || (path[i - 1] === b && p === a)));
    G.edges.forEach(([a, b, c]) => {
      const p = G.pos[a], q = G.pos[b], u = D.unit(p, q), hl = onPath(a, b);
      k.push(D.line([[p[0] + u[0] * R, p[1] + u[1] * R], [q[0] - u[0] * R, q[1] - u[1] * R]], { cls: hl ? 'dg-acc dg-bold' : 'dg-thin' }));
      k.push(D.T((p[0] + q[0]) / 2 + u[1] * 9, (p[1] + q[1]) / 2 - u[0] * 9, String(c), 'dg-s ai-cost'));
    });
    Object.entries(G.pos).forEach(([s, [x, y]]) => {
      const can = near.has(s), cls = 'gn rg' + (s === cur ? ' gn-cur' : '') + (path.includes(s) && s !== cur ? ' gn-path' : '') + (can ? ' rg-can' : '') + (s === 'Bucharest' ? ' gn-goal' : '');
      const g = sv('g', { class: cls }, sv('circle', { cx: x, cy: y, r: R }), D.T(x, y, G.short(s), 'dg-t'),
        G.labelAt && G.labelAt[s] === 'br' ? D.T(x - 4, y + R + 10, s, 'dg-s ai-city', 'start') : G.labelAt && G.labelAt[s] ? D.T(x + (G.labelAt[s] === 'r' ? R + 4 : -R - 4), y, s, 'dg-s ai-city', G.labelAt[s] === 'r' ? 'start' : 'end') : D.T(x, y + R + 10, s, 'dg-s ai-city'),
        can ? sv('title', null, `Drive to ${s} (+${near.get(s)} km)`) : null);
      if (can) { g.addEventListener('click', () => go(s, near.get(s))); g.style.cursor = 'pointer'; }
      k.push(g);
    });
    put(pic, svgEl(G.w, G.hh, 'Map of Romania: click a neighbouring city', k, 'ai-graph'));
    put(side, kv('distance driven', cost + ' km'), h('p', null, h('b', null, 'Your route: '), path.join(' → ')),
      done ? (cost === BEST ? gmWin('Perfect!', `${cost} km is the shortest possible route. Could a computer find it without trying routes by hand? That is what search algorithms do — next slides.`)
        : gmWin('You reached Bucharest.', `${cost} km — the shortest route is ${BEST} km, ${cost - BEST} km less. Try again, or see how search finds it.`))
        : h('p', { class: 'small' }, 'Click a highlighted neighbouring city to drive there.'),
      h('div', { class: 'row tight' }, btn('◀ Undo', () => { if (path.length > 1) { const a = path.pop(), b = path[path.length - 1]; cost -= nb(b).find(([t]) => t === a)[1]; paint(); } }), btn('Start again', reset, 'pri')));
  }
  root.append(demoBox('Drive from Arad to Bucharest', 'Plan a trip on the road map: start in Arad and reach Bucharest with as few kilometres as you can.', side, pic));
  reset();
  root.querySelector('.demo').gmState = () => ({ from: path[path.length - 1] });
};

/* ================= Tower of Hanoi (Topic 2) ================= */
DEMOS['hanoi'] = (root) => {
  let n = +(root.getAttribute('data-n') || 3), pegs, sel = null, moves = 0, timer = null, msg = '';
  const T = gmTimer(), board = h('div', { class: 'hn-board' }), stats = h('div', { class: 'row tight' }), out = h('div');
  function reset() { pegs = [range(n).map((i) => n - i), [], []]; sel = null; moves = 0; msg = ''; T.reset(); stopAuto(); paint(); }
  const won = () => pegs[2].length === n;
  function tap(p) {
    if (won() || timer) return;
    if (sel === null) { if (pegs[p].length) sel = p; msg = ''; }
    else if (sel === p) sel = null;
    else {
      const d = pegs[sel][pegs[sel].length - 1], top = pegs[p][pegs[p].length - 1];
      if (top && top < d) msg = 'A larger disc can never go on a smaller one.';
      else { pegs[p].push(pegs[sel].pop()); moves++; T.start(); msg = ''; if (won()) T.stop(); }
      sel = null;
    }
    paint();
  }
  function paint() {
    put(board, pegs.map((st, p) => h('button', { type: 'button', class: 'hn-peg' + (sel === p ? ' sel' : ''), 'aria-label': 'Peg ' + 'ABC'[p], onclick: () => tap(p) },
      h('i', { class: 'hn-pole' }), h('div', { class: 'hn-stack' }, st.map((d, i) => h('span', { class: 'hn-disc d' + d + (sel === p && i === st.length - 1 ? ' up' : ''), style: { width: (28 + d * (64 / n)) + '%' } }, String(d)))),
      h('b', { class: 'hn-name' }, 'ABC'[p]))));
    const min = 2 ** n - 1;
    put(stats, kv('moves', moves), kv('fewest possible', min), kv('time', mmss(T.secs())));
    put(out, won() ? gmWin(moves === min ? 'Perfect — the fewest moves!' : 'Solved!', `${moves} moves (best ${min}). Every arrangement of the discs is a state and every legal move an action — next slide.`)
      : msg ? h('p', { class: 'bad' }, msg) : h('p', { class: 'small' }, 'Click a peg to lift its top disc, then click another peg to put it down.'));
  }
  function solve() {   /* the recursive plan, played back */
    reset(); const seq = [];
    (function mv(k, a, b, c) { if (!k) return; mv(k - 1, a, c, b); seq.push([a, c]); mv(k - 1, b, a, c); })(n, 0, 1, 2);
    let i = 0; T.start();
    timer = setInterval(() => { if (i >= seq.length) { stopAuto(); T.stop(); paint(); return; } const [a, c] = seq[i++]; pegs[c].push(pegs[a].pop()); moves++; paint(); }, n > 4 ? 250 : 450);
  }
  function stopAuto() { if (timer) clearInterval(timer); timer = null; }
  root.append(demoBox('Tower of Hanoi', 'Move the whole tower from peg A to peg C. Move one disc at a time, and never put a larger disc on a smaller one.',
    h('div', { class: 'row' }, seg([3, 4, 5, 6].map((v) => ({ v, l: v + ' discs' })), n, (v) => { n = v; reset(); }).el, btn('Start again', reset), btn('Show me the solution', solve)), stats, board, out));
  reset();
  setInterval(() => { if (root.offsetParent && moves && !won()) put(stats, kv('moves', moves), kv('fewest possible', 2 ** n - 1), kv('time', mmss(T.secs()))); }, 1000);
  root.querySelector('.demo').gmState = () => ({ n });
};

/* ================= Pancake flipping (Topic 3) ================= */
DEMOS['pancakes'] = (root) => {
  const N = 6;
  let st, start, flips, flipped;
  const stack = h('div', { class: 'pc-stack' }), stats = h('div', { class: 'row tight' }), out = h('div');
  const sorted = (a) => a.every((v, i) => v === i + 1);   /* top to bottom: smallest (1) on top */
  function shuffle() { do { st = range(N).map((i) => i + 1).sort(() => Math.random() - 0.5); } while (sorted(st)); start = st.slice(); flips = 0; flipped = 0; paint(); }
  let busy = false;
  const SPATULA = '<svg viewBox="0 0 240 40" aria-hidden="true"><rect x="0" y="14" width="150" height="12" rx="6" class="sp-handle"/><path d="M140 20 L170 8 L238 10 Q240 20 238 30 L170 32 Z" class="sp-blade"/></svg>';
  function flip(i) {
    if (sorted(st) || busy) return;
    const commit = () => { st = st.slice(0, i + 1).reverse().concat(st.slice(i + 1)); flips++; flipped += i + 1; busy = false; paint(); };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { commit(); return; }
    busy = true;
    /* 1. the spatula slides in under pancake i; 2. everything above it lifts and turns over; 3. the new order is drawn */
    const cake = (v, j) => h('div', { class: 'pc-cake', style: { width: (30 + v * 11) + '%' } }, String(v));
    const group = h('div', { class: 'pc-group' }, st.slice(0, i + 1).map(cake));
    const rest = st.slice(i + 1).map((v, j) => cake(v, j + i + 1));
    const spat = h('div', { class: 'pc-spatula' }); spat.innerHTML = SPATULA;
    put(stack, group, rest, h('div', { class: 'pc-plate' }), spat);
    spat.style.top = (group.offsetTop + group.offsetHeight - 6) + 'px';
    void spat.offsetWidth;   /* start from the off-stage position */
    setTimeout(() => spat.classList.add('in'), 30);
    setTimeout(() => { group.classList.add('flip'); spat.classList.add('lift'); }, 380);
    setTimeout(() => { spat.classList.add('out'); }, 980);
    setTimeout(commit, 1180);
  }
  function best(a0) {   /* uniform cost search over all 6! stacks: fewest pancakes flipped, and fewest flips */
    const key = (a) => a.join(''), goal = range(N).map((i) => i + 1).join('');
    const cost = new Map([[key(a0), 0]]), heap = new Heap(); let o = 0; heap.push(0, o++, a0);
    let byCost = null;
    while (heap.size) { const [c, , a] = heap.pop(); if (c > cost.get(key(a))) continue; if (key(a) === goal) { byCost = c; break; }
      for (let i = 1; i < N; i++) { const b = a.slice(0, i + 1).reverse().concat(a.slice(i + 1)), nc = c + i + 1; if (!cost.has(key(b)) || nc < cost.get(key(b))) { cost.set(key(b), nc); heap.push(nc, o++, b); } } }
    const dist = new Map([[key(a0), 0]]), q = [a0]; let byFlips = null;
    while (q.length) { const a = q.shift(), d = dist.get(key(a)); if (key(a) === goal) { byFlips = d; break; } for (let i = 1; i < N; i++) { const b = a.slice(0, i + 1).reverse().concat(a.slice(i + 1)); if (!dist.has(key(b))) { dist.set(key(b), d + 1); q.push(b); } } }
    return { byCost, byFlips };
  }
  function paint() {
    put(stack, st.map((v, i) => h('button', { type: 'button', class: 'pc-cake', style: { width: (30 + v * 11) + '%' }, title: `Slide the spatula under this pancake and flip the top ${i + 1}`, 'aria-label': `flip the top ${i + 1}`, onclick: () => flip(i) }, String(v))),
      h('div', { class: 'pc-plate' }));
    put(stats, kv('flips', flips), kv('pancakes flipped (cost)', flipped));
    if (sorted(st)) { const b = best(start); put(out, gmWin('Sorted!', `You used ${flips} flips and flipped ${flipped} pancakes. The cheapest solution flips ${b.byCost} pancakes; the fewest flips is ${b.byFlips}. Two cost measures, two different “best” answers — the next slide uses pancakes flipped.`, btn('New stack', shuffle, 'pri'))); }
    else put(out, h('p', { class: 'small' }, 'Click a pancake: the spatula goes under it and everything above it, including it, flips over. Goal: smallest on top, largest at the bottom.'));
  }
  root.append(demoBox('Flip the pancakes', 'Sort the stack using only flips. Try to flip as few pancakes as possible.', h('div', { class: 'row' }, btn('New stack', shuffle, 'pri')), stats, stack, out));
  shuffle();
  root.querySelector('.demo').gmState = () => ({ st: st.slice(), start: start.slice() });
};

/* ================= 8-puzzle (Topic 3) ================= */
DEMOS['eight-play'] = (root) => {
  const GOAL = '012345678';
  let s, start, moves; const T = gmTimer();
  const board = h('div', { class: 'ai-puzzle ep-board' }), stats = h('div', { class: 'row tight' }), out = h('div');
  const nbrs = (x) => { const z = x.indexOf('0'), r = (z / 3) | 0, c = z % 3, o = []; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => { const nr = r + dr, nc = c + dc; if (nr < 0 || nr > 2 || nc < 0 || nc > 2) return; const j = nr * 3 + nc, a = x.split(''); [a[z], a[j]] = [a[j], a[z]]; o.push(a.join('')); }); return o; };
  const man = (x) => { let d = 0; for (let i = 0; i < 9; i++) { if (x[i] === '0') continue; const g = GOAL.indexOf(x[i]); d += Math.abs((i % 3) - (g % 3)) + Math.abs(((i / 3) | 0) - ((g / 3) | 0)); } return d; };
  function optimal(x0) { const heap = new Heap(), g = new Map([[x0, 0]]), closed = new Set(); let o = 0; heap.push(man(x0), o++, x0);
    while (heap.size) { const [, , x] = heap.pop(); if (closed.has(x)) continue; if (x === GOAL) return g.get(x); closed.add(x); const gs = g.get(x) + 1; nbrs(x).forEach((t) => { if (!g.has(t) || gs < g.get(t)) { g.set(t, gs); heap.push(gs + man(t), o++, t); } }); } return null; }
  function shuffle(k) { let x = GOAL, prev = null; for (let i = 0; i < k; i++) { const opts = nbrs(x).filter((t) => t !== prev); prev = x; x = pick(opts); } if (x === GOAL) return shuffle(k); s = start = x; moves = 0; T.reset(); paint(); }
  function tap(i) { if (s === GOAL) return; const t = nbrs(s).find((x) => x[i] === '0'); if (t) { s = t; moves++; T.start(); if (s === GOAL) T.stop(); paint(); } }
  function key(dr, dc) { const z = s.indexOf('0'), r = ((z / 3) | 0) + dr, c = (z % 3) + dc; if (r >= 0 && r < 3 && c >= 0 && c < 3) tap(r * 3 + c); }
  function paint() {
    put(board, s.split('').map((v, i) => h('button', { type: 'button', class: 'pz' + (v === '0' ? ' blank' : '') + (v !== '0' && v === GOAL[i] ? ' home' : ''), 'aria-label': v === '0' ? 'blank' : 'tile ' + v, onclick: () => tap(i) }, v === '0' ? '' : v)));
    put(stats, kv('moves', moves), kv('time', mmss(T.secs())), kv('tiles in place', [...s].filter((v, i) => v !== '0' && v === GOAL[i]).length + ' / 8'));
    if (s === GOAL) { const b = optimal(start); put(out, gmWin(moves === b ? 'Optimal!' : 'Solved!', `${moves} moves; the shortest solution from your start had ${b}. A* finds that shortest solution by itself — the next slides show how.`, btn('New puzzle', () => shuffle(20), 'pri'))); }
    else put(out, h('p', { class: 'small' }, 'Click a tile next to the gap (or use the arrow keys after clicking the board). Goal: the gap top-left, then 1 to 8.'));
  }
  gmKeys(board, { ArrowUp: () => key(1, 0), ArrowDown: () => key(-1, 0), ArrowLeft: () => key(0, 1), ArrowRight: () => key(0, -1) });
  const goalPic = h('div', { class: 'ai-puzzle ep-goal', 'aria-label': 'goal' }, GOAL.split('').map((v) => h('span', { class: 'pz' + (v === '0' ? ' blank' : '') }, v === '0' ? '' : v)));
  root.append(demoBox('Solve the 8-puzzle', 'Slide the tiles into order in as few moves as you can.', h('div', { class: 'row' }, btn('Easy (10)', () => shuffle(10)), btn('Medium (20)', () => shuffle(20), 'pri'), btn('Hard (40)', () => shuffle(40))),
    stats, h('div', { class: 'ep-wrap' }, board, h('div', null, h('small', null, 'Goal'), goalPic)), out));
  shuffle(20);
  setInterval(() => { if (root.offsetParent && moves && s !== GOAL) paint(); }, 1000);
  root.querySelector('.demo').gmState = () => ({ s, start });
};

/* ================= Map colouring (Topic 4) ================= */
DEMOS['map-colour'] = (root) => {
  const P = AUS, COLS = ['R', 'G', 'B'];
  let k = 3, col = {}, clicks = 0;
  const pic = h('div', { class: 'ai-graph-box' }), side = h('div', { class: 'ai-side' });
  const clash = (v) => P.edges.some(([a, b]) => (a === v || b === v) && col[a] && col[a] === col[b]);
  function paint() {
    const kids = [];
    P.vars.forEach((v) => { const g = sv('polygon', { points: P.shape[v], class: 'csp-reg mc-reg' + (col[v] ? ' c-' + col[v] : '') + (clash(v) ? ' mc-clash' : '') }); g.addEventListener('click', () => { const i = COLS.slice(0, k).indexOf(col[v]); col[v] = i + 1 >= k ? undefined : COLS[i + 1]; clicks++; paint(); }); kids.push(g); });
    P.vars.forEach((v) => kids.push(D.T(P.at[v][0], P.at[v][1], v, 'dg-t mc-lab')));
    put(pic, svgEl(400, 345, 'Map of Australia: click a region to colour it', kids, 'ai-csp'));
    const bad = P.edges.filter(([a, b]) => col[a] && col[a] === col[b]), done = P.vars.filter((v) => col[v]).length;
    put(side, h('div', { class: 'row tight' }, kv('coloured', `${done} / ${P.vars.length}`), kv('clashes', bad.length, bad.length ? 'bad' : 'ok'), kv('clicks', clicks)),
      bad.length ? h('p', { class: 'small bad' }, 'Same colour on neighbours: ' + bad.map(([a, b]) => `${a}–${b}`).join(', ')) : null,
      done === P.vars.length && !bad.length ? gmWin('Every neighbour differs!', `Solved in ${clicks} clicks. Variables, domains and constraints — the next slide writes this puzzle as a CSP.`)
        : k === 2 ? h('p', { class: 'small' }, 'Two colours: is it possible? Look at WA, NT and SA — each touches the other two.') : h('p', { class: 'small' }, 'Click a region to cycle red → green → blue → blank. Neighbouring regions must have different colours.'),
      btn('Clear', () => { col = {}; clicks = 0; paint(); }));
  }
  root.append(demoBox('Colour the map', 'Give every state and territory of Australia a colour so that no two neighbours share one.', h('div', { class: 'row' }, seg([{ v: 3, l: '3 colours' }, { v: 2, l: 'Only 2 colours' }], 3, (v) => { k = v; col = {}; clicks = 0; paint(); }).el),
    h('div', { class: 'ai-split' }, pic, side)));
  paint();
  root.querySelector('.demo').gmState = () => ({ k });
};

/* ================= N-queens (Topics 4 and 5) ================= */
DEMOS['queens'] = (root) => {
  const climb = root.getAttribute('data-mode') === 'climb';
  let n = 8, Q, moves = 0, showAtt = !climb, showH = false;
  const board = h('div', { class: 'qn-board' }), stats = h('div', { class: 'row tight' }), out = h('div');
  const attacks = (a, b) => a[0] === b[0] || a[1] === b[1] || Math.abs(a[0] - b[0]) === Math.abs(a[1] - b[1]);
  const pairs = (qs) => { let c = 0; for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) if (attacks(qs[i], qs[j])) c++; return c; };
  function reset() { moves = 0; Q = climb ? range(n).map((c) => [rnd(n), c]) : []; paint(); }
  function tap(r, c) {
    if (climb) { const i = Q.findIndex((q) => q[1] === c); if (Q[i][0] === r || !pairs(Q)) return; Q[i] = [r, c]; moves++; }
    else { const i = Q.findIndex((q) => q[0] === r && q[1] === c); if (i >= 0) Q.splice(i, 1); else if (Q.length < n) { Q.push([r, c]); moves++; } }
    paint();
  }
  function paint() {
    const hNow = pairs(Q), cells = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const q = Q.find((x) => x[0] === r && x[1] === c), att = !q && Q.some((x) => attacks(x, [r, c]));
      const bad = q && Q.some((x) => x !== q && attacks(x, q));
      let label = q ? '♛' : '';
      if (climb && showH && !q) { const alt = Q.map((x) => (x[1] === c ? [r, c] : x)); label = String(pairs(alt)); }
      cells.push(h('button', { type: 'button', class: 'qn-c' + ((r + c) % 2 ? ' dk' : '') + (q ? ' q' : '') + (bad ? ' bad' : '') + (showAtt && att ? ' att' : '') + (climb && showH && !q ? ' hv' : ''), onclick: () => tap(r, c), 'aria-label': `row ${r + 1} column ${c + 1}` }, label));
    }
    board.style.gridTemplateColumns = board.style.gridTemplateRows = `repeat(${n}, minmax(0, 1fr))`; board.style.setProperty('--qn', n); put(board, cells);
    put(stats, climb ? [kv('attacking pairs h', hNow, hNow ? 'warn' : 'ok'), kv('moves', moves)] : [kv('queens', `${Q.length} / ${n}`), kv('attacking pairs', hNow, hNow ? 'bad' : 'ok')]);
    const solved = Q.length === n && !hNow;
    put(out, solved ? gmWin('No queen attacks another!', climb ? `Solved in ${moves} moves. You made h smaller step by step — that is hill climbing. The next slide shows when it gets stuck.` : `Placed ${n} queens. Variables, domains and constraints — the next slide writes this as a CSP.`, btn('New board', reset, 'pri'))
      : h('p', { class: 'small' }, climb ? 'One queen per column. Click a square to move that column’s queen there. Make the number of attacking pairs h reach 0.' : 'Click squares to place queens (click again to remove). Shaded squares are attacked.'));
  }
  const ctl = [seg([4, 5, 6, 8].map((v) => ({ v, l: `${v} × ${v}` })), n, (v) => { n = v; reset(); }).el, btn('New board', reset)];
  if (climb) ctl.push(tsw('Show h for every move', false, (v) => { showH = !!v; paint(); }).el); else ctl.push(tsw('Shade attacked squares', true, (v) => { showAtt = !!v; paint(); }).el);
  root.append(demoBox(climb ? 'Fix the 8 queens, one move at a time' : 'Place the queens', climb ? 'Start from a random board with one queen in each column. Move queens within their column until none attack each other.' : 'Place N queens on an N × N board so that no two share a row, column or diagonal.',
    h('div', { class: 'row' }, ctl), h('div', { class: 'qn-wrap' }, board, h('div', { class: 'qn-side' }, stats, out))));
  reset();
  root.querySelector('.demo').gmState = () => ({ n, climb, Q: Q.map((q) => q.slice()) });
};

/* ================= Cryptarithmetic (Topic 4) ================= */
DEMOS['crypto'] = (root) => {
  const PUZ = { two: ['TWO', 'TWO', 'FOUR'], send: ['SEND', 'MORE', 'MONEY'] };
  let key = 'two', A = {};
  const out = h('div'), grid = h('div', { class: 'cr-grid' }), boxes = h('div', { class: 'cr-letters' });
  const words = () => PUZ[key], letters = () => [...new Set(words().join(''))];
  const val = (w) => (w.split('').every((c) => A[c] != null) ? +w.split('').map((c) => A[c]).join('') : null);
  function paint() {
    const [a, b, s] = words(), L = letters();
    put(boxes, L.map((c) => h('label', { class: 'cr-l' }, h('b', null, c), selectEl(['', ...range(10).map(String)], A[c] == null ? '' : String(A[c]), (v) => { if (v === '') delete A[c]; else A[c] = +v; paint(); }))));
    const W = s.length, row = (w, op) => h('div', { class: 'cr-row' }, h('span', { class: 'cr-op' }, op), range(W - w.length).map(() => h('span', { class: 'cr-d' })), w.split('').map((c) => h('span', { class: 'cr-d' }, h('b', null, c), h('small', null, A[c] == null ? '?' : String(A[c])))));
    put(grid, row(a, ''), row(b, '+'), h('hr'), row(s, '='));
    const used = Object.values(A), dup = used.length !== new Set(used).size, lead = [a[0], b[0], s[0]].filter((c) => A[c] === 0);
    const va = val(a), vb = val(b), vs = val(s), full = L.every((c) => A[c] != null);
    const checks = [[!dup, 'every letter has a different digit'], [!lead.length, 'no word starts with 0'], [full && va + vb === vs, full ? `${va} + ${vb} = ${va + vb}${va + vb === vs ? '' : ` (not ${vs})`}` : 'the sum works (fill every letter)']];
    put(out, h('ul', { class: 'bug-checks' }, checks.map(([ok, t]) => h('li', { class: ok ? 'ok' : 'no' }, (ok ? '✔ ' : '✖ ') + t))),
      checks.every((c) => c[0]) ? gmWin('It adds up!', 'Each letter was a variable with domain 0–9, linked by “all different” and column constraints — the next slide writes it as a CSP.', btn('Try the other puzzle', () => { key = key === 'two' ? 'send' : 'two'; A = {}; pSeg.set(key, true); paint(); }, 'pri')) : null);
  }
  const pSeg = seg([{ v: 'two', l: 'TWO + TWO = FOUR' }, { v: 'send', l: 'SEND + MORE = MONEY (hard)' }], key, (v) => { key = v; A = {}; paint(); });
  root.append(demoBox('Crack the sum', 'Replace each letter with a digit so that the sum is correct. Different letters must get different digits, and no number starts with 0.',
    h('div', { class: 'row' }, pSeg.el, btn('Clear', () => { A = {}; paint(); })), boxes, h('div', { class: 'ai-split' }, grid, out)));
  paint();
  root.querySelector('.demo').gmState = () => ({ key });
};

/* ================= Sudoku (Topic 4) ================= */
DEMOS['sudoku'] = (root) => {
  let cells, given, sel = -1, level = 'easy'; const T = gmTimer();
  const board = h('div', { class: 'sd-board' }), pad = h('div', { class: 'sd-pad' }), stats = h('div', { class: 'row tight' }), out = h('div');
  function newGame() {
    const base = (r, c) => (r * 3 + ((r / 3) | 0) + c) % 9;   /* a valid solved pattern, then shuffled */
    const perm = range(9).sort(() => Math.random() - 0.5), band = () => range(3).sort(() => Math.random() - 0.5);
    const rows = band().flatMap((b) => band().map((r) => b * 3 + r)), colsI = band().flatMap((b) => band().map((c) => b * 3 + c));
    const sol = range(81).map((i) => perm[base(rows[(i / 9) | 0], colsI[i % 9])] + 1);
    const holes = new Set(); const want = level === 'easy' ? 38 : 48;
    while (holes.size < want) holes.add(rnd(81));
    cells = sol.map((v, i) => (holes.has(i) ? 0 : v)); given = cells.map((v) => v > 0); sel = cells.indexOf(0); T.reset(); paint();
  }
  const peers = (i) => { const r = (i / 9) | 0, c = i % 9, br = r - r % 3, bc = c - c % 3; return range(81).filter((j) => j !== i && (((j / 9) | 0) === r || j % 9 === c || ((((j / 9) | 0) - ((j / 9) | 0) % 3) === br && (j % 9 - j % 9 % 3) === bc))); };
  const wrong = (i) => cells[i] && peers(i).some((j) => cells[j] === cells[i]);
  function setv(v) { if (sel < 0 || given[sel]) return; cells[sel] = v; T.start(); if (cells.every((x, i) => x && !wrong(i))) T.stop(); paint(); }
  function paint() {
    put(board, cells.map((v, i) => h('button', { type: 'button', class: 'sd-c' + (given[i] ? ' g' : '') + (i === sel ? ' sel' : '') + (sel >= 0 && cells[sel] && v === cells[sel] ? ' same' : '') + (wrong(i) ? ' bad' : '') + ((i % 9) % 3 === 2 && i % 9 !== 8 ? ' rb' : '') + ((((i / 9) | 0) % 3 === 2) && i < 72 ? ' bb' : ''), onclick: () => { sel = i; paint(); board.focus(); } }, v ? String(v) : '')));
    put(pad, range(9).map((d) => btn(String(d + 1), () => setv(d + 1))), btn('Erase', () => setv(0)));
    const left = cells.filter((v) => !v).length, bad = cells.filter((_, i) => wrong(i)).length;
    put(stats, kv('empty squares', left), kv('clashes', bad, bad ? 'bad' : 'ok'), kv('time', mmss(T.secs())));
    put(out, !left && !bad ? gmWin('Solved!', `Time ${mmss(T.secs())}. You crossed out impossible digits in rows, columns and boxes — that is constraint propagation (arc consistency) in the next slides.`, btn('New puzzle', newGame, 'pri'))
      : h('p', { class: 'small' }, 'Click a square, then a number (or type 1–9; arrow keys move). Every row, column and 3 × 3 box must hold 1–9 once.'));
  }
  const mv = (d) => () => { sel = sel < 0 ? 0 : (sel + d + 81) % 81; paint(); };
  gmKeys(board, Object.assign({ ArrowUp: mv(-9), ArrowDown: mv(9), ArrowLeft: mv(-1), ArrowRight: mv(1), Backspace: () => setv(0), Delete: () => setv(0) }, Object.fromEntries(range(9).map((d) => [String(d + 1), () => setv(d + 1)]))));
  root.append(demoBox('Play Sudoku', 'Fill the grid so that every row, column and box contains the digits 1 to 9.', h('div', { class: 'row' }, seg([{ v: 'easy', l: 'Easy' }, { v: 'medium', l: 'Medium' }], level, (v) => { level = v; newGame(); }).el, btn('New puzzle', newGame)),
    stats, h('div', { class: 'sd-wrap' }, board, h('div', null, pad, out))));
  newGame();
  setInterval(() => { if (root.offsetParent && T.secs() && cells.some((v) => !v)) put(stats.lastChild, h('small', null, 'time'), h('b', null, mmss(T.secs()))); }, 1000);
  root.querySelector('.demo').gmState = () => ({ cells: cells.slice(), given: given.slice() });
};

/* ================= Gridworld by hand (Topic 9) ================= */
DEMOS['grid-play'] = (root) => {
  const LIVE = -0.04, EXIT = { '4,3': 1, '4,2': -1 }, WALL = '2,2';
  let pos, total, steps, log, episodes = [], noisy = true, over;
  const board = h('div', { class: 'gw-board' }), stats = h('div', { class: 'row tight' }), out = h('div'), logEl = h('ol', { class: 'gw-log' });
  const DIR = { Up: [0, 1], Down: [0, -1], Left: [-1, 0], Right: [1, 0] }, SIDE = { Up: ['Left', 'Right'], Down: ['Left', 'Right'], Left: ['Up', 'Down'], Right: ['Up', 'Down'] };
  function reset() { pos = [1, 1]; total = 0; steps = 0; log = []; over = false; paint(); }
  function act(a) {
    if (over) return;
    let real = a; const r = Math.random();
    if (noisy && r < 0.1) real = SIDE[a][0]; else if (noisy && r < 0.2) real = SIDE[a][1];
    const [dx, dy] = DIR[real], nx = pos[0] + dx, ny = pos[1] + dy;
    const blocked = nx < 1 || nx > 4 || ny < 1 || ny > 3 || `${nx},${ny}` === WALL;
    if (!blocked) pos = [nx, ny];
    total += LIVE; steps++;
    let line = `You chose ${a}` + (real !== a ? ` — slipped ${real}!` : '') + (blocked ? ' — bumped into a wall.' : '.');
    const ex = EXIT[pos.join()];
    if (ex != null) { total += ex; over = true; episodes.push(total); line += ` Exit ${ex > 0 ? '+1' : '−1'}.`; }
    log.unshift(line); paint();
  }
  function paint() {
    const cells = [];
    for (let y = 3; y >= 1; y--) for (let x = 1; x <= 4; x++) {
      const k = `${x},${y}`, ex = EXIT[k];
      cells.push(h('div', { class: 'gw-c' + (k === WALL ? ' wall' : '') + (ex > 0 ? ' win' : ex < 0 ? ' lose' : '') }, ex != null ? h('b', null, ex > 0 ? '+1' : '−1') : null, pos[0] === x && pos[1] === y ? h('i', { class: 'gw-bot' }, '🤖') : null));
    }
    put(board, cells);
    const avg = episodes.length ? episodes.reduce((s, v) => s + v, 0) / episodes.length : null;
    put(stats, kv('this episode', total.toFixed(2)), kv('steps', steps), kv('episodes played', episodes.length), avg != null ? kv('your average', avg.toFixed(2), avg > 0 ? 'ok' : 'bad') : null);
    put(logEl, log.slice(0, 6).map((l) => h('li', null, l)));
    put(out, over ? gmWin(total > 0 ? 'You escaped with +1.' : 'You fell into −1.', `Episode total ${total.toFixed(2)} (each step costs 0.04). Play a few episodes: is the short path along the −1 square worth the risk of slipping? The next slides compute the best choice in every square.`, btn('Next episode', reset, 'pri'))
      : h('p', { class: 'small' }, 'Choose a direction. The floor is slippery: 80% you go where you meant, 10% slide to each side. Each step costs 0.04.'));
  }
  const pad = h('div', { class: 'gm-pad' }, btn('▲', () => act('Up')), h('div', null, btn('◀', () => act('Left')), btn('▼', () => act('Down')), btn('▶', () => act('Right'))));
  gmKeys(board, { ArrowUp: () => act('Up'), ArrowDown: () => act('Down'), ArrowLeft: () => act('Left'), ArrowRight: () => act('Right') });
  root.append(demoBox('Cross the slippery gridworld', 'Reach the +1 exit. Avoid −1. Your moves do not always go where you want.',
    h('div', { class: 'row' }, tsw('Slippery floor (noise 0.2)', true, (v) => { noisy = !!v; }).el, btn('Reset my average', () => { episodes = []; reset(); })), stats, h('div', { class: 'gw-wrap' }, board, pad, logEl), out));
  reset();
  root.querySelector('.demo').gmState = () => ({ noisy });
};

/* ================= Slot machines by hand (Topic 9) ================= */
DEMOS['bandit-play'] = (root) => {
  const PULLS = 30;
  let p, pulls, wins, left, last;
  const machines = h('div', { class: 'bd-row' }), stats = h('div', { class: 'row tight' }), out = h('div');
  function reset() { p = [0.3, 0.5, 0.7].sort(() => Math.random() - 0.5); pulls = [0, 0, 0]; wins = [0, 0, 0]; left = PULLS; last = null; paint(); }
  function pull(i) { if (!left) return; const w = Math.random() < p[i]; pulls[i]++; if (w) wins[i]++; left--; last = [i, w]; paint(); }
  function paint() {
    put(machines, [0, 1, 2].map((i) => h('button', { type: 'button', class: 'bd-m' + (last && last[0] === i ? (last[1] ? ' won' : ' lost') : ''), onclick: () => pull(i), disabled: !left },
      h('b', null, 'Machine ' + 'ABC'[i]), h('span', { class: 'bd-face' }, last && last[0] === i ? (last[1] ? '💰' : '·') : '🎰'),
      h('small', null, pulls[i] ? `${wins[i]} wins / ${pulls[i]} pulls (${Math.round(100 * wins[i] / pulls[i])}%)` : 'not tried yet'), !left ? h('small', { class: 'bd-true' }, `true rate ${Math.round(p[i] * 100)}%`) : null)));
    const total = wins.reduce((s, v) => s + v, 0), best = Math.max(...p);
    put(stats, kv('pulls left', left), kv('coins won', total));
    if (!left) {
      const regret = pulls.reduce((s, n, i) => s + n * (best - p[i]), 0);
      put(out, gmWin('Out of pulls.', `You won ${total} coins. Always playing the best machine would win ${Math.round(best * PULLS)} on average; your choices cost about ${regret.toFixed(1)} coins of regret. Exploring found the best machine, but every test pull on a worse one cost something — the next slide measures exactly that.`, btn('Play again', reset, 'pri')));
    } else put(out, h('p', { class: 'small' }, 'Each machine pays 1 coin with its own hidden chance. You have 30 pulls: try machines to learn which is best, then use it.'));
  }
  root.append(demoBox('Three slot machines', 'Win as many coins as you can in 30 pulls. You do not know which machine is best.', stats, machines, out));
  reset();
  root.querySelector('.demo').gmState = () => ({});
};


/* ================= every game: Full screen and How to play ================= */
const GAME_HELP = {
  pacman: ['Goal: eat every dot without being caught.', 'Click the maze, then steer with the arrow keys (or the on-screen arrows). Pac-Man keeps moving in the last direction you chose.', 'Big dots make the ghosts blue for a few seconds: eat them for 200 points.', 'The red ghost always takes the shortest path to you; the pink one mostly wanders.', 'Think while you play: what do you perceive each step, and what do you decide? That is an agent.'],
  'route-game': ['Goal: drive from Arad to Bucharest using as few kilometres as possible.', 'Click a highlighted city next to where you are to drive there; the number on each road is its length.', '◀ Undo takes back the last road; Start again resets the trip.', 'At Bucharest you see how far you were from the shortest route (418 km).'],
  hanoi: ['Goal: move the whole tower from peg A to peg C.', 'Click a peg to lift its top disc, then click another peg to put it down.', 'Never put a larger disc on a smaller one; only one disc moves at a time.', 'The fewest moves for n discs is 2ⁿ − 1. “Show me the solution” plays the best plan.'],
  pancakes: ['Goal: smallest pancake on top, largest at the bottom.', 'Click a pancake: the spatula goes under it and everything above it, including it, flips over.', 'The cost is the number of pancakes you flip, so flipping a tall stack costs more.', 'When sorted, you see the cheapest possible cost and the fewest possible flips.'],
  'eight-play': ['Goal: the gap in the top-left corner, then tiles 1 to 8 in order (see the small Goal picture).', 'Click a tile next to the gap to slide it, or click the board and use the arrow keys.', 'Green tiles are already in place.', 'Easy / Medium / Hard shuffle the board 10, 20 or 40 moves away from the goal.'],
  'map-colour': ['Goal: colour every region so that no two neighbours share a colour.', 'Click a region to cycle red → green → blue → blank.', 'Regions with a thick red border clash with a neighbour.', 'Try “Only 2 colours” — is it possible? Look at WA, NT and SA.'],
  queens: ['Goal: N queens, and no two in the same row, column or diagonal.', 'Place the queens: click a square to place or remove a queen; shaded squares are attacked.', 'Fix the queens: each column has one queen; click a square to move that column’s queen there until the number of attacking pairs h is 0.', '“Show h for every move” writes on each square what h would become — the hill-climbing view.'],
  crypto: ['Goal: give each letter a digit so that the sum is correct.', 'Pick a digit for each letter in the boxes; the sum underneath updates.', 'Different letters must get different digits, and no number may start with 0.', 'The ticks show which rules already hold.'],
  sudoku: ['Goal: every row, column and 3 × 3 box holds the digits 1 to 9 once.', 'Click a square, then a number (or type 1–9). Erase or Backspace clears it.', 'Arrow keys move the selection after you click the board.', 'Red digits clash with another digit in the same row, column or box.'],
  'grid-play': ['Goal: reach the +1 exit and avoid −1.', 'Choose a direction with the arrows (keys or buttons). The floor is slippery: 80% you go where you meant, 10% you slide to each side.', 'Every step costs 0.04, so wandering is not free.', 'Play several episodes and watch your average: is the short path next to −1 worth the risk?'],
  'bandit-play': ['Goal: win as many coins as you can in 30 pulls.', 'Click a machine to pull it. Each pays 1 coin with its own hidden chance.', 'Trying machines teaches you which is best (exploring); using the best one earns coins (exploiting).', 'At the end the true chances and your regret are shown.'],
  vacuum: ['Goal: keep both rooms clean for as many steps as possible.', 'You see only your own room. Choose Left, Suck or Right (or ← →, Space).', 'Level 2: dirt falls back in; Level 3: every move costs a point.', 'At the end the same dirt is replayed for the three-rule reflex agent and for a perfect agent.'],
  tictactoe: ['Goal: get three in a row (across, down or diagonal) before the other side does.', 'Easy and Medium: the computer uses minimax but sometimes makes a mistake. Spot it and win.', 'Perfect: the computer searches every continuation and never loses. The best you can get is a draw.', 'Two players: X and O take turns on the same screen.', 'Turn on the hint to see whether each empty square leads to a win, a draw or a loss for the player to move.']
};
/* the name in the title bar: just the game's name, as popular web games show it (Wordle, Sudoku, Tic-Tac-Toe);
   the longer description moves into the How to play card */
const GAME_NAME = { pacman: 'Pac-Man', vacuum: 'Vacuum World', 'route-game': 'Road to Bucharest', hanoi: 'Tower of Hanoi', pancakes: 'Pancake Flip', 'eight-play': '8-Puzzle', 'map-colour': 'Map Colouring', queens: 'N-Queens', climb: 'Fix the Queens', crypto: 'Cryptarithm', sudoku: 'Sudoku', tictactoe: 'Tic-Tac-Toe', 'grid-play': 'Gridworld', 'bandit-play': 'Slot Machines' };
const GAME_ICON = { pacman: '🟡', vacuum: '🤖', 'route-game': '🗺️', hanoi: '🗼', pancakes: '🥞', 'eight-play': '🔢', 'map-colour': '🎨', queens: '♛', climb: '⛰️', crypto: '➕', sudoku: '🧩', tictactoe: '⭕', 'grid-play': '🧊', 'bandit-play': '🎰' };
/* Every game box is laid out like a game screen:
     .gm-bar   icon, title and tagline on the left; AI solver, Help and Full screen on the right
     .gm-deck  the game's own controls on the left, its score chips (the .kv counters) on the right
     .gm-main  the board, centred, with the status line (.gm-foot) under it
   The game's own elements are only moved, never rebuilt, so the game code keeps working on them. */
function addGameTools(box, id) {
  if (!box || box.querySelector('.gm-tools')) return;
  box.classList.add('gm');
  const main = box.querySelector(':scope > .pm-wrap, :scope > .hn-board, :scope > .rg-map, :scope > .pc-stack, :scope > .ep-wrap, :scope > .qn-wrap, :scope > .sd-wrap, :scope > .gw-wrap, :scope > .bd-row, :scope > .vac-stage, :scope > .ttt, :scope > .ai-split');
  if (main) main.classList.add('gm-main');
  const title = box.querySelector(':scope > h3'), tag = box.querySelector(':scope > p.sub, :scope > h3 + p.small');
  const mode = box.parentNode && box.parentNode.getAttribute && box.parentNode.getAttribute('data-mode');
  const key = mode === 'climb' ? 'climb' : id;
  if (title && GAME_NAME[key]) title.textContent = GAME_NAME[key];
  /* the control deck: everything between the title and the board */
  const ctrls = h('div', { class: 'gm-ctrls' }), stats = h('div', { class: 'gm-stats' });
  if (main) {
    Array.from(box.children).filter((k) => k !== title && k !== tag && (k.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING)).forEach((k) => {
      const els = Array.from(k.children);
      (k.classList.contains('row') && els.length && els.every((e) => e.classList.contains('kv')) ? stats : ctrls).append(k);
    });
    for (let k = main.nextElementSibling; k; k = k.nextElementSibling) k.classList.add('gm-foot');
  }
  const deck = h('div', { class: 'gm-deck' }, ctrls.children.length ? ctrls : null, stats.children.length ? stats : null);
  if (tag) tag.className = 'gm-help-lead';   /* the element itself moves, so a game that rewrites it (tic-tac-toe) still can */
  const help = h('div', { class: 'gm-help', hidden: true, role: 'dialog', 'aria-label': 'How to play' }, h('h4', null, 'How to play'), tag, h('ul', null, (GAME_HELP[id] || ['Click and play.']).map((t) => h('li', null, t))),
    btn('Got it', () => { help.hidden = true; }, 'pri'));
  const tbtn = (ic, label, fn, cls) => { const b = btn('', fn, 'gm-tb' + (cls ? ' ' + cls : '')); b.append(h('span', { class: 'gm-tb-ic', 'aria-hidden': 'true' }, ic), h('span', { class: 'gm-tb-l' }, label)); b.title = label; return b; };
  const setT = (b, ic, label) => { b.querySelector('.gm-tb-ic').textContent = ic; b.querySelector('.gm-tb-l').textContent = label; b.title = label; };
  const fsBtn = tbtn('⛶', 'Full screen', () => {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (box.requestFullscreen || box.webkitRequestFullscreen).call(box);
  });
  const sync = () => { const on = (document.fullscreenElement || document.webkitFullscreenElement) === box; setT(fsBtn, on ? '✕' : '⛶', on ? 'Exit full screen' : 'Full screen'); if (window.fitDemos) setTimeout(window.fitDemos, 60); };
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
  const helpBtn = tbtn('?', 'How to play', () => { help.hidden = !help.hidden; helpBtn.classList.toggle('on', !help.hidden); });
  help.querySelector('.btn').addEventListener('click', () => helpBtn.classList.remove('on'));
  let algoBtn = null;
  if (typeof GAME_ALGO !== 'undefined' && GAME_ALGO[id]) {
    algoBtn = tbtn('🧠', 'How the AI solves it', () => {
      help.hidden = true; helpBtn.classList.remove('on');
      if (box.classList.contains('gm-algo-on')) { if (box.gmAlgoClose) box.gmAlgoClose(); } else openAlgo(box, id);
    }, 'gm-ai');
    /* the button doubles as the way back while the walkthrough is open */
    new MutationObserver(() => { const on = box.classList.contains('gm-algo-on'); algoBtn.classList.toggle('on', on); setT(algoBtn, on ? '🎮' : '🧠', on ? 'Back to the game' : 'How the AI solves it'); })
      .observe(box, { attributes: true, attributeFilter: ['class'] });
  }
  const tools = h('div', { class: 'gm-tools', role: 'toolbar', 'aria-label': 'Game tools' }, algoBtn, helpBtn, fsBtn);
  const bar = h('div', { class: 'gm-bar' },
    h('div', { class: 'gm-id' }, h('span', { class: 'gm-ico', 'aria-hidden': 'true' }, GAME_ICON[key] || '🎮'), h('div', { class: 'gm-ttl' }, title)),
    tools);
  box.prepend(bar, help, deck);
  if (!deck.children.length) deck.remove();
}
['pacman', 'route-game', 'hanoi', 'pancakes', 'eight-play', 'map-colour', 'queens', 'crypto', 'sudoku', 'grid-play', 'bandit-play', 'vacuum', 'tictactoe'].forEach((id) => {
  const make = DEMOS[id]; if (!make) return;
  DEMOS[id] = (root) => { make(root); addGameTools(root.querySelector('.demo'), id); };
});
/* in full screen the slide keys must not change the slide underneath the game */
document.addEventListener('keydown', (e) => {
  const fs = document.fullscreenElement || document.webkitFullscreenElement;
  if (fs && fs.classList && fs.classList.contains('gm') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' ', 'Home', 'End', 'f', 'F', 'm', 'M'].includes(e.key)) e.stopImmediatePropagation();
});
