// Interactive figures for the three research directions. Plain SVG, no libraries.
(() => {
  const NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (p, t, a = {}, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; p.append(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = x => x * x * (3 - 2 * x);

  // One figure: draws into an SVG, runs only while visible, and has a pause button and a status line.
  function stage(id, label, make) {
    const box = document.querySelector(`#p-${id} .fig`), svg = box.querySelector('svg');
    svg.replaceChildren(); svg.setAttribute('aria-label', label); svg.classList.add('live');
    const status = box.querySelector('.st'), btn = box.querySelector('.pp');
    const pt = e => { const m = svg.getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m); };
    const s = { svg, box, pt, t: 0, paused: calm, say: x => { if (status.textContent !== x) status.textContent = x; } };
    const f = make(s); let last = 0, seen = true;
    const show = () => { btn.textContent = s.paused ? 'Play' : 'Pause'; };
    btn.hidden = false; btn.addEventListener('click', () => { s.paused = !s.paused; show(); }); show();
    new IntersectionObserver(r => { seen = r[0].isIntersecting; }).observe(box);
    const loop = now => {
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (seen && !document.hidden) { if (!s.paused) s.t += dt; f(dt); }
      requestAnimationFrame(loop);
    };
    if (calm) s.t = f.still || 0; requestAnimationFrame(loop);
  }
  const drag = (s, node, move, on) => node.addEventListener('pointerdown', e => {
    e.preventDefault(); node.setPointerCapture(e.pointerId); on && on(true);
    const m = ev => { const p = s.pt(ev); move(clamp(p.x, 20, 540), clamp(p.y, 20, 320)); };
    const u = () => { node.removeEventListener('pointermove', m); node.removeEventListener('pointerup', u); node.removeEventListener('pointercancel', u); on && on(false); };
    node.addEventListener('pointermove', m); node.addEventListener('pointerup', u); node.addEventListener('pointercancel', u);
  });

  // Memory: a chain of facts A to F, and the relation that the graph finds and writes back.
  stage('memory', 'Interactive knowledge graph. The search walks from A to F, proposes a link between them, checks it and writes it back. Nodes can be dragged.', s => {
    const home = [[62, 214], [148, 118], [232, 196], [322, 112], [408, 196], [496, 116], [104, 44], [196, 274], [290, 36], [338, 262], [528, 252], [36, 118], [534, 46], [238, 92], [420, 48]];
    const E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [2, 7], [1, 13], [13, 8], [3, 8], [3, 14], [4, 9], [4, 10], [0, 11], [5, 12], [0, 7], [13, 2], [14, 5]];
    const N = home.map(([x, y], i) => ({ x, y, hx: x, hy: y, vx: 0, vy: 0, i, held: false }));
    const lines = E.map(() => el(s.svg, 'path', { class: 't' })), link = el(s.svg, 'path', { class: 'r' }), tag = el(s.svg, 'text', { class: 'rt', 'text-anchor': 'middle' }, 'new relation');
    const dot = el(s.svg, 'circle', { class: 'k', r: 5 }); let hot = -1;
    const G = N.map(n => {
      const g = el(s.svg, 'g', { class: 'grab' }), big = n.i < 6; el(g, 'circle', { r: 22, fill: 'transparent' });
      n.c = el(g, 'circle', { class: big ? 'n' : 's', r: big ? 15 : 6 }); if (big) n.l = el(g, 'text', { y: 5, 'text-anchor': 'middle' }, 'ABCDEF'[n.i]);
      g.addEventListener('pointerenter', () => { hot = n.i; }); g.addEventListener('pointerleave', () => { if (!n.held) hot = -1; });
      drag(s, g, (x, y) => { n.x = x; n.y = y; n.vx = n.vy = 0; }, h => { n.held = h; hot = h ? n.i : -1; }); return g;
    });
    const f = dt => {
      const c = s.t % 13, walk = clamp((c - 1) / .8, 0, 5), draw = ease(clamp((c - 5.6) / 1.1, 0, 1)), ok = c > 8.4;
      for (const n of N) {
        if (!n.held) {
          const tx = n.hx + (s.paused ? 0 : Math.sin(s.t * .7 + n.i * 1.7) * 5), ty = n.hy + (s.paused ? 0 : Math.cos(s.t * .6 + n.i * 2.3) * 5);
          let ax = (tx - n.x) * 26, ay = (ty - n.y) * 26;
          for (const [a, b] of E) if (a === n.i || b === n.i) { const o = N[a === n.i ? b : a]; if (o.held) { ax += ((o.x - o.hx) - (n.x - n.hx)) * 9; ay += ((o.y - o.hy) - (n.y - n.hy)) * 9; } }
          n.vx = (n.vx + ax * dt) * Math.exp(-5 * dt); n.vy = (n.vy + ay * dt) * Math.exp(-5 * dt); n.x += n.vx * dt; n.y += n.vy * dt;
        }
        G[n.i].setAttribute('transform', `translate(${n.x} ${n.y})`);
        const lit = n.i < 6 && c > 1 && walk >= n.i - .02, end = (n.i === 0 || n.i === 5) && lit;
        n.c.setAttribute('class', (n.i < 6 ? 'n' : 's') + (end ? ' e' : lit ? ' on' : '') + (hot === n.i ? ' hot' : '')); if (n.l) n.l.setAttribute('class', end ? 'in' : '');
      }
      E.forEach(([a, b], i) => { const A = N[a], B = N[b]; set(lines[i], { d: `M${A.x} ${A.y}L${B.x} ${B.y}`, class: hot === a || hot === b ? 'r' : i < 5 ? (c > 1 && walk >= i + 1 ? 'l on' : 'l') : 't' }); });
      const A = N[0], F = N[5], c1 = [A.x + 28, Math.max(A.y + 146, 250)], c2 = [F.x + 4, Math.max(F.y + 246, 250)], mx = .125 * (A.x + F.x) + .375 * (c1[0] + c2[0]), my = .125 * (A.y + F.y) + .375 * (c1[1] + c2[1]);
      set(link, { d: `M${A.x} ${A.y}C${c1} ${c2} ${F.x} ${F.y}`, pathLength: 100, 'stroke-dasharray': ok ? '100 0' : draw < 1 ? `${draw * 100} 200` : '1.6 1.6', 'stroke-width': ok ? 2.6 : 1.6, opacity: draw > 0 ? 1 : 0 });
      set(tag, { x: mx - 12, y: Math.min(332, my - 20), opacity: ok ? 1 : 0 });
      const k = Math.min(4, Math.floor(walk)), u = ease(walk - k), P = N[k], Q = N[k + 1]; set(dot, { cx: lerp(P.x, Q.x, u), cy: lerp(P.y, Q.y, u), opacity: c > 1 && walk < 5 ? 1 : 0 });
      s.say(c < 1 ? 'How is A related to F?' : walk < 5 ? 'Follow the chain of facts' : c < 7 ? 'Propose a relation' : !ok ? 'Check it against the evidence' : 'Write it back to the graph');
    };
    f.still = 9.5; return f;
  });

  // Perception: the robot looks at a bolt, fits a rotated box and reads its length from the table scale.
  stage('vision', 'Interactive robot looking at a workbench. It measures each bolt it looks at. Bolts can be dragged, and the robot follows the pointer.', s => {
    const T = { y0: 168, y1: 322, l0: 138, r0: 422, l1: 34, r1: 526 }, edge = y => { const k = (y - T.y0) / (T.y1 - T.y0); return [lerp(T.l0, T.l1, k), lerp(T.r0, T.r1, k), k]; };
    const R = el(s.svg, 'g'); el(R, 'path', { class: 'l w', d: 'M232 168V138q0-18 18-18h60q18 0 18 18v30z' }); el(R, 'path', { class: 'l', d: 'M232 136q-34 8-42 32M328 136q34 8 42 32' }); el(R, 'rect', { class: 'l f', x: 262, y: 134, width: 36, height: 18, rx: 4 }); const lamp = el(R, 'circle', { class: 'k', cx: 280, cy: 143, r: 3.5 });
    const H = el(s.svg, 'g'); el(H, 'path', { class: 'l', d: 'M0 -38V-54' }); el(H, 'circle', { class: 'n', cx: 0, cy: -58, r: 4.5 }); el(H, 'path', { class: 'l f', d: 'M-9 30h18v14h-18z' }); el(H, 'rect', { class: 'l f', x: -50, y: -38, width: 100, height: 70, rx: 16 }); el(H, 'path', { class: 'l w', d: 'M-50 -10h-8v16h8M50 -10h8v16h-8' }); el(H, 'rect', { class: 'screen', x: -39, y: -26, width: 78, height: 44, rx: 10 });
    const eyes = [-17, 17].map(x => { const g = el(H, 'g', { transform: `translate(${x} -4)` }); el(g, 'circle', { class: 'eye', r: 11 }); return { x, p: el(g, 'circle', { class: 'pupil', r: 4.6 }) }; });
    const top = el(s.svg, 'path', { class: 'l f table', d: `M${T.l0} ${T.y0}H${T.r0}L${T.r1} ${T.y1}H${T.l1}Z` }), grid = el(s.svg, 'g');
    for (let i = 1; i < 8; i++) el(grid, 'path', { class: 't', d: `M${lerp(T.l0, T.r0, i / 8)} ${T.y0}L${lerp(T.l1, T.r1, i / 8)} ${T.y1}` });
    for (const k of [.16, .36, .6]) { const y = lerp(T.y0, T.y1, k), [a, b] = edge(y); el(grid, 'path', { class: 't', d: `M${a} ${y}H${b}` }); }
    const beam = el(s.svg, 'path', { class: 'beam' }), spot = el(s.svg, 'ellipse', { class: 'spot', rx: 50, ry: 24 });
    const B = [[182, 206, -20, 40], [312, 198, 24, 30], [428, 238, -50, 50], [264, 272, 12, 60], [116, 290, -34, 35]].map(([x, y, a, mm]) => {
      const g = el(s.svg, 'g', { class: 'grab' }), b = { x, y, a, mm, m: 0, g }, L = mm * .95; el(g, 'rect', { x: -L / 2 - 18, y: -20, width: L + 36, height: 40, fill: 'transparent' });
      el(g, 'path', { class: 'l w', d: `M${-L / 2 - 11} -10h11v20h-11zM${-L / 2} -5.500H${L / 2}V5.500H${-L / 2}z` }); for (let i = -L / 2 + 8; i < L / 2 - 2; i += 5) el(g, 'path', { class: 't', d: `M${i} -5.500l3 11` });
      b.o = el(g, 'g'); el(b.o, 'rect', { class: 'r', x: -L / 2 - 16, y: -15, width: L + 21, height: 30 }); for (const X of [-L / 2 - 16, L / 2 + 5]) for (const Y of [-15, 15]) el(b.o, 'circle', { class: 'k', cx: X, cy: Y, r: 2.8 });
      b.t = el(s.svg, 'text', { class: 'rt size', 'text-anchor': 'middle' }, mm + ' mm');
      drag(s, g, (X, Y) => { b.y = clamp(Y, T.y0 + 18, T.y1 - 18); const [l, r] = edge(b.y); b.x = clamp(X, l + 40, r - 40); b.m = 0; }, h => { b.held = h; }); return b;
    });
    let gx = 280, gy = 240, mouse = null; const order = [0, 1, 2, 3, 4];
    s.svg.addEventListener('pointermove', e => { const p = s.pt(e); mouse = p.y > 120 ? p : null; }); s.svg.addEventListener('pointerleave', () => { mouse = null; });
    const f = dt => {
      const b = B[order[Math.floor(s.t / 2.2) % 5]], y = mouse ? clamp(mouse.y, T.y0 + 12, T.y1 - 12) : b.y, [l, r] = edge(y), x = mouse ? clamp(mouse.x, l + 20, r - 20) : b.x, k = 1 - Math.exp(-5 * dt);
      gx = lerp(gx, x, k); gy = lerp(gy, y, k); const depth = edge(gy)[2], dx = (gx - 280) / 250;
      H.setAttribute('transform', `translate(${280 + dx * 16} ${78 + depth * 5}) rotate(${dx * 9})`);
      for (const q of eyes) set(q.p, { cx: clamp(dx * 8, -5.5, 5.5), cy: 1.5 + depth * 4 });
      const rx = lerp(40, 58, depth), hx = 280 + dx * 16; set(spot, { cx: gx, cy: gy, rx, ry: rx * .46 }); beam.setAttribute('d', `M${hx - 24} ${76}L${gx - rx} ${gy}H${gx + rx}L${hx + 24} ${76}Z`);
      let near = null; for (const q of B) {
        const hit = Math.hypot(q.x - gx, (q.y - gy) * 1.7) < 34 && !q.held; q.m = clamp(q.m + (hit ? dt * 1.8 : -dt * .35), 0, 1.4); if (hit) near = q;
        const sc = lerp(.72, 1.12, edge(q.y)[2]); q.g.setAttribute('transform', `translate(${q.x} ${q.y}) rotate(${q.a}) scale(${sc})`);
        const v = ease(clamp(q.m, 0, 1)); set(q.o, { opacity: v, transform: `scale(${lerp(1.35, 1, v)})` }); set(q.t, { x: q.x, y: q.y - (Math.abs(Math.sin(q.a * Math.PI / 180)) * q.mm * .5 + 24) * sc, opacity: clamp((q.m - .5) * 2, 0, 1) });
      }
      lamp.setAttribute('opacity', near ? 1 : .3);
      s.say(!near ? 'Look for the next part' : near.m < .6 ? 'Fit a rotated box' : `Table scale gives ${near.mm} mm`);
    };
    f.still = 1; return f;
  });

  // Decision: the agent trace. A stays. Recent O stays as text, older O becomes an image, repeated or pre-edit O is removed.
  stage('agents', 'Interactive agent trace with nine steps of actions and observations. Moving the slider shows how earlier observations are compressed or removed.', s => {
    const N = 9, X = i => 50 + (i - 1) * 60, EDIT = 4, DUP = 6, AGAIN = 8, names = ['search', 'read', 'read', 'edit', 'test', 'diff', 'test', 'diff', 'verify'], slider = s.box.querySelector('input'), lab = s.box.querySelector('.step span');
    const mode = (i, t) => i > t ? 'off' : i < EDIT && t >= EDIT ? 'gone' : i === DUP && t >= AGAIN ? 'gone' : i > t - 3 ? 'text' : 'image';
    el(s.svg, 'text', { x: 4, y: 49 }, 'A'); el(s.svg, 'text', { x: 4, y: 100 }, 'O');
    const win = el(s.svg, 'rect', { class: 'win', y: 74, height: 138, rx: 6 }), wt = el(s.svg, 'text', { y: 230, 'text-anchor': 'middle' }, 'recent 3');
    const C = Array.from({ length: N }, (_, j) => {
      const i = j + 1, g = el(s.svg, 'g', { transform: `translate(${X(i)} 0)` }), c = { i, g, h: 0, v: 0, im: 0, tx: 0, x: 0, w: i === EDIT ? .45 : 1 };
      const a = el(g, 'g'); el(a, 'rect', { class: i === EDIT ? 'n e' : 'l w', x: -25, y: 32, width: 50, height: 25, rx: 12.5 }); el(a, 'text', { class: 'sm' + (i === EDIT ? ' in' : ''), x: 0, y: 48.5, 'text-anchor': 'middle' }, names[j]); el(g, 'path', { class: 't', d: 'M0 58v20' });
      c.box = el(g, 'rect', { class: 'l f', x: -22, y: 80, width: 44, rx: 3 }); c.lines = el(g, 'g'); const n = i === EDIT ? 3 : 10; for (let q = 0; q < n; q++) el(c.lines, 'path', { class: i === DUP || i === AGAIN ? 'm same' : 'm', d: `M-15 ${92 + q * 11.4}h${[30, 22, 27, 17, 30, 24][(q + (i === AGAIN ? DUP : i)) % 6]}` });
      c.tile = el(g, 'g'); for (let q = 0; q < 36; q++) if ((q * 7 + i * 5) % 11 < 6) el(c.tile, 'rect', { class: 'px', x: -18 + (q % 6) * 6, y: 84 + Math.floor(q / 6) * 6, width: 5, height: 5 });
      c.cross = el(g, 'path', { class: 'r', d: 'M-9 93l18 18M9 93l-18 18' }); return c;
    });
    const bar = (y, t, c) => { el(s.svg, 'text', { x: 14, y: y + 11 }, t); return el(s.svg, 'rect', { class: c, x: 130, y, height: 14, rx: 2, width: 0 }); }, b1 = bar(262, 'Original', 'b1'), b2 = bar(288, 'TraceLite', 'b2'); let w1 = 0, w2 = 0, hold = 0;
    slider.addEventListener('input', () => { s.t = (+slider.value - 1) * 1.7 + .01; hold = 6; }); s.svg.addEventListener('click', () => { s.t = ((Math.floor(s.t / 1.7) + 1) % 11) * 1.7 + .01; });
    let wx = 0, ww = 60;
    const f = dt => {
      if (hold > 0 && !s.paused) { hold -= dt; s.t -= dt; }
      const t = Math.min(N, Math.floor((s.t % (1.7 * 11)) / 1.7) + 1), k = 1 - Math.exp(-7 * dt); if (document.activeElement !== slider || hold <= 0) slider.value = t; const now = `Step ${t}: ${names[t - 1]}`; if (lab.textContent !== now) lab.textContent = now; slider.setAttribute('aria-valuetext', `Step ${t} of 9, ${names[t - 1]}`);
      let full = 0, lite = 0;
      for (const c of C) {
        const m = mode(c.i, t), on = m !== 'off', H = m === 'text' ? 8 + 118 * c.w : m === 'image' ? 44 : 44; if (!on) c.h = 126 * c.w;
        c.v = lerp(c.v, on ? 1 : 0, k); c.h = lerp(c.h, H, k); c.tx = lerp(c.tx, m === 'text' ? 1 : 0, k); c.im = lerp(c.im, m === 'image' ? 1 : 0, k); c.x = lerp(c.x, m === 'gone' ? 1 : 0, k);
        c.g.setAttribute('opacity', c.v); set(c.box, { height: c.h, 'stroke-dasharray': m === 'gone' ? '4 4' : 'none', class: m === 'gone' ? 'l out' : 'l f' }); c.lines.setAttribute('opacity', c.tx * clamp((c.h - 40) / 30, 0, 1) || (c.w < 1 ? c.tx : 0)); c.tile.setAttribute('opacity', c.im); c.cross.setAttribute('opacity', c.x);
        if (on) { full += 1 + 6 * c.w; lite += 1 + (m === 'text' ? 6 * c.w : m === 'image' ? 2.4 * c.w : 0); }
        for (const p of c.lines.children) if (p.classList.contains('same')) p.classList.toggle('mark', t >= AGAIN);
      }
      const first = Math.max(1, t - 2); wx = lerp(wx, X(first) - 29, k); ww = lerp(ww, X(t) - X(first) + 58, k); set(win, { x: wx, width: ww }); wt.setAttribute('x', wx + ww / 2);
      w1 = lerp(w1, full, k); w2 = lerp(w2, lite, k); b1.setAttribute('width', w1 * 6.6); b2.setAttribute('width', w2 * 6.6);
      s.say(t < EDIT ? 'Recent observations stay as text' : t === EDIT ? 'An edit clears what came before' : t < 7 ? 'Keep every action, drop stale output' : t === AGAIN ? 'Same diff again, remove the earlier one' : 'Older observations become images');
    };
    f.still = 1.7 * 8 + .5; return f;
  });
})();
