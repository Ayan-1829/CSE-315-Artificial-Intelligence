/* "How the AI solves it": for every game, the algorithm that suits it, shown step by step.
   Each GAME_ALGO[id](state) returns { name, intro, steps: [{ pic: () => Node, text: html }] }.
   state comes from the game itself (box.gmState()), so the steps start from the position on screen. */
const GAME_ALGO = {};

/* ---------- small drawing helpers ---------- */
const alR = (x, y, w, hh, cls, rx) => sv('rect', { x, y, width: w, height: hh, rx: rx || 0, class: cls || '' });
const alL = (x1, y1, x2, y2, cls) => sv('line', { x1, y1, x2, y2, class: cls || 'al-ln' });
const alC = (cx, cy, r, cls) => sv('circle', { cx, cy, r, class: cls || '' });
function alT(x, y, s, cls, size, anchor) {
  const a = { x, y, 'text-anchor': anchor || 'middle', 'dominant-baseline': 'central', class: 'al-t ' + (cls || '') };
  if (size) a.style = { fontSize: size + 'px' };
  return sv('text', a, String(s));
}
const alSvg = (w, hh, label, kids, cls) => { const e = svgEl(w, hh, label, kids, 'al-svg ' + (cls || '')); e.setAttribute('width', Math.round(w * 1.3)); return e; };
const alSay = (html) => { const d = h('div', { class: 'al-say' }); d.innerHTML = html; return d; };   /* text written in this file only */
const fmtV = (v) => (v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0');
/* keep long traces readable: the first steps, a note, then the last steps */
function alTrim(steps, head, tail) {
  head = head || 120; tail = tail || 30;
  if (steps.length <= head + tail + 1) return steps;
  const cut = steps.length - head - tail, mid = steps[head + cut - 1];
  return steps.slice(0, head).concat([{ pic: mid.pic, text: `<b>… ${cut} more steps of the same kind are skipped here.</b> The algorithm keeps going exactly the same way; the last steps follow.` }], steps.slice(-tail));
}

/* ---------- the viewer, opened from the game's "How the AI solves it" button ---------- */
function openAlgo(box, id) {
  const make = GAME_ALGO[id]; if (!make) return;
  const old = box.querySelector(':scope > .gm-algo'); if (old) old.remove();
  const spec = make(box.gmState ? box.gmState() : {});
  const pic = h('div', { class: 'al-pic' }), say = h('div', { class: 'al-text' });
  const ctl = stepper(spec.steps.length, (i) => { const s = spec.steps[i]; put(pic, s.pic()); put(say, alSay(s.text)); if (window.fitDemos) window.fitDemos(); }, { ms: spec.ms || 1300 });
  const close = () => { ctl.stop(); panel.remove(); box.classList.remove('gm-algo-on'); if (window.fitDemos) window.fitDemos(); };
  const panel = h('div', { class: 'gm-algo' },
    h('div', { class: 'al-head' }, h('div', { class: 'al-ttl' }, h('span', { class: 'al-kicker' }, 'How the AI solves it'), h('h3', null, spec.name), h('p', { class: 'al-intro' }, spec.intro)),
      btn('✕ Close', close, 'al-back')),
    h('div', { class: 'al-player' }, ctl.el), h('div', { class: 'al-body' }, pic, say));
  box.gmAlgoClose = close; box.classList.add('gm-algo-on'); box.append(panel); ctl.go(0);
}

/* =====================================================================
   Tic-tac-toe: the minimax game tree
   ===================================================================== */
GAME_ALGO.tictactoe = (st) => {
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const win = (s) => { for (const [a, c, d] of LINES) if (s[a] && s[a] === s[c] && s[a] === s[d]) return s[a]; return s.every(Boolean) ? 'draw' : null; };
  const other = (p) => (p === 'X' ? 'O' : 'X'), empt = (s) => range(9).filter((i) => !s[i]);
  const NAME = ['top-left', 'top', 'top-right', 'left', 'centre', 'right', 'bottom-left', 'bottom', 'bottom-right'];
  let b = (st.b || Array(9).fill('')).slice(), q = st.turn || 'X', note = '';
  if (win(b)) { b = Array(9).fill(''); q = 'X'; note = 'This game is over, so the tree starts again from an empty board. '; }
  const o = other(q), memo = new Map();
  function val(s, toMove) {   /* value for q: +1 q wins, 0 draw, −1 q loses */
    const key = s.join(',') + toMove; if (memo.has(key)) return memo.get(key);
    const w = win(s); let v;
    if (w) v = w === 'draw' ? 0 : w === q ? 1 : -1;
    else { const vs = empt(s).map((i) => { s[i] = toMove; const r = val(s, other(toMove)); s[i] = ''; return r; }); v = toMove === q ? Math.max(...vs) : Math.min(...vs); }
    memo.set(key, v); return v;
  }
  const kids = empt(b).map((i) => {
    const s = b.slice(); s[i] = q; const w = win(s);
    const grand = w ? [] : empt(s).map((j) => { const s2 = s.slice(); s2[j] = o; return { j, s: s2, v: val(s2, q) }; });
    return { i, s, w, grand, v: w ? (w === 'draw' ? 0 : 1) : Math.min(...grand.map((g) => g.v)) };
  });
  const W = 980, LEFT = 150;
  function board(s, x, y, size, nw, cls) {
    const c = size / 3, k = [alR(x, y, size, size, 'al-bd ' + (cls || ''), 4)];
    for (let t = 1; t < 3; t++) { k.push(alL(x + c * t, y + 4, x + c * t, y + size - 4, 'al-grid')); k.push(alL(x + 4, y + c * t, x + size - 4, y + c * t, 'al-grid')); }
    s.forEach((m, i) => { if (m) k.push(alT(x + (i % 3) * c + c / 2, y + ((i / 3) | 0) * c + c / 2 + 1, m, 'al-m al-' + m + (i === nw ? ' al-new' : ''), c * 0.72)); });
    return sv('g', null, k);
  }
  const vcls = (v) => (v > 0 ? 'al-vw' : v < 0 ? 'al-vl' : 'al-vd'), vword = (v) => (v > 0 ? q + ' wins' : v < 0 ? q + ' loses' : 'draw');
  const row = (n, y, maxS) => { const slot = Math.min(108, (W - LEFT - 10) / n), size = Math.min(maxS, slot - 18), x0 = LEFT + ((W - LEFT - 10) - slot * n) / 2; return range(n).map((k) => ({ x: x0 + k * slot + (slot - size) / 2, y, size })); };
  function pic(focus, shown, showGrand, pickMin, best) {
    return () => {
      const k = [], RS = 74, rx = LEFT + (W - LEFT - 10) / 2 - RS / 2, ry = 10;
      const cp = row(kids.length, 150, 70), gp = focus >= 0 ? row(Math.max(1, kids[focus].grand.length), 330, 64) : [];
      k.push(alT(10, ry + RS / 2, `MAX: ${q} to move`, 'al-lvl', 15, 'start'));
      k.push(alT(10, 150 + 35, `MIN: ${o} to move`, 'al-lvl', 15, 'start'));
      if (showGrand && kids[focus].grand.length) k.push(alT(10, 330 + 32, `MAX: ${q} to move`, 'al-lvl', 15, 'start'), alT(10, 330 + 52, '(value from the', 'al-sm', 12, 'start'), alT(10, 330 + 66, 'rest of the game)', 'al-sm', 12, 'start'));
      kids.forEach((c, j) => { const p = cp[j]; k.push(alL(rx + RS / 2, ry + RS, p.x + p.size / 2, p.y, j === focus || j === best ? 'al-ln al-ln-on' : 'al-ln')); });
      k.push(board(b, rx, ry, RS, -1, 'al-root'));
      kids.forEach((c, j) => {
        const p = cp[j]; k.push(board(c.s, p.x, p.y, p.size, c.i, j === best ? 'al-best' : j === focus ? 'al-focus' : ''));
        if (shown.has(j)) k.push(alT(p.x + p.size / 2, p.y + p.size + 15, fmtV(c.v), 'al-v ' + vcls(c.v), 17), alT(p.x + p.size / 2, p.y + p.size + 32, vword(c.v), 'al-sm', 11));
      });
      if (showGrand) {
        const c = kids[focus], p = cp[focus], mn = Math.min(...c.grand.map((g) => g.v)), mi = c.grand.findIndex((g) => g.v === mn);
        c.grand.forEach((g, t) => {
          const z = gp[t]; k.push(alL(p.x + p.size / 2, p.y + p.size + (shown.has(focus) ? 40 : 6), z.x + z.size / 2, z.y, pickMin && t === mi ? 'al-ln al-ln-on' : 'al-ln'));
          k.push(board(g.s, z.x, z.y, z.size, g.j, pickMin && t === mi ? 'al-min' : ''));
          k.push(alT(z.x + z.size / 2, z.y + z.size + 15, fmtV(g.v), 'al-v ' + vcls(g.v), 16));
        });
      }
      return alSvg(W, showGrand ? 440 : 262, 'Minimax game tree', k);
    };
  }
  const steps = [], shown = new Set();
  steps.push({ pic: pic(-1, new Set()), text: note + `It is <b>${q}</b>’s turn, so ${q} is <b>MAX</b>: it wants the highest value. Values are counted from ${q}’s side: <b>+1</b> ${q} wins, <b>0</b> draw, <b>−1</b> ${q} loses.<br>Step 1: list every legal move. That gives <b>${kids.length}</b> children.` });
  kids.forEach((c, j) => {
    if (c.w) { shown.add(j); steps.push({ pic: pic(j, new Set(shown)), text: `${q} in the <b>${NAME[c.i]}</b> square ${c.w === 'draw' ? 'fills the board: a draw, value <b>0</b>' : `makes three in a row: ${q} wins, value <b>+1</b>`}. A finished game needs no search below it.` }); return; }
    steps.push({ pic: pic(j, new Set(shown), true), text: `Try ${q} in the <b>${NAME[c.i]}</b> square. Now ${o} is <b>MIN</b> and has ${c.grand.length} replies. The number under each reply is its value, found by searching the rest of the game in the same way.` });
    shown.add(j);
    steps.push({ pic: pic(j, new Set(shown), true, true), text: `MIN picks the reply that is worst for ${q}: value <b>${fmtV(c.v)}</b> (highlighted). This value is <b>backed up</b>: ${q} in the ${NAME[c.i]} square is worth ${fmtV(c.v)}.` });
  });
  const bv = Math.max(...kids.map((c) => c.v)), best = kids.findIndex((c) => c.v === bv);
  steps.push({ pic: pic(-1, new Set(shown), false, false, best), text: `Every move now has a value. MAX takes the highest: <b>${q} in the ${NAME[kids[best].i]} square</b> (value ${fmtV(bv)}). ${bv > 0 ? 'This move forces a win.' : bv === 0 ? 'With best play from both sides the game ends in a draw.' : 'Every move loses against perfect play.'}<br>The full search visited <b>${memo.size.toLocaleString()}</b> different positions. Alpha–beta pruning would skip branches that cannot change this choice.` });
  return { name: 'Minimax: the game tree', intro: 'The computer imagines every move, every reply, and so on to the end of the game, then backs the results up the tree: MAX takes the largest value, MIN the smallest.', steps, ms: 1600 };
};

/* =====================================================================
   Pac-Man: breadth-first search for the chasing ghost
   ===================================================================== */
GAME_ALGO.pacman = (st) => {
  const MAP = st.MAP, Hh = MAP.length, W = MAP[0].length, wall = (x, y) => MAP[y][x] === '#';
  const pac = st.pac || { x: 7, y: 7 }, gh = st.ghost || { x: 6, y: 5 };
  const dist = new Map([[pac.y * W + pac.x, 0]]), layers = [[[pac.x, pac.y]]];
  let qd = [[pac.x, pac.y]], found = pac.x === gh.x && pac.y === gh.y;
  while (qd.length && !found) {
    const nxt = [];
    qd.forEach(([x, y]) => [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (!wall(nx, ny) && !dist.has(k)) { dist.set(k, layers.length); nxt.push([nx, ny]); if (nx === gh.x && ny === gh.y) found = true; } }));
    if (!nxt.length) break; layers.push(nxt); qd = nxt;
  }
  const dGhost = dist.get(gh.y * W + gh.x);
  const path = [[gh.x, gh.y]];
  if (dGhost != null) { let [x, y] = [gh.x, gh.y]; for (let d = dGhost; d > 0; d--) { const n = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => [x + dx, y + dy]).find(([a, c]) => dist.get(c * W + a) === d - 1); [x, y] = n; path.push(n); } }
  const C = 38;
  const NAMES = { '0,-1': 'up', '0,1': 'down', '-1,0': 'left', '1,0': 'right' };
  function pic(upto, showPath) {
    return () => {
      const k = [], onPath = new Set(showPath ? path.map(([x, y]) => y * W + x) : []);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
        const kk = y * W + x, d = dist.get(kk);
        if (wall(x, y)) { k.push(alR(x * C, y * C, C, C, 'al-wall')); continue; }
        const seen = d != null && d <= upto;
        k.push(alR(x * C + 1, y * C + 1, C - 2, C - 2, 'al-cell' + (seen ? (d === upto ? ' al-front' : ' al-seen') : '') + (onPath.has(kk) ? ' al-path' : '')));
        if (seen) k.push(alT(x * C + C / 2, y * C + C / 2 + 1, d, 'al-d', 13));
      }
      k.push(alC(pac.x * C + C / 2, pac.y * C + C / 2, C * 0.36, 'al-pac'));
      k.push(sv('path', { d: `M${gh.x * C + 7} ${gh.y * C + C - 6} v-${C / 2 - 4} a${C / 2 - 7} ${C / 2 - 7} 0 0 1 ${C - 14} 0 v${C / 2 - 4} l-6 -5 l-6 5 l-6 -5 l-6 5 z`, class: 'al-ghost' }));
      return alSvg(W * C, Hh * C, 'Breadth-first search through the maze', k);
    };
  }
  const steps = [{ pic: pic(0), text: 'The red ghost wants the shortest way to Pac-Man. Breadth-first search starts at Pac-Man’s square (distance <b>0</b>) and puts it in a first-in, first-out queue.' }];
  for (let d = 1; d < layers.length; d++) {
    const hit = layers[d].some(([x, y]) => x === gh.x && y === gh.y);
    steps.push({ pic: pic(d), text: `Layer <b>${d}</b>: take every square from the queue and add its open neighbours that have no number yet. ${layers[d].length} new square${layers[d].length > 1 ? 's' : ''} get distance ${d} (highlighted).` + (hit ? ` <b>The ghost’s square is reached</b>: the ghost is ${d} steps from Pac-Man. BFS can stop.` : ' BFS explores the maze in rings, nearest squares first.') });
  }
  if (dGhost != null && dGhost > 0) {
    const [nx, ny] = path[1], dir = NAMES[`${nx - gh.x},${ny - gh.y}`];
    steps.push({ pic: pic(layers.length - 1, true), text: `The ghost compares its neighbours’ distances and moves to the smallest one: <b>${dir}</b> (distance ${dGhost - 1}). Repeating this traces the shortest path (outlined). Because Pac-Man moves, the ghost runs this search again after every step.` });
  } else steps.push({ pic: pic(layers.length - 1, true), text: dGhost === 0 ? 'The ghost is on Pac-Man’s square already.' : 'The ghost cannot reach Pac-Man from where it is.' });
  return { name: 'Breadth-first search: how the ghost chases you', intro: 'Each square gets its distance from Pac-Man, one ring at a time. Then the ghost simply walks downhill: always to the neighbour with the smaller number.', steps, ms: 900 };
};

/* =====================================================================
   Route to Bucharest: A* search with straight-line distance
   ===================================================================== */
GAME_ALGO['route-game'] = (st) => {
  const G = ROMANIA, hf = (s) => G.h[s] || 0, nb = (s) => succ(G, s);
  let from = st.from && st.from !== 'Bucharest' ? st.from : 'Arad';
  const steps = [], closed = new Set(), fr = [{ s: from, g: 0, path: [from] }];
  function pic(cur, fringe, done, path) {
    return () => {
      const k = [], R = G.r, inF = new Map(fringe.map((n) => [n.s, n]));
      const onPath = (a, b2) => path && path.some((p, i) => i && ((path[i - 1] === a && p === b2) || (path[i - 1] === b2 && p === a)));
      G.edges.forEach(([a, b2, c]) => { const p = G.pos[a], q = G.pos[b2], u = D.unit(p, q); k.push(D.line([[p[0] + u[0] * R, p[1] + u[1] * R], [q[0] - u[0] * R, q[1] - u[1] * R]], { cls: onPath(a, b2) ? 'dg-acc dg-bold' : 'dg-thin' })); k.push(D.T((p[0] + q[0]) / 2 + u[1] * 9, (p[1] + q[1]) / 2 - u[0] * 9, String(c), 'dg-s ai-cost')); });
      Object.entries(G.pos).forEach(([s, [x, y]]) => {
        const cls = 'gn' + (s === cur ? ' gn-cur' : '') + (done.has(s) && s !== cur ? ' gn-closed' : '') + (inF.has(s) && s !== cur ? ' gn-fringe' : '') + (path && path.includes(s) && s !== cur ? ' gn-path' : '') + (s === 'Bucharest' ? ' gn-goal' : '');
        k.push(sv('g', { class: cls }, sv('circle', { cx: x, cy: y, r: R }), D.T(x, y, G.short(s), 'dg-t'),
          G.labelAt && G.labelAt[s] === 'br' ? D.T(x - 4, y + R + 10, s, 'dg-s ai-city', 'start') : G.labelAt && G.labelAt[s] ? D.T(x + (G.labelAt[s] === 'r' ? R + 4 : -R - 4), y, s, 'dg-s ai-city', G.labelAt[s] === 'r' ? 'start' : 'end') : D.T(x, y + R + 10, s, 'dg-s ai-city')));
        if (inF.has(s) && s !== cur) k.push(alT(x, y - R - 9, 'f=' + (inF.get(s).g + hf(s)), 'al-f', 11));
      });
      return alSvg(G.w + 70, G.hh + 40, 'A* search on the map of Romania', [sv('g', { transform: 'translate(40 26)' }, k)], 'ai-graph');
    };
  }
  const list = (fringe) => fringe.slice().sort((a, b2) => a.g + hf(a.s) - (b2.g + hf(b2.s))).slice(0, 6).map((n) => `${n.s} ${n.g}+${hf(n.s)}=<b>${n.g + hf(n.s)}</b>`).join(', ');
  steps.push({ pic: pic(null, fr.slice(), new Set()), text: `Start in <b>${from}</b>. A* ranks every place on the fringe by <b>f = g + h</b>: g = kilometres driven so far, h = straight-line distance to Bucharest (it never overestimates). Fringe: ${list(fr)}.` });
  let goal = null;
  while (fr.length && steps.length < 60) {
    fr.sort((a, b2) => a.g + hf(a.s) - (b2.g + hf(b2.s)));
    const n = fr.shift(); if (closed.has(n.s)) continue;
    if (n.s === 'Bucharest') { goal = n; break; }
    closed.add(n.s);
    const added = [];
    nb(n.s).forEach(([t, c]) => { if (closed.has(t)) return; const ex = fr.find((m) => m.s === t); const g = n.g + c; if (ex && ex.g <= g) return; if (ex) fr.splice(fr.indexOf(ex), 1); fr.push({ s: t, g, path: n.path.concat(t) }); added.push(`${t} (${g}+${hf(t)}=${g + hf(t)})`); });
    steps.push({ pic: pic(n.s, fr.slice(), new Set(closed), n.path), text: `Take the lowest f: <b>${n.s}</b> (f = ${n.g} + ${hf(n.s)} = ${n.g + hf(n.s)}). Mark it done and add its neighbours: ${added.length ? added.join(', ') : 'none new'}.<br>Fringe now: ${list(fr)}.` });
  }
  if (goal) steps.push({ pic: pic('Bucharest', [], new Set(closed), goal.path), text: `Bucharest has the lowest f, so A* stops: <b>${goal.path.join(' → ')}</b>, <b>${goal.g} km</b>. Because h never overestimates, no other route can be shorter. A* finished after expanding only ${closed.size} cities.` });
  return { name: 'A* search: the shortest route', intro: 'A* always expands the place that looks best overall: distance already driven plus a guess (straight-line distance) of the distance still to go.', steps, ms: 1700 };
};

/* =====================================================================
   Tower of Hanoi: recursion
   ===================================================================== */
GAME_ALGO.hanoi = (st) => {
  const n = st.n || 3, P = 'ABC', seq = [], stack = [];
  (function mv(k, a, b, c) { if (!k) return; stack.push(`move ${k} disc${k > 1 ? 's' : ''} ${P[a]} → ${P[c]}`); mv(k - 1, a, c, b); seq.push({ a, c, d: k, stack: stack.slice() }); mv(k - 1, b, a, c); stack.pop(); })(n, 0, 1, 2);
  const W = 760, base = 250, X = [130, 380, 630];
  function pic(pegs, moved) {
    return () => {
      const k = [alR(20, base, W - 40, 10, 'al-base', 3)];
      X.forEach((x, p) => { k.push(alR(x - 5, 60, 10, base - 60, 'al-pole', 4), alT(x, base + 26, P[p], 'al-lvl', 18)); pegs[p].forEach((d, i) => { const w = 50 + d * (170 / n); k.push(alR(x - w / 2, base - (i + 1) * 26, w, 23, 'al-disc al-d' + d + (d === moved ? ' al-moved' : ''), 6), alT(x, base - (i + 1) * 26 + 12, d, 'al-dn', 13)); }); });
      return alSvg(W, 290, 'Tower of Hanoi pegs', k);
    };
  }
  let pegs = [range(n).map((i) => n - i), [], []];
  const steps = [{ pic: pic(pegs.map((p) => p.slice())), text: `The plan is <b>recursive</b>. To move ${n} discs from A to C:<br>1. move the top ${n - 1} out of the way, to B;<br>2. move the largest disc to C;<br>3. move the ${n - 1} discs from B onto it.<br>Each “move ${n - 1} discs” is the same problem, one disc smaller. ${seq.length} moves in total (2<sup>${n}</sup> − 1).` }];
  seq.forEach((m, i) => {
    pegs[m.c].push(pegs[m.a].pop());
    const snap = pegs.map((p) => p.slice());
    steps.push({ pic: pic(snap, m.d), text: `Move ${i + 1} of ${seq.length}: disc <b>${m.d}</b> from ${P[m.a]} to ${P[m.c]}.<br><span class="al-stack-h">Calls waiting to finish (outermost first):</span><ol class="al-stack">${m.stack.map((s, j) => `<li${j === m.stack.length - 1 ? ' class="on"' : ''}>${s}</li>`).join('')}</ol>` });
  });
  return { name: 'Recursion: the Tower of Hanoi plan', intro: 'The solution calls itself on a smaller tower. The list shows which calls are still waiting while each disc moves.', steps, ms: n > 4 ? 700 : 1100 };
};

/* =====================================================================
   Pancakes: A* with the gap heuristic
   ===================================================================== */
GAME_ALGO.pancakes = (st) => {
  let s0 = (st.st || [3, 1, 4, 6, 2, 5]).slice(), note = '';
  const N = s0.length, sorted = (a) => a.every((v, i) => v === i + 1);
  if (sorted(s0)) { s0 = (st.start && !sorted(st.start) ? st.start : [3, 1, 4, 6, 2, 5]).slice(); note = 'Your stack is already sorted, so the search starts from your first stack. '; }
  const gap = (a) => { let g = 0; for (let i = 0; i < N; i++) if (Math.abs(a[i] - (i + 1 < N ? a[i + 1] : N + 1)) !== 1) g++; return g; };
  const flip = (a, k) => a.slice(0, k).reverse().concat(a.slice(k)), key = (a) => a.join('');
  const heap = new Heap(), best = new Map([[key(s0), 0]]), closed = new Set(), par = new Map(); let o = 0, exp = 0, goal = null;
  heap.push(gap(s0), o++, s0);
  const trace = [];
  while (heap.size) {
    const [, , s] = heap.pop(), ks = key(s); if (closed.has(ks)) continue;
    if (sorted(s)) { goal = s; break; }
    closed.add(ks); exp++;
    const g = best.get(ks), kids = [];
    for (let k = 2; k <= N; k++) { const t = flip(s, k), kt = key(t), gt = g + k; kids.push({ k, t, g: gt, h: gap(t), old: closed.has(kt) }); if (!closed.has(kt) && (!best.has(kt) || gt < best.get(kt))) { best.set(kt, gt); par.set(kt, [ks, k]); heap.push(gt + gap(t), o++, t); } }
    trace.push({ s, g, h: gap(s), kids, fsize: heap.size });
  }
  function stackG(a, x, y, w, ch, k) {
    const out = [];
    a.forEach((v, i) => { const cw = w * (0.3 + 0.7 * v / N); out.push(alR(x + (w - cw) / 2, y + i * (ch + 3), cw, ch, 'al-cake' + (k && i < k ? ' al-flipped' : ''), ch / 2), alT(x + w / 2, y + i * (ch + 3) + ch / 2 + 1, v, 'al-cn', Math.max(10, ch * 0.65))); });
    out.push(alL(x, y + a.length * (ch + 3) + 2, x + w, y + a.length * (ch + 3) + 2, 'al-plate'));
    return out;
  }
  const W = 980;
  const expPic = (t) => () => {
    const k = [alT(110, 16, 'expanded', 'al-lvl', 14)];
    k.push(...stackG(t.s, 20, 30, 180, 22));
    k.push(alT(110, 30 + N * 25 + 24, `g ${t.g} + h ${t.h} = f ${t.g + t.h}`, 'al-sm', 13));
    const slot = (W - 260) / t.kids.length;
    k.push(alT(226, 30 + N * 12, '→', 'al-lvl', 30));
    t.kids.forEach((c, j) => {
      const x = 250 + j * slot;
      k.push(alT(x + (slot - 16) / 2, 16, `flip top ${c.k}`, 'al-sm', 12));
      k.push(...stackG(c.t, x, 30, slot - 16, 18, 0));
      k.push(alT(x + (slot - 16) / 2, 30 + N * 21 + 22, c.old ? 'already done' : `${c.g}+${c.h}=${c.g + c.h}`, c.old ? 'al-sm al-mut' : 'al-f', 13));
    });
    return alSvg(W, 30 + N * 25 + 40, 'A* expands a pancake stack', k);
  };
  const steps = [{ pic: () => alSvg(260, 30 + N * 25 + 40, 'Start stack', [alT(110, 16, 'start', 'al-lvl', 14), ...stackG(s0, 20, 30, 180, 22), alT(110, 30 + N * 25 + 24, `h = ${gap(s0)} gaps`, 'al-sm', 13)]), text: note + `A* searches over stacks. <b>g</b> = pancakes flipped so far (the game’s cost). <b>h</b> = number of <b>gaps</b>: neighbours (or the bottom pancake and the plate) whose sizes are not next to each other. One flip can close at most one gap, so h never overestimates. This stack has ${gap(s0)} gaps.` }];
  trace.slice(0, 14).forEach((t, i) => steps.push({ pic: expPic(t), text: `Expansion ${i + 1}: take the stack with the lowest <b>f = g + h</b> (${t.g} + ${t.h} = ${t.g + t.h}). Try every flip (top 2 … top ${N} pancakes) and give each new stack its own f. The fringe now holds ${t.fsize} stacks; the lowest f goes next.` }));
  if (trace.length > 14) steps.push({ pic: expPic(trace[trace.length - 1]), text: `… A* carried on the same way: <b>${trace.length}</b> stacks expanded in total before the sorted stack had the lowest f. (There are ${[...range(N)].reduce((p, i) => p * (i + 1), 1)} possible stacks; A* looked at only a few.)` });
  if (goal) {
    const path = []; let kk = key(goal), flips = [];
    while (par.has(kk)) { const [pk, k] = par.get(kk); flips.unshift(k); kk = pk; }
    let a = s0.slice(); path.push(a);
    flips.forEach((k) => { a = flip(a, k); path.push(a); });
    const cost = flips.reduce((x, y) => x + y, 0);
    steps.push({ pic: () => { const k = [], n = path.length, slot = Math.min(170, (W - 20) / n); path.forEach((p, i) => { k.push(...stackG(p, 10 + i * slot, 30, slot - 22, 16, flips[i])); k.push(alT(10 + i * slot + (slot - 22) / 2, 14, i === 0 ? 'start' : i === n - 1 ? 'sorted' : 'step ' + i, 'al-sm', 12)); if (i < n - 1) k.push(alT(10 + i * slot + (slot - 22) / 2, 30 + N * 19 + 20, `flip ${flips[i]}`, 'al-f', 13)); }); return alSvg(W, 30 + N * 19 + 40, 'The cheapest sequence of flips', k); },
      text: `The sorted stack reaches the front of the fringe. Following the links back gives the cheapest plan: <b>${flips.length} flips</b> (top ${flips.join(', top ')}), <b>${cost} pancakes flipped</b>. Shaded pancakes are the ones the next flip turns over.` });
  }
  return { name: 'A* search: the cheapest flips', intro: 'Every stack is a state and every flip an action that costs the number of pancakes flipped. A* uses the gap count as its guess of the cost still to come.', steps, ms: 1700 };
};

/* =====================================================================
   8-puzzle: A* with Manhattan distance
   ===================================================================== */
GAME_ALGO['eight-play'] = (st) => {
  const GOAL = '012345678';
  let s0 = st.s || '724506831', note = '';
  if (s0 === GOAL) { s0 = st.start && st.start !== GOAL ? st.start : '724506831'; note = 'This board is already solved, so the search starts from your starting board. '; }
  const man = (s) => { let d = 0; for (let i = 0; i < 9; i++) { if (s[i] === '0') continue; const g = GOAL.indexOf(s[i]); d += Math.abs((i % 3) - (g % 3)) + Math.abs(((i / 3) | 0) - ((g / 3) | 0)); } return d; };
  const nbrs = (x) => { const z = x.indexOf('0'), r = (z / 3) | 0, c = z % 3, out = []; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => { const nr = r + dr, nc = c + dc; if (nr < 0 || nr > 2 || nc < 0 || nc > 2) return; const j = nr * 3 + nc, a = x.split(''); [a[z], a[j]] = [a[j], a[z]]; out.push(a.join('')); }); return out; };
  const heap = new Heap(), g = new Map([[s0, 0]]), closed = new Set(), par = new Map(); let o = 0, goal = false; const trace = [];
  heap.push(man(s0), o++, s0);
  while (heap.size && closed.size < 200000) {
    const [, , s] = heap.pop(); if (closed.has(s)) continue;
    if (s === GOAL) { goal = true; break; }
    closed.add(s); const gs = g.get(s) + 1, kids = [];
    nbrs(s).forEach((t) => { const old = closed.has(t); kids.push({ t, g: gs, h: man(t), old }); if (!old && (!g.has(t) || gs < g.get(t))) { g.set(t, gs); par.set(t, s); heap.push(gs + man(t), o++, t); } });
    if (trace.length < 12) trace.push({ s, g: g.get(s), h: man(s), kids, fsize: heap.size });
  }
  function pz(s, x, y, size, cls) {
    const c = size / 3, k = [alR(x - 2, y - 2, size + 4, size + 4, 'al-pzf ' + (cls || ''), 4)];
    s.split('').forEach((v, i) => { if (v === '0') return; k.push(alR(x + (i % 3) * c + 1.5, y + ((i / 3) | 0) * c + 1.5, c - 3, c - 3, 'al-tile' + (v === GOAL[i] ? ' al-home' : ''), 3), alT(x + (i % 3) * c + c / 2, y + ((i / 3) | 0) * c + c / 2 + 1, v, 'al-tn', c * 0.55)); });
    return k;
  }
  const W = 900;
  const expPic = (t) => () => {
    const k = [alT(90, 14, 'expanded', 'al-lvl', 14), ...pz(t.s, 20, 30, 140), alT(90, 196, `g ${t.g} + h ${t.h} = f ${t.g + t.h}`, 'al-sm', 13)];
    const slot = (W - 240) / 4;
    t.kids.forEach((c, j) => { const x = 240 + j * slot + (slot - 110) / 2; k.push(alL(164, 100, x - 4, 85, 'al-ln'), ...pz(c.t, x, 30, 110, c.old ? 'al-mutf' : ''), alT(x + 55, 160, c.old ? 'already expanded' : `${c.g} + ${c.h} = ${c.g + c.h}`, c.old ? 'al-sm al-mut' : 'al-f', 14)); });
    return alSvg(W, 210, 'A* expands an 8-puzzle board', k);
  };
  const steps = [{ pic: () => alSvg(200, 210, 'Start board', [alT(90, 14, 'start', 'al-lvl', 14), ...pz(s0, 20, 30, 140), alT(90, 196, `h = ${man(s0)}`, 'al-sm', 13)]), text: note + `A* treats each board as a state. <b>g</b> = moves made so far; <b>h</b> = total <b>Manhattan distance</b>: how many rows and columns each tile is away from its goal square. A tile moves one square per move, so h never overestimates. Here h = ${man(s0)}.` }];
  trace.forEach((t, i) => steps.push({ pic: expPic(t), text: `Expansion ${i + 1}: take the board with the lowest <b>f = g + h</b> (${t.g} + ${t.h}). Slide the blank each possible way and score each new board. The fringe now holds ${t.fsize} boards.` }));
  if (goal) {
    const path = [GOAL]; let x = GOAL; while (par.has(x)) { x = par.get(x); path.unshift(x); }
    steps.push({ pic: expPic(trace[trace.length - 1]), text: `… A* kept going the same way and expanded <b>${closed.size.toLocaleString()}</b> boards in total before the goal had the lowest f. The shortest solution has <b>${path.length - 1}</b> moves.` });
    steps.push({ pic: () => { const k = [], per = 9, size = 76, slotX = 98, slotY = 122; path.forEach((p, i) => { const x = 14 + (i % per) * slotX, y = 22 + ((i / per) | 0) * slotY; k.push(...pz(p, x, y, size), alT(x + size / 2, y + size + 14, `${i}+${man(p)}=${i + man(p)}`, 'al-sm', 11)); }); return alSvg(per * slotX + 20, 22 + Math.ceil(path.length / per) * slotY, 'The solution path', k); },
      text: `The solution, board by board, with g + h = f under each. f never goes above ${path.length - 1}, the true cost, because h never overestimates. Green tiles are already on their goal square.` });
  }
  return { name: 'A* search: solving the 8-puzzle', intro: 'A* expands the board with the smallest moves-so-far plus estimated moves-to-go, so it finds a shortest solution without trying everything.', steps, ms: 1500 };
};

/* =====================================================================
   Map colouring: backtracking with forward checking and MRV
   ===================================================================== */
GAME_ALGO['map-colour'] = (st) => {
  const P = AUS, k = st.k || 3, COLS = ['R', 'G', 'B'].slice(0, k), CN = { R: 'red', G: 'green', B: 'blue' };
  const nb = (v) => P.edges.filter((e) => e.includes(v)).map((e) => (e[0] === v ? e[1] : e[0]));
  const steps = [];
  function pic(assign, doms, cur, bad) {
    return () => {
      const kids = [];
      P.vars.forEach((v) => kids.push(sv('polygon', { points: P.shape[v], class: 'csp-reg' + (assign[v] ? ' c-' + assign[v] : '') + (v === cur ? ' cur' : '') + (v === bad ? ' al-badreg' : '') })));
      P.vars.forEach((v) => { const [x, y] = P.at[v]; kids.push(D.T(x, y - 6, v, 'dg-t')); (doms[v] || []).forEach((c, i) => kids.push(alC(x - (doms[v].length - 1) * 6 + i * 12, y + 10, 4.5, 'al-dot al-c' + c))); if (!(doms[v] || []).length) kids.push(alT(x, y + 11, '∅', 'al-vl', 14)); });
      return alSvg(400, 345, 'Map of Australia during backtracking search', kids, 'ai-csp');
    };
  }
  const D0 = Object.fromEntries(P.vars.map((v) => [v, COLS.slice()]));
  steps.push({ pic: pic({}, D0), text: `Each region is a <b>variable</b>; its <b>domain</b> is the dots under its name (${COLS.map((c) => CN[c]).join(', ')}). Constraint: neighbours must differ. The search colours one region at a time and undoes choices that lead to a dead end.` });
  function bt(assign, doms) {
    const free = P.vars.filter((v) => !assign[v]);
    if (!free.length) return true;
    const v = free.slice().sort((a, b) => doms[a].length - doms[b].length || nb(b).filter((x) => !assign[x]).length - nb(a).filter((x) => !assign[x]).length)[0];
    for (const c of doms[v]) {
      const nd = Object.fromEntries(Object.entries(doms).map(([a, d]) => [a, d.slice()])); nd[v] = [c]; const na = Object.assign({}, assign, { [v]: c }); let dead = null;
      nb(v).forEach((x) => { if (!na[x]) { nd[x] = nd[x].filter((y) => y !== c); if (!nd[x].length && !dead) dead = x; } });
      steps.push({ pic: pic(na, nd, v, dead), text: `<b>MRV</b> picks ${v}: it has the fewest colours left (${doms[v].length}). Try <b>${CN[c]}</b>. <b>Forward checking</b> removes ${CN[c]} from its uncoloured neighbours (${nb(v).filter((x) => !assign[x]).join(', ') || 'none'}).` + (dead ? ` <b>${dead} has no colour left</b> — dead end, undo ${v} = ${CN[c]}.` : '') });
      if (!dead && bt(na, nd)) return true;
    }
    steps.push({ pic: pic(assign, doms, v, v), text: `No colour works for <b>${v}</b>. <b>Backtrack</b>: go back and change an earlier choice.` });
    return false;
  }
  const ok = bt({}, D0);
  const last = steps[steps.length - 1];
  steps.push({ pic: last.pic, text: ok ? `Every region is coloured and no neighbours share a colour. Solved with ${steps.length - 1} steps — MRV and forward checking spotted problems early, so there was ${steps.some((s) => s.text.includes('dead end') || s.text.includes('Backtrack')) ? 'very little' : 'no'} backtracking.` : `Every choice ran into a dead end, so the search proves that <b>${k} colours are not enough</b>: WA, NT and SA all touch each other.` });
  return { name: 'Backtracking search with forward checking', intro: 'Colour one region, cross that colour off its neighbours, and go back as soon as some region has no colour left.', steps, ms: 1500 };
};

/* =====================================================================
   N-queens: backtracking (place) or hill climbing (fix)
   ===================================================================== */
GAME_ALGO.queens = (st) => {
  const n = st.n || 8, att = (a, b) => a[0] === b[0] || a[1] === b[1] || Math.abs(a[0] - b[0]) === Math.abs(a[1] - b[1]);
  const pairs = (qs) => { let c = 0; for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) if (att(qs[i], qs[j])) c++; return c; };
  const S = 440, c = S / n;
  function boardPic(Q, opt) {
    opt = opt || {};
    return () => {
      const k = [];
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
        const q = Q.find((x) => x[0] === r && x[1] === col), hit = !q && opt.shade && Q.some((x) => att(x, [r, col]));
        k.push(alR(col * c, r * c, c, c, 'al-sq' + ((r + col) % 2 ? ' dk' : '') + (hit ? ' al-hit' : '') + (opt.col === col ? ' al-colon' : '') + (opt.dead === col ? ' al-coldead' : '') + (opt.best && opt.best[0] === r && opt.best[1] === col ? ' al-bestsq' : '')));
        if (q) k.push(alT(col * c + c / 2, r * c + c / 2 + 1, '♛', 'al-q' + (opt.bad && Q.some((x) => x !== q && att(x, q)) ? ' al-qbad' : ''), c * 0.7));
        else if (opt.hv) k.push(alT(col * c + c / 2, r * c + c / 2 + 1, opt.hv[r][col], 'al-hv' + (opt.best && opt.best[0] === r && opt.best[1] === col ? ' on' : ''), Math.min(18, c * 0.36)));
      }
      return alSvg(S, S, n + ' × ' + n + ' board', k);
    };
  }
  const steps = [];
  if (st.climb) {
    let Q = (st.Q && st.Q.length === n ? st.Q : range(n).map((col) => [rnd(n), col])).map((q) => q.slice());
    steps.push({ pic: boardPic(Q, { bad: true }), text: `Hill climbing starts from the current board: one queen per column, <b>h = ${pairs(Q)}</b> attacking pairs (red queens are attacked). Goal: h = 0.` });
    for (let it = 0; it < 30; it++) {
      const h0 = pairs(Q); if (!h0) break;
      const hv = range(n).map((r) => range(n).map((col) => pairs(Q.map((x) => (x[1] === col ? [r, col] : x)))));
      let best = null;
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (!Q.some((x) => x[0] === r && x[1] === col) && (!best || hv[r][col] < hv[best[0]][best[1]])) best = [r, col];
      const bv = hv[best[0]][best[1]];
      if (bv >= h0) { steps.push({ pic: boardPic(Q, { hv, best, bad: true }), text: `Each number is the h we would get by moving that column’s queen there. The smallest is ${bv}, not below the current ${h0}: <b>stuck at a local minimum</b>. Plain hill climbing stops here; random restart would begin again from a new random board.` }); break; }
      steps.push({ pic: boardPic(Q, { hv, best, bad: true }), text: `Step ${it + 1}: every empty square shows the h after moving its column’s queen there. The best is <b>${bv}</b> (highlighted), lower than ${h0}, so make that move.` });
      Q = Q.map((x) => (x[1] === best[1] ? best.slice() : x));
      if (!pairs(Q)) steps.push({ pic: boardPic(Q, { bad: true }), text: `h = 0: no queen attacks another. Hill climbing solved it in ${it + 1} moves by always taking the steepest step downhill.` });
    }
    return { name: 'Hill climbing: always the best single move', intro: 'Look at every possible single move, take the one that lowers the number of attacking pairs the most, repeat. Fast, but it can get stuck.', steps, ms: 1500 };
  }
  steps.push({ pic: boardPic([], {}), text: `Backtracking places one queen per column, left to right. In each column it tries rows from the top and only uses squares no queen attacks. <b>Forward checking</b>: if some later column has no safe square left, the choice is undone at once.` });
  const Q = [];
  const safeRows = (col, qs) => range(n).filter((r) => !qs.some((x) => att(x, [r, col])));
  (function bt(col) {
    if (col === n) return true;
    for (const r of safeRows(col, Q)) {
      Q.push([r, col]);
      const dead = range(n - col - 1).map((t) => t + col + 1).find((cc) => !safeRows(cc, Q).length);
      steps.push({ pic: boardPic(Q.slice(), { shade: true, col, dead }), text: `Column ${col + 1}: place a queen in row ${r + 1}. Shaded squares are now attacked.` + (dead != null ? ` Column ${dead + 1} has <b>no safe square left</b> (red) — undo this queen.` : '') });
      if (dead == null && bt(col + 1)) return true;
      Q.pop();
    }
    steps.push({ pic: boardPic(Q.slice(), { shade: true, dead: col }), text: `Column ${col + 1}: every row is attacked. <b>Backtrack</b> to column ${col} and move that queen further down.` });
    return false;
  })(0);
  const fin = Q.slice();
  steps.push({ pic: boardPic(fin, { shade: false }), text: `All ${n} queens are placed and none attacks another. The search took ${steps.length - 1} steps; without forward checking it would place many more queens before noticing a dead end.` });
  return { name: 'Backtracking search with forward checking', intro: 'Place queens column by column; when a column has no safe square, go back and move the previous queen.', steps: alTrim(steps, 90, 25), ms: 700 };
};

/* =====================================================================
   Cryptarithmetic: backtracking, one column at a time
   ===================================================================== */
GAME_ALGO.crypto = (st) => {
  const PUZ = { two: ['TWO', 'TWO', 'FOUR'], send: ['SEND', 'MORE', 'MONEY'] }, [a, b, s] = PUZ[st.key || 'two'], Wn = s.length;
  const lead = new Set([a[0], b[0], s[0]]), at = (w, j) => (j < w.length ? w[w.length - 1 - j] : null);
  const steps = [];
  const CW = 58, X0 = 70, W = X0 + Wn * CW + 40;
  function pic(A, col, carries, ok, badL, badD) {
    return () => {
      const k = [];
      if (col != null) k.push(alR(X0 + (Wn - 1 - col) * CW + 4, 34, CW - 8, 190, 'al-colhl' + (ok === false ? ' bad' : ok ? ' ok' : ''), 6));
      carries.forEach((cv, j) => { if (cv) k.push(alT(X0 + (Wn - 1 - j) * CW + CW / 2, 22, cv, 'al-carry', 14)); });
      const row = (w, y, op, isSum) => { if (op) k.push(alT(X0 - 30, y, op, 'al-lvl', 22)); for (let j = 0; j < w.length; j++) { const ch = w[w.length - 1 - j], x = X0 + (Wn - 1 - j) * CW + CW / 2; const isBad = isSum && badL && j === col; k.push(alT(x, y - 10, ch, 'al-lt', 20), alT(x, y + 14, isBad ? badD + '✗' : A[ch] == null ? '?' : A[ch], 'al-dg' + (isBad ? ' al-dgbad' : A[ch] == null ? ' al-mut' : ''), 18)); } };
      row(a, 60, ''); row(b, 120, '+'); k.push(alL(X0 - 40, 154, X0 + Wn * CW, 154, 'al-sumln')); row(s, 190, '=', true);
      return alSvg(W, 236, 'The sum, column by column', k);
    };
  }
  steps.push({ pic: pic({}, null, []), text: `Letters are <b>variables</b> with domain 0–9, all different, and no number starts with 0 (${[...lead].join(', ')} ≠ 0). The search works <b>column by column from the right</b>, like adding by hand: choose digits for the letters on top, and the column then <b>forces</b> the bottom letter and the carry.` });
  let found = null;
  (function col(j, carry, A, carries) {
    if (found) return;
    if (j === Wn) { if (carry === 0) found = { A, carries }; return; }
    const la = at(a, j), lb = at(b, j), ls = at(s, j), need = [...new Set([la, lb].filter((x) => x && A[x] == null))];
    (function choose(i, A2) {
      if (found) return;
      if (i < need.length) { const L = need[i]; for (let d = 0; d <= 9; d++) { if (Object.values(A2).includes(d) || (d === 0 && lead.has(L))) continue; choose(i + 1, Object.assign({}, A2, { [L]: d })); if (found) return; } return; }
      const tot = (la ? A2[la] : 0) + (lb ? A2[lb] : 0) + carry, dig = tot % 10, nc = (tot / 10) | 0;
      const sum = [la && `${la}=${A2[la]}`, lb && `${lb}=${A2[lb]}`, carry ? `carry ${carry}` : null].filter(Boolean).join(' + ') || `carry ${carry}`;
      let why = null;
      if (A2[ls] != null && A2[ls] !== dig) why = `${ls} is already ${A2[ls]}`;
      else if (A2[ls] == null && Object.values(A2).includes(dig)) why = `${dig} is already used by ${Object.keys(A2).find((x) => A2[x] === dig)}`;
      else if (A2[ls] == null && dig === 0 && lead.has(ls)) why = `${ls} starts a word, so it cannot be 0`;
      else if (j === Wn - 1 && nc) why = 'a carry is left over past the last column';
      const A3 = why ? A2 : Object.assign({}, A2, { [ls]: dig }), cs = carries.slice(); cs[j + 1] = why ? 0 : nc;
      steps.push({ pic: pic(why ? Object.assign({}, A2, A2[ls] != null && A2[ls] !== dig ? {} : { [ls]: undefined }) : A3, j, cs, !why, why ? ls : null, dig), text: `Column ${j + 1} from the right: ${sum} = ${tot}, so <b>${ls} = ${dig}</b>` + (nc ? ` and carry ${nc}` : '') + (why ? ` — ✗ ${why}. Try the next digit.` : ' ✓. Move to the next column.') });
      if (!why) col(j + 1, nc, A3, cs);
    })(0, A);
  })(0, 0, {}, []);
  if (found) steps.push({ pic: pic(found.A, null, found.carries), text: `Every column adds up: <b>${+a.split('').map((x) => found.A[x]).join('')} + ${+b.split('').map((x) => found.A[x]).join('')} = ${+s.split('').map((x) => found.A[x]).join('')}</b>. Working column by column let each choice force other letters, so far fewer combinations were tried than all 10 × 9 × 8 × … possibilities.` });
  return { name: 'Backtracking search on the sum', intro: 'Assign digits column by column. Each column forces a digit and a carry; the moment something clashes, undo and try the next digit.', steps: alTrim(steps, 100, 30), ms: 900 };
};

/* =====================================================================
   Sudoku: backtracking with "most constrained cell first"
   ===================================================================== */
GAME_ALGO.sudoku = (st) => {
  const g0 = (st.cells || []).map((v, i) => (st.given && st.given[i] ? v : 0));
  if (g0.length !== 81) return { name: 'Backtracking search', intro: '', steps: [{ pic: () => h('div'), text: 'Start a puzzle first.' }] };
  const peers = (i) => { const r = (i / 9) | 0, c = i % 9, br = r - r % 3, bc = c - c % 3, out = new Set(); for (let t = 0; t < 9; t++) { out.add(r * 9 + t); out.add(t * 9 + c); out.add((br + ((t / 3) | 0)) * 9 + bc + t % 3); } out.delete(i); return [...out]; };
  const P = range(81).map(peers), cand = (g, i) => range(9).map((d) => d + 1).filter((d) => !P[i].some((j) => g[j] === d));
  const S = 450, c = S / 9, steps = [];
  function pic(g, cur, bad) {
    return () => {
      const k = [];
      if (cur != null) P[cur].forEach((j) => k.push(alR((j % 9) * c, ((j / 9) | 0) * c, c, c, 'al-peer')));
      for (let i = 0; i < 81; i++) {
        const x = (i % 9) * c, y = ((i / 9) | 0) * c;
        if (i === cur) k.push(alR(x, y, c, c, bad ? 'al-curbad' : 'al-cur'));
        if (g[i]) k.push(alT(x + c / 2, y + c / 2 + 1, g[i], g0[i] ? 'al-giv' : 'al-new2', 22));
      }
      for (let t = 0; t <= 9; t++) k.push(alL(t * c, 0, t * c, S, t % 3 ? 'al-sg' : 'al-sgb'), alL(0, t * c, S, t * c, t % 3 ? 'al-sg' : 'al-sgb'));
      return alSvg(S, S, 'Sudoku grid during backtracking search', k);
    };
  }
  steps.push({ pic: pic(g0), text: 'Each empty square is a variable with domain 1–9; every row, column and 3 × 3 box must be all different. The search always fills the square with the <b>fewest possible digits</b> (MRV), so it usually has only one choice.' });
  let guesses = 0, backs = 0;
  (function bt(g) {
    let best = -1, bc = null;
    for (let i = 0; i < 81; i++) if (!g[i]) { const cs = cand(g, i); if (!bc || cs.length < bc.length) { best = i; bc = cs; } if (bc.length === 0) break; }
    if (best < 0) return true;
    const rc = `row ${((best / 9) | 0) + 1}, column ${best % 9 + 1}`;
    if (!bc.length) { backs++; steps.push({ pic: pic(g.slice(), best, true), text: `The square at ${rc} has <b>no possible digit</b>: its row, column and box (shaded) already use 1–9. Dead end — <b>backtrack</b> and undo the last guess.` }); return false; }
    if (bc.length > 1) guesses++;
    for (const d of bc) {
      g[best] = d;
      steps.push({ pic: pic(g.slice(), best), text: bc.length === 1 ? `The square at ${rc} has only <b>one</b> possible digit, ${d}: everything else is already in its row, column or box (shaded). Fill it in.` : `No square has a single option. The square at ${rc} has the fewest: {${bc.join(', ')}}. <b>Guess ${d}</b> and carry on; if it leads to a dead end we come back here.` });
      if (bt(g)) return true;
      g[best] = 0;
    }
    return false;
  })(g0.slice());
  const last = steps[steps.length - 1];
  steps.push({ pic: last.pic, text: `Solved. ${steps.length - 1} squares were filled${guesses ? `, with ${guesses} guess${guesses > 1 ? 'es' : ''} and ${backs} dead end${backs === 1 ? '' : 's'}` : ' and not a single guess was needed'}. Picking the most constrained square first is what keeps the search this short.` });
  return { name: 'Backtracking search: most constrained square first', intro: 'Find the square with the fewest possible digits, fill it, repeat. Guess only when every square has two or more options, and undo a guess that leads to a dead end.', steps: alTrim(steps, 110, 25), ms: 800 };
};

/* =====================================================================
   Gridworld: value iteration
   ===================================================================== */
GAME_ALGO['grid-play'] = (st) => {
  const noise = st.noisy === false ? 0 : 0.2, LIVE = -0.04, EXIT = { '4,3': 1, '4,2': -1 }, WALL = '2,2';
  const DIR = { Up: [0, 1], Down: [0, -1], Left: [-1, 0], Right: [1, 0] }, SIDE = { Up: ['Left', 'Right'], Down: ['Left', 'Right'], Left: ['Up', 'Down'], Right: ['Up', 'Down'] }, ARROW = { Up: '↑', Down: '↓', Left: '←', Right: '→' };
  const states = []; for (let y = 1; y <= 3; y++) for (let x = 1; x <= 4; x++) { const k = `${x},${y}`; if (k !== WALL && EXIT[k] == null) states.push(k); }
  const move = (k, a) => { const [x, y] = k.split(',').map(Number), [dx, dy] = DIR[a], nx = x + dx, ny = y + dy; return nx < 1 || nx > 4 || ny < 1 || ny > 3 || `${nx},${ny}` === WALL ? k : `${nx},${ny}`; };
  const outcomes = (k, a) => [[move(k, a), 1 - noise], [move(k, SIDE[a][0]), noise / 2], [move(k, SIDE[a][1]), noise / 2]].filter((o) => o[1] > 0);
  const Q = (V, k, a) => outcomes(k, a).reduce((sum, [t, p]) => sum + p * (LIVE + (EXIT[t] != null ? EXIT[t] : V[t] || 0)), 0);
  const iters = [Object.fromEntries(states.map((k) => [k, 0]))], pols = [{}];
  for (let it = 0; it < 80; it++) {
    const V = iters[iters.length - 1], NV = {}, pol = {};
    states.forEach((k) => { let bv = -Infinity, ba = null; Object.keys(DIR).forEach((a) => { const q = Q(V, k, a); if (q > bv) { bv = q; ba = a; } }); NV[k] = bv; pol[k] = ba; });
    iters.push(NV); pols.push(pol);
    if (states.every((k) => Math.abs(NV[k] - V[k]) < 0.0005)) break;
  }
  const CW = 130, CH = 100;
  function pic(i, focus) {
    return () => {
      const V = iters[i], pol = pols[i], k = [];
      for (let y = 3; y >= 1; y--) for (let x = 1; x <= 4; x++) {
        const key = `${x},${y}`, px = (x - 1) * CW, py = (3 - y) * CH, ex = EXIT[key];
        if (key === WALL) { k.push(alR(px + 2, py + 2, CW - 4, CH - 4, 'al-gwall', 6)); continue; }
        k.push(alR(px + 2, py + 2, CW - 4, CH - 4, 'al-gc' + (ex > 0 ? ' win' : ex < 0 ? ' lose' : '') + (key === focus ? ' al-gfocus' : ''), 6));
        if (ex != null) { k.push(alT(px + CW / 2, py + CH / 2, ex > 0 ? '+1' : '−1', 'al-v ' + (ex > 0 ? 'al-vw' : 'al-vl'), 24)); continue; }
        const v = V[key]; k.push(alT(px + CW / 2, py + CH / 2 - (pol[key] ? 10 : 0), v.toFixed(2), 'al-gv' + (v > 0 ? ' pos' : v < 0 ? ' neg' : ''), 21));
        if (pol[key]) k.push(alT(px + CW / 2, py + CH / 2 + 22, ARROW[pol[key]], 'al-arrow', 22));
      }
      return alSvg(4 * CW, 3 * CH, 'Gridworld values', k);
    };
  }
  const steps = [{ pic: pic(0), text: `Value iteration gives every square a value V: the total reward you can expect from there if you play well. It starts with <b>V = 0</b> everywhere. Each move costs ${Math.abs(LIVE)}; the floor ${noise ? 'is slippery: 80% you go where you meant, 10% to each side' : 'is not slippery'}.` }];
  const detail = (i) => { const V = iters[i - 1], k = '1,1'; return Object.keys(DIR).map((a) => `${ARROW[a]} ${Q(V, k, a).toFixed(2)}`).join(' · '); };
  const show = range(iters.length - 1).map((t) => t + 1).filter((i) => i <= 8 || i === iters.length - 1);
  show.forEach((i, n) => steps.push({ pic: pic(i, '1,1'), text: (i === iters.length - 1 && n > 0 && show[n - 1] !== i - 1 ? `… after <b>${i}</b> rounds the values stop changing: they have <b>converged</b>. ` : `Round <b>${i}</b>: `) + `every square looks one step ahead using the values from the round before: V(s) = max over actions of Σ P(s′) × [reward + V(s′)]. Arrows show the best action.<br>Start square (outlined), the four actions: ${detail(i)} → best ${iters[i]['1,1'].toFixed(2)}.` + (i <= 3 ? ` Good news spreads one square further from the +1 exit each round.` : '') }));
  steps.push({ pic: pic(iters.length - 1), text: 'Follow the arrows from any square: that is the <b>optimal policy</b>. Notice how it avoids walking right next to the −1 square when the floor is slippery, even if the path is longer.' });
  return { name: 'Value iteration: the best move in every square', intro: 'Start from zero and repeat: each square’s value becomes the best expected reward of one step plus the value of where you land. The values settle, and the best actions follow.', steps, ms: 1400 };
};

/* =====================================================================
   Slot machines: ε-greedy exploration
   ===================================================================== */
GAME_ALGO['bandit-play'] = () => {
  const EPS = 0.2, PULLS = 30, p = [0.3, 0.5, 0.7].sort(() => Math.random() - 0.5), pulls = [0, 0, 0], wins = [0, 0, 0], steps = [];
  const W = 640, Hh = 300;
  function pic(chosen, won, reveal) {
    const P2 = pulls.slice(), W2 = wins.slice();
    return () => {
      const k = [alL(60, 240, W - 20, 240, 'al-axis'), alT(52, 240, '0', 'al-sm', 12, 'end'), alT(52, 40, '1', 'al-sm', 12, 'end'), alL(56, 40, W - 20, 40, 'al-gridl')];
      [0, 1, 2].forEach((i) => {
        const x = 90 + i * 180, est = P2[i] ? W2[i] / P2[i] : 0;
        k.push(alR(x, 240 - est * 200, 110, est * 200, 'al-bar' + (i === chosen ? (won ? ' won' : ' lost') : ''), 4));
        k.push(alT(x + 55, 228 - est * 200, P2[i] ? est.toFixed(2) : '—', 'al-f', 14));
        k.push(alT(x + 55, 262, 'Machine ' + 'ABC'[i], 'al-lvl', 15), alT(x + 55, 282, `${W2[i]} wins / ${P2[i]} pulls`, 'al-sm', 12));
        if (reveal) k.push(alL(x - 6, 240 - p[i] * 200, x + 116, 240 - p[i] * 200, 'al-true'), alT(x + 116, 232 - p[i] * 200, `true ${p[i]}`, 'al-sm', 11, 'end'));
      });
      return alSvg(W, Hh, 'Estimated win rate of each machine', k);
    };
  }
  steps.push({ pic: pic(-1), text: `The agent does not know the machines’ win rates. It keeps an <b>estimate</b> for each (wins ÷ pulls). <b>ε-greedy</b> with ε = ${EPS}: each pull, with probability ${EPS} it <b>explores</b> (random machine); otherwise it <b>exploits</b> (best estimate so far). It first tries each machine once.` });
  for (let t = 0; t < PULLS; t++) {
    let i, why;
    if (t < 3) { i = t; why = `First round: try machine ${'ABC'[i]} once to get an estimate.`; }
    else {
      const r = Math.random();
      if (r < EPS) { i = rnd(3); why = `Random number ${r.toFixed(2)} &lt; ε = ${EPS}: <b>explore</b> — pick a random machine: ${'ABC'[i]}.`; }
      else { const est = [0, 1, 2].map((j) => wins[j] / pulls[j]); i = est.indexOf(Math.max(...est)); why = `Random number ${r.toFixed(2)} ≥ ε: <b>exploit</b> — pick the best estimate so far: ${'ABC'[i]} (${est[i].toFixed(2)}).`; }
    }
    const won = Math.random() < p[i]; pulls[i]++; if (won) wins[i]++;
    steps.push({ pic: pic(i, won), text: `Pull ${t + 1} of ${PULLS}. ${why} ${won ? '💰 It pays out.' : 'No coin.'} Its estimate is now ${(wins[i] / pulls[i]).toFixed(2)}.` });
  }
  const total = wins.reduce((x, y) => x + y, 0), best = Math.max(...p), regret = pulls.reduce((s2, n, i) => s2 + n * (best - p[i]), 0);
  steps.push({ pic: pic(-1, false, true), text: `Done: <b>${total} coins</b>. The lines show the true rates. The agent pulled the best machine ${pulls[p.indexOf(best)]} of ${PULLS} times; expected regret ≈ ${regret.toFixed(1)} coins. Exploring costs a little now but stops the agent from locking onto a worse machine. (This run is random: open it again for another.)` });
  return { name: 'ε-greedy: explore or exploit?', intro: 'Mostly play the machine that looks best, but now and then try a random one in case the estimates are wrong.', steps, ms: 1000 };
};

/* =====================================================================
   Vacuum world: the simple reflex agent
   ===================================================================== */
GAME_ALGO.vacuum = (st) => {
  const lv = st.lv || 2, p = lv === 1 ? 0 : lv === 2 ? 0.3 : 0.15, moveCost = lv === 3 ? 1 : 0, T = lv === 1 ? 8 : 12;
  const RULES = ['if status = Dirty then Suck', 'else if location = A then Right', 'else if location = B then Left'];
  let loc = 'A', dirt = { A: true, B: true }, score = 0;
  const W = 660;
  function pic(L, Dd, act) {
    return () => {
      const k = [];
      ['A', 'B'].forEach((r, i) => {
        const x = 20 + i * 320; k.push(alR(x, 20, 300, 170, 'al-room' + (L === r ? ' on' : ''), 8), alT(x + 18, 40, 'Room ' + r, 'al-lvl', 15, 'start'));
        if (Dd[r]) [[60, 140], [100, 160], [80, 120], [220, 150], [250, 130]].forEach(([dx, dy]) => k.push(alC(x + dx, 20 + dy - 20, 7, 'al-dirt')));
        if (L === r) { k.push(alC(x + 150, 105, 34, 'al-bot'), alC(x + 138, 98, 5, 'al-eye'), alC(x + 162, 98, 5, 'al-eye')); if (act) k.push(alT(x + 150, 165, act, 'al-act', 16)); }
      });
      return alSvg(W, 210, 'Two rooms and the vacuum agent', k);
    };
  }
  const steps = [{ pic: pic(loc, Object.assign({}, dirt)), text: `The <b>simple reflex agent</b> looks only at the current percept [location, status] and fires the first matching rule:<ol class="al-rules">${RULES.map((r) => `<li>${r}</li>`).join('')}</ol>No memory, no planning.${lv > 1 ? ` Here dirt can come back after any step (chance ${p}).` : ''}` }];
  for (let t = 0; t < T; t++) {
    const per = `[${loc}, ${dirt[loc] ? 'Dirty' : 'Clean'}]`, ri = dirt[loc] ? 0 : loc === 'A' ? 1 : 2, act = ['Suck', 'Right', 'Left'][ri];
    if (act === 'Suck') dirt[loc] = false; else loc = act === 'Right' ? 'B' : 'A';
    const pts = (dirt.A ? 0 : 1) + (dirt.B ? 0 : 1) - (act === 'Suck' ? 0 : moveCost); score += pts;
    const before = Object.assign({}, dirt), Lnow = loc;
    if (p) ['A', 'B'].forEach((r) => { if (Math.random() < p) dirt[r] = true; });
    const fell = ['A', 'B'].filter((r) => dirt[r] && !before[r]);
    steps.push({ pic: pic(Lnow, before, act), text: `Step ${t + 1}: percept <b>${per}</b> → rule ${ri + 1} fires → <b>${act}</b>.<ol class="al-rules">${RULES.map((r, j) => `<li${j === ri ? ' class="on"' : ''}>${r}</li>`).join('')}</ol>+${pts} points (one per clean room${moveCost && act !== 'Suck' ? ', −1 for moving' : ''}); total ${score}.` + (fell.length ? ` Dirt falls in room ${fell.join(' and ')}.` : '') + (ri && !before.A && !before.B ? ' Both rooms are clean, yet the agent keeps walking: a reflex agent cannot remember that the other room is already clean.' : '') });
  }
  steps.push({ pic: steps[steps.length - 1].pic, text: `After ${T} steps the reflex agent scored <b>${score}</b>. Three rules are enough to keep both rooms clean, but because it has no memory it wastes moves${moveCost ? ' — and on level 3 every move costs a point' : ''}. An agent with a little memory (a model of the world) could do better.` });
  return { name: 'Simple reflex agent: condition → action rules', intro: 'Read the percept, find the first rule that matches, do its action. That is the whole agent.', steps, ms: 1300 };
};
