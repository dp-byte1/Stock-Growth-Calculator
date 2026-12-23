// Laser Technologies Limited, from its draft prospectus dated 30 September 2026.
// Money in ₹ crore, shares in crore. The filing leaves the price blank.
window.EXAMPLE = {
  name: 'Laser Technologies', symbol: '₹', unit: 'crore',
  years: [
    { label: 'FY24', sales: 174.9, ebitda: 5.8, profit: 3.8, cash: -0.2 },
    { label: 'FY25', sales: 176.4, ebitda: 13.4, profit: 9.0, cash: -8.6 },
    { label: 'FY26', sales: 180.8, ebitda: 19.65, profit: 12.6, cash: 3.6 },
  ],
  shares: 2.13, newShares: 1.07, uses: 47.2, general: 0.15, costs: 0.07,
  below: 0.015, tax: 0.254, hold: 3, exitPE: 15,
  price: 51, // halfway between about 44 and 57, rounded
};
window.BLANK = {
  name: '', symbol: '₹', unit: 'crore',
  years: [{ label: 'Year 1' }, { label: 'Year 2' }, { label: 'Year 3' }],
  general: 0.15, costs: 0.07, below: 0.02, tax: 0.25, hold: 3, exitPE: 15,
};
