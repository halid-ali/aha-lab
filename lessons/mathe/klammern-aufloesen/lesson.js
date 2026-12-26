/* Klammern auflösen: removing brackets around signed numbers.
 * Idea: the stick figure turns that the two signs decide.
 *   operation sign (orange) -> where it looks:   + right,   - left
 *   sign of the number (blue) -> how it runs:    + forward, - backward
 * So "- (-45)" is: look left, run backwards, arrive on the right. */
{
const {t, cue, still, walk, clamp, ease, sign, rnd, num, M} = Aha;

const texts = {
  tr: {title:'Parantez açma', chapters:['Soru','İki işaret','Çöp adam kuralı','Parantezleri aç','Hesapla','Kontrol'],
    opName:'İşlem işareti (Rechenzeichen)', sgName:'Sayının işareti (Vorzeichen)', opQ:'Turuncu işaret: nereye bakıyor?', sgQ:'Mavi işaret: nasıl koşuyor?',
    right:'sağa', left:'sola', fwd:'ileri', back:'geri geri', num:'Sayı', run:'Tekrar koştur', bigger:'büyür', smaller:'küçülür', same:'İşaretler aynı', diff:'İşaretler farklı',
    ok:'yan yana: kural geçerli', no:'arada sayı var: geçerli değil',
    lab:(o, s) => `${o > 0 ? 'Sağa' : 'Sola'} bakıyor, ${s > 0 ? 'ileri' : 'geri geri'} koşuyor: ${o * s > 0 ? 'sağa' : 'sola'} gidiyor. İşaretler ${o === s ? 'aynı' : 'farklı'}, yani ${o * s > 0 ? 'artı' : 'eksi'}.`,
    pick:'İki işaretin yerine hangisi gelir?', wrong:(o, s) => `Tekrar bak: ${o > 0 ? 'Sağa' : 'Sola'} bakıyor, ${s > 0 ? 'ileri' : 'geri geri'} koşuyor. Nereye gidiyor?`,
    calc:'Parantezler gitti! Şimdi hesapla.', nan:'Buraya bir sayı yaz, mesela −12.', bad:'Henüz değil. İşaretler doğru, bir daha hesapla.', flip:'Sayı doğru ama işaretine bir daha bak!',
    tip:(p, m) => m ? `Önce artıları topla: ${p}. Sonra eksileri çıkar: ${m}.` : `Hepsi artı: ${p}. Hepsini topla.`,
    ownBad:'Bunu okuyamadım. Böyle yaz: (-12) + (-7) - (+30). En fazla 6 sayı.'},
  de: {title:'Klammern auflösen', chapters:['Aufgabe','Zwei Zeichen','Die Regel','Klammern auflösen','Rechnen','Kontrolle'],
    opName:'Rechenzeichen', sgName:'Vorzeichen', opQ:'Rechenzeichen: Wohin schaut es?', sgQ:'Vorzeichen: Wie läuft es?',
    right:'rechts', left:'links', fwd:'vorwärts', back:'rückwärts', num:'Zahl', run:'Noch mal laufen', bigger:'größer', smaller:'kleiner', same:'Gleiche Zeichen', diff:'Verschiedene Zeichen',
    ok:'direkt nebeneinander: Regel gilt', no:'Zahl dazwischen: gilt nicht',
    lab:(o, s) => `Es schaut nach ${o > 0 ? 'rechts' : 'links'} und läuft ${s > 0 ? 'vorwärts' : 'rückwärts'}: Es kommt ${o * s > 0 ? 'rechts' : 'links'} an. ${o === s ? 'Gleiche' : 'Verschiedene'} Zeichen, also ${o * s > 0 ? 'Plus' : 'Minus'}.`,
    pick:'Welches Zeichen ersetzt die beiden?', wrong:(o, s) => `Schau noch mal: Es schaut nach ${o > 0 ? 'rechts' : 'links'} und läuft ${s > 0 ? 'vorwärts' : 'rückwärts'}. Wohin kommt es?`,
    calc:'Alle Klammern sind weg! Jetzt rechne.', nan:'Schreib hier eine Zahl, zum Beispiel −12.', bad:'Noch nicht. Die Zeichen stimmen, rechne noch mal.', flip:'Die Zahl stimmt, aber schau noch mal auf das Vorzeichen!',
    tip:(p, m) => m ? `Zuerst die Pluszahlen: ${p}. Dann abziehen: ${m}.` : `Alles Plus: ${p}. Rechne alles zusammen.`,
    ownBad:'Das konnte ich nicht lesen. Schreib so: (-12) + (-7) - (+30). Höchstens 6 Zahlen.'}
};

// ---------- Terms: {op: 1|-1|null, sg: 1|-1, n, br: has brackets} ----------
const HW = [{op:null, sg:1, n:125, br:1}, {op:1, sg:-1, n:78, br:1}, {op:1, sg:1, n:93, br:1}, {op:-1, sg:-1, n:45, br:1}];
const POS = [0, 125, 47, 140, 185], STEPS = ['125', M + ' 78', '+ 93', '+ 45'];
const NEAR = [-10, 10], WIDE = [0, 200];
const eff = x => (x.op || 1) * x.sg;
const signs = [['+', 1], [M, -1]];
const how = s => () => t(s > 0 ? 'fwd' : 'back');
const act = (from, to, op, sg, dom, more = {}) => walk(from, to, {face: op, move: sg, dom, label: how(sg), ...more});

// ---------- Boards ----------
const OP = (x, c = '') => `<span class="op c1 ${c}">${sign(x.op)}</span>`;
const strip = hi => `<div class="fit"><div class="row1">${HW.map(x => (x.op ? OP(x, hi === 'sg' ? 'dim' : '') : '') +
  (hi === 'op' ? `<span class="dim">(<span class="c2">${sign(x.sg)}</span>${x.n})</span>` : `<span>(<span class="c2">${sign(x.sg)}</span>${x.n})</span>`)).join('')}</div></div>`;
// Task on top, simplified terms right below, column by column. done: terms already written, cur: highlighted term
function grid(ts, {done = 0, cur = -1, ask = -1, fade = false, pop = -1} = {}) {
  return `<div class="fit"><div class="grid2">${ts.map((x, i) => {
    const dim = fade || cur >= 0 && i !== cur ? 'dim' : '', p = pop === i ? 'pop' : '', e = eff(x), show = done > i;
    return (x.op ? OP(x, dim) : '<span></span>') + `<span class="op ${p} ${ask === i ? 'ghost' : ''}">${show ? (i || e < 0 ? sign(e) : '') : ask === i ? '?' : ''}</span>` +
      `<span class="${dim}">${x.br ? `(<span class="c2">${sign(x.sg)}</span>${x.n})` : x.n}</span><span class="${p}">${show ? x.n : ''}</span>`;
  }).join('')}</div></div>`;
}
const RULES = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const rules = (lit, now = -1, result = true) => `<div class="cards">${RULES.map(([o, s], i) => {
  const known = i < lit && (i !== now || result);
  return `<div class="${i < lit ? 'lit' : ''} ${i === now || now === 9 ? 'now' : ''}"><b><span class="c1">${sign(o)}</span> (<span class="c2">${sign(s)}</span>…)</b><i class="${known ? 'res' : ''}">${known ? sign(o * s) : '?'}</i><small>${known ? t(o === s ? 'same' : 'diff') : '&nbsp;'}</small></div>`;
}).join('')}</div>`;
const line = cur => `<div class="fit"><div class="row1">${STEPS.map((x, i) => `<span class="${cur >= 0 && i !== cur ? 'dim' : ''}" style="padding:0 .16em">${x}</span>`).join('')}</div></div>`;
const tags = (...k) => `<div class="tag">${k.map(x => `<span class="${x === 'opName' ? 'c1' : 'c2'}">${t(x)}</span>`).join('')}</div>`;
const bigSign = (tag, color, words) => k => tags(tag) + `<div class="say"><b class="${color}" style="font-size:1.7em">${['+ / ' + M, '+', M][k]}</b><br>${k ? t(words[k - 1]) : '&nbsp;'}</div>`;
const sumBox = v => `<div class="answer pop">= ${num(v)}</div>`;

// ---------- Scenes, one per beat ----------
const scenes = {
  a1: {board: () => strip(), pose: still(0, WIDE)},
  a2: {board: () => strip(), pose: still(0, WIDE)},
  b1: {board: () => strip('op') + tags('opName'), pose: still(0, WIDE)},
  b2: {board: () => strip('sg') + tags('sgName'), pose: still(0, WIDE)},
  c1: {board: () => `<div class="say">← ${t('smaller')} &nbsp;&nbsp; 0 &nbsp;&nbsp; ${t('bigger')} →</div>`, pose: p => {
    const A = cue('c1', 0), B = cue('c1', 1), k1 = ease(clamp((p - A) / (B - A - .05))), k2 = ease(clamp((p - B - .03) / (.96 - B)));
    return {x: 7 * k1 - 14 * k2, f: 1 - 2 * ease(clamp((p - B + .04) / .06)), mv: k1 > 0 && k1 < 1 || k2 > 0 && k2 < 1 ? 1 : 0, dom: NEAR};
  }},
  c2: {marks: () => [cue('c2', 0), cue('c2', 1)], board: bigSign('opName', 'c1', ['right', 'left']),
    pose: p => ({x: 0, f: 1 - 2 * ease(clamp((p - cue('c2', 1)) / .08)), look: p > cue('c2', 0), dom: NEAR})},
  c3: {marks: () => [cue('c3', 0), cue('c3', 1)], board: bigSign('sgName', 'c2', ['fwd', 'back']), pose: p => {
    const A = cue('c3', 0), B = cue('c3', 1), k1 = ease(clamp((p - A) / (B - A - .03))), k2 = ease(clamp((p - B) / (.97 - B)));
    return {x: 6 * k1 - 10 * k2, f: 1, mv: k2 > 0 && k2 < 1 ? -1 : k1 > 0 && k1 < 1 ? 1 : 0, label: p > B ? t('back') : p > A ? t('fwd') : '', dom: NEAR};
  }},
  c8: {board: () => rules(4, 9), pose: still()},
  c9: {marks: () => [cue('c9', 0)], board: k => `<div class="cards" style="--n:2"><div class="lit now"><b>5 <span class="c1">${M}</span> (<span class="c2">${M}</span>3)</b><small style="font-size:15px">${t('ok')}</small></div><div class="${k ? 'lit now' : ''}"><b><span class="c2">${M}</span>5 <span class="c1">${M}</span> 3</b><small style="font-size:15px">${t('no')}</small></div></div>`, pose: still()},
  d1: {marks: () => [cue('d1', 0)], board: k => grid(HW, {cur: 0, done: k, pop: 0}), pose: still()},
  d8: {board: () => grid(HW, {done: 4, fade: true}), pose: still(0, WIDE)},
  f1: {marks: () => [cue('f1', 0), cue('f1', 1)], board: k => line(-1) + `<div class="say">${k ? '125 + 93 + 45' + (k > 1 ? ' = <b>263</b>' : '') : '&nbsp;'}</div>`, pose: still(185, WIDE, {flags: POS.slice(1)})},
  f2: {marks: () => [cue('f2', 0), cue('f2', 1)], board: k => line(-1) + `<div class="say">263 ${M} 78${k > 1 ? ' = <b>185</b>' : ''}</div>`, pose: still(185, WIDE, {flags: POS.slice(1)})},
  f3: {board: () => `<div class="fit"><div class="row1">125 ${M} 78 + 93 + 45 = 185</div></div>`, pose: still(185, WIDE, {flags: POS.slice(1)})}
};
// c4..c7: the four sign pairs, timed by the clauses "looks and runs | arrives | result"
RULES.forEach(([o, s], i) => { const id = 'c' + (4 + i); scenes[id] = {marks: () => [cue(id, 2)], board: k => rules(i + 1, i, k > 0),
  pose: p => { const A = cue(id, 0), B = cue(id, 1); return act(0, 7 * o * s, o, s, NEAR, {turn: A, a: A + (B - A) * .4, b: B + .06})(p); }}; });
// d2..d7: question beat, then answer beat for each remaining bracket
[[1, 'd2', 'd3'], [2, 'd4', 'd5'], [3, 'd6', 'd7']].forEach(([i, q, a]) => {
  scenes[q] = {board: () => grid(HW, {cur: i, done: i, ask: i}), pose: still()};
  scenes[a] = {marks: () => [cue(a, 0)], board: k => grid(HW, {cur: i, done: i + k, ask: k ? -1 : i, pop: i}), pose: act(0, 7 * eff(HW[i]), HW[i].op, HW[i].sg, NEAR, {a: .32, b: .75})};
});
// e1..e4: the figure runs the whole calculation
HW.forEach((x, i) => { scenes['e' + (i + 1)] = {marks: [.8], board: k => line(i) + (k ? i < 3 ? `<div class="sum">= ${POS[i + 1]}</div>` : sumBox(185) : '<div class="sum">&nbsp;</div>'),
  pose: p => act(POS[i], POS[i + 1], x.op || 1, x.sg, WIDE, {a: .35, face0: i ? HW[i - 1].op || 1 : 1, flags: POS.slice(1, i + 1).concat(p > .8 ? POS[i + 1] : [])})(p)}; });

const quizzes = Object.fromEntries([1, 2, 3].map(i => [i, {options: signs, answer: eff(HW[i]), hint: act(0, 7 * eff(HW[i]), HW[i].op, HW[i].sg, NEAR, {a: .3, b: .85})}]));

// ---------- Try-out ----------
const lab = {
  state: {op: -1, sg: -1, n: 20}, seconds: 3.2,
  controls: [
    {key: 'op', type: 'choice', color: 'c1', label: 'opQ', options: [[1, '+', 'right'], [-1, M, 'left']]},
    {key: 'sg', type: 'choice', color: 'c2', label: 'sgQ', options: [[1, '+', 'fwd'], [-1, M, 'back']]},
    {key: 'n', type: 'range', label: 'num', min: 1, max: 50}],
  message: s => t('lab')(s.op, s.sg),
  board: (s, done) => `<div class="fit"><div class="row1" style="font-size:1.25em"><span>0</span>${OP(s)}<span>(<span class="c2">${sign(s.sg)}</span>${s.n})</span><span style="padding:0 .3em">=</span><span class="${done ? 'pop' : 'dim'}">${done ? num(s.op * s.sg * s.n) : '?'}</span></div></div>` + tags('opName', 'sgName'),
  pose: (s, p) => act(0, s.op * s.sg * s.n, s.op, s.sg, [-60, 60], {a: .35})(p)
};

// ---------- Practice ----------
const pm = () => Math.random() < .5 ? 1 : -1;
const open = ts => ts.map((x, i) => i).filter(i => ts[i].op !== null && ts[i].br);   // terms where two signs meet
const sum = ts => ts.reduce((a, x) => a + eff(x) * x.n, 0);
const practice = {
  placeholder: '(-12) + (-7) - (+30)',
  make(level) {
    const count = [2, 3, 4][level], max = [12, 60, 150][level]; let ts;
    do ts = Array.from({length: count}, (_, i) => ({op: i ? pm() : null, sg: pm(), n: rnd(2, max), br: 1})); while (ts.slice(1).every(x => x.op === 1 && x.sg === 1));
    return ts;
  },
  parse(input) {
    const s = input.replace(/[−–]/g, '-').replace(/\s|=.*$/g, ''), re = /([+-]?)\(([+-]?)(\d{1,4})\)|([+-]?)(\d{1,4})(?!\d)/y, ts = [], v = c => c === '-' ? -1 : 1;
    for (let i = 0; i < s.length; i = re.lastIndex) {
      re.lastIndex = i; const m = re.exec(s); if (!m) return null;
      const br = m[3] !== undefined, op = br ? m[1] : m[4]; if (ts.length && !op) return null;
      const first = !ts.length && op !== '-';
      ts.push({op: first ? null : v(op), sg: br ? v(m[2]) : 1, n: +(m[3] ?? m[5]), br: br ? 1 : 0});
    }
    return ts.length > 1 && ts.length < 7 ? ts : null;
  },
  steps: ts => open(ts).map(i => ({options: signs, answer: eff(ts[i]), wrong: t('wrong')(ts[i].op, ts[i].sg), pose: act(0, 7 * eff(ts[i]), ts[i].op, ts[i].sg, NEAR, {a: .3, b: .85})})),
  board(ts, at, ok) {
    const o = open(ts), end = at >= o.length, cur = end ? -1 : o[at];
    return grid(ts, {done: end ? ts.length : cur, cur, ask: cur, fade: end, pop: at ? o[at - 1] : -1}) + (end ? ok ? sumBox(sum(ts)) : '<div class="sum">= ?</div>' : '');
  },
  answer: sum,
  text: ts => ts.map(x => (x.op === null ? '' : sign(x.op) + ' ') + (x.br ? `(${sign(x.sg)}${x.n})` : x.n)).join(' '),
  feedback: (ts, v) => v === -sum(ts) && v ? t('flip') : null,
  hint: ts => { const l = s => ts.filter(x => eff(x) === s).map(x => x.n).join(' + '); return t('tip')(l(1) || '0', l(-1)); },
  pose(ts, sec) {   // sec: seconds since the right answer, or null
    if (sec === null) return still()();
    const pos = [0]; ts.forEach(x => pos.push(pos.at(-1) + eff(x) * x.n));
    const lo = Math.min(...pos), hi = Math.max(...pos), g = (hi - lo) * .06 || 1, dom = [Math.floor(lo - (lo < 0 ? g : 0)), Math.ceil(hi + (hi > 0 ? g : 0))];
    const r = Math.min(ts.length, sec / 2), i = Math.min(ts.length - 1, Math.floor(r)), q = r - i, x = ts[i], o = ts[i - 1];
    return act(pos[i], pos[i + 1], x.op || 1, x.sg, dom, {a: .3, b: .92, face0: o ? o.op || 1 : 1, flags: pos.slice(1, i + 1 + (q > .92 ? 1 : 0))})(q);
  }
};

Aha.start({id: 'mathe/klammern-aufloesen', texts, beats: BEATS, scenes, quizzes, lab, practice});
}
