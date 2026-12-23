// The maths. No page code in here, so it can be tested on its own.
// Money and shares must use the same unit (crore and crore, or million and million).
// Then money divided by shares is a price per share.
(function (root, make) {
  const m = make();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.Model = m;
})(typeof self !== 'undefined' ? self : this, function () {
  const last = (c) => c.years[c.years.length - 1];

  // Price range when the filing leaves the price blank.
  // Low: only the uses the filing names. High: adds general purposes and issue costs.
  function priceRange({ uses, newShares, general, costs }) {
    const low = uses / newShares;
    const high = uses / (1 - general - costs) / newShares;
    return { low, high, mid: (low + high) / 2 };
  }

  const totalShares = (c) => c.shares + c.newShares;

  // Average growth a year from the first year given to the last.
  function pastGrowth(c) {
    const n = c.years.length - 1;
    return n < 1 ? 0 : Math.pow(last(c).sales / c.years[0].sales, 1 / n) - 1;
  }

  const salesIn = (c, g) => last(c).sales * Math.pow(1 + g, c.hold);

  // Profit after interest, depreciation and tax. A loss is not taxed.
  function profitOn(c, sales, margin) {
    const before = sales * (margin - c.below);
    return before > 0 ? before * (1 - c.tax) : before;
  }

  const profitAtExit = (c, g, margin) => profitOn(c, salesIn(c, g), margin);

  const valueAtExit = (c, g, margin) =>
    Math.max(0, profitAtExit(c, g, margin)) * c.exitPE / totalShares(c);

  // Yearly return. -1 means everything is lost.
  function yearlyReturn(c, g, margin, price) {
    const v = valueAtExit(c, g, margin);
    return v > 0 ? Math.pow(v / price, 1 / c.hold) - 1 : -1;
  }

  // Sales growth needed to earn r at this margin. null if no growth rate can do it.
  function growthNeeded(c, margin, price, r) {
    const perUnit = (margin - c.below) * (1 - c.tax) * c.exitPE / totalShares(c);
    if (perUnit <= 0) return null;
    return Math.pow(price * Math.pow(1 + r, c.hold) / (last(c).sales * perUnit), 1 / c.hold) - 1;
  }

  // EBITDA margin needed to earn r at this growth. This draws the lines on the map.
  function marginNeeded(c, g, price, r) {
    return c.below + price * Math.pow(1 + r, c.hold) * totalShares(c) /
      (c.exitPE * salesIn(c, g) * (1 - c.tax));
  }

  // Price as a multiple of last year's profit, before and after the new shares.
  const priceToProfit = (c, price) => ({
    before: price * c.shares / last(c).profit,
    after: price * totalShares(c) / last(c).profit,
  });

  // First problem with the inputs, in plain words, or null.
  function problem(c) {
    if (!c || !Array.isArray(c.years) || c.years.length < 2) return 'Add at least two years of numbers.';
    for (const y of c.years) {
      if (!(y.sales > 0)) return `Sales for ${y.label || 'each year'} must be more than zero.`;
      if (!Number.isFinite(y.ebitda)) return `Add EBITDA for ${y.label || 'each year'}.`;
    }
    if (!Number.isFinite(last(c).profit)) return 'Add profit after tax for the latest year.';
    if (!(c.shares > 0)) return 'Shares before the issue must be more than zero.';
    if (!(c.newShares >= 0)) return 'New shares cannot be negative.';
    if (!(c.hold >= 1 && c.hold <= 10)) return 'Years held must be between 1 and 10.';
    if (!(c.tax >= 0 && c.tax < 1)) return 'Tax must be between 0% and 99%.';
    if (!Number.isFinite(c.below)) return 'Add interest and depreciation as a share of sales.';
    if (!(c.exitPE > 0)) return 'The exit multiple must be more than zero.';
    if (!(c.general + c.costs < 1)) return 'General purposes and issue costs must add up to less than 100%.';
    return null;
  }

  return { last, priceRange, totalShares, pastGrowth, salesIn, profitOn, profitAtExit, valueAtExit,
    yearlyReturn, growthNeeded, marginNeeded, priceToProfit, problem };
});
