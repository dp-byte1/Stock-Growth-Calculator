// Finds a built-in company by name or ticker. No account, server or internet lookup is needed.
(function () {
  const $ = (id) => document.getElementById(id), LIST = window.COMPANIES;
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const names = (c) => [c.name, ...c.also].map(plain);

  // Best match first: starts with what was typed, then contains it.
  function find(text) {
    const t = plain(text); if (!t) return LIST;
    const rank = (c) => (names(c).some((n) => n === t) ? 0 : names(c).some((n) => n.startsWith(t)) ? 1 : t.length > 2 && names(c).some((n) => n.includes(t) || (n.length > 3 && t.startsWith(n))) ? 2 : 9);
    return LIST.map((c) => [rank(c), c]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
  }
  // The built-in company these numbers belong to, if nobody has changed them.
  const same = (c) => LIST.find((x) => x.name === c.name && x.shares === c.shares && x.newShares === c.newShares && JSON.stringify(x.years) === JSON.stringify(c.years.map(({ label, sales, ebitda, profit, cash }) => ({ label, sales, ebitda, profit, cash }))));
  const item = (...kids) => { const li = document.createElement('li'); li.append(...kids); return li; };
  const bold = (t) => Object.assign(document.createElement('b'), { textContent: t });
  const link = (t, href) => Object.assign(document.createElement('a'), { textContent: t, href, target: '_blank', rel: 'noopener' });
  let now;

  function buttons(list) {
    $('opts').replaceChildren(...list.map((c) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: c.name }); b.setAttribute('aria-pressed', String(c === now)); b.onclick = () => choose(c); return b; }));
  }
  function sync(c) {
    now = same(c); $('found').hidden = !now; $('opts').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === now?.name)));
    if (!now) return;
    $('src').replaceChildren(item(bold('Sales, EBITDA, profit and cash: '), link(...now.source)), item(bold('Starting price: '), `${now.symbol}${now.price}, `, now.priceUrl ? link(now.priceNote, now.priceUrl) : now.priceNote), item(bold('Last checked: '), window.CHECKED));
    $('chk').replaceChildren(...['EBITDA here is operating profit plus depreciation and amortisation.', ...now.notes].map((t) => item(t)));
  }
  function choose(c) { $('q').value = c.name; $('lst').textContent = ''; window.App.load(c); buttons(LIST); }
  function missing(text) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pill', textContent: `Type in the numbers for ${text}` });
    b.onclick = () => { window.App.load({ ...window.BLANK, name: text }); $('lst').textContent = ''; buttons(LIST); $('own').scrollIntoView(); $('years').querySelector('input').focus({ preventScroll: true }); };
    $('lst').textContent = `${text} is not in the list yet.`; $('opts').replaceChildren(b);
  }

  $('q').addEventListener('input', () => { const t = $('q').value.trim(), hit = find(t); if (hit.length) { $('lst').textContent = ''; buttons(hit); } else missing(t); });
  $('q').addEventListener('focus', () => $('q').select());
  $('look').addEventListener('submit', (e) => { e.preventDefault(); const t = $('q').value.trim(), hit = find(t); if (!t) $('lst').textContent = 'Type a name, or pick one below.'; else if (hit.length) choose(hit[0]); else missing(t); });
  buttons(LIST); window.Picker = { sync, find };
})();
