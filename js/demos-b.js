/* ===================== demos-b.js : Topic 4 (CSPs), Topic 5 (local search), Topic 6 (adversarial search) ===================== */

/* ================= Topic 4: constraint satisfaction ================= */
const CSP_COL = { R: 'red', G: 'green', B: 'blue' };
const AUS = {
  title: 'Map of Australia', vars: ['WA', 'NT', 'SA', 'Q', 'NSW', 'V', 'T'],
  edges: [['WA', 'NT'], ['WA', 'SA'], ['NT', 'SA'], ['NT', 'Q'], ['SA', 'Q'], ['SA', 'NSW'], ['SA', 'V'], ['Q', 'NSW'], ['NSW', 'V']],
  shape: { WA: '20,70 150,40 150,250 40,240', NT: '150,40 245,30 245,150 150,150', SA: '150,150 265,150 265,265 150,250', Q: '245,30 330,55 375,185 265,185 265,150 245,150',
    NSW: '265,185 375,185 360,252 265,242', V: '265,242 360,252 322,282 265,272', T: '300,300 336,300 330,330 306,330' },
  at: { WA: [85, 150], NT: [197, 92], SA: [205, 205], Q: [305, 118], NSW: [318, 216], V: [305, 262], T: [318, 315] }
};
function randomCSP(n) {
  const hidden = range(n).map(() => rnd(3)), vars = range(n).map((i) => 'X' + (i + 1)), edges = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (hidden[i] !== hidden[j] && Math.random() < 0.42) edges.push([vars[i], vars[j]]);
  const at = {}; vars.forEach((v, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; at[v] = [200 + 150 * Math.cos(a), 170 + 140 * Math.sin(a)]; });
  return { title: 'Random graph with a hidden 3-colouring', vars, edges, at };
}
function cspSolve(P, opt) {
  const nb = {}; P.vars.forEach((v) => { nb[v] = []; }); P.edges.forEach(([a, b]) => { nb[a].push(b); nb[b].push(a); });
  const steps = [], stats = { assign: 0, back: 0 }, LIM = 1500;
  const rec = (assign, doms, msg, cur, kind) => steps.push({ assign: Object.assign({}, assign), doms: JSON.parse(JSON.stringify(doms)), msg, cur, kind, stats: Object.assign({}, stats) });
  const order = opt.varOrder === 'given' ? P.order || P.vars : P.vars;
  function pickVar(assign, doms) {
    const un = order.filter((v) => !(v in assign));
    if (opt.mrv) return un.slice().sort((a, b) => doms[a].length - doms[b].length || nb[b].filter((x) => !(x in assign)).length - nb[a].filter((x) => !(x in assign)).length || order.indexOf(a) - order.indexOf(b))[0];
    return un[0];
  }
  function vals(v, assign, doms) {
    const d = doms[v].slice();
    if (!opt.lcv) return d;
    const ruled = (c) => nb[v].filter((x) => !(x in assign) && doms[x].includes(c)).length;
    return d.sort((a, b) => ruled(a) - ruled(b));
  }
  function ac3(assign, doms, pruned) {
    const q = []; P.vars.forEach((x) => nb[x].forEach((y) => q.push([x, y])));
    while (q.length) {
      const [x, y] = q.shift();
      const keep = doms[x].filter((cx) => doms[y].some((cy) => cy !== cx));
      if (keep.length < doms[x].length) {
        doms[x].filter((c) => !keep.includes(c)).forEach((c) => pruned.push(`${c} from ${x} (arc ${x}→${y})`));
        doms[x] = keep; if (!keep.length) return false;
        nb[x].forEach((z) => { if (z !== y) q.push([z, x]); });
      }
    }
    return true;
  }
  function bt(assign, doms) {
    if (steps.length > LIM) return false;
    if (P.vars.every((v) => v in assign)) { rec(assign, doms, 'Every variable has a value that satisfies all constraints: solved.', null, 'done'); return true; }
    const v = pickVar(assign, doms);
    for (const c of vals(v, assign, doms)) {
      const clash = nb[v].find((x) => assign[x] === c);
      if (clash) { if (!opt.filter || opt.filter === 'none') rec(assign, doms, `${v} = ${CSP_COL[c]} conflicts with ${clash}: try the next value.`, v, 'clash'); continue; }
      assign[v] = c; stats.assign++;
      const nd = JSON.parse(JSON.stringify(doms)); nd[v] = [c];
      let ok = true; const pruned = [];
      if (opt.filter === 'fc') nb[v].forEach((x) => { if (!(x in assign) && nd[x].includes(c)) { nd[x] = nd[x].filter((y) => y !== c); pruned.push(`${c} from ${x}`); if (!nd[x].length) ok = false; } });
      if (opt.filter === 'ac3') ok = ac3(assign, nd, pruned);
      rec(assign, nd, `Assign ${v} = ${CSP_COL[c]}.` + (pruned.length ? ` Cross off: ${pruned.slice(0, 8).join('; ')}${pruned.length > 8 ? '…' : ''}.` : '') + (ok ? '' : ' A domain is now empty: this cannot work.'), v, ok ? 'assign' : 'wipe');
      if (ok && bt(assign, nd)) return true;
      delete assign[v];
      if (steps.length > LIM) return false;
    }
    stats.back++;
    rec(assign, doms, `No value left for ${v}: backtrack.`, v, 'back');
    return false;
  }
  const doms = {}; P.vars.forEach((v) => { doms[v] = ['R', 'G', 'B']; });
  rec({}, doms, 'Start: nothing assigned; every domain is {red, green, blue}.', null, 'start');
  const ok = bt({}, doms);
  return { steps, ok, nb };
}
DEMOS['csp'] = (root) => {
  let P = AUS, filter = root.getAttribute('data-filter') || 'none', mrv = false, lcv = false, varOrder = 'given';
  P.order = ['WA', 'Q', 'V', 'NT', 'SA', 'NSW', 'T'];
  const pic = h('div', { class: 'ai-graph-box' }), side = h('div', { class: 'ai-side' }), note = h('p', { class: 'ai-note' }), qhost = h('div', { class: 'pq-host' });
  let run;
  function draw(s) {
    const k = [];
    const isMap = !!P.shape;
    if (isMap) {
      P.vars.forEach((v) => {
        const c = s.assign[v];
        k.push(sv('polygon', { points: P.shape[v], class: 'csp-reg' + (c ? ' c-' + c : '') + (s.cur === v ? ' cur' : '') }));
      });
    } else {
      P.edges.forEach(([a, b]) => k.push(D.line([P.at[a], P.at[b]], { cls: 'dg-thin' })));
    }
    P.vars.forEach((v) => {
      const [x, y] = P.at[v], c = s.assign[v];
      if (!isMap) k.push(sv('circle', { cx: x, cy: y, r: 17, class: 'csp-node' + (c ? ' c-' + c : '') + (s.cur === v ? ' cur' : '') }));
      k.push(D.T(x, y - (isMap ? 6 : 0), v, 'dg-t'));
      const dom = s.doms[v] || [];
      dom.forEach((d, i) => k.push(sv('circle', { cx: x - (dom.length - 1) * 7 + i * 14, cy: y + (isMap ? 12 : 26), r: 5, class: 'csp-dot c-' + d })));
    });
    return svgEl(isMap ? 400 : 400, isMap ? 345 : 345, P.title, k, 'ai-csp');
  }
  function render(i) {
    const s = run.steps[i];
    put(pic, draw(s));
    put(side, h('h4', null, 'Domains'), tableEl(['Variable', 'Value', 'Remaining domain'], P.vars.map((v) => [v, s.assign[v] ? CSP_COL[s.assign[v]] : '—', (s.doms[v] || []).map((c) => CSP_COL[c]).join(', ') || '∅ (empty)'])),
      h('div', { class: 'row tight' }, kv('assignments', s.stats.assign), kv('backtracks', s.stats.back)));
    note.textContent = s.msg;
  }
  function quiz(i) {
    const cur = run.steps[i], nx = run.steps[i + 1];
    if (!nx || nx.kind === 'done') return null;
    const un = (P.order && P.shape ? P.order : P.vars).filter((v) => !(v in cur.assign));
    const answer = nx.kind === 'back' ? 'back' : nx.cur;
    let pool = un.slice();
    if (pool.length > 4) { pool = pool.slice().sort((a, b) => cur.doms[a].length - cur.doms[b].length).slice(0, 4); if (answer !== 'back' && !pool.includes(answer)) pool[3] = answer; pool = un.filter((v) => pool.includes(v)); }
    if (answer !== 'back' && !pool.includes(answer)) pool.push(answer);
    const opts = pool.map((v) => ({ v, l: `Work on ${v}` + (v in cur.assign ? ' (try its next colour)' : '') })).concat([{ v: 'back', l: 'Backtrack' }]);
    if (answer !== 'back' && nx.cur in cur.assign) opts.unshift({ v: nx.cur, l: `Try another colour for ${nx.cur}` });
    const seen = new Set(), list = opts.filter((o) => (seen.has(o.v) ? false : (seen.add(o.v), true)));
    const a = list.findIndex((o) => o.v === answer); if (a < 0) return null;
    const rule = mrv ? 'MRV picks the unassigned variable with the fewest colours left.' : `Without MRV, variables are taken in a fixed order: ${(P.shape ? P.order : P.vars).join(', ')}.`;
    return Object.assign({ q: 'What does backtracking search do next?', why: (answer === 'back' ? '' : rule + ' ') + nx.msg }, shuffleQ(list.map((o) => o.l), a, 1));
  }
  const ctl = stepper(1, render, { ms: 900, quiz, qhost });
  function rerun() { ctl.stop(); run = cspSolve(P, { filter, mrv, lcv, varOrder }); ctl.setN(run.steps.length); ctl.go(0); }
  const fSeg = seg([{ v: 'none', l: 'Backtracking only' }, { v: 'fc', l: '+ Forward checking' }, { v: 'ac3', l: '+ Arc consistency (AC-3)' }], filter, (v) => { filter = v; rerun(); });
  const mrvSw = tsw('MRV variable ordering', false, (v) => { mrv = !!v; rerun(); }), lcvSw = tsw('LCV value ordering', false, (v) => { lcv = !!v; rerun(); });
  const pSeg = seg([{ v: 'aus', l: 'Australia' }, { v: 'rand', l: 'Random graph (16 nodes)' }], 'aus', (v) => { P = v === 'aus' ? AUS : randomCSP(16); rerun(); });
  root.append(demoBox('Backtracking search for map colouring', 'Colour each region red, green or blue so that neighbours differ. The dots under each name are its remaining domain. Without MRV, variables are taken in the order WA, Q, V, NT, SA, NSW, T (Australia) or X1, X2, … (random graph).',
    root.getAttribute('data-fixed') ? null : h('div', { class: 'row' }, pSeg.el, btn('New random graph', () => { P = randomCSP(16); pSeg.set('rand', true); rerun(); })), root.getAttribute('data-fixed') ? null : h('div', { class: 'row' }, fSeg.el, mrvSw.el, lcvSw.el),
    ctl.el, h('div', { class: 'ai-split' }, pic, h('div', null, qhost, side)), note));
  rerun();
};

DEMOS['ac3-arc'] = (root) => {
  /* arc-consistency example: WA = red, Q = green; check arcs one at a time */
  const nb = { WA: ['NT', 'SA'], NT: ['WA', 'SA', 'Q'], SA: ['WA', 'NT', 'Q', 'NSW', 'V'], Q: ['NT', 'SA', 'NSW'], NSW: ['Q', 'SA', 'V'], V: ['SA', 'NSW'], T: [] };
  const start = { WA: ['R'], NT: ['B'], SA: ['B'], Q: ['G'], NSW: ['R', 'B'], V: ['R', 'G', 'B'], T: ['R', 'G', 'B'] };
  const steps = []; const doms = JSON.parse(JSON.stringify(start));
  const q = []; Object.keys(nb).forEach((x) => nb[x].forEach((y) => q.push([x, y])));
  steps.push({ doms: JSON.parse(JSON.stringify(doms)), msg: 'After WA = red and Q = green with forward checking. Now make every arc X → Y consistent: each value left in X needs some value in Y that differs.', arc: null });
  let guard = 0;
  while (q.length && guard++ < 200) {
    const [x, y] = q.shift();
    const keep = doms[x].filter((cx) => doms[y].some((cy) => cy !== cx)), gone = doms[x].filter((c) => !keep.includes(c));
    if (gone.length) {
      doms[x] = keep;
      nb[x].forEach((z) => { if (z !== y) q.push([z, x]); });
      steps.push({ doms: JSON.parse(JSON.stringify(doms)), arc: [x, y], msg: `Arc ${x} → ${y}: ${gone.map((c) => CSP_COL[c]).join(', ')} in ${x} has no partner in ${y}: delete it from ${x} (the tail).` + (keep.length ? ` Recheck the arcs into ${x}.` : ` ${x} is now empty: failure detected before any further assignment!`) });
      if (!keep.length) break;
    }
  }
  const pic = h('div', { class: 'ai-graph-box' }), note = h('p', { class: 'ai-note' });
  const ctl = stepper(steps.length, (i) => {
    const s = steps[i], k = [];
    AUS.vars.forEach((v) => k.push(sv('polygon', { points: AUS.shape[v], class: 'csp-reg' + (s.doms[v].length === 1 && ['WA', 'Q'].includes(v) ? ' c-' + s.doms[v][0] : '') + (s.arc && s.arc[0] === v ? ' cur' : '') })));
    AUS.vars.forEach((v) => { const [x, y] = AUS.at[v]; k.push(D.T(x, y - 6, v, 'dg-t')); s.doms[v].forEach((d, j) => k.push(sv('circle', { cx: x - (s.doms[v].length - 1) * 7 + j * 14, cy: y + 12, r: 5, class: 'csp-dot c-' + d }))); if (!s.doms[v].length) k.push(D.T(x, y + 12, '∅', 'dg-badt')); });
    if (s.arc) k.push(D.line([AUS.at[s.arc[0]], AUS.at[s.arc[1]]], { end: 'arrow', cls: 'dg-acc dg-bold' }));
    put(pic, svgEl(400, 345, 'Arc consistency on the map of Australia', k, 'ai-csp'));
    note.textContent = s.msg;
  }, { quiz: (i) => {
    const nx = steps[i + 1]; if (!nx || !nx.arc) return null;
    const [x, y] = nx.arc, before = steps[i].doms[x], gone = before.filter((c) => !nx.doms[x].includes(c));
    const opts = before.map((c) => [c]); if (gone.length > 1) opts.push(gone); opts.push([]);
    const a = opts.findIndex((o) => o.length === gone.length && o.every((c) => gone.includes(c)));
    return { q: `Check the arc ${x} → ${y}. ${x} has {${before.map((c) => CSP_COL[c]).join(', ')}} and ${y} has {${steps[i].doms[y].map((c) => CSP_COL[c]).join(', ')}}. What is deleted from ${x}?`,
      why: nx.msg, ...shuffleQ(opts.map((o) => (o.length ? o.map((c) => CSP_COL[c]).join(' and ') + (o.length === before.length ? ` (${x} becomes empty)` : '') : 'Nothing')), a, 1) };
  } });
  root.append(demoBox('Arc consistency, one deletion at a time', 'After WA = red and Q = green, forward checking leaves NT = {blue} and SA = {blue}; it has not noticed that NT and SA cannot both be blue. Arc consistency does.', ctl.el, pic, note));
  ctl.go(0);
};

/* ================= Topic 5: local search ================= */
const LANDSCAPE = (() => {
  const g = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  const f = range(80).map((x) => Math.round(10 + 40 * g(x, 12, 5) + 90 * g(x, 50, 6) + 55 * g(x, 75, 4)));
  for (let x = 30; x <= 40; x++) f[x] = Math.max(f[x], 38);              /* shoulder: flat, then uphill toward the global maximum */
  for (let x = 60; x <= 66; x++) f[x] = 50;                              /* flat local maximum */
  return f;
})();
DEMOS['hill-climb'] = (root) => {
  const f = LANDSCAPE, N = f.length, W = 640, Hh = 230, bw = W / N;
  let start = +(root.getAttribute('data-start') || 5), method = root.getAttribute('data-method') || 'hc', trail = [], timer = null, T0 = 30, cool = 0.97, side = 0;
  const pic = h('div', { class: 'ai-landscape' }), stats = h('div', { class: 'row tight' }), note = h('p', { class: 'ai-note' });
  const yv = (v) => Hh - 20 - v * 1.9;
  function draw() {
    const k = [];
    f.forEach((v, x) => k.push(sv('rect', { x: x * bw + 1, y: yv(v), width: bw - 2, height: Hh - 20 - yv(v), class: 'ls-bar' + (x === start ? ' start' : ''),
      onclick: () => { start = x; trail = []; run(); } })));
    const lab = [[12, 'local maximum'], [50, 'global maximum'], [34, 'shoulder'], [63, 'flat local maximum']];
    lab.forEach(([x, t]) => k.push(D.T(x * bw + bw / 2, yv(f[x]) - 12, t, 'dg-s')));
    if (trail.length) {
      k.push(D.line(trail.map((x) => [x * bw + bw / 2, yv(f[x]) - 3]), { cls: 'dg-acc' }));
      const e = trail[trail.length - 1]; k.push(sv('circle', { cx: e * bw + bw / 2, cy: yv(f[e]) - 3, r: 6, class: 'ls-cur' }));
    }
    k.push(D.T(W / 2, Hh - 6, 'state space (click a bar to start there) →', 'dg-s'));
    put(pic, svgEl(W, Hh, 'One-dimensional state-space landscape', k, 'ai-ls'));
  }
  function hc(x0, maxSide) {
    const t = [x0]; let x = x0, sideLeft = maxSide;
    for (let i = 0; i < 200; i++) {
      const nb = [x - 1, x + 1].filter((y) => y >= 0 && y < N), best = nb.reduce((a, b) => (f[b] > f[a] ? b : a));
      if (f[best] > f[x]) { x = best; t.push(x); continue; }
      if (f[best] === f[x] && sideLeft > 0) { const right = x + 1 < N && f[x + 1] === f[x] ? x + 1 : best; if (t.includes(right) && t.length > 2 && t[t.length - 2] === right) break; x = right; sideLeft--; t.push(x); continue; }
      break;
    }
    return t;
  }
  function run() {
    if (timer) clearInterval(timer);
    let path, msg;
    if (method === 'hc') { path = hc(start, side); const e = path[path.length - 1]; msg = `Stopped at state ${e} with value ${f[e]}: no neighbour is better.` + (f[e] < Math.max(...f) ? ' Stuck below the global maximum.' : ' This is the global maximum.'); }
    else if (method === 'rr') {
      path = []; let best = null, tries = 0;
      while (tries < 25) { const s0 = tries === 0 ? start : rnd(N), p = hc(s0, side); path = path.concat(p); tries++; const e = p[p.length - 1]; if (best == null || f[e] > f[best]) best = e; if (f[e] === Math.max(...f)) break; }
      msg = `${tries} restart${tries > 1 ? 's' : ''}; best state ${best} with value ${f[best]}.`;
    } else {
      path = [start]; let x = start, T = T0, best = x;
      for (let i = 0; i < 400 && T > 0.05; i++) {
        const y = Math.max(0, Math.min(N - 1, x + (Math.random() < 0.5 ? -1 : 1) * (1 + rnd(3)))), dE = f[y] - f[x];
        if (dE > 0 || Math.random() < Math.exp(dE / T)) x = y;
        path.push(x); if (f[x] > f[best]) best = x; T *= cool;
      }
      msg = `Ended at state ${x} (value ${f[x]}); best seen ${f[best]}. Downhill moves were accepted with probability e^(ΔE/T), less often as T cooled.`;
    }
    let k = 1; trail = [path[0]];
    timer = setInterval(() => { trail = path.slice(0, ++k); draw(); put(stats, kv('moves', k - 1), kv('current value', f[trail[trail.length - 1]])); if (k >= path.length) { clearInterval(timer); timer = null; note.textContent = msg; } }, method === 'sa' ? 18 : 60);
    note.textContent = '';
  }
  const mSeg = seg([{ v: 'hc', l: 'Hill climbing' }, { v: 'rr', l: 'Random-restart hill climbing' }, { v: 'sa', l: 'Simulated annealing' }], method, (v) => { method = v; run(); });
  const sideIn = numInput(0, { min: 0, max: 20, oninput: (e) => { side = Math.max(0, parseInt(e.target.value, 10) || 0); } });
  const tIn = numInput(T0, { min: 1, max: 200, oninput: (e) => { T0 = Math.max(1, +e.target.value || 30); } });
  root.append(demoBox('Hill climbing and simulated annealing', 'The height of each bar is the objective value of a state; neighbours are the states next to it. Click a bar to choose the start, then compare the methods. Try starting at 5, 30 or 62.',
    root.getAttribute('data-fixed') ? null : h('div', { class: 'row' }, mSeg.el), h('div', { class: 'row' }, root.getAttribute('data-fixed') && method !== 'hc' && method !== 'rr' ? null : field('sideways moves allowed', sideIn), root.getAttribute('data-fixed') && method !== 'sa' ? null : field('starting temperature T (annealing)', tIn), btn('Run', run, 'pri')), pic, stats, note));
  draw(); run();
};

const QN = 8;
const qFit = (s) => { let a = 0; for (let i = 0; i < QN; i++) for (let j = i + 1; j < QN; j++) if (s[i] === s[j] || Math.abs(s[i] - s[j]) === j - i) a++; return 28 - a; };
function queenBoard(s, small) {
  const k = [], c = small ? 16 : 26;
  for (let r = 0; r < QN; r++) for (let col = 0; col < QN; col++) k.push(sv('rect', { x: col * c, y: r * c, width: c, height: c, class: (r + col) % 2 ? 'qb-d' : 'qb-l' }));
  s.forEach((row, col) => k.push(D.T(col * c + c / 2, (QN - row) * c + c / 2 - 1, '♛', 'qb-q')));
  return svgEl(QN * c, QN * c, '8-queens board', k, 'ai-qboard');
}
DEMOS['ga-queens'] = (root) => {
  let pop = [], gen = 0, hist = [], timer = null, N = 20, pm = 0.15, sel = 'roulette';
  const board = h('div'), chart = h('div', { class: 'ai-chart' }), stats = h('div', { class: 'row tight' }), popBox = h('div', { class: 'ga-pop' });
  const rand = () => range(QN).map(() => 1 + rnd(QN));
  function init() { pop = range(N).map(rand); gen = 0; hist = []; record(); paint(); }
  function record() { const fs = pop.map(qFit); hist.push([Math.max(...fs), fs.reduce((a, b) => a + b, 0) / fs.length]); }
  function choose(fs) {
    if (sel === 'tournament') { const a = rnd(N), b = rnd(N); return pop[fs[a] >= fs[b] ? a : b]; }
    const tot = fs.reduce((a, b) => a + b, 0); let r = Math.random() * tot;
    for (let i = 0; i < N; i++) { r -= fs[i]; if (r <= 0) return pop[i]; } return pop[N - 1];
  }
  function step() {
    const fs = pop.map(qFit); if (Math.max(...fs) === 28) return false;
    const next = [];
    while (next.length < N) {
      const x = choose(fs), y = choose(fs), c = 1 + rnd(QN - 1);
      let child = x.slice(0, c).concat(y.slice(c));
      if (Math.random() < pm) child[rnd(QN)] = 1 + rnd(QN);
      next.push(child);
    }
    pop = next; gen++; record(); return true;
  }
  function paint() {
    const fs = pop.map(qFit), bi = fs.indexOf(Math.max(...fs)), best = pop[bi];
    put(board, queenBoard(best), h('p', { class: 'small', style: { textAlign: 'center' } }, h('code', null, best.join('')), ` · ${fs[bi]} non-attacking pairs of 28`));
    const W = 360, Hh = 150, mx = Math.max(10, hist.length - 1), y = (v) => Hh - 18 - (v / 28) * (Hh - 30), x = (i) => 30 + (i / mx) * (W - 40);
    const k = [D.line([[30, y(28)], [W - 10, y(28)]], { cls: 'dg-thin dg-dash' }), D.T(24, y(28), '28', 'dg-s', 'end'), D.T(24, y(0), '0', 'dg-s', 'end'), D.T(W / 2, Hh - 3, 'generation', 'dg-s')];
    if (hist.length > 1) { k.push(D.line(hist.map((p, i) => [x(i), y(p[0])]), { cls: 'dg-acc' })); k.push(D.line(hist.map((p, i) => [x(i), y(p[1])]), { cls: 'dg-thin' })); }
    put(chart, svgEl(W, Hh, 'Best and average fitness per generation', k), h('p', { class: 'small muted' }, 'Coloured line: best fitness; grey: population average.'));
    put(stats, kv('generation', gen), kv('best fitness', fs[bi]), kv('average', fx(hist[hist.length - 1][1], 1)));
    put(popBox, ...pop.slice(0, 12).map((s) => h('span', { class: 'ga-ind' + (qFit(s) === 28 ? ' ok' : '') }, s.join(''), h('small', null, ' ' + qFit(s)))));
  }
  function run() { if (timer) { clearInterval(timer); timer = null; runB.textContent = 'Run until solved'; return; } runB.textContent = '❚❚ Pause'; timer = setInterval(() => { const more = step(); paint(); if (!more || gen > 2000) { clearInterval(timer); timer = null; runB.textContent = 'Run until solved'; } }, 40); }
  const runB = btn('Run until solved', run, 'pri');
  const nIn = numInput(N, { min: 4, max: 200, oninput: (e) => { N = Math.max(4, Math.min(200, parseInt(e.target.value, 10) || 20)); } });
  const mIn = numInput(pm, { min: 0, max: 1, step: 0.05, oninput: (e) => { pm = Math.max(0, Math.min(1, +e.target.value)); } });
  const sSeg = seg([{ v: 'roulette', l: 'Fitness-proportional' }, { v: 'tournament', l: 'Tournament of 2' }], sel, (v) => { sel = v; });
  root.append(demoBox('A genetic algorithm for 8-queens', 'Each individual is 8 digits: the row of the queen in each column. Fitness = number of non-attacking pairs (28 means solved). Each generation: select parents by fitness, cross over at a random point, and mutate one digit with the given probability.',
    h('div', { class: 'row' }, field('population', nIn), field('mutation probability', mIn), sSeg.el), h('div', { class: 'row' }, btn('New population', init), btn('One generation', () => { step(); paint(); }), runB),
    h('div', { class: 'ai-split' }, board, h('div', null, chart, stats)), h('h4', null, 'Some individuals (fitness after each)'), popBox));
  init();
};

DEMOS['crossover'] = (root) => {
  /* example chromosomes */
  const P1 = '1101100100110110', P2 = '1101111000011110';
  let op = 'one', a = 5, b = 10, mask = '0110011100101001';
  const out = h('div', { class: 'ai-out' });
  const bits = (s, src, cls) => h('span', { class: 'chromo ' + (cls || '') }, s.split('').map((c, i) => h('i', { class: src ? 'p' + src[i] : '' }, c)));
  function paint() {
    clear(out);
    let c1 = '', c2 = '', s1 = '', s2 = '';
    if (op === 'one') { c1 = P1.slice(0, a) + P2.slice(a); c2 = P2.slice(0, a) + P1.slice(a); s1 = '1'.repeat(a) + '2'.repeat(16 - a); s2 = '2'.repeat(a) + '1'.repeat(16 - a); }
    if (op === 'two') { c1 = P1.slice(0, a) + P2.slice(a, b) + P1.slice(b); c2 = P2.slice(0, a) + P1.slice(a, b) + P2.slice(b); s1 = '1'.repeat(a) + '2'.repeat(b - a) + '1'.repeat(16 - b); s2 = '2'.repeat(a) + '1'.repeat(b - a) + '2'.repeat(16 - b); }
    if (op === 'uni') { for (let i = 0; i < 16; i++) { const m = mask[i] === '1'; c1 += m ? P2[i] : P1[i]; c2 += m ? P1[i] : P2[i]; s1 += m ? '2' : '1'; s2 += m ? '1' : '2'; } }
    if (op.startsWith('mut')) {
      const x = P1.split('');
      if (op === 'mut-flip') { [3, 11].forEach((i) => { x[i] = x[i] === '1' ? '0' : '1'; }); }
      if (op === 'mut-swap') { [x[a], x[b]] = [x[b], x[a]]; }
      if (op === 'mut-rev') { const seg2 = x.slice(a, b).reverse(); x.splice(a, b - a, ...seg2); }
      const changed = x.map((c, i) => (c !== P1[i] ? '2' : '1')).join('');
      out.append(h('div', { class: 'chromo-row' }, h('b', null, 'Before'), bits(P1, '1'.repeat(16))), h('div', { class: 'chromo-row' }, h('b', null, 'After'), bits(x.join(''), changed)));
      return;
    }
    put(out, h('div', { class: 'chromo-row' }, h('b', null, 'Parent 1'), bits(P1, '1'.repeat(16))), h('div', { class: 'chromo-row' }, h('b', null, 'Parent 2'), bits(P2, '2'.repeat(16))),
      op === 'uni' ? h('div', { class: 'chromo-row' }, h('b', null, 'Mask'), bits(mask, null, 'mask')) : null,
      h('div', { class: 'chromo-row' }, h('b', null, 'Offspring 1'), bits(c1, s1)), h('div', { class: 'chromo-row' }, h('b', null, 'Offspring 2'), bits(c2, s2)));
  }
  const aIn = numInput(a, { min: 1, max: 15, oninput: (e) => { a = Math.max(1, Math.min(15, +e.target.value || 1)); if (b <= a) b = a + 1; paint(); } });
  const bIn = numInput(b, { min: 2, max: 16, oninput: (e) => { b = Math.max(a + 1, Math.min(16, +e.target.value || a + 1)); paint(); } });
  const oSeg = seg([{ v: 'one', l: 'Single point' }, { v: 'two', l: 'Two point' }, { v: 'uni', l: 'Uniform' }, { v: 'mut-flip', l: 'Mutation: flip' }, { v: 'mut-swap', l: 'Mutation: interchange' }, { v: 'mut-rev', l: 'Mutation: reverse' }], op, (v) => { op = v; paint(); });
  root.append(demoBox('Crossover and mutation operators', 'Bits from parent 1 are plain, bits from parent 2 are shaded. Move the cut points to see the offspring change.',
    h('div', { class: 'row' }, oSeg.el), h('div', { class: 'row' }, field('point 1', aIn), field('point 2', bIn), btn('New uniform mask', () => { mask = range(16).map(() => rnd(2)).join(''); paint(); })), out));
  paint();
};

/* ================= Topic 6: adversarial search ================= */
const GAME_TREES = {
  cs188: { title: 'Minimax example', tree: [[3, 12, 8], [2, 4, 6], [14, 5, 2]] },
  pdf: { title: 'Alpha–beta example', tree: [[[4, 3], [6, 2]], [[2, 1], [9, 5], [3, 1]], [[5, 4], [7, 5]]] },
  quiz: { title: 'Practice tree', tree: [[[10, 6], [100, 8]], [[1, 2], [20, 4]]] },
  deep: { title: 'Three levels, binary', tree: [[[[8, 7], [3, 9]], [[9, 8], [2, 4]]], [[[1, 8], [8, 9]], [[9, 9], [3, 4]]]] }
};
function buildTree(arr, depth, id) {
  id = id || { n: 0 };
  if (typeof arr === 'number') return { leaf: true, v: arr, id: id.n++ };
  return { max: depth % 2 === 0, kids: arr.map((x) => buildTree(x, depth + 1, id)), id: id.n++ };
}
function layoutTree(t) {
  let lx = 0; const nodes = [];
  (function lay(n, d) { n.d = d; if (n.leaf) n.x = lx++; else { n.kids.forEach((k) => lay(k, d + 1)); n.x = (n.kids[0].x + n.kids[n.kids.length - 1].x) / 2; } nodes.push(n); })(t, 0);
  return { nodes, leaves: lx, depth: Math.max(...nodes.map((n) => n.d)) };
}
function searchTree(t, ab) {
  const ev = [];
  function val(n, a, b) {
    ev.push({ type: 'enter', id: n.id, a, b });
    if (n.leaf) { ev.push({ type: 'leaf', id: n.id, v: n.v }); return n.v; }
    let v = n.max ? -Infinity : Infinity;
    for (let i = 0; i < n.kids.length; i++) {
      const c = val(n.kids[i], a, b);
      v = n.max ? Math.max(v, c) : Math.min(v, c);
      if (ab) {
        if (n.max) { if (v >= b) { ev.push({ type: 'prune', id: n.id, v, rest: n.kids.slice(i + 1).map((k) => k.id), why: `${v} ≥ β = ${b}: MIN above will never let play reach here` }); return v; } a = Math.max(a, v); }
        else { if (v <= a) { ev.push({ type: 'prune', id: n.id, v, rest: n.kids.slice(i + 1).map((k) => k.id), why: `${v} ≤ α = ${a}: MAX above already has something at least as good` }); return v; } b = Math.min(b, v); }
      }
      ev.push({ type: 'update', id: n.id, v, a, b });
    }
    ev.push({ type: 'done', id: n.id, v });
    return v;
  }
  const root = val(t, -Infinity, Infinity);
  return { ev, root };
}
const inf = (x) => (x === Infinity ? '+∞' : x === -Infinity ? '−∞' : String(x));
DEMOS['minimax'] = (root) => {
  let key = root.getAttribute('data-tree') || 'cs188', ab = root.getAttribute('data-ab') === '1', T, L, run;
  const pic = h('div', { class: 'ai-graph-box' }), note = h('p', { class: 'ai-note' }), stats = h('div', { class: 'row tight' });
  function setup(arr) { T = buildTree(arr, 0); L = layoutTree(T); run = searchTree(T, ab); ctl.setN(run.ev.length + 1); ctl.go(0); }
  function subtreeIds(n, out) { out.push(n.id); if (!n.leaf) n.kids.forEach((k) => subtreeIds(k, out)); return out; }
  function render(i) {
    const vals = {}, ab2 = {}, pruned = new Set(), visited = new Set(); let cur = null, msg = 'Start at the root. MAX nodes (▲) take the largest child value, MIN nodes (▼) the smallest.' + (ab ? ' α = best value MAX can already guarantee on the path; β = the same for MIN.' : '');
    const byId = {}; L.nodes.forEach((n) => { byId[n.id] = n; });
    run.ev.slice(0, i).forEach((e) => {
      cur = e.id; visited.add(e.id);
      if (e.type === 'enter') { ab2[e.id] = [e.a, e.b]; msg = `Visit a ${byId[e.id].leaf ? 'leaf' : byId[e.id].max ? 'MAX node' : 'MIN node'}` + (ab ? ` with α = ${inf(e.a)}, β = ${inf(e.b)}.` : '.'); }
      if (e.type === 'leaf') { vals[e.id] = e.v; msg = `Leaf value ${e.v}.`; }
      if (e.type === 'update') { vals[e.id] = e.v; if (ab) ab2[e.id] = [e.a, e.b]; msg = `${byId[e.id].max ? 'MAX' : 'MIN'} node now has value ${e.v}` + (ab ? ` (α = ${inf(e.a)}, β = ${inf(e.b)}).` : '.'); }
      if (e.type === 'done') { vals[e.id] = e.v; msg = `All children seen: this node’s value is ${e.v}.`; }
      if (e.type === 'prune') { vals[e.id] = e.v; e.rest.forEach((r) => subtreeIds(byId[r], []).forEach((x) => pruned.add(x))); msg = `Prune! ${e.why}. ${e.rest.length} child${e.rest.length > 1 ? 'ren are' : ' is'} skipped.`; }
    });
    if (i === run.ev.length) msg = `Done: the root’s minimax value is ${run.root}.` + (ab ? ` Alpha–beta looked at ${run.ev.filter((e) => e.type === 'leaf').length} of ${L.leaves} leaves and still found the same value.` : '');
    const W = Math.max(420, L.leaves * 46 + 40), Hh = 60 + L.depth * 70, X = (n) => 30 + n.x * ((W - 60) / Math.max(1, L.leaves - 1)), Y = (n) => 30 + n.d * 70;
    const k = [];
    L.nodes.forEach((n) => { if (!n.leaf) n.kids.forEach((c) => k.push(D.line([[X(n), Y(n) + 16], [X(c), Y(c) - 16]], { cls: pruned.has(c.id) ? 'dg-thin dg-dash mm-pruned' : 'dg-thin' }))); });
    L.nodes.forEach((n) => {
      const x = X(n), y = Y(n), cls = 'mm-node' + (pruned.has(n.id) ? ' pruned' : '') + (n.id === cur ? ' cur' : '') + (visited.has(n.id) ? ' seen' : '');
      if (n.leaf) k.push(sv('g', { class: cls }, sv('rect', { x: x - 15, y: y - 15, width: 30, height: 30, rx: 3 }), D.T(x, y, String(n.v), 'dg-t')));
      else {
        const pts = n.max ? `${x},${y - 18} ${x + 19},${y + 14} ${x - 19},${y + 14}` : `${x},${y + 18} ${x + 19},${y - 14} ${x - 19},${y - 14}`;
        k.push(sv('g', { class: cls + (n.max ? ' max' : ' min') }, sv('polygon', { points: pts }), vals[n.id] != null ? D.T(x, y + (n.max ? 4 : -4), inf(vals[n.id]), 'dg-t') : null));
        if (ab && ab2[n.id] && visited.has(n.id)) k.push(D.T(x + 24, y - 6, `α ${inf(ab2[n.id][0])}`, 'dg-s', 'start'), D.T(x + 24, y + 8, `β ${inf(ab2[n.id][1])}`, 'dg-s', 'start'));
      }
    });
    k.push(D.T(12, 34, 'MAX', 'dg-s', 'start'));
    const tree = svgEl(W, Hh, 'Game tree', k, 'ai-mm'); tree.style.maxWidth = Math.max(380, L.leaves * 78) + 'px';
    put(pic, tree);
    note.textContent = msg;
    const leaves = run.ev.slice(0, i).filter((e) => e.type === 'leaf').length;
    put(stats, kv('leaves evaluated', `${leaves} / ${L.leaves}`), kv('root value', i === run.ev.length ? run.root : '?'));
  }
  function quiz(i) {
    const e = run.ev[i]; if (!e) return null;
    const byId = {}; L.nodes.forEach((n) => { byId[n.id] = n; });
    const vals = {}; run.ev.slice(0, i).forEach((x) => { if (x.v != null) vals[x.id] = x.v; });
    const kind = (n) => (n.max ? 'MAX' : 'MIN');
    if (e.type === 'done') {
      const n = byId[e.id], kv2 = n.kids.map((k) => vals[k.id]).filter((v) => v != null);
      const opts = [...new Set(kv2)].sort((a, b) => a - b); if (opts.length < 2) return null;
      return { q: `All children of this ${kind(n)} node (${kv2.join(', ')}) are known. What is its value?`, o: opts.map(String), a: opts.indexOf(e.v),
        why: `${kind(n)} takes the ${n.max ? 'largest' : 'smallest'} child value: ${e.v}.` };
    }
    if (!ab) return null;
    const P2 = ['Prune the remaining children', 'Look at the next child'];
    if (e.type === 'prune') { const n = byId[e.id]; return { q: `This ${kind(n)} node’s value is now ${inf(e.v)}. What does alpha–beta do?`, o: P2, a: 0, why: e.why + '.' }; }
    const pv = run.ev[i - 1];
    if (e.type === 'enter' && pv && pv.type === 'update') {
      const n = byId[pv.id];
      return { q: `This ${kind(n)} node’s value is now ${inf(pv.v)} (α = ${inf(pv.a)}, β = ${inf(pv.b)}). What does alpha–beta do?`, o: P2, a: 1,
        why: n.max ? `${inf(pv.v)} < β = ${inf(pv.b)}: MIN above could still choose this branch, so keep looking.` : `${inf(pv.v)} > α = ${inf(pv.a)}: MAX above could still choose this branch, so keep looking.` };
    }
    return null;
  }
  const ctl = stepper(1, render, { ms: 700, quiz });
  const tSeg = seg(Object.entries(GAME_TREES).map(([k, v]) => ({ v: k, l: v.title })), key, (v) => { key = v; setup(GAME_TREES[v].tree); });
  const aSeg = seg([{ v: 0, l: 'Minimax' }, { v: 1, l: 'Alpha–beta pruning' }], ab ? 1 : 0, (v) => { ab = !!v; setup(GAME_TREES[key].tree); });
  const leafIn = textInput('', { style: { width: '320px' }, placeholder: 'e.g. 3 12 8 | 2 4 6 | 14 5 2' });
  root.append(demoBox('Minimax and alpha–beta, step by step', 'Step through the search. Values move up the tree; with alpha–beta, dashed branches are pruned because a rational player would never let the game go there.',
    root.getAttribute('data-fixed') ? null : h('div', { class: 'row' }, tSeg.el), root.getAttribute('data-fixed') ? null : h('div', { class: 'row' }, aSeg.el, field('your own two-level tree', leafIn), btn('Use it', () => {
      const groups = leafIn.value.split('|').map((g) => g.trim().split(/[\s,]+/).filter(Boolean).map(Number)).filter((g) => g.length && g.every(Number.isFinite));
      if (groups.length) setup(groups);
    })), ctl.el, note, stats, pic));
  setup(GAME_TREES[key].tree);
};

DEMOS['tictactoe'] = (root) => {
  /* modes: easy / medium (the computer sometimes skips its best move), perfect (pure minimax), two (two players on one screen) */
  const LEVEL = { easy: { slip: 0.55, name: 'Easy' }, medium: { slip: 0.2, name: 'Medium' }, perfect: { slip: 0, name: 'Perfect' } };
  let mode = root.getAttribute('data-level') || 'medium', b = Array(9).fill(''), turn = 'X', last = '';
  const human = 'X', ai = 'O', other = (p) => (p === 'X' ? 'O' : 'X');
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const win = (s) => { for (const [a, c, d] of LINES) if (s[a] && s[a] === s[c] && s[a] === s[d]) return s[a]; return s.every(Boolean) ? 'draw' : null; };
  let count = 0;
  /* value of position s for player `me` (+1 win, 0 draw, −1 loss), `p` to move */
  function mm(s, p, me, a, bb, prune) {
    count++;
    const w = win(s); if (w) return w === me ? 1 : w === 'draw' ? 0 : -1;
    const maxing = p === me; let best = maxing ? -2 : 2;
    for (let i = 0; i < 9; i++) if (!s[i]) {
      s[i] = p; const v = mm(s, other(p), me, a, bb, prune); s[i] = '';
      if (maxing) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); bb = Math.min(bb, v); }
      if (prune && a >= bb) break;
    }
    return best;
  }
  /* minimax value of every empty square for the player to move */
  function moveVals(p) { const out = {}; for (let i = 0; i < 9; i++) if (!b[i]) { const s = b.slice(); s[i] = p; out[i] = mm(s, other(p), p, -2, 2, true); } return out; }
  function aiMove() {
    count = 0; const vals = moveVals(ai), withAB = count, free = Object.keys(vals).map(Number);
    const best = Math.max(...free.map((i) => vals[i])), top = free.filter((i) => vals[i] === best), worse = free.filter((i) => vals[i] < best);
    count = 0; free.forEach((i) => { const s = b.slice(); s[i] = ai; mm(s, human, ai, -2, 2, false); });
    const slip = worse.length && Math.random() < LEVEL[mode].slip, at = pick(slip ? worse : top);
    b[at] = ai; turn = human;
    last = slip ? `${LEVEL[mode].name} level: the computer (O) made a mistake and skipped its best move. Can you punish it?`
      : `The computer (O) searched ${count.toLocaleString()} positions with plain minimax, ${withAB.toLocaleString()} with alpha–beta.`;
  }
  function play(i) {
    if (b[i] || win(b)) return;
    b[i] = turn; turn = other(turn);
    if (mode !== 'two') { last = ''; if (!win(b)) aiMove(); }
    paint();
  }
  function newGame(aiFirst) { b = Array(9).fill(''); turn = 'X'; last = ''; if (aiFirst && mode !== 'two') { turn = ai; aiMove(); } paint(); }
  const grid = h('div', { class: 'ttt' }), note = h('p', { class: 'ai-note' }), hint = tsw('Show minimax value of each move', false, () => paint());
  const sub = h('p', { class: 'small' });
  const mSeg = seg([{ v: 'easy', l: 'Easy' }, { v: 'medium', l: 'Medium' }, { v: 'perfect', l: 'Perfect' }, { v: 'two', l: 'Two players' }], mode, (v) => { mode = v; newGame(false); });
  const bYou = btn('New game (you start)', () => newGame(false), 'pri'), bAi = btn('New game (computer starts)', () => newGame(true));
  function paint() {
    const w = win(b), two = mode === 'two', vals = hint.get() && !w ? moveVals(turn) : {};
    bYou.textContent = two ? 'New game (X starts)' : 'New game (you start)'; bAi.style.display = two ? 'none' : '';
    sub.textContent = two ? 'Two players share the board: X and O take turns. Turn on the hint to see what minimax says about each square.'
      : mode === 'perfect' ? 'The computer searches the whole game tree to the end, so it never loses. The best you can do is a draw.'
        : `The computer uses minimax but sometimes picks a worse move (${mode === 'easy' ? 'often' : 'now and then'}). Spot its mistakes and win.`;
    put(grid, ...b.map((c, i) => h('button', { type: 'button', class: 'ttt-c' + (c ? ' ' + c : ''), 'aria-label': c || 'empty square', disabled: !!c || !!w, onclick: () => play(i) },
      c || (vals[i] != null ? h('small', { class: 'ttt-v v' + (vals[i] > 0 ? 'w' : vals[i] < 0 ? 'l' : 'd') }, vals[i] > 0 ? 'win' : vals[i] < 0 ? 'lose' : 'draw') : ''))));
    if (two) note.textContent = w ? (w === 'draw' ? 'Draw! Play again.' : `${w} wins!`) : `${turn} to move.`;
    else note.textContent = w ? (w === 'draw' ? (mode === 'perfect' ? 'Draw: perfect play by both sides always ends in a draw.' : 'Draw.')
      : w === ai ? (mode === 'perfect' ? 'O wins. Minimax never misses a forced win.' : 'O wins.') : 'You win!') + ' ' + last : last || 'You are X. Click a square.';
  }
  root.append(demoBox('Tic-tac-toe against minimax', null, sub, h('div', { class: 'row' }, mSeg.el), h('div', { class: 'row' }, bYou, bAi, hint.el), grid, note));
  paint();
  root.querySelector('.demo').gmState = () => ({ b: b.slice(), turn });
};
