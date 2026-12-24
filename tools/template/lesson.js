/* TITLE: one sentence on the topic.
 * Idea: the one picture that carries the explanation, and what each colour means in it. */
{
const {t, cue, still, walk, clamp, ease, rnd, num} = Aha;

const texts = {
  tr: {title: 'Toplama', chapters: ['Soru', 'Çözüm'], num: 'Kaç adım?', lab: n => `3 + ${n} = ${3 + n}`, tip: a => `${a}'den başla ve sağa say.`},
  de: {title: 'Addieren', chapters: ['Aufgabe', 'Lösung'], num: 'Wie viele Schritte?', lab: n => `3 + ${n} = ${3 + n}`, tip: a => `Starte bei ${a} und zähle nach rechts.`}
};
const LINE = [0, 10];
const big = html => `<div class="fit"><div class="row1">${html}</div></div>`;

// One scene per beat. board(k) returns HTML, k = number of marks already passed. pose(p) returns what stage.js draws, p = 0..1
const scenes = {
  a1: {board: () => big('3 + 4 = ?'), pose: still(0, LINE)},
  b1: {marks: () => [cue('b1', 0)], board: k => big(k ? '3 <span class="c2">+ 4</span>' : '3'),
    pose: p => p < cue('b1', 0) ? walk(0, 3, {dom: LINE, a: .05, b: cue('b1', 0) - .03})(p) : walk(3, 7, {dom: LINE, a: cue('b1', 0), b: .95, flags: [3]})(p)},
  b2: {board: () => big('3 <span class="c2">+ 4</span> = ?'), pose: still(7, LINE, {flags: [3]})},
  b3: {board: () => big('3 + 4 = 7'), pose: still(7, LINE, {flags: [3, 7]})}
};

// options: [label, value]. hint(p) is the picture shown with the spoken hint after a wrong answer
const quizzes = {1: {options: [['6', 6], ['7', 7], ['8', 8]], answer: 7, hint: walk(3, 7, {dom: LINE})}};

const lab = {
  state: {n: 4}, controls: [{key: 'n', type: 'range', label: 'num', min: 1, max: 7}],
  message: s => t('lab')(s.n),
  board: (s, done) => big(`3 + ${s.n} = ${done ? 3 + s.n : '?'}`),
  pose: (s, p) => walk(3, 3 + s.n, {dom: LINE})(p)
};

// A task is plain data. Optional: steps(task) for decisions before the answer, parse(text) for own exercises, feedback(task, value)
const practice = {
  make: level => ({a: rnd(1, [5, 20, 100][level]), b: rnd(1, [5, 20, 100][level])}),
  board: (x, at, ok) => big(`${x.a} + ${x.b} = ${ok ? x.a + x.b : '?'}`),
  answer: x => x.a + x.b,
  hint: x => t('tip')(x.a),
  pose: (x, sec) => { const dom = [0, Math.ceil((x.a + x.b) * 1.1)]; return sec === null ? still(x.a, dom)() : walk(x.a, x.a + x.b, {dom, a: 0, turn: 0, b: 1, flags: sec > 2 ? [x.a + x.b] : []})(clamp(sec / 2)); }
};

Aha.start({id: 'SUBJECT/LESSON', texts, beats: BEATS, scenes, quizzes, lab, practice});
}
