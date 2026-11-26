/* ===================== demos-a.js : shared helpers, Topic 1 (agents) and Topics 2–3 (search) ===================== */
/* Mounted by page.js on <div data-demo="id">. The helpers at the top are used by demos-b.js and demos-c.js too. */
const DEMOS = {};
function demoBox(title, sub, ...kids) { return h('div', { class: 'demo' }, h('h3', null, title), sub ? h('p', { class: 'sub' }, sub) : null, ...kids); }
const btn = (label, onclick, cls) => h('button', { type: 'button', class: 'btn sm' + (cls ? ' ' + cls : ''), onclick }, label);
/* clear an element and append children, skipping null and false (the DOM's own append() would print them) */
function put(el, ...kids) { clear(el); kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c); }); return el; }
const fx = (x, d = 3) => (Math.round(x * 10 ** d) / 10 ** d).toString();
/* a quiz game where each item has its own choices: items = [{t, o:[...], a, w}] */
function choiceGame(root, title, sub, items) {
  let score = 0, done = 0;
  const head = h('div', { class: 'qhead' }), list = h('div', { class: 'game' });
  const paint = () => { put(head, h('span', null, `${done} of ${items.length} answered`), h('span', null, `Score ${score}`)); };
  items.forEach((it) => {
    const why = h('div', { class: 'gwhy' });
    const btns = it.o.map((c, ci) => h('button', { type: 'button', class: 'btn sm', onclick: () => {
      if (row.dataset.done) return; row.dataset.done = '1'; done++;
      const ok = ci === it.a; if (ok) score++;
      btns.forEach((b, i) => { b.disabled = true; if (i === it.a) b.classList.add('right'); else if (i === ci) b.classList.add('wrong'); });
      why.append(h('b', null, ok ? 'Correct. ' : 'Not quite: ' + it.o[it.a] + '. '), it.w || '');
      paint();
    } }, c));
    const row = h('div', { class: 'grow' }, h('div', { class: 'gq' }, it.t), h('div', { class: 'row tight' }, btns), why);
    list.append(row);
  });
  paint();
  root.append(demoBox(title, sub, head, list, h('div', { class: 'row gap' }, btn('Start again', () => { clear(root); choiceGame(root, title, sub, items); }))));
}
/* the same game with one set of choices for every item */
function scoreGame(root, title, sub, items, choices) {
  choiceGame(root, title, sub, items.map((it) => ({ t: it.t, o: choices.map((c) => c.l), a: choices.findIndex((c) => c.v === it.a), w: it.w })));
}
/* a step-through controller: render(i) draws step i of n */
function stepper(n, render, opts) {
  opts = opts || {};
  let i = 0, timer = null;
  const count = h('span', { class: 'os-count' });
  const prev = btn('◀ Back', () => go(i - 1)), next = btn('Next ▶', () => go(i + 1), 'pri'), reset = btn('Reset', () => { stop(); go(0); });
  const play = btn('▶ Play', () => { if (timer) stop(); else { if (i >= n - 1) go(0); play.textContent = '❚❚ Pause'; timer = setInterval(() => { if (i >= n - 1) stop(); else go(i + 1); }, opts.ms || 1100); } });
  const end = btn('Show all', () => { stop(); go(n - 1); });
  function stop() { if (timer) clearInterval(timer); timer = null; play.textContent = '▶ Play'; }
  function go(k) { i = Math.max(0, Math.min(n - 1, k)); prev.disabled = i === 0; next.disabled = i === n - 1; count.textContent = `Step ${i + 1} of ${n}`; render(i); }
  const el = h('div', { class: 'row os-ctl' }, prev, next, play, end, reset, count);
  return { el, go, stop, get: () => i, setN(m) { n = m; go(Math.min(i, n - 1)); } };
}
/* a minimal binary heap keyed by [priority, order] */
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(p, o, v) { const a = this.a; a.push([p, o, v]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (Heap.lt(a[i], a[j])) { [a[i], a[j]] = [a[j], a[i]]; i = j; } else break; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && Heap.lt(a[l], a[m])) m = l; if (r < a.length && Heap.lt(a[r], a[m])) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; }
  static lt(x, y) { return x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]); }
}
const svgEl = (w, hh, label, kids, cls) => sv('svg', { viewBox: `0 0 ${w} ${hh}`, class: 'ai-svg ' + (cls || ''), role: 'img', 'aria-label': label }, kids);

/* ================= Topic 1: agents ================= */
DEMOS['vacuum'] = (root) => {
  /* AIMA figure 2.2: two squares, A and B. Simple reflex agent: if dirty suck, else move to the other square. */
  let loc = 'A', dirt = { A: true, B: true }, t = 0, score = 0, log = [], spawn = false;
  const world = h('div', { class: 'vac-world' }), table = h('div'), stats = h('div', { class: 'row tight' });
  const spawnSw = tsw('Dirt can reappear', false, (v) => { spawn = !!v; });
  function rule(p) { if (p[1] === 'Dirty') return 'Suck'; return p[0] === 'A' ? 'Right' : 'Left'; }
  function step() {
    const p = [loc, dirt[loc] ? 'Dirty' : 'Clean'], a = rule(p);
    if (a === 'Suck') dirt[loc] = false; else loc = a === 'Right' ? 'B' : 'A';
    t++; score += (dirt.A ? 0 : 1) + (dirt.B ? 0 : 1);
    if (spawn) ['A', 'B'].forEach((s) => { if (s !== loc && Math.random() < 0.25) dirt[s] = true; });
    log.push([t, `[${p[0]}, ${p[1]}]`, a, String(score)]);
    paint();
  }
  function paint() {
    put(world, ...['A', 'B'].map((s) => h('button', { type: 'button', class: 'vac-sq' + (dirt[s] ? ' dirty' : '') + (loc === s ? ' here' : ''), title: 'Click to add or remove dirt', onclick: () => { dirt[s] = !dirt[s]; paint(); } },
      h('b', null, s), h('span', { class: 'vac-dirt' }, dirt[s] ? 'dirt' : 'clean'), loc === s ? h('span', { class: 'vac-bot' }, '🤖') : null)));
    put(table, tableEl(['t', 'Percept [location, status]', 'Action', 'Performance so far'], log.slice(-6)));
    put(stats, kv('time steps', t), kv('performance', score), kv('rule', 'Dirty → Suck; A → Right; B → Left'));
  }
  root.append(demoBox('A simple reflex vacuum agent', 'The agent sees only its square and whether it is dirty. Its whole program is three condition–action rules. Performance: +1 for each clean square after every step. Click a square to add dirt.',
    world, h('div', { class: 'row' }, btn('Step ▶', step, 'pri'), btn('10 steps', () => { for (let i = 0; i < 10; i++) step(); }), btn('Reset', () => { loc = 'A'; dirt = { A: true, B: true }; t = 0; score = 0; log = []; paint(); }), spawnSw.el), stats, table));
  paint();
};
const kv = (k, v, cls) => h('span', { class: 'kv ' + (cls || '') }, h('small', null, k), h('b', null, String(v)));

DEMOS['ai-can-do'] = (root) => scoreGame(root, 'What can AI do today?', 'The quiz from the first lecture. Decide for each task, then read why.', [
  { t: 'Win against any human at chess?', a: 'y', w: 'Since Deep Blue (1997); today a phone app beats world champions.' },
  { t: 'Win against the best humans at Go?', a: 'y', w: 'AlphaGo beat Lee Sedol in 2016. The 2023 twist: an amateur beat a top Go program with an adversarial strategy it had never seen.' },
  { t: 'Play a decent game of tennis?', a: 'n', w: 'Robots can return a ball in the lab, but not play a real match.' },
  { t: 'Unload any dishwasher in any home?', a: 'n', w: 'Grasping unknown objects in unknown kitchens is still too hard.' },
  { t: 'Drive safely along the highway?', a: 'y', w: 'Highway driving is largely solved by driver-assist systems.' },
  { t: 'Drive safely along the streets of San Francisco?', a: 'p', w: 'Robotaxis operate there, but only in mapped areas and with remote help.' },
  { t: 'Buy a week’s worth of groceries on the web?', a: 'y', w: 'Online agents can fill a basket and check out.' },
  { t: 'Buy a week’s worth of groceries at a real market?', a: 'n', w: 'Moving through a crowded shop and picking items is beyond today’s robots.' },
  { t: 'Discover and prove a new mathematical theorem?', a: 'p', w: 'Programs have proved open conjectures and found new results with human help.' },
  { t: 'Perform a surgical operation?', a: 'p', w: 'Robots assist surgeons and do some steps on their own, under supervision.' },
  { t: 'Translate spoken Chinese into spoken English in real time?', a: 'y', w: 'Speech translation apps do this today.' },
  { t: 'Win an art competition?', a: 'y', w: 'An AI-generated image won a state fair art prize in 2022.' },
  { t: 'Write an intentionally funny story?', a: 'p', w: 'Language models write jokes (the slide shows one); whether they are funny is up to you.' },
  { t: 'Construct a building?', a: 'n', w: '3-D printing robots build walls, but not a whole building on their own.' }],
  [{ v: 'y', l: 'Yes' }, { v: 'p', l: 'Partly' }, { v: 'n', l: 'Not yet' }]);

DEMOS['agent-type'] = (root) => scoreGame(root, 'Which kind of agent is it?', 'Pick the simplest agent structure that can do the job.', [
  { t: 'A thermostat switches the heater on below 20 °C and off above 22 °C.', a: 'reflex', w: 'One condition–action rule on the current percept.' },
  { t: 'A robot vacuum remembers which rooms it has already cleaned, which it can no longer see.', a: 'model', w: 'It keeps internal state about the part of the world it cannot see now.' },
  { t: 'A route planner finds any sequence of roads from Arad to Bucharest.', a: 'goal', w: 'It asks “what if I take this road?” until a goal state is reached.' },
  { t: 'A ride app picks the route that trades off time, fuel and tolls best.', a: 'utility', w: 'Several goals are compared with a single utility (how happy the agent is).' },
  { t: 'A game bot plays thousands of matches and improves its own strategy.', a: 'learn', w: 'A critic gives feedback and the learning element changes the performance element.' },
  { t: 'Automatic doors open whenever the sensor detects motion.', a: 'reflex', w: 'No memory and no look-ahead.' },
  { t: 'A self-driving car tracks other cars hidden behind a truck.', a: 'model', w: 'It needs a model of how the world evolves to know where they are now.' }],
  [{ v: 'reflex', l: 'Simple reflex' }, { v: 'model', l: 'Model-based reflex' }, { v: 'goal', l: 'Goal-based' }, { v: 'utility', l: 'Utility-based' }, { v: 'learn', l: 'Learning' }]);

DEMOS['env-types'] = (root) => choiceGame(root, 'Properties of task environments', 'For each environment, choose the right property (AIMA figure 2.6).', [
  { t: 'Crossword puzzle: can the agent see the whole state?', o: ['Fully observable', 'Partially observable'], a: 0, w: 'The grid and clues are all visible.' },
  { t: 'Poker: can the agent see the whole state?', o: ['Fully observable', 'Partially observable'], a: 1, w: 'The other players’ cards are hidden.' },
  { t: 'Taxi driving: is the next state fully determined by the current state and the action?', o: ['Deterministic', 'Stochastic'], a: 1, w: 'Other drivers, tyres and weather make outcomes uncertain.' },
  { t: 'Chess: how many agents?', o: ['Single agent', 'Multi-agent'], a: 1, w: 'A competitive two-player game.' },
  { t: 'Image analysis of one photo: does each decision affect the next?', o: ['Episodic', 'Sequential'], a: 0, w: 'Each image is classified on its own.' },
  { t: 'Medical diagnosis over several visits: does each decision affect the next?', o: ['Episodic', 'Sequential'], a: 1, w: 'Tests and treatments change what is known and what happens later.' },
  { t: 'Chess with a clock: does the world change while the agent thinks?', o: ['Static', 'Semi-dynamic', 'Dynamic'], a: 1, w: 'The board does not change, but the score (time) does.' },
  { t: 'Taxi driving: are states and time discrete or continuous?', o: ['Discrete', 'Continuous'], a: 1, w: 'Speed, position and steering angle vary continuously.' },
  { t: 'A new video game whose rules the agent does not know yet:', o: ['Known environment', 'Unknown environment'], a: 1, w: 'The agent must learn what its actions do.' }]);

DEMOS['state-size'] = (root) => {
  /* Pac-Man state-space sizes from Lecture 2 */
  const ins = { pos: numInput(120, { min: 1 }), food: numInput(30, { min: 0, max: 60 }), gpos: numInput(12, { min: 1 }), ghosts: numInput(2, { min: 0, max: 6 }), face: numInput(4, { min: 1 }) };
  const out = h('div', { class: 'ai-out' });
  const big = (n) => n.toLocaleString('en-US');
  function paint() {
    const v = Object.fromEntries(Object.entries(ins).map(([k, el]) => [k, BigInt(Math.max(0, parseInt(el.value, 10) || 0))]));
    const world = v.pos * 2n ** v.food * v.gpos ** v.ghosts * v.face, path = v.pos, dots = v.pos * 2n ** v.food;
    put(out, tableEl(['Problem', 'What the state must hold', 'Number of states'], [
      ['World state', 'agent position, each dot eaten or not, every ghost position, facing', `${v.pos} × 2^${v.food} × ${v.gpos}^${v.ghosts} × ${v.face} = ${big(world)}`],
      ['Pathing', 'agent position only', big(path)],
      ['Eat all dots', 'agent position and one Boolean per dot', `${v.pos} × 2^${v.food} = ${big(dots)}`]]));
  }
  Object.values(ins).forEach((el) => el.addEventListener('input', paint));
  root.append(demoBox('How big is the state space?', 'A search state keeps only what the problem needs. Change the numbers and compare the three formulations.',
    h('div', { class: 'row' }, field('agent positions', ins.pos), field('food dots', ins.food), field('ghost positions', ins.gpos), field('ghosts', ins.ghosts), field('facing directions', ins.face)), out));
  paint();
};

/* ================= Topics 2–3: search on graphs ================= */
const ROMANIA = (() => {
  const P = { Arad: [91, 492], Bucharest: [400, 327], Craiova: [253, 288], Drobeta: [165, 299], Eforie: [562, 293], Fagaras: [305, 449], Giurgiu: [375, 270], Hirsova: [534, 350], Iasi: [473, 506], Lugoj: [165, 379],
    Mehadia: [168, 339], Neamt: [406, 537], Oradea: [131, 571], Pitesti: [320, 368], 'Rimnicu Vilcea': [233, 410], Sibiu: [207, 457], Timisoara: [94, 410], Urziceni: [456, 350], Vaslui: [509, 444], Zerind: [108, 531] };
  const pos = {}; Object.keys(P).forEach((k) => { pos[k] = [30 + (P[k][0] - 91) * 1.12, 26 + (571 - P[k][1]) * 1.12]; });
  const E = [['Arad', 'Zerind', 75], ['Arad', 'Sibiu', 140], ['Arad', 'Timisoara', 118], ['Zerind', 'Oradea', 71], ['Oradea', 'Sibiu', 151], ['Timisoara', 'Lugoj', 111], ['Lugoj', 'Mehadia', 70], ['Mehadia', 'Drobeta', 75],
    ['Drobeta', 'Craiova', 120], ['Craiova', 'Rimnicu Vilcea', 146], ['Craiova', 'Pitesti', 138], ['Sibiu', 'Fagaras', 99], ['Sibiu', 'Rimnicu Vilcea', 80], ['Rimnicu Vilcea', 'Pitesti', 97], ['Fagaras', 'Bucharest', 211],
    ['Pitesti', 'Bucharest', 101], ['Bucharest', 'Giurgiu', 90], ['Bucharest', 'Urziceni', 85], ['Urziceni', 'Hirsova', 98], ['Hirsova', 'Eforie', 86], ['Urziceni', 'Vaslui', 142], ['Vaslui', 'Iasi', 92], ['Iasi', 'Neamt', 87]];
  const hs = { Arad: 366, Bucharest: 0, Craiova: 160, Drobeta: 242, Eforie: 161, Fagaras: 176, Giurgiu: 77, Hirsova: 151, Iasi: 226, Lugoj: 244, Mehadia: 241, Neamt: 234, Oradea: 380, Pitesti: 100, 'Rimnicu Vilcea': 193,
    Sibiu: 253, Timisoara: 329, Urziceni: 80, Vaslui: 199, Zerind: 374 };
  return { title: 'Romania (AIMA figure 3.2)', w: 600, hh: 400, r: 15, pos, edges: E, directed: false, h: hs, hLabels: false, hName: 'straight-line distance to Bucharest (listed with each fringe entry)', start: 'Arad', goal: 'Bucharest', short: (s) => s[0] + (s === 'Rimnicu Vilcea' ? 'V' : s === 'Neamt' ? 'e' : '') };
})();
const SEARCH_GRAPHS = {
  romania: ROMANIA,
  cs188: { title: 'Lecture graph (S to G)', w: 520, hh: 330, r: 17, directed: true, start: 'S', goal: 'G',
    pos: { S: [40, 200], d: [140, 150], e: [180, 230], p: [110, 290], b: [200, 70], c: [300, 120], a: [300, 30], h: [280, 280], r: [300, 210], q: [210, 310], f: [400, 170], G: [480, 90] },
    edges: [['S', 'd', 3], ['S', 'e', 9], ['S', 'p', 1], ['d', 'b', 1], ['d', 'c', 8], ['d', 'e', 2], ['b', 'a', 2], ['c', 'a', 2], ['e', 'h', 8], ['e', 'r', 2], ['p', 'q', 15], ['h', 'p', 4], ['h', 'q', 4], ['r', 'f', 1], ['f', 'c', 3], ['f', 'G', 2]] },
  astar: { title: 'A* example (Teg Grenager)', w: 470, hh: 250, r: 18, directed: true, start: 'S', goal: 'G', hName: 'h',
    pos: { S: [40, 130], a: [140, 130], b: [230, 50], c: [330, 50], d: [260, 160], e: [180, 220], G: [400, 160] },
    edges: [['S', 'a', 1], ['a', 'b', 1], ['b', 'c', 1], ['a', 'd', 3], ['d', 'G', 2], ['a', 'e', 8], ['e', 'd', 1]], h: { S: 6, a: 5, b: 6, c: 7, d: 2, e: 1, G: 0 } },
  stop: { title: 'When should A* stop?', w: 380, hh: 220, r: 18, directed: true, start: 'S', goal: 'G', hName: 'h',
    pos: { S: [50, 110], A: [190, 40], B: [190, 180], G: [330, 110] }, edges: [['S', 'A', 2], ['S', 'B', 2], ['A', 'G', 2], ['B', 'G', 3]], h: { S: 3, A: 2, B: 1, G: 0 } },
  inadmissible: { title: 'An inadmissible heuristic', w: 380, hh: 200, r: 18, directed: true, start: 'S', goal: 'G', hName: 'h',
    pos: { S: [50, 140], A: [190, 50], G: [330, 140] }, edges: [['S', 'A', 1], ['A', 'G', 3], ['S', 'G', 5]], h: { S: 7, A: 6, G: 0 } },
  inconsistent: { title: 'Admissible but not consistent', w: 420, hh: 230, r: 18, directed: true, start: 'S', goal: 'G', hName: 'h',
    pos: { S: [50, 115], A: [160, 40], B: [160, 190], C: [270, 115], G: [380, 115] }, edges: [['S', 'A', 1], ['S', 'B', 1], ['A', 'C', 1], ['B', 'C', 2], ['C', 'G', 3]], h: { S: 2, A: 4, B: 1, C: 1, G: 0 } }
};
function succ(G, s) {
  const out = [];
  G.edges.forEach(([a, b, c]) => { if (a === s) out.push([b, c]); else if (!G.directed && b === s) out.push([a, c]); });
  return out.sort((x, y) => (x[0] < y[0] ? -1 : 1));
}
/* every algorithm records its steps: what was popped, the fringe after expanding it, and what is closed */
function graphSearch(G, algo, opts) {
  opts = opts || {};
  const hf = (s) => (G.h ? G.h[s] || 0 : 0), steps = [], graph = opts.graph !== false, LIM = 300;
  const pri = (n) => (algo === 'ucs' ? n.g : algo === 'greedy' ? hf(n.s) : algo === 'astar' ? n.g + hf(n.s) : 0);
  const snap = (arr) => arr.map((n) => ({ s: n.s, path: n.path, g: n.g, h: hf(n.s), f: n.g + hf(n.s) }));
  if (algo === 'ids') {
    for (let L = 0; L <= 12; L++) {
      const st = [{ s: G.start, path: [G.start], g: 0, d: 0 }];
      steps.push({ note: `Depth limit ${L}: start again from ${G.start}.`, fringe: snap(st), closed: [], limit: L });
      let cut = false;
      while (st.length) {
        const n = st.pop();
        if (n.s === G.goal) { steps.push({ pop: n, fringe: snap(st), closed: [], limit: L, goal: true, note: `Goal reached with depth limit ${L}.` }); return { steps, found: n }; }
        const kids = n.d < L ? succ(G, n.s).filter(([t]) => !n.path.includes(t)) : [];
        if (n.d >= L && succ(G, n.s).length) cut = true;
        for (let i = kids.length - 1; i >= 0; i--) st.push({ s: kids[i][0], path: n.path.concat(kids[i][0]), g: n.g + kids[i][1], d: n.d + 1 });
        steps.push({ pop: n, fringe: snap(st), closed: [], limit: L, note: n.d >= L ? `${n.s} is at the depth limit: not expanded.` : `Expand ${n.s}.` });
        if (steps.length > LIM) return { steps, found: null };
      }
      if (!cut) break;
    }
    return { steps, found: null };
  }
  let order = 0;
  const fringe = [], closed = new Set();
  const push = (n) => { n.o = order++; fringe.push(n); };
  const popNext = () => {
    if (algo === 'dfs') return fringe.pop();
    if (algo === 'bfs') return fringe.shift();
    let k = 0; fringe.forEach((n, i) => { const a = pri(n), b = pri(fringe[k]); if (a < b || (a === b && n.o < fringe[k].o)) k = i; });
    return fringe.splice(k, 1)[0];
  };
  push({ s: G.start, path: [G.start], g: 0 });
  steps.push({ note: `Start: the fringe holds only ${G.start}.`, fringe: snap(fringe), closed: [] });
  while (fringe.length && steps.length < LIM) {
    const n = popNext();
    if (graph && closed.has(n.s)) { steps.push({ pop: n, skip: true, fringe: snap(fringe), closed: [...closed], note: `${n.s} was already expanded: skip it (graph search).` }); continue; }
    if (n.s === G.goal) { steps.push({ pop: n, goal: true, fringe: snap(fringe), closed: [...closed], note: `Goal ${n.s} taken off the fringe: done. Path cost ${n.g}.` }); return { steps, found: n }; }
    if (graph) closed.add(n.s);
    let kids = succ(G, n.s);
    if (!graph) kids = kids.filter(([t]) => !n.path.includes(t));
    const add = kids.map(([t, c]) => ({ s: t, path: n.path.concat(t), g: n.g + c }));
    if (algo === 'dfs') add.reverse();
    add.forEach(push);
    steps.push({ pop: n, fringe: snap(fringe), closed: [...closed], note: `Expand ${n.s}: add ${add.length ? add.map((x) => x.s).join(', ') : 'nothing'} to the fringe.` });
  }
  return { steps, found: null };
}
function drawSearchGraph(G, st, final) {
  const kids = [], R = G.r || 16, onFringe = new Set((st.fringe || []).map((n) => n.s)), closed = new Set(st.closed || []);
  const cur = st.pop ? st.pop.s : null, path = final ? final.path : st.pop ? st.pop.path : [];
  const onPath = (a, b) => { for (let i = 1; i < path.length; i++) if ((path[i - 1] === a && path[i] === b) || (!G.directed && path[i - 1] === b && path[i] === a)) return true; return false; };
  G.edges.forEach(([a, b, c]) => {
    const p = G.pos[a], q = G.pos[b], u = D.unit(p, q);
    const p2 = [p[0] + u[0] * R, p[1] + u[1] * R], q2 = [q[0] - u[0] * (R + 1), q[1] - u[1] * (R + 1)];
    const hl = onPath(a, b);
    kids.push(D.line([p2, q2], { end: G.directed ? 'arrow' : null, cls: hl ? 'dg-acc dg-bold' : 'dg-thin' }));
    kids.push(D.T((p[0] + q[0]) / 2 + u[1] * 9, (p[1] + q[1]) / 2 - u[0] * 9, String(c), 'dg-s ai-cost'));
  });
  Object.entries(G.pos).forEach(([s, [x, y]]) => {
    let cls = 'gn';
    if (closed.has(s)) cls += ' gn-closed';
    if (onFringe.has(s)) cls += ' gn-fringe';
    if (path.includes(s)) cls += ' gn-path';
    if (s === cur) cls += ' gn-cur';
    if (s === G.goal) cls += ' gn-goal';
    if (s === G.start) cls += ' gn-start';
    const lab = G.short ? G.short(s) : s;
    kids.push(sv('g', { class: cls }, sv('circle', { cx: x, cy: y, r: R }), D.T(x, y, lab, 'dg-t'),
      G.short ? D.T(x, y + R + 10, s, 'dg-s ai-city') : null,
      G.h && G.hLabels !== false ? D.T(x + R + 4, y - R + 2, 'h=' + G.h[s], 'dg-s ai-h', 'start') : null,
      G.h ? sv('title', null, `${s}: h = ${G.h[s]}`) : null));
  });
  return svgEl(G.w, G.hh, G.title, kids, 'ai-graph');
}
const ALGOS = [{ v: 'bfs', l: 'BFS' }, { v: 'dfs', l: 'DFS' }, { v: 'ids', l: 'Iterative deepening' }, { v: 'ucs', l: 'Uniform cost' }, { v: 'greedy', l: 'Greedy' }, { v: 'astar', l: 'A*' }];
DEMOS['search'] = (root) => {
  const gid = root.getAttribute('data-graph') || 'romania';
  let G = SEARCH_GRAPHS[gid], algo = root.getAttribute('data-algo') || 'bfs', mode = root.getAttribute('data-mode') || 'graph';
  const only = (root.getAttribute('data-algos') || '').split(',').filter(Boolean);
  const choices = ALGOS.filter((a) => (!only.length || only.includes(a.v)) && (G.h || !['greedy', 'astar'].includes(a.v)));
  const pic = h('div', { class: 'ai-graph-box' }), info = h('div', { class: 'ai-side' }), note = h('p', { class: 'ai-note' });
  let run, st;
  const algoSeg = seg(choices, algo, (v) => { algo = v; rerun(); });
  const modeSeg = seg([{ v: 'graph', l: 'Graph search' }, { v: 'tree', l: 'Tree search' }], mode, (v) => { mode = v; rerun(); });
  const startSel = selectEl(Object.keys(G.pos).sort(), G.start, (v) => { G = Object.assign({}, G, { start: v }); rerun(); });
  function render(i) {
    const s = run.steps[i], last = i === run.steps.length - 1;
    put(pic, drawSearchGraph(G, s, last && run.found ? run.found : null));
    const pri = algo === 'ucs' ? (n) => n.g : algo === 'greedy' ? (n) => n.h : algo === 'astar' ? (n) => n.f : null;
    const fr = (s.fringe || []).slice();
    const order = algo === 'dfs' || algo === 'ids' ? fr.slice().reverse() : pri ? fr.slice().sort((a, b) => pri(a) - pri(b)) : fr;
    const label = algo === 'dfs' || algo === 'ids' ? 'Fringe (stack: top first)' : algo === 'bfs' ? 'Fringe (queue: front first)' : 'Fringe (priority queue: lowest first)';
    put(info, h('h4', null, label),
      h('ol', { class: 'ai-fringe' }, order.length ? order.slice(0, 12).map((n) => h('li', null, h('code', null, n.path.map((p) => (G.short ? G.short(p) : p)).join('→')),
        h('small', null, ` g=${n.g}` + (G.h ? ` h=${n.h} f=${n.f}` : '')))) : h('li', { class: 'muted' }, 'empty')),
      order.length > 12 ? h('p', { class: 'small muted' }, `… and ${order.length - 12} more`) : null,
      mode === 'graph' && algo !== 'ids' ? h('p', { class: 'small' }, h('b', null, 'Closed set: '), (s.closed || []).map((c) => (G.short ? G.short(c) : c)).join(', ') || '—') : null);
    note.textContent = s.note || '';
    if (last) note.append(h('b', null, run.found ? `  Result: ${run.found.path.join(' → ')} (cost ${run.found.g}).` : '  No solution found within the step limit.'));
  }
  const ctl = stepper(1, render);
  function rerun() {
    ctl.stop();
    run = graphSearch(G, algo, { graph: mode === 'graph' });
    ctl.setN(run.steps.length); ctl.go(0);
  }
  root.append(demoBox('Search, step by step', `${G.title}. Current node: filled; expanded: shaded; on the fringe: dashed ring; path so far: highlighted.` + (G.h ? ` Heuristic: ${G.hName || 'h'}.` : ''),
    h('div', { class: 'row' }, algoSeg.el, root.getAttribute('data-nomode') ? null : modeSeg.el, G === ROMANIA ? field('start city', startSel) : null),
    ctl.el, h('div', { class: 'ai-split' }, pic, info), note));
  rerun();
};

/* ---------- grid world: which cells does each algorithm expand? ---------- */
DEMOS['grid-search'] = (root) => {
  const W = 24, H = 13;
  let cells, S = [2, 6], T = [21, 6], algo = root.getAttribute('data-algo') || 'ucs', timer = null;
  const presets = {
    empty: () => [],
    maze: () => { const w = []; for (let y = 0; y < H; y++) { if (y !== 2) w.push([7, y]); if (y !== 10) w.push([15, y]); } for (let x = 9; x < 14; x++) w.push([x, 4]); return w; },
    water: () => { const w = []; for (let y = 0; y < H; y++) for (let x = 9; x < 15; x++) if (y > 2) w.push([x, y, 2]); return w; },
    trap: () => { const w = []; for (let y = 3; y < 10; y++) w.push([16, y]); for (let x = 12; x < 17; x++) { w.push([x, 3]); w.push([x, 9]); } return w; }
  };
  function load(p) { cells = range(H).map(() => range(W).map(() => 0)); presets[p]().forEach(([x, y, v]) => { cells[y][x] = v || 1; }); }
  load(root.getAttribute('data-preset') || 'empty');
  const board = h('div', { class: 'ai-grid', style: { gridTemplateColumns: `repeat(${W}, 1fr)` } }), stats = h('div', { class: 'row tight' });
  const cost = (x, y) => (cells[y][x] === 2 ? 4 : 1), hman = (x, y) => Math.abs(x - T[0]) + Math.abs(y - T[1]);
  function solve() {
    const key = (x, y) => y * W + x, seen = new Set(), order = [], par = new Map(), gBest = new Map();
    const heap = new Heap(); let o = 0; const stack = [], queue = [];
    const pri = (g, x, y) => (algo === 'ucs' ? g : algo === 'greedy' ? hman(x, y) : g + hman(x, y));
    const add = (x, y, g, p) => {
      if (algo === 'dfs') stack.push([x, y, g, p]); else if (algo === 'bfs') queue.push([x, y, g, p]); else heap.push(pri(g, x, y), o++, [x, y, g, p]);
    };
    add(S[0], S[1], 0, null); let qi = 0, found = null;
    for (;;) {
      let n;
      if (algo === 'dfs') n = stack.pop(); else if (algo === 'bfs') n = queue[qi++]; else n = heap.size ? heap.pop()[2] : undefined;
      if (!n) break;
      const [x, y, g, p] = n, k = key(x, y);
      if (seen.has(k)) continue;
      seen.add(k); par.set(k, p); gBest.set(k, g); order.push(k);
      if (x === T[0] && y === T[1]) { found = g; break; }
      const nb = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      (algo === 'dfs' ? nb.slice().reverse() : nb).forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || cells[ny][nx] === 1 || seen.has(key(nx, ny))) return;
        add(nx, ny, g + cost(nx, ny), k);
      });
    }
    const path = new Set(); if (found != null) { let k = key(T[0], T[1]); while (k != null) { path.add(k); k = par.get(k); } }
    return { order, path, cost: found };
  }
  function paint(res, upto) {
    const idx = new Map(res ? res.order.slice(0, upto).map((k, i) => [k, i]) : []);
    const done = res && upto >= res.order.length;
    clear(board);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, i = idx.get(k);
      let cls = 'gc' + (cells[y][x] === 1 ? ' wall' : cells[y][x] === 2 ? ' water' : '');
      if (i != null) cls += ' seen';
      if (done && res.path.has(k)) cls += ' path';
      if (x === S[0] && y === S[1]) cls += ' start';
      if (x === T[0] && y === T[1]) cls += ' goal';
      const el = h('button', { type: 'button', class: cls, 'aria-label': `cell ${x},${y}`, onclick: (ev) => { if ((x === S[0] && y === S[1]) || (x === T[0] && y === T[1])) return; cells[y][x] = ev.shiftKey ? (cells[y][x] === 2 ? 0 : 2) : (cells[y][x] ? 0 : 1); paint(); } });
      if (i != null) el.style.setProperty('--age', String(Math.min(1, i / Math.max(40, res.order.length))));
      board.append(el);
    }
    clear(stats);
    if (res) stats.append(kv('expanded', Math.min(upto, res.order.length)), kv('path cost', done ? (res.cost == null ? 'no path' : res.cost) : '…'));
  }
  function go() {
    if (timer) clearInterval(timer);
    const res = solve(); let k = 0;
    timer = setInterval(() => { k += Math.max(1, Math.round(res.order.length / 60)); paint(res, k); if (k >= res.order.length) { clearInterval(timer); timer = null; paint(res, res.order.length); } }, 30);
  }
  const algoSeg = seg([{ v: 'dfs', l: 'DFS' }, { v: 'bfs', l: 'BFS' }, { v: 'ucs', l: 'UCS' }, { v: 'greedy', l: 'Greedy' }, { v: 'astar', l: 'A*' }], algo, (v) => { algo = v; go(); });
  const pre = seg([{ v: 'empty', l: 'Empty' }, { v: 'maze', l: 'Maze' }, { v: 'water', l: 'Water' }, { v: 'trap', l: 'Dead end' }], root.getAttribute('data-preset') || 'empty', (v) => { load(v); go(); });
  root.append(demoBox('Search contours on a grid', 'Pac-Man style: S is the start, G the goal. Cells light up in the order they are expanded (darker = earlier). Water costs 4 to enter, other cells 1; the heuristic is Manhattan distance. Click a cell to add or remove a wall, Shift-click for water.',
    h('div', { class: 'row' }, algoSeg.el), h('div', { class: 'row' }, pre.el, btn('Run again', go, 'pri')), board, stats));
  go();
};

/* ---------- 8-puzzle: heuristics and how many nodes A* expands ---------- */
DEMOS['eight-puzzle'] = (root) => {
  const GOAL = '012345678';   /* AIMA layout: blank top-left, then 1..8 */
  let st = root.getAttribute('data-start') || '724506831';
  const board = h('div', { class: 'ai-puzzle' }), hs = h('div', { class: 'row tight' }), out = h('div', { class: 'ai-out' });
  const mis = (s) => { let n = 0; for (let i = 0; i < 9; i++) if (s[i] !== '0' && s[i] !== GOAL[i]) n++; return n; };
  const man = (s) => { let d = 0; for (let i = 0; i < 9; i++) { const v = +s[i]; if (!v) continue; const g = GOAL.indexOf(s[i]); d += Math.abs((i % 3) - (g % 3)) + Math.abs(((i / 3) | 0) - ((g / 3) | 0)); } return d; };
  const nbrs = (s) => { const z = s.indexOf('0'), r = (z / 3) | 0, c = z % 3, out2 = []; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => { const nr = r + dr, nc = c + dc; if (nr < 0 || nr > 2 || nc < 0 || nc > 2) return; const j = nr * 3 + nc, a = s.split(''); [a[z], a[j]] = [a[j], a[z]]; out2.push(a.join('')); }); return out2; };
  function astar(s0, hf, cap) {
    const heap = new Heap(), g = new Map([[s0, 0]]), closed = new Set(); let o = 0, exp = 0;
    heap.push(hf(s0), o++, s0);
    while (heap.size) {
      const [, , s] = heap.pop(); if (closed.has(s)) continue;
      if (s === GOAL) return { cost: g.get(s), exp };
      closed.add(s); exp++; if (exp > cap) return { cost: null, exp };
      const gs = g.get(s) + 1;
      nbrs(s).forEach((t) => { if (closed.has(t)) return; if (!g.has(t) || gs < g.get(t)) { g.set(t, gs); heap.push(gs + hf(t), o++, t); } });
    }
    return { cost: null, exp };
  }
  const solvable = (s) => { const a = s.replace('0', '').split('').map(Number); let inv = 0; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (a[i] > a[j]) inv++; return inv % 2 === 0; };
  function paint() {
    put(board, ...st.split('').map((v, i) => h('button', { type: 'button', class: 'pz' + (v === '0' ? ' blank' : '') + (v !== '0' && v === GOAL[i] ? ' home' : ''), 'aria-label': v === '0' ? 'blank' : 'tile ' + v,
      onclick: () => { const t = nbrs(st).find((x) => x[i] === '0'); if (t) { st = t; paint(); clear(out); } } }, v === '0' ? '' : v)));
    put(hs, kv('h₁ misplaced tiles', mis(st)), kv('h₂ total Manhattan distance', man(st)), kv('goal', 'blank, 1 … 8'));
  }
  function solve() {
    clear(out);
    if (!solvable(st)) { out.append(h('p', { class: 'bad' }, 'This arrangement cannot reach the goal (odd number of inversions).')); return; }
    const rows = [['UCS (h = 0)', () => 0, 120000], ['A* with h₁ misplaced', mis, 120000], ['A* with h₂ Manhattan', man, 120000]].map(([n, f, cap]) => {
      const r = astar(st, f, cap); return [n, r.cost == null ? `more than ${cap.toLocaleString()}` : r.exp.toLocaleString(), r.cost == null ? '—' : String(r.cost)];
    });
    out.append(tableEl(['Search', 'Nodes expanded', 'Moves in solution'], rows), h('p', { class: 'small muted' }, 'All three find the same optimal number of moves; the better heuristic expands far fewer nodes.'));
  }
  root.append(demoBox('8-puzzle: comparing heuristics', 'Click a tile next to the blank to slide it. Both heuristics are admissible; h₂ dominates h₁ (h₂ ≥ h₁ everywhere). Press Solve to count the nodes A* expands with each.',
    h('div', { class: 'ai-pz-wrap' }, board, h('div', null, hs, h('div', { class: 'row' }, btn('Solve', solve, 'pri'),
      btn('Shuffle 12 moves', () => { for (let k = 0; k < 12; k++) st = pick(nbrs(st)); paint(); clear(out); }),
      btn('Shuffle 24 moves', () => { for (let k = 0; k < 24; k++) st = pick(nbrs(st)); paint(); clear(out); }),
      btn('Book start', () => { st = '724506831'; paint(); clear(out); })), out))));
  paint();
};
