# Assumptions and data handling

- **Duplicate product IDs:** IDs are not treated as unique keys. Each array record renders as its own card, and filtering, counting, and sorting operate on records without deduplicating them.
- **Currency:** The source contains no currency or locale. Prices are displayed as the original numeric value and the neutral text “price units”; no currency symbol or conversion is added.
- **Synthetic product names:** `Sample A`, `Sample B`, and `Sample C` are the source values. They are retained without replacement or added product-specific claims.
- **Stock validation:** Stock must be a non-negative integer. A value of `0` is displayed as “Out of Stock”; positive values show their supplied quantity.
- **Price validation:** Price must be a finite number greater than or equal to zero. Values are not clamped, rounded, or otherwise corrected.
- **Missing images and licensing:** No licensed product photography was supplied. CSS-generated abstract forms provide a consistent visual placeholder and use no external image URLs.
- **Invalid data:** Each invalid record is excluded from product cards and produces an explicit validation message identifying the input record and invalid field. Other valid records remain visible when a dataset contains a mixture of valid and invalid records. A malformed dataset, failed request, or dataset with no valid records produces an error state. An empty array gets a distinct empty-data state and never displays fabricated products.
- **Missing source template:** The supplied files included the task brief, learning guide, submission checklist, Mock Input JSON, and practice CSV; no separate validation-template file was present. The included `validation-template.csv` is generated from the task's stated T01–T03 requirements.
