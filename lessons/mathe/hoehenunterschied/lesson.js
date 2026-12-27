/* Höhenunterschied: telling a height apart from a height difference.
 * Idea: one thin mountain, drawn to scale above sea level (the bottom line).
 *   orange: a height, drawn as a point          -> "where?"
 *   blue:   a height difference, a thick arrow  -> "how much higher?", and it has a start
 *   green:  only results that were calculated
 * Every "higher than X" is an arrow that starts at X. Going from its tip back to X means subtracting,
 * although the text says "higher". */
{
const {t, cue, clamp, ease, rnd, M} = Aha;

const texts = {
  tr: {title: 'Yükseklik farkı', chapters: ['Soru', 'Nokta ve ok', 'Zirve', 'İkinci köy', 'Kontrol'],
    names: {v1: 'köy', hut: 'dağ evi', top: 'zirve', v2: '2. köy'}, sea: '0 m (deniz)', zoom: 'büyütülmüş',
    f1: v => `Köy: ${v}`, f2: v => `Dağ evi: köyden ${v} yukarıda`, f3: v => `Zirve: dağ evinden ${v} yüksekte`, f4: v => `Zirve kaç metre? ${v}`,
    f5: v => `b) Zirve: 2. köyden ${v} yüksekte`, f6: v => `2. köy kaç metre? ${v}`,
    skizze: 'Çizim (Skizze)', height: 'Yükseklik (Höhe)', diff: 'Fark (Höhenunterschied)', sea1: 'denizden ne kadar yukarıda?', from1: 'köyden ne kadar yukarı?',
    where: 'nerede?', much: 'ne kadar yüksek?', higher: '“daha yüksek”', from: 'Nereden?', than: 'İkinci köyden: köy → zirve',
    upper: 'Üstteki yeri arıyorsun', lower: 'Alttaki yeri arıyorsun', draw: 'Çiz', calc2: 'Hesapla',
    climb: 'Çıkış (m)', descent: 'İniş (m)',
    lab: (v, d) => d ? `İkinci köy ${v} m yükseklikte: birinci köyden ${Math.abs(d)} m daha ${d > 0 ? 'yüksekte' : 'alçakta'}.` : `İki köy aynı yükseklikte: ${v} m.`,
    places: {village: ['köy', 'köyden', 'köyde', 'köy'], village1: ['birinci köy', 'birinci köyden', 'birinci köyde', '1. köy'], village2: ['ikinci köy', 'ikinci köyden', 'ikinci köyde', '2. köy'],
      hut: ['dağ evi', 'dağ evinden', 'dağ evinde', 'dağ evi'], summit: ['zirve', 'zirveden', 'zirvede', 'zirve'], lake: ['göl', 'gölden', 'gölde', 'göl'],
      station: ['istasyon', 'istasyondan', 'istasyonda', 'istasyon'], camp: ['kamp', 'kamptan', 'kampta', 'kamp'], view: ['seyir terası', 'seyir terasından', 'seyir terasında', 'teras'],
      mine: ['maden', 'madenden', 'madende', 'maden'], castle: ['kale', 'kaleden', 'kalede', 'kale'], tower: ['kule', 'kuleden', 'kulede', 'kule']},
    amount: (v, block) => `${v}\u00a0${block ? 'blok' : 'm'}`, blockWorld: 'Bir blok dünyasındasın.',
    known: (p, h) => `${p[0]} ${h} yükseklikte.`, fact: (u, l, d) => `${u[0]}, ${l[1]} ${d} daha yüksekte.`, factLow: (u, l, d) => `${l[0]}, ${u[1]} ${d} daha alçakta.`,
    minutes: n => `Yürüyüş ${n} dakika sürüyor.`, year: n => `Yürüyüş yolu ${n} yılında yapıldı.`, trail: (n, v) => `Yürüyüş yolu ${v} uzunlukta.`, river: (n, v) => `Nehir ${v} uzunlukta.`, apples: n => `Çantanda ${n} elma var.`,
    claimCalc: s => `Biri şöyle hesapladı: ${s}. Ama bu yanlış.`, claimHeight: v => `Biri “${v}” diye cevap verdi. Ama bu yanlış.`,
    ask: (p, block) => `${p[0]} kaç ${block ? 'blok' : 'metre'} yükseklikte?`, askDiff: (hi, lo, block) => `${hi[0]}, ${lo[1]} kaç ${block ? 'blok' : 'metre'} daha yüksekte?`,
    arrowHint: (u, l, i, n) => `${n > 1 ? ['Birinci', 'İkinci', 'Üçüncü'][i] + ' ok' : 'Ok'} ${l[1]} başlıyor, ${u[2]} bitiyor.`,
    askedDiff: 'Sorulan, iki yerin farkı.', lowHint: '“Daha alçakta” diyorsa öteki yer yukarıdadır.',
    askSpare: 'Hangi sayıya hiç ihtiyacın yok?', wrongSpare: 'Bu sayı lazım. Çizimde onu bul.',
    fark: 'fark', pick: 'Çizime bak ve seç.', wrongDiff: 'Çizime bak: Sadece iki yerin arasındaki parçayı arıyorsun.',
    wrong: p => `Çizime bak: aradığın yer (${p[3]}) okun başında mı, ucunda mı?`,
    isHeight: 'Bu bir yükseklik. Sorulan, iki yerin farkı.', flip: 'Artı mı, eksi mi? Çizime bir daha bak.', nan: 'Sadece sayıyı yaz, mesela 250.'},
  de: {title: 'Höhenunterschied', chapters: ['Aufgabe', 'Punkt und Pfeil', 'Der Gipfel', 'Das zweite Dorf', 'Kontrolle'],
    names: {v1: 'Dorf', hut: 'Hütte', top: 'Gipfel', v2: '2. Dorf'}, sea: '0 m (Meer)', zoom: 'vergrößert',
    f1: v => `Dorf: ${v}`, f2: v => `Hütte: ${v} über dem Dorf`, f3: v => `Gipfel: ${v} höher als die Hütte`, f4: v => `Wie hoch ist der Gipfel? ${v}`,
    f5: v => `b) Gipfel: ${v} höher als das 2.\u00a0Dorf`, f6: v => `Wie hoch ist das 2. Dorf? ${v}`,
    skizze: 'Skizze', height: 'Höhe', diff: 'Höhenunterschied', sea1: 'wie weit über dem Meer?', from1: 'wie weit vom Dorf nach oben?',
    where: 'wo?', much: 'wie viel höher?', higher: '„höher als“', from: 'Als was?', than: 'Als das 2. Dorf: Dorf → Gipfel',
    upper: 'Du suchst den oberen Ort', lower: 'Du suchst den unteren Ort', draw: 'Zeichnen', calc2: 'Rechnen',
    climb: 'Aufstieg (m)', descent: 'Abstieg (m)',
    lab: (v, d) => d ? `Das zweite Dorf liegt ${v} m hoch: ${Math.abs(d)} m ${d > 0 ? 'höher' : 'tiefer'} als das erste.` : `Beide Dörfer liegen gleich hoch: ${v} m.`,
    places: {village: ['das Dorf', 'beim Dorf', '', 'Dorf'], village1: ['das erste Dorf', 'beim ersten Dorf', '', '1. Dorf'], village2: ['das zweite Dorf', 'beim zweiten Dorf', '', '2. Dorf'],
      hut: ['die Hütte', 'bei der Hütte', '', 'Hütte'], summit: ['der Gipfel', 'beim Gipfel', '', 'Gipfel'], lake: ['der See', 'beim See', '', 'See'],
      station: ['die Station', 'bei der Station', '', 'Station'], camp: ['das Lager', 'beim Lager', '', 'Lager'], view: ['der Aussichtspunkt', 'beim Aussichtspunkt', '', 'Aussicht'],
      mine: ['die Mine', 'bei der Mine', '', 'Mine'], castle: ['die Burg', 'bei der Burg', '', 'Burg'], tower: ['der Turm', 'beim Turm', '', 'Turm']},
    amount: (v, block) => `${v}\u00a0${block ? 'Blöcke' : 'm'}`, blockWorld: 'Du bist in einer Blockwelt.',
    known: (p, h) => `${p[0]} liegt ${h} hoch.`, fact: (u, l, d) => `${u[0]} liegt ${d} höher als ${l[0]}.`, factLow: (u, l, d) => `${l[0]} liegt ${d} tiefer als ${u[0]}.`,
    minutes: n => `Die Wanderung dauert ${n} Minuten.`, year: n => `Der Wanderweg wurde ${n} gebaut.`, trail: (n, v) => `Der Wanderweg ist ${v} lang.`, river: (n, v) => `Der Fluss ist ${v} lang.`, apples: n => `In deiner Tasche sind ${n} Äpfel.`,
    claimCalc: s => `Jemand hat so gerechnet: ${s}. Das ist aber falsch.`, claimHeight: v => `Jemand hat geantwortet: ${v}. Das ist aber falsch.`,
    ask: p => `Wie hoch liegt ${p[0]}?`, askDiff: (hi, lo) => `Wie viel höher als ${lo[0]} liegt ${hi[0]}?`,
    arrowHint: (u, l, i, n) => `${n > 1 ? `Der ${['erste', 'zweite', 'dritte'][i]} Pfeil` : 'Der Pfeil'} startet ${l[1]} und endet ${u[1]}.`,
    askedDiff: 'Gesucht ist der Unterschied der beiden Orte.', lowHint: 'Bei „tiefer als“ liegt der andere Ort oben.',
    askSpare: 'Welche Zahl brauchst du gar nicht?', wrongSpare: 'Diese Zahl brauchst du. Such sie in der Skizze.',
    fark: 'Unterschied', pick: 'Schau auf die Skizze und wähle.', wrongDiff: 'Schau auf die Skizze: Gesucht ist nur das Stück zwischen den beiden Orten.',
    wrong: p => `Schau auf die Skizze: Ist der gesuchte Ort (${p[3]}) am Start oder an der Spitze des Pfeils?`,
    isHeight: 'Das ist eine Höhe. Gesucht ist der Unterschied der beiden Orte.', flip: 'Plus oder minus? Schau noch mal auf die Skizze.', nan: 'Schreib nur die Zahl, zum Beispiel 250.'}
};

// ---------- The picture ----------
/* state = {
 *   h:      {v1, hut, top, v2}     heights in m; a missing place is left out of the mountain, top is required
 *   max:    number                 height at the upper edge (default h.top)
 *   places: {id: {v, c, name, o}}  dot with its height v in colour c ('c1' or 'res'), name below, opacity o
 *   arrows: [{a, b, side, v, c, k, o, ring}]   from the height of place a to that of b, in column L, M or R; k = grown part
 *   zoom:   {z, lo, hi}            z = 0..1 from the whole mountain to the range lo..hi
 *   ground: text                   label of the bottom line, default: sea level
 *   sea:    0..1                   dashed line from sea level up to the village
 *   walk:   {a, b, side, k}        a ring that walks along a column from a to b
 *   rings:  [ids]                  circle around a place
 * } */
const MUTE = AhaStage.colors.mute;
const group = (o, s) => o <= .01 ? '' : o >= 1 ? s : `<g opacity="${o.toFixed(2)}">${s}</g>`;
const dashed = (x1, y1, x2, y2, color, w = 2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="${w}" stroke-dasharray="5 6" fill="none"/>`;

function draw(S) {
  return ({W, H, text, colors}) => {
    const C = colors, col = {c1: C.c1, c2: C.c2, res: C.res, ink: C.ink};
    const wd = Math.min(W, 640), ox = (W - wd) / 2, at = f => ox + f * wd;
    const h = S.h, max = S.max || h.top, bottom = H - 22, upper = 48;
    const size = wd < 420 ? 15 : 16;
    const label = (x, y, s, style) => `<g stroke="${C.bg}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${text(x, y, s, style)}</g>`;
    // The span shrinks by the same factor in every frame, so the zoom looks even
    const z = S.zoom ? S.zoom.z : 0;
    let lo = 0, hi = max;
    if (z) {
      const r = (S.zoom.hi - S.zoom.lo) / max, q = (1 - Math.pow(r, z)) / (1 - r);
      lo = q * S.zoom.lo; hi = max + q * (S.zoom.hi - max);
    }
    const Y = v => bottom - (v - lo) / (hi - lo) * (bottom - upper);
    const px = {v1: at(.33), hut: at(.445), top: at(.55)};
    if (h.v2 !== undefined) px.v2 = clamp(px.top + (at(.76) - px.top) * (h.top - h.v2) / h.top, at(.6), at(.72));
    // Zoomed in, the slopes move apart, so the label of the middle arrow fits between them on a phone
    px.v1 += (at(.27) - px.v1) * z;
    if (px.v2) px.v2 += (at(.76) - px.v2) * z;
    const column = {L: at(.205), M: at(.51), R: at(.785)};

    let s = group(1 - z * 2, `<path d="M${at(.05)} ${bottom}H${at(.95)}" stroke="${C.ink}" stroke-width="2"/>` +
      text(at(.05), bottom + 17, S.ground || t('sea'), {size: 13, weight: 500, color: MUTE, anchor: 'start'}));
    const outline = [[at(.24), Y(0)], ...['v1', 'hut', 'top', 'v2'].filter(id => h[id] !== undefined).map(id => [px[id], Y(h[id])]), [at(.76), Y(0)]];
    s += `<path d="M${outline.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round" fill="none"/>`;
    if (z > .9) s += text(W / 2, 18, t('zoom'), {size: 13, weight: 500, color: MUTE});
    if (S.sea) s += dashed(px.v1, bottom, px.v1, bottom + (Y(h.v1) - bottom) * S.sea, C.c1, 3);

    (S.arrows || []).forEach(a => {
      const x = column[a.side], y1 = Y(h[a.a]), y2 = y1 + (Y(h[a.b]) - y1) * (a.k ?? 1), len = Math.abs(y2 - y1);
      const color = C.c2, d = Math.sign(y2 - y1), q = Math.min(13, len * .6);
      // In the middle column the level lines would cross the labels, short ticks mark both heights instead
      const level = id => a.side === 'M' && z < .5 ? `<path d="M${x - 10} ${Y(h[id])}h20" stroke="${C.ink}" stroke-width="2"/>` : dashed(px[id], Y(h[id]), x, Y(h[id]), MUTE);
      let part = level(a.a) + ((a.k ?? 1) > .98 ? level(a.b) : '');
      if (len > 1) part += `<path d="M${x} ${y1}V${y2}M${x - q} ${y2 - d * q}L${x} ${y2}L${x + q} ${y2 - d * q}" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="${x}" cy="${y1}" r="6" fill="${color}"/>`;
      if (a.ring) part += `<circle cx="${x}" cy="${y1}" r="14" fill="none" stroke="${C.ink}" stroke-width="3"/>`;
      if (a.v && (a.k ?? 1) > .35) {
        const mid = (y1 + Y(h[a.b])) / 2 + 6, style = {size, color: col[a.c || 'c2']};
        // The middle arrow carries its label above itself when it is too short to have it beside
        const full = Math.abs(Y(h[a.b]) - y1);
        part += a.side === 'L' ? label(x - 16, mid, a.v, {...style, anchor: 'end'}) : a.side === 'R' ? label(x + 16, mid, a.v, {...style, anchor: 'start'})
          : z > .5 ? label(x + 13, mid, a.v, {...style, size: 17, anchor: 'start'}) : full > 40 ? label(x - 13, mid, a.v, {...style, anchor: 'end'}) : label(x, Math.min(y1, Y(h[a.b])) - 12, a.v, style);
      }
      // While zooming in, the middle arrow waits until the labels have moved out of its way
      s += group((a.o ?? 1) * (a.side === 'M' && S.zoom ? clamp(2 * z - 1) : 1), part);
    });

    Object.entries(S.places).forEach(([id, p]) => {
      const x = px[id], y = Y(h[id]), color = col[p.c] || C.ink;
      let part = `<circle cx="${x}" cy="${y}" r="${p.c ? 9 : 6.5}" fill="${color}" stroke="${C.bg}" stroke-width="4"/>`;
      const ringed = (S.rings || []).includes(id), gap = ringed ? 19 : 11;
      if (ringed) part += `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${C.ink}" stroke-width="3" stroke-dasharray="6 5"/>`;
      // Where the two lines of text go: [x, anchor, baseline of the height, baseline of the name]
      let spot;
      const lift = ringed ? 20 : 13;
      if (id === 'top') spot = [x, 'middle', y - lift, p.v ? y - lift - 18 : y - lift];
      else if (z > .5 && (id === 'v1' || id === 'v2')) {
        const low = h[id] <= h[id === 'v1' ? 'v2' : 'v1'];
        spot = [x + (id === 'v1' ? gap : -gap), id === 'v1' ? 'start' : 'end', low ? y + 21 : y - 11, low ? y + 38 : y - 29];
      } else if (id === 'hut') {
        // Below the level line, unless the slope is so flat that it would run through the name
        const flat = Y(h.v1) - y < 45;
        spot = [x - (ringed ? 19 : 9), 'end', y - 8, p.v ? flat ? y - 25 : y + 18 : y - 8];
      } else {
        // Inside the mountain, unless the place is so high that there is no room there
        const slope = px.v1 + (px.top - px.v1) * clamp((h[id] - h.v1) / (h.top - h.v1)), narrow = id === 'v2' && x - slope < 72;
        const right = id === 'v1' || narrow, up = bottom - y < 30;
        spot = [x + (right ? gap : -gap), right ? 'start' : 'end', narrow ? y + 19 : up ? y - 8 : y + 5, narrow ? y + 36 : up ? y - (p.v ? 25 : 8) : y + (p.v ? 22 : 5)];
      }
      const [tx, anchor, ny, my] = spot;
      if (p.v) part += label(tx, ny, p.v, {size, color, anchor});
      if (p.name) part += label(tx, my, p.name, {size: 13, weight: 500, color: MUTE, anchor});
      s += group((p.o ?? 1) * (id === 'hut' || id === 'top' ? 1 - z : 1), part);
    });

    if (S.walk) {
      const x = column[S.walk.side], y1 = Y(h[S.walk.a]), y = y1 + (Y(h[S.walk.b]) - y1) * S.walk.k;
      s += `<circle cx="${x}" cy="${y}" r="11" fill="${C.bg}" stroke="${C.ink}" stroke-width="6"/>`;
    }
    return s;
  };
}
const sketch = S => ({dom: null, figure: false, extra: draw(S)});
const grow = (p, from, dur = .18) => ease(clamp((p - from) / dur));

// ---------- The lesson's numbers ----------
const H = {v1: 845, hut: 2081, top: 2467, v2: 955};
const m = v => `${v} m`;
const place = (id, v, c, more = {}) => ({name: t('names')[id], v, c, ...more});
const given = (more = {}) => place('v1', m(845), 'c1', more);
const UP1 = (more = {}) => ({a: 'v1', b: 'hut', side: 'L', v: m(1236), ...more});
const UP2 = (more = {}) => ({a: 'hut', b: 'top', side: 'L', v: m(386), ...more});
const DOWN = (more = {}) => ({a: 'v2', b: 'top', side: 'R', v: m(1512), ...more});
const BETWEEN = (more = {}) => ({a: 'v1', b: 'v2', side: 'M', ...more});
const HUT = () => place('hut', m(2081), 'res'), TOP = () => place('top', m(2467), 'res');
const V2ASK = (more = {}) => place('v2', '? m', 'c1', more), V2 = () => place('v2', m(955), 'res');
// The sketch once everything about part a is known
const partA = (more = {}, o = 1) => ({h: H, places: {v1: given(), hut: HUT(), top: TOP()}, arrows: [UP1({o}), UP2({o})], ...more});
const ZOOM = z => ({z, lo: 800, hi: 1000});
const zoomed = (z, arrow, more = {}) => ({h: H, zoom: ZOOM(z), places: {v1: given(), hut: HUT(), top: TOP(), v2: V2()},
  arrows: [UP1({o: 1 - z}), UP2({o: 1 - z}), DOWN({o: 1 - z}), ...arrow], ...more});

// ---------- Boards ----------
const c = (cls, s) => `<span class="${cls}">${s}</span>`;
const big = (html, size = 1) => `<div class="fit"><div class="row1" style="gap:.28em;font-size:${size}em">${html}</div></div>`;
const say = (html, size) => `<div class="say"${size ? ` style="font-size:${size}px"` : ''}>${html}</div>`;
const list = lines => say(lines.join('<br>'), 18);
const facts = n => list([t('f1')(c('c1', m(845))), t('f2')(c('c2', m(1236))), t('f3')(c('c2', m(386))), t('f4')(c('c1', '? m'))].slice(0, n));
const sumLine = (a, op, b, result) => big(`${a}${c('', op)}${b}${c('', '=')}${result === null ? c('ghost', '?') : c('res pop', m(result))}`);
const card = (lit, head, small) => `<div class="${lit ? 'lit now' : ''}"><b>${head}</b><small style="font-size:15px">${small}</small></div>`;
const cards = (...x) => `<div class="cards" style="--n:2">${x.join('')}</div>`;
const chain = () => big(`${c('c1', '● 845 m')}${c('c2', '↑ 1236 m')}${c('c1', '● ? m')}`, .75);

// ---------- Scenes, one per beat ----------
const scenes = {
  a1: {marks: () => [cue('a1', 1)], board: k => facts(1 + k), pose: p => sketch({h: H,
    places: {v1: given(), hut: place('hut', '', '', {o: grow(p, cue('a1', 0), .1)})},
    arrows: [UP1({k: grow(p, cue('a1', 1), .25)})]})},
  a2: {marks: () => [cue('a2', 1)], board: k => facts(3 + k), pose: p => sketch({h: H,
    places: {v1: given(), hut: place('hut'), top: place('top', p > cue('a2', 1) ? '? m' : '', p > cue('a2', 1) ? 'c1' : '')},
    arrows: [UP1(), UP2({k: grow(p, cue('a2', 0), .25)})]})},
  a3: {marks: () => [cue('a3', 0)], board: k => k ? big(c('pop', t('skizze')), .9) : facts(4), pose: p => {
    const A = cue('a3', 0), on = p >= A;
    return sketch({h: H, places: {v1: given(), hut: place('hut', on ? '? m' : '', on ? 'c1' : ''), top: place('top', '? m', 'c1')},
      arrows: [UP1({k: on ? grow(p, A, .2) : 1, o: on ? 1 : .3}), UP2({k: on ? grow(p, A + .2, .2) : 1, o: on ? 1 : .3})]});
  }},

  b1: {marks: () => [cue('b1', 0)], board: k => big(c('c1', '● 845 m'), .9) + say(`${c('c1', t('height'))}<br>${k ? t('sea1') : '&nbsp;'}`),
    pose: p => sketch({h: H, places: {v1: given(), hut: place('hut', '', '', {o: .3}), top: place('top', '', '', {o: .3})},
      arrows: [UP1({o: .2}), UP2({o: .2})], sea: grow(p, cue('b1', 0), .3)})},
  b2: {marks: () => [cue('b2', 0)], board: k => big(c('c2', '↑ 1236 m'), .9) + say(`${c('c2', t('diff'))}<br>${k ? t('from1') : '&nbsp;'}`),
    pose: p => sketch({h: H, places: {v1: given(), hut: place('hut'), top: place('top', '', '', {o: .3})},
      arrows: [UP1({k: grow(p, .06, .4), ring: p > cue('b2', 0)}), UP2({o: .2})]})},
  b3: {marks: () => [cue('b3', 0)], board: k => cards(card(true, c('c1', '●'), `${t('height')}: ${t('where')}`), card(k, c('c2', '↑'), `${t('diff')}: ${t('much')}`)),
    pose: p => sketch({h: H, places: {v1: given(), hut: place('hut', '? m', 'c1'), top: place('top', '? m', 'c1')},
      arrows: [UP1({o: p > cue('b3', 0) ? 1 : .2, ring: p > cue('b3', 1)}), UP2({o: p > cue('b3', 0) ? 1 : .2})]})},
  b4: {marks: () => [cue('b4', 0)], board: k => say(`${t('higher')} → <b>${k ? t('from') : '&nbsp;'}</b>`, 26),
    pose: p => sketch({h: H, places: {v1: given(), hut: place('hut', '? m', 'c1'), top: place('top', '? m', 'c1')},
      arrows: [UP1({ring: p > cue('b4', 1)}), UP2({ring: p > cue('b4', 1)})]})},

  c1: {board: chain, pose: p => sketch({h: H,
    places: {v1: given(), hut: place('hut', p > cue('c1', 1) ? '? m' : '', p > cue('c1', 1) ? 'c1' : ''), top: place('top', '', '', {o: .3})},
    arrows: [UP1({k: grow(p, cue('c1', 0), .3), ring: true}), UP2({o: .2})]})},
  c2: {marks: () => [cue('c2', 0)], board: k => sumLine(c('c1', 845), '+', c('c2', 1236), k ? 2081 : null),
    pose: p => {
      const known = p > cue('c2', 0), only = p > cue('c2', 1);
      return sketch({h: H, places: {v1: given({o: only ? .35 : 1}), hut: known ? HUT() : place('hut', '? m', 'c1'), top: place('top', '', '', {o: .3})},
        arrows: [UP1({ring: only}), UP2({o: .2})]});
    }},
  c3: {board: () => big(`${c('res', '● 2081 m')}${c('c2', '↑ 386 m')}${c('c1', '● ? m')}`, .75),
    pose: p => sketch({h: H, places: {v1: given(), hut: HUT(), top: place('top', '? m', 'c1')},
      arrows: [UP1({o: .3}), UP2({k: grow(p, cue('c3', 0), .3), ring: true})]})},
  c4: {marks: () => [cue('c4', 0)], board: k => sumLine(c('res', 2081), '+', c('c2', 386), k ? 2467 : null),
    pose: p => sketch({h: H, places: {v1: given(), hut: HUT(), top: p > cue('c4', 0) ? TOP() : place('top', '? m', 'c1')}, arrows: [UP1(), UP2()]})},

  d1: {marks: () => [cue('d1', 0)], board: k => list([t('f5')(c('c2', m(1512))), k ? t('f6')(c('c1', '? m')) : '&nbsp;']),
    pose: p => sketch({h: H, places: {v1: given(), hut: HUT(), top: TOP(), v2: V2ASK({o: grow(p, cue('d1', 0), .1)})}, arrows: [UP1({o: .25}), UP2({o: .25})]})},
  d2: {marks: () => [cue('d2', 0)], board: k => say(`${t('higher')} → <b>${t('from')}</b><br>${k ? c('c1', t('than')) : '&nbsp;'}`, 22),
    pose: p => {
      const A = cue('d2', 0);
      return sketch({h: H, places: {v1: given({o: .4}), hut: HUT(), top: TOP(), v2: V2ASK()},
        arrows: [UP1({o: .15}), UP2({o: .15}), DOWN({k: grow(p, A, cue('d2', 1) + .2 - A), ring: p > A})]});
    }},
  d3: {board: () => big(`${c('res', 2467)}${c('ghost', '?')}${c('c2', 1512)}`),
    pose: () => sketch({h: H, places: {v1: given({o: .4}), hut: HUT(), top: TOP(), v2: V2ASK()}, arrows: [UP1({o: .15}), UP2({o: .15}), DOWN()]})},
  d4: {board: () => sumLine(c('res', 2467), c('pop', M), c('c2', 1512), null),
    pose: p => sketch({h: H, places: {v1: given({o: .4}), hut: HUT(), top: TOP(), v2: V2ASK()}, arrows: [UP1({o: .15}), UP2({o: .15}), DOWN()],
      walk: {a: 'top', b: 'v2', side: 'R', k: grow(p, cue('d4', 0), .92 - cue('d4', 0))}})},
  d5: {marks: () => [cue('d5', 0)], board: k => sumLine(c('res', 2467), M, c('c2', 1512), k ? 955 : null),
    pose: p => sketch({h: H, places: {v1: given({o: .4}), hut: HUT(), top: TOP(), v2: p > cue('d5', 0) ? V2() : V2ASK()}, arrows: [UP1({o: .15}), UP2({o: .15}), DOWN()]})},
  d6: {marks: () => [cue('d6', 0)], board: k => cards(card(k, '↑ +', t('upper')), card(k, `↓ ${M}`, t('lower'))),
    pose: p => sketch({h: H, places: {v1: given(), hut: HUT(), top: TOP(), v2: V2()}, arrows: [UP1(), UP2({o: .25}), DOWN()],
      rings: p > cue('d6', 0) ? ['hut', 'v2'] : []})},
  d7: {board: () => big(`${c('c1', '● 845 m')}${c('c2', '↑ ? m')}${c('res', '● 955 m')}`, .75),
    pose: p => sketch(zoomed(grow(p, .05, .35), [BETWEEN({k: grow(p, .45, .25), v: '? m', o: p > .45 ? 1 : 0})]))},
  d8: {marks: () => [cue('d8', 0), cue('d8', 1)],
    board: k => k ? sumLine(c('res', 955), M, c('c1', 845), k > 1 ? 110 : null) : big(c('c2', '? m')),
    pose: p => sketch(zoomed(1, [BETWEEN(p > cue('d8', 1) ? {v: m(110), c: 'res'} : {v: '? m'})]))},

  e1: {marks: () => [cue('e1', 1), cue('e1', 2)],
    board: k => k ? sumLine(c('c2', 1236), '+', c('c2', 386), k > 1 ? 1622 : null) : big(c('ghost', '?')),
    pose: p => {
      const z = 1 - grow(p, 0, .15), one = p > cue('e1', 2);
      const up = one ? [{a: 'v1', b: 'top', side: 'L', v: m(1622), c: 'res'}] : [UP1({o: 1 - z}), UP2({o: 1 - z})];
      return sketch({h: H, zoom: ZOOM(z), places: {v1: given(), hut: place('hut', m(2081), 'res', {o: .35}), top: TOP(), v2: V2()}, arrows: [...up, DOWN({o: .2 * (1 - z)})]});
    }},
  e2: {marks: () => [cue('e2', 0), cue('e2', 1)],
    board: k => k ? sumLine(c('res', 1622), M, c('c2', 1512), k > 1 ? 110 : null) + (k > 1 ? big(c('res pop', '✓'), .8) : '') : big(c('c2', `↓ 1512 m`), .9),
    pose: p => {
      const z = grow(p, cue('e2', 1), .15), down = grow(p, .05, cue('e2', 0) - .08);
      return sketch({h: H, zoom: ZOOM(z), places: {v1: given(), hut: place('hut', m(2081), 'res', {o: .35}), top: TOP(), v2: V2()},
        arrows: [{a: 'v1', b: 'top', side: 'L', v: m(1622), c: 'res', o: 1 - z}, DOWN({o: 1 - z}), BETWEEN({v: m(110), c: 'res', o: z})],
        walk: z ? null : {a: 'top', b: 'v2', side: 'R', k: down}});
    }},
  e3: {marks: () => [cue('e3', 0), cue('e3', 1)],
    board: k => say(`<b class="${k ? '' : 'dim'}">1.&nbsp;${t('draw')}</b> &nbsp;→&nbsp; <b class="${k > 1 ? '' : 'dim'}">2.&nbsp;${t('calc2')}</b>`, 26),
    pose: p => sketch(zoomed(1 - grow(p, 0, .2), []))}
};

const quizzes = {
  1: {options: [['2081', 2081], ['1236', 1236], ['391', 391]], answer: 2081, hint: p => sketch({h: H,
    places: {v1: given(), hut: place('hut', p > cue('h1', 1) ? '? m' : '', p > cue('h1', 1) ? 'c1' : ''), top: place('top', '', '', {o: .3})},
    arrows: [UP1({k: grow(p, cue('h1', 0), .35), ring: p > cue('h1', 0)}), UP2({o: .2})], rings: p > cue('h1', 1) ? ['hut'] : []})},
  2: {options: [['+', 1], [M, -1]], answer: -1, hint: p => sketch({h: H,
    places: {v1: given({o: .4}), hut: place('hut', m(2081), 'res', {o: .4}), top: TOP(), v2: V2ASK()},
    arrows: [UP1({o: .15}), UP2({o: .15}), DOWN()], rings: p > cue('h2', 0) ? ['top', 'v2'] : []})},
  3: {options: [['955', 955], [`955 ${M} 845`, 110], ['955 + 845', 1800]], answer: 110, hint: p => sketch(zoomed(1,
    [BETWEEN({v: '? m', k: grow(p, cue('h3', 0), .3), o: p > cue('h3', 0) ? 1 : 0})], {rings: p > cue('h3', 1) ? ['v1', 'v2'] : []}))}
};

// ---------- Try-out: climb from the village to the summit, then go down to the second village ----------
const SMALL = 350;   // metres; a shorter difference arrow cannot be read on the whole mountain
const lab = {
  state: {up: 1620, down: 1510}, seconds: 4,
  controls: [
    {key: 'up', type: 'range', label: 'climb', min: 800, max: 1800, step: 10},
    {key: 'down', type: 'range', label: 'descent', min: 200, max: 1600, step: 10}],
  message: s => t('lab')(845 + s.up - s.down, s.up - s.down),
  board: (s, done) => big(`${c('c1', 845)}${c('', '+')}${c('c2', s.up)}${c('', M)}${c('c2', s.down)}${c('', '=')}${done ? c('res pop', m(845 + s.up - s.down)) : c('ghost', '?')}`),
  pose: (s, p) => {
    const top = 845 + s.up, v2 = top - s.down, d = v2 - 845, seen = p >= .3;
    const small = d && Math.abs(d) < SMALL, z = small ? grow(p, .6, .25) : 0, pad = Math.max(30, Math.abs(d) * .4);
    return sketch({h: {v1: 845, top, v2}, max: 2645, zoom: small ? {z, lo: Math.min(845, v2) - pad, hi: Math.max(845, v2) + pad} : null,
      places: {v1: given(), top: place('top', m(top), 'res'), v2: place('v2', seen ? m(v2) : '', 'res', {o: seen ? 1 : 0})},
      arrows: [{a: 'v1', b: 'top', side: 'L', v: m(s.up), k: grow(p, 0, .15), o: 1 - z}, {a: 'top', b: 'v2', side: 'R', v: m(s.down), k: grow(p, .15, .15), o: p > .15 ? 1 - z : 0},
        BETWEEN({v: d ? m(Math.abs(d)) : '', c: 'res', o: small ? z : seen && d ? 1 : 0})]});
  }
};

// ---------- Practice ----------
/* A task: {form, names: {id: place}, known: [id, height], facts: [[upper id, lower id, difference]], ask: id or [higher id, lower id]}
 * The facts are in the order in which they are solved. Optional:
 *   also:   [id, height]   a second given height
 *   low:    [booleans]     facts told as "lower than" instead of "higher than"
 *   hidden: true           the text gives no height at all, only differences
 *   extra:  [kind, n, i]   a number that is not needed, told before fact i
 *   claim:  true           the text shows a wrong solution
 *   block:  true           a world of blocks: small numbers, counted in blocks */
const FORMS = [
  ['up', 'down', 'upLow', 'downLow', 'gap', 'fix'],
  ['up', 'down', 'mix', 'words', 'extra', 'fix'],
  ['gap', 'extra', 'hidden', 'back', 'part', 'fix']];
const pick = a => a[rnd(0, a.length - 1)], chance = p => Math.random() < p;
// Every form comes once before one is repeated
const bags = [[], [], []], last = [];
function deal(level) {
  if (!bags[level].length) {
    const bag = [...FORMS[level]];
    while (bag.length) bags[level].push(bag.splice(rnd(0, bag.length - 1), 1)[0]);
    if (bags[level].at(-1) === last[level]) bags[level].reverse();
  }
  return last[level] = bags[level].pop();
}
function makeOne(form, block) {   // one arrow
  const low = pick(block ? ['village', 'mine'] : ['village', 'lake', 'station']), high = pick(block ? ['castle', 'tower'] : ['hut', 'camp', 'view']);
  const a = block ? rnd(20, 120) : 5 * rnd(30, 260), d = block ? rnd(15, 120) : 5 * rnd(30, 240), task = {names: {v1: low, hut: high}, facts: [['hut', 'v1', d]]};
  if (form === 'gap') return {...task, known: ['hut', a + d], also: ['v1', a], facts: [], ask: ['hut', 'v1']};
  if (form === 'up' || form === 'upLow') return {...task, known: ['v1', a], low: [form === 'upLow'], ask: 'hut'};
  return {...task, known: ['hut', a + d], low: [form === 'downLow'], claim: form === 'fix', ask: 'v1'};
}
function makeTwo(form, block) {   // two arrows
  const a = block ? rnd(20, 90) : rnd(400, 1200), d1 = block ? rnd(50, 110) : rnd(600, 1400), d2 = block ? rnd(25, 60) : rnd(200, 600), top = a + d1 + d2;
  const kind = form === 'words' ? pick(['up', 'down']) : form === 'extra' ? pick(['up', 'down', 'mix']) : form === 'fix' ? pick(['down', 'mix']) : form;
  const more = {claim: form === 'fix', low: form === 'words' ? pick([[true, false], [false, true]]) : []};
  const extra = needed => form === 'extra' ? spare(block, needed) : null;
  if (kind === 'mix') {
    const b = a + (block ? rnd(-15, 20) : rnd(-250, 350));
    return {...more, extra: extra([a, d1 + d2, top - b]), names: {v1: 'village1', top: 'summit', v2: 'village2'}, known: ['v1', a], facts: [['top', 'v1', d1 + d2], ['top', 'v2', top - b]], ask: 'v2'};
  }
  const names = {v1: 'village', hut: block ? 'castle' : 'hut', top: 'summit'}, facts = [['hut', 'v1', d1], ['top', 'hut', d2]];
  more.extra = extra([kind === 'up' ? a : top, d1, d2]);
  return kind === 'up' ? {...more, names, known: ['v1', a], facts, ask: 'top'} : {...more, names, known: ['top', top], facts: facts.reverse(), ask: 'v1'};
}
function makeThree(form, block) {   // two villages
  const a = block ? rnd(30, 90) : rnd(400, 1200), d1 = block ? rnd(50, 110) : rnd(600, 1400), d2 = block ? rnd(25, 60) : rnd(200, 600), top = a + d1 + d2;
  const hut = block ? 'castle' : 'hut', diff = block ? rnd(5, 20) : rnd(30, 300), b = a + (form === 'hidden' || chance(.5) ? diff : -diff);
  if (form === 'part') return {names: {v1: 'village', hut, top: 'summit'}, known: ['v1', a], also: ['top', top], facts: [['hut', 'v1', d1]], ask: ['top', 'hut']};
  const task = {names: {v1: 'village1', hut, top: 'summit', v2: 'village2'}, known: ['v1', a], facts: [['hut', 'v1', d1], ['top', 'hut', d2], ['top', 'v2', top - b]]};
  if (form === 'back') return {...task, known: ['v2', b], facts: task.facts.reverse(), ask: 'v1'};
  return {...task, ask: b > a ? ['v2', 'v1'] : ['v1', 'v2'], hidden: form === 'hidden', claim: form === 'fix', extra: form === 'extra' ? spare(block, [a, d1, d2, top - b]) : null,
    low: form === 'gap' ? [false, false, chance(.5)] : []};
}
/* A number that is not needed: sometimes small, sometimes large, sometimes even a length, so that its size gives nothing away.
 * It always differs from the needed numbers, so that the question for it has one answer. */
function spare(block, needed) {
  const [kind, n] = pick(block ? [['apples', rnd(3, 64)], ['river', rnd(60, 300)]] : [['minutes', 5 * rnd(8, 60)], ['trail', 50 * rnd(30, 120)], ['year', rnd(1900, 2020)]]);
  return needed.includes(n) ? spare(block, needed) : [kind, n, rnd(0, needed.length - 1)];
}

function solve(x) {
  const h = {[x.known[0]]: x.known[1]}, steps = [];
  if (x.also) h[x.also[0]] = x.also[1];
  x.facts.forEach(([u, l, d]) => {
    const up = h[l] !== undefined, from = up ? l : u, to = up ? u : l;
    h[to] = h[from] + (up ? d : -d);
    steps.push({from, to, d, op: up ? 1 : -1, side: l === 'v2' ? 'R' : 'L'});
  });
  return {h, steps};
}
/* The calculation, term by term: {start: [value, colour], ops: [{op, v, c, from, to, side}], direct, value}
 * direct: the calculation gives the asked difference at once, without heights in between */
function calc(x) {
  const {h, steps} = solve(x);
  let start = [x.known[1], 'c1'], ops = steps.map(s => ({...s, v: s.d, c: 'c2'})), direct = false;
  if (x.form === 'gap' && !x.facts.length) {
    const [hi, lo] = x.ask;
    direct = true; start = [h[hi], 'c1']; ops = [{op: -1, v: h[lo], c: 'c1', from: hi, to: lo, side: 'L'}];
  }
  if (x.hidden) { direct = true; start = [steps[0].d, 'c2']; ops = ops.slice(1); }
  return {h, start, ops, direct, value: ops.reduce((y, o) => y + o.op * o.v, start[0])};
}
const answer = x => { const {h} = solve(x); return Array.isArray(x.ask) ? h[x.ask[0]] - h[x.ask[1]] : h[x.ask]; };
const who = (x, id) => t('places')[x.names[id]];
const cap = s => s[0].toLocaleUpperCase(document.documentElement.lang) + s.slice(1);
const unit = x => v => x.block ? `${v}` : m(v);   // on the board and in the sketch
function claimed(x) {
  const {h, start, ops} = calc(x);
  if (Array.isArray(x.ask)) return t('claimHeight')(t('amount')(h.v2, x.block));
  const wrong = ops.map((o, i) => i === ops.length - 1 ? {...o, op: -o.op} : o);
  return t('claimCalc')(start[0] + wrong.map(o => ` ${o.op > 0 ? '+' : M} ${o.v}`).join('') + ` = ${wrong.reduce((y, o) => y + o.op * o.v, start[0])}`);
}
function story(x) {
  const amount = v => t('amount')(v, x.block), s = x.block ? [t('blockWorld')] : [];
  if (!x.hidden) s.push(t('known')(who(x, x.known[0]), amount(x.known[1])));
  if (x.also) s.push(t('known')(who(x, x.also[0]), amount(x.also[1])));
  const told = x.facts.map(([u, l, d], i) => t(x.low && x.low[i] ? 'factLow' : 'fact')(who(x, u), who(x, l), amount(d)));
  if (x.extra) told.splice(x.extra[2], 0, t(x.extra[0])(x.extra[1], amount(x.extra[1])));
  s.push(...told);
  if (x.claim) s.push(claimed(x));
  s.push(Array.isArray(x.ask) ? t('askDiff')(who(x, x.ask[0]), who(x, x.ask[1]), x.block) : t('ask')(who(x, x.ask), x.block));
  return s.map(cap).join(' ');
}
const villages = x => Array.isArray(x.ask) && x.ask.includes('v2');
// The sketch of a task; solved: results appear in green, z: how far the zoom is
function taskSketch(x, {solved = false, z = 0, walk = null} = {}) {
  const {h} = solve(x), u = unit(x), places = {};
  const peak = h.top ?? Math.round(Math.max(...Object.values(h)) * 1.15 + (x.block ? 20 : 200));
  Object.keys(x.names).forEach(id => {
    const given = !x.hidden && id === x.known[0] || x.also && id === x.also[0];
    const v = given || solved && !x.hidden ? u(h[id]) : id === x.ask ? u('?') : '';
    places[id] = {name: who(x, id)[3], v, c: given ? 'c1' : solved && v ? 'res' : v ? 'c1' : ''};
  });
  const arrows = x.facts.map(([up, l, d]) => ({a: l, b: up, side: l === 'v2' ? 'R' : 'L', v: u(d), o: 1 - z}));
  let zoom;
  if (villages(x)) {
    const [hi, lo] = x.ask, d = h[hi] - h[lo], pad = Math.max(x.block ? 2 : 30, Math.round(d * .4));
    zoom = {z, lo: h[lo] - pad, hi: h[hi] + pad};
    // Too short to read on the whole mountain, so it appears with the zoom after the right answer
    if (solved) arrows.push({a: lo, b: hi, side: 'M', v: u(d), c: 'res', o: z});
  } else if (Array.isArray(x.ask)) {
    const [hi, lo] = x.ask;
    arrows.push({a: lo, b: hi, side: 'L', v: u(solved ? h[hi] - h[lo] : '?'), c: solved ? 'res' : 'c2'});
  }
  return {h: {...h, top: peak}, places, arrows, zoom, walk, ground: x.block ? '0' : ''};
}
const signs = [['+', 1], [M, -1]];
const practice = {
  make(level, again) {   // again: a form that was too hard before, or nothing
    const form = again || deal(level), block = chance(.3);
    return {form, block, ...[makeOne, makeTwo, makeThree][level](form, block)};
  },
  steps(x) {
    const {ops, direct} = calc(x);
    const numbers = x.facts.map(f => f[2]);   // in the order of the text
    if (x.extra) numbers.splice(x.extra[2], 0, x.extra[1]);
    numbers.unshift(x.known[1]);
    const first = x.extra ? [{options: numbers.map(n => ['' + n, n]), answer: x.extra[1], wrong: t('wrongSpare'), pose: () => sketch(taskSketch(x))}] : [];
    return first.concat(ops.map(o => ({options: signs, answer: o.op, wrong: direct ? t('wrongDiff') : t('wrong')(who(x, o.to)),
      pose: p => sketch(taskSketch(x, {walk: {a: o.from, b: o.to, side: o.side, k: grow(p, .15, .6)}}))})));
  },
  board(x, at, ok) {
    if (x.extra && !at--) return say(story(x), 17) + say(t('askSpare'), 18);
    const {h, start, ops, direct, value} = calc(x), u = unit(x), end = at >= ops.length, pair = Array.isArray(x.ask) && !direct;
    const terms = ops.map((o, i) => (i < at ? c('', o.op > 0 ? '+' : M) : i === at ? c('ghost', '?') : c('dim', '·')) + c(o.c, o.v)).join('');
    const target = direct ? c('c2', t('fark')) : c('c1', who(x, ops[end ? ops.length - 1 : at].to)[3]);
    const out = say(story(x), 17) + big(c(start[1], start[0]) + terms + c('', '=') + (ok ? c('res pop', u(value)) : c('ghost', '?')), .7);
    if (!end || !pair) return out + say(`${target} = ${ok ? u(value) : '?'}`, 16);
    if (!ok) return out + say(`${target} = ?<br>${c('c2', t('fark'))} = ?`, 16);
    const height = id => c(id === x.known[0] || x.also && id === x.also[0] ? 'c1' : 'res', h[id]), [hi, lo] = x.ask;
    return out + big(`${height(hi)}${c('', M)}${height(lo)}${c('', '=')}${c('res pop', u(h[hi] - h[lo]))}`, .7);
  },
  answer,
  feedback(x, v) {
    const {h, start, ops, direct} = calc(x);
    if (Array.isArray(x.ask) && Object.values(h).includes(v)) return t('isHeight');
    if (Array.isArray(x.ask) && !direct) return null;
    // The result of any other choice of plus and minus
    let all = [start[0]];
    ops.forEach(o => { all = all.flatMap(y => [y + o.v, y - o.v]); });
    return all.includes(v) ? t('flip') : null;
  },
  hint(x) {
    const s = x.facts.map(([u, l], i) => t('arrowHint')(who(x, u), who(x, l), i, x.facts.length));
    if (x.low && x.low.some(Boolean)) s.push(t('lowHint'));
    if (Array.isArray(x.ask)) s.push(t('askedDiff'));
    return s.join(' ');
  },
  pose(x, sec) {   // sec: seconds since the right answer, or null
    if (sec === null) return sketch(taskSketch(x));
    return sketch(taskSketch(x, {solved: true, z: villages(x) ? grow(sec, 1.2, 1.2) : 0}));
  }
};

Aha.start({id: 'mathe/hoehenunterschied', texts, beats: BEATS, scenes, quizzes, lab, practice});
}
