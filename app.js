(function () {
  "use strict";

  const grid = document.getElementById("product-grid");
  const featuredGrid = document.getElementById("featured-grid");
  const searchInput = document.getElementById("search-input");
  const headerSearchInput = document.getElementById("header-search-input");
  const headerSearch = document.getElementById("header-search");
  const searchToggle = document.getElementById("search-toggle");
  const categoryFilter = document.getElementById("category-filter");
  const categoryList = document.getElementById("category-list");
  const sortOrder = document.getElementById("sort-order");
  const resultCount = document.getElementById("result-count");
  const totalLabel = document.getElementById("catalog-total-label");
  const statusMessage = document.getElementById("status-message");
  const primaryNav = document.getElementById("primary-nav");
  const menuToggle = document.getElementById("menu-toggle");
  const newsletterForm = document.getElementById("newsletter-form");
  const newsletterFeedback = document.getElementById("newsletter-feedback");
  let products = [];
  let dataReady = false;

  function setStatus(message, isError) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", Boolean(isError));
    statusMessage.hidden = !message;
  }

  function showEmptyState(title, message) {
    const state = document.createElement("div");
    state.className = "empty-state";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const detail = document.createElement("span");
    detail.textContent = message;
    state.append(heading, detail);
    grid.replaceChildren(state);
  }

  function makeProductCard(product, index, isFeatured) {
    const card = document.createElement("article");
    card.className = isFeatured ? "product-card featured-card" : "product-card";
    card.dataset.recordIndex = String(index);

    const art = document.createElement("div");
    art.className = "product-art";
    art.dataset.art = String(index % 4);
    art.setAttribute("aria-hidden", "true");
    const orbit = document.createElement("span");
    orbit.className = "object-orbit";
    const shape = document.createElement("span");
    shape.className = "object-shape";
    const label = document.createElement("span");
    label.className = "art-label";
    label.textContent = "NORTHLINE · OBJECTS";
    const number = document.createElement("span");
    number.className = "art-number";
    number.textContent = String(index + 1).padStart(2, "0");
    art.append(orbit, shape, label, number);

    const details = document.createElement("div");
    details.className = "product-details";
    const meta = document.createElement("div");
    meta.className = "product-meta";
    const id = document.createElement("span");
    id.className = "product-id";
    id.textContent = product.product_id;
    const category = document.createElement("span");
    category.className = "category-label";
    category.textContent = product.category;
    meta.append(id, category);

    const name = document.createElement("h3");
    name.className = "product-name";
    name.textContent = product.name;
    const bottom = document.createElement("div");
    bottom.className = "product-bottom";
    const price = document.createElement("span");
    price.className = "price";
    price.append(document.createTextNode(String(product.price) + " "));
    const priceUnit = document.createElement("small");
    priceUnit.textContent = "price units";
    price.append(priceUnit);

    const stock = document.createElement("span");
    const outOfStock = product.stock === 0;
    stock.className = outOfStock ? "stock out-of-stock" : "stock";
    stock.setAttribute("aria-label", outOfStock ? "Out of Stock" : product.stock + " in stock");
    const stockLabel = document.createElement("strong");
    stockLabel.textContent = outOfStock ? "Out of Stock" : product.stock + " in stock";
    stock.append(stockLabel);

    bottom.append(price, stock);
    details.append(meta, name, bottom);
    card.append(art, details);
    return card;
  }

  function renderFeatured() {
    const selection = products.slice(0, 3);
    featuredGrid.replaceChildren.apply(featuredGrid, selection.map(function (product) {
      return makeProductCard(product, products.indexOf(product), true);
    }));
    document.querySelector(".featured-section").hidden = selection.length === 0;
  }

  function updateCategoryButtons() {
    const selected = categoryFilter.value;
    categoryList.querySelectorAll(".category-tile").forEach(function (button) {
      const active = button.dataset.category === selected;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function render() {
    if (!dataReady) return;
    const shown = window.CatalogCore.filterAndSortProducts(products, {
      query: searchInput.value,
      category: categoryFilter.value,
      sort: sortOrder.value
    });
    resultCount.textContent = shown.length + (shown.length === 1 ? " item" : " items");
    updateCategoryButtons();
    if (shown.length === 0) {
      showEmptyState("Nothing found just yet.", "Try another search or choose a different category.");
      return;
    }
    grid.replaceChildren.apply(grid, shown.map(function (product) {
      return makeProductCard(product, products.indexOf(product), false);
    }));
  }

  function populateCategories() {
    const allCount = categoryList.querySelector(".category-all .category-count");
    allCount.textContent = String(products.length).padStart(2, "0");

    const categories = Array.from(new Set(products.map(function (product) { return product.category; })))
      .sort(function (a, b) { return a.localeCompare(b); });
    const fragment = document.createDocumentFragment();
    categories.forEach(function (value, index) {
      const count = products.filter(function (product) { return product.category === value; }).length;
      const button = document.createElement("button");
      button.className = "category-tile";
      button.type = "button";
      button.dataset.category = value;
      button.setAttribute("aria-pressed", "false");

      const number = document.createElement("span");
      number.className = "category-number";
      number.textContent = String(index + 1).padStart(2, "0");
      const name = document.createElement("span");
      name.className = "category-name";
      name.textContent = value;
      const quantity = document.createElement("span");
      quantity.className = "category-count";
      quantity.textContent = String(count).padStart(2, "0");
      const arrow = document.createElement("span");
      arrow.className = "category-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      button.append(number, name, quantity, arrow);
      fragment.append(button);

      const option = document.createElement("option");
      option.value = value;
      option.textContent = value + " (" + count + ")";
      categoryFilter.append(option);
    });
    categoryList.append(fragment);
  }

  function closeSearch() {
    headerSearch.hidden = true;
    searchToggle.setAttribute("aria-expanded", "false");
    searchToggle.setAttribute("aria-label", "Open search");
  }

  function closeMenu() {
    primaryNav.classList.remove("is-open");
    menuToggle.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
  }

  async function init() {
    const result = await window.CatalogCore.loadProducts(window.fetch.bind(window), "products.json");
    grid.setAttribute("aria-busy", "false");

    if (result.status === "error") {
      resultCount.textContent = "Collection unavailable";
      totalLabel.textContent = "DATA UNAVAILABLE";
      setStatus(result.errors.join(" "), true);
      showEmptyState("We couldn't load the collection.", "Please check the product data file and refresh.");
      return;
    }

    if (result.status === "empty") {
      resultCount.textContent = "0 items";
      totalLabel.textContent = "0 SOURCE RECORDS";
      categoryList.querySelector(".category-all .category-count").textContent = "00";
      showEmptyState("A moment of calm.", "There are no products in this collection yet.");
      document.querySelector(".featured-section").hidden = true;
      return;
    }

    products = result.products;
    dataReady = true;
    totalLabel.textContent = products.length + " SOURCE RECORDS";
    populateCategories();
    renderFeatured();
    if (result.errors.length > 0) {
      setStatus(result.errors.length + " invalid " + (result.errors.length === 1 ? "record was" : "records were") +
        " excluded. " + result.errors.join(" "), true);
    } else {
      setStatus("");
    }
    render();
  }

  searchInput.addEventListener("input", function () {
    headerSearchInput.value = searchInput.value;
    render();
  });
  headerSearchInput.addEventListener("input", function () {
    searchInput.value = headerSearchInput.value;
    render();
  });
  categoryFilter.addEventListener("change", render);
  categoryList.addEventListener("click", function (event) {
    const button = event.target.closest(".category-tile");
    if (!button) return;
    categoryFilter.value = button.dataset.category;
    render();
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
  });
  sortOrder.addEventListener("change", render);

  searchToggle.addEventListener("click", function () {
    const opening = headerSearch.hidden;
    headerSearch.hidden = !opening;
    searchToggle.setAttribute("aria-expanded", String(opening));
    searchToggle.setAttribute("aria-label", opening ? "Close search" : "Open search");
    if (opening) headerSearchInput.focus();
  });
  headerSearch.addEventListener("submit", function (event) { event.preventDefault(); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !headerSearch.hidden) {
      closeSearch();
      searchToggle.focus();
    }
  });

  menuToggle.addEventListener("click", function () {
    const opening = !primaryNav.classList.contains("is-open");
    primaryNav.classList.toggle("is-open", opening);
    menuToggle.classList.toggle("is-open", opening);
    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute("aria-label", opening ? "Close navigation menu" : "Open navigation menu");
  });
  primaryNav.addEventListener("click", function (event) {
    if (event.target.closest("a")) closeMenu();
  });

  newsletterForm.addEventListener("submit", function (event) {
    event.preventDefault();
    newsletterFeedback.textContent = "Thanks for trying the preview. No email was collected or sent.";
  });

  init();
})();
