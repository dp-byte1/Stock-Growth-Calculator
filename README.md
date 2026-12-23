# Stock Growth Calculator

Type a company name and see how much its sales must grow each year to give you the return you want. It counts the share price only, not dividends.

The answer is drawn as a map. Left to right is sales growth. Bottom to top is EBITDA margin. Drag the dot to the future you believe in, and it shows the yearly return you would earn. In the blue, you earn the return you want or more.

**[Open it in your browser](https://dp-byte1.github.io/stock-growth-calculator/)**. No login needed.

![The map, with Laser Technologies as the example](docs/screenshot.png)

## What it does

- Finds 20 built-in companies by name or ticker, with a source for the figures
- Works out the growth a company needs at a given price, margin and exit multiple
- Estimates a price range when the filing leaves the price blank
- Shows what profit would be if the margin went back to an earlier year
- Compares reported profit with cash from operations
- Lets you enter your own company, save it to a file, or share it as a link

## Use it

Type a company name, or pick one from the list. If it is not there, type in its numbers. You can also download the repo and open `index.html`. There is nothing to install, and your numbers stay in your browser. A shared link carries the numbers inside the link itself.

Use the same unit for money and shares, such as crore for both. Money divided by shares then gives a price per share.

## The maths

| Step | How |
|---|---|
| Sales at exit | Latest sales × (1 + growth) ^ years held |
| Profit at exit | Sales × (EBITDA margin − interest and depreciation as % of sales) × (1 − tax) |
| Share worth at exit | Profit × exit multiple ÷ all shares after the issue |
| Yearly return | (Share worth ÷ price) ^ (1 ÷ years held) − 1 |

If there is no price yet:

- **Low:** money needed for the named uses ÷ new shares
- **High:** the same money, plus general purposes and issue costs, ÷ new shares

The maths sits on its own in `src/model.js`. To run its tests, use `node --test` (Node 18 or later).

## The built-in companies

Laser Technologies, Adobe, Alphabet, Amazon, Apple, Chipotle, Coca-Cola, Costco, Dr. Reddy's, Home Depot, Infosys, Meta, Microsoft, Netflix, Nvidia, Palantir, PepsiCo, Starbucks, Walmart and Wipro. All were last checked on 23 December 2026.

- **Listed companies:** yearly figures come from annual reports filed with the US Securities and Exchange Commission. Each company on the page links to its filing. Starting prices are from [Stock Analysis](https://stockanalysis.com/) on 23 December 2026, and they get old. The return starts at 12% and the exit multiple at the price-to-profit multiple on that day, kept between 10 and 25.
- **EBITDA** is operating profit plus depreciation and amortisation from the cash flow statement.
- **Income from outside the main business:** where it is large, the map leaves it out. The page says so for each company this affects.

To add a company, add an entry to `src/companies.js` and run the tests. They check that the figures are complete and that the profit follows from the EBITDA.

### Laser Technologies

It filed a draft prospectus for NSE Emerge on 30 September 2026. Its profit went from ₹3.8 crore to ₹12.6 crore in two years, while sales grew 1.7% a year.

The filing leaves the price blank. The named uses are ₹47.2 crore and the issue is up to 1.07 crore shares, so the range is about ₹44 to ₹57. The page starts near the middle, at ₹51. At that price, if the FY26 margin holds and shares trade at 15 times profit in three years, sales have to grow about 19% a year to earn 25%.

The 15% for general purposes is the cap in the filing. The 7% for issue costs, the 15 times exit multiple and the 25% target are my assumptions. The figures were read through [newboard's page-referenced study](https://newboard.in/sme-ipo/laser-technologies), and the main ones were checked against the company's own filing release.

## What it cannot tell you

- It is a first look, not a full valuation.
- It uses one growth rate and one margin for the whole period.
- It ignores dividends and later share issues.
- It treats interest and depreciation as a fixed share of sales, so it does not show the effect of repaying loans with the issue money.
- It cannot tell you if the accounts are right.

This is not investment advice.

## How it was made

I come from finance, not software. I built this with Claude.

## Licence

Code: MIT. Fonts: [Inter](https://github.com/rsms/inter) and [Darker Grotesque](https://github.com/bettergui/DarkerGrotesque), both under the SIL Open Font License. Their licences are in `fonts/`.
