/* ===================== demos-c.js : Topic 7 (uncertainty), Topic 8 (fuzzy logic), Topic 9 (MDPs and RL), Topic 10 (ethics) ===================== */

/* ================= Topic 7: probability ================= */
DEMOS['dice'] = (root) => {
  let ev = 'sum', k = 7, cond = 'none', cv = 6;
  const grid = h('div', { class: 'dice-grid' }), out = h('div', { class: 'ai-out' });
  const inA = (r, b) => (ev === 'sum' ? r + b === k : ev === 'double' ? r === b : r + b >= k);
  const inB = (r, b) => (cond === 'none' ? true : cond === 'red' ? r === cv : cond === 'blue' ? b === cv : r + b >= cv);
  function paint() {
    put(grid, h('span'), ...range(6).map((j) => h('b', null, String(j + 1))));
    let nA = 0, nB = 0, nAB = 0;
    for (let r = 1; r <= 6; r++) {
      grid.append(h('b', null, String(r)));
      for (let b = 1; b <= 6; b++) {
        const a = inA(r, b), c = inB(r, b); if (c) nB++; if (a) nA++; if (a && c) nAB++;
        grid.append(h('span', { class: 'dc' + (c ? ' inb' : ' outb') + (a && c ? ' ina' : '') }, String(r + b)));
      }
    }
    put(out, h('p', null, h('b', null, 'P(A) = '), `${nA}/36 = ${fx(nA / 36)}`),
      cond !== 'none' ? h('p', null, h('b', null, 'P(A | B) = '), `P(A ∧ B) / P(B) = (${nAB}/36) / (${nB}/36) = ${nAB}/${nB} = ${fx(nB ? nAB / nB : 0)}`) : null);
  }
  const eSel = selectEl([{ v: 'sum', l: 'A: the sum is exactly k' }, { v: 'ge', l: 'A: the sum is at least k' }, { v: 'double', l: 'A: a double' }], ev, (v) => { ev = v; paint(); });
  const kIn = numInput(k, { min: 2, max: 12, oninput: (e) => { k = +e.target.value; paint(); } });
  const cSel = selectEl([{ v: 'none', l: 'no evidence' }, { v: 'red', l: 'B: red die shows c' }, { v: 'blue', l: 'B: blue die shows c' }, { v: 'sumge', l: 'B: sum is at least c' }], cond, (v) => { cond = v; paint(); });
  const cIn = numInput(cv, { min: 1, max: 12, oninput: (e) => { cv = +e.target.value; paint(); } });
  root.append(demoBox('Two dice: possible worlds', 'Each of the 36 worlds (red die down, blue die across) has probability 1/36. Evidence B rules worlds out (faded); P(A | B) counts A inside what is left.',
    h('div', { class: 'row' }, field('event A', eSel), field('k', kIn), field('evidence', cSel), field('c', cIn)), h('div', { class: 'ai-split' }, grid, out)));
  paint();
};

DEMOS['bayes'] = (root) => {
  const presets = {
    rain: { a: 'rain in the afternoon', b: 'clouds in the morning', pba: 0.8, pa: 0.1, pb: 0.4, mode: 'pb' },
    test: { a: 'has the disease', b: 'test is positive', pba: 0.9, pa: 0.01, pbn: 0.05, mode: 'pbn' }
  };
  let p = Object.assign({}, presets[root.getAttribute('data-preset') || 'rain']);
  const out = h('div', { class: 'ai-out' }), ins = h('div', { class: 'row' });
  function paint() {
    put(ins, field(`P(${p.b} | ${p.a})`, numIn('pba')), field(`P(${p.a})`, numIn('pa')),
      p.mode === 'pb' ? field(`P(${p.b})`, numIn('pb')) : field(`P(${p.b} | not ${p.a})`, numIn('pbn')));
    const pb = p.mode === 'pb' ? p.pb : p.pba * p.pa + p.pbn * (1 - p.pa), post = (p.pba * p.pa) / pb;
    put(out, h('div', { class: 'formula' }, `P(${p.a} | ${p.b}) = P(${p.b} | ${p.a}) · P(${p.a}) / P(${p.b})`),
      p.mode === 'pbn' ? h('p', null, `P(${p.b}) = ${p.pba}·${p.pa} + ${p.pbn}·${fx(1 - p.pa)} = ${fx(pb, 4)} (conditioning on ${p.a} and not ${p.a})`) : null,
      h('p', null, h('b', null, `= ${p.pba} × ${p.pa} / ${fx(pb, 4)} = ${fx(post, 4)}`)),
      pb > 1 || post > 1 ? h('p', { class: 'bad' }, 'These numbers are inconsistent: a probability came out above 1.') : null);
  }
  function numIn(key) { return numInput(p[key], { min: 0, max: 1, step: 0.01, oninput: (e) => { p[key] = Math.max(0, Math.min(1, +e.target.value)); paint(); } }); }
  const sSeg = seg([{ v: 'rain', l: 'Clouds and rain' }, { v: 'test', l: 'Medical test' }], root.getAttribute('data-preset') || 'rain', (v) => { p = Object.assign({}, presets[v]); paint(); });
  root.append(demoBox('Bayes’ rule calculator', 'Turn P(visible effect | hidden cause) into P(hidden cause | visible effect).', h('div', { class: 'row' }, sSeg.el), ins, out));
  paint();
};

DEMOS['joint'] = (root) => {
  /* joint distribution of C (clouds in the morning) and R (rain in the afternoon) */
  const J = { 'c,r': 0.08, 'c,¬r': 0.32, '¬c,r': 0.02, '¬c,¬r': 0.58 };
  let q = 'C', given = 'r';
  const out = h('div', { class: 'ai-out' });
  function paint() {
    const tab = tableEl(['', 'R = rain', 'R = ¬rain'], [['C = cloud', String(J['c,r']), String(J['c,¬r'])], ['C = ¬cloud', String(J['¬c,r']), String(J['¬c,¬r'])]]);
    const rows = [];
    if (q === 'C') {
      const vals = given === 'none' ? [J['c,r'] + J['c,¬r'], J['¬c,r'] + J['¬c,¬r']] : [J['c,' + given], J['¬c,' + given]];
      const a = 1 / (vals[0] + vals[1]);
      rows.push(given === 'none' ? `P(C) = ⟨${fx(J['c,r'])} + ${fx(J['c,¬r'])}, ${fx(J['¬c,r'])} + ${fx(J['¬c,¬r'])}⟩ = ⟨${fx(vals[0])}, ${fx(vals[1])}⟩ (marginalize out R)` :
        `P(C | ${given}) = α P(C, ${given}) = α⟨${fx(vals[0])}, ${fx(vals[1])}⟩, α = 1/${fx(vals[0] + vals[1])} → ⟨${fx(vals[0] * a)}, ${fx(vals[1] * a)}⟩`);
    } else {
      const vals = given === 'none' ? [J['c,r'] + J['¬c,r'], J['c,¬r'] + J['¬c,¬r']] : [J[given + ',r'], J[given + ',¬r']];
      const a = 1 / (vals[0] + vals[1]);
      rows.push(given === 'none' ? `P(R) = ⟨${fx(vals[0])}, ${fx(vals[1])}⟩ (marginalize out C)` : `P(R | ${given}) = α⟨${fx(vals[0])}, ${fx(vals[1])}⟩ → ⟨${fx(vals[0] * a)}, ${fx(vals[1] * a)}⟩`);
    }
    put(out, tab, h('div', { class: 'formula' }, rows[0]));
  }
  const qSeg = seg([{ v: 'C', l: 'Query C' }, { v: 'R', l: 'Query R' }], q, (v) => { q = v; gSel.replaceWith(gSel = mkG()); paint(); });
  const mkG = () => selectEl(q === 'C' ? [{ v: 'none', l: 'no evidence' }, { v: 'r', l: 'given rain' }, { v: '¬r', l: 'given ¬rain' }] : [{ v: 'none', l: 'no evidence' }, { v: 'c', l: 'given cloud' }, { v: '¬c', l: 'given ¬cloud' }], 'none', (v) => { given = v; paint(); });
  let gSel = mkG(); given = 'none';
  root.append(demoBox('Marginalizing and conditioning a joint distribution', 'Everything about C and R follows from these four numbers. Conditioning keeps the matching column (or row) and normalizes it with α.', h('div', { class: 'row' }, qSeg.el, h('span', null, gSel)), out));
  paint();
};

/* ---------- Bayesian networks ---------- */
const BN_TRAIN = {
  vars: ['Rain', 'Maint', 'Train', 'Appt'], label: { Rain: 'Rain', Maint: 'Maintenance', Train: 'Train', Appt: 'Appointment' },
  vals: { Rain: ['none', 'light', 'heavy'], Maint: ['yes', 'no'], Train: ['on time', 'delayed'], Appt: ['attend', 'miss'] },
  par: { Rain: [], Maint: ['Rain'], Train: ['Rain', 'Maint'], Appt: ['Train'] },
  cpt: {
    Rain: { '': [0.7, 0.2, 0.1] },
    Maint: { none: [0.4, 0.6], light: [0.2, 0.8], heavy: [0.1, 0.9] },
    Train: { 'none,yes': [0.8, 0.2], 'none,no': [0.9, 0.1], 'light,yes': [0.6, 0.4], 'light,no': [0.7, 0.3], 'heavy,yes': [0.4, 0.6], 'heavy,no': [0.5, 0.5] },
    Appt: { 'on time': [0.9, 0.1], delayed: [0.6, 0.4] }
  },
  pos: { Rain: [200, 40], Maint: [330, 120], Train: [200, 200], Appt: [200, 300] }, w: 440, hh: 340
};
const BN_ALARM = {
  vars: ['B', 'E', 'A', 'D', 'S'], label: { B: 'Burglary', E: 'Earthquake', A: 'Alarm', D: 'David calls', S: 'Sophia calls' },
  vals: { B: ['true', 'false'], E: ['true', 'false'], A: ['true', 'false'], D: ['true', 'false'], S: ['true', 'false'] },
  par: { B: [], E: [], A: ['B', 'E'], D: ['A'], S: ['A'] },
  cpt: {
    B: { '': [0.002, 0.998] }, E: { '': [0.001, 0.999] },
    A: { 'true,true': [0.94, 0.06], 'true,false': [0.95, 0.05], 'false,true': [0.31, 0.69], 'false,false': [0.001, 0.999] },
    D: { true: [0.91, 0.09], false: [0.05, 0.95] }, S: { true: [0.75, 0.25], false: [0.02, 0.98] }
  },
  pos: { B: [110, 40], E: [330, 40], A: [220, 150], D: [110, 260], S: [330, 260] }, w: 440, hh: 300
};
const bnP = (N, v, x, asg) => { const key = N.par[v].map((p) => asg[p]).join(','); return N.cpt[v][key][N.vals[v].indexOf(x)]; };
function bnEnum(N, q, ev) {
  const hidden = N.vars.filter((v) => v !== q && !(v in ev)), dist = [];
  N.vals[q].forEach((qv) => {
    let tot = 0;
    const rec = (i, asg) => {
      if (i === hidden.length) { let p = 1; N.vars.forEach((v) => { p *= bnP(N, v, asg[v], asg); }); tot += p; return; }
      N.vals[hidden[i]].forEach((x) => rec(i + 1, Object.assign({}, asg, { [hidden[i]]: x })));
    };
    rec(0, Object.assign({}, ev, { [q]: qv }));
    dist.push(tot);
  });
  const z = dist.reduce((a, b) => a + b, 0);
  return { raw: dist, post: dist.map((x) => x / z), hidden };
}
function bnSample(N, ev, mode) {
  const asg = {}; let w = 1;
  for (const v of N.vars) {
    if (mode === 'lw' && v in ev) { asg[v] = ev[v]; w *= bnP(N, v, ev[v], asg); continue; }
    let r = Math.random(), x = N.vals[v][N.vals[v].length - 1];
    for (const val of N.vals[v]) { r -= bnP(N, v, val, asg); if (r <= 0) { x = val; break; } }
    asg[v] = x;
  }
  return { asg, w };
}
function bnPicture(N, ev, q) {
  const k = [];
  N.vars.forEach((v) => N.par[v].forEach((p) => { const a = N.pos[p], b = N.pos[v], u = D.unit(a, b); k.push(D.line([[a[0] + u[0] * 30, a[1] + u[1] * 22], [b[0] - u[0] * 30, b[1] - u[1] * 24]], { end: 'arrow' })); }));
  N.vars.forEach((v) => { const [x, y] = N.pos[v]; k.push(sv('g', { class: 'bn-node' + (v in ev ? ' ev' : '') + (v === q ? ' q' : '') }, sv('ellipse', { cx: x, cy: y, rx: 62, ry: 22 }), D.T(x, y - (v in ev ? 6 : 0), N.label[v], 'dg-t'), v in ev ? D.T(x, y + 9, '= ' + ev[v], 'dg-s') : null)); });
  return svgEl(N.w, N.hh, 'Bayesian network', k, 'ai-bn');
}
DEMOS['bn'] = (root) => {
  const N = root.getAttribute('data-net') === 'alarm' ? BN_ALARM : BN_TRAIN;
  let q = root.getAttribute('data-q') || N.vars[N.vars.length - 1], ev = JSON.parse(root.getAttribute('data-ev') || '{}');
  const pic = h('div', { class: 'ai-graph-box' }), side = h('div', { class: 'ai-side' }), ctl = h('div', { class: 'row' }), joint = h('div', { class: 'ai-out' });
  function paint() {
    put(ctl, field('query', selectEl(N.vars.map((v) => ({ v, l: N.label[v] })), q, (v) => { q = v; delete ev[v]; paint(); })),
      ...N.vars.filter((v) => v !== q).map((v) => field(N.label[v], selectEl([{ v: '', l: '(unknown)' }].concat(N.vals[v].map((x) => ({ v: x, l: x }))), ev[v] || '', (x) => { if (x) ev[v] = x; else delete ev[v]; paint(); }))));
    put(pic, bnPicture(N, ev, q));
    const r = bnEnum(N, q, ev);
    const evTxt = Object.entries(ev).map(([k, v]) => `${N.label[k]} = ${v}`).join(', ');
    put(side, h('h4', null, `P(${N.label[q]}${evTxt ? ' | ' + evTxt : ''})`),
      tableEl([N.label[q], 'unnormalized', 'probability'], N.vals[q].map((x, i) => [x, r.raw[i].toExponential(3), h('b', null, fx(r.post[i], 4))])),
      h('p', { class: 'small' }, r.hidden.length ? `Enumeration sums over the hidden variable${r.hidden.length > 1 ? 's' : ''} ${r.hidden.map((v) => N.label[v]).join(', ')}, then normalizes with α.` : 'No hidden variables: just normalize.'));
    const full = N.vars.every((v) => v === q || v in ev);
    clear(joint);
    if (full) {
      const asg = Object.assign({}, ev, { [q]: N.vals[q][0] });
      const parts = N.vars.map((v) => `P(${N.label[v]} = ${asg[v]}${N.par[v].length ? ' | ' + N.par[v].map((p) => asg[p]).join(', ') : ''})`);
      const nums = N.vars.map((v) => bnP(N, v, asg[v], asg));
      joint.append(h('p', { class: 'small' }, h('b', null, 'Joint probability of one full assignment (chain rule): '), parts.join(' × '), ` = ${nums.join(' × ')} = ${fx(nums.reduce((a, b) => a * b, 1), 8)}`));
    }
  }
  root.append(demoBox('Inference by enumeration', 'Pick a query variable and set any evidence. The exact posterior comes from multiplying the CPT entries along every full assignment and summing out the hidden variables.', ctl, h('div', { class: 'ai-split' }, pic, side), joint));
  paint();
};

DEMOS['sampling'] = (root) => {
  const N = BN_TRAIN;
  let mode = 'rej', samples = [], q = 'Rain', qv = 'light', ev = { Train: 'on time' };
  const out = h('div', { class: 'ai-out' }), list = h('div');
  const exact = () => { const r = bnEnum(N, q, ev); return r.post[N.vals[q].indexOf(qv)]; };
  function add(n) { for (let i = 0; i < n; i++) samples.push(bnSample(N, ev, mode === 'lw' ? 'lw' : 'prior')); paint(); }
  function paint() {
    const ok = (s) => mode === 'prior' || mode === 'lw' || Object.entries(ev).every(([k, v]) => s.asg[k] === v);
    let num = 0, den = 0;
    samples.forEach((s) => { if (mode === 'prior') { den++; if (s.asg[q] === qv) num++; return; } if (!ok(s)) return; const w = mode === 'lw' ? s.w : 1; den += w; if (s.asg[q] === qv) num += w; });
    const target = mode === 'prior' ? (() => { const r = bnEnum(N, q, {}); return r.post[N.vals[q].indexOf(qv)]; })() : exact();
    put(out, h('div', { class: 'row tight' }, kv('samples', samples.length), mode === 'rej' ? kv('kept (match evidence)', samples.filter(ok).length) : null,
      kv('estimate', den ? fx(num / den, 3) : '—'), kv('exact', fx(target, 3))),
      h('p', { class: 'small' }, mode === 'prior' ? `Estimating P(${q} = ${qv}) with no evidence: the fraction of samples with ${q} = ${qv}.` :
        mode === 'rej' ? `Estimating P(${q} = ${qv} | Train = on time): samples where the train was delayed are rejected.` : `Likelihood weighting: Train is fixed to on time, and each sample is weighted by P(Train = on time | its Rain and Maintenance).`));
    put(list, tableEl(['#', 'Rain', 'Maintenance', 'Train', 'Appointment', mode === 'lw' ? 'weight' : 'kept?'], samples.slice(-8).map((s, i) => [String(samples.length - Math.min(8, samples.length) + i + 1), s.asg.Rain, s.asg.Maint, s.asg.Train, s.asg.Appt,
      mode === 'lw' ? fx(s.w, 2) : mode === 'prior' ? '✓' : ok(s) ? '✓' : '✗ reject'])));
  }
  const mSeg = seg([{ v: 'prior', l: 'Prior sampling' }, { v: 'rej', l: 'Rejection sampling' }, { v: 'lw', l: 'Likelihood weighting' }], mode, (v) => { mode = v; samples = []; paint(); });
  root.append(demoBox('Approximate inference by sampling', 'Draw samples from the train network in topological order (Rain, Maintenance, Train, Appointment). With more samples the estimate approaches the exact answer.',
    h('div', { class: 'row' }, mSeg.el), h('div', { class: 'row' }, btn('1 sample', () => add(1)), btn('10 samples', () => add(10)), btn('1000 samples', () => add(1000), 'pri'), btn('Clear', () => { samples = []; paint(); })), out, list));
  paint();
};

DEMOS['markov'] = (root) => {
  let T = [[0.8, 0.2], [0.3, 0.7]], x0 = [1, 0], n = 5, seq = 'SSRRR';
  const out = h('div', { class: 'ai-out' }), ins = h('div', { class: 'row' }), seqOut = h('div', { class: 'ai-out' });
  const S = ['Sunny', 'Rainy'];
  function paint() {
    let x = x0.slice(); const rows = [['0', fx(x[0]), fx(x[1])]];
    for (let t = 1; t <= n; t++) { x = [x[0] * T[0][0] + x[1] * T[1][0], x[0] * T[0][1] + x[1] * T[1][1]]; rows.push([String(t), fx(x[0], 4), fx(x[1], 4)]); }
    put(out, tableEl(['Day t', 'P(Sunny)', 'P(Rainy)'], rows), h('p', { class: 'small' }, 'Each row is the previous row times the transition matrix: P(Xₜ₊₁ = j) = Σᵢ P(Xₜ = i) · T[i][j].'));
    const s = seq.toUpperCase().replace(/[^SR]/g, ''), idx = (c) => (c === 'S' ? 0 : 1);
    if (s.length) {
      let p = x0[idx(s[0])]; const parts = [`P(${S[idx(s[0])]}) = ${x0[idx(s[0])]}`];
      for (let i = 1; i < s.length; i++) { const t = T[idx(s[i - 1])][idx(s[i])]; p *= t; parts.push(`P(${s[i]} | ${s[i - 1]}) = ${t}`); }
      put(seqOut, h('p', null, h('b', null, `P(${s.split('').join(' → ')}) = `), parts.join(' × '), ` = ${fx(p, 5)}`));
    } else clear(seqOut);
  }
  const cell = (i, j) => numInput(T[i][j], { min: 0, max: 1, step: 0.05, style: { width: '80px' }, oninput: (e) => { T[i][j] = Math.max(0, Math.min(1, +e.target.value)); T[i][1 - j] = +(1 - T[i][j]).toFixed(4); paint(); put(ins, ...mk()); } });
  const mk = () => [field('P(Sunny → Sunny)', cell(0, 0)), field('P(Rainy → Sunny)', cell(1, 0)), field('today', selectEl([{ v: 's', l: 'Sunny' }, { v: 'r', l: 'Rainy' }], x0[0] ? 's' : 'r', (v) => { x0 = v === 's' ? [1, 0] : [0, 1]; paint(); })),
    field('days ahead', numInput(n, { min: 1, max: 30, oninput: (e) => { n = Math.max(1, Math.min(30, +e.target.value || 1)); paint(); } })),
    field('sequence (S/R)', textInput(seq, { style: { width: '120px' }, oninput: (e) => { seq = e.target.value; paint(); } }))];
  ins.append(...mk());
  root.append(demoBox('A Markov chain for the weather', 'The transition model: sunny stays sunny with 0.8, rainy turns sunny with 0.3. Predict the distribution for later days, or the probability of a whole sequence.', ins, out, seqOut));
  paint();
};

DEMOS['hmm'] = (root) => {
  /* HMM: hidden Rainy/Sunny, observed Umbrella/No umbrella */
  const S = ['Rainy', 'Sunny'], pi = [0.6, 0.4], T = [[0.7, 0.3], [0.4, 0.6]], E = { U: [0.8, 0.2], N: [0.2, 0.8] };
  let obs = 'UNU';
  const out = h('div', { class: 'ai-out' });
  function paint() {
    const o = obs.toUpperCase().replace(/[^UN]/g, '').split('');
    if (!o.length) { clear(out); return; }
    /* filtering (forward algorithm) and Viterbi */
    let f = [pi[0] * E[o[0]][0], pi[1] * E[o[0]][1]], v = f.slice(); const back = [], fr = [], vr = [];
    const norm = (a) => { const z = a[0] + a[1]; return [a[0] / z, a[1] / z]; };
    fr.push(norm(f)); vr.push(v.slice());
    for (let t = 1; t < o.length; t++) {
      const fn = [0, 1].map((j) => (f[0] * T[0][j] + f[1] * T[1][j]) * E[o[t]][j]); f = fn; fr.push(norm(f));
      const bp = [], vn = [0, 1].map((j) => { const a = v[0] * T[0][j], b = v[1] * T[1][j]; bp.push(a >= b ? 0 : 1); return Math.max(a, b) * E[o[t]][j]; });
      back.push(bp); v = vn; vr.push(v.slice());
    }
    let last = v[0] >= v[1] ? 0 : 1; const path = [last];
    for (let t = back.length - 1; t >= 0; t--) { last = back[t][last]; path.unshift(last); }
    put(out, tableEl(['Day', 'Observed', 'Filtering P(Rainy | e₁..ₜ)', 'Viterbi best score: Rainy', 'Viterbi best score: Sunny'], o.map((x, t) => [String(t + 1), x === 'U' ? 'umbrella' : 'no umbrella', fx(fr[t][0], 4), fx(vr[t][0], 5), fx(vr[t][1], 5)])),
      h('p', null, h('b', null, 'Most likely weather sequence (Viterbi): '), path.map((s) => S[s]).join(' → '), ` with probability ${fx(Math.max(...v), 6)}.`),
      o.join('') === 'UNU' ? h('p', { class: 'small' }, 'Check: P(Q = Rainy, Sunny, Rainy and O = U, N, U) = (0.6 × 0.8) × (0.3 × 0.8) × (0.4 × 0.8) = 0.48 × 0.24 × 0.32 = 0.036864.') : null);
  }
  root.append(demoBox('Hidden Markov model: umbrella world', 'Hidden: Rainy or Sunny. Observed: whether the person carries an umbrella. Initial P(Rainy) = 0.6; Rainy stays Rainy with 0.7, Sunny turns Rainy with 0.4; P(umbrella | Rainy) = 0.8, P(umbrella | Sunny) = 0.2.',
    h('div', { class: 'row' }, field('observations (U = umbrella, N = none)', textInput(obs, { style: { width: '180px' }, oninput: (e) => { obs = e.target.value; paint(); } }))), out));
  paint();
};

/* ================= Topic 8: fuzzy logic ================= */
function fuzzyChart(W, Hh, xmin, xmax, sets, opts) {
  opts = opts || {};
  const legend = sets.filter((s) => s.label && s.label.length > 5), top = legend.length ? 22 : 0;
  Hh += top;
  const X = (x) => 40 + ((x - xmin) / (xmax - xmin)) * (W - 60), Y = (m) => Hh - 26 - m * (Hh - 50 - top), k = [];
  let lx = 44; legend.forEach((s) => { const i = sets.indexOf(s); k.push(D.line([[lx, 11], [lx + 18, 11]], { cls: 'fz-line f' + i + (s.dash ? ' dash' : '') }), D.T(lx + 24, 11, s.label, 'dg-s fz-lab f' + i, 'start')); lx += 34 + s.label.length * 6.6; });
  k.push(D.line([[40, Y(0)], [W - 20, Y(0)]], { cls: 'dg-thin' }), D.line([[40, Y(0)], [40, Y(1)]], { cls: 'dg-thin' }), D.T(34, Y(1), '1', 'dg-s', 'end'), D.T(34, Y(0), '0', 'dg-s', 'end'));
  for (let t = 0; t <= 4; t++) { const x = xmin + (t / 4) * (xmax - xmin); k.push(D.T(X(x), Hh - 10, String(Math.round(x)), 'dg-s')); }
  sets.forEach((s, i) => {
    const pts = []; for (let j = 0; j <= 120; j++) { const x = xmin + (j / 120) * (xmax - xmin); pts.push([X(x), Y(s.f(x))]); }
    if (s.fill) k.push(sv('path', { d: 'M' + X(xmin) + ' ' + Y(0) + ' ' + pts.map((p) => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ` L${X(xmax)} ${Y(0)} Z`, class: 'fz-fill f' + i }));
    k.push(sv('path', { d: 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L'), class: 'fz-line f' + i + (s.dash ? ' dash' : '') }));
    if (s.label && s.label.length <= 5) k.push(D.T(X(s.lx), Y(s.f(s.lx)) - 10, s.label, 'dg-s fz-lab f' + i));
  });
  if (opts.mark != null) k.push(D.line([[X(opts.mark), Y(0)], [X(opts.mark), Y(1.04)]], { cls: 'dg-acc' }), D.T(X(opts.mark), Y(1.08), opts.markLabel || String(opts.mark), 'dg-t'));
  return svgEl(W, Hh, opts.title || 'Membership functions', k, 'ai-fz');
}
const lerp = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, fa] = pts[i - 1], [b, fb] = pts[i]; return fa + (fb - fa) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
DEMOS['fuzzy-tall'] = (root) => {
  /* table of "tall men": crisp (>= 180 cm) and fuzzy degrees, joined by straight lines */
  const tbl = [[152, 0], [155, 0.01], [158, 0.06], [167, 0.15], [172, 0.24], [179, 0.78], [181, 0.82], [198, 0.98], [205, 1], [208, 1]];
  const fz = lerp(tbl), crisp = (x) => (x >= 180 ? 1 : 0);
  let hgt = 179;
  const pic = h('div'), out = h('div', { class: 'row tight' });
  function paint() {
    put(pic, fuzzyChart(560, 220, 150, 210, [{ f: crisp, label: 'crisp: tall if ≥ 180 cm', lx: 195, dash: true }, { f: fz, label: 'fuzzy: degree of “tall”', lx: 165 }], { mark: hgt, markLabel: hgt + ' cm', title: 'Tall men' }));
    put(out, kv('height', hgt + ' cm'), kv('crisp membership', crisp(hgt)), kv('fuzzy membership', fx(fz(hgt), 2)));
  }
  root.append(demoBox('Crisp and fuzzy sets: “tall men”', 'Drag the slider. A crisp set jumps from 0 to 1 at 180 cm; the fuzzy set changes gradually, so 179 cm and 181 cm are almost equally tall (0.78 and 0.82).',
    h('input', { type: 'range', min: 150, max: 210, value: hgt, class: 'ai-range', oninput: (e) => { hgt = +e.target.value; paint(); } }), pic, out));
  paint();
};
DEMOS['fuzzy-ops'] = (root) => {
  const A = lerp([[0, 0], [20, 1], [40, 1], [60, 0]]), B = lerp([[30, 0], [55, 1], [80, 1], [100, 0]]);
  let op = 'and';
  const pic = h('div');
  function paint() {
    const f = op === 'and' ? (x) => Math.min(A(x), B(x)) : op === 'or' ? (x) => Math.max(A(x), B(x)) : (x) => 1 - A(x);
    const name = op === 'and' ? 'A ∩ B = min(μA, μB)' : op === 'or' ? 'A ∪ B = max(μA, μB)' : 'not A = 1 − μA';
    put(pic, fuzzyChart(560, 220, 0, 100, [{ f: A, label: 'A', lx: 10 }, { f: B, label: 'B', lx: 90 }, { f, fill: true, label: name, lx: op === 'not' ? 80 : 45 }], { title: name }));
  }
  root.append(demoBox('Fuzzy set operations', 'Intersection (AND) takes the minimum of the two memberships, union (OR) the maximum, complement (NOT) one minus the membership.',
    h('div', { class: 'row' }, seg([{ v: 'and', l: 'AND (intersection)' }, { v: 'or', l: 'OR (union)' }, { v: 'not', l: 'NOT A (complement)' }], op, (v) => { op = v; paint(); }).el), pic));
  paint();
};
DEMOS['fuzzy-heater'] = (root) => {
  /* cold(18) = 0.8, warm(18) = 0.2; centres Low = 20 %, High = 90 % → 76 % */
  const cold = lerp([[15, 1], [30, 0]]), warm = lerp([[15, 0], [30, 1]]);
  const low = lerp([[0, 0], [10, 1], [30, 1], [45, 0]]), high = lerp([[60, 0], [80, 1], [100, 1]]);
  let t = 18;
  const inPic = h('div'), outPic = h('div'), steps = h('div', { class: 'ai-out' });
  function paint() {
    const c = cold(t), w = warm(t);
    const agg = (x) => Math.max(Math.min(w, low(x)), Math.min(c, high(x)));
    let num = 0, den = 0; for (let x = 0; x <= 100; x += 0.5) { num += x * agg(x); den += agg(x); }
    const centroid = den ? num / den : 0, wavg = (w * 20 + c * 90) / (w + c || 1);
    put(inPic, fuzzyChart(520, 200, 0, 40, [{ f: cold, label: 'Cold', lx: 8 }, { f: warm, label: 'Warm', lx: 36 }], { mark: t, markLabel: t + ' °C', title: 'Room temperature' }));
    put(outPic, fuzzyChart(520, 200, 0, 100, [{ f: low, label: 'Low', lx: 20, dash: true }, { f: high, label: 'High', lx: 90, dash: true }, { f: agg, fill: true, label: 'aggregated output', lx: 55 }], { mark: Math.round(wavg), markLabel: Math.round(wavg) + ' %', title: 'Heater power' }));
    put(steps, h('ol', null,
      h('li', null, h('b', null, 'Fuzzification: '), `μ(Cold) = ${fx(c, 2)}, μ(Warm) = ${fx(w, 2)}.`),
      h('li', null, h('b', null, 'Rule evaluation: '), `IF Cold THEN High → High clipped at ${fx(c, 2)}; IF Warm THEN Low → Low clipped at ${fx(w, 2)}.`),
      h('li', null, h('b', null, 'Aggregation: '), 'the clipped shapes are joined with max (shaded).'),
      h('li', null, h('b', null, 'Defuzzification: '), `weighted average of the centres = (${fx(w, 2)} × 20 + ${fx(c, 2)} × 90) / (${fx(w, 2)} + ${fx(c, 2)}) = `, h('b', null, fx(wavg, 1) + ' %'), `; centroid of the shaded area = ${fx(centroid, 1)} %.`)));
  }
  root.append(demoBox('A fuzzy heater controller', 'Two rules: IF temperature is Cold THEN power is High; IF temperature is Warm THEN power is Low. Move the temperature and follow the four steps of Mamdani inference.',
    h('input', { type: 'range', min: 0, max: 40, value: t, class: 'ai-range', oninput: (e) => { t = +e.target.value; paint(); } }), h('div', { class: 'ai-split' }, inPic, outPic), steps));
  paint();
};
DEMOS['fuzzy-risk'] = (root) => {
  /* project-risk example (Negnevitsky): funding 35 %, staffing 60 % → risk 67.4 % */
  const inad = lerp([[20, 1], [50, 0]]), marg = lerp([[30, 0], [55, 1], [80, 0]]), adeq = lerp([[60, 0], [90, 1]]);
  const small = lerp([[30, 1], [190 / 3, 0]]), large = lerp([[25, 0], [75, 1]]);
  let fund = 35, staff = 60;
  const out = h('div', { class: 'ai-out' }), pics = h('div', { class: 'ai-split' });
  function paint() {
    const A1 = inad(fund), A2 = marg(fund), A3 = adeq(fund), B1 = small(staff), B2 = large(staff);
    const c1 = Math.max(A3, B1), c2 = Math.min(A2, B2), c3 = A1;
    const pts = [[0, c1], [10, c1], [20, c1], [30, c2], [40, c2], [50, c2], [60, c2], [70, c3], [80, c3], [90, c3], [100, c3]];
    const num = pts.reduce((s, [x, m]) => s + x * m, 0), den = pts.reduce((s, [, m]) => s + m, 0), cog = den ? num / den : 0;
    put(pics, fuzzyChart(400, 180, 0, 100, [{ f: inad, label: 'inadequate', lx: 15 }, { f: marg, label: 'marginal', lx: 55 }, { f: adeq, label: 'adequate', lx: 92 }], { mark: fund, markLabel: 'funding ' + fund + ' %', title: 'Project funding' }),
      fuzzyChart(400, 180, 0, 100, [{ f: small, label: 'small', lx: 20 }, { f: large, label: 'large', lx: 85 }], { mark: staff, markLabel: 'staffing ' + staff + ' %', title: 'Project staffing' }));
    put(out, tableEl(['Rule', 'Antecedent', 'Strength', 'Consequent'], [
      ['1', `funding adequate (${fx(A3, 2)}) OR staffing small (${fx(B1, 2)})`, `max = ${fx(c1, 2)}`, 'risk low'],
      ['2', `funding marginal (${fx(A2, 2)}) AND staffing large (${fx(B2, 2)})`, `min = ${fx(c2, 2)}`, 'risk normal'],
      ['3', `funding inadequate (${fx(A1, 2)})`, fx(c3, 2), 'risk high']]),
      h('div', { class: 'formula' }, `COG = Σ x·μ(x) / Σ μ(x) over x = 0, 10, …, 100 = ${fx(num, 1)} / ${fx(den, 2)} = ${fx(cog, 1)} %`),
      h('p', null, h('b', null, `Risk ≈ ${fx(cog, 1)} %`), fund === 35 && staff === 60 ? ' — the 67.4 % of the worked example.' : ''));
  }
  root.append(demoBox('Two inputs, three rules: project risk', 'A worked example. Funding 35 % and staffing 60 % give A1 = 0.5, A2 = 0.2, B1 = 0.1, B2 = 0.7. Change the inputs to see every step update.',
    h('div', { class: 'row' }, field('funding %', h('input', { type: 'range', min: 0, max: 100, value: fund, class: 'ai-range', oninput: (e) => { fund = +e.target.value; paint(); } })),
      field('staffing %', h('input', { type: 'range', min: 0, max: 100, value: staff, class: 'ai-range', oninput: (e) => { staff = +e.target.value; paint(); } }))), pics, out));
  paint();
};

/* ================= Topic 9: MDPs and reinforcement learning ================= */
const MDP3 = {   /* MDP: S2 is terminal, γ = 0.9 */
  S: ['S0', 'S1'], A: ['L', 'R'], g: 0.9,
  T: { S0: { L: [['S1', 1, -1]], R: [['S2', 1, 10]] }, S1: { L: [['S0', 0.8, -1], ['S2', 0.2, 5]], R: [['S1', 0.1, -2], ['S2', 0.9, 8]] } }
};
DEMOS['mdp3'] = (root) => {
  let mode = 'vi';
  const out = h('div', { class: 'ai-out' });
  const V0 = () => ({ S0: 0, S1: 0, S2: 0 });
  const Q = (V, s, a, g) => MDP3.T[s][a].reduce((sum, [s2, p, r]) => sum + p * (r + g * V[s2]), 0);
  function paint() {
    clear(out);
    if (mode === 'vi') {
      let V = V0(); const rows = [['0', '0', '0', '—', '—']];
      for (let k = 1; k <= 8; k++) {
        const q = { S0: MDP3.A.map((a) => Q(V, 'S0', a, MDP3.g)), S1: MDP3.A.map((a) => Q(V, 'S1', a, MDP3.g)) };
        V = { S0: Math.max(...q.S0), S1: Math.max(...q.S1), S2: 0 };
        rows.push([String(k), fx(V.S0, 4), fx(V.S1, 4), `L ${fx(q.S0[0], 3)}, R ${fx(q.S0[1], 3)}`, `L ${fx(q.S1[0], 3)}, R ${fx(q.S1[1], 3)}`]);
      }
      out.append(tableEl(['k', 'V_k(S0)', 'V_k(S1)', 'Q(S0, ·) used', 'Q(S1, ·) used'], rows),
        h('p', null, 'V(S0) settles at 10 after one iteration; V(S1) approaches 7/0.91 ≈ 7.6923. The optimal policy is π*(S0) = Right, π*(S1) = Right.'));
    } else if (mode === 'pe') {
      const v1 = 7 / 0.91, v0 = -1 + 0.9 * v1;
      out.append(h('p', null, 'Fixed policy π: S0 → Left, S1 → Right. Solve the two Bellman expectation equations:'),
        h('div', { class: 'formula' }, 'V(S0) = −1 + 0.9 V(S1)<br>V(S1) = 0.1 (−2 + 0.9 V(S1)) + 0.9 (8 + 0) = 7.0 + 0.09 V(S1)'),
        h('p', null, `So 0.91 V(S1) = 7.0 → V(S1) = ${fx(v1, 4)}, and V(S0) = −1 + 0.9 × ${fx(v1, 4)} = ${fx(v0, 4)}.`),
        tableEl(['Q^π(s, a)', 'Left', 'Right'], [['S0', fx(Q({ S0: v0, S1: v1, S2: 0 }, 'S0', 'L', 0.9), 4), fx(Q({ S0: v0, S1: v1, S2: 0 }, 'S0', 'R', 0.9), 4)], ['S1', fx(Q({ S0: v0, S1: v1, S2: 0 }, 'S1', 'L', 0.9), 4), fx(Q({ S0: v0, S1: v1, S2: 0 }, 'S1', 'R', 0.9), 4)]]),
        h('p', { class: 'small' }, 'Q^π(S0, Right) = 10 > V^π(S0): switching S0 to Right improves the policy (policy improvement).'));
    } else {
      const exps = [['S0', 'R', 10, 'S2'], ['S0', 'L', -1, 'S1'], ['S1', 'R', -2, 'S1'], ['S1', 'R', 8, 'S2'], ['S1', 'L', -1, 'S0'], ['S0', 'R', 10, 'S2'], ['S1', 'L', 5, 'S2'], ['S0', 'L', -1, 'S1'], ['S1', 'R', 8, 'S2']];
      const q = { S0: { L: 0, R: 0 }, S1: { L: 0, R: 0 } }, rows = [];
      exps.forEach(([s, a, r, s2], i) => {
        const nxt = s2 === 'S2' ? 0 : Math.max(q[s2].L, q[s2].R), old = q[s][a];
        q[s][a] = old + 0.1 * (r + 0.9 * nxt - old);
        rows.push([String(i + 1), `(${s}, ${a === 'L' ? 'Left' : 'Right'}, ${r}, ${s2})`, `${fx(old, 4)} + 0.1 × (${r} + 0.9 × ${fx(nxt, 4)} − ${fx(old, 4)}) = ${fx(q[s][a], 4)}`, `${fx(q.S0.L, 3)} / ${fx(q.S0.R, 3)}`, `${fx(q.S1.L, 3)} / ${fx(q.S1.R, 3)}`]);
      });
      out.append(tableEl(['#', 'Experience (s, a, r, s′)', 'Update of Q(s, a)', 'Q(S0, L / R)', 'Q(S1, L / R)'], rows), h('p', { class: 'small' }, 'α = 0.1, γ = 0.9, all Q start at 0. The first three rows are the worked example’s experiences; S2 is terminal, so max Q(S2, ·) = 0.'));
    }
  }
  root.append(demoBox('A three-state MDP', 'From S0: Left → S1 (−1), Right → S2 (+10). From S1: Left → S0 with 0.8 (−1) or S2 with 0.2 (+5); Right → S1 with 0.1 (−2) or S2 with 0.9 (+8). γ = 0.9.',
    h('div', { class: 'row' }, seg([{ v: 'pe', l: 'Policy evaluation' }, { v: 'vi', l: 'Value iteration' }, { v: 'ql', l: 'Q-learning updates' }], mode, (v) => { mode = v; paint(); }).el), out));
  paint();
};

DEMOS['gridworld'] = (root) => {
  /* 4 × 3 grid, wall at (2,2), +1 at (4,3), −1 at (4,2); noise 0.2 */
  const W = 4, H = 3, wall = '1,1', term = { '3,0': 1, '3,1': -1 };   /* x, y with y = 0 at the top */
  let gamma = 0.9, living = 0, noise = 0.2, mode = root.getAttribute('data-mode') || 'vi', k = 0, V, Qt, eps = 0.2, alpha = 0.5, episodes = 0, timer = null;
  const ACT = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }, ARROW = { N: '↑', E: '→', S: '↓', W: '←' };
  const cellsList = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (`${x},${y}` !== wall) cellsList.push([x, y]);
  const moveTo = (x, y, a) => { const nx = x + ACT[a][0], ny = y + ACT[a][1]; return nx < 0 || ny < 0 || nx >= W || ny >= H || `${nx},${ny}` === wall ? [x, y] : [nx, ny]; };
  const outcomes = (x, y, a) => { const side = a === 'N' || a === 'S' ? ['E', 'W'] : ['N', 'S']; return [[moveTo(x, y, a), 1 - noise], [moveTo(x, y, side[0]), noise / 2], [moveTo(x, y, side[1]), noise / 2]]; };
  function reset() { V = {}; Qt = {}; cellsList.forEach(([x, y]) => { V[`${x},${y}`] = 0; Qt[`${x},${y}`] = { N: 0, E: 0, S: 0, W: 0 }; }); k = 0; episodes = 0; }
  const qOf = (x, y, a, Vv) => outcomes(x, y, a).reduce((s, [[nx, ny], p]) => s + p * (living + gamma * Vv[`${nx},${ny}`]), 0);
  function viStep() {
    const nv = {};
    cellsList.forEach(([x, y]) => { const key = `${x},${y}`; nv[key] = key in term ? term[key] : Math.max(...Object.keys(ACT).map((a) => qOf(x, y, a, V))); });
    V = nv; k++;
  }
  function episode() {
    let [x, y] = [0, 2];
    for (let t = 0; t < 100; t++) {
      const key = `${x},${y}`;
      if (key in term) { Qt[key] = { N: term[key], E: term[key], S: term[key], W: term[key] }; break; }
      const q = Qt[key], a = Math.random() < eps ? pick(Object.keys(ACT)) : Object.keys(ACT).reduce((b, c) => (q[c] > q[b] ? c : b));
      let r = Math.random(), next = null; for (const [p2, p] of outcomes(x, y, a)) { r -= p; if (r <= 0) { next = p2; break; } } next = next || [x, y];
      const nk = `${next[0]},${next[1]}`, target = living + gamma * (nk in term ? term[nk] : Math.max(...Object.values(Qt[nk])));
      q[a] += alpha * (target - q[a]);
      [x, y] = next;
    }
    episodes++;
  }
  const grid = h('div', { class: 'gw', style: { gridTemplateColumns: `repeat(${W}, 1fr)` } }), stats = h('div', { class: 'row tight' });
  function paint() {
    clear(grid);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const key = `${x},${y}`;
      if (key === wall) { grid.append(h('div', { class: 'gw-c wall' })); continue; }
      const v = mode === 'vi' ? V[key] : key in term ? term[key] : Math.max(...Object.values(Qt[key]));
      const best = key in term ? '' : mode === 'vi' ? Object.keys(ACT).reduce((b, c) => (qOf(x, y, c, V) > qOf(x, y, b, V) ? c : b)) : Object.keys(ACT).reduce((b, c) => (Qt[key][c] > Qt[key][b] ? c : b));
      const shade = Math.max(-1, Math.min(1, v));
      grid.append(h('div', { class: 'gw-c' + (key in term ? (term[key] > 0 ? ' win' : ' lose') : ''), style: { '--v': String(shade) } },
        h('b', null, fx(v, 2)), key in term ? h('small', null, term[key] > 0 ? 'exit +1' : 'exit −1') : h('span', { class: 'gw-a' }, (mode === 'ql' && Math.max(...Object.values(Qt[key])) === 0 && Math.min(...Object.values(Qt[key])) === 0) ? '·' : ARROW[best]),
        x === 0 && y === 2 ? h('small', null, 'start') : null));
    }
    put(stats, mode === 'vi' ? kv('iterations k', k) : kv('episodes', episodes), kv('γ', gamma), kv('living reward', living), kv('noise', noise));
  }
  const kids = h('div', { class: 'row' });
  function controls() {
    put(kids, ...(mode === 'vi' ? [btn('One iteration', () => { viStep(); paint(); }, 'pri'), btn('10 iterations', () => { for (let i = 0; i < 10; i++) viStep(); paint(); }), btn('Reset', () => { reset(); paint(); })]
      : [btn('1 episode', () => { episode(); paint(); }, 'pri'), btn('100 episodes', () => { for (let i = 0; i < 100; i++) episode(); paint(); }), btn('Reset', () => { reset(); paint(); }),
        field('ε (explore)', numInput(eps, { min: 0, max: 1, step: 0.05, oninput: (e) => { eps = Math.max(0, Math.min(1, +e.target.value)); } })),
        field('α (learning rate)', numInput(alpha, { min: 0.01, max: 1, step: 0.05, oninput: (e) => { alpha = Math.max(0.01, Math.min(1, +e.target.value)); } }))]));
  }
  const params = h('div', { class: 'row' }, field('γ (discount)', numInput(gamma, { min: 0, max: 1, step: 0.05, oninput: (e) => { gamma = Math.max(0, Math.min(1, +e.target.value)); reset(); paint(); } })),
    field('living reward', numInput(living, { step: 0.01, oninput: (e) => { living = +e.target.value || 0; reset(); paint(); } })),
    field('noise', numInput(noise, { min: 0, max: 0.8, step: 0.05, oninput: (e) => { noise = Math.max(0, Math.min(0.8, +e.target.value)); reset(); paint(); } })));
  const mSeg = seg([{ v: 'vi', l: 'Value iteration (model known)' }, { v: 'ql', l: 'Q-learning (model unknown)' }], mode, (v) => { mode = v; reset(); controls(); paint(); });
  root.append(demoBox('Gridworld', 'An action moves in the intended direction with probability 1 − noise and to each side otherwise; bumping into the wall or edge means staying put. Each cell shows its value and the best action.',
    root.getAttribute('data-fixed') ? null : h('div', { class: 'row' }, mSeg.el), params, kids, grid, stats));
  reset(); controls(); paint();
};

DEMOS['td'] = (root) => {
  /* γ = 1, α = 1/2; V(D) = 8. Observed B, east, C, −2 then C, east, D, −2 */
  const steps = [
    { V: { A: 0, B: 0, C: 0, D: 8, E: 0 }, msg: 'Start: every value is 0 except V(D) = 8.' },
    { V: { A: 0, B: -1, C: 0, D: 8, E: 0 }, msg: 'Transition (B, east, C, −2). Sample = −2 + 1 × V(C) = −2. V(B) ← (1 − ½) × 0 + ½ × (−2) = −1.', hl: 'B' },
    { V: { A: 0, B: -1, C: 3, D: 8, E: 0 }, msg: 'Transition (C, east, D, −2). Sample = −2 + 1 × V(D) = 6. V(C) ← ½ × 0 + ½ × 6 = 3.', hl: 'C' }];
  const pic = h('div', { class: 'td-grid' }), note = h('p', { class: 'ai-note' });
  const ctl = stepper(steps.length, (i) => {
    const s = steps[i];
    put(pic, ...['', 'A', '', 'B', 'C', 'D', '', 'E', ''].map((c) => (c ? h('div', { class: 'td-c' + (s.hl === c ? ' hl' : '') }, h('small', null, c), h('b', null, String(s.V[c]))) : h('div'))));
    note.textContent = s.msg;
  });
  root.append(demoBox('Temporal-difference value learning', 'V(s) ← (1 − α) V(s) + α [r + γ V(s′)]: each observed transition nudges one value toward the sample.', h('div', { class: 'formula' }, 'sample = R(s, π(s), s′) + γ V(s′)'), ctl.el, pic, note));
  ctl.go(0);
};

DEMOS['bandit'] = (root) => {
  /* exploration vs exploitation: three slot machines with unknown pay-off rates */
  const P = [0.3, 0.5, 0.7];
  let eps = 0.1, runs = [];
  const pic = h('div'), stats = h('div', { class: 'row tight' });
  function simulate(e, n, explore) {
    const cnt = [0, 0, 0], val = [0, 0, 0]; let regret = 0; const curve = [];
    for (let t = 1; t <= n; t++) {
      let a;
      if (explore) a = [0, 1, 2].reduce((b, c) => (val[c] + 1 / Math.sqrt(cnt[c] + 1) > val[b] + 1 / Math.sqrt(cnt[b] + 1) ? c : b));
      else a = Math.random() < e ? rnd(3) : [0, 1, 2].reduce((b, c) => (val[c] > val[b] ? c : b));
      const r = Math.random() < P[a] ? 1 : 0; cnt[a]++; val[a] += (r - val[a]) / cnt[a];
      regret += 0.7 - P[a]; if (t % 10 === 0) curve.push(regret);
    }
    return { curve, cnt, regret };
  }
  function paint() {
    runs = [['ε = 0 (never explore)', simulate(0, 1000)], [`ε = ${eps} (random exploration)`, simulate(eps, 1000)], ['ε = 0.5', simulate(0.5, 1000)], ['exploration function (optimism)', simulate(0, 1000, true)]];
    const W = 720, Hh = 210, mx = Math.max(1, ...runs.map((r) => r[1].regret)), X = (i) => 40 + i * (W - 280) / 99, Y = (v) => Hh - 24 - v / mx * (Hh - 40);
    const k = [D.line([[40, Y(0)], [W - 240, Y(0)]], { cls: 'dg-thin' }), D.T((W - 200) / 2, Hh - 6, 'pulls (0 → 1000)', 'dg-s'), D.T(36, Y(mx), fx(mx, 0), 'dg-s', 'end')];
    /* end labels: keep at least 15 px between them so close curves do not print on top of each other */
    const ly = runs.map(([, r], i) => ({ i, y: Y(r.regret) })).sort((a, b) => a.y - b.y);
    ly.forEach((o, j) => { if (j) o.y = Math.max(o.y, ly[j - 1].y + 15); });
    const over = ly.length ? ly[ly.length - 1].y - (Hh - 30) : 0; if (over > 0) ly.forEach((o) => { o.y -= over; });
    runs.forEach(([n, r], i) => { k.push(sv('path', { d: 'M' + r.curve.map((v, j) => X(j).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' L'), class: 'fz-line f' + i })); k.push(D.T(W - 232, ly.find((o) => o.i === i).y, n, 'dg-s fz-lab f' + i, 'start')); });
    put(pic, svgEl(W, Hh, 'Total regret', k, 'ai-fz'));
    put(stats, ...runs.map(([n, r]) => kv(n, `regret ${fx(r.regret, 0)}, best arm ${fx(100 * r.cnt[2] / 1000, 0)}%`)));
  }
  root.append(demoBox('Exploration and regret', 'Three slot machines pay 1 with probability 0.3, 0.5 and 0.7, but the agent does not know which is best. Regret adds up 0.7 − (rate of the arm pulled) every time. Never exploring can lock onto a bad arm; exploring forever keeps paying for it.',
    h('div', { class: 'row' }, field('ε', numInput(eps, { min: 0, max: 1, step: 0.05, oninput: (e) => { eps = Math.max(0, Math.min(1, +e.target.value)); } })), btn('Run 1000 pulls again', paint, 'pri')), pic, stats));
  paint();
};

/* ================= Topic 10: ethics ================= */
DEMOS['fairness'] = (root) => {
  /* a loan model's decisions for two groups of 100 applicants each */
  const g = { A: { tp: 40, fn: 10, fp: 10, tn: 40 }, B: { tp: 20, fn: 20, fp: 5, tn: 55 } };
  const out = h('div', { class: 'ai-out' }), ins = h('div', { class: 'ai-split' });
  const box = (name) => h('div', null, h('h4', null, 'Group ' + name), h('div', { class: 'row tight' }, ...['tp', 'fn', 'fp', 'tn'].map((k) => field({ tp: 'approved, repaid', fn: 'refused, would repay', fp: 'approved, defaulted', tn: 'refused, would default' }[k],
    numInput(g[name][k], { min: 0, style: { width: '80px' }, oninput: (e) => { g[name][k] = Math.max(0, +e.target.value || 0); paint(); } })))));
  ins.append(box('A'), box('B'));
  function paint() {
    const m = (x) => { const n = x.tp + x.fn + x.fp + x.tn || 1; return { appr: (x.tp + x.fp) / n, tpr: x.tp / (x.tp + x.fn || 1), fpr: x.fp / (x.fp + x.tn || 1), acc: (x.tp + x.tn) / n }; };
    const a = m(g.A), b = m(g.B);
    const flag = (d) => (Math.abs(d) > 0.1 ? h('b', { class: 'bad' }, ' unfair by this measure') : h('b', { class: 'good' }, ' within 0.1'));
    put(out, tableEl(['Measure', 'Group A', 'Group B', 'Difference'], [
      ['Approval rate (demographic parity)', fx(a.appr, 2), fx(b.appr, 2), h('span', null, fx(a.appr - b.appr, 2), flag(a.appr - b.appr))],
      ['True positive rate: approved among those who repay (equal opportunity)', fx(a.tpr, 2), fx(b.tpr, 2), h('span', null, fx(a.tpr - b.tpr, 2), flag(a.tpr - b.tpr))],
      ['False positive rate', fx(a.fpr, 2), fx(b.fpr, 2), fx(a.fpr - b.fpr, 2)],
      ['Accuracy', fx(a.acc, 2), fx(b.acc, 2), fx(a.acc - b.acc, 2)]]),
      h('p', { class: 'small' }, 'A model can be equally accurate for both groups and still refuse far more good applicants in one of them. Different fairness measures can conflict, so which one matters has to be decided, and explained, by people.'));
  }
  root.append(demoBox('Checking a loan model for bias', 'Each group has 100 applicants. Change the counts and watch the fairness measures.', ins, out));
  paint();
};
DEMOS['ethics-sort'] = (root) => scoreGame(root, 'Which principle is at stake?', 'Four principles: fairness, transparency, accountability and privacy.', [
  { t: 'A hiring model trained on past hires ranks women lower for engineering jobs.', a: 'fair', w: 'Biased training data leads to unequal treatment.' },
  { t: 'A bank cannot tell a customer why the model refused the loan.', a: 'trans', w: 'People affected should be able to know the “why”.' },
  { t: 'A self-driving car crashes and the maker, the software vendor and the owner each blame the others.', a: 'acc', w: 'Someone must own the outcome, with audit trails and governance.' },
  { t: 'A fitness app sells users’ location history to advertisers.', a: 'priv', w: 'Collect only what is needed and use it for the stated purpose.' },
  { t: 'Face recognition works well for light-skinned faces but makes many errors on dark-skinned faces.', a: 'fair', w: 'Unequal error rates across groups.' },
  { t: 'A chatbot keeps every conversation forever and uses it for training without asking.', a: 'priv', w: 'Data minimization and consent.' },
  { t: 'A hospital adopts an AI triage tool but no one is assigned to review its mistakes.', a: 'acc', w: 'Human oversight and clear responsibility are missing.' },
  { t: 'A credit model is a deep network nobody can interpret; regulators ask for reasons.', a: 'trans', w: 'Explainable AI (for example SHAP or LIME) can help.' }],
  [{ v: 'fair', l: 'Fairness' }, { v: 'trans', l: 'Transparency' }, { v: 'acc', l: 'Accountability' }, { v: 'priv', l: 'Privacy' }]);
DEMOS['alignment-sort'] = (root) => scoreGame(root, 'Alignment: what went wrong, and at which level?', 'Three levels at which alignment can fail.', [
  { t: 'Told to “remove all dirt”, a cleaning robot throws away the furniture too.', a: 'goal', w: 'The written goal misses what the designers obviously wanted.' },
  { t: 'A chatbot gives a confident, made-up answer instead of saying it does not know.', a: 'intent', w: 'The designers intended truthful, safe answers.' },
  { t: 'A recommender maximizes watch time and learns to promote outrage.', a: 'value', w: 'Watch time is a proxy; human well-being is the value that matters.' },
  { t: 'A self-driving car is rewarded for arriving fast and starts running red lights.', a: 'goal', w: 'Safety must be part of the goal, above speed.' },
  { t: 'A game agent finds a bug that gives infinite points instead of finishing the level.', a: 'goal', w: 'Reward hacking: the reward was a poor stand-in for the real goal.' }],
  [{ v: 'intent', l: 'Intent alignment' }, { v: 'goal', l: 'Goal alignment' }, { v: 'value', l: 'Value alignment' }]);
