// Draws the return map as SVG. Every line comes from Model.marginNeeded.
(function () {
  const M = window.Model;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const pct = (x) => (x < -1e-9 ? '−' : '') + Math.abs(Math.round(x * 100)) + '%';
  const history = (c) => c.years.slice(1).map((y, i) => ({ label: y.label, g: y.sales / c.years[i].sales - 1, m: y.ebitda / y.sales }));

  // Axis limits depend on the company, not on the sliders, so the map does not jump while you drag.
  function limits(c, price) {
    const h = history(c), up = (x) => Math.ceil(x * 50 - 1e-9) / 50, down = (x) => Math.floor(x * 50 + 1e-9) / 50;
    const x0 = clamp(Math.floor(Math.min(-0.1, ...h.map((p) => p.g)) * 10) / 10, -0.5, -0.1);
    const x1 = clamp(Math.ceil(Math.max(0.4, ...h.map((p) => p.g)) * 10 - 1e-9) / 10, 0.4, 1);
    const ms = h.map((p) => p.m), aim = M.marginNeeded(c, 0.15, price, c.target || 0.25);
    const y0 = clamp(down(Math.min(...ms) - 0.05), -0.3, 0.6);
    return { x0, x1, y0, y1: clamp(up(Math.max(...ms, aim) + 0.03), y0 + 0.08, 0.95) };
  }

  function draw(c, s, L, phone) {
    const W = phone ? 400 : 780, H = phone ? 400 : 470, l = 50, r = phone ? 80 : 104, t = 12, b = 46;
    const x = (g) => l + (g - L.x0) / (L.x1 - L.x0) * (W - l - r), y = (m) => t + (L.y1 - m) / (L.y1 - L.y0) * (H - t - b);
    const steps = Array.from({ length: 81 }, (_, i) => L.x0 + (L.x1 - L.x0) * i / 80);
    const need = (g, k) => M.marginNeeded(c, g, s.price, k);
    const area = (k, fill) => `<path fill="${fill}" d="M${x(L.x0)} ${t}${steps.map((g) => `L${x(g).toFixed(1)} ${y(clamp(need(g, k), L.y0, L.y1)).toFixed(1)}`).join('')}L${x(L.x1)} ${t}Z"/>`;
    const line = (k, dash) => {
      let d = '', on = false;
      for (let i = 0; i <= 320; i++) {
        const g = L.x0 + (L.x1 - L.x0) * i / 320, m = need(g, k);
        if (m < L.y0 || m > L.y1) { on = false; continue; }
        d += `${on ? 'L' : 'M'}${x(g).toFixed(1)} ${y(m).toFixed(1)}`; on = true;
      }
      return `<path d="${d}" fill="none" stroke="#fefcf6" stroke-width="${dash ? 1.2 : 2.4}"${dash ? ' stroke-dasharray="3 5"' : ''}/>`;
    };
    const names = [[0, 'Money back'], [s.target, pct(s.target) + ' a year'], [2 * s.target, pct(2 * s.target) + ' a year']]
      .map(([k, text]) => ({ m: need(L.x1, k), text, main: k === s.target })).filter((n) => n.m > L.y0 && n.m < L.y1)
      .map((n) => ({ ...n, y: y(n.m) })).sort((p, q) => p.y - q.y);
    names.forEach((n, i) => { if (i && n.y - names[i - 1].y < 17) n.y = names[i - 1].y + 17; });
    const gx = (L.x1 - L.x0) > 0.75 ? 0.2 : 0.1, xs = [];
    for (let g = Math.ceil(L.x0 / gx - 1e-9) * gx; g <= L.x1 + 1e-9; g += gx) xs.push(g);
    const gy = [0.02, 0.04, 0.05, 0.1, 0.2].find((k) => (L.y1 - L.y0) / k <= 5) || 0.25, ys = [];
    for (let m = Math.ceil(L.y0 / gy - 1e-9) * gy; m <= L.y1 + 1e-9; m += gy) ys.push(m);
    const past = history(c).map((p, i) => {
      const cx = x(clamp(p.g, L.x0, L.x1)), cy = y(clamp(p.m, L.y0, L.y1)), flip = cx > W - r - 60;
      return `<circle cx="${cx}" cy="${cy}" r="5" fill="#000" stroke="#fefcf6" stroke-width="2"/><text class="mark" x="${cx + (flip ? -11 : 11)}" y="${cy + (i % 2 ? -9 : 15)}" text-anchor="${flip ? 'end' : 'start'}">${esc(p.label)}</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" data-l="${l}" data-r="${r}" data-t="${t}" data-b="${b}" style="font-size:${phone ? 12 : 13}px">
      <rect x="${l}" y="${t}" width="${W - l - r}" height="${H - t - b}" fill="#211f1c"/>
      ${area(0, '#4d473d')}${area(s.target, '#1f4fd8')}${area(2 * s.target, '#6f93fb')}${line(0, true)}${line(s.target)}
      ${xs.map((g) => `<text class="axis" x="${x(g)}" y="${H - b + 20}" text-anchor="middle">${pct(g)}</text>`).join('')}
      <text class="axis" x="${(l + W - r) / 2}" y="${H - 5}" text-anchor="middle">Sales growth a year</text>
      ${ys.map((m) => `<text class="axis" x="${l - 9}" y="${y(m) + 4}" text-anchor="end">${pct(m)}</text>`).join('')}
      ${names.map((n) => `<text class="${n.main ? 'mark' : 'axis'}" x="${W - r + 9}" y="${clamp(n.y, t + 8, H - b) + 4}">${n.text}</text>`).join('')}
      ${past}
      <g class="dot" transform="translate(${x(s.g).toFixed(1)} ${y(s.m).toFixed(1)})"><circle r="26" fill="transparent"/><circle r="12" fill="#fefcf6" stroke="#000" stroke-width="3"/><path d="M-5 0H5M0-5V5" stroke="#000" stroke-width="1.6"/></g>
    </svg>`;
  }

  // Turns a pointer position into growth and margin.
  function read(ev, svg, L) {
    const box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, d = svg.dataset;
    const px = (ev.clientX - box.left) * vb.width / box.width, py = (ev.clientY - box.top) * vb.height / box.height;
    return {
      g: clamp(L.x0 + (px - d.l) / (vb.width - d.l - d.r) * (L.x1 - L.x0), L.x0, L.x1),
      m: clamp(L.y1 - (py - d.t) / (vb.height - d.t - d.b) * (L.y1 - L.y0), L.y0, L.y1),
    };
  }
  window.Chart = { draw, read, limits, clamp };
})();
