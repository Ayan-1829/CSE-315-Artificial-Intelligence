/* ===================== demos-a.js : shared helpers, Topic 1 (agents) and Topics 2–3 (search) ===================== */
/* Mounted by page.js on <div data-demo="id">. The helpers at the top are used by demos-b.js and demos-c.js too. */
const DEMOS = {};
function demoBox(title, sub, ...kids) { return h('div', { class: 'demo' }, h('h3', null, title), sub ? h('p', { class: 'sub' }, sub) : null, ...kids); }
const btn = (label, onclick, cls) => h('button', { type: 'button', class: 'btn sm' + (cls ? ' ' + cls : ''), onclick }, label);
/* clear an element and append children, skipping null and false (the DOM's own append() would print them) */
function put(el, ...kids) { clear(el); kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c); }); return el; }
const fx = (x, d = 3) => (Math.round(x * 10 ** d) / 10 ** d).toString();
/* a quiz game where each item has its own choices: items = [{t, o:[...], a, w}].
   One question at a time (no scrolling through a long list): answer, read why, then go on; a score at the end. */
function choiceGame(root, title, sub, items) {
  let k = 0, score = 0; const res = [];
  const head = h('div', { class: 'qhead' }), dots = h('div', { class: 'gq-dots' }), card = h('div', { class: 'game gq-card' });
  function paintHead() {
    put(head, h('span', null, k < items.length ? `Question ${k + 1} of ${items.length}` : 'Finished'), h('span', null, `Score ${score}`));
    put(dots, items.map((_, i) => h('i', { class: i < res.length ? (res[i] ? 'ok' : 'no') : i === k ? 'cur' : '' })));
  }
  function paint() {
    paintHead();
    if (k >= items.length) {
      put(card, h('div', { class: 'gm-win' }, h('b', null, `You scored ${score} of ${items.length}.`), ' ',
        score === items.length ? 'Perfect!' : score >= items.length * 0.7 ? 'Well done.' : 'Read the explanations and try again.', ' ',
        btn('Play again', () => { k = 0; score = 0; res.length = 0; paint(); }, 'pri')));
      return;
    }
    const it = items[k], why = h('div', { class: 'gwhy' });
    const btns = it.o.map((c, ci) => h('button', { type: 'button', class: 'btn sm', onclick: () => {
      if (res.length > k) return;
      const ok = ci === it.a; res.push(ok); if (ok) score++;
      btns.forEach((b2, i) => { b2.disabled = true; if (i === it.a) b2.classList.add('right'); else if (i === ci) b2.classList.add('wrong'); });
      put(why, h('p', { class: 'gq-why' }, h('b', null, ok ? 'Correct. ' : 'Not quite: ' + it.o[it.a] + '. '), it.w || ''),
        h('div', { class: 'gq-next' }, btn(k + 1 < items.length ? 'Next question ▶' : 'See your score ▶', () => { k++; paint(); }, 'pri')));
      paintHead();
    } }, c));
    put(card, h('div', { class: 'grow' }, h('div', { class: 'gq' }, it.t), h('div', { class: 'row tight' }, btns), why));
  }
  root.append(demoBox(title, sub, head, dots, card));
  paint();
}
/* the same game with one set of choices for every item */
function scoreGame(root, title, sub, items, choices) {
  choiceGame(root, title, sub, items.map((it) => ({ t: it.t, o: choices.map((c) => c.l), a: choices.findIndex((c) => c.v === it.a), w: it.w })));
}
/* shuffle the choices of a question (keeping track of the right one); items listed in keep stay at the end */
function shuffleQ(o, a, keepLast) {
  const idx = o.map((_, k) => k), tail = keepLast ? idx.splice(o.length - keepLast) : [];
  for (let k = idx.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [idx[k], idx[j]] = [idx[j], idx[k]]; }
  const ord = idx.concat(tail); return { o: ord.map((k) => o[k]), a: ord.indexOf(a) };
}
/* a step-through controller: render(i) draws step i of n.
   opts.quiz(i) may return a prediction question about the move from step i to i + 1:
   { q, o: [labels], a: index of the right one, why }. Then a "Predict" switch turns the tool into a game:
   Next first asks the question, scores the answer, explains it, and only then moves on. */
function stepper(n, render, opts) {
  opts = opts || {};
  let i = 0, timer = null, quizOn = false, asking = false;
  const sc = { right: 0, tries: 0, streak: 0, best: 0 }, answered = new Map();
  const count = h('span', { class: 'os-count' });
  const prev = btn('◀ Back', () => go(i - 1)), next = btn('Next ▶', () => forward(), 'pri'), reset = btn('Reset', () => { stop(); go(0); });
  const play = btn('▶ Play', () => { if (timer) stop(); else { if (i >= n - 1) go(0); play.textContent = '❚❚ Pause'; timer = setInterval(() => { if (i >= n - 1) stop(); else go(i + 1); }, opts.ms || 1100); } });
  const end = btn('Show all', () => { stop(); go(n - 1); });
  const qbox = h('div', { class: 'pq', hidden: true }), qscore = h('span', { class: 'pq-score' });
  function stop() { if (timer) clearInterval(timer); timer = null; play.textContent = '▶ Play'; }
  function paintScore() {
    put(qscore, quizOn ? [h('b', null, `${sc.right} / ${sc.tries}`), ' correct', sc.streak > 1 ? h('span', { class: 'pq-streak' }, `🔥 ${sc.streak} in a row`) : null] : null);
  }
  function forward() { go(i + 1); }
  /* in predict mode the question for the current step opens by itself; its Continue button is the only way forward */
  const cont = () => btn('Continue ▶', () => go(i + 1), 'pri');
  function ask() {
    const q = opts.quiz(i);
    if (!q || !q.o || q.o.length < 2) {
      put(qbox, h('div', { class: 'pq-q' }, h('span', { class: 'pq-tag' }, 'Watch'), 'Nothing to choose at this step — see what happens, then continue.'), h('div', { class: 'gq-next' }, cont()));
      qbox.hidden = false; return;
    }
    const why = h('div', { class: 'pq-why' });
    const opt = q.o.map((label, k) => h('button', { type: 'button', class: 'btn sm pq-opt', onclick: () => {
      if (answered.has(i)) return;
      const ok = k === q.a; answered.set(i, ok); sc.tries++;
      if (ok) { sc.right++; sc.streak++; sc.best = Math.max(sc.best, sc.streak); } else sc.streak = 0;
      opt.forEach((b2, j) => { b2.disabled = true; if (j === q.a) b2.classList.add('right'); else if (j === k) b2.classList.add('wrong'); });
      put(why, h('p', { class: 'gq-why' }, h('b', null, ok ? '✔ Right. ' : '✘ Not this time. '), q.why || ''), h('div', { class: 'gq-next' }, cont()));
      paintScore();
    } }, label));
    if (answered.has(i)) {   /* came back with ◀ Back: show the earlier answer instead of asking again */
      opt.forEach((b2, j) => { b2.disabled = true; if (j === q.a) b2.classList.add('right'); });
      put(why, h('p', { class: 'gq-why' }, h('b', null, 'Already answered. '), q.why || ''), h('div', { class: 'gq-next' }, cont()));
    }
    put(qbox, h('div', { class: 'pq-q' }, h('span', { class: 'pq-tag' }, 'Predict'), q.q), h('div', { class: 'row tight pq-opts' }, opt), why);
    qbox.hidden = false;
  }
  function go(k) {
    i = Math.max(0, Math.min(n - 1, k)); asking = false; qbox.hidden = true;
    prev.disabled = i === 0; next.disabled = i === n - 1; count.textContent = `Step ${i + 1} of ${n}`;
    render(i);
    if (quizOn && opts.quiz && i < n - 1) { ask(); return; }
    if (quizOn && i === n - 1) {
      put(qbox, h('div', { class: 'pq-q' }, h('span', { class: 'pq-tag' }, 'Finished'),
        sc.tries ? `You predicted ${sc.right} of ${sc.tries} steps correctly` + (sc.best > 2 ? `, with a best run of ${sc.best} in a row.` : '.') : 'The search is complete.',
        ' ', !sc.tries ? '' : sc.right === sc.tries ? 'Perfect — you think like the algorithm.' : sc.right / sc.tries >= 0.7 ? 'Well done. Reset and try another setting.' : 'Reset and try again: watch the order rule in the explanation.'));
      qbox.hidden = false;
    }
  }
  function setQuiz(v) {
    quizOn = !!v; stop(); answered.clear(); Object.assign(sc, { right: 0, tries: 0, streak: 0, best: 0 });
    play.style.display = end.style.display = next.style.display = quizOn ? 'none' : ''; paintScore(); go(i);
  }
  const sw = opts.quiz ? tsw('🎮 Predict each step', false, setQuiz) : null;
  if (opts.qhost) opts.qhost.append(qbox);
  const el = h('div', { class: 'os-wrap' }, h('div', { class: 'row os-ctl' }, prev, next, play, end, reset, count, sw ? sw.el : null, qscore), opts.qhost ? null : qbox);
  return { el, go, stop, get: () => i, quiz: () => quizOn, setN(m) { n = m; answered.clear(); go(Math.min(i, n - 1)); } };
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
  /* A game: two rooms, A and B. The player is the agent and sees only the percept [location, status];
     afterwards the same dirt pattern is replayed for the simple reflex agent and for a "perfect" agent that knows the future. */
  const LEVELS = {
    1: { name: 'Level 1: clean up', steps: 10, p: 0, move: 0, goal: 'Both rooms start dirty. Earn +1 for every clean room after each step.' },
    2: { name: 'Level 2: dirt returns', steps: 20, p: 0.3, move: 0, goal: 'Dirt can fall in either room after every step. +1 for every clean room after each step.' },
    3: { name: 'Level 3: moving costs', steps: 20, p: 0.15, move: 1, goal: 'Same as level 2, but every Left or Right costs 1 point. Is moving always rational now?' }
  };
  let lv = 1, mode = 'play', see = false, timer = null, G;
  const RULES = [['Dirty', 'Suck'], ['A', 'Right'], ['B', 'Left']];
  const reflex = (loc, dirty) => (dirty ? 'Suck' : loc === 'A' ? 'Right' : 'Left');
  function fresh() {
    const L = LEVELS[lv];
    const spawn = range(L.steps).map(() => ({ A: Math.random() < L.p, B: Math.random() < L.p }));
    return { L, spawn, loc: 'A', dirt: { A: true, B: true }, t: 0, score: 0, log: [], fn: {}, last: null, over: false, rule: -1 };
  }
  /* one step of the world: returns the points earned */
  function apply(st, act) {
    if (act === 'Suck') st.dirt[st.loc] = false; else st.loc = act === 'Right' ? 'B' : 'A';
    const pts = (st.dirt.A ? 0 : 1) + (st.dirt.B ? 0 : 1) - (act === 'Suck' ? 0 : st.L.move);
    const sp = st.spawn[st.t]; if (sp) ['A', 'B'].forEach((r) => { if (sp[r]) st.dirt[r] = true; });
    st.t++; st.score += pts; return pts;
  }
  function simulate(policy) {
    const st = Object.assign(fresh(), { spawn: G.spawn });
    st.L = G.L; while (st.t < st.L.steps) apply(st, policy(st.loc, st.dirt[st.loc])); return st.score;
  }
  function perfect() {   /* best possible score when the agent knows every room and the future dirt */
    const L = G.L, memo = new Map();
    const best = (t, loc, dA, dB) => {
      if (t === L.steps) return 0;
      const k = `${t}${loc}${+dA}${+dB}`; if (memo.has(k)) return memo.get(k);
      let m = -Infinity;
      ['Suck', 'Left', 'Right'].forEach((a) => {
        let l = loc, A = dA, B = dB;
        if (a === 'Suck') { if (l === 'A') A = false; else B = false; } else l = a === 'Right' ? 'B' : 'A';
        let pts = (A ? 0 : 1) + (B ? 0 : 1) - (a === 'Suck' ? 0 : L.move);
        const sp = G.spawn[t]; if (sp.A) A = true; if (sp.B) B = true;
        m = Math.max(m, pts + best(t + 1, l, A, B));
      });
      memo.set(k, m); return m;
    };
    return best(0, 'A', true, true);
  }
  const world = h('div', { class: 'vac-world' }), percept = h('div', { class: 'vac-percept' }), pad = h('div', { class: 'vac-pad' }),
    bar = h('div', { class: 'row tight vac-bar' }), fnBox = h('div', { class: 'vac-fn' }), result = h('div', { class: 'vac-result' }), goal = h('p', { class: 'small vac-goal' });
  const dust = (r) => range(7).map((k) => h('i', { class: 'vac-speck', style: { left: (12 + ((k * 37 + (r === 'A' ? 5 : 19)) % 76)) + '%', top: (52 + ((k * 23) % 34)) + '%' } }));
  function act(a) {
    if (G.over) return;
    const p = `[${G.loc}, ${G.dirt[G.loc] ? 'Dirty' : 'Clean'}]`;
    G.rule = a === 'Suck' ? 0 : a === 'Right' ? 1 : 2;
    G.fn[p] = G.fn[p] || {}; G.fn[p][a] = (G.fn[p][a] || 0) + 1;
    const pts = apply(G, a); G.last = { a, pts, p };
    if (G.t >= G.L.steps) finish();
    paint(a === 'Suck');
  }
  function finish() {
    G.over = true; stopWatch();
    const r = simulate(reflex), best = perfect();
    G.res = { r, best };
  }
  function paint(sucked) {
    const fog = mode === 'play' && !see && !G.over;
    put(world, ...['A', 'B'].map((r) => {
      const hidden = fog && r !== G.loc;
      return h('div', { class: 'vac-room' + (G.dirt[r] && !hidden ? ' dirty' : '') + (hidden ? ' fog' : ''), onclick: () => { if (mode === 'watch' && !G.over) { G.dirt[r] = !G.dirt[r]; paint(); } } },
        h('b', { class: 'vac-name' }, 'Room ' + r), hidden ? h('span', { class: 'vac-q', title: 'The agent cannot see this room' }, '?') : G.dirt[r] ? dust(r) : h('span', { class: 'vac-shine' }, '✓ clean'));
    }), h('div', { class: 'vac-bot' + (sucked ? ' suck' : ''), style: { left: G.loc === 'A' ? '25%' : '75%' }, 'aria-hidden': 'true' }, '🤖'));
    const pc = `[${G.loc}, ${G.dirt[G.loc] ? 'Dirty' : 'Clean'}]`;
    put(percept, h('small', null, mode === 'play' ? 'Your percept' : 'The agent’s percept'), h('b', null, G.over ? '—' : pc),
      G.last ? h('span', { class: 'vac-last ' + (G.last.pts > 0 ? 'ok' : G.last.pts < 0 ? 'bad' : '') }, `${G.last.a}: ${G.last.pts >= 0 ? '+' : ''}${G.last.pts}`) : null);
    const dis = G.over || mode !== 'play';
    put(pad, mode === 'play' ? [btn('◀ Left', () => act('Left')), btn('Suck', () => act('Suck'), 'pri'), btn('Right ▶', () => act('Right'))] :
      [btn(timer ? '❚❚ Pause' : '▶ Run the reflex agent', () => (timer ? stopWatch() : startWatch()), 'pri'), btn('One step', () => { if (!G.over) act(reflex(G.loc, G.dirt[G.loc])); })]);
    pad.querySelectorAll('button').forEach((b2) => { if (G.over) b2.disabled = true; });
    put(bar, kv('step', `${Math.min(G.t, G.L.steps)} / ${G.L.steps}`), kv('score', G.score, G.score < 0 ? 'bad' : ''),
      mode === 'watch' ? h('ol', { class: 'vac-rules' }, RULES.map(([c, a], k) => h('li', { class: k === G.rule ? 'on' : '' }, `if ${c === 'Dirty' ? 'status = Dirty' : 'location = ' + c} → ${a}`))) : null);
    const rows = Object.entries(G.fn).map(([p, m]) => [p, Object.entries(m).map(([a, n]) => `${a}${n > 1 ? ' ×' + n : ''}`).join(', '), Object.keys(m).length > 1 ? '⚠ not always the same' : '']);
    put(fnBox, mode === 'play' && rows.length ? [h('h4', null, 'Your agent function so far'), tableEl(['Percept', 'Your action', ''], rows),
      Object.values(G.fn).some((m) => Object.keys(m).length > 1) ? h('p', { class: 'small' }, 'You did different things for the same percept, so you used memory or a guess. A simple reflex agent cannot: it maps each percept to one action.') : null] : null);
    if (G.over && G.res) {
      const you = G.score, { r, best } = G.res, me = mode === 'play';
      const msg = lv === 3 ? 'The reflex agent moves whenever its room is clean, and every move now costs a point. With this performance measure it can be rational to stay put and wait for dirt — rationality depends on the performance measure.'
        : lv === 2 ? 'The reflex agent cannot see the other room, so it keeps walking over to check. Knowing where dirt falls would help: that needs more sensors or a model of the world.'
        : 'With nothing new falling, three rules are enough: the simple reflex agent is close to perfect here.';
      put(result, h('h4', null, 'Round over'), h('div', { class: 'row tight' }, me ? kv('you', you, you >= r ? 'ok' : '') : null, kv('simple reflex agent', r), kv('perfect agent (sees everything, knows the future)', best)),
        h('p', null, me ? (you > r ? 'You beat the reflex agent. ' : you === r ? 'A tie with the reflex agent. ' : 'The reflex agent won this round. ') : '', msg),
        h('div', { class: 'row tight' }, btn('Play again', () => newRound(), 'pri'), lv < 3 ? btn(`Next: ${LEVELS[lv + 1].name}`, () => { lvSeg.set(lv + 1); }) : null));
    } else clear(result);
    goal.textContent = G.L.goal + (mode === 'play' ? ' Keys: ← → to move, Space to suck.' : ' Click a room to drop dirt.');
  }
  function startWatch() { stopWatch(); timer = setInterval(() => { if (G.over) { stopWatch(); paint(); return; } act(reflex(G.loc, G.dirt[G.loc])); }, 650); paint(); }
  function stopWatch() { if (timer) clearInterval(timer); timer = null; }
  function newRound() { stopWatch(); G = fresh(); paint(); }
  const lvSeg = seg([1, 2, 3].map((k) => ({ v: k, l: LEVELS[k].name })), lv, (v) => { lv = v; newRound(); });
  const mSeg = seg([{ v: 'play', l: '🎮 You are the agent' }, { v: 'watch', l: '🤖 Watch the reflex agent' }], mode, (v) => { mode = v; newRound(); });
  const seeSw = tsw('Let me see both rooms', false, (v) => { see = !!v; paint(); });
  root.addEventListener('keydown', (e) => {
    if (mode !== 'play' || G.over || e.target.tagName === 'INPUT') return;
    const a = e.key === 'ArrowLeft' ? 'Left' : e.key === 'ArrowRight' ? 'Right' : e.key === ' ' || e.key === 's' ? 'Suck' : null;
    if (a) { e.preventDefault(); e.stopPropagation(); act(a); }
  });
  root.append(demoBox('The vacuum world: can you beat a three-rule agent?', 'You are the vacuum. Like the agent, you see only your own room and whether it is dirty. Choose an action each step; at the end the same dirt is replayed for the simple reflex agent.',
    h('div', { class: 'row' }, mSeg.el, seeSw.el), h('div', { class: 'row' }, lvSeg.el), goal,
    h('div', { class: 'vac-stage' }, world, h('div', { class: 'vac-side' }, percept, pad, bar)), result, fnBox));
  newRound();
  root.querySelector('.demo').gmState = () => ({ lv });
};
/* A short history of AI: a timeline whose labels are placed in lanes so that none overlap (measured after layout),
   with a card that pops up on hover, focus or tap. */
const AI_HISTORY = [
  [1943, 'Artificial neurons', 'McCulloch & Pitts', 'Warren McCulloch and Walter Pitts showed that networks of simple on/off “neurons” can compute any logical function. It is the first model of a neural network.'],
  [1950, 'The Turing test', 'Alan Turing', 'In “Computing Machinery and Intelligence”, Turing asked “Can machines think?” and proposed the imitation game: if a judge cannot tell the machine from a person in a text chat, the machine behaves intelligently.'],
  [1956, 'The name “AI”', 'Dartmouth workshop', 'John McCarthy, Marvin Minsky, Claude Shannon and Nathaniel Rochester ran a summer workshop at Dartmouth College. Its proposal coined the term “artificial intelligence” and set the field’s goals.'],
  [1958, 'The perceptron', 'Frank Rosenblatt', 'A machine that learned to recognise simple patterns by adjusting the weights of its connections — learning from examples instead of being programmed rule by rule.'],
  [1966, 'ELIZA', 'Joseph Weizenbaum', 'An early chatbot that imitated a therapist by matching patterns in what people typed. Users became attached to it, even though it understood nothing.'],
  [1974, 'First AI winter', 'Promises not kept', 'Early systems did not scale from toy problems to the real world. Reports such as the Lighthill report (1973) led to deep cuts in research funding.'],
  [1980, 'Expert systems', 'Knowledge as rules', 'Programs such as XCON at DEC encoded experts’ knowledge as thousands of if–then rules and saved companies millions. AI became an industry.'],
  [1986, 'Backpropagation', 'Rumelhart, Hinton & Williams', 'A practical way to train neural networks with several layers became widely known, reviving interest in learning from data.'],
  [1988, 'Second AI winter', 'Expert systems fall', 'Expert systems were expensive to build and maintain and broke on unusual cases. The market collapsed and “AI” became an unpopular word.'],
  [1997, 'Deep Blue', 'Chess', 'IBM’s Deep Blue beat world chess champion Garry Kasparov in a six-game match, using fast search and a hand-tuned evaluation function.'],
  [2011, 'Watson', 'Jeopardy!', 'IBM Watson beat the two best human champions of the quiz show Jeopardy!, answering questions written in everyday English.'],
  [2012, 'AlexNet', 'Deep learning takes off', 'A deep neural network trained on GPUs won the ImageNet image-recognition contest by a large margin. Deep learning quickly spread to speech, translation and more.'],
  [2016, 'AlphaGo', 'Go', 'DeepMind’s AlphaGo, combining deep networks with tree search, beat Lee Sedol 4–1 at Go, a game long thought too hard for computers.'],
  [2017, 'Transformer', '“Attention is all you need”', 'A new network design based on attention made it possible to train very large language models efficiently. It is the “T” in GPT.'],
  [2022, 'ChatGPT', 'Large language models', 'A chatbot built on a large language model reached about 100 million users within two months, bringing generative AI to the public.']];
DEMOS['ai-history'] = (root) => {
  const Y0 = 1938, Y1 = 2027, X = (y) => ((y - Y0) / (Y1 - Y0)) * 100;
  const ERAS = [['Logic and search', 1950, 1970], ['Knowledge', 1970, 1990], ['Statistics', 1990, 2010], ['Deep learning and LLMs', 2010, 2025]];
  const stage = h('div', { class: 'aih' }), axis = h('div', { class: 'aih-axis' }), card = h('div', { class: 'aih-card', hidden: true, role: 'tooltip' });
  const items = AI_HISTORY.map(([y, t, who, more], k) => {
    const lab = h('button', { type: 'button', class: 'aih-lab', 'aria-describedby': 'aih-card', 'data-k': k }, h('b', null, String(y)), h('span', null, t));
    const dot = h('i', { class: 'aih-dot', style: { left: X(y) + '%' } }), stem = h('i', { class: 'aih-stem', style: { left: X(y) + '%' } });
    return { y, t, who, more, lab, dot, stem };
  });
  let pinned = null;
  function show(it) {
    items.forEach((o) => o.lab.classList.toggle('on', o === it));
    put(card, h('div', { class: 'aih-cy' }, String(it.y), ' · ', it.who), h('h4', null, it.t), h('p', null, it.more));
    card.hidden = false;
    const W = stage.clientWidth, cw = Math.min(380, W - 20), lr = it.lab.offsetLeft + it.lab.offsetWidth / 2;
    card.style.width = cw + 'px';
    card.style.left = Math.max(10, Math.min(W - cw - 10, lr - cw / 2)) + 'px';
    const up = it.lab.offsetTop > axis.offsetTop;     /* labels below the axis open their card above them, and the other way round */
    card.style.top = ''; card.style.bottom = '';
    if (up) card.style.bottom = (stage.clientHeight - it.lab.offsetTop + 8) + 'px'; else card.style.top = (it.lab.offsetTop + it.lab.offsetHeight + 8) + 'px';
  }
  function hide() { if (pinned) return; card.hidden = true; items.forEach((o) => o.lab.classList.remove('on')); }
  items.forEach((it) => {
    it.lab.addEventListener('mouseenter', () => { if (!pinned) show(it); });
    it.lab.addEventListener('mouseleave', hide);
    it.lab.addEventListener('focus', () => show(it));
    it.lab.addEventListener('blur', () => { pinned = null; hide(); });
    it.lab.addEventListener('click', () => { pinned = pinned === it ? null : it; show(it); });
  });
  stage.append(axis, ...items.map((o) => o.stem), ...items.map((o) => o.dot), ...items.map((o) => o.lab),
    h('div', { class: 'aih-eras' }, ERAS.map(([t, a, b], k) => h('span', { class: 'aih-era e' + k, style: { left: X(a) + '%', width: (X(b) - X(a)) + '%' } }, t))), card);
  /* lay labels out in lanes: above the axis (1, 2, 3) and below (1, 2, 3); each label takes the first lane where it does not touch its neighbour */
  const LANE = 54, GAP = 12;
  function layout() {
    const W = stage.clientWidth; if (!W) return;
    const lanes = [], order = [-1, 1, -2, 2, -3, 3, -4, 4];
    items.forEach((it) => { it.lab.style.left = '0px'; });
    const AX = 4 * LANE + 30;
    items.forEach((it) => {
      const w = it.lab.offsetWidth, cx = (X(it.y) / 100) * W, left = Math.max(0, Math.min(W - w, cx - w / 2));
      let lane = order.find((L) => (lanes[L + 8] == null || lanes[L + 8] + GAP <= left)) || 4;
      lanes[lane + 8] = left + w;
      it.lab.style.left = left + 'px';
      const top = lane < 0 ? AX - 14 - (-lane) * LANE + 4 : AX + 14 + (lane - 1) * LANE + 4;
      it.lab.style.top = top + 'px';
      it.stem.style.top = (lane < 0 ? top + it.lab.offsetHeight : AX) + 'px';
      it.stem.style.height = Math.max(0, lane < 0 ? AX - top - it.lab.offsetHeight : top - AX) + 'px';
    });
    const used = order.filter((L) => lanes[L + 8] != null), up = Math.max(1, ...used.filter((L) => L < 0).map((L) => -L)), down = Math.max(1, ...used.filter((L) => L > 0));
    /* shift everything so the empty top lanes do not leave a gap */
    const shift = (4 - up) * LANE;
    items.forEach((it) => { it.lab.style.top = (parseFloat(it.lab.style.top) - shift) + 'px'; it.stem.style.top = (parseFloat(it.stem.style.top) - shift) + 'px'; it.dot.style.top = (AX - shift) + 'px'; });
    axis.style.top = (AX - shift) + 'px';
    const H = AX - shift + 14 + down * LANE + 10;
    stage.querySelector('.aih-eras').style.top = H + 'px';
    stage.style.height = (H + 44) + 'px';
  }
  root.append(demoBox('A short history of AI', 'Hover over (or tap) a milestone to read more. The bands underneath show the four eras of the field.', stage));
  new ResizeObserver(layout).observe(stage);
  layout();
};
const kv = (k, v, cls) => h('span', { class: 'kv ' + (cls || '') }, h('small', null, k), h('b', null, String(v)));

DEMOS['ai-can-do'] = (root) => scoreGame(root, 'What can AI do today?', 'Decide for each task, then read why.', [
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

DEMOS['env-types'] = (root) => choiceGame(root, 'Properties of task environments', 'For each environment, choose the right property.', [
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
  return { title: 'Map of Romania', w: 600, hh: 400, r: 15, pos, edges: E, directed: false, h: hs, hLabels: false, hName: 'straight-line distance to Bucharest (listed with each fringe entry)', labelAt: { Zerind: 'r', Lugoj: 'l', Mehadia: 'l', Oradea: 'r', Arad: 'l', Vaslui: 'r', Hirsova: 'r', 'Rimnicu Vilcea': 'l', Bucharest: 'br' }, start: 'Arad', goal: 'Bucharest', short: (s) => s[0] + (s === 'Rimnicu Vilcea' ? 'V' : s === 'Neamt' ? 'e' : '') };
})();
const SEARCH_GRAPHS = {
  romania: ROMANIA,
  cs188: { title: 'Example graph (S to G)', w: 520, hh: 330, r: 17, directed: true, start: 'S', goal: 'G',
    pos: { S: [40, 200], d: [140, 150], e: [180, 230], p: [110, 290], b: [200, 70], c: [300, 120], a: [300, 30], h: [280, 280], r: [300, 210], q: [210, 310], f: [400, 170], G: [480, 90] },
    edges: [['S', 'd', 3], ['S', 'e', 9], ['S', 'p', 1], ['d', 'b', 1], ['d', 'c', 8], ['d', 'e', 2], ['b', 'a', 2], ['c', 'a', 2], ['e', 'h', 8], ['e', 'r', 2], ['p', 'q', 15], ['h', 'p', 4], ['h', 'q', 4], ['r', 'f', 1], ['f', 'c', 3], ['f', 'G', 2]] },
  astar: { title: 'A* example', w: 470, hh: 250, r: 18, directed: true, start: 'S', goal: 'G', hName: 'h', hAt: { e: 'l' },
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
/* place "h=…" in the first corner of the node whose box no edge crosses */
function hLabel(G, s, x, y, R) {
  const txt = 'h=' + G.h[s], w = txt.length * 6.4 + 2, hh = 12;
  const segs = G.edges.map(([a, b]) => [G.pos[a], G.pos[b]]);
  const cross = (r) => segs.some(([p, q]) => { /* Liang–Barsky segment vs rectangle */
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1], P = [-dx, dx, -dy, dy], Q = [p[0] - r[0], r[2] - p[0], p[1] - r[1], r[3] - p[1]];
    for (let i = 0; i < 4; i++) { if (P[i] === 0) { if (Q[i] < 0) return false; } else { const t = Q[i] / P[i]; if (P[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } }
    return true; });
  const cands = [[x + R + 3, y - R - 2, 'start'], [x - R - 3, y - R - 2, 'end'], [x + R + 3, y + R + 6, 'start'], [x - R - 3, y + R + 6, 'end'], [x, y - R - 8, 'middle'], [x, y + R + 12, 'middle']];
  const box = ([cx, cy, an]) => { const l = an === 'start' ? cx : an === 'end' ? cx - w : cx - w / 2; return [l, cy - hh / 2, l + w, cy + hh / 2]; };
  const c = cands.find((cd) => !cross(box(cd))) || cands[0];
  return D.T(c[0], c[1], txt, 'dg-s ai-h', c[2]);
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
      G.short ? (G.labelAt && G.labelAt[s] === 'br' ? D.T(x - 4, y + R + 10, s, 'dg-s ai-city', 'start') : G.labelAt && G.labelAt[s] ? D.T(x + (G.labelAt[s] === 'r' ? R + 4 : -R - 4), y, s, 'dg-s ai-city', G.labelAt[s] === 'r' ? 'start' : 'end') : D.T(x, y + R + 10, s, 'dg-s ai-city')) : null,
      G.h && G.hLabels !== false ? hLabel(G, s, x, y, R) : null,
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
  const pic = h('div', { class: 'ai-graph-box' }), info = h('div', { class: 'ai-side' }), note = h('p', { class: 'ai-note' }), qhost = h('div', { class: 'pq-host' });
  let run, st;
  const algoSeg = seg(choices, algo, (v) => { algo = v; rerun(); });
  const modeSeg = seg([{ v: 'graph', l: 'Graph search' }, { v: 'tree', l: 'Tree search' }], mode, (v) => { mode = v; rerun(); });
  const startSel = selectEl(Object.keys(G.pos).sort(), G.start, (v) => { G = Object.assign({}, G, { start: v }); rerun(); });
  function render(i) {
    const s = run.steps[i], last = i === run.steps.length - 1;
    put(pic, drawSearchGraph(G, s, last && run.found ? run.found : null));
    const pri = algo === 'ucs' ? (n) => n.g : algo === 'greedy' ? (n) => n.h : algo === 'astar' ? (n) => n.f : null;
    const fr = (s.fringe || []).slice();
    const guess = ctl && ctl.quiz();   /* in predict mode the fringe is listed in the order it was added, so the order does not give the answer away */
    const order = guess ? fr : algo === 'dfs' || algo === 'ids' ? fr.slice().reverse() : pri ? fr.slice().sort((a, b) => pri(a) - pri(b)) : fr;
    const label = guess ? 'Fringe (in the order added)' : algo === 'dfs' || algo === 'ids' ? 'Fringe (stack: top first)' : algo === 'bfs' ? 'Fringe (queue: front first)' : 'Fringe (priority queue: lowest first)';
    put(info, h('h4', null, label),
      h('ol', { class: 'ai-fringe' }, order.length ? order.slice(0, 12).map((n) => h('li', null, h('code', null, n.path.map((p) => (G.short ? G.short(p) : p)).join('→')),
        h('small', null, ` g=${n.g}` + (G.h ? ` h=${n.h} f=${n.f}` : '')))) : h('li', { class: 'muted' }, 'empty')),
      order.length > 12 ? h('p', { class: 'small muted' }, `… and ${order.length - 12} more`) : null,
      mode === 'graph' && algo !== 'ids' ? h('p', { class: 'small' }, h('b', null, 'Closed set: '), (s.closed || []).map((c) => (G.short ? G.short(c) : c)).join(', ') || '—') : null);
    note.textContent = s.note || '';
    if (last) note.append(h('b', null, run.found ? `  Result: ${run.found.path.join(' → ')} (cost ${run.found.g}).` : '  No solution found within the step limit.'));
  }
  const nm = (x) => (G.short ? x : x);
  function quiz(i) {
    const cur = run.steps[i], nx = run.steps[i + 1];
    if (!nx || !nx.pop) return null;
    const fr = cur.fringe || [], key = (n) => n.path.join('→');
    const opts = []; fr.forEach((n) => { if (!opts.some((o) => key(o) === key(n))) opts.push(n); });
    if (opts.length < 2) return null;
    const ans = opts.findIndex((n) => key(n) === key(nx.pop)); if (ans < 0) return null;
    const dup = (n) => opts.filter((o) => o.s === n.s).length > 1;
    const metric = (n) => (algo === 'ucs' ? ` g=${n.g}` : algo === 'greedy' ? ` h=${n.h}` : algo === 'astar' ? ` g=${n.g}, h=${n.h}` : '');
    const lab = (n) => nm(n.s) + (dup(n) ? ` (via ${n.path[n.path.length - 2]})` : '') + metric(n);
    const p = nx.pop, val = algo === 'ucs' ? p.g : algo === 'greedy' ? p.h : algo === 'astar' ? p.f : null;
    const tie = val != null && opts.filter((n) => (algo === 'ucs' ? n.g : algo === 'greedy' ? n.h : n.f) === val).length > 1;
    let why = algo === 'bfs' ? `BFS takes the oldest entry on the fringe (first in, first out): ${p.s}.`
      : algo === 'dfs' || algo === 'ids' ? `DFS takes the newest entry (last in, first out): ${p.s}.`
      : algo === 'ucs' ? `Uniform cost takes the entry with the lowest path cost: ${p.s} with g = ${p.g}.`
      : algo === 'greedy' ? `Greedy search takes the entry with the lowest heuristic: ${p.s} with h = ${p.h}.`
      : `A* takes the entry with the lowest f = g + h: ${p.s} with f = ${p.g} + ${p.h} = ${p.f}.`;
    if (tie) why += ' (On a tie the entry added first wins.)';
    if (nx.skip) why += ` ${p.s} was already expanded, so it is taken off and skipped.`;
    if (nx.goal) why += ` It is the goal, so the search stops.`;
    return Object.assign({ q: 'Which fringe entry is expanded next?', why }, shuffleQ(opts.map(lab), ans));
  }
  const ctl = stepper(1, render, { quiz, qhost });
  function rerun() {
    ctl.stop();
    run = graphSearch(G, algo, { graph: mode === 'graph' });
    ctl.setN(run.steps.length); ctl.go(0);
  }
  root.append(demoBox('Search, step by step', `${G.title}. Current node: filled; expanded: shaded; on the fringe: dashed ring; path so far: highlighted.` + (G.h ? ` Heuristic: ${G.hName || 'h'}.` : ''),
    (choices.length > 1 || root.getAttribute('data-modes') || root.getAttribute('data-pickstart')) ? h('div', { class: 'row' }, choices.length > 1 ? algoSeg.el : null, root.getAttribute('data-modes') ? modeSeg.el : null, G === ROMANIA && root.getAttribute('data-pickstart') ? field('start city', startSel) : null) : null,
    ctl.el, h('div', { class: 'ai-split' }, pic, h('div', null, qhost, info)), note));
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
  const gOnly = (root.getAttribute('data-algos') || 'dfs,bfs,ucs,greedy,astar').split(',');
  const algoSeg = seg([{ v: 'dfs', l: 'DFS' }, { v: 'bfs', l: 'BFS' }, { v: 'ucs', l: 'UCS' }, { v: 'greedy', l: 'Greedy' }, { v: 'astar', l: 'A*' }].filter((a) => gOnly.includes(a.v)), algo, (v) => { algo = v; go(); });
  const pre = seg([{ v: 'empty', l: 'Empty' }, { v: 'maze', l: 'Maze' }, { v: 'water', l: 'Water' }, { v: 'trap', l: 'Dead end' }], root.getAttribute('data-preset') || 'empty', (v) => { load(v); go(); });
  root.append(demoBox('Search contours on a grid', 'Pac-Man style: S is the start, G the goal. Cells light up in the order they are expanded (darker = earlier). Water costs 4 to enter, other cells 1; the heuristic is Manhattan distance. Click a cell to add or remove a wall, Shift-click for water.',
    h('div', { class: 'row' }, gOnly.length > 1 ? algoSeg.el : null, root.getAttribute('data-maps') ? pre.el : null, btn('Run again', go, 'pri')), board, stats));
  go();
};

/* ---------- 8-puzzle: heuristics and how many nodes A* expands ---------- */
DEMOS['eight-puzzle'] = (root) => {
  const GOAL = '012345678';   /* blank top-left, then 1..8 */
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
      btn('Example start', () => { st = '724506831'; paint(); clear(out); })), out))));
  paint();
};

/* Fit every interactive tool inside its slide: when a tool (or its slide) is taller than the screen, shrink the tool's
   biggest picture — its diagram or game board — by exactly the overflow, instead of making the reader scroll. */
(function () {
  const PICS = 'svg.ai-svg, svg.dg, .pm-board, .sd-board, .qn-board, .ai-grid, .ep-board';
  /* Game screens (.demo.gm) do more than shrink: the board grows to fill the free space of its slide, or of the
     whole screen in full screen. A board drawn at a fixed size is scaled with CSS zoom; a picture that already
     spans the full width (the road map) gets the largest height that fits instead. */
  const MAXZ = 3, BOARD = 'svg, canvas, .pm-board, .sd-board, .qn-board, .ai-grid, .ep-board, .gw-board, .ttt, .hn-board, .cr-grid, .bd-m, .vac-world, .vac-room, .pc-plate, .pc-stack';
  function fitGame(d, slide, full) {
    const main = d.querySelector(':scope > .gm-main');
    const svgs = Array.from(main.querySelectorAll('svg.ai-svg, svg.dg'));
    main.style.zoom = '';
    svgs.forEach((p) => { p.style.maxHeight = 'none'; p.style.maxWidth = ''; p.dataset.fitted = '1'; });
    const fits = () => d.scrollHeight - d.clientHeight <= 2 && d.scrollWidth - d.clientWidth <= 2 &&
      (full || !slide || slide.scrollHeight - slide.clientHeight <= 2);
    const area = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height; };
    const h0 = main.getBoundingClientRect().height;
    if (!h0) return;
    /* the board: the biggest picture or board inside .gm-main (or .gm-main itself) */
    const cands = Array.from(main.querySelectorAll(BOARD)).filter((e) => !e.closest('button, .btn') && !e.matches('.btn-ic') && area(e) > 0);
    const board = cands.length ? cands.reduce((a, b) => (area(b) > area(a) ? b : a)) : main;
    const a0 = area(board);
    main.style.zoom = '1.25';
    const scales = area(board) > a0 * 1.2;
    main.style.zoom = '';
    if (scales) {
      /* try zooms from small to large and keep the one that draws the board biggest while everything fits
         (past some zoom a board in a grid gets squeezed, so "largest zoom" is not "largest board") */
      /* text beside the board (scores, rules, buttons) grows with it: keep that text at most 30px on a slide */
      let fs = 0;
      if (board !== main) main.querySelectorAll('*').forEach((e) => {
        if (board.contains(e) || !Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) return;
        fs = Math.max(fs, parseFloat(getComputedStyle(e).fontSize) || 0);
      });
      const zmax = fs ? Math.max(1, Math.min(MAXZ, (slide && !full ? 30 : 40) / fs)) : MAXZ;   /* 40px in full screen */
      let best = 0, bestZ = 0;
      const tryZ = (z) => { if (z > zmax + 1e-9) return false; main.style.zoom = String(z); if (!fits()) return false; const a = area(board); if (a > best * 1.001) { best = a; bestZ = z; } return true; };
      for (let z = 0.4; z <= MAXZ + 1e-9; z += 0.1) tryZ(Math.round(z * 100) / 100);
      tryZ(Math.floor(zmax * 100) / 100);
      if (bestZ) { const c = bestZ; [-0.06, -0.03, 0.03, 0.06].forEach((dz) => { const z = Math.round((c + dz) * 100) / 100; if (z >= 0.3 && z <= MAXZ) tryZ(z); }); }
      main.style.zoom = bestZ ? String(bestZ) : '0.4';
      return;
    }
    /* a board that sizes itself to the width (the road map, Pac-Man): the largest size that fits */
    if (fits()) return;
    const pics = svgs.length ? svgs : Array.from(main.querySelectorAll(PICS));
    if (!pics.length) return;
    const hgt = (p) => parseFloat(getComputedStyle(p).height) || 0;
    const big = pics.reduce((a, b) => (hgt(b) > hgt(a) ? b : a)), H0 = hgt(big), ratio = (parseFloat(getComputedStyle(big).width) || 1) / (H0 || 1);
    const isSvg = big.tagName.toLowerCase() === 'svg';
    const peers = pics.filter((p) => p === big || (p.tagName === big.tagName && p.parentNode === big.parentNode));
    const set = (t) => peers.forEach((p) => { p.dataset.fitted = '1'; if (isSvg) p.style.maxHeight = t + 'px'; else p.style.maxWidth = Math.round(t * ratio) + 'px'; });
    let lo = 160, hi = H0;
    set(lo); if (!fits()) return;
    for (let k = 0; k < 10 && hi - lo > 3; k++) { const mid = (lo + hi) / 2; set(mid); if (fits()) lo = mid; else hi = mid; }
    set(Math.floor(lo));
  }
  function fit(d) {
    const slide = d.closest('.slide');
    if (!d.clientHeight || (!slide && !d.closest('.gm-host'))) return;
    if (document.body.classList.contains('book-on')) return;   /* the book view shows pictures at their own size */
    const gmMain = d.classList.contains('gm') ? d.querySelector(':scope > .gm-main') : null;
    if (gmMain && !d.classList.contains('gm-algo-on') && gmMain.offsetParent) {
      d.querySelectorAll('[data-fitted]').forEach((p) => { p.style.maxHeight = ''; p.style.maxWidth = ''; delete p.dataset.fitted; });
      fitGame(d, slide, (document.fullscreenElement || document.webkitFullscreenElement) === d);
      return;
    }
    if (gmMain) gmMain.style.zoom = '';
    const pics = Array.from(d.querySelectorAll(PICS));
    if (!pics.length) return;
    pics.forEach((p) => { if (p.dataset.fitted) { p.style.maxHeight = ''; p.style.maxWidth = ''; delete p.dataset.fitted; } });
    const full = (document.fullscreenElement || document.webkitFullscreenElement) === d;
    const fits = () => d.scrollHeight - d.clientHeight <= 2 && (full || !slide || slide.scrollHeight - slide.clientHeight <= 2);
    if (fits()) return;
    const hgt = (p) => parseFloat(getComputedStyle(p).height) || 0;   /* layout px: the deck scales slides with a transform */
    const big = pics.reduce((a, b) => (hgt(b) > hgt(a) ? b : a)), H0 = hgt(big), ratio = (parseFloat(getComputedStyle(big).width) || 1) / (H0 || 1);
    const isSvg = big.tagName.toLowerCase() === 'svg';
    const peers = pics.filter((p) => p === big || (p.tagName === big.tagName && p.parentNode === big.parentNode));   /* pictures side by side shrink together */
    const set = (t) => peers.forEach((p) => { if (isSvg) p.style.maxHeight = t + 'px'; else p.style.maxWidth = Math.round(t * ratio) + 'px'; });
    peers.forEach((p) => { p.dataset.fitted = '1'; });
    /* binary search for the largest height that fits: shrinking can re-flow neighbours (a control pad moving up beside a board) */
    let lo = 180, hi = H0;
    set(lo); if (!fits()) return;
    for (let k = 0; k < 9 && hi - lo > 4; k++) { const mid = (lo + hi) / 2; set(mid); if (fits()) lo = mid; else hi = mid; }
    set(Math.floor(lo));
  }
  let queued = false;
  function fitAll() {
    if (queued) return; queued = true;
    setTimeout(() => { queued = false; document.querySelectorAll('.slide.active .demo, .gm-host .demo').forEach(fit); }, 30);
  }
  function watch() {
    const mo = new MutationObserver(fitAll);
    document.querySelectorAll('.demo').forEach((d) => mo.observe(d, { childList: true, subtree: true }));
    document.querySelectorAll('.slide').forEach((s) => mo.observe(s, { attributes: true, attributeFilter: ['class'] }));
    window.addEventListener('resize', fitAll);
    fitAll(); setTimeout(fitAll, 400);
  }
  if (document.readyState === 'complete') setTimeout(watch, 50); else window.addEventListener('load', () => setTimeout(watch, 50));
  window.fitDemos = fitAll;
})();
