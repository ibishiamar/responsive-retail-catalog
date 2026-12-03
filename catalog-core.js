(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CatalogCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function validateProducts(input) {
    if (!Array.isArray(input)) {
      return {
        status: "error",
        products: [],
        errors: ["Product data must be a JSON array."]
      };
    }

    if (input.length === 0) {
      return { status: "empty", products: [], errors: [] };
    }

    const products = [];
    const errors = [];

    input.forEach(function (product, index) {
      const recordErrors = [];
      const label = "Record " + (index + 1);

      if (!product || typeof product !== "object" || Array.isArray(product)) {
        errors.push(label + " must be a product object.");
        return;
      }

      ["product_id", "name", "category"].forEach(function (field) {
        if (typeof product[field] !== "string" || product[field].trim() === "") {
          recordErrors.push(field + " must be a non-empty string.");
        }
      });

      if (typeof product.price !== "number" || !Number.isFinite(product.price) || product.price < 0) {
        recordErrors.push("price must be a finite number greater than or equal to 0.");
      }

      if (!Number.isInteger(product.stock) || product.stock < 0) {
        recordErrors.push("stock must be a non-negative integer.");
      }

      if (recordErrors.length > 0) {
        errors.push(label + " (" + (product.product_id || "no product ID") + "): " + recordErrors.join(" "));
        return;
      }

      products.push({
        product_id: product.product_id,
        name: product.name,
        category: product.category,
        price: product.price,
        stock: product.stock
      });
    });

    return {
      status: products.length > 0 ? "ready" : "error",
      products: products,
      errors: errors
    };
  }

  async function loadProducts(fetcher, url) {
    try {
      const response = await fetcher(url);
      if (!response.ok) {
        return {
          status: "error",
          products: [],
          errors: ["Could not load product data (HTTP " + response.status + ")."]
        };
      }

      return validateProducts(await response.json());
    } catch (error) {
      return {
        status: "error",
        products: [],
        errors: ["Could not load product data: " + error.message]
      };
    }
  }

  function filterAndSortProducts(products, options) {
    const settings = options || {};
    const query = (settings.query || "").trim().toLowerCase();
    const category = settings.category || "all";
    const sort = settings.sort || "featured";

    const result = products.filter(function (product) {
      const matchesQuery = !query || [
        product.name,
        product.category,
        product.product_id
      ].some(function (value) {
        return value.toLowerCase().includes(query);
      });
      return matchesQuery && (category === "all" || product.category === category);
    }).map(function (product, index) {
      return { product: product, index: index };
    });

    const comparators = {
      "price-asc": function (a, b) { return a.price - b.price; },
      "price-desc": function (a, b) { return b.price - a.price; },
      "stock-asc": function (a, b) { return a.stock - b.stock; },
      "stock-desc": function (a, b) { return b.stock - a.stock; }
    };

    if (comparators[sort]) {
      result.sort(function (a, b) {
        return comparators[sort](a.product, b.product) || a.index - b.index;
      });
    }

    return result.map(function (entry) { return entry.product; });
  }

  return {
    validateProducts: validateProducts,
    loadProducts: loadProducts,
    filterAndSortProducts: filterAndSortProducts
  };
});
