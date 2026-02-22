# Multi-Family Investment Calculator

A single-page HTML app to compare multi-family properties, run investment metrics (NOI, cash flow, cap rate, cash-on-cash return), and explore sensitivities to mortgage rate, rent, taxes, insurance, and expenses.

## How to view it (HTML)

**Option 1 — Open directly in the browser (easiest)**  
- Double-click `index.html`, or  
- Drag `index.html` into Chrome, Firefox, or Safari, or  
- From the project folder: `open index.html` (macOS)

No server or build step required. All data and logic run in the browser.

**Option 2 — Local server (if you use CSV file import)**  
Some browsers restrict file access when the page is opened as `file://`. If the CSV file picker doesn’t work:

```bash
alk
# then open http://localhost:3000
```

Or with Python:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Adding new units you find online

1. Open the **Properties** tab.
2. Fill in **Add property**:
   - **Address** — street, city, state, zip
   - **Zip** — for filtering
   - **Units** — number of units
   - **Bed** / **Bath** — total bedrooms/bathrooms (optional)
   - **Price / Zillow** — list or purchase price (e.g. `1,500,000`)
   - **Rent per unit** — monthly rent per unit (e.g. `2,500`)
   - **Notes** — e.g. “3 parking spaces”
3. Click **Add property**. The new row appears in the table with NOI, cash flow, cap rate, and COC computed using the same assumptions as the Calculator tab.
4. Click **Load** on any row to send that property’s price and rent into the **Calculator** so you can tweak assumptions or run **Sensitivity**.

## Importing your property list (CSV)

Use the file input on the **Properties** tab. CSV should have columns (order can vary):  
`address` (or first column), `location` (zip), `unit`, `bed`, `bath`, `zillow`, `Avg unit rent`, `note`.  
Same format as your “Multi Family - multi.csv” export. Zip `4103` is normalized to `94103`.

## Tabs

- **Calculator** — Purchase price, down %, rate, term, rent, expenses. Shows monthly mortgage, NOI, cash flow, cap rate, COC, DSCR.
- **Properties** — Table of properties (default list + any you add or import). Sort by clicking column headers (if we add that) or use Load to compare one at a time in the Calculator.
- **Sensitivity** — Pick a variable (e.g. mortgage rate), set min/max/steps, click Run. Table and bar chart show how NOI, cash flow, and COC change.

## Files

- `index.html` — UI and inline script (calculator, properties table, sensitivity).
- `model.js` — Calculations: `pmt`, `calculate`, `sensitivity`, `parseNum`.
- `data/properties.csv` — Optional: drop your CSV here and load via file input or link from the app.
