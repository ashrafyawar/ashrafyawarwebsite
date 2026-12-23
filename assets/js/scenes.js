/* One small animation per project. Each scene draws on a 480 by 300 board at time t (seconds). */
window.projectScenes = (() => {
  'use strict';
  const INK = '#101A3A', BLUE = '#2140C8', DEEP = '#152C96', SUN = '#FFC61A', RED = '#E2432F', WHITE = '#fff', MIST = '#D9E0FF';
  const W = 480, H = 300, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const mix = (a, b, k) => a + (b - a) * k;
  const part = (t, from, len) => ease((t - from) / len); // progress of one step of a scene

  const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
  const box = (g, x, y, w, h, c, line, lw = 4) => {
    g.fillStyle = c; g.fillRect(x, y, w, h);
    if (line) { g.strokeStyle = line; g.lineWidth = lw; g.strokeRect(x, y, w, h); }
  };
  const dot = (g, x, y, r, c, line, lw = 4) => {
    g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = c; g.fill();
    if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); }
  };
  const line = (g, pts, c, lw = 4, dash = []) => {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
  };
  const label = (g, s, x, y, c, size = 18, align = 'center') => {
    g.font = `700 ${size}px Anybody, sans-serif`; g.textAlign = align; g.textBaseline = 'middle';
    g.fillStyle = c; g.fillText(s, x, y + 1);
  };
  const plane = (g, x, y, a, s, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = c; g.beginPath();
    [[24, 0], [18, -4], [6, -4], [-6, -22], [-12, -22], [-5, -4], [-16, -4], [-21, -11], [-25, -11], [-22, 0], [-25, 11], [-21, 11], [-16, 4], [-5, 4], [-12, 22], [-6, 22], [6, 4], [18, 4]].forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v)));
    g.closePath(); g.fill(); g.restore();
  };

  /* TravelNest */
  function travel(g, t) {
    fill(g, BLUE);
    const pins = [[70, 176], [236, 96], [412, 158]];
    const legs = [[0, 1, 62], [1, 2, 44], [2, 0, -58]];
    const n = Math.floor(t / 2.4) % 3, k = ease((t % 2.4) / 2);
    const at = ([a, b, lift], u) => {
      const [x1, y1] = pins[a], [x2, y2] = pins[b], cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 - lift;
      return [(1 - u) ** 2 * x1 + 2 * u * (1 - u) * cx + u * u * x2, (1 - u) ** 2 * y1 + 2 * u * (1 - u) * cy + u * u * y2];
    };
    legs.forEach((l, i) => {
      const pts = Array.from({ length: 31 }, (_, q) => at(l, q / 30));
      line(g, pts, DEEP, 5);
      if (i === n) line(g, Array.from({ length: 31 }, (_, q) => at(l, q / 30 * k)), SUN, 5);
    });
    pins.forEach(([x, y], i) => dot(g, x, y, 11 + (i === legs[n][1] ? 5 * part(t % 2.4, 1.7, .4) : 0), WHITE, SUN, 5));
    const p = at(legs[n], k), q = at(legs[n], Math.min(1, k + .02)), r = at(legs[n], Math.max(0, k - .02));
    plane(g, p[0], p[1], Math.atan2(q[1] - r[1], q[0] - r[0]), 1.15, WHITE);
    ['Flight', 'Hotel', 'Car'].forEach((s, i) => {
      box(g, 60 + i * 120, 238, 120, 40, i === n ? SUN : WHITE, INK, 3);
      label(g, s, 120 + i * 120, 258, INK, 16);
    });
  }

  /* Sign-in with a token */
  function jwt(g, t) {
    fill(g, SUN);
    t %= 5;
    const y = [54, 150, 246];
    line(g, [[240, 54], [240, 246]], INK, 4, [4, 7]);
    const pos = mix(mix(y[0], y[1], part(t, .4, 1.1)), y[2], part(t, 2.5, 1.1));
    const ok = t > 1.7 && t < 4.6;
    box(g, 208, pos - 13, 64, 26, RED); label(g, 'JWT', 240, pos, WHITE, 14);
    ['Angular', 'Spring Security', 'MySQL'].forEach((s, i) => {
      const lit = i === 1 ? ok : i === 2 && t > 3.6 && t < 4.6;
      box(g, 100, y[i] - 27, 280, 54, i === 1 ? BLUE : lit ? MIST : WHITE, INK);
      label(g, s, 240, y[i], i === 1 ? WHITE : INK, 20);
    });
    const c = part(t, 1.6, .3) - part(t, 4.5, .3);
    if (c > 0) { dot(g, 380, 150, 22 * c, '#0B7D60', INK); if (c > .9) line(g, [[370, 150], [377, 158], [391, 142]], WHITE, 5); }
  }

  /* 5G network manager */
  const nodes = Array.from({ length: 8 }, (_, i) => [240 + Math.cos(i / 8 * TAU + .39) * 178, 150 + Math.sin(i / 8 * TAU + .39) * 108]);
  function network(g, t) {
    fill(g, WHITE);
    const down = [2, 5, 0, 6, 3][Math.floor(t / 4) % 5], off = t % 4 > 1 && t % 4 < 3;
    for (let r = 0; r < 3; r++) { const k = ((t / 3 + r / 3) % 1); g.globalAlpha = (1 - k) * .5; g.beginPath(); g.arc(240, 150, 30 + k * 100, 0, TAU); g.strokeStyle = BLUE; g.lineWidth = 3; g.stroke(); }
    g.globalAlpha = 1;
    nodes.forEach(([x, y], i) => {
      const bad = off && i === down;
      line(g, [[240, 150], [x, y]], bad ? RED : BLUE, 4, bad ? [5, 8] : []);
      if (!bad) { let k = (t * .55 + i * .37) % 1; if (i % 2) k = 1 - k; dot(g, mix(240, x, k), mix(150, y, k), 6, SUN, INK, 3); }
    });
    nodes.forEach(([x, y], i) => {
      const bad = off && i === down, s = bad ? 1 + Math.sin(t * 14) * .08 : 1;
      box(g, x - 21 * s, y - 15 * s, 42 * s, 30 * s, bad ? RED : WHITE, INK);
      line(g, [[x - 10, y + 22], [x + 10, y + 22]], INK, 4);
      dot(g, x + 11, y + 6, 3.5, bad ? WHITE : '#0B7D60');
    });
    dot(g, 240, 150, 33, INK); label(g, '5G', 240, 150, SUN, 22);
  }

  /* Christofides: spanning tree, matching of odd stops, then a shortcut tour */
  const stops = [[60, 92], [128, 44], [118, 168], [205, 112], [196, 226], [272, 52], [300, 168], [352, 236], [366, 104], [428, 168], [420, 52], [64, 236]];
  const far = (a, b) => Math.hypot(stops[a][0] - stops[b][0], stops[a][1] - stops[b][1]);
  const plan = (() => {
    const tree = [], inside = [0];
    while (inside.length < stops.length) {
      let best = null;
      for (const a of inside) stops.forEach((_, b) => { if (!inside.includes(b) && (!best || far(a, b) < far(...best))) best = [a, b]; });
      tree.push(best); inside.push(best[1]);
    }
    const odd = stops.map((_, i) => i).filter(i => tree.flat().filter(v => v === i).length % 2);
    const match = list => {
      if (!list.length) return { d: 0, e: [] };
      const [a, ...rest] = list; let best = { d: Infinity };
      rest.forEach(b => { const m = match(rest.filter(v => v !== b)), d = m.d + far(a, b); if (d < best.d) best = { d, e: [[a, b], ...m.e] }; });
      return best;
    };
    const pairs = match(odd).e, left = [...tree, ...pairs].map(e => [...e]), stack = [0], walk = [];
    while (stack.length) {
      const v = stack[stack.length - 1], i = left.findIndex(e => e.includes(v));
      if (i < 0) walk.push(stack.pop());
      else { const [a, b] = left.splice(i, 1)[0]; stack.push(a === v ? b : a); }
    }
    const tour = [...new Set(walk)];
    return { tree, pairs, tour: [...tour, tour[0]] };
  })();
  function tsp(g, t) {
    fill(g, SUN);
    t %= 9;
    const grow = (a, b, k, c, lw, dash) => { if (k > 0) line(g, [stops[a], [mix(stops[a][0], stops[b][0], k), mix(stops[a][1], stops[b][1], k)]], c, lw, dash); };
    g.lineCap = 'round';
    g.globalAlpha = 1 - .8 * part(t, 4.4, .6);
    plan.tree.forEach(([a, b], i) => grow(a, b, part(t, .2 + i * .16, .3), INK, 5));
    plan.pairs.forEach(([a, b], i) => grow(a, b, part(t, 2.7 + i * .2, .4), RED, 5, [3, 10]));
    g.globalAlpha = 1;
    for (let i = 0; i < plan.tour.length - 1; i++) grow(plan.tour[i], plan.tour[i + 1], part(t, 4.8 + i * .16, .22), BLUE, 7);
    g.lineCap = 'butt';
    stops.forEach(([x, y]) => dot(g, x, y, 9, WHITE, INK, 5));
    label(g, t < 2.6 ? 'Spanning tree' : t < 4.6 ? 'Match odd stops' : 'One tour', 240, 278, INK, 17);
  }

  /* Book Worm */
  const shelf = [[34, 128, RED], [26, 108, SUN], [40, 140, WHITE], [28, 118, '#F08A24'], [36, 134, MIST], [30, 104, RED], [42, 126, SUN], [28, 142, WHITE], [36, 112, '#F08A24'], [32, 132, MIST]];
  function books(g, t) {
    fill(g, BLUE);
    t %= 6;
    const picks = [2, 6, 9], scan = mix(40, 442, part(t, .3, 2.6));
    let x = 58;
    shelf.forEach(([w, h, c], i) => {
      const lift = picks.includes(i) ? 40 * (part(t, 2.7 + picks.indexOf(i) * .25, .5) - part(t, 5.3, .5)) : 0;
      const near = Math.exp(-(((x + w / 2 - scan) / 26) ** 2)) * (t < 3 ? 8 : 0);
      const y = 236 - h - lift - near;
      box(g, x, y, w, h, c, INK, 3);
      box(g, x + 7, y + 16, w - 14, 5, INK); box(g, x + 7, y + 26, w - 14, 5, INK);
      if (lift > 20) { dot(g, x + w / 2, y - 18, 11, SUN, INK, 3); line(g, [[x + w / 2 - 5, y - 18], [x + w / 2 - 1, y - 14], [x + w / 2 + 6, y - 22]], INK, 3); }
      x += w + 4;
    });
    box(g, 36, 238, 408, 14, SUN, INK, 3);
    if (t < 3.1) { g.globalAlpha = clamp((3.1 - t) * 4); line(g, [[scan, 60], [scan, 236]], WHITE, 4); dot(g, scan, 52, 9, WHITE, INK, 3); g.globalAlpha = 1; }
  }

  /* Client, server, worker threads */
  function systems(g, t) {
    fill(g, WHITE);
    [80, 150, 220].forEach((y, i) => {
      box(g, 24, y - 22, 74, 44, WHITE, INK); box(g, 34, y - 12, 38, 5, BLUE); box(g, 34, y, 26, 5, RED);
      box(g, 372, y - 24, 84, 48, INK);
      const k = (t * .5 + i / 3) % 1;
      g.beginPath(); g.arc(414, y, 13, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.strokeStyle = SUN; g.lineWidth = 6; g.stroke();
    });
    box(g, 150, 118, 172, 64, MIST, INK);
    label(g, 'Queue', 236, 206, INK, 16); label(g, 'Clients', 61, 268, INK, 16); label(g, 'Threads', 414, 268, INK, 16);
    for (let j = 0; j < 6; j++) {
      const k = (t * 1.5 % 1 + j) / 6; // position along the pipeline
      const key = Math.floor(t * 1.5) - j + 600; // stays with a request as it moves
      const a = [80, 150, 220][key % 3], b = [80, 150, 220][(key * 2 + 1) % 3];
      const x = mix(104, 366, k), y = k < .22 ? mix(a, 150, ease(k / .22)) : k > .8 ? mix(150, b, ease((k - .8) / .2)) : 150;
      box(g, x - 11, y - 11, 22, 22, [RED, SUN, BLUE][key % 3], INK, 3);
    }
  }

  /* Airport */
  function airport(g, t) {
    fill(g, DEEP);
    for (let i = 0; i < 22; i++) { g.globalAlpha = .45 + .45 * Math.sin(t * 1.6 + i * 2.1); dot(g, (i * 97) % 470 + 6, (i * 53) % 150 + 10, 1.8, WHITE); }
    g.globalAlpha = 1;
    dot(g, 404, 54, 22, SUN);
    // tower with a sweeping light
    const a = t * 1.3, sweep = Math.cos(a);
    g.globalAlpha = .3; g.fillStyle = SUN; g.beginPath(); g.moveTo(92, 124); g.lineTo(92 + sweep * 250, 84); g.lineTo(92 + sweep * 250, 150); g.closePath(); g.fill(); g.globalAlpha = 1;
    box(g, 82, 146, 20, 84, WHITE); g.fillStyle = WHITE; g.beginPath(); g.moveTo(62, 112); g.lineTo(122, 112); g.lineTo(112, 148); g.lineTo(72, 148); g.fill();
    box(g, 70, 120, 44, 14, BLUE); box(g, 90, 94, 4, 18, WHITE);
    box(g, 0, 228, W, 72, INK);
    const u = (t % 5) / 5, roll = clamp(u / .5), fly = clamp((u - .42) / .58);
    for (let i = -1; i < 9; i++) box(g, i * 64 + 10, 260, 36, 6, SUN);
    for (let i = 0; i < 16; i++) dot(g, i * 32 + 8, 236, 3, (Math.floor(t * 10) % 16) === i ? WHITE : RED);
    const x = -40 + 300 * roll ** 2 + 330 * fly, y = 246 - 205 * fly ** 1.7;
    side(g, x, y, -.34 * ease(fly * 3));
  }
  function side(g, x, y, a) { // airliner seen from the side
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = WHITE; g.beginPath(); g.moveTo(-46, -8); g.lineTo(-58, -34); g.lineTo(-44, -34); g.lineTo(-26, -12); g.lineTo(36, -12); g.quadraticCurveTo(58, -8, 54, 0); g.quadraticCurveTo(50, 6, 34, 6); g.lineTo(-34, 6); g.closePath(); g.fill();
    for (let i = 0; i < 7; i++) box(g, -22 + i * 9, -7, 5, 5, BLUE);
    g.fillStyle = SUN; g.beginPath(); g.moveTo(10, 0); g.lineTo(-22, 18); g.lineTo(-10, 0); g.fill();
    g.restore();
  }

  /* Ball Bouncer */
  function ball(g, t) {
    fill(g, SUN);
    const T = 1.15, k = (t % T) / T, n = Math.floor(t / T), h = 4 * k * (1 - k);
    const drift = i => Math.sin(i * 2.4) * 58;
    const bx = 240 + mix(drift(n), drift(n + 1), k), hit = Math.exp(-Math.min(k, 1 - k) * 16);
    const tilt = Math.atan2(drift(n + (k < .5 ? 1 : 2)) - drift(n + (k < .5 ? 0 : 1)), 900) * (k < .5 ? 1 - k * 2 : k * 2 - 1);
    const py = 192 - hit * 12;
    box(g, 150, 262, 180, 16, INK);
    [-1, 1].forEach(s => { // two-part servo arms
      const top = [240 + s * 88, py + s * 88 * Math.tan(tilt) + 6], base = [240 + s * 58, 262], elbow = [240 + s * (128 - hit * 9), 232 - hit * 5];
      line(g, [base, elbow, top], INK, 12); dot(g, ...elbow, 9, RED, INK); dot(g, ...base, 9, WHITE, INK); dot(g, ...top, 6, WHITE, INK);
    });
    g.save(); g.translate(240, py); g.rotate(tilt); box(g, -112, -7, 224, 14, WHITE, INK); g.restore();
    const r = 21, sq = 1 - hit * .22, by = py + (bx - 240) * Math.tan(tilt) - 9 - r * sq - h * 128;
    g.save(); g.translate(bx, by); g.scale(2 - sq, sq); dot(g, 0, 0, r, BLUE, INK); dot(g, -7, -7, 5, WHITE); g.restore();
  }

  /* Hotel database */
  function hotel(g, t) {
    fill(g, BLUE);
    box(g, 96, 62, 288, 238, WHITE, INK); box(g, 80, 48, 320, 18, SUN, INK);
    box(g, 182, 10, 116, 38, INK); label(g, 'Hotel', 240, 29, SUN, 20);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      if (r === 3 && (c === 2 || c === 3)) continue;
      const i = r * 6 + c, on = Math.sin(t * .8 + i * 2.7) * 2.2, k = clamp(on + .5);
      const x = 114 + c * 43, y = 82 + r * 52;
      box(g, x, y, 30, 36, INK); g.globalAlpha = k; box(g, x, y, 30, 36, SUN); g.globalAlpha = 1;
      if (k > .9 && i % 3 === 0) { dot(g, x + 15, y + 20, 5, INK); box(g, x + 8, y + 26, 14, 10, INK); }
      g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y, 30, 36);
    }
    const open = (Math.sin(t * 1.4) + 1) / 2 * 22;
    box(g, 200, 238, 76, 62, SUN, INK); box(g, 200, 238, 38 - open, 62, RED, INK, 3); box(g, 238 + open, 238, 38 - open, 62, RED, INK, 3);
  }

  /* Zippel: a polynomial through sampled points */
  const xs = [-.86, -.42, .06, .5, .88], shapes = [[.5, -.45, .35, -.3, .55], [-.5, .4, -.15, .55, -.35], [.1, .6, -.5, -.1, .5]];
  const poly = (ys, x) => ys.reduce((s, y, i) => s + y * xs.reduce((p, q, j) => (i === j ? p : p * (x - q) / (xs[i] - q)), 1), 0);
  function zippel(g, t) {
    fill(g, SUN);
    const ys = shapes[Math.floor(t / 5) % 3], u = t % 5, X = x => 240 + x * 200, Y = y => 150 - y * 130;
    for (let i = 0; i <= 8; i++) line(g, [[40 + i * 50, 24], [40 + i * 50, 276]], i === 4 ? INK : '#E3AC00', i === 4 ? 4 : 2);
    for (let i = 0; i <= 4; i++) line(g, [[40, 26 + i * 62], [440, 26 + i * 62]], i === 2 ? INK : '#E3AC00', i === 2 ? 4 : 2);
    const k = part(u, 1.5, 1.8), end = mix(-1, 1, k);
    g.save(); g.beginPath(); g.rect(24, 12, 432, 276); g.clip();
    if (k > 0) line(g, Array.from({ length: 81 }, (_, i) => mix(-1, end, i / 80)).map(x => [X(x), Y(poly(ys, x))]), BLUE, 7);
    g.restore();
    xs.forEach((x, i) => { const s = part(u, .2 + i * .22, .25); if (s) dot(g, X(x), Y(ys[i]), 10 * s, WHITE, INK, 5); });
    if (k > 0 && k < 1) dot(g, X(end), Y(poly(ys, end)), 10, RED);
  }

  /* First web pages */
  function web(g, t) {
    fill(g, WHITE);
    t %= 6;
    const out = 1 - part(t, 5.5, .4), s = (d, l = .45) => part(t, d, l) * out;
    box(g, 70, 30, 340, 240, MIST, INK); box(g, 70, 30, 340, 32, INK);
    [RED, SUN, WHITE].forEach((c, i) => dot(g, 90 + i * 20, 46, 6, c));
    box(g, 88, 78, 304 * s(.3), 58, BLUE);
    if (s(.8) > .5) { box(g, 104, 94, 150 * s(.9), 9, WHITE); box(g, 104, 112, 96 * s(1.2), 9, SUN); }
    [0, 1, 2].forEach(i => { const h = 66 * s(1.7 + i * .3); box(g, 88 + i * 106, 150 + 66 - h, 92, h, [SUN, RED, WHITE][i]); });
    const b = s(3); box(g, 240 - 50 * b, 230, 100 * b, 26, INK); if (b > .9) label(g, 'Submit', 240, 243, WHITE, 13);
    const m = part(t, 3.3, .9), x = mix(430, 262, m), y = mix(200, 246, m), press = t > 4.3 && t < 4.6 ? 3 : 0;
    g.fillStyle = INK; g.strokeStyle = WHITE; g.lineWidth = 3; g.beginPath();
    [[0, 0], [0, 28], [7, 21], [12, 32], [17, 30], [12, 19], [21, 19]].forEach(([u, v], i) => (i ? g.lineTo(x + u, y + v + press) : g.moveTo(x + u, y + v + press)));
    g.closePath(); g.stroke(); g.fill();
  }

  // still: the moment shown when a visitor prefers reduced motion
  return {
    travel: { draw: travel, still: 1.1 }, jwt: { draw: jwt, still: 2.2 }, network: { draw: network, still: .7 },
    tsp: { draw: tsp, still: 7.6 }, books: { draw: books, still: 4.4 }, systems: { draw: systems, still: 1.4 },
    airport: { draw: airport, still: 3.3 }, ball: { draw: ball, still: .45 }, hotel: { draw: hotel, still: 2 },
    zippel: { draw: zippel, still: 4.2 }, web: { draw: web, still: 4 }
  };
})();
