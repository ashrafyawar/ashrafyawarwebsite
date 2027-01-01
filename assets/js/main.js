(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = false;
  const INK = '#101A3A', BLUE = '#2140C8', RED = '#E2432F';

  // Fit a canvas to its box at device resolution and return its drawing context.
  function fit(canvas) {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, w: box.width, h: box.height };
  }

  // Run draw(dt) only while the element is on screen.
  function loop(el, draw) {
    let visible = false, id = 0, last = 0;
    const tick = t => {
      const dt = Math.max(0, Math.min(t - last, 50));
      last = t;
      if (!paused) draw(dt);
      id = visible ? requestAnimationFrame(tick) : 0;
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !id) { last = performance.now(); id = requestAnimationFrame(tick); }
    }).observe(el);
  }

  /* ---------- Menu ---------- */
  const toggle = $('.bar-toggle'), menu = $('#menu');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', () => setMenu(false));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  const here = new IntersectionObserver(es => es.forEach(e => {
    const a = $(`#menu a[href="#${e.target.id}"]`);
    if (a) a.classList.toggle('on', e.isIntersecting);
  }), { rootMargin: '-45% 0px -50%' });
  $$('main section[id]').forEach(s => here.observe(s));

  /* ---------- Hero: traveling salesperson, solved with 2-opt ---------- */
  const stage = $('#stage'), route = $('#route'), text = $('#solver-text');
  let view = fit(route), stops = [], tour = [], old = [], fresh = [];
  let swaps = 0, startLen = 0, wait = 0, solved = false, trip = 0;
  const MAX = 45;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const at = i => stops[tour[(i + tour.length) % tour.length]];
  const length = () => tour.reduce((s, _, i) => s + dist(at(i), at(i + 1)), 0);

  // Keep stops away from the edges and from behind the photo.
  function free(x, y, gap) {
    const { w, h } = view, m = 26;
    if (x < m || y < m || x > w - m || y > h - m) return false;
    const man = $('.walker'), mh = man.offsetHeight, mw = man.offsetWidth;
    if (Math.abs(x - w / 2) < mw / 2 + 12 && y > h - mh - 14) return false;
    return stops.every(s => Math.hypot(s.x - x, s.y - y) > gap);
  }
  function randomStop() {
    for (let gap = 74; gap > 10; gap -= 4)
      for (let k = 0; k < 40; k++) {
        const x = Math.random() * view.w, y = Math.random() * view.h;
        if (free(x, y, gap)) return { x, y, born: 0 };
      }
    return null;
  }
  function newMap() {
    stops = []; tour = []; old = []; fresh = [];
    const n = view.w < 480 ? 14 : 19;
    for (let i = 0; i < n; i++) { const s = randomStop(); if (s) { tour.push(stops.length); stops.push(s); } }
    begin();
  }
  function begin() {
    swaps = 0; startLen = length(); solved = false; wait = 700; trip = 0;
    if (calm) { while (improve()); old = []; fresh = []; finish(); draw(0); }
  }
  // Apply the single best 2-opt swap. Returns false when none helps.
  function improve() {
    const n = tour.length;
    let best = -0.01, bi = 0, bj = 0;
    for (let i = 0; i < n - 1; i++)
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const d = dist(at(i), at(j)) + dist(at(i + 1), at(j + 1)) - dist(at(i), at(i + 1)) - dist(at(j), at(j + 1));
        if (d < best) { best = d; bi = i; bj = j; }
      }
    if (best === -0.01) return false;
    old = [[at(bi), at(bi + 1)], [at(bj), at(bj + 1)]].map(e => ({ e, t: 1 }));
    tour = [...tour.slice(0, bi + 1), ...tour.slice(bi + 1, bj + 1).reverse(), ...tour.slice(bj + 1)];
    fresh = [[at(bi), at(bi + 1)], [at(bj), at(bj + 1)]].map(e => ({ e, t: 1 }));
    swaps++;
    return true;
  }
  function finish() {
    solved = true;
    const cut = Math.round((1 - length() / startLen) * 100);
    text.textContent = swaps
      ? `Done: ${stops.length} stops, ${swaps} ${swaps === 1 ? 'swap' : 'swaps'}, and a route ${cut}% shorter than the first try. Click the map to add a stop.`
      : `Done: ${stops.length} stops, and no swap makes this route shorter. Click the map to add a stop.`;
  }
  function addStop(s) {
    if (!s) return;
    if (stops.length >= MAX) { text.textContent = `That’s ${MAX} stops, the most this map takes. Start a new map to keep going.`; return; }
    // Append it at the end of the tour, so there is something to untangle.
    stops.push(s); tour.push(stops.length - 1);
    old = []; fresh = [];
    text.textContent = 'New stop added. Looking for a shorter way round.';
    begin();
  }
  function line(a, b) { view.g.beginPath(); view.g.moveTo(a.x, a.y); view.g.lineTo(b.x, b.y); view.g.stroke(); }
  function draw(dt) {
    const { g, w, h } = view;
    if (!solved && !calm) {
      wait -= dt;
      if (wait <= 0) { if (improve()) wait = 330; else finish(); }
    }
    g.clearRect(0, 0, w, h);
    g.lineCap = g.lineJoin = 'round';
    for (const o of old) { o.t = Math.max(0, o.t - dt / 420); g.strokeStyle = INK; g.globalAlpha = o.t * .45; g.lineWidth = 3; g.setLineDash([4, 9]); line(...o.e); }
    g.setLineDash([]); g.globalAlpha = 1;
    g.strokeStyle = BLUE; g.lineWidth = 6;
    g.beginPath();
    tour.forEach((_, i) => { const p = at(i); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); });
    g.closePath(); g.stroke();
    for (const f of fresh) { f.t = Math.max(0, f.t - dt / 520); if (f.t) { g.globalAlpha = f.t; g.strokeStyle = RED; g.lineWidth = 9; line(...f.e); } }
    g.globalAlpha = 1;
    for (const s of stops) {
      s.born = calm ? 1 : Math.min(1, s.born + dt / 300);
      g.beginPath(); g.arc(s.x, s.y, 9 * s.born, 0, 7);
      g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    }
    if (solved && !calm) { // a traveler follows the finished route
      const total = length();
      trip = (trip + dt * .13) % total;
      let d = trip, i = 0;
      while (d > dist(at(i), at(i + 1))) { d -= dist(at(i), at(i + 1)); i++; }
      const a = at(i), b = at(i + 1), k = d / dist(a, b);
      g.beginPath(); g.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 12, 0, 7);
      g.fillStyle = RED; g.fill();
    }
  }
  stage.addEventListener('click', e => {
    const r = route.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (free(x, y, 24)) addStop({ x, y, born: 0 });
  });
  $('#add-stop').addEventListener('click', () => addStop(randomStop()));
  $('#new-map').addEventListener('click', () => { text.textContent = 'New map. Looking for a shorter way round.'; newMap(); });
  let lastW = view.w;
  new ResizeObserver(() => {
    const w = view.w, h = view.h;
    view = fit(route);
    if (Math.abs(view.w - lastW) > 2) { lastW = view.w; newMap(); }
    else { stops.forEach(s => { s.x *= view.w / w; s.y *= view.h / h; }); if (calm) draw(0); }
  }).observe(stage);
  const photo = $('.walker');
  const start = () => { newMap(); if (!calm) loop(stage, draw); };
  photo.complete ? start() : photo.addEventListener('load', start, { once: true });
  photo.addEventListener('error', start, { once: true });

  /* ---------- Things that draw themselves once when reached ---------- */
  $$('.line').forEach(l => $$('li', l).forEach((li, i) => li.style.setProperty('--i', i)));
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { threshold: .2 });
  $$('.grid article').forEach((a, i) => a.style.setProperty('--i', i % 3));
  $$('.line, .grid article, .fan').forEach(el => seen.observe(el));

  /* ---------- Experience: a route that fills in as you scroll ---------- */
  const journey = $('#journey');
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  const item = document.createElementNS(NS, 'path'), go = document.createElementNS(NS, 'path');
  item.setAttribute('class', 'base'); go.setAttribute('class', 'go');
  svg.append(item, go); journey.prepend(svg);
  let total = 0, marks = [];
  function layRoute() {
    $$('circle', svg).forEach(c => c.remove());
    const w = svg.getBoundingClientRect().width, top = journey.getBoundingClientRect().top;
    const pts = [...journey.children].filter(c => c.tagName === 'LI').map((li, i) => ({ x: i % 2 ? w - 14 : 14, y: li.getBoundingClientRect().top - top + 20 }));
    const bend = Math.abs(pts[1].x - pts[0].x);
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], mid = (a.y + b.y) / 2;
      d += `V${mid - bend / 2}L${b.x} ${mid + bend / 2}V${b.y}`;
    }
    item.setAttribute('d', d); go.setAttribute('d', d);
    total = go.getTotalLength();
    let at = 0;
    marks = pts.map((p, i) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 11);
      svg.append(c);
      if (i) at += (p.y - pts[i - 1].y) - bend + bend * Math.SQRT2;
      return { c, at };
    });
    go.style.strokeDasharray = total;
    follow();
  }
  function follow() {
    const r = journey.getBoundingClientRect();
    const k = calm ? 1 : Math.max(0, Math.min(1, (innerHeight * .62 - r.top) / (marks.length ? r.height * .86 : 1)));
    go.style.strokeDashoffset = total * (1 - k);
    marks.forEach(m => m.c.classList.toggle('hit', total * k >= m.at - 2));
  }
  new ResizeObserver(layRoute).observe(journey);
  addEventListener('scroll', follow, { passive: true });

  /* ---------- Small epidemic simulation ---------- */
  const sim = $('#sim');
  let sv = fit(sim), people = [], rest = 0;
  function crowd() {
    const n = Math.round(Math.min(130, sv.w * sv.h / 1500));
    people = Array.from({ length: n }, (_, i) => {
      const a = Math.random() * 6.283;
      return { x: Math.random() * sv.w, y: Math.random() * sv.h, vx: Math.cos(a) * .045, vy: Math.sin(a) * .045, sick: i < 3 ? 6500 : 0, done: false };
    });
    rest = 0;
  }
  function simulate(dt) {
    const { g, w, h } = sv;
    g.clearRect(0, 0, w, h);
    const ill = people.filter(p => p.sick > 0);
    for (const p of people) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 6 || p.x > w - 6) { p.vx *= -1; p.x = Math.max(6, Math.min(w - 6, p.x)); }
      if (p.y < 6 || p.y > h - 6) { p.vy *= -1; p.y = Math.max(6, Math.min(h - 6, p.y)); }
      if (p.sick > 0) { p.sick -= dt; if (p.sick <= 0) p.done = true; }
      else if (!p.done && ill.some(q => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 260)) p.sick = 6500;
      if (p.sick > 0) { g.beginPath(); g.arc(p.x, p.y, 13, 0, 7); g.fillStyle = 'rgba(226,67,47,.18)'; g.fill(); }
      g.beginPath(); g.arc(p.x, p.y, 5.5, 0, 7);
      g.fillStyle = p.sick > 0 ? RED : p.done ? BLUE : INK; g.fill();
    }
    if (!ill.length && (rest += dt) > 1800) crowd();
  }
  crowd();
  new ResizeObserver(() => { sv = fit(sim); crowd(); if (calm) simulate(0); }).observe(sim);
  if (!calm) loop(sim, simulate);

  /* ---------- Project scenes (drawn in scenes.js) ---------- */
  $$('.scene').forEach(canvas => {
    const scene = projectScenes[canvas.dataset.scene];
    if (!scene) return; // the epidemic has its own simulation above
    let view = null, time = 0, rate = 1;
    const paint = t => {
      if (!view || !view.w) return;
      view.g.save(); view.g.scale(view.w / 480, view.h / 300); scene.draw(view.g, t); view.g.restore();
    };
    new ResizeObserver(() => { view = fit(canvas); paint(calm ? scene.still : time); }).observe(canvas);
    if (calm) { document.fonts.ready.then(() => paint(scene.still)); return; }
    const card = canvas.closest('article');
    card.addEventListener('pointerenter', () => { rate = 1.8; });
    card.addEventListener('pointerleave', () => { rate = 1; });
    loop(canvas, dt => { time += dt / 1000 * rate; paint(time); });
  });

  /* ---------- Pause button for everything that loops ---------- */
  const pause = $('#pause');
  if (calm) pause.hidden = true;
  pause.addEventListener('click', () => {
    paused = !paused;
    document.body.classList.toggle('paused', paused);
    pause.setAttribute('aria-pressed', paused);
    pause.textContent = paused ? 'Play animations' : 'Pause animations';
  });

  /* ---------- Opening screen: certificates glide past, and can be swiped ---------- */
  const strip = $('#strip');
  if (!calm) {
    const own = [...strip.children];
    own.forEach(li => { // a second set makes the loop seamless; it is skipped by keyboards and screen readers
      const copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      $('a', copy).tabIndex = -1;
      strip.append(copy);
    });
    let x = 0, hold = 2600, held = false;
    const rest = () => { hold = 2500; };
    strip.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') held = true; });
    strip.addEventListener('pointerleave', () => { held = false; });
    ['touchstart', 'touchmove', 'wheel'].forEach(t => strip.addEventListener(t, rest, { passive: true }));
    loop(strip, dt => {
      const lap = strip.children[own.length].offsetLeft - strip.children[0].offsetLeft;
      if (Math.abs(strip.scrollLeft - x) > 2) { x = strip.scrollLeft; rest(); } // moved by the visitor
      if (x >= lap) { x -= lap; strip.scrollLeft = x; }
      if (held || strip.matches(':focus-within') || $('#viewer').open || (hold -= dt) > 0) return;
      x += dt * .035;
      strip.scrollLeft = x;
    });
  }

  /* ---------- Name: letters widen near the pointer ---------- */
  const title = $('.hero h1');
  title.setAttribute('aria-label', title.textContent.trim());
  $$('span', title).forEach(s => {
    const word = s.textContent;
    s.setAttribute('aria-hidden', 'true');
    s.replaceChildren(...[...word].map(ch => Object.assign(document.createElement('i'), { textContent: ch })));
  });
  if (!calm) {
    const letters = $$('i', title).map((el, i) => ({ el, i, w: 50 }));
    let px = null, py = null, clock = 0, boxes = [];
    const measure = () => { boxes = letters.map(l => l.el.getBoundingClientRect()); };
    const hero = $('.hero');
    hero.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      px = e.clientX; py = e.clientY;
      photo.style.setProperty('--px', `${(px / innerWidth - .5) * 26}px`);
    });
    hero.addEventListener('pointerleave', () => { px = null; });
    letters.forEach(l => l.el.style.setProperty('--w', 50));
    loop(title, dt => {
      clock += dt;
      if (px !== null) measure();
      letters.forEach((l, k) => {
        let goal = 122 + Math.sin(clock / 900 - l.i * .7) * 9; // slow wave while idle
        if (px !== null) {
          const b = boxes[k], d = Math.hypot(b.left + b.width / 2 - px, b.top + b.height / 2 - py);
          goal = 98 + 52 * Math.exp(-((d / 170) ** 2));
        }
        if (clock < k * 70) goal = 50;
        l.w += (goal - l.w) * Math.min(1, dt / 130);
        l.el.style.setProperty('--w', l.w.toFixed(1));
      });
    });
  }

  /* ---------- Headings stretch open, statement lights up word by word ---------- */
  $$('main h2:not(.big)').filter(h => !h.closest('.contact')).forEach(h => { h.classList.add('stretch'); seen.observe(h); });
  const says = $$('.big, .contact h2').map(h => {
    h.classList.add('lit');
    const words = h.textContent.trim().split(/\s+/);
    h.replaceChildren(...words.flatMap(w => [Object.assign(document.createElement('span'), { textContent: w }), ' ']));
    return { h, words: $$('span', h) };
  });
  const jobs = $$('.journey > li'), bar = $('.progress');
  function scrolled() {
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    const y = Math.max(0, Math.min(1, scrollY / max));
    bar.style.setProperty('--p', y);
    if (calm) { jobs.forEach(j => j.classList.add('near')); return; }
    for (const s of says) {
      const k = (vh * .92 - s.h.getBoundingClientRect().top) / (vh * .5);
      // the last section cannot scroll further, so the page end always completes it
      s.words.forEach((w, i) => w.style.setProperty('--o', y > .985 || k * s.words.length > i ? 1 : .22));
    }
    jobs.forEach(j => { if (j.getBoundingClientRect().top < vh * .8) j.classList.add('near'); });
  }
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; scrolled(); }); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  scrolled();

  /* ---------- Skills: a train stops at every station ---------- */
  if (!calm) $$('.line').forEach((l, n) => {
    const ul = $('ul', l), stations = $$('li', l), train = document.createElement('li');
    train.className = 'train'; train.setAttribute('aria-hidden', 'true');
    ul.append(train);
    let i = -1, clock = -1600 - n * 170;
    loop(ul, dt => {
      if ((clock += dt) < 0) return;
      clock = -1250;
      const from = stations[i];
      if (from) from.classList.remove('now');
      i = (i + 1) % stations.length;
      const to = stations[i];
      const jump = !from || from.offsetTop !== to.offsetTop || i === 0;
      const move = () => {
        train.style.transform = `translate(${to.offsetLeft}px,${to.offsetTop}px)`;
        to.classList.add('now');
      };
      if (jump) { // new row, or back to the start: fade out and in
        train.style.opacity = 0;
        setTimeout(() => { train.style.transition = 'none'; move(); train.offsetWidth; train.style.transition = ''; train.style.opacity = 1; }, 220);
      } else move();
    });
  });

  /* ---------- Contact form: the route advances as fields are completed ---------- */
  const form = $('#write'), fields = $$('input,textarea', form), send = $('button', form);
  const rail = Object.assign(document.createElement('div'), { className: 'rail' });
  rail.append(document.createElement('i'));
  const ends = [...fields, send].map(() => Object.assign(document.createElement('div'), { className: 'stop' }));
  form.prepend(rail, ...ends);
  function layForm() {
    const ys = [...fields, send].map(f => f.offsetTop + Math.min(f.offsetHeight, 52) / 2);
    ends.forEach((s, i) => { s.style.top = `${ys[i] - 14}px`; });
    rail.style.top = `${ys[0]}px`; rail.style.height = `${ys[ys.length - 1] - ys[0]}px`;
    let k = 0;
    while (k < fields.length && fields[k].value && fields[k].checkValidity()) k++;
    ends.forEach((s, i) => s.classList.toggle('done', i < k || k === fields.length));
    rail.style.setProperty('--f', k ? (ys[k] - ys[0]) / (ys[ys.length - 1] - ys[0]) : 0);
  }
  form.addEventListener('input', layForm);
  new ResizeObserver(layForm).observe(form);

  /* ---------- Certificates ---------- */
  $$('.fan a').forEach((a, i, all) => {
    const n = i - (all.length - 1) / 2;
    a.style.setProperty('--n', n);
    a.style.setProperty('--r', `${n * 3}deg`);
    a.style.setProperty('--y', `${n * n * 4}px`);
  });
  const viewer = $('#viewer'), big = $('#viewer-img');
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-cert],[data-view]');
    if (!a || e.metaKey || e.ctrlKey || !viewer.showModal) return;
    e.preventDefault();
    big.src = a.getAttribute('href');
    big.alt = a.dataset.view || $('img', a)?.alt || a.textContent;
    viewer.showModal();
  });
  $('#viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => big.removeAttribute('src'));
})();
