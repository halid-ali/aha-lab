/* Zahlenmauer: the wall where only the top and the two outer bottom stones are known.
 * Idea: the wall opens up. The top becomes a strip, to scale, and falls apart into the bottom stones, so the middle one is seen twice.
 *   orange: an outer bottom stone -> counts once
 *   blue:   a middle bottom stone (x) -> counts more than once
 *   green:  only results that were calculated */
{
const {t, cue, clamp, ease, rnd, M} = Aha;

const texts = {
  tr: {title: 'Sayı duvarı', dot: '×', chapters: ['Sayı duvarı', 'Nereden başlamalı?', 'Duvarı aç', 'Hesapla', 'Kontrol'],
    wallName: 'Sayı duvarı<br>(Zahlenmauer)', three: 'Bilinen taşlar: üç tane', need: 'Gereken: üçgende <b>2</b> bilinen taş', have: 'Burada: her üçgende yalnızca <b>1</b>',
    parts: '1005 hangi parçalardan oluşuyor?', countQ: '1005’in içinde m kaç kere var?', edge: 'Kenar', mid: 'Orta', oneOrTwo: 'Bir m mi, iki m mi?',
    rows: n => `${n} sıra`, turn: 'Şimdi sıra sende!', left: 'Sol kenar', middle: 'Orta (m)', right: 'Sağ kenar',
    labStart: T => `En üstteki taş ${T}. Alttan bir taşı 1 büyüt: en üstteki ne kadar değişiyor?`,
    labMove: (who, d, D, T) => `${who} ${d} → en üstteki taş ${D}. Şimdi ${T}.`,
    // practice
    blockWorld: 'Bir blok dünyasında kasalardan bir duvar kurdun: her kasada, altındaki iki kasanın toplamı kadar blok var.',
    q: {
      top: 'Duvarı yukarı doğru tamamla. Soru işaretli taşa hangi sayı gelir?',
      edge: 'Alt sıranın kenarındaki bir taş eksik. Soru işaretli taşa hangi sayı gelir?',
      middle: 'Alt sıranın ortasındaki taş eksik. Soru işaretli taşa hangi sayı gelir?',
      fill: 'Taşları adım adım doldur. En sonunda soru işaretli taşa hangi sayı gelir?',
      fix: 'Bu duvarda bir taş yanlış. O taşta doğru sayı kaç olmalı?',
      start: 'Bu duvarda hesaba hangi üçgenden başlayabilirsin? Oradaki taşı hesapla.'},
    qBlock: 'Soru işaretli kasada kaç blok var?', startBlock: 'Hesaba hangi üçgenden başlayabilirsin? Oradaki kasada kaç blok var?',
    growBlock: n => `Alt ortadaki kasaya ${n} blok daha koyarsan, en üstteki kasada kaç blok daha olur?`,
    q2: {
      mid: (T, a, d) => `En üstte ${T}, alttaki kenarlarda ${a} ve ${d} var. Ortadaki taş m\u00a0kaçtır?`,
      row: (T, a, d) => `En üstte ${T}, alttaki kenarlarda ${a} ve ${d} var. Orta sıradaki soru işaretli taşa hangi sayı gelir?`,
      equal: (T, a) => `Alttaki iki kenar taşı aynı: ikisi de ${a}. En üstte ${T} var. Ortadaki taş m\u00a0kaçtır?`,
      story: (T, a, d) => `En üstteki kasada ${T} blok, alttaki sol kasada ${a}, sağ kasada ${d} blok var. Alt ortadaki kasada kaç blok (m) var?`,
      wrong: (T, a, d) => `En üstte ${T}, alttaki kenarlarda ${a} ve ${d} var. Biri aşağıdaki gibi hesapladı ama bu yanlış. m gerçekte\u00a0kaçtır?`,
      sum: (T, S) => `En üstte ${T} var. Alttaki iki kenar taşının toplamı ${S}. Ortadaki taş m\u00a0kaçtır?`},
    q3: {
      edge: x => `Alt ortadaki taş ${x}. Soru işaretli kenar taşına hangi sayı gelir?`,
      equalEdges: (x, T) => `Alt ortadaki taş ${x}, en üstte ${T} var. İki kenar taşı birbirine eşit. Bir kenar taşı kaçtır?`,
      grow: n => `Alt ortadaki taş ${n} büyürse, en üstteki taş ne kadar büyür?`,
      rise: n => `Kenar taşları aynı kalıyor ve en üstteki taş ${n} büyüyor. Alt ortadaki taş ne kadar büyür?`,
      four: 'Bu duvar dört sıralı. Soru işaretli taşa hangi sayı gelir?',
      tall: 'Bu dört sıralı duvarda yalnızca en üstteki ve alttan üç taş belli. Soru işaretli taşa (m) hangi sayı gelir?',
      wrong: 'Biri aşağıdaki gibi hesapladı ama bu yanlış. m gerçekte\u00a0kaçtır?'},
    howOften: who => `${who} en üstteki sayıda kaç kere var?`, howOftenSmall: who => `${who} küçük duvarın tepesinde kaç kere var?`,
    stone: {x: 'm', m: 'Alt ortadaki taş', a: 'Soldaki kenar taşı', d: 'Sağdaki kenar taşı', b: 'm’nin yanındaki orta taş'},
    whatOff: (T, x) => `Yalnızca ${x} kalsın diye ${T} sayısından ne çıkarmalıyız?`, xs: 'm’ler', otherEdge: 'öteki kenar taşı', equalOff: 'iki kenar taşı',
    thenWhat: 'Kalan sayıyla ne yapmalıyız?', riseWhat: n => `Artan ${n} sayısıyla ne yapmalıyız?`, asIs: 'olduğu gibi bırak',
    addWhat: 'Soru işaretli taşı bulmak için m’ye ne yaparsın?', smallTop: 'Üç sıralı küçük duvarın tepesi için hangi işlem?',
    where: 'Hata nerede?', errEdge: 'Bir kenar çıkarılmamış', errOnce: 'Bir orta taş tek kere sayılmış', errHalf: 'Sonda bölme unutulmuş',
    startQ: 'Hangi üçgenle başlayabilirsin?', tri: ['Üstteki', 'Soldaki', 'Sağdaki'],
    wrongStart: 'Her üçgende bilinen taşları say: başlamak için iki tanesi gerekir.', wrongCount: 'Duvara bak: bu taş yukarı doğru kaç yoldan gidiyor?',
    wrongOff: 'Şeride bak: hangi parçalar m değil?', wrongOffWall: 'Duvara bak: her alt taş en üste kaç yoldan çıkıyor?', wrongThenWall: 'Duvara bak: m en üste kaç yoldan çıkıyor?', wrongThenSmall: 'Küçük duvara bak: tepesinde kaç tane m var?', wrongThen: 'Şeride bak: kalan kısımda kaç tane eşit parça var?', wrongRise: 'Artan sayı, ortadaki taşın yukarıda kaç kere sayıldığına bağlı.',
    wrongAdd: 'Soru işaretli taşın hemen altındaki iki taşa bak.', wrongSmall: 'Üstteki üçgene bak: hangi taşı zaten biliyorsun?', wrongErr: 'Her parçayı tek tek say ve hesapla karşılaştır.',
    half: 'Bu iki m’nin toplamı. Bir m için yarıya böl.', oneEdge: 'İki kenar taşının ikisi de çıkmalı.', topHalf: 'En üstteki sayıyı yarıya bölmek olmaz: kenar taşları da içinde.',
    notDone: 'Bu m. Sorulan, orta sıradaki taş.', twice: 'Ortadaki taş yukarıda iki kere sayılır.', halfRise: 'Büyüme iki m’ye paylaşılır.', onceB: 'Alt ortadaki taşlar tek kere değil, üç kere sayılır.',
    third: 'Bu, m’lerin toplamı. Bir tane m için kaç tane olduğuna bak.', firstTop: 'Önce küçük duvarın tepesini bulman gerekiyor.', plusMinus: 'Artı mı, eksi mi? Üçgene bir daha bak.',
    oldValue: 'Bu, duvarda yazan yanlış sayı.', sumLabel: S => `birlikte ${S}`, plusQ: '+ ?',
    hints: {
      top: 'Aşağıdan yukarı çık: yan yana iki taşı topla.', edge: 'İki taşı bilinen üçgeni bul. Alttaki taş eksikse üsttekinden yanındakini çıkar.',
      middle: 'İki taşı bilinen üçgeni bul. Alttaki taş eksikse üsttekinden yanındakini çıkar.', fill: 'İki taşı bilinen bir üçgenle başla, sonra yanındakine geç.',
      fix: 'Her üçgeni ayrı ayrı kontrol et. Yanlış taş, tutmayan üçgenlerde ortak olandır.', start: 'Üçgende üstteki taş, alttaki ikisinin toplamıdır.',
      mid: 'Duvarı aç: üstteki sayı hangi parçalardan oluşuyor? Ortadaki taş kaç kere geçiyor?', row: 'Önce alt ortadaki taşı bul. Sonra soru işaretli taşın altındaki iki taşı topla.',
      equal: 'Duvarı aç. Kenar parçaları aynı uzunlukta, orta parçalar da.', story: 'Kasaları aç: en üstteki blokların hangi parçalardan geldiğini düşün.',
      wrong: 'Kenarları çıkardıktan sonra elinde kaç tane m kalıyor?', sum: 'Kenarları ayrı ayrı bilmen gerekmiyor. Üstteki sayının içinde neler var?',
      edge3: 'Üstteki sayı: iki kenar taşı ve ortadaki taş, o da iki kere.', grow: 'Ortadaki taş büyüyünce yukarıda hangi taşlar büyür?',
      rise: 'Artış yukarı hangi yollardan çıkıyor?', four: 'Üç sıralı küçük bir duvar ara. Önce onun tepesini bul.',
      tall: 'Her alt taşın en üste kaç farklı yoldan çıktığını say.', fix3: 'Her alt taşın en üstte kaç kere sayıldığını yaz, sonra hesapla karşılaştır.'},
    pick: 'Duvara bak ve seç.', nan: 'Sadece sayıyı yaz, mesela 25.'},
  de: {title: 'Zahlenmauer', dot: '·', chapters: ['Die Zahlenmauer', 'Wo anfangen?', 'Die Mauer öffnen', 'Rechnen', 'Kontrolle'],
    wallName: 'Zahlenmauer', three: 'Bekannt: nur drei Steine', need: 'Nötig im Dreieck: <b>2</b> Zahlen', have: 'Hier: überall nur <b>1</b>',
    parts: 'Aus welchen Teilen besteht die 1005?', countQ: 'Wie oft steckt m in der 1005?', edge: 'Rand', mid: 'Mitte', oneOrTwo: 'Ein m oder zwei m?',
    rows: n => `${n} Reihen`, turn: 'Jetzt bist du dran!', left: 'Linker Rand', middle: 'Mitte (m)', right: 'Rechter Rand',
    labStart: T => `Oben steht ${T}. Mach einen Stein um 1 größer: Was passiert oben?`,
    labMove: (who, d, D, T) => `${who} ${d} → oben ${D}. Jetzt ${T}.`,
    blockWorld: 'In einer Blockwelt baust du eine Mauer aus Kisten: In jeder Kiste sind so viele Blöcke wie in den beiden Kisten darunter zusammen.',
    q: {
      top: 'Fülle die Mauer nach oben aus. Welche Zahl gehört in den Stein mit dem Fragezeichen?',
      edge: 'Unten am Rand fehlt ein Stein. Welche Zahl gehört in den Stein mit dem Fragezeichen?',
      middle: 'Unten in der Mitte fehlt ein Stein. Welche Zahl gehört in den Stein mit dem Fragezeichen?',
      fill: 'Fülle die Steine Schritt für Schritt. Welche Zahl gehört am Ende in den Stein mit dem Fragezeichen?',
      fix: 'In dieser Mauer ist ein Stein falsch. Welche Zahl muss in diesem Stein stehen?',
      start: 'In welchem Dreieck kannst du anfangen? Rechne dort den Stein aus.'},
    qBlock: 'Wie viele Blöcke sind in der Kiste mit dem Fragezeichen?', startBlock: 'In welchem Dreieck kannst du anfangen? Wie viele Blöcke sind dort in der leeren Kiste?',
    growBlock: n => `Du legst ${n} Blöcke mehr in die mittlere Kiste unten. Wie viele Blöcke mehr sind dann in der obersten Kiste?`,
    q2: {
      mid: (T, a, d) => `Oben steht ${T}, unten am Rand ${a} und ${d}. Wie groß ist\u00a0m in der Mitte?`,
      row: (T, a, d) => `Oben steht ${T}, unten am Rand ${a} und ${d}. Welche Zahl gehört in den Stein mit dem Fragezeichen?`,
      equal: (T, a) => `Die beiden Randsteine unten sind gleich: beide ${a}. Oben steht ${T}. Wie groß ist\u00a0m?`,
      story: (T, a, d) => `In der obersten Kiste sind ${T} Blöcke, unten links ${a} und rechts ${d}. Wie viele Blöcke (m) sind in der Kiste unten in der Mitte?`,
      wrong: (T, a, d) => `Oben steht ${T}, unten am Rand ${a} und ${d}. Jemand hat wie unten gerechnet, aber das ist falsch. Wie groß ist\u00a0m wirklich?`,
      sum: (T, S) => `Oben steht ${T}. Die beiden Randsteine unten sind zusammen ${S}. Wie groß ist\u00a0m?`},
    q3: {
      edge: x => `Unten in der Mitte steht ${x}. Welche Zahl gehört in den Randstein mit dem Fragezeichen?`,
      equalEdges: (x, T) => `Unten in der Mitte steht ${x}, oben ${T}. Die beiden Randsteine sind gleich. Wie groß ist ein Randstein?`,
      grow: n => `Der Stein unten in der Mitte wird um ${n} größer. Um wie viel wird der oberste Stein größer?`,
      rise: n => `Die Randsteine bleiben, der oberste Stein wird um ${n} größer. Um wie viel wird der Stein unten in der Mitte größer?`,
      four: 'Diese Mauer hat vier Reihen. Welche Zahl gehört in den Stein mit dem Fragezeichen?',
      tall: 'In dieser Mauer mit vier Reihen kennst du nur den obersten Stein und drei unten. Wie groß ist\u00a0m?',
      wrong: 'Jemand hat wie unten gerechnet, aber das ist falsch. Wie groß ist\u00a0m wirklich?'},
    howOften: who => `Wie oft steckt ${who} im obersten Stein?`, howOftenSmall: who => `Wie oft steckt ${who} in der Spitze der kleinen Mauer?`,
    stone: {x: 'm', m: 'der Stein unten in der Mitte', a: 'der linke Randstein', d: 'der rechte Randstein', b: 'der Mittelstein neben m'},
    whatOff: (T, x, one) => `Was ziehen wir von ${T} ab, damit nur ${x} übrig ${one ? 'bleibt' : 'bleiben'}?`, xs: 'die m', otherEdge: 'der andere Randstein', equalOff: 'beide Randsteine',
    thenWhat: 'Was machen wir mit dem Rest?', riseWhat: n => `Oben kommen ${n} dazu. Was machen wir mit dieser Zahl?`, asIs: 'so lassen',
    addWhat: 'Wie kommst du von m zum Stein mit dem Fragezeichen?', smallTop: 'Wie findest du die Spitze der kleinen Mauer mit drei Reihen?',
    where: 'Wo steckt der Fehler?', errEdge: 'Ein Rand fehlt', errOnce: 'Ein Mittelstein nur einmal', errHalf: 'Teilen vergessen',
    startQ: 'In welchem Dreieck kannst du anfangen?', tri: ['oben', 'links', 'rechts'],
    wrongStart: 'Zähl in jedem Dreieck die bekannten Steine: Zum Anfangen brauchst du zwei.', wrongCount: 'Schau auf die Mauer: Auf wie vielen Wegen geht dieser Stein nach oben?',
    wrongOff: 'Schau auf den Streifen: Welche Teile sind nicht m?', wrongOffWall: 'Schau auf die Mauer: Auf wie vielen Wegen kommt jeder untere Stein nach oben?', wrongThenWall: 'Schau auf die Mauer: Auf wie vielen Wegen kommt m nach oben?', wrongThenSmall: 'Schau auf die kleine Mauer: Wie viele m stecken in ihrer Spitze?', wrongThen: 'Schau auf den Streifen: Wie viele gleiche Teile bleiben übrig?', wrongRise: 'Es kommt darauf an, wie oft der Mittelstein oben zählt.',
    wrongAdd: 'Schau auf die beiden Steine direkt unter dem Fragezeichen.', wrongSmall: 'Schau auf das oberste Dreieck: Welchen Stein kennst du schon?', wrongErr: 'Zähl jedes Teil einzeln und vergleiche mit der Rechnung.',
    half: 'Das sind zwei m zusammen. Für ein m musst du halbieren.', oneEdge: 'Du musst beide Randsteine abziehen.', topHalf: 'Den obersten Stein darfst du nicht halbieren: Die Ränder stecken auch darin.',
    notDone: 'Das ist m. Gesucht ist der Stein in der mittleren Reihe.', twice: 'Der Stein in der Mitte zählt oben zweimal.', halfRise: 'Der Zuwachs verteilt sich auf zwei m.', onceB: 'Die Steine unten in der Mitte zählen nicht einmal, sondern dreimal.',
    third: 'Das sind die m zusammen. Schau, wie viele es sind.', firstTop: 'Zuerst brauchst du die Spitze der kleinen Mauer.', plusMinus: 'Plus oder minus? Schau dir das Dreieck noch mal an.',
    oldValue: 'Das ist die falsche Zahl, die schon dasteht.', sumLabel: S => `zusammen ${S}`, plusQ: '+ ?',
    hints: {
      top: 'Geh von unten nach oben: Zwei Nachbarn zusammen ergeben den Stein darüber.', edge: 'Such das Dreieck mit zwei bekannten Steinen. Fehlt unten einer, rechne oben minus Nachbar.',
      middle: 'Such das Dreieck mit zwei bekannten Steinen. Fehlt unten einer, rechne oben minus Nachbar.', fill: 'Fang im Dreieck mit zwei bekannten Steinen an und geh dann zum nächsten.',
      fix: 'Prüf jedes Dreieck einzeln. Der falsche Stein steckt in den Dreiecken, die nicht passen.', start: 'Im Dreieck ist der obere Stein die Summe der beiden unteren.',
      mid: 'Öffne die Mauer: Aus welchen Teilen besteht der oberste Stein? Wie oft kommt die Mitte vor?', row: 'Finde zuerst den Stein unten in der Mitte. Dann addiere die beiden Steine unter dem Fragezeichen.',
      equal: 'Öffne die Mauer. Die Randteile sind gleich lang, die Mittelteile auch.', story: 'Öffne die Kisten: Woher kommen die Blöcke ganz oben?',
      wrong: 'Wie viele m bleiben übrig, wenn die Ränder weg sind?', sum: 'Die Ränder einzeln brauchst du nicht. Was steckt alles im obersten Stein?',
      edge3: 'Oben stecken beide Ränder und der Mittelstein, und der sogar zweimal.', grow: 'Welche Steine wachsen mit, wenn der Mittelstein wächst?',
      rise: 'Auf welchen Wegen kommt der Zuwachs nach oben?', four: 'Such eine kleine Mauer mit drei Reihen. Finde zuerst ihre Spitze.',
      tall: 'Zähl für jeden Stein unten, auf wie vielen Wegen er nach oben kommt.', fix3: 'Schreib auf, wie oft jeder Stein unten oben zählt, und vergleiche mit der Rechnung.'},
    pick: 'Schau auf die Mauer und wähle.', nan: 'Schreib nur die Zahl, zum Beispiel 25.'}
};

// ---------- Drawing ----------
/* A label is a string or a list of [text, colour] parts. Colours: 'c1' orange, 'c2' blue, 'res' green, '' ink. */
const MUTE = AhaStage.colors.mute;
const palette = C => ({c1: C.c1, c2: C.c2, res: C.res, mute: MUTE, '': C.ink});
const n1 = v => v.toFixed(1);
const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const group = (o, s) => o <= .01 ? '' : o >= 1 ? s : `<g opacity="${o.toFixed(2)}">${s}</g>`;

// One stone: [x, y, width, height]; fill 0..1 turns the quiet stone into a coloured part
function box(g, r, {label = '', c = '', fill = 0, o = 1, size = 18, sw = 2} = {}) {
  const {colors, text} = g, col = palette(colors), [x, y, w, h] = r, flat = fill > .5;
  const rect = (more) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(Math.min(8, w / 4))}" ${more}/>`;
  let s = rect(`fill="${colors.soft}" stroke="${c ? col[c] : 'none'}" stroke-width="${sw}"`);
  if (fill) s += rect(`fill="${col[c]}" fill-opacity="${fill.toFixed(2)}" stroke="none"`);
  const words = typeof label === 'string' ? label : label.map(([v, k]) => flat || !k ? v : `<tspan fill="${col[k]}">${v}</tspan>`).join('');
  if (words) s += text(x + w / 2, y + h / 2 + size * .36, words, {size, color: flat ? colors.bg : col[c]});
  return group(o, s);
}
// A label with an outline in the background colour, so that no line runs through it
const tag = (g, x, y, s, style) => `<g stroke="${g.colors.bg}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${g.text(x, y, s, style)}</g>`;
function pointer(x1, y1, x2, y2, color, k = 1) {
  if (k <= .02) return '';
  const ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k, a = Math.atan2(y2 - y1, x2 - x1), q = Math.min(10, Math.hypot(ex - x1, ey - y1) * .6);
  const head = d => `L${n1(ex - q * Math.cos(a + d))} ${n1(ey - q * Math.sin(a + d))}`;
  return `<path d="M${n1(x1)} ${n1(y1)}L${n1(ex)} ${n1(ey)}M${n1(ex)} ${n1(ey)}${head(.6)}M${n1(ex)} ${n1(ey)}${head(-.6)}" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}
// Arrow from one stone to another in the next row
function link(g, from, to, c, k = 1) {
  const up = to[1] < from[1], mid = r => r[0] + r[2] / 2, d = Math.sign(mid(to) - mid(from)) * 12;
  return pointer(mid(from) + d, up ? from[1] - 1 : from[1] + from[3] + 1, mid(to) - d, up ? to[1] + to[3] + 3 : to[1] - 3, palette(g.colors)[c], k);
}
const wide = W => Math.min(W, 640);
// Where the stones of a wall with n rows stand. Row 0 is the bottom row
function places(g, n, {gap = 4, top = null, bh = n > 3 ? 36 : 46, bw = Math.min(n > 3 ? 84 : 108, (wide(g.W) - 20) / n), below = 28} = {}) {
  const total = n * bh + (n - 1) * gap, y0 = top ?? Math.max(4, (g.H - total - below) / 2);
  return (r, c) => [g.W / 2 - (n - r) * bw / 2 + c * bw + 2, y0 + (n - 1 - r) * (bh + gap), bw - 4, bh];
}
const picture = fn => ({dom: null, figure: false, extra: fn});
const grow = (p, from, dur = .18) => ease(clamp((p - from) / dur));

/* The lesson's wall, which can open into the strip. Stones: T top, L R middle row, a x1 d bottom row, x2 the second copy of x.
 * S = {v: [a, x, d] for the scale, m: top and middle row in the strip 0..1, m2: bottom row in the strip, gap: between the rows,
 *      label/c/o: per stone, drop: the two edge parts move down, arrows: [[from, to, colour, k]], under: [[stone, text, colour, opacity]],
 *      br: [{from, to, s, c, o, below}] brackets over parts, ring: [stones], mark: [x stone, y stone, text, opacity]} */
const IDS = ['T', 'L', 'R', 'a', 'x1', 'x2', 'd'], PARTS = ['a', 'x1', 'x2', 'd'];
function wall(S) {
  return picture(g => {
    const col = palette(g.colors), [a, x, d] = S.v, m = S.m || 0, m2 = S.m2 ?? m, drop = S.drop || 0;
    const at = places(g, 3, {gap: S.gap || 4});
    const stone = {T: at(2, 0), L: at(1, 0), R: at(1, 1), a: at(0, 0), x1: at(0, 1), x2: at(0, 1), d: at(0, 2)};
    const L = wide(g.W) - 28, x0 = (g.W - wide(g.W)) / 2 + 14, u = L / (a + 2 * x + d), off = Math.max(0, (g.H - 252) / 2);
    const part = (from, len, row) => [x0 + from * u + 1, off + [18, 76, 148, 206][row], len * u - 2, 36];
    const strip = {T: part(0, a + 2 * x + d, 0), L: part(0, a + x, 1), R: part(a + x, x + d, 1), a: part(0, a, 2), x1: part(a, x, 2), x2: part(a + x, x, 2), d: part(a + 2 * x, d, 2)};
    const down = {a: part(0, a, 3), d: part(a, d, 3)};
    const r = {};
    IDS.forEach(id => {
      const k = PARTS.includes(id) ? m2 : m;
      r[id] = lerp(stone[id], strip[id], k);
      if (down[id] && drop) r[id] = lerp(r[id], down[id], drop);
    });
    let s = '';
    IDS.forEach(id => {
      if (id === 'x2' && m2 < .01) return;   // in the wall there is only one x
      const k = PARTS.includes(id) ? m2 : m;
      s += box(g, r[id], {label: S.label[id === 'x2' ? 'x1' : id] || '', c: (S.c || {})[id === 'x2' ? 'x1' : id] || '', fill: PARTS.includes(id) ? k : 0, o: (S.o || {})[id] ?? 1, size: k > .5 ? 17 : 18});
    });
    (S.ring || []).forEach(id => { const [x, y, w, h] = r[id]; s += `<rect x="${n1(x - 4)}" y="${n1(y - 4)}" width="${n1(w + 8)}" height="${n1(h + 8)}" rx="11" fill="none" stroke="${g.colors.ink}" stroke-width="4"/>`; });
    (S.arrows || []).forEach(([from, to, c, k]) => { s += link(g, r[from], r[to], c, k); });
    (S.under || []).forEach(([id, words, c, o = 1]) => { s += group(o, g.text(r[id][0] + r[id][2] / 2, r[id][1] + r[id][3] + 23, words, {size: 19, color: col[c]})); });
    (S.br || []).forEach(({from, to, s: words, c = '', o = 1, below = false}) => {
      const x1 = r[from][0] + 2, x2 = r[to][0] + r[to][2] - 2, y = below ? r[from][1] + r[from][3] + 5 : r[from][1] - 5, q = below ? 7 : -7;
      s += group(o, `<path d="M${n1(x1)} ${n1(y)}v${q}H${n1(x2)}v${-q}" stroke="${col[c]}" stroke-width="3" fill="none" stroke-linejoin="round"/>` +
        g.text((x1 + x2) / 2, below ? y + 30 : y - 14, words, {size: 19, color: col[c]}));
    });
    if (S.after) { const [x, y, w, h] = r.d; s += group(S.after[1], g.text(x + w + 12, y + h / 2 + 7, S.after[0], {size: 19, color: col.res, anchor: 'start'})); }
    if (S.mark) { const [words, o] = S.mark; s += group(o, tag(g, g.W / 2, r.L[1] + r.L[3] / 2 + 8, words, {size: 24, color: g.colors.ink})); }
    return s;
  });
}

/* A plain wall with any number of rows, for the last part of the lesson and for practice.
 * G = {n, cell(r, c) -> {label, c, o}, gap, arrows: [[[r, c], [r, c], colour, k]], under: [[c, text, colour, o]], sum: text, over: [text, colour, o], below: [c, text, colour]} */
function grid(G) {
  return picture(g => {
    const col = palette(g.colors), n = G.n;
    const at = places(g, n, {gap: G.gap || 4, below: G.sum ? 52 : 30, ...G.over ? {top: Math.max(30, (g.H - n * (n > 3 ? 36 : 46) - (n - 1) * (G.gap || 4)) / 2)} : {}});
    let s = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) s += box(g, at(r, c), {size: n > 3 ? 16 : 18, ...G.cell(r, c)});
    (G.arrows || []).forEach(([from, to, c, k]) => { s += link(g, at(...from), at(...to), c, k); });
    (G.under || []).forEach(([c, words, colour, o = 1]) => { const [x, y, w, h] = at(0, c); s += group(o, g.text(x + w / 2, y + h + 23, words, {size: 19, color: col[colour]})); });
    if (G.sum) {
      const l = at(0, 0), r = at(0, n - 1), y = l[1] + l[3] + 4, x1 = l[0] + l[2] / 2, x2 = r[0] + r[2] / 2;
      s += `<path d="M${n1(x1)} ${n1(y)}v14H${n1(x2)}v-14" stroke="${col.c1}" stroke-width="3" fill="none" stroke-linejoin="round"/>` + tag(g, g.W / 2, y + 36, G.sum, {size: 17, color: col.c1});
    }
    if (G.over) { const [words, c, o = 1] = G.over, [x, y, w] = at(n - 1, 0); s += group(o, g.text(x + w / 2, y - 9, words, {size: 19, color: col[c]})); }
    return s;
  });
}

// ---------- The lesson's numbers ----------
const A = 230, X = 300, D = 175, T = A + 2 * X + D, V = [A, X, D];
const c = (cls, s) => `<span class="${cls}">${s}</span>`;
// The letter of the unknown stone. Not x: the Turkish voice spells "iks" out letter by letter
const U = 'm';
const sumL = () => [[A, 'c1'], [' + ', ''], [U, 'c2']], sumR = () => [[U, 'c2'], [' + ', ''], [D, 'c1']];
const colours = {a: 'c1', x1: 'c2', d: 'c1'};
const Q = (more = {}) => ({T: `${T}`, a: `${A}`, d: `${D}`, ...more});
const NAMED = (more = {}) => Q({x1: U, L: sumL(), R: sumR(), ...more});
const SOLVED = {a: 'c1', x1: 'res', d: 'c1', L: 'res', R: 'res'};
// The easy wall of the first beats
const EASY = {T: '938', L: '383', R: '555', a: '145', x1: '238', d: '317'};
const dimmed = (lit, o = .28) => Object.fromEntries(IDS.map(id => [id, lit.includes(id) ? 1 : o]));
const ARROWS_X = k => [['x1', 'L', 'c2', k], ['x1', 'R', 'c2', k]];
const ARROWS_E = k => [['a', 'L', 'c1', k], ['d', 'R', 'c1', k]];
const COUNTS = (x = 1, e = 1) => [['a', '1×', 'c1', e], ['x1', '2×', 'c2', x], ['d', '1×', 'c1', e]];

// ---------- Boards ----------
const big = (html, size = 1, gap = .28) => `<div class="fit"><div class="row1" style="gap:${gap}em;font-size:${size}em">${html}</div></div>`;
const say = (html, size) => `<div class="say"${size ? ` style="font-size:${size}px"` : ''}>${html}</div>`;
const card = (lit, head, small) => `<div class="${lit ? 'lit now' : ''}"><b>${head}</b><small style="font-size:15px">${small}</small></div>`;
const cards = (...x) => `<div class="cards" style="--n:2">${x.join('')}</div>`;
const a1c = v => c('c1', v), x2c = v => c('c2', v);
const equation = (n = 2) => big(`${a1c(A)}+${x2c(U)}+${x2c(U)}+${a1c(D)}${n > 1 ? `=<span>${T}</span>` : ''}`, .8);
const gone = (more = {}) => ({L: 0, R: 0, ...more});
// The strip with the two edge parts taken away
const rest = (more = {}) => ({v: V, m: 1, drop: 1, c: colours, label: Q({x1: U}), o: gone({a: .55, d: .55}), br: [{from: 'x1', to: 'x2', s: '600', c: 'res'}], ...more});
const halves = ['x1', 'x2'];

// ---------- Scenes, one per beat ----------
const scenes = {
  a1: {marks: () => [cue('a1', 0)], board: k => k ? say(t('wallName'), 20) + big(`<span>145</span>+<span>238</span>=<span class="pop">383</span>`, .8) : say(t('wallName'), 26),
    pose: p => {
      const q = grow(p, cue('a1', 0), .15);
      return wall({v: V, gap: 4 + 20 * q, label: EASY, o: p > cue('a1', 0) ? dimmed(['L', 'a', 'x1'], 1 - .65 * q) : {}, arrows: [['a', 'L', '', grow(p, cue('a1', 0) + .12, .2)], ['x1', 'L', '', grow(p, cue('a1', 0) + .12, .2)]]});
    }},
  a2: {marks: () => [cue('a2', 0), cue('a2', 0) + .3], board: k => big(k ? `<span>555</span>${c('', M)}<span>238</span>=${k > 1 ? c('res pop', 317) : c('ghost', '?')}` : c('ghost', '?'), .9),
    pose: p => {
      const q = cue('a2', 0), found = p > q + .3;
      return wall({v: V, gap: 24, label: {...EASY, d: found ? '317' : '?'}, c: {d: found ? 'res' : ''}, o: p > q ? dimmed(['R', 'x1', 'd']) : {},
        arrows: [['R', 'd', '', grow(p, q + .05, .2)]]});
    }},
  a3: {marks: () => [cue('a3', 0), cue('a3', 1)], board: k => say(t('three'), 22) + big(`${c(k ? 'pop' : 'ghost', k ? T : '?')}${c(k > 1 ? 'c1 pop' : 'ghost', k > 1 ? A : '?')}${c(k > 1 ? 'c1 pop' : 'ghost', k > 1 ? D : '?')}`, .8, 1.2),
    pose: p => {
      const top = p > cue('a3', 0), edges = p > cue('a3', 1);
      return wall({v: V, label: {T: top ? `${T}` : '', a: edges ? `${A}` : '', d: edges ? `${D}` : ''}, c: edges ? {a: 'c1', d: 'c1'} : {}});
    }},

  b1: {marks: () => [cue('b1', 0)], board: k => say(`${t('need')}<br>${k ? t('have') : '&nbsp;'}`, 20),
    pose: p => {
      const q = cue('b1', 0), tri = [['T', 'L', 'R'], ['L', 'a', 'x1'], ['R', 'x1', 'd']];
      const i = p < q ? 0 : Math.floor((p - q) / ((.96 - q) / 3));
      return wall({v: V, label: Q({L: '?', R: '?', x1: '?'}), c: {a: 'c1', d: 'c1'}, o: i < 3 && p > .12 ? dimmed(tri[i], .22) : {}});
    }},
  b2: {marks: () => [cue('b2', 0), cue('b2', 1)], board: k => big(`<span>${T}</span>:<span>2</span><span class="${k ? 'pop' : 'ghost'}">${k ? '✗' : '?'}</span>`, .9) + (k > 1 ? big(`${a1c(A)}≠${a1c(D)}`, .8) : ''),
    pose: p => wall({v: V, label: Q({L: '?', R: '?', x1: '?'}), c: {a: 'c1', d: 'c1'},
      o: p > cue('b2', 1) && p < cue('b2', 2) ? dimmed(['a', 'd']) : p > cue('b2', 2) ? dimmed(['a', 'd', 'L', 'R']) : {},
      mark: ['≠', grow(p, cue('b2', 2), .12)]})},
  b3: {marks: () => [cue('b3', 0)], board: k => say(k ? t('parts') : '&nbsp;', 24),
    pose: p => {
      const q = cue('b3', 0);
      return wall({v: V, label: Q({L: '?', R: '?', x1: '?'}), c: {a: 'c1', d: 'c1'}, o: p > q ? dimmed(['T'], 1 - .6 * grow(p, q, .2)) : {}, ring: p > q ? ['T'] : []});
    }},

  c1: {marks: () => [cue('c1', 0)], board: k => big(k ? x2c(U) : c('ghost', '?'), 1.1),
    pose: p => {
      const named = p > cue('c1', 0);
      return wall({v: V, label: Q({x1: named ? U : '?'}), c: {a: 'c1', d: 'c1', x1: 'c2'}, o: dimmed(['T', 'a', 'x1', 'd'], .55), ring: named ? ['x1'] : []});
    }},
  c2: {marks: () => [cue('c2', 0)], board: k => big(k ? `${a1c(A)}+${x2c(U)}` : c('ghost', '?'), .9),
    pose: p => {
      const q = cue('c2', 0);
      return wall({v: V, gap: 4 + 20 * grow(p, 0, .15), label: Q({x1: U, L: p > q + .2 ? sumL() : ''}), c: colours, o: dimmed(['L', 'a', 'x1']),
        arrows: [['a', 'L', 'c1', grow(p, q, .2)], ['x1', 'L', 'c2', grow(p, q, .2)]]});
    }},
  c3: {marks: () => [cue('c3', 0)], board: k => big(k ? `${x2c(U)}+${a1c(D)}` : c('ghost', '?'), .9),
    pose: p => {
      const q = cue('c3', 0);
      return wall({v: V, gap: 24, label: NAMED({R: p > q + .2 ? sumR() : ''}), c: colours, o: dimmed(['R', 'x1', 'd']),
        arrows: [['x1', 'R', 'c2', grow(p, q, .2)], ['d', 'R', 'c1', grow(p, q, .2)]]});
    }},
  c4: {marks: () => [cue('c4', 0) + .1], board: k => big(`<span>(${a1c(A)} + ${x2c(U)})</span>+<span>(${x2c(U)} + ${a1c(D)})</span>${k ? `=<span class="pop">${T}</span>` : ''}`, .7),
    pose: p => wall({v: V, gap: 24 - 20 * grow(p, .04, .15), label: NAMED(), c: colours, m: grow(p, .1, cue('c4', 0) - .12), m2: grow(p, cue('c4', 0), .3)})},
  c5: {board: () => say(t('countQ'), 22), pose: () => wall({v: V, m: 1, label: NAMED(), c: colours})},
  c6: {marks: () => [cue('c6', 1)], board: k => big(`${c('c2', `2 ${t('dot')}`)}${x2c(U)}`, 1.1) + (k ? say(`${t('mid')}: ${x2c('2×')}`, 20) : ''),
    pose: p => {
      const q = cue('c6', 0), back = grow(p, q, .2), m = 1 - back;
      return wall({v: V, m, gap: 4 + 20 * grow(p, q + .15, .12), label: NAMED(), c: colours, o: back > .9 ? dimmed(['x1', 'L', 'R']) : {},
        br: [{from: 'x1', to: 'x2', s: '2×', c: 'c2', o: 1 - clamp(back * 5)}],
        arrows: ARROWS_X(grow(p, q + .25, .2)), under: [['x1', '2×', 'c2', grow(p, cue('c6', 1), .1)]]});
    }},
  c7: {marks: () => [cue('c7', 0)], board: k => cards(card(true, a1c('1×'), t('edge')), card(true, x2c('2×'), t('mid'))),
    pose: p => wall({v: V, gap: 24, label: NAMED(), c: colours, arrows: ARROWS_E(grow(p, .08, .25)),
      under: COUNTS(1, grow(p, cue('c7', 0), .12))})},

  d1: {marks: () => [cue('d1', 0), cue('d1', 1)], board: k => k ? equation(k) : big(c('ghost', '?')),
    pose: p => {
      const k = grow(p, .03, .22);
      return wall({v: V, m: k, gap: 24 - 20 * grow(p, 0, .1), label: NAMED(), c: colours, o: {L: 1 - clamp(2 * k), R: 1 - clamp(2 * k)}});
    }},
  d2: {board: () => big(`<span>${T}</span>${c('', M)}${c('ghost', '?')}=${x2c(U)}+${x2c(U)}`, .8),
    pose: () => wall({v: V, m: 1, label: NAMED(), c: colours, o: gone()})},
  d3: {marks: () => [cue('d3', 1), cue('d3', 3)],
    board: k => (k ? big(`${a1c(A)}+${a1c(D)}=${c('res', A + D)}`, .75) : big(`${a1c(A)}+${a1c(D)}`, .75)) + (k > 1 ? big(`<span>${T}</span>${c('', M)}${c('res', A + D)}=${c('res pop', 2 * X)}`, .75) : ''),
    pose: p => wall({v: V, m: 1, drop: grow(p, cue('d3', 0), .18), label: NAMED(), c: colours, o: gone(p > cue('d3', 3) ? {a: .55, d: .55} : {}),
      after: [`= ${A + D}`, grow(p, cue('d3', 1), .08)], br: [{from: 'x1', to: 'x2', s: `${2 * X}`, c: 'res', o: grow(p, cue('d3', 3), .1)}]})},
  d4: {board: () => big(`${x2c(U)}+${x2c(U)}=${c('res', 2 * X)}`, .9), pose: () => wall(rest())},
  d5: {marks: () => [cue('d5', 0), cue('d5', 1)],
    board: k => big(k ? `${c('res', 600)}=${x2c(U)}+${x2c(U)}` : `${c('res', 600)}:<span>2</span>`, .9) + (k > 1 ? big(`${c('res', 600)}:<span>2</span>=${c('res pop', X)}`, .9) : ''),
    pose: p => {
      const found = p > cue('d5', 1);
      return wall(rest({label: Q({x1: found ? `${X}` : U}), c: {...colours, x1: found ? 'res' : 'c2'}, ring: p > cue('d5', 0) && !found ? halves : []}));
    }},
  d6: {marks: () => [cue('d6', 1), cue('d6', 2)],
    board: k => k < 2 ? say(k ? t('oneOrTwo') : '&nbsp;', 24) + big(`${x2c(U)}=${c('ghost', '?')}`, .8)
      : say(t('oneOrTwo'), 22) + cards(card(true, `${x2c(U)} = ${c('res', X)}`, ''), card(false, `${x2c(U)} + ${x2c(U)} = ${c('res', 2 * X)}`, '')),
    pose: p => wall(rest({label: Q({x1: `${X}`}), c: {...colours, x1: 'res'}, o: gone({a: 0, d: 0}),
      br: [{from: 'x1', to: 'x2', s: `${U} + ${U} = ${2 * X}`, c: 'res'}, {from: 'x1', to: 'x1', s: `${U} = ${X}`, c: 'res', below: true, o: grow(p, cue('d6', 2), .1)}]}))},

  e1: {marks: () => [cue('e1', 0), cue('e1', 1)],
    board: k => k ? big(`${a1c(A)}+${c('res', X)}=${c('res pop', A + X)}`, .8) + (k > 1 ? big(`${c('res', X)}+${a1c(D)}=${c('res pop', X + D)}`, .8) : '') : say('&nbsp;'),
    pose: p => {
      const back = grow(p, 0, .14), L = p > cue('e1', 0) + .2, R = p > cue('e1', 1) + .2;
      return wall({v: V, m: 1 - back, gap: 4 + 20 * grow(p, cue('e1', 0) - .05, .08), c: SOLVED, o: {L: clamp(2 * back - 1), R: clamp(2 * back - 1)},
        label: Q({x1: `${X}`, L: L ? `${A + X}` : '', R: R ? `${X + D}` : ''}),
        arrows: p > cue('e1', 1) ? [['x1', 'R', 'res', grow(p, cue('e1', 1), .15)], ['d', 'R', 'c1', grow(p, cue('e1', 1), .15)]] : [['a', 'L', 'c1', grow(p, cue('e1', 0), .15)], ['x1', 'L', 'res', grow(p, cue('e1', 0), .15)]]});
    }},
  e2: {marks: () => [cue('e2', 0), cue('e2', 1), cue('e2', 2)],
    board: k => k ? big(`${c('res', A + X)}+${c('res', X + D)}=${k > 1 ? c('res pop', T) : c('ghost', '?')}`, .8) + (k > 2 ? big(c('res pop', '✓'), .9) : '') : say('&nbsp;'),
    pose: p => wall({v: V, gap: 24, c: {...SOLVED, T: p > cue('e2', 1) ? 'res' : ''}, label: Q({x1: `${X}`, L: `${A + X}`, R: `${X + D}`}), o: p > cue('e2', 0) ? dimmed(['T', 'L', 'R']) : {},
      arrows: [['L', 'T', 'res', grow(p, cue('e2', 0), .2)], ['R', 'T', 'res', grow(p, cue('e2', 0), .2)]]})},
  e3: {marks: () => [cue('e3', 0)], board: k => say(t('rows')(k ? 4 : 3), 22) + big(k ? `${a1c('1×')}${x2c('3×')}${x2c('3×')}${a1c('1×')}` : `${a1c('1×')}${x2c('2×')}${a1c('1×')}`, .9, .8),
    pose: p => {
      if (p < cue('e3', 0)) return wall({v: V, c: SOLVED, label: Q({x1: `${X}`, L: `${A + X}`, R: `${X + D}`}), under: COUNTS()});
      const k = grow(p, cue('e3', 0) + .1, .15);
      return grid({n: 4, cell: (r, i) => ({c: r ? '' : i % 3 ? 'c2' : 'c1'}), under: [[0, '1×', 'c1', k], [1, '3×', 'c2', k], [2, '3×', 'c2', k], [3, '1×', 'c1', k]]});
    }},
  e4: {marks: () => [cue('e4', 0), cue('e4', 1), cue('e4', 2)],
    board: k => k > 2 ? say(`<b>${t('turn')}</b>`, 28) : cards(card(k > 0, a1c('1×'), t('edge')), card(k > 1, x2c('2×'), t('mid'))),
    pose: p => wall({v: V, c: SOLVED, label: Q({x1: `${X}`, L: `${A + X}`, R: `${X + D}`}),
      under: COUNTS(grow(p, cue('e4', 1), .1), grow(p, cue('e4', 0), .1))})}
};

const quizzes = {
  1: {options: [['1', 1], ['2', 2], ['3', 3]], answer: 2,
    hint: p => wall({v: V, m: 1, label: NAMED(), c: colours, ring: p > cue('h1', 0) ? ['L', 'R'] : []})},
  2: {options: [['230 + 175', 405], ['230', 230], ['1005 : 2', 502.5]], answer: 405,
    hint: p => wall({v: V, m: 1, label: NAMED(), c: colours, o: gone(), ring: p > cue('h2', 0) ? halves : []})},
  3: {options: [['600', 600], ['1200', 1200], ['300', 300]], answer: 300,
    hint: p => wall(rest({ring: p > cue('h3', 0) ? ['x2'] : [], br: [{from: 'x1', to: 'x2', s: '600', c: 'res'}, {from: 'x2', to: 'x2', s: '?', c: 'c2', below: true, o: grow(p, cue('h3', 0), .1)}], o: gone({a: 0, d: 0})}))}
};

// ---------- Try-out: change one bottom stone and watch the top and the strip ----------
const LAB_MAX = 30, labStart = {a: 15, x: 20, d: 10};
const top3 = s => s.a + 2 * s.x + s.d;
let seen = null, moved = null;
const signed = v => v > 0 ? `+${v}` : `${M}${-v}`;
const lab = {
  state: {...labStart}, seconds: 2,
  controls: [
    {key: 'a', type: 'range', label: 'left', min: 5, max: LAB_MAX, step: 1},
    {key: 'x', type: 'range', label: 'middle', min: 5, max: LAB_MAX, step: 1},
    {key: 'd', type: 'range', label: 'right', min: 5, max: LAB_MAX, step: 1}],
  // Says what the top became after the last move; kept when only the language changes
  message(s) {
    if (seen) for (const key of ['a', 'x', 'd']) if (s[key] !== seen[key]) moved = {key, d: s[key] - seen[key], D: top3(s) - top3(seen)};
    seen = {...s};
    const who = {a: 'left', x: 'middle', d: 'right'};
    return moved ? t('labMove')(t(who[moved.key]), signed(moved.d), signed(moved.D), top3(s)) : t('labStart')(top3(s));
  },
  board: s => big(`${a1c(s.a)}+${x2c(s.x)}+${x2c(s.x)}+${a1c(s.d)}=<span>${top3(s)}</span>`, .8),
  pose: s => picture(g => {
    const off = Math.max(0, (g.H - 252) / 2), bw = Math.min(92, (wide(g.W) - 20) / 3);
    const at = places(g, 3, {top: off + 8, bh: 32, bw});
    const cells = [[`${s.a}`, `${s.x}`, `${s.d}`], [`${s.a + s.x}`, `${s.x + s.d}`], [`${top3(s)}`]];
    let out = '';
    cells.forEach((row, r) => row.forEach((v, i) => { out += box(g, at(r, i), {label: v, c: r ? '' : i === 1 ? 'c2' : 'c1', size: 16}); }));
    // Fixed scale, so the strip grows and shrinks with its number
    const u = (wide(g.W) - 28) / (4 * LAB_MAX), x0 = (g.W - wide(g.W)) / 2 + 14, y = off + 148;
    out += box(g, [x0 + 1, y, top3(s) * u - 2, 34], {label: `${top3(s)}`, size: 17});
    let from = 0;
    [[s.a, 'c1'], [s.x, 'c2'], [s.x, 'c2'], [s.d, 'c1']].forEach(([v, col]) => {
      out += box(g, [x0 + from * u + 1, y + 42, v * u - 2, 34], {label: v * u > 22 ? `${v}` : '', c: col, fill: 1, size: 15});
      if (v * u <= 22) out += g.text(x0 + (from + v / 2) * u, y + 94, `${v}`, {size: 14, color: palette(g.colors)[col]});
      from += v;
    });
    return out;
  })
};

// ---------- Practice ----------
/* A task is plain data: {form, level, block, rows, bottom: [true numbers], known: {'r,c': number shown}, ask: 'r,c' | null}
 * Row 0 is the bottom row. Optional:
 *   sum:    only the sum of the two edge stones is given
 *   change: n   the middle stone ('grow') or the top ('rise') grows by n, then ask is null
 *   bad:    'r,c'  the stone that is shown with a wrong number
 *   claim, kind: a shown solution that is wrong
 *   side, tri, stone: which side, which triangle, which stone a decision is about */
const FORMS = [
  ['top', 'edge', 'middle', 'fill', 'fix', 'start'],
  ['mid', 'row', 'equal', 'story', 'wrong', 'sum'],
  ['edge', 'grow', 'rise', 'four', 'tall', 'fix']];
const pick = a => a[rnd(0, a.length - 1)], chance = p => Math.random() < p;
const shuffle = a => { const out = [...a], res = []; while (out.length) res.push(out.splice(rnd(0, out.length - 1), 1)[0]); return res; };
const five = (a, b) => 5 * rnd(a / 5, b / 5);
// Every form comes once before one is repeated
const bags = [[], [], []], last = [];
function deal(level) {
  if (!bags[level].length) {
    bags[level] = shuffle(FORMS[level]);
    if (bags[level].at(-1) === last[level]) bags[level].reverse();
  }
  return last[level] = bags[level].pop();
}
function values(bottom) {
  const out = {}, rows = bottom.length;
  bottom.forEach((v, i) => { out[`0,${i}`] = v; });
  for (let r = 1; r < rows; r++) for (let i = 0; i < rows - r; i++) out[`${r},${i}`] = out[`${r - 1},${i}`] + out[`${r - 1},${i + 1}`];
  return out;
}
const task = (form, level, bottom, keys, ask, more = {}) => {
  const all = values(bottom);
  return {form, level, rows: bottom.length, bottom, known: Object.fromEntries(keys.map(k => [k, all[k]])), ask, ...more};
};

function level1(form) {
  const block = form !== 'fix' && chance(.3);
  const bottom = [0, 1, 2].map(() => block ? rnd(2, 30) : rnd(12, 400)), right = chance(.5);
  const side = (l, r) => right ? r : l, more = {block};
  if (form === 'top') return task(form, 0, bottom, ['0,0', '0,1', '0,2'], '2,0', more);
  if (form === 'edge') return task(form, 0, bottom, [side('1,0', '1,1'), '0,1'], side('0,0', '0,2'), more);
  if (form === 'middle') return task(form, 0, bottom, [side('1,0', '1,1'), side('0,0', '0,2')], '0,1', more);
  if (form === 'fill') return task(form, 0, bottom, [side('0,0', '0,2'), side('1,0', '1,1'), '2,0'], side('0,2', '0,0'), more);
  if (form === 'start') {
    const tri = rnd(0, 2), other = chance(.5);
    if (tri === 0) return task(form, 0, bottom, ['2,0', side('1,0', '1,1'), side('0,2', '0,0')], side('1,1', '1,0'), {block, tri});
    const [mid, edge, far, m] = tri === 1 ? ['1,0', '0,0', '0,2', '1,0'] : ['1,1', '0,2', '0,0', '1,1'];
    return other ? task(form, 0, bottom, [edge, '0,1', '2,0'], m, {block, tri}) : task(form, 0, bottom, [mid, edge, far], '0,1', {block, tri});
  }
  // One stone of a complete wall shows a wrong number
  const all = values(bottom), bad = pick(Object.keys(all)), known = {...all};
  const off = pick([1, 10, 10, 100].filter(v => v < all[bad]));
  known[bad] = all[bad] + (chance(.5) ? off : -off);
  return {form, level: 0, rows: 3, bottom, known, ask: bad, bad};
}
function level2(form) {
  const block = form === 'story';
  const n = () => block ? rnd(5, 40) : five(150, 400), a = n(), x = n();
  let d = form === 'equal' ? a : n();
  while (form === 'row' && d === a) d = n();   // "x + left" and "x + right" must read differently
  const keys = ['2,0', '0,0', '0,2'], more = {block};
  if (form === 'row') { const right = chance(.5); return task(form, 1, [a, x, d], keys, right ? '1,1' : '1,0', more); }
  if (form === 'sum') return task(form, 1, [a, x, d], ['2,0'], '0,1', {block, sum: a + d});
  const out = task(form, 1, [a, x, d], keys, '0,1', more);
  if (form === 'wrong') out.claim = 2 * x;
  return out;
}
function level3(form) {
  const n = () => five(20, 200), a = n(), x = n(), d = n();
  if (form === 'edge') {
    if (chance(.5)) return task(form, 2, [a, x, a], ['2,0', '0,1'], '0,0', {equal: true});
    const right = chance(.5);
    return task(form, 2, [a, x, d], ['2,0', '0,1', right ? '0,0' : '0,2'], right ? '0,2' : '0,0');
  }
  if (form === 'grow' || form === 'rise') {
    const block = form === 'grow' && chance(.3), bottom = block ? [rnd(2, 20), rnd(2, 20), rnd(2, 20)] : [a, x, d];
    return task(form, 2, bottom, ['0,0', '0,1', '0,2', '1,0', '1,1', '2,0'], null, {block, change: form === 'rise' ? 2 * rnd(3, 20) : rnd(3, 25)});
  }
  if (form === 'four') {
    const bottom = [n(), n(), n(), n()];
    return chance(.5) ? task(form, 2, bottom, ['3,0', '2,1', '0,0', '0,2'], '0,1', {side: 0}) : task(form, 2, bottom, ['3,0', '2,0', '0,1', '0,3'], '0,2', {side: 1});
  }
  if (form === 'tall') {
    const at = rnd(1, 2), keys = ['3,0', '0,0', at === 1 ? '0,2' : '0,1', '0,3'];
    return task(form, 2, [n(), n(), n(), n()], keys, `0,${at}`, {stone: pick(['x', 'b', 'a', 'd'])});
  }
  // A shown solution that is wrong: one edge forgotten (three rows) or a middle stone counted once (four rows)
  if (chance(.5)) { const e = 2 * five(10, 100), out = task(form, 2, [a, x, e], ['2,0', '0,0', '0,2'], '0,1', {kind: 'edge'}); out.claim = (out.known['2,0'] - a) / 2; return out; }
  const b = 3 * five(10, 60), out = task(form, 2, [a, b, x, d], ['3,0', '0,0', '0,1', '0,3'], '0,2', {kind: 'once'});
  out.claim = (out.known['3,0'] - a - b - d) / 3;
  return out;
}
const answer = k => {
  if (k.change) return k.form === 'grow' ? 2 * k.change : k.change / 2;
  return values(k.bottom)[k.ask];
};
const truth = k => values(k.bottom);

// The shown wrong solution, written out
function claimed(k) {
  const v = k.known;
  if (k.form === 'wrong') return `${U} = ${v['2,0']} ${M} ${v['0,0']} ${M} ${v['0,2']} = ${k.claim}`;
  return k.kind === 'edge' ? `${U} = (${v['2,0']} ${M} ${v['0,0']}) : 2 = ${k.claim}` : `${U} = (${v['3,0']} ${M} ${v['0,0']} ${M} ${v['0,1']} ${M} ${v['0,3']}) : 3 = ${k.claim}`;
}
function story(k) {
  const v = k.known, T = v['2,0'], a = v['0,0'], d = v['0,2'];
  const s = k.block ? [t('blockWorld')] : [];
  if (k.level === 0) s.push(!k.block ? t('q')[k.form] : k.form === 'start' ? t('startBlock') : t('qBlock'));
  else if (k.level === 1) s.push(k.form === 'sum' ? t('q2').sum(T, k.sum) : k.form === 'equal' ? t('q2').equal(T, a) : t('q2')[k.form](T, a, d));
  else if (k.form === 'edge') s.push(k.equal ? t('q3').equalEdges(v['0,1'], T) : t('q3').edge(v['0,1']));
  else if (k.block) s.push(t('growBlock')(k.change));
  else s.push(k.change ? t('q3')[k.form](k.change) : k.form === 'fix' ? t('q3').wrong : t('q3')[k.form]);
  return s.join(' ');
}

// ---------- The picture of a task ----------
const lesson3 = k => k.level === 1 || k.kind === 'edge';   // three rows, only the top and the edges are known
const unknownX = k => lesson3(k) ? '0,1' : k.form === 'tall' ? k.ask : k.kind === 'once' ? '0,2' : null;
const bottomColour = (k, i) => i === 0 || i === k.rows - 1 ? 'c1' : 'c2';
// The question mark of the "start" form would give the triangle away, so it waits for the decision
const decided = new WeakSet();
/* sec: seconds since the right answer, or null. look: {lit: [keys], arrows: [...]} for the help picture after a wrong choice */
function taskPicture(k, sec = null, look = {}) {
  const all = truth(k), solved = sec !== null, x = unknownX(k);
  const cell = (r, i) => {
    const key = `${r},${i}`, shown = key in k.known;
    let label = shown ? `${k.known[key]}` : key === x ? U : '', c = r ? '' : bottomColour(k, i);
    if (key === k.ask && !shown && key !== x && !(k.form === 'start' && !decided.has(k))) label = '?';
    // After the right answer the other stones fill up, row by row
    if (solved && (!shown || key === k.bad) && (key === k.ask || !k.change && sec / 1.6 > (r + 1) / (k.rows + 1))) { label = `${all[key]}`; c = 'res'; }
    return {label, c, o: look.lit && !look.lit.includes(key) ? .25 : 1};
  };
  const G = {n: k.rows, cell, gap: look.arrows ? 22 : 4, arrows: look.arrows};
  if (k.sum) G.sum = t('sumLabel')(k.sum);
  if (k.change) {
    const value = solved ? `+${answer(k)}` : t('plusQ'), middle = k.form === 'grow';
    G.under = [[1, middle ? `+${k.change}` : value, !middle && solved ? 'res' : 'c2']];
    G.over = [middle ? value : `+${k.change}`, middle && solved ? 'res' : ''];
  }
  return grid(G);
}
// The task's wall opened into the strip, for the help picture of the three-row forms
function taskStrip(k, p) {
  const seen = (key, other) => key in k.known ? `${k.known[key]}` : other, fade = 1 - grow(p, .45, .2);
  const a = seen('0,0', '?'), x = seen('0,1', U), d = seen('0,2', '?');
  return wall({v: k.bottom, m: grow(p, .05, .35), c: colours,
    label: {T: `${truth(k)['2,0']}`, a, d, x1: x, L: [[a, 'c1'], [' + ', ''], [x, 'c2']], R: [[x, 'c2'], [' + ', ''], [d, 'c1']]}, o: {L: fade, R: fade}});
}
// How often the bottom stone in column i is part of the top: 1 2 1 or 1 3 3 1
const countOf = (rows, i) => (rows === 3 ? [1, 2, 1] : [1, 3, 3, 1])[i];
// Arrows from one bottom stone up to the top, row after row
function paths(k, i, p) {
  const out = [];
  let reach = [i];
  for (let r = 1; r < k.rows; r++) {
    const next = [...new Set(reach.flatMap(j => [j - 1, j]).filter(j => j >= 0 && j < k.rows - r))];
    reach.forEach(j => next.filter(to => to === j || to === j - 1).forEach(to => out.push([[r - 1, j], [r, to], bottomColour(k, i), grow(p, .05 + (r - 1) * .3, .25)])));
    reach = next;
  }
  return out;
}

// ---------- Decisions before the answer ----------
/* steps(k) is called in every frame and in both languages, so it must not use chance:
 * what is asked and the order of the choices come from k.stone and k.seed, set when the task is made. */
function mixed(k, list, salt) {
  const key = i => { const v = Math.sin(k.seed * 97 + salt * 13 + i * 7.31) * 43758.5; return v - Math.floor(v); };
  return list.map((o, i) => [key(i), o]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
}
const small = s => `<span style="font-size:${s.length > 9 ? 18 : 22}px">${s}</span>`;
const option = (label, value) => [small(label), value];
const minus = (from, what) => `${from} ${M} ${what.includes('+') ? `(${what})` : what}`;

function steps(k) {
  const v = k.known, list = [];
  const picture = p => k.rows === 3 ? taskStrip(k, p) : taskPicture(k, null, {arrows: paths(k, unknownX(k) ? +unknownX(k)[2] : 1, p)});
  // How often does a bottom stone count?
  const count = (who, col) => {
    const times = countOf(k.rows, col), low = times > 1 && k.seed < .5 ? 2 : 1;   // so the right one is not always in the same place
    list.push({q: t('howOften')(t('stone')[who]), options: [low, low + 1, low + 2].map(n => [`${n}×`, n]), answer: times, wrong: t('wrongCount'),
      pose: p => taskPicture(k, null, {arrows: paths(k, col, p)})});
  };
  // What do we take away? right and others: [text, value]
  const off = (from, right, others, {who = t('xs'), one = false, pose = picture, wrong = t(k.rows === 3 ? 'wrongOff' : 'wrongOffWall')} = {}) => list.push({q: t('whatOff')(from, who, one),
    options: mixed(k, [right, ...others], list.length).map(o => option(o[0], o[1])), answer: right[1], wrong, pose,
    line: before => minus(before || from, right[0])});
  // Divide by two or three, or leave it
  const then = (ans, {q = t('thenWhat'), wrong = t(k.rows === 3 ? 'wrongThen' : 'wrongThenWall'), pose = picture, from = ''} = {}) => {
    const all = {half: ': 2', third: ': 3', double: `${t('dot')} 2`, keep: t('asIs')}, keys = ans === 'third' ? ['third', 'half', 'keep'] : ['half', 'double', 'keep'];
    list.push({q, options: mixed(k, keys, list.length).map(key => option(all[key], key)), answer: ans, wrong, pose,
      line: before => ans === 'keep' ? before : before ? `(${before}) ${all[ans]}` : `${from} ${all[ans]}`});
  };
  if (k.level === 0 && k.form === 'start') {
    const tri = [['2,0', '1,0', '1,1'], ['1,0', '0,0', '0,1'], ['1,1', '0,1', '0,2']];
    list.push({q: t('startQ'), options: t('tri').map((s, i) => option(s, i)), answer: k.tri, wrong: t('wrongStart'),
      pose: p => taskPicture(k, null, {lit: p < .9 ? tri[Math.floor(p / .3)] : tri.flat()})});
  }
  if (k.level === 1 && k.form !== 'wrong') {
    const T = v['2,0'], [a, , d] = k.bottom;
    const edges = () => off(T, [`${a} + ${d}`, a + d], [[`${a}`, a], [`2 ${t('dot')} (${a} + ${d})`, 2 * (a + d)]]);
    if (k.form === 'sum') off(T, [`${k.sum}`, k.sum], [[`2 ${t('dot')} ${k.sum}`, 2 * k.sum], [`${k.sum} : 2`, k.sum / 2]]);
    else if (k.form === 'equal') off(T, [`2 ${t('dot')} ${a}`, 2 * a], [[`${a}`, a], [`4 ${t('dot')} ${a}`, 4 * a]]);
    else {
      if (k.form !== 'row') count(k.stone, {a: 0, x: 1, d: 2}[k.stone]);
      edges();
    }
    then('half');
    if (k.form === 'row') {
      const left = k.ask === '1,0', near = left ? a : d, far = left ? d : a;
      list.push({q: t('addWhat'), options: mixed(k, [[`${U} + ${near}`, 'near'], [`${U} + ${far}`, 'far'], [`${T} ${M} ${U}`, 'top']], 5).map(o => option(o[0], o[1])), answer: 'near', wrong: t('wrongAdd'),
        pose: p => taskPicture(k, null, {lit: p < .3 ? [k.ask] : [k.ask, '0,1', left ? '0,0' : '0,2']})});
    }
  }
  if (k.level === 2) {
    if (k.form === 'edge') {
      const x = v['0,1'], T = v['2,0'], e = v['0,0'] ?? v['0,2'];
      count('m', 1);
      if (k.equal) { off(T, [`2 ${t('dot')} ${x}`, 2 * x], [[`${x}`, x], [`4 ${t('dot')} ${x}`, 4 * x]], {who: t('equalOff')}); then('half'); }
      else { off(T, [`2 ${t('dot')} ${x} + ${e}`, 2 * x + e], [[`2 ${t('dot')} (${x} + ${e})`, 2 * (x + e)], [`2 ${t('dot')} ${x}`, 2 * x]], {who: t('otherEdge'), one: true}); then('keep'); }
    }
    if (k.form === 'grow') count('m', 1);
    if (k.form === 'rise') { count('m', 1); then('half', {q: t('riseWhat')(k.change), wrong: t('wrongRise'), from: k.change}); }
    if (k.form === 'four') {
      const i = k.side, T = v['3,0'], other = v[`2,${1 - i}`], [a, d] = (i ? ['0,1', '0,3'] : ['0,0', '0,2']).map(key => v[key]);
      list.push({q: t('smallTop'), options: mixed(k, [[`${T} ${M} ${other}`, 'minus'], [`${T} + ${other}`, 'plus'], [`${T} : 2`, 'half']], 0).map(o => option(o[0], o[1])), answer: 'minus', wrong: t('wrongSmall'),
        pose: p => taskPicture(k, null, {lit: p < .2 ? ['3,0'] : ['3,0', '2,0', '2,1']}), line: () => `${T} ${M} ${other}`});
      const inner = () => taskPicture(k, null, {lit: [`2,${i}`, `1,${i}`, `1,${i + 1}`, `0,${i}`, `0,${i + 1}`, `0,${i + 2}`]});
      off(`${T} ${M} ${other}`, [`${a} + ${d}`, a + d], [[`${a}`, a], [`2 ${t('dot')} (${a} + ${d})`, 2 * (a + d)]], {pose: inner, wrong: t('wrongSmall')});
      then('half', {pose: inner, wrong: t('wrongThenSmall')});
    }
    if (k.form === 'tall') {
      const at = +k.ask[2], mid = 3 - at, a = v['0,0'], b = v[`0,${mid}`], d = v['0,3'];
      count(k.stone, {x: at, b: mid, a: 0, d: 3}[k.stone]);
      off(v['3,0'], [`${a} + 3 ${t('dot')} ${b} + ${d}`, a + 3 * b + d], [[`${a} + ${b} + ${d}`, a + b + d], [`${a} + 2 ${t('dot')} ${b} + ${d}`, a + 2 * b + d]],
        {pose: p => taskPicture(k, null, {arrows: paths(k, mid, p)})});
      then('third');
    }
    if (k.form === 'fix') {
      list.push({q: t('where'), options: mixed(k, [['errEdge', 'edge'], ['errOnce', 'once'], ['errHalf', 'half']], 0).map(o => option(t(o[0]), o[1])), answer: k.kind, wrong: t('wrongErr'),
        pose: p => taskPicture(k, null, {arrows: paths(k, k.kind === 'edge' ? 2 : 1, p)})});
    }
  }
  return list;
}

const practice = {
  make(level, again) {   // again: a form that was too hard before, or nothing
    const k = [level1, level2, level3][level](again || deal(level));
    k.seed = Math.random();
    if (k.form === 'tall') k.stone = pick(['x', 'b', 'a', 'd']);
    else if (level === 1) k.stone = pick(['x', 'x', 'a', 'd']);
    return k;
  },
  steps,
  board(k, at, ok) {
    if (at) decided.add(k);
    const list = steps(k), x = k.ask !== null && unknownX(k) === k.ask;   // "how much does it grow" asks for no stone
    const done = list.slice(0, at).reduce((line, s) => s.line ? s.line(line) : line, '');
    const result = ok ? c('res pop', k.change ? `+${answer(k)}` : answer(k)) : c('ghost', '?');
    return say(story(k), 16) + (k.claim === undefined ? '' : big(claimed(k), .5)) +
      (at < list.length ? say(`<b>${list[at].q}</b>`, 17) : '') + (done ? say(done, 17) : '') +
      (at >= list.length && (x || ok) ? big(x ? `${x2c(U)}<span>=</span>${result}` : result, .65) : '');
  },
  answer,
  text: k => story(k) + (k.claim === undefined ? '' : ' ' + claimed(k)),
  feedback(k, v) {
    const all = truth(k), a = answer(k), T = all[`${k.rows - 1},0`], b = k.bottom;
    if (k.level === 0) {
      if (k.bad) return v === k.known[k.bad] ? t('oldValue') : null;
      const nums = Object.values(k.known);
      return nums.some(p => nums.some(q => p !== q && (v === p + q || v === p - q))) ? t('plusMinus') : null;
    }
    if (k.form === 'grow') return v === k.change ? t('twice') : null;
    if (k.form === 'rise') return v === k.change || v === 2 * k.change ? t('halfRise') : null;
    if (k.form === 'row') return v === b[1] ? t('notDone') : null;
    if (k.form === 'tall' || k.kind === 'once') {
      const at = +k.ask[2];
      if (v === 3 * a) return t('third');
      return v === (T - b[0] - b[3 - at] - b[3]) / 3 ? t('onceB') : null;
    }
    if (k.form === 'edge') return v === a + b[1] ? t('twice') : null;
    if (v === 2 * a) return t('half');
    if (k.form === 'four') return v === (T - b[k.side] - b[k.side + 2]) / 2 ? t('firstTop') : null;
    if (v === T / 2) return t('topHalf');
    return [T - b[0], T - b[2], (T - b[0]) / 2, (T - b[2]) / 2].includes(v) ? t('oneEdge') : null;
  },
  hint: k => t('hints')[k.level === 2 && k.form === 'edge' ? 'edge3' : k.level === 2 && k.form === 'fix' ? 'fix3' : k.form],
  pose: (k, sec) => taskPicture(k, sec)
};

Aha.start({id: 'mathe/zahlenmauer', texts, beats: BEATS, scenes, quizzes, lab, practice});
}
