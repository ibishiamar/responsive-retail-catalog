"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const CatalogCore = require("../catalog-core.js");

const root = path.resolve(__dirname, "..");
const results = [];

function parseSourceCsv(contents) {
  const lines = contents.trim().split(/\r?\n/);
  const headers = lines[0].split(",");
  return lines.slice(1).map(function (line) {
    const values = line.split(",");
    const record = {};
    headers.forEach(function (header, index) {
      record[header] = values[index];
    });
    record.price = Number(record.price);
    record.stock = Number(record.stock);
    return record;
  });
}

async function runCase(id, input, expected, test) {
  try {
    const observed = await test();
    results.push({ case_id: id, input: input, expected: expected, observed: observed, result: "PASS" });
    console.log("PASS " + id + " — " + observed);
  } catch (error) {
    results.push({ case_id: id, input: input, expected: expected, observed: error.message, result: "FAIL" });
    console.error("FAIL " + id + " — " + error.message);
  }
}

function csvEscape(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function writeEvidence() {
  const header = ["case_id", "input", "expected", "observed", "result"];
  const rows = [header].concat(results.map(function (row) {
    return header.map(function (key) { return row[key]; });
  }));
  const csv = rows.map(function (row) { return row.map(csvEscape).join(","); }).join("\r\n") + "\r\n";
  fs.writeFileSync(path.join(root, "validation-results.csv"), csv, "utf8");

  const log = [
    "Northline catalog validation",
    "Executed: " + new Date().toISOString(),
    "Runner: node tests/validate.js",
    ""
  ].concat(results.map(function (row) {
    return row.result + " " + row.case_id + " — expected: " + row.expected + " | observed: " + row.observed;
  })).join("\n") + "\n";
  fs.writeFileSync(path.join(root, "evidence", "validation-log.txt"), log, "utf8");
}

async function main() {
  await runCase(
    "T01",
    "products.json and practice-data-original.csv (24 records)",
    "All 24 records and source values match; duplicates are retained; catalog search, filters, and sorting work",
    function () {
      const products = JSON.parse(fs.readFileSync(path.join(root, "products.json"), "utf8"));
      const source = parseSourceCsv(fs.readFileSync(path.join(root, "practice-data-original.csv"), "utf8"));
      const validation = CatalogCore.validateProducts(products);

      assert.equal(validation.status, "ready");
      assert.equal(validation.products.length, 24);
      assert.equal(validation.errors.length, 0);
      assert.deepEqual(validation.products, source);
      assert.equal(new Set(products.map(function (item) { return item.product_id; })).size, 8);
      assert.equal(CatalogCore.filterAndSortProducts(products, { query: "PRODUCT-001" }).length, 3);
      assert.equal(CatalogCore.filterAndSortProducts(products, { query: "accessories" }).length, 8);
      assert.equal(CatalogCore.filterAndSortProducts(products, { category: "Home" }).length, 2);

      const lowPrice = CatalogCore.filterAndSortProducts(products, { sort: "price-asc" });
      const highPrice = CatalogCore.filterAndSortProducts(products, { sort: "price-desc" });
      const lowStock = CatalogCore.filterAndSortProducts(products, { sort: "stock-asc" });
      const highStock = CatalogCore.filterAndSortProducts(products, { sort: "stock-desc" });
      assert.equal(lowPrice[0].price, 52);
      assert.equal(highPrice[0].price, 458);
      assert.equal(lowStock[0].stock, 0);
      assert.equal(highStock[0].stock, 29);
      assert.equal(CatalogCore.filterAndSortProducts(products, { query: "no such item" }).length, 0);
      return "24/24 records match CSV; 8 distinct IDs; duplicate, search, category, and sort assertions passed";
    }
  );

  await runCase(
    "T02",
    "Empty array and simulated missing data file (HTTP 404)",
    "Empty input has no products; missing file has a clear error and no products",
    async function () {
      const empty = CatalogCore.validateProducts([]);
      assert.equal(empty.status, "empty");
      assert.equal(empty.products.length, 0);

      const missing = await CatalogCore.loadProducts(async function () {
        return { ok: false, status: 404 };
      }, "missing-products.json");
      assert.equal(missing.status, "error");
      assert.equal(missing.products.length, 0);
      assert.match(missing.errors.join(" "), /HTTP 404/);
      return "Empty array returned empty state; HTTP 404 returned an explicit error and zero products";
    }
  );

  await runCase(
    "T03",
    "One negative-price record and one negative-stock record",
    "Both invalid records are excluded and field-specific validation errors are returned",
    function () {
      const result = CatalogCore.validateProducts([
        { product_id: "BAD-PRICE", name: "Sample A", category: "Office", price: -1, stock: 1 },
        { product_id: "BAD-STOCK", name: "Sample B", category: "Home", price: 2, stock: -1 },
        { product_id: "GOOD", name: "Sample C", category: "Home", price: 3, stock: 0 }
      ]);
      assert.equal(result.status, "ready");
      assert.equal(result.products.length, 1);
      assert.equal(result.products[0].product_id, "GOOD");
      assert.equal(result.errors.length, 2);
      assert.match(result.errors[0], /BAD-PRICE.*price must be a finite number greater than or equal to 0/);
      assert.match(result.errors[1], /BAD-STOCK.*stock must be a non-negative integer/);
      return "2 invalid records excluded with price/stock errors; 1 valid record retained";
    }
  );

  writeEvidence();
  const failures = results.filter(function (row) { return row.result === "FAIL"; }).length;
  console.log("Result: " + (results.length - failures) + "/" + results.length + " cases passed.");
  if (failures > 0) process.exitCode = 1;
}

main().catch(function (error) {
  console.error(error);
  process.exitCode = 1;
});
