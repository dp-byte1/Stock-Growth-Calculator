(function () {
  const M = window.Model, C = window.Chart, $ = (id) => document.getElementById(id), KEY = 'stock-growth-calculator';
  const phone = matchMedia('(max-width:600px)');
  let c, s, L;

  const minus = (x, text) => (x < 0 ? '−' : '') + text;
  const pct = (x, d = 0) => minus(+(x * 100).toFixed(d), Math.abs(x * 100).toFixed(d) + '%');
  // Crore and lakh use Indian commas. Everything else uses the usual ones.
  const place = () => (/crore|lakh/i.test(c.unit) ? 'en-IN' : 'en-US');
  const num = (x) => { const a = Math.abs(x); return a.toLocaleString(place(), { maximumFractionDigits: a < 100 ? 1 : 0 }); };
  const money = (x) => minus(x, `${c.symbol}${num(x)}${c.unit ? ' ' + c.unit : ''}`);
  const each = (x) => c.symbol + x.toLocaleString(place(), { maximumFractionDigits: 2 });
  const about = (x) => each(x < 10 ? Math.round(x * 100) / 100 : Math.round(x));
  const copy = (o) => JSON.parse(JSON.stringify(o));

  // Start values for the dot and sliders.
  function view(from) {
    const y = M.last(c), r = c.uses > 0 && c.newShares > 0 ? M.priceRange(c) : null;
    const fair = Math.max(0.01, M.profitOn(c, y.sales, y.ebitda / y.sales) * c.exitPE / M.totalShares(c));
    const price = from?.price || c.price || (r ? r.mid : fair);
    const real = from?.price || c.price;
    const round = (p) => (real ? Math.round(p * 100) / 100 : p >= 10 ? Math.round(p) : Math.round(p * 100) / 100);
    s = { g: M.pastGrowth(c), m: y.ebitda / y.sales, target: c.target || 0.25, ...from, price: round(price) };
    const step = s.price % 1 ? (s.price >= 100 ? 0.05 : 0.01) : s.price >= 10 ? 1 : 0.01, top = Math.max(s.price, r ? r.high : 0, fair) * 2.2, low = Math.min(s.price, r ? r.low : s.price) * 0.5;
    Object.assign($('price'), { min: Math.max(step, step === 1 ? Math.floor(low) : +low.toFixed(2)), max: Math.ceil(top), step });
    L = C.limits(c, r ? r.mid : s.price);
    s.g = C.clamp(s.g, L.x0, L.x1); s.m = C.clamp(s.m, L.y0, L.y1);
  }

  function load(data, from) { c = copy(data); fill(); check(from); window.Picker?.sync(c); }

  function check(from) {
    const bad = M.problem(c);
    $('live').hidden = $('checks').hidden = !!bad; $('empty').hidden = $('err').hidden = !bad;
    $('empty').textContent = 'Fill in the numbers below and the map will appear here.'; $('err').textContent = bad || '';
    if (bad) { $('h1').textContent = 'What do you have to believe?'; $('h1b').textContent = ''; $('cashsec').hidden = true; return; }
    view(from); tables(); draw();
  }

  function draw() {
    $('map').innerHTML = C.draw(c, s, L, phone.matches);
    const r = M.yearlyReturn(c, s.g, s.m, s.price), v = M.valueAtExit(c, s.g, s.m), n = M.growthNeeded(c, s.m, s.price, s.target);
    const want = pct(s.target), back = each(1) + ' becomes ' + c.symbol + (v / s.price).toFixed(2), yrs = c.hold === 1 ? 'one year' : `${c.hold} years`;
    $('ret').textContent = r <= -1 ? 'All lost' : pct(r); $('retu').hidden = r <= -1;
    $('o-g').textContent = pct(s.g, 1); $('o-m').textContent = pct(s.m, 1);
    $('o-s').textContent = money(M.salesIn(c, s.g)); $('o-n').textContent = money(M.profitAtExit(c, s.g, s.m)); $('o-v').textContent = about(v);
    $('say').textContent = n === null ? `No growth rate earns ${want} at this margin.` : r >= s.target - 0.0005 ? `This clears your ${want}. ${back} in ${yrs}.`
      : `${back} in ${yrs}. To earn ${want} at this margin, sales must grow ${pct(n)} a year.`;
    const who = c.name || 'This company', past = M.pastGrowth(c);
    $('h1').textContent = n === null || n > 1 ? `${who} cannot grow fast enough at this margin.` : n < 0 ? `${who} can shrink ${pct(-n)} a year and still pay.` : `${who} has to grow ${pct(n)} a year for a ${want} return.`;
    $('h1b').textContent = past < 0 ? `It has been shrinking ${pct(-past, 1)}.` : `It has been growing ${pct(past, 1)}.`;
    const x = M.priceToProfit(c, s.price);
    $('o-price').textContent = M.last(c).profit > 0 ? `${each(s.price)} is ${x.before.toFixed(1)} times profit${c.newShares ? `, ${x.after.toFixed(1)} after new shares` : ''}` : each(s.price);
    $('o-exitPE').textContent = `${c.exitPE} times profit`; $('o-target').textContent = `${want} a year`;
    slide('price', s.price); slide('exitPE', c.exitPE); slide('target', s.target * 100);
    rows(); keep();
  }
  function slide(id, v) { const e = $(id); e.value = v; e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); }

  const row = (cells) => { const tr = document.createElement('tr'); cells.forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); }); return tr; };
  function rows() {
    const y = M.last(c);
    $('slip').replaceChildren(...c.years.slice().reverse().map((p) => {
      const m = p.ebitda / p.sales, n = M.profitOn(c, y.sales, m);
      return row([`Same as ${p.label}`, pct(m, 1), money(n), n > 0 ? (s.price * c.shares / n).toFixed(1) : 'No profit']);
    }));
  }
  function tables() {
    const ys = c.years, ok = ys.every((y) => Number.isFinite(y.cash) && Number.isFinite(y.profit)); $('cashsec').hidden = !ok; if (!ok) return;
    const add = (k) => ys.reduce((t, y) => t + y[k], 0), p = add('profit'), q = add('cash');
    $('cashsay').textContent = `Over ${ys.length} years it reported ${money(p)} of profit. Operations ${q < 0 ? `used ${money(-q)}` : `brought in ${money(q)}`} of cash.`;
    $('cash').replaceChildren(...ys.map((y) => row([y.label, money(y.profit), money(y.cash)])));
  }

  // The form
  const FIELDS = [['label', 'Year', 'e.g. FY26'], ['sales', 'Sales'], ['ebitda', 'EBITDA'], ['profit', 'Profit after tax'], ['cash', 'Cash from operations']];
  const show = (v, p) => (Number.isFinite(v) ? String(+(p ? v * 100 : v).toFixed(4)) : v ?? '');
  const parse = (t) => { const v = t.replace(/[,\s%]/g, '').replace('−', '-'); return v === '' || !Number.isFinite(+v) ? undefined : +v; };
  function fill() {
    document.querySelectorAll('[data-k]').forEach((e) => { e.value = show(c[e.dataset.k], 'pct' in e.dataset); });
    $('years').replaceChildren(...FIELDS.flatMap(([k, name]) => [Object.assign(document.createElement('span'), { textContent: name }),
      ...c.years.map((y, i) => { const e = document.createElement('input'); e.value = show(y[k]); e.dataset.y = i; e.dataset.f = k; e.setAttribute('aria-label', `${name}, year ${i + 1}`); if (k !== 'label') e.inputMode = 'decimal'; else e.maxLength = 10; return e; })]));
    $('years').style.gridTemplateColumns = `minmax(0,1.25fr) repeat(${c.years.length},minmax(0,1fr))`;
  }
  $('form').addEventListener('input', (e) => {
    const d = e.target.dataset, text = e.target.value;
    if (d.y) c.years[d.y][d.f] = d.f === 'label' ? text : parse(text);
    else if (['name', 'symbol', 'unit'].includes(d.k)) c[d.k] = text;
    else { const v = parse(text); c[d.k] = 'pct' in d && v !== undefined ? v / 100 : v; delete c.price; }
    if (c.newShares === undefined) c.newShares = 0;
    check(); if (M.problem(c)) keep(); window.Picker?.sync(c);
  });
  $('form').addEventListener('submit', (e) => e.preventDefault());

  // Data from a file or link is untrusted, so keep only known fields of the right type.
  function clean(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.years) || o.years.length < 2 || o.years.length > 6) throw new Error('wrong shape');
    const n = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined), t = (v, k) => (typeof v === 'string' ? v.slice(0, k) : '');
    const out = { name: t(o.name, 60), symbol: t(o.symbol, 4), unit: t(o.unit, 12), years: o.years.map((y) => ({ label: t(y?.label, 10), sales: n(y?.sales), ebitda: n(y?.ebitda), profit: n(y?.profit), cash: n(y?.cash) })) };
    for (const k of ['shares', 'newShares', 'uses', 'general', 'costs', 'below', 'tax', 'hold', 'exitPE', 'price', 'target']) out[k] = n(o[k]);
    return out;
  }
  const cleanView = (v) => (v && ['g', 'm', 'price', 'target'].every((k) => Number.isFinite(v[k])) && v.price > 0 && v.target > 0 ? { g: v.g, m: v.m, price: v.price, target: v.target } : undefined);
  const pack = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ c, s }))));
  const unpack = (t) => { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), (x) => x.charCodeAt(0)))); return [clean(o.c), cleanView(o.s)]; };
  const keep = () => { try { localStorage.setItem(KEY, pack()); } catch (e) { /* private window */ } };
  const say = (t) => { $('ok').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { $('ok').textContent = ''; }, 6000); };

  $('blank').onclick = () => { load(window.BLANK); keep(); $('f-name').focus(); };
  $('save').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...c, price: s?.price }, null, 2)], { type: 'application/json' }));
    a.download = (c.name || 'company').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('open').onclick = () => $('file').click();
  $('file').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { load(clean(JSON.parse(await f.text()))); say('Opened'); } catch (x) { say('That file does not hold company numbers. Use one saved from this page.'); } };
  $('link').onclick = async () => { const u = location.href.split('#')[0] + '#' + encodeURIComponent(pack()); try { await navigator.clipboard.writeText(u); say('Link copied'); } catch (e) { location.hash = encodeURIComponent(pack()); say('Copy the link from the address bar'); } };

  // The map
  const map = $('map'); let drag = false;
  const move = (e) => { const p = C.read(e, map.firstElementChild, L); s.g = Math.round(p.g * 1000) / 1000; s.m = Math.round(p.m * 1000) / 1000; draw(); };
  map.addEventListener('touchstart', (e) => { if (e.target.closest('.dot')) e.preventDefault(); }, { passive: false });
  map.addEventListener('pointerdown', (e) => {
    const mouse = e.pointerType === 'mouse'; if (!mouse && !e.target.closest('.dot')) return;
    drag = true; map.setPointerCapture(e.pointerId); e.preventDefault(); map.focus({ preventScroll: true }); if (mouse) move(e);
  });
  map.addEventListener('pointermove', (e) => { if (drag) move(e); });
  for (const k of ['pointerup', 'pointercancel']) map.addEventListener(k, () => { setTimeout(() => { drag = false; }); });
  map.addEventListener('click', (e) => { if (!drag && e.pointerType !== 'mouse' && e.clientX) move(e); });
  map.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, 0.005], ArrowDown: [0, -0.005] }[e.key]; if (!d) return;
    e.preventDefault(); s.g = C.clamp(+(s.g + d[0]).toFixed(4), L.x0, L.x1); s.m = C.clamp(+(s.m + d[1]).toFixed(4), L.y0, L.y1); draw();
  });
  $('price').oninput = (e) => { s.price = +e.target.value; draw(); };
  $('exitPE').oninput = (e) => { c.exitPE = +e.target.value; draw(); };
  $('target').oninput = (e) => { s.target = e.target.value / 100; draw(); };
  phone.onchange = () => { if (!M.problem(c)) draw(); };

  function start() {
    if (location.hash.length > 1) try { return load(...unpack(decodeURIComponent(location.hash.slice(1)))); } catch (e) { say('That link is incomplete, so this is the example.'); }
    try { const k = localStorage.getItem(KEY); if (k && !location.hash) return load(...unpack(k)); } catch (e) { /* start fresh */ }
    load(window.COMPANIES[0]);
  }
  window.App = { load: (data) => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); load(data); } };
  addEventListener('hashchange', start); start();
})();
