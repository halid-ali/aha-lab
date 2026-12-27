/* Stage: number line, stick figure and arrows, drawn as SVG from a plain "pose" object.
 *
 * pose = {
 *   dom:   [low, high]   visible range of the number line, or null for no number line
 *   x:     number        where the figure stands
 *   f:     -1..1         facing: 1 right, -1 left, values between draw the turn
 *   mv:    -1 | 0 | 1    runs backwards, stands, runs forwards
 *   look:  boolean       orange arrow in the looking direction
 *   label: string        blue word above the head
 *   from, trail          blue arrow on the line from `from` to `x`
 *   flags: [numbers]     green dots with their number below the line
 *   figure: false        hides the figure
 *   extra: g => svg      free drawing on top; g = {W, H, X, axis, arrow, text, colors}
 * }
 * House rule: fixed things (number line, ticks) are thin, moving things are thick.
 */
const AhaStage = (() => {
  // The values are in engine.css. `bg` is what lies behind the drawing, `soft` fills shapes such as stones.
  const C = Object.fromEntries(['ink', 'c1', 'c2', 'res', 'mute', 'line', 'soft'].map(k => [k, `var(--${k})`])); C.bg = 'var(--stage)';
  const PAD = 42, LIFT = 17, THIN = 2, THICK = 6;
  let svg, fix, dyn, W = 0, H = 0, dom = null, key = '';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const num = v => v < 0 ? '−' + (-v) : '' + v;
  const X = v => dom ? PAD + (v - dom[0]) / (dom[1] - dom[0]) * (W - 2 * PAD) : W / 2;
  const axis = () => H * .72;
  const scale = () => clamp((axis() - LIFT - 44) / 244, .5, .86);
  function niceStep(span, px) {
    const min = span * 46 / px;
    for (const s of [1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000]) if (s >= min) return s;
    return 10000;
  }
  const text = (x, y, s, {size = 19, color = C.ink, weight = 700, anchor = 'middle'} = {}) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${s}</text>`;
  function arrow(x1, x2, y, color, w = THICK) {
    const d = Math.sign(x2 - x1), q = Math.min(w * 2, Math.abs(x2 - x1) * .6);
    return `<path d="M${x1} ${y}H${x2}M${x2 - d * q} ${y - q}L${x2} ${y}L${x2 - d * q} ${y + q}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function drawFixed() {
    W = svg.clientWidth; H = svg.clientHeight;
    if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (!dom) { fix.innerHTML = ''; return; }
    const ax = axis(), st = niceStep(dom[1] - dom[0], W - 2 * PAD);
    const line = d => `<path d="${d}" stroke="${C.ink}" stroke-width="${THIN}" stroke-linecap="round"/>`;
    let s = line(`M${PAD - 24} ${ax}H${W - PAD + 24}`);
    for (let v = Math.ceil(dom[0] / st) * st; v <= dom[1] + 1e-6; v += st)
      s += line(`M${X(v)} ${ax - 7}v14`) + text(X(v), ax + 34, num(v), {size: 17, weight: 500});
    fix.innerHTML = s;
  }
  // Joints are multiplied by the facing value, so turning needs no extra drawings
  function figure(p, now) {
    const k = scale(), f = p.f ?? 1, mv = p.mv || 0, x0 = X(p.x), R = Math.PI / 180;
    const ph = mv ? x0 / (26 * k) * (f < 0 ? -1 : 1) : 0, sw = mv ? Math.sin(ph) : 0;
    const y0 = axis() - LIFT + (mv ? -Math.abs(Math.cos(ph)) * 5 * k : Math.sin(now / 600) * .7);
    const P = ([x, y]) => `${(x0 + x * f * k).toFixed(1)} ${(y0 + y * k).toFixed(1)}`;
    const top = mv > 0 ? 16 : mv < 0 ? -9 : 3, hip = [0, -94], neck = [top * .8, -176], sh = [top * .7, -158];
    const go = ([x, y], a, l) => [x + Math.sin(a * R) * l, y + Math.cos(a * R) * l];
    const leg = (a, bend) => { const n = go(hip, a, 48), e = go(n, a - bend, 46);
      return `M${P(hip)}L${P(n)}L${P(e)}L${P([e[0] + 17 * Math.cos(bend * .6 * R), e[1] + 17 * Math.sin(bend * .6 * R)])}`; };
    const arm = (a, bend) => { const n = go(sh, a, 42); return `M${P(sh)}L${P(n)}L${P(go(n, a + bend, 36))}`; };
    const limbs = mv
      ? leg(sw * 38 + 6, 12 + Math.max(0, Math.cos(ph)) * 62) + leg(-sw * 38 + 6, 12 + Math.max(0, -Math.cos(ph)) * 62) + arm(-sw * 44, 70) + arm(sw * 44, 70)
      : leg(11, 3) + leg(-12, 3) + arm(20, 14) + arm(-22, 14);
    const hx = x0 + (top + 3) * f * k, hy = y0 - 204 * k;
    return `<g stroke="${C.ink}" stroke-width="${Math.max(4.5, 10 * k)}" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M${P(neck)}L${P(hip)}${limbs}"/></g><circle cx="${hx}" cy="${hy}" r="${27 * k}" fill="${C.ink}"/><circle cx="${hx + 14 * f * k}" cy="${hy - 3 * k}" r="${4.6 * k + .6}" fill="${C.bg}"/>`;
  }
  function draw(p, now = 0) {
    const nk = p.dom ? p.dom.join() : 'none';
    if (nk !== key) { key = nk; dom = p.dom || null; drawFixed(); }
    if (!W) return;
    const ax = axis(), k = scale(), rows = [[], []], f = p.f ?? 1;
    let s = '';
    (p.flags || []).forEach(v => {
      // Second row when a neighbour is too close
      const x = X(v), r = rows[0].some(q => q !== x && Math.abs(q - x) < 44) ? 1 : 0;
      rows[r].push(x);
      s += `<circle cx="${x}" cy="${ax}" r="7" fill="${C.res}"/>` + text(x, ax + (r ? 69 : 52), num(v), {color: C.res});
    });
    if (p.trail && Math.abs(X(p.x) - X(p.from)) > 5) s += arrow(X(p.from), X(p.x), ax, C.c2);
    if (p.figure !== false) {
      s += figure(p, now);
      const hy = ax - LIFT - 210 * k;
      if (p.look && Math.abs(f) > .6) { const d = Math.sign(f), x = X(p.x) + d * 56 * k; s += arrow(x, x + d * 96 * k, hy, C.c1); }
      if (p.label) s += text(clamp(X(p.x), 60, W - 60), hy - 32 * k - 14, p.label, {color: C.c2});
    }
    if (p.extra) s += p.extra({W, H, X, axis: ax, arrow, text, colors: C});
    dyn.innerHTML = s;
  }
  function mount(el) { svg = el; svg.innerHTML = '<g></g><g></g>'; [fix, dyn] = svg.children; key = ''; }
  return {mount, draw, resize: drawFixed, num, colors: C};
})();
