# Northline Retail Catalog

A responsive, locally runnable storefront catalog built with semantic HTML, CSS, vanilla JavaScript, and a JSON product feed. The interface preserves the supplied sample product names and values, renders duplicate product IDs as independent records, and provides search, category filtering, sorting, loading/error/empty states, and accessible keyboard controls.

## Technologies

- HTML5 and CSS3 (responsive layouts; no framework or external image assets)
- Vanilla JavaScript (ES6+)
- JSON for the catalog input; CSV for the preserved source and validation evidence
- Node.js built-in `assert` and `fs` modules for the validation script; no npm packages

## Project structure

```text
retail-responsive-catalog/
├── index.html
├── styles.css
├── app.js
├── catalog-core.js
├── products.json
├── mock-input-original.json
├── practice-data-original.csv
├── data-dictionary.csv
├── validation-template.csv
├── validation-results.csv
├── README.md
├── ASSUMPTIONS.md
├── tests/
│   └── validate.js
└── evidence/
    ├── validation-log.txt
    ├── browser-checks.txt
    ├── desktop-screenshot.png
    └── mobile-screenshot.png
```

`mock-input-original.json` and `practice-data-original.csv` are unchanged copies of the supplied inputs. `products.json` is the working catalog JSON, copied from the supplied Mock Input JSON. The CSV and JSON source records were compared by the test script.

## Setup and run locally

1. Install Python 3 (for the static local server) and Node.js 18+ (for tests); there are no project dependencies to install.
2. From the project folder run:

   ```sh
   py -m http.server 8000
   ```

   On systems where `py` is unavailable, use `python -m http.server 8000`.
3. Open <http://localhost:8000> in a browser. Do not open `index.html` directly as a `file://` URL: browsers restrict fetching the JSON file from local pages.
4. Run the tests from the project folder:

   ```sh
   node tests/validate.js
   ```

The test command checks the working JSON against the original CSV and writes fresh results to `validation-results.csv` and `evidence/validation-log.txt`.

## Input and output

`products.json` is a JSON array with 24 records and exactly these source fields: `product_id`, `name`, `category`, `price`, and `stock`. The catalog reads it at page load, validates each record, and renders every valid input record individually. The interface supports case-insensitive search by product name, category, or ID; category filters; and stable sorting by price or stock in either direction.

Prices are shown as numeric values followed by “price units”. A zero stock value is labeled “Out of Stock”; positive quantities are displayed with their count. Product art is generated with CSS and is decorative, not a depiction of a particular item.

## Validation methodology and results

The dependency-free executable checks cover:

- **T01 — Normal input:** 24 records load, all five source values match between CSV and JSON, repeated IDs remain distinct, and search/category/sort behavior is checked.
- **T02 — Empty or missing input:** an empty array produces an empty state; a simulated HTTP 404 returns a clear error without products.
- **T03 — Constraint violation:** records with negative price or negative stock are excluded and each produces a field-specific validation error.

See `validation-results.csv` for expected and observed outcomes and `evidence/validation-log.txt` for the latest executed run. `evidence/browser-checks.txt` records the separately executed browser checks; the desktop and mobile PNGs are real screenshots from the running local app. A result is recorded as passed only after the corresponding assertions execute successfully.

## Assumptions and decisions

See [ASSUMPTIONS.md](./ASSUMPTIONS.md) for the treatment of duplicate IDs, currency, sample names, stock constraints, missing imagery, and invalid records. No separate validation-template source file was included in the supplied files; `validation-template.csv` is an assessment-aligned template created for this project, not a claimed original.

## Known limitations

- The storefront is a catalog only: there is no cart, checkout, inventory service, or product detail backend in the supplied requirements/data.
- Images are CSS-generated abstract placeholders because no licensed product images were supplied.
- Product wording and identifiers remain the generic source values (`Sample A`, `Sample B`, `Sample C`, and `PRODUCT-###`).
- The interface needs a local HTTP server to fetch JSON; the project does not use a remote backend.
