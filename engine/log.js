/* Practice log: what a child was asked and every answer in order, kept in this browser only. Nothing is sent anywhere.
 * It is off until a parent turns it on in parent.html. All storage access is here, so another place to keep
 * the log would only need a change in this file.
 * Session: {id, lesson, start, end, done, items}, one entry in localStorage each
 * Item:    {kind: 'task' | 'quiz', task or beat, level, form, q, open, end, sec, ok, ev}
 * Event:   {t: seconds in the task, k: 'pick' | 'type' | 'hint' | 'early' | 'shown', v, ok, q} */
const AhaLog = (() => {
  const ON = 'aha:log:on', PRE = 'aha:log:s:', CUR = 'aha:log:cur';
  const NEW_AFTER = 30 * 60e3, IDLE = 10 * 60e3, SAVE_EVERY = 10;   // ms, ms, seconds
  const safe = f => { try { return f(); } catch { return null; } };
  const get = k => safe(() => localStorage.getItem(k)), parse = x => safe(() => JSON.parse(x));
  let lesson = '', s = null, stored = false, muted = false, input = Date.now();

  // A task that was on screen for a moment only, for example before the level was changed, says nothing
  const seen = item => item.ev.length > 0 || item.sec >= 3;

  // ---------- Writing, used by player.js ----------
  const active = () => !muted && get(ON) === '1';
  function session() {
    const now = Date.now();
    if (s && now - s.end < NEW_AFTER) return s;
    // The same tab continues its session after a reload
    const id = safe(() => sessionStorage.getItem(CUR)), old = !s && id && load(id);
    if (old && old.lesson === lesson && now - old.end < NEW_AFTER) { s = old; stored = true; }
    else { s = {id: now.toString(36), lesson, start: now, end: now, items: []}; stored = false; safe(() => sessionStorage.setItem(CUR, s.id)); }
    return s;
  }
  function save() {
    if (!s) return;
    if (stored && get(PRE + s.id) === null) { s = null; return; }   // deleted by the parent in the meantime
    if (!stored && !s.done && !s.items.some(seen)) return;
    s.end = Math.max(s.end, ...s.items.map(x => x.end));
    if (safe(() => { localStorage.setItem(PRE + s.id, JSON.stringify(s)); return true; })) stored = true;
  }
  function open(data) {
    if (!active()) return null;
    const now = Date.now(), item = {...data, open: now, end: now, sec: 0, ok: false, ev: []};
    session().items.push(item); item.at = performance.now(); Object.defineProperty(item, 'at', {enumerable: false});
    return item;
  }
  // Called for every picture. A hidden page draws no pictures, so time away is not counted.
  function tick(item) {
    if (!item || item.ok) return;
    const now = performance.now(), dt = Math.min(1, (now - item.at) / 1000), before = item.sec;
    item.at = now;
    if (Date.now() - input > IDLE) return;
    item.sec += dt; item.end = Date.now();
    if (Math.floor(item.sec / SAVE_EVERY) > Math.floor(before / SAVE_EVERY)) save();
  }
  function event(item, k, more = {}) {
    if (!item || item.ok) return;
    item.ev.push({t: Math.round(item.sec * 10) / 10, k, ...more}); item.end = Date.now();
    if (more.done) { item.ok = true; delete item.ev.at(-1).done; }
    save();
  }
  function begin(id) {
    lesson = id;
    for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { input = Date.now(); }, {passive: true});
    addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  }
  const finished = () => { if (active()) { session().done = true; s.end = Date.now(); save(); } };

  // ---------- Reading, used by parent.html ----------
  const load = id => parse(get(PRE + id));
  const list = () => (safe(() => Object.keys(localStorage)) || []).filter(k => k.startsWith(PRE)).map(k => parse(get(k))).filter(x => x && x.items).sort((a, b) => b.start - a.start);
  const remove = id => safe(() => localStorage.removeItem(PRE + id));
  const size = () => (safe(() => Object.keys(localStorage)) || []).reduce((n, k) => n + k.length + get(k).length, 0);

  /* How the answers look. A guess from the times, not a proof:
   * first (right at once), hint (right with a hint), fixed (wrong, then thought again), guess (tried one after another),
   * stuck (many mistakes or needed the solution), left (gave up without trying much) */
  const QUICK = {pick: 5, type: 6, blind: 1.5};   // seconds after a mistake (the buttons rest for 3.4 of them); seconds for the very first answer
  function verdict(item) {
    let quick = 0, wrong = 0, last = null, hint = false, shown = false, tries = 0;
    for (const e of item.ev) {
      if (e.k === 'early') quick++;
      else if (e.k === 'hint') hint = true;
      else if (e.k === 'shown') shown = true;
      else {
        if (last && e.t - last.t < QUICK[e.k] && e.v !== last.v) quick++;
        if (!tries++ && !e.ok && e.t < QUICK.blind) quick++;
        if (!e.ok && !(last && e.k === 'type' && last.v === e.v)) wrong++;
        last = e.ok ? null : e;
      }
    }
    if (wrong && quick > 1) return 'guess';
    if (!item.ok) return wrong > 1 || shown ? 'stuck' : 'left';
    if (!wrong) return hint ? 'hint' : 'first';
    return shown || wrong > 2 ? 'stuck' : 'fixed';
  }

  const TXT = {
    tr: {hint: 'İpucuna baktı', shown: 'Doğrusu gösterildi', early: 'Beklerken bastı', after: s => `${s} sn`, right: 'doğru', wrong: 'yanlış', none: 'Hiç cevap vermedi'},
    de: {hint: 'Hat den Tipp geöffnet', shown: 'Lösung wurde gezeigt', early: 'Hat beim Warten gedrückt', after: s => `${s} s`, right: 'richtig', wrong: 'falsch', none: 'Keine Antwort'}
  };
  const esc = x => ('' + x).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  const MARK = {yes: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', no: '<path d="M7 7l10 10M17 7L7 17"/>'};
  const mark = (ok, lang) => `<svg class="ico" viewBox="0 0 24 24" role="img" aria-label="${TXT[lang][ok ? 'right' : 'wrong']}">${MARK[ok ? 'yes' : 'no']}</svg>`;
  // From left to right, the line before an answer grows with the time it took
  function tries(item, lang) {
    const t = TXT[lang]; let before = 0, q = '';
    if (!item.ev.length) return `<p class="none">${t.none}</p>`;
    return `<ol class="tries">${item.ev.map(e => {
      const head = e.q && e.q !== q ? `<li class="q">${esc(e.q)}</li>` : '', gap = Math.round(e.t - before);
      q = e.q || q; before = e.t;
      const answer = e.k === 'pick' || e.k === 'type';
      return `${head}<li class="${answer ? e.ok ? 'yes' : 'wrong' : 'info'}"><span style="--w:${Math.min(110, 24 + gap * 3)}px">${t.after(gap)}</span><b>${answer ? mark(e.ok, lang) + esc(e.v) : t[e.k] + (e.v ? ': ' + esc(e.v) : '')}</b></li>`;
    }).join('')}</ol>`;
  }
  return {begin, open, tick, event, finished, save, mute: () => { muted = true; }, list, load, remove, size, seen, verdict, tries, mark, esc,
    isOn: () => get(ON) === '1', turn: v => safe(() => localStorage.setItem(ON, v ? '1' : '0'))};
})();
