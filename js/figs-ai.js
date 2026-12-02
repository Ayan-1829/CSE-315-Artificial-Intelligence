/* ===================== figs-ai.js : static figures (FIGS[id]) for the ten topics ===================== */
/* Each FIGS[id]() returns an SVG drawn with diagram.js, so every figure follows light and dark mode. */
const FIGS = {};
const L = D.line, R = D.rect, C = D.circle, TX = D.T;
const arrow = (pts, o) => L(pts, Object.assign({ end: 'arrow' }, o || {}));

/* ---------- Topic 1 ---------- */
FIGS['four-approaches'] = () => D.svg(560, 280, 'Four approaches to AI', [
  TX(200, 22, 'like humans', 'dg-b'), TX(420, 22, 'rationally', 'dg-b'),
  TX(54, 95, 'Think', 'dg-b'), TX(54, 205, 'Act', 'dg-b'),
  R(100, 40, 200, 110, 'Cognitive modelling\n“think like people”\n(cognitive science)', { cls: 'dg-fill3', tcls: 'dg-t2' }),
  R(320, 40, 200, 110, 'Laws of thought\n“think rationally”\n(logic)', { cls: 'dg-fill3', tcls: 'dg-t2' }),
  R(100, 160, 200, 110, 'Turing test\n“act like people”', { cls: 'dg-fill3', tcls: 'dg-t2' }),
  R(320, 160, 200, 110, 'Rational agent\n“act rationally”\nthis course', { cls: 'dg-fill1 dg-bold', tcls: 'dg-t' })]);

FIGS['agent-env'] = () => D.svg(560, 250, 'An agent interacts with its environment through sensors and actuators', [
  R(30, 30, 230, 190, null, { cls: 'dg-fill1' }), TX(145, 50, 'Agent', 'dg-b'),
  R(60, 72, 170, 40, 'Sensors', { cls: 'dg-fill3' }), R(110, 124, 70, 36, '?', { cls: 'dg-fill2' }), R(60, 170, 170, 40, 'Actuators', { cls: 'dg-fill3' }),
  arrow([[145, 112], [145, 124]]), arrow([[145, 160], [145, 170]]),
  R(380, 30, 150, 190, 'Environment', { cls: 'dg-fill3' }),
  arrow([[380, 92], [230, 92]], { cls: 'dg-acc' }), TX(305, 80, 'percepts', 'dg-s'),
  arrow([[230, 190], [380, 190]], { cls: 'dg-acc' }), TX(305, 178, 'actions', 'dg-s')]);

function agentFig(kind) {
  /* the labels on the percept and action arrows sit in the gap between the two boxes, clear of both borders */
  const k = [R(20, 20, 330, 300, null, { cls: 'dg-fill1' }), TX(185, 38, 'Agent', 'dg-b'), R(410, 20, 140, 300, 'Environment', { cls: 'dg-fill3' })];
  const box = (y, t, cls) => R(162, y, 166, 34, t, { cls: cls || 'dg-fill3', tcls: 'dg-t2' });
  k.push(box(54, 'Sensors'), box(282, 'Actuators'));
  k.push(arrow([[410, 71], [328, 71]], { cls: 'dg-acc' }), TX(380, 60, 'percepts', 'dg-s'), arrow([[328, 299], [410, 299]], { cls: 'dg-acc' }), TX(380, 288, 'actions', 'dg-s'));
  const left = (y, t) => R(32, y, 120, 40, t, { cls: 'dg-fill2', tcls: 'dg-t2' });
  let mid;
  if (kind === 'reflex') { mid = [box(118, 'What the world\nis like now', 'dg-box'), box(200, 'What action I\nshould do now', 'dg-box'), left(200, 'Condition–action\nrules')]; }
  else if (kind === 'model') { mid = [box(118, 'What the world\nis like now', 'dg-box'), box(200, 'What action I\nshould do now', 'dg-box'), left(70, 'State'), left(118, 'How the world\nevolves'), left(166, 'What my\nactions do'), left(214, 'Condition–action\nrules')]; }
  else if (kind === 'goal' || kind === 'utility') {
    mid = [box(100, 'What the world\nis like now', 'dg-box'), box(150, 'What it will be like\nif I do action A', 'dg-box'), kind === 'utility' ? box(200, 'How happy I will be\nin such a state', 'dg-box') : null, box(kind === 'utility' ? 245 : 210, 'What action I\nshould do now', 'dg-box'),
      left(70, 'State'), left(118, 'How the world\nevolves'), left(166, 'What my\nactions do'), left(214, kind === 'utility' ? 'Utility' : 'Goals')].filter(Boolean);
  }
  k.push(...mid);
  const ys = mid.filter((n) => n.querySelector('rect').getAttribute('x') === '162').map((n) => +n.querySelector('rect').getAttribute('y')).sort((a, b) => a - b);
  let prev = 88; ys.forEach((y) => { k.push(arrow([[245, prev], [245, y]])); prev = y + 34; }); k.push(arrow([[245, prev], [245, 282]]));
  /* the knowledge boxes on the left feed the decision boxes */
  const feed = { reflex: [[220, 217]], model: [[90, 135], [138, 135], [186, 135], [234, 217]],
    goal: [[90, 117], [138, 167], [186, 167], [234, 227]], utility: [[90, 117], [138, 167], [186, 167], [234, 217]] }[kind];
  feed.forEach(([ly, my]) => k.push(arrow([[152, ly], [162, my]], { cls: 'dg-thin' })));
  return D.svg(560, 340, kind + ' agent', k);
}
FIGS['agent-reflex'] = () => agentFig('reflex');
FIGS['agent-model'] = () => agentFig('model');
FIGS['agent-goal'] = () => agentFig('goal');
FIGS['agent-utility'] = () => agentFig('utility');
FIGS['agent-learning'] = () => D.svg(560, 320, 'A learning agent', [
  R(20, 20, 340, 280, null, { cls: 'dg-fill1' }), R(420, 20, 120, 280, 'Environment', { cls: 'dg-fill3' }),
  R(150, 36, 120, 38, 'Critic', { cls: 'dg-fill2' }), TX(80, 55, 'performance\nstandard', 'dg-s'), arrow([[120, 55], [150, 55]]),
  R(40, 126, 130, 44, 'Learning\nelement', { cls: 'dg-box' }), R(210, 126, 135, 44, 'Performance\nelement', { cls: 'dg-box' }), R(40, 220, 130, 44, 'Problem\ngenerator', { cls: 'dg-box' }),
  arrow([[190, 74], [110, 126]]), TX(108, 92, 'feedback', 'dg-s'), arrow([[170, 140], [210, 140]]), TX(190, 122, 'changes', 'dg-s'), arrow([[210, 158], [170, 158]]), TX(190, 180, 'knowledge', 'dg-s'),
  arrow([[105, 170], [105, 220]]), TX(150, 200, 'learning goals', 'dg-s'), arrow([[170, 242], [278, 242], [278, 170]]),
  arrow([[420, 55], [270, 55]], { cls: 'dg-acc' }), TX(390, 44, 'percepts', 'dg-s'),
  arrow([[345, 148], [420, 148]], { cls: 'dg-acc' }), TX(390, 137, 'actions', 'dg-s')]);

FIGS['ai-timeline'] = () => {
  const ev = [[1943, 'McCulloch & Pitts:\nneurons as circuits'], [1950, 'Turing test'], [1956, 'Dartmouth:\n“Artificial Intelligence”'], [1980, 'Expert systems boom'], [1988, '“AI winter”'],
    [1997, 'Deep Blue beats\nKasparov'], [2012, 'AlexNet wins\nImageNet'], [2016, 'AlphaGo beats\nLee Sedol'], [2017, 'Transformer'], [2022, 'ChatGPT']];
  const X = (y) => 30 + (y - 1940) * (620 / 85), k = [L([[20, 130], [670, 130]], { cls: 'dg-strong' })];
  ev.forEach(([y, t], i) => { const up = i % 2 === 0, x = X(y); k.push(C(x, 130, 6, null, { cls: 'dg-fill1' }), L([[x, 130], [x, up ? 92 : 168]], { cls: 'dg-thin' }), TX(x, up ? 70 : 190, t, 'dg-s'), TX(x, up ? 108 : 150, String(y), 'dg-b')); });
  [['logic', 1950, 1970], ['knowledge', 1970, 1990], ['statistics', 1990, 2010], ['deep learning, LLMs', 2010, 2025]].forEach(([t, a, b], i) => k.push(R(X(a), 216, X(b) - X(a) - 4, 26, t, { cls: i % 2 ? 'dg-fill2' : 'dg-fill1', tcls: 'dg-t2' })));
  return D.svg(690, 250, 'A short history of AI', k);
};

/* ---------- Topics 2–3 ---------- */
FIGS['romania'] = () => drawSearchGraph(ROMANIA, { fringe: [], closed: [] });
FIGS['cs188-graph'] = () => drawSearchGraph(SEARCH_GRAPHS.cs188, { fringe: [], closed: [] });
FIGS['astar-graph'] = () => drawSearchGraph(SEARCH_GRAPHS.astar, { fringe: [], closed: [] });
FIGS['tiers'] = () => {
  const k = [];
  [[1, '1 node'], [3, 'b nodes'], [9, 'b² nodes']].forEach(([n, t], d) => { const y = 30 + d * 60; for (let i = 0; i < n; i++) k.push(C(250 + (i - (n - 1) / 2) * (360 / Math.max(n, 3)), y, 9, null, { cls: 'dg-fill1' })); k.push(TX(500, y, t, 'dg-s', 'start')); });
  k.push(TX(250, 205, '⋮', 'dg-b'), L([[90, 250], [410, 250]], { cls: 'dg-strong' }), TX(500, 250, 'bᵐ nodes', 'dg-s', 'start'), L([[40, 30], [40, 250]], { start: 'arrow', end: 'arrow', cls: 'dg-thin' }), TX(28, 140, 'm tiers', 'dg-s', 'end'));
  return D.svg(600, 270, 'Search tree tiers', k);
};
FIGS['romania-tree'] = () => {
  const k = [], n = (x, y, t, cls) => k.push(R(x - 44, y - 15, 88, 30, t, { cls: cls || 'dg-fill3', tcls: 'dg-t2' }));
  n(300, 25, 'Arad', 'dg-fill1');
  [['Sibiu', 120], ['Timisoara', 300], ['Zerind', 480]].forEach(([t, x]) => { k.push(L([[300, 40], [x, 75]], { cls: 'dg-thin' })); n(x, 90, t, t === 'Sibiu' ? 'dg-fill1' : 'dg-fill3'); });
  [['Arad', 30], ['Fagaras', 95], ['Oradea', 160], ['Rimnicu V.', 225]].forEach(([t, x]) => { k.push(L([[120, 105], [x, 140]], { cls: 'dg-thin' })); n(x, 155, t, t === 'Arad' ? 'dg-fill2' : 'dg-fill3'); });
  k.push(TX(300, 200, 'Expanding Sibiu adds Arad again: the tree repeats states that the graph has only once.', 'dg-s'));
  return D.svg(560, 215, 'Part of the Romania search tree', k);
};
FIGS['contours'] = () => {
  const k = [], S = [120, 130], G = [470, 130];
  [40, 80, 120].forEach((r, i) => k.push(sv('circle', { cx: S[0], cy: S[1], r, class: 'dg-outline' }), TX(S[0], S[1] - r - 6, `c ≤ ${i + 1}`, 'dg-s')));
  [[70, 40], [140, 70], [210, 95]].forEach(([rx, ry], i) => k.push(sv('ellipse', { cx: 300 + i * 30 - 20, cy: 130, rx: rx + 60, ry, class: 'dg-outline dg-acc' })));
  k.push(C(S[0], S[1], 10, 'S', { cls: 'dg-fill1' }), C(G[0], G[1], 10, 'G', { cls: 'dg-fill2' }), TX(120, 262, 'UCS: circles of equal cost around the start', 'dg-s'), TX(400, 262, 'A*: contours stretched toward the goal', 'dg-s'));
  return D.svg(580, 275, 'Search contours', k);
};
FIGS['pancake'] = () => {
  const k = [], stack = (x, y, ws, lab) => { ws.forEach((w, i) => k.push(R(x - w * 9, y + i * 14, w * 18, 11, null, { cls: 'dg-fill2', rx: 5 }))); k.push(TX(x, y + ws.length * 14 + 12, lab, 'dg-s')); };
  stack(70, 30, [2, 4, 1, 3], 'start'); k.push(arrow([[120, 55], [170, 55]]), TX(145, 45, 'flip 4 (cost 4)', 'dg-s'));
  stack(230, 30, [3, 1, 4, 2], ''); k.push(arrow([[280, 55], [330, 55]]), TX(305, 45, '…', 'dg-s'));
  stack(400, 30, [1, 2, 3, 4], 'goal: sorted');
  return D.svg(480, 110, 'Pancake problem', k);
};

/* ---------- Topic 4 ---------- */
FIGS['australia'] = () => {
  const k = [];
  AUS.vars.forEach((v) => k.push(sv('polygon', { points: AUS.shape[v], class: 'csp-reg' })));
  AUS.vars.forEach((v) => k.push(TX(AUS.at[v][0], AUS.at[v][1], v, 'dg-t')));
  const off = 420, at = { WA: [40, 150], NT: [130, 70], SA: [150, 170], Q: [240, 90], NSW: [255, 190], V: [180, 260], T: [270, 290] };
  /* edges stop at the circle's rim, so they never run through the region names */
  AUS.edges.forEach(([a, b]) => { const p = [off + at[a][0], at[a][1]], q = [off + at[b][0], at[b][1]], u = D.unit(p, q);
    k.push(L([[p[0] + u[0] * 22, p[1] + u[1] * 22], [q[0] - u[0] * 22, q[1] - u[1] * 22]], { cls: 'dg-strong' })); });
  Object.entries(at).forEach(([v, [x, y]]) => k.push(C(off + x, y, 22, v, { cls: 'dg-fill1' })));
  k.push(TX(200, 340, 'regions', 'dg-s'), TX(off + 150, 340, 'constraint graph: an edge joins regions that must differ', 'dg-s'));
  const svg = D.svg(740, 350, 'Map of Australia and its constraint graph', k); svg.classList.add('ai-csp'); return svg;
};
FIGS['ga-cycle'] = () => {
  const k = [], box = (x, y, t, cls) => k.push(R(x, y, 150, 40, t, { cls: cls || 'dg-fill3', tcls: 'dg-t2' }));
  box(20, 20, 'Initialize population\n(T = 0)', 'dg-fill1'); box(20, 90, 'Evaluate fitness'); box(240, 90, 'Optimum found?', 'dg-fill2'); box(460, 90, 'Stop', 'dg-fill1');
  box(240, 170, 'Selection'); box(240, 230, 'Crossover'); box(240, 290, 'Mutation'); box(20, 290, 'T = T + 1');
  k.push(arrow([[95, 60], [95, 90]]), arrow([[170, 110], [240, 110]]), arrow([[390, 110], [460, 110]]), TX(425, 100, 'yes', 'dg-s'), arrow([[315, 130], [315, 170]]), TX(330, 150, 'no', 'dg-s', 'start'),
    arrow([[315, 210], [315, 230]]), arrow([[315, 270], [315, 290]]), arrow([[240, 310], [170, 310]]), arrow([[95, 290], [95, 130]]));
  return D.svg(630, 345, 'The genetic algorithm cycle', k);
};

/* ---------- Topic 6 ---------- */
FIGS['game-types'] = () => D.svg(560, 150, 'Axes for classifying games', [
  ...[['deterministic', 'stochastic'], ['one player', 'two or more'], ['zero-sum', 'general-sum'], ['perfect information', 'hidden information']].map(([a, b], i) => [R(20, 10 + i * 34, 220, 28, a, { cls: 'dg-fill1', tcls: 'dg-t2' }), TX(280, 24 + i * 34, 'or', 'dg-s'), R(320, 10 + i * 34, 220, 28, b, { cls: 'dg-fill3', tcls: 'dg-t2' })]).flat()]);

/* ---------- Topic 7 ---------- */
FIGS['bn-train'] = () => bnPicture(BN_TRAIN, {}, null);
FIGS['bn-alarm'] = () => bnPicture(BN_ALARM, {}, null);
FIGS['markov-chain'] = () => D.svg(460, 200, 'Two-state Markov chain', [
  C(120, 100, 44, 'Sunny', { cls: 'dg-fill2' }), C(340, 100, 44, 'Rainy', { cls: 'dg-fill1' }),
  sv('path', { d: 'M160 80 Q230 40 300 80', class: 'dg-ln' }), D.head('arrow', [300, 80], D.unit([270, 60], [300, 80]), ''), TX(230, 46, '0.2', 'dg-b'),
  sv('path', { d: 'M300 122 Q230 162 160 122', class: 'dg-ln' }), D.head('arrow', [160, 122], D.unit([190, 142], [160, 122]), ''), TX(230, 160, '0.3', 'dg-b'),
  sv('path', { d: 'M90 66 C60 10 160 10 132 58', class: 'dg-ln' }), TX(110, 16, '0.8', 'dg-b'), sv('path', { d: 'M310 66 C280 10 380 10 352 58', class: 'dg-ln' }), TX(330, 16, '0.7', 'dg-b')]);
FIGS['hmm-chain'] = () => {
  const k = [];
  for (let t = 0; t < 5; t++) { const x = 60 + t * 100; k.push(C(x, 50, 24, `X${t}`, { cls: 'dg-fill1' }), C(x, 150, 24, `E${t}`, { cls: 'dg-fill3' }), arrow([[x, 74], [x, 126]])); if (t < 4) k.push(arrow([[x + 24, 50], [x + 76, 50]])); }
  k.push(TX(520, 50, 'hidden states', 'dg-s', 'start'), TX(520, 150, 'observations', 'dg-s', 'start'));
  return D.svg(620, 190, 'Hidden Markov model', k);
};

/* ---------- Topic 8 ---------- */
FIGS['fuzzy-pipeline'] = () => {
  const k = [], st = ['Crisp input', 'Fuzzification', 'Rule evaluation', 'Aggregation', 'Defuzzification', 'Crisp output'];
  st.forEach((t, i) => { k.push(R(10 + i * 112, 30, 100, 46, t, { cls: i === 0 || i === 5 ? 'dg-fill2' : 'dg-fill1', tcls: 'dg-t2' })); if (i < 5) k.push(arrow([[110 + i * 112, 53], [122 + i * 112, 53]])); });
  k.push(TX(340, 100, 'e.g. 18 °C → μ(Cold) = 0.8, μ(Warm) = 0.2 → High 0.8, Low 0.2 → combined shape → heater 76 %', 'dg-s'));
  return D.svg(690, 112, 'Mamdani fuzzy inference', k);
};

/* ---------- Topic 9 ---------- */
FIGS['rl-loop'] = () => D.svg(480, 220, 'The reinforcement learning loop', [
  R(170, 20, 140, 50, 'Agent', { cls: 'dg-fill1' }), R(150, 150, 180, 50, 'Environment', { cls: 'dg-fill3' }),
  L([[310, 45], [400, 45], [400, 175], [330, 175]], { end: 'arrow', cls: 'dg-acc' }), TX(412, 110, 'action a', 'dg-s', 'start'),
  L([[150, 165], [70, 165], [70, 45], [170, 45]], { end: 'arrow' }), TX(80, 100, 'state s', 'dg-s', 'start'),
  L([[150, 185], [40, 185], [40, 60], [170, 60]], { end: 'arrow', dash: true }), TX(28, 140, 'reward r', 'dg-s', 'end')]);
FIGS['mdp3'] = () => D.svg(560, 260, 'A three-state MDP', [
  C(80, 130, 32, 'S0', { cls: 'dg-fill1' }), C(280, 130, 32, 'S1', { cls: 'dg-fill1' }), C(480, 130, 32, 'S2', { cls: 'dg-fill2' }), TX(480, 178, 'terminal', 'dg-s'),
  sv('path', { d: 'M108 114 Q180 80 252 114', class: 'dg-ln' }), D.head('arrow', [252, 114], D.unit([220, 96], [252, 114]), ''), TX(180, 82, 'L: 1.0, −1', 'dg-s'),
  sv('path', { d: 'M252 146 Q180 180 108 146', class: 'dg-ln' }), D.head('arrow', [108, 146], D.unit([140, 166], [108, 146]), ''), TX(180, 186, 'L: 0.8, −1', 'dg-s'),
  sv('path', { d: 'M90 100 Q280 0 466 102', class: 'dg-ln dg-acc' }), D.head('arrow', [466, 102], D.unit([430, 80], [466, 102]), 'dg-acc'), TX(280, 40, 'R: 1.0, +10', 'dg-s'),
  arrow([[312, 124], [448, 124]], { cls: 'dg-acc' }), TX(380, 114, 'R: 0.9, +8', 'dg-s'), sv('path', { d: 'M300 160 Q380 215 460 156', class: 'dg-ln' }), D.head('arrow', [460, 156], D.unit([430, 180], [460, 156]), ''), TX(380, 214, 'L: 0.2, +5', 'dg-s'),
  sv('path', { d: 'M262 104 C230 40 330 40 298 104', class: 'dg-ln' }), TX(280, 56, 'R: 0.1, −2', 'dg-s'), TX(280, 250, 'γ = 0.9', 'dg-b')]);

/* ---------- Topic 10 ---------- */
FIGS['ethics-pillars'] = () => D.svg(640, 180, 'Four principles of AI ethics', [
  R(20, 20, 600, 34, 'Trustworthy AI', { cls: 'dg-fill1' }),
  ...['Fairness', 'Transparency', 'Accountability', 'Privacy'].map((t, i) => R(30 + i * 150, 70, 130, 70, t, { cls: 'dg-fill3' })),
  R(20, 150, 600, 22, null, { cls: 'dg-fill2' })]);
FIGS['alignment-levels'] = () => D.svg(560, 200, 'Levels of alignment', [
  R(40, 20, 480, 48, 'Intent alignment: follow what the designers meant', { cls: 'dg-fill3', tcls: 'dg-t2' }),
  R(80, 76, 400, 48, 'Goal alignment: pursue goals that match ours', { cls: 'dg-fill1', tcls: 'dg-t2' }),
  R(120, 132, 320, 48, 'Value alignment: share deep moral values', { cls: 'dg-fill2', tcls: 'dg-t2' })]);
