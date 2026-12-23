const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
global.window = {};
require('../src/blank.js');
require('../src/companies.js');
const c = window.COMPANIES[0];
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);

test('price range comes from the money needed and the shares sold', () => {
  const p = M.priceRange(c);
  near(p.low, 44.1, 0.1); near(p.high, 56.6, 0.1); near(p.mid, 50.3, 0.1);
});
test('past growth is 1.7% a year', () => near(M.pastGrowth(c), 0.017, 0.0005));
test('the model gives back last year\'s reported profit', () =>
  near(M.profitOn(c, 180.8, 19.65 / 180.8), 12.6, 0.1));
test('at 51, repeating last year earns about 7% a year', () =>
  near(M.yearlyReturn(c, 0.017, 0.1087, 51), 0.07, 0.005));
test('at 51, a 25% return needs about 19% growth', () =>
  near(M.growthNeeded(c, 0.1087, 51, 0.25), 0.19, 0.003));
test('growth, margin and return agree with each other', () => {
  for (const price of [30, 51, 120]) for (const r of [0, 0.15, 0.4]) {
    const g = M.growthNeeded(c, 0.11, price, r);
    near(M.yearlyReturn(c, g, 0.11, price), r, 1e-9);
    near(M.marginNeeded(c, g, price, r), 0.11, 1e-9);
  }
});
test('no growth rate helps when margin is below fixed costs', () => {
  assert.equal(M.growthNeeded(c, 0.01, 51, 0.25), null);
  assert.equal(M.yearlyReturn(c, 0.2, 0.01, 51), -1);
});
test('losses are not taxed', () => assert.equal(M.profitOn({ below: 0.02, tax: 0.25 }, 100, 0.01), -1));
test('price multiples count the new shares', () => {
  const x = M.priceToProfit(c, 51); near(x.before, 8.6, 0.05); near(x.after, 13, 0.05);
});
test('bad inputs are explained', () => {
  assert.equal(M.problem(c), null);
  assert.match(M.problem(window.BLANK), /Sales for Year 1/);
  assert.match(M.problem({ ...c, shares: 0 }), /Shares before/);
  assert.match(M.problem({ ...c, general: 0.6, costs: 0.5 }), /less than 100%/);
});

test('every built-in company is complete and adds up', () => {
  const list = window.COMPANIES;
  assert.equal(new Set(list.map((x) => x.name)).size, list.length);
  for (const x of list) {
    const y = M.last(x);
    assert.equal(M.problem(x), null, x.name);
    assert.ok(x.price > 0 && x.priceNote && x.source[1].startsWith('https://'), x.name);
    assert.ok(x.years.every((v) => v.ebitda < v.sales && Number.isFinite(v.profit) && Number.isFinite(v.cash)), x.name);
    const gap = Math.abs(M.profitOn(x, y.sales, y.ebitda / y.sales) / y.profit - 1);
    assert.ok(gap < 0.02 || x.notes.some((n) => n.includes('outside the main business')), `${x.name} is off by ${gap}`);
  }
});
