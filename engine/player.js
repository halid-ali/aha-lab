/* Player: builds the page of one lesson and runs it. A lesson only passes data and small pure functions.
 * The narration track is the master clock, every picture is a pure function of the current time.
 * See lessons/mathe/klammern-aufloesen/lesson.js for a complete example. */
const Aha = (() => {
  const UI = {
    tr: {lesson:'Ders', lab:'Dene', practice:'Alıştırma', start:'Dersi başlat', play:'Oynat', pause:'Duraklat', again:'Baştan', snd:'Ses açık', mut:'Ses kapalı', home:'Bütün dersler',
      run:'Tekrar göster', ansL:'Sonuç:', check:'Kontrol et', hint:'İpucu', levels:['Kolay','Orta','Zor'], fresh:'Yeni soru', ownL:'Kendi sorun:', open:'Aç', other:'Deutsch',
      calc:'Şimdi hesapla.', bad:'Henüz değil, bir daha dene.', nan:'Buraya bir cevap yaz.', good:n => `Doğru! ${n > 1 ? `Üst üste ${n}. doğru cevap.` : 'Çok iyi.'}`, back:'Geri', next:'İleri', time:'Zaman',
      shown:'Yeşil olan doğru.', again:'Buna benzer bir soru az önce zor gelmişti. Bu kez sen çöz!', together:'Bu soruyu birlikte çözün. Bu deneme kaydedilmez.', before:'Önceki cevaplar', goodHelp:more => `Doğru! ${more ? 'Benzer bir soru birazdan yine gelecek.' : 'Sıradakini yardımsız dene.'}`},
    de: {lesson:'Lernen', lab:'Probieren', practice:'Üben', start:'Los geht’s', play:'Abspielen', pause:'Pause', again:'Von vorn', snd:'Ton an', mut:'Ton aus', home:'Alle Lektionen',
      run:'Noch mal zeigen', ansL:'Ergebnis:', check:'Prüfen', hint:'Tipp', levels:['Leicht','Mittel','Schwer'], fresh:'Neue Aufgabe', ownL:'Eigene Aufgabe:', open:'Los', other:'Türkçe',
      calc:'Jetzt rechne.', bad:'Noch nicht, versuch es noch mal.', nan:'Schreib hier eine Antwort.', good:n => `Richtig! ${n > 1 ? `Schon ${n} richtige hintereinander.` : 'Sehr gut.'}`, back:'Zurück', next:'Weiter', time:'Zeit',
      shown:'Grün ist richtig.', again:'So eine Aufgabe war eben schwer. Diesmal schaffst du sie!', together:'Löst diese Aufgabe zusammen. Dieser Versuch wird nicht gespeichert.', before:'Frühere Antworten', goodHelp:more => `Richtig! ${more ? 'Bald kommt noch eine ähnliche Aufgabe.' : 'Versuch die nächste ohne Hilfe.'}`}
  };
  const M = '−', $ = i => document.getElementById(i);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
  const sign = v => v < 0 ? M : '+';
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const store = {get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }};
  let cfg, lang = store.get('aha:lang') === 'de' ? 'de' : 'tr';
  const t = k => cfg.texts[lang][k] ?? UI[lang][k];
  // Start of the i-th spoken clause of a beat, as a fraction of the beat ("|" in script.json)
  const cue = (id, i) => cfg.beats.find(b => b.id === id)[lang][3].at(i);

  // ---------- Pose helpers for lessons ----------
  const still = (x = 0, dom = [-10, 10], more = {}) => () => ({x, f: 1, dom, ...more});
  // Turn at `turn`, run from `a` to `b` (all fractions of the beat). face/move: 1 or -1
  function walk(from, to, {face = 1, move = 1, dom = [-10, 10], a = .38, b = .8, turn = .12, face0 = 1, showLook = true, label = '', ...more} = {}) {
    return p => {
      const k = ease(clamp((p - a) / (b - a))), r = ease(clamp((p - turn) / .1));
      return {x: from + (to - from) * k, from, f: face0 + (face - face0) * r, mv: k > 0 && k < 1 ? move : 0, trail: k > 0,
        look: showLook && p > turn, label: p > a - .02 ? (typeof label === 'function' ? label() : label) : '', dom, ...more};
    };
  }

  // ---------- Board ----------
  let boardKey = '';
  function setBoard(key, html) { if (key === boardKey) return; boardKey = key; $('board').innerHTML = html(); fit(); }
  function fit() {
    document.querySelectorAll('#board .fit').forEach(f => {
      f.style.fontSize = '42px';
      const k = f.clientWidth / f.firstElementChild.offsetWidth;
      if (k < 1) f.style.fontSize = Math.floor(420 * k) / 10 - .3 + 'px';
    });
  }
  const askRow = (opts, attr, show = true) => `<div class="ask"${show ? '' : ' style="visibility:hidden"'}>${opts.map(([l], i) => `<button data-${attr}="${i}"${l.length < 2 ? ' class="sym"' : ''}>${l}</button>`).join('')}</div>`;
  const shake = b => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };

  // ---------- Lesson clock ----------
  let LES, HINT, tab = 'lesson', time = 0, was = 0, playing = false, started = false, seg = null, quiz = null, speed = 1, muted = store.get('aha:mute') === '1', lastBeat = -1, auOK = false;
  const au = new Audio(), blobs = {};
  au.preload = 'auto'; au.addEventListener('error', () => { auOK = false; });
  const at0 = b => b[lang][1], len = b => b[lang][2], total = () => at0(LES.at(-1)) + len(LES.at(-1));
  const beatAt = x => { let i = 0; while (i < LES.length - 1 && x >= at0(LES[i + 1]) - 1e-3) i++; return i; };
  const go = () => au.play().catch(() => {});
  async function loadAudio() {
    const l = lang; auOK = false;
    // A blob can always be seeked, even when the server has no range requests; file:// falls back to the plain address
    if (!blobs[l]) { try { const r = await fetch(`audio-${l}.mp3`); if (!r.ok) throw 0; blobs[l] = URL.createObjectURL(await r.blob()); } catch { blobs[l] = `audio-${l}.mp3`; } }
    if (l !== lang) return;
    au.src = blobs[l]; au.muted = muted;
    au.onloadedmetadata = () => { au.currentTime = seg ? seg.t : time; au.playbackRate = speed; auOK = true; if (playing || seg) go(); };
  }
  function seek(x) { time = was = clamp(x, 0, total()); seg = null; quiz = null; if (auOK) au.currentTime = time; if (!playing) au.pause(); else if (auOK) go(); boardKey = ''; }
  function setPlay(v) {
    if (v && time >= total() - .05) { time = was = 0; if (auOK) au.currentTime = 0; }
    playing = v;
    if (v) {
      started = true; $('go').hidden = true;
      if (quiz) { const b = quiz; quiz = null; seek(at0(b)); }
      if (auOK) { au.playbackRate = speed; go(); }
    } else au.pause();
    ui();
  }
  let quizLog = null;
  function openQuiz(b) { quizLog = AhaLog.open({kind: 'quiz', beat: b.id, lang, q: b[lang][0]}); quiz = b; playing = false; au.pause(); time = at0(b) + len(b) - .05; boardKey = ''; ui(); }
  function answer(i, btn) {
    const q = cfg.quizzes[quiz.quiz], right = q.options[i][1] === q.answer;
    AhaLog.event(quizLog, 'pick', {v: btn.textContent, ok: right, done: right});
    if (right) { const n = LES.indexOf(quiz) + 1; playing = true; seek(at0(LES[n])); ui(); return; }
    shake(btn);
    const h = HINT.find(b => b.hint === quiz.quiz);
    seg = {b: h, t: at0(h)}; $('cap').textContent = h[lang][0];
    if (auOK) { au.currentTime = seg.t; au.playbackRate = speed; go(); }
  }
  function lessonFrame(dt, now) {
    if (quiz) AhaLog.tick(quizLog);
    if (seg) { // spoken hint, outside the lesson timeline
      if (auOK && !au.paused) seg.t = Math.max(seg.t, au.currentTime); else seg.t += dt * speed;
      const p = (seg.t - at0(seg.b)) / len(seg.b);
      AhaStage.draw(cfg.quizzes[quiz.quiz].hint(clamp(p)), now);
      if (p >= .98) { au.pause(); seg = null; }
      return;
    }
    if (playing) {
      if (auOK && !au.paused && !au.seeking) time = au.currentTime; else if (!auOK) time += dt * speed;
      const cur = LES[lastBeat], end = cur ? at0(cur) + len(cur) - .06 : 0;
      // Fires only when the end is crossed, otherwise the same question opens again after a right answer
      if (cur && cur.quiz && was < end && time >= end && time < end + .8) openQuiz(cur);
      else if (time >= total() - .05) { time = total() - .05; store.set('aha:done:' + cfg.id, '1'); AhaLog.finished(); setPlay(false); }
      was = time;
    }
    const i = beatAt(time), b = LES[i], s = cfg.scenes[b.id], p = clamp((time - at0(b)) / len(b));
    if (i !== lastBeat) { lastBeat = i; ui(); }
    const k = (typeof s.marks === 'function' ? s.marks() : s.marks || []).filter(m => p >= m).length;
    setBoard(`L${lang}${b.id}${k}${quiz ? 'q' : ''}`, () => s.board(k) + (b.quiz ? askRow(cfg.quizzes[b.quiz].options, 'q', !!quiz) : ''));
    AhaStage.draw(s.pose(p), now);
    if (!quiz && $('cap').textContent !== b[lang][0]) $('cap').textContent = b[lang][0];
    if (document.activeElement !== $('bar') || playing) $('bar').value = time / total() * 1000;
    showTime();
  }

  // ---------- Try-out tab ----------
  let lab = {}, labP = 0;
  function labUi() {
    cfg.lab.controls.forEach(c => {
      if (c.type === 'range') { $('lab-' + c.key).value = lab[c.key]; $('labo-' + c.key).textContent = lab[c.key]; }
      else document.querySelectorAll(`#lab-${c.key} button`).forEach((b, i) => b.setAttribute('aria-pressed', c.options[i][0] === lab[c.key]));
    });
    $('labMsg').textContent = cfg.lab.message(lab); boardKey = '';
  }
  function labBuild() {
    $('labC').innerHTML = cfg.lab.controls.map(c => c.type === 'range'
      ? `<div><label class="lb" for="lab-${c.key}">${t(c.label)}: <output id="labo-${c.key}"></output></label><input id="lab-${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step || 1}"></div>`
      : `<fieldset><legend>${t(c.label)}</legend><div class="two" id="lab-${c.key}" data-color="${c.color || ''}">${c.options.map(([, big, small]) => `<button>${big ? `<b>${big}</b>` : ''}<span>${small ? t(small) : ''}</span></button>`).join('')}</div></fieldset>`).join('');
    cfg.lab.controls.forEach(c => {
      const el = $('lab-' + c.key);
      if (c.type === 'range') el.oninput = () => { lab[c.key] = +el.value; labP = .3; labUi(); };
      else [...el.children].forEach((b, i) => { b.onclick = () => { lab[c.key] = c.options[i][0]; labP = 0; labUi(); }; });
    });
    labUi();
  }
  function labFrame(dt, now) {
    labP = Math.min(1, labP + dt / (cfg.lab.seconds || 3.2));
    const done = labP > .8;
    setBoard('T' + lang + done, () => cfg.lab.board(lab, done));
    AhaStage.draw(cfg.lab.pose(lab, labP), now);
  }

  // ---------- Practice tab: optional decision steps, then one answer ----------
  // A brake against guessing: after a wrong choice the buttons rest while the picture explains it. The second wrong
  // choice in a step shows the right one, the second wrong number shows the hint. A task that needed this much help
  // comes back a little later with new numbers, if the lesson has question forms.
  const REST = 3.4, REST_SHOWN = 5, LATER = 2;   // seconds, seconds, other tasks in between
  let lv = 0, streak = 0, pr = null;
  const again = [[], [], []];   // per level: forms that come back
  const missed = () => pr.shown || pr.misses > 1;
  function newTask(task, own) {
    AhaLog.save();
    if (pr && missed() && pr.task.form && !again[pr.lv].some(x => x.form === pr.task.form)) again[pr.lv].push({form: pr.task.form, wait: LATER});
    let back = null;
    if (!task) { again[lv].forEach(x => x.wait--); if (again[lv][0]?.wait < 0) back = again[lv].shift().form; }
    pr = {task: task || cfg.practice.make(lv, back), lv, at: 0, ok: false, helped: false, wrong: null, wp: 0, rp: 0, msg: back ? t('again') : '',
      rest: 0, tried: [], misses: 0, stepMisses: 0, typed: 0, last: null, reveal: false, shown: false, own: !!own, back: !!back, log: undefined};
    $('ans').value = ''; pracUi();
  }
  const steps = () => cfg.practice.steps ? cfg.practice.steps(pr.task) : [];
  const solved = () => pr.at >= steps().length;
  const praise = () => missed() ? t('goodHelp')(!!pr.task.form) : t('good')(streak);
  function pracUi(m) {
    boardKey = ''; pr.msg = m ?? pr.msg;
    $('msg').textContent = pr.msg || (solved() ? t('calc') : t('pick'));
    $('ansF').hidden = !solved() || pr.ok;
    document.querySelectorAll('#lv button').forEach((b, i) => b.setAttribute('aria-pressed', i === lv));
    restUi();
  }
  // aria-disabled keeps the keyboard focus on the button, "disabled" would lose it
  function restUi() {
    const s = pr.reveal && steps()[pr.at];
    document.querySelectorAll('#board [data-a]').forEach((b, i) => { b.setAttribute('aria-disabled', pr.rest > 0); b.classList.toggle('right', !!s && s.options[i][1] === s.answer); b.classList.toggle('tried', pr.tried.includes(i)); });
    $('chk').setAttribute('aria-disabled', pr.rest > 0); $('p-practice').classList.toggle('good', pr.ok);
  }
  function pracStep(i, btn) {
    const s = steps()[pr.at], right = s.options[i][1] === s.answer, v = btn.textContent, q = s.q;
    if (pr.rest > 0) return AhaLog.event(pr.log, 'early', {v, q});
    AhaLog.event(pr.log, 'pick', {v, q, ok: right});
    if (right) { pr.wrong = null; pr.stepMisses = 0; pr.tried = []; pr.at++; return pracUi(''); }
    pr.wrong = s; pr.tried.push(i); pr.wp = 0; pr.helped = true; pr.misses++;
    if (++pr.stepMisses > 1) { pr.reveal = pr.shown = true; AhaLog.event(pr.log, 'shown', {q}); }
    pr.rest = pr.reveal ? REST_SHOWN : REST;
    $('msg').textContent = pr.msg = (pr.reveal ? t('shown') + ' ' : '') + s.wrong; shake(btn); restUi();
  }
  const norm = s => ('' + s).replace(/[−–]/g, '-').replace(/\s/g, '').replace(',', '.').replace(/^\+/, '').toLowerCase();
  function pracCheck(e) {
    e.preventDefault();
    const v = norm($('ans').value);
    if (pr.rest > 0) return AhaLog.event(pr.log, 'early', {v});
    const a = cfg.practice.answer(pr.task), numeric = typeof a === 'number';
    if (!v || numeric && !/^-?\d+(\.\d+)?$/.test(v)) return pracUi(t('nan'));
    const right = numeric ? +v === a : v === norm(a);
    AhaLog.event(pr.log, 'type', {v, ok: right, done: right});
    if (right) { pr.ok = true; streak = pr.helped ? 0 : streak + 1; return pracUi(praise()); }
    pr.helped = true;
    if (v !== pr.last) { pr.last = v; pr.misses++; pr.typed++; }   // pressing twice is one mistake
    const why = (cfg.practice.feedback && cfg.practice.feedback(pr.task, numeric ? +v : v)) || t('bad');
    if (pr.typed > 1) pr.rest = REST;
    pracUi(pr.typed > 1 ? why + ' ' + cfg.practice.hint(pr.task) : why);
  }
  // The question in words, for the parent page: practice.text of the lesson, otherwise the first line of the board
  function taskText() {
    const d = document.createElement('div'); d.innerHTML = cfg.practice.text ? cfg.practice.text(pr.task) : $('board').firstElementChild.innerHTML;
    return d.textContent.replace(/\s+/g, ' ').trim();
  }
  function pracFrame(dt, now) {
    if (pr.rest > 0 && (pr.rest -= dt) <= 0) {
      if (pr.reveal) { pr.reveal = false; pr.wrong = null; pr.stepMisses = 0; pr.tried = []; pr.at++; pracUi(''); } else restUi();
    }
    const st = steps();
    setBoard('P' + lang + pr.at + pr.ok, () => cfg.practice.board(pr.task, pr.at, pr.ok) + (solved() ? '' : askRow(st[pr.at].options, 'a')));
    if (pr.log === undefined) pr.log = AhaLog.open({kind: 'task', task: pr.task, level: pr.lv, form: pr.task.form, own: pr.own, back: pr.back, lang, q: taskText()});
    AhaLog.tick(pr.log);
    if (pr.rest > 0 || pr.tried.length) restUi();   // the board may be new, for example after a change of language
    if (pr.wrong) { pr.wp = Math.min(1, pr.wp + dt / REST); return AhaStage.draw(pr.wrong.pose(pr.wp), now); }
    if (pr.ok) pr.rp += dt;
    AhaStage.draw(cfg.practice.pose(pr.task, pr.ok ? pr.rp : null), now);
  }

  // ---------- Page ----------
  const I = {play: '<path d="M8 5.5v13l11-6.500z" fill="currentColor"/>', pause: '<path d="M8 5.5v13M16 5.5v13"/>', again: '<path d="M5 12a7 7 0 107-7H7M10 2L7 5l3 3"/>', prev: '<path d="M17 6l-7 6 7 6zM7 6v12"/>', next: '<path d="M7 6l7 6-7 6zM17 6v12"/>',
    snd: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>', mut: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', home: '<path d="M14 5l-7 7 7 7"/>',
    bulb: '<path d="M9 18h6M10 21h4M8.500 14.500a6 6 0 117 0c-.6.5-.8 1-.8 1.700H9.300c0-.7-.2-1.200-.8-1.700z"/>', fresh: '<path d="M10 5l7 7-7 7"/>'};
  const ico = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const PAGE = () => `<header><a class="home" id="home" href="../../../index.html">${ico('home')}</a><h1 id="title"></h1>
    <div class="tabs" id="tabs"><button data-tab="lesson"></button>${cfg.lab ? '<button data-tab="lab"></button>' : ''}${cfg.practice ? '<button data-tab="practice"></button>' : ''}</div><button class="btn" id="lang"></button></header>
    <div id="levels" hidden><span class="tabs" id="lv"><button></button><button></button><button></button></span></div>
    <section id="stage"><div id="board"></div><svg id="pitch" aria-hidden="true"></svg><button id="go"><span>${ico('play')}<b></b></span></button></section>
    <section class="panel" id="p-lesson"><p id="cap"></p>
      <div class="ctrl"><button class="btn icon" id="prev">${ico('prev')}</button><button class="btn main" id="play"></button><button class="btn icon" id="next">${ico('next')}</button>
        <div class="tl"><div class="track"><div id="segs"></div><input id="bar" type="range" min="0" max="1000" value="0"></div><div id="chips"></div><span id="clock"></span></div>
        <button class="btn" id="spd">1×</button><button class="btn icon" id="mute"></button></div></section>
    <section class="panel" id="p-lab" hidden><div class="lab" id="labC"></div><p id="labMsg"></p><div class="row"><button class="btn main" id="run"></button></div></section>
    <section class="panel" id="p-practice" hidden><div class="note">${ico('bulb')}<p id="msg" aria-live="polite"></p></div>
      <form class="row" id="ansF" hidden><label for="ans" id="ansL"></label><input class="fld" id="ans" autocomplete="off"><button class="btn main" id="chk"></button><button class="btn" type="button" id="hint"></button></form>
      <div class="row"><button class="btn" id="new"></button></div>
      <form class="row" id="ownF"${cfg.practice && cfg.practice.parse ? '' : ' hidden'}><label for="own" id="ownL"></label><input class="fld" id="own" autocomplete="off"><button class="btn" id="ownB"></button></form><details id="old" hidden><summary></summary><div></div></details></section>`;
  // Chapters as parts of the time bar, each as long as it takes to hear it
  const mmss = x => `${Math.floor(x / 60)}:${('' + Math.floor(x % 60)).padStart(2, '0')}`;
  let parts = [];
  function buildParts() {
    parts = t('chapters').map((name, i) => { const b = LES.filter(x => x.ch === i); return {name, from: at0(b[0]), len: at0(b.at(-1)) + len(b.at(-1)) - at0(b[0])}; });
    $('segs').innerHTML = parts.map(p => `<i style="flex:${p.len}"><b></b></i>`).join('');
    $('chips').innerHTML = parts.map(p => `<button style="flex:${p.len}">${p.name}</button>`).join('');
  }
  function showTime() {
    parts.forEach((p, i) => { $('segs').children[i].firstChild.style.width = clamp((time - p.from) / p.len) * 100 + '%'; });
    const c = `${mmss(time)} / ${mmss(total())}`; if ($('clock').textContent !== c) $('clock').textContent = c;
  }
  function ui() {
    const k = playing ? 'pause' : time >= total() - .1 ? 'again' : 'play';
    $('play').innerHTML = ico(k); $('play').setAttribute('aria-label', t(k));
    $('mute').innerHTML = ico(muted ? 'mut' : 'snd'); $('mute').setAttribute('aria-label', t(muted ? 'mut' : 'snd'));
    const c = LES[beatAt(time)].ch;
    document.querySelectorAll('#chips button').forEach((b, i) => b.setAttribute('aria-current', i === c));
  }
  function setTab(k) {
    tab = k; if (k !== 'lesson') { setPlay(false); seg = null; }
    document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === k));
    for (const p of ['lesson', 'lab', 'practice']) $('p-' + p).hidden = p !== k;
    $('app').dataset.tab = k; $('levels').hidden = k !== 'practice';
    $('go').hidden = k !== 'lesson' || started; labP = 0; boardKey = '';
  }
  function setLang(l) {
    const i = beatAt(time), fr = (time - at0(LES[i])) / len(LES[i]);
    au.pause(); seg = null; lang = l; store.set('aha:lang', l); time = was = at0(LES[i]) + fr * len(LES[i]);
    document.documentElement.lang = l; document.title = t('title') + ' · Aha Lab';
    $('title').textContent = t('title'); $('lang').textContent = t('other'); $('home').setAttribute('aria-label', t('home'));
    document.querySelectorAll('#tabs button').forEach(b => { b.textContent = UI[l][b.dataset.tab]; });
    $('go').querySelector('b').textContent = t('start');
    for (const [id, k] of [['prev','back'],['next','next'],['bar','time']]) $(id).setAttribute('aria-label', t(k));
    for (const [id, k] of [['run','run'],['ansL','ansL'],['chk','check'],['ownL','ownL'],['ownB','open']]) $(id).textContent = t(k);
    $('hint').innerHTML = ico('bulb') + t('hint'); $('new').innerHTML = t('fresh') + ico('fresh');
    document.querySelectorAll('#lv button').forEach((b, j) => { b.textContent = t('levels')[j]; });
    $('old').querySelector('summary').textContent = t('before');
    buildParts();
    loadAudio(); if (cfg.lab) labBuild(); if (cfg.practice) pracUi(pr.ok ? praise() : ''); boardKey = ''; ui();
  }
  function wire() {
    $('board').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.q && tab === 'lesson' && quiz) answer(+b.dataset.q, b);
      if (b.dataset.a && tab === 'practice') pracStep(+b.dataset.a, b);
    };
    $('go').onclick = () => setPlay(true); $('play').onclick = () => setPlay(!playing);
    $('prev').onclick = () => { const i = beatAt(time); seek(at0(LES[time - at0(LES[i]) > 1.2 ? i : Math.max(0, i - 1)])); ui(); };
    $('next').onclick = () => { const i = beatAt(time); seek(i < LES.length - 1 ? at0(LES[i + 1]) : total() - .05); ui(); };
    $('bar').oninput = e => { seek(e.target.value / 1000 * total()); $('go').hidden = true; ui(); };
    $('spd').onclick = () => { speed = {1: 1.25, 1.25: .8, .8: 1}[speed]; au.playbackRate = speed; $('spd').textContent = ('' + speed).replace('.', ',') + '×'; };
    $('mute').onclick = () => { muted = !muted; au.muted = muted; store.set('aha:mute', muted ? '1' : '0'); ui(); };
    $('chips').onclick = e => { const i = [...$('chips').children].indexOf(e.target.closest('button')); if (i < 0) return; seek(at0(LES.find(b => b.ch === i))); if (started && !playing) setPlay(true); ui(); };
    $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };
    $('lang').onclick = () => setLang(lang === 'tr' ? 'de' : 'tr');
    $('run').onclick = () => { labP = 0; boardKey = ''; };
    $('ansF').onsubmit = pracCheck;
    $('hint').onclick = () => { pr.helped = true; AhaLog.event(pr.log, 'hint'); pracUi(cfg.practice.hint(pr.task)); };
    $('new').onclick = () => newTask();
    [...$('lv').children].forEach((b, i) => { b.onclick = () => { lv = i; newTask(); }; });
    $('ownF').onsubmit = e => { e.preventDefault(); const x = cfg.practice.parse($('own').value); if (x) newTask(x, true); else $('msg').textContent = t('ownBad'); };
    document.addEventListener('keydown', e => { if (e.code === 'Space' && tab === 'lesson' && !/INPUT|BUTTON|^A$/.test(document.activeElement.tagName)) { e.preventDefault(); setPlay(!playing); } });
  }
  // One click on the parent page opens the very same question again: #replay=<session>.<number of the item>
  function replay() {
    const m = /^#replay=(\w+)\.(\d+)$/.exec(location.hash), from = m && AhaLog.load(m[1]), old = from && from.lesson === cfg.id && from.items[m[2]];
    if (!old) return;
    AhaLog.mute();
    if (old.kind === 'quiz') { const b = LES.find(x => x.id === old.beat); if (b) seek(at0(b)); return; }
    lv = old.level; newTask(old.task); setTab('practice'); pracUi(t('together'));
    $('old').hidden = false; $('old').querySelector('div').innerHTML = AhaLog.tries(old, lang);
  }
  function start(c) {
    cfg = c; LES = cfg.beats.filter(b => !b.hint); HINT = cfg.beats.filter(b => b.hint);
    $('app').innerHTML = PAGE(); AhaStage.mount($('pitch')); wire();
    if (cfg.lab) lab = {...cfg.lab.state};
    if (cfg.practice) { $('own').placeholder = cfg.practice.placeholder || ''; newTask(); }
    setLang(lang); setTab('lesson'); AhaLog.begin(cfg.id); replay();
    const ro = new ResizeObserver(() => { AhaStage.resize(); fit(); }); ro.observe($('pitch'));
    document.fonts?.ready.then(fit);
    let last = 0, broken = '';
    requestAnimationFrame(function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      // One broken scene must not stop the page; each message is reported once
      try { ({lesson: lessonFrame, lab: labFrame, practice: pracFrame})[tab](dt, now); } catch (e) { if (e.message !== broken) { broken = e.message; console.error(e); } }
      requestAnimationFrame(loop);
    });
  }
  // Used by the automatic tests
  const test = {
    beats: () => LES.map(b => [b.id, at0(b), len(b), b.quiz || 0]), seek: x => { started = true; $('go').hidden = true; seek(x); },
    state: () => ({time, playing, quiz: quiz && quiz.id, audio: auOK, hint: !!seg, lang}),
    quiz: n => cfg.quizzes[n].options.findIndex(o => o[1] === cfg.quizzes[n].answer),
    task: level => { lv = level; newTask(cfg.practice.make(level)); return pr.task; }, step: () => { const s = steps()[pr.at]; return s ? s.options.findIndex(o => o[1] === s.answer) : -1; },
    answer: () => cfg.practice.answer(pr.task), current: () => pr.task, rest: () => pr.rest, wake: () => { pr.rest = Math.min(pr.rest, .001); }
  };
  return {start, t, cue, still, walk, clamp, ease, sign, rnd, num: AhaStage.num, M, test};
})();
