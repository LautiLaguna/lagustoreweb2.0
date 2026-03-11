const productsGrid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const catalogStatus = document.getElementById("catalogStatus");
const categoryButtons = document.querySelectorAll(".category-card");

const sortSelect = document.getElementById("sortSelect");
const brandSelect = document.getElementById("brandSelect");
const priceMinInput = document.getElementById("priceMin");
const priceMaxInput = document.getElementById("priceMax");
const stockOnlyInput = document.getElementById("stockOnly");
const featuredOnlyInput = document.getElementById("featuredOnly");
const clearFiltersButton = document.getElementById("clearFilters");
const viewToggleButtons = document.querySelectorAll(".view-toggle");

let allProducts = [];
let currentCategory = "Todas";
let currentView = localStorage.getItem("laguViewMode") || "grid";

const CATEGORY_PAGE_MAP = {
  "/procesadores/": "Procesadores",
  "/mothers/": "Mothers",
  "/placas-de-video/": "Placas de video",
  "/ram/": "RAM",
  "/fuentes/": "Fuentes",
  "/ssd/": "SSD",
  "/coolers/": "Coolers",
  "/gabinetes/": "Gabinetes",
  "/monitores/": "Monitores",
};

function formatPrice(value) {
  const precio = Number(value || 0);
  return `U$D ${Math.round(precio).toLocaleString("es-AR")}`;
}

function normalizeCategory(category) {
  const value = String(category || "").trim().toLowerCase();

  if (value.includes("proces")) return "Procesadores";
  if (value.includes("mother") || value.includes("mb") || value.includes("motherboard")) return "Mothers";
  if (value.includes("video") || value.includes("gpu") || value.includes("vga")) return "Placas de video";
  if (value.includes("ram") || value.includes("memoria")) return "RAM";
  if (value.includes("fuente") || value.includes("psu")) return "Fuentes";
  if (value.includes("ssd")) return "SSD";
  if (value.includes("cooler") || value.includes("refriger")) return "Coolers";
  if (value.includes("gabinete") || value.includes("case")) return "Gabinetes";
  if (value.includes("monitor")) return "Monitores";

  return category || "Otros";
}

function getProductPrice(product) {
  return Number(product.precio_final || 0);
}

function createWhatsAppLink(product) {
  const message = `Hola, quiero consultar por este producto:%0A%0A${product.nombre}%0ASKU: ${product.sku}%0A${formatPrice(product.precio_final)}`;
  return `https://wa.me/5491139231037?text=${message}`;
}

function getCurrentPageCategory() {
  const path = window.location.pathname.toLowerCase();
  return CATEGORY_PAGE_MAP[path] || null;
}

function getBrandFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("marca") || "";
}

function updateCategoryHero(category) {
  const eyebrow = document.getElementById("categoryEyebrow");
  const title = document.getElementById("categoryTitle");
  const description = document.getElementById("categoryDescription");

  if (!eyebrow || !title || !description || !category) return;

  eyebrow.textContent = category;
  title.textContent = category;
  description.textContent = `Explorá ${category.toLowerCase()} con stock actualizado, filtros rápidos y contacto directo por WhatsApp.`;
  document.title = `Lagu Store PC | ${category}`;
}

function populateBrandFilter(products) {
  if (!brandSelect) return;

  const brands = [...new Set(
    products
      .map(product => String(product.marca || "").trim())
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, "es"));

  const currentValue = brandSelect.value;

  brandSelect.innerHTML = `<option value="">Todas</option>` +
    brands.map(brand => `<option value="${brand}">${brand}</option>`).join("");

  if (brands.includes(currentValue)) {
    brandSelect.value = currentValue;
  }
}

function setView(view) {
  currentView = view;
  localStorage.setItem("laguViewMode", view);

  if (productsGrid) {
    productsGrid.classList.toggle("products-list-view", view === "list");
    productsGrid.classList.toggle("products-grid-compact", view !== "list");
  }

  viewToggleButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.view === view);
  });
}

function sortProducts(products, sortValue) {
  const sorted = [...products];

  switch (sortValue) {
    case "price-asc":
      sorted.sort((a, b) => getProductPrice(a) - getProductPrice(b));
      break;
    case "price-desc":
      sorted.sort((a, b) => getProductPrice(b) - getProductPrice(a));
      break;
    case "name-asc":
      sorted.sort((a, b) => String(a.nombre || "").localeCompare(String(b.nombre || ""), "es"));
      break;
    case "name-desc":
      sorted.sort((a, b) => String(b.nombre || "").localeCompare(String(a.nombre || ""), "es"));
      break;
    case "relevance":
    default:
      sorted.sort((a, b) => {
        const stockA = Number(a.stock || 0) > 0 || a.disponible === true ? 1 : 0;
        const stockB = Number(b.stock || 0) > 0 || b.disponible === true ? 1 : 0;
        const featuredA = a.destacado ? 1 : 0;
        const featuredB = b.destacado ? 1 : 0;

        if (featuredB !== featuredA) return featuredB - featuredA;
        if (stockB !== stockA) return stockB - stockA;
        return String(a.nombre || "").localeCompare(String(b.nombre || ""), "es");
      });
      break;
  }

  return sorted;
}

function renderProducts(products) {
  if (!productsGrid) return;

  if (!products.length) {
    productsGrid.innerHTML = `<div class="empty-state">No encontramos productos con esos filtros.</div>`;
    return;
  }

  productsGrid.innerHTML = products.map(product => {
    const finalCategory = normalizeCategory(product.categoria);
    const hasStock = Number(product.stock) > 0 || product.disponible === true;
    const isFeatured = product.destacado === true;
    const fallbackLogo = window.location.pathname === "/" ? "./logo.png" : "../logo.png";

    return `
      <article class="product-card ${hasStock ? "" : "out-of-stock"} ${isFeatured ? "is-featured" : ""}">
        <div class="product-image-wrap">
          ${isFeatured ? `<span class="product-badge">Destacado</span>` : ""}
          <img
            class="product-image"
            src="${product.imagen || fallbackLogo}"
            alt="${product.nombre || "Producto"}"
            loading="lazy"
            onerror="this.src='${fallbackLogo}'"
          />
        </div>

        <div class="product-body">
          <div class="product-category">${finalCategory}</div>
          <h3 class="product-title">${product.nombre || "Producto sin nombre"}</h3>
          <div class="product-meta">${product.marca || "Sin marca"} · SKU ${product.sku || "-"}</div>
          <div class="product-price">${formatPrice(product.precio_final)}</div>
          <div class="product-stock ${hasStock ? "in-stock" : "out-stock"}">
            ${hasStock ? "Disponible" : "Sin stock"}
          </div>

          <div class="product-actions">
            <a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="${createWhatsAppLink(product)}">
              Consultar
            </a>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function applyFilters() {
  if (!catalogStatus) return;

  const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedBrand = brandSelect ? brandSelect.value.trim().toLowerCase() : "";
  const sortValue = sortSelect ? sortSelect.value : "relevance";
  const minPrice = priceMinInput && priceMinInput.value !== "" ? Number(priceMinInput.value) : 0;
  const maxPrice = priceMaxInput && priceMaxInput.value !== "" ? Number(priceMaxInput.value) : Infinity;
  const stockOnly = stockOnlyInput ? stockOnlyInput.checked : false;
  const featuredOnly = featuredOnlyInput ? featuredOnlyInput.checked : false;

  let filtered = allProducts.filter(product => {
    const category = normalizeCategory(product.categoria);
    const matchesCategory = currentCategory === "Todas" || category === currentCategory;

    const searchable = [
      product.nombre,
      product.marca,
      product.sku,
      product.categoria
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchable.includes(searchTerm);
    const matchesBrand = !selectedBrand || String(product.marca || "").trim().toLowerCase() === selectedBrand;
    const productPrice = getProductPrice(product);
    const matchesMin = productPrice >= minPrice;
    const matchesMax = productPrice <= maxPrice;
    const hasStock = Number(product.stock) > 0 || product.disponible === true;
    const matchesStock = !stockOnly || hasStock;
    const matchesFeatured = !featuredOnly || product.destacado === true;

    return (
      matchesCategory &&
      matchesSearch &&
      matchesBrand &&
      matchesMin &&
      matchesMax &&
      matchesStock &&
      matchesFeatured
    );
  });

  filtered = sortProducts(filtered, sortValue);

  catalogStatus.textContent = `${filtered.length} producto${filtered.length === 1 ? "" : "s"} encontrados`;
  renderProducts(filtered);
}

function seleccionarCategoriaDesdeMenu(categoryName) {
  currentCategory = categoryName;

  categoryButtons.forEach(btn => {
    const isMatch = btn.dataset.category === categoryName;
    btn.classList.toggle("active", isMatch);
  });

  const catalogSection = document.getElementById("catalogo");
  if (catalogSection) {
    catalogSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  applyFilters();
}

function clearAllFilters() {
  if (searchInput) searchInput.value = "";
  if (brandSelect) brandSelect.value = "";
  if (priceMinInput) priceMinInput.value = "";
  if (priceMaxInput) priceMaxInput.value = "";
  if (stockOnlyInput) stockOnlyInput.checked = false;
  if (featuredOnlyInput) featuredOnlyInput.checked = false;
  if (sortSelect) sortSelect.value = "relevance";

  applyFilters();
}

async function loadCatalog() {
  try {
    const pathPrefix = window.location.pathname === "/" ? "." : "..";
    const response = await fetch(`${pathPrefix}/catalogo.json`);

    if (!response.ok) {
      throw new Error("No se pudo cargar el catálogo");
    }

    const data = await response.json();
    allProducts = Array.isArray(data) ? data : [];

    const forcedCategory = getCurrentPageCategory();
    if (forcedCategory) {
      currentCategory = forcedCategory;
      updateCategoryHero(forcedCategory);
    }

    const categoryProducts = forcedCategory
      ? allProducts.filter(product => normalizeCategory(product.categoria) === forcedCategory)
      : allProducts;

      populateBrandFilter(categoryProducts);

      const forcedBrand = getBrandFromUrl();
      if (forcedBrand && brandSelect) {
        brandSelect.value = forcedBrand;
      }
      
      setView(currentView);
      applyFilters();

    if (!forcedCategory && catalogStatus) {
      catalogStatus.textContent = `${allProducts.length} producto${allProducts.length === 1 ? "" : "s"} cargados`;
    }
  } catch (error) {
    if (catalogStatus) catalogStatus.textContent = "Error cargando catálogo";
    if (productsGrid) {
      productsGrid.innerHTML = `<div class="empty-state">No se pudo cargar el catálogo.</div>`;
    }
    console.error(error);
  }
}

if (searchInput) searchInput.addEventListener("input", applyFilters);
if (sortSelect) sortSelect.addEventListener("change", applyFilters);
if (brandSelect) brandSelect.addEventListener("change", applyFilters);
if (priceMinInput) priceMinInput.addEventListener("input", applyFilters);
if (priceMaxInput) priceMaxInput.addEventListener("input", applyFilters);
if (stockOnlyInput) stockOnlyInput.addEventListener("change", applyFilters);
if (featuredOnlyInput) featuredOnlyInput.addEventListener("change", applyFilters);
if (clearFiltersButton) clearFiltersButton.addEventListener("click", clearAllFilters);

viewToggleButtons.forEach(button => {
  button.addEventListener("click", () => {
    setView(button.dataset.view);
    applyFilters();
  });
});

categoryButtons.forEach(button => {
  button.addEventListener("click", () => {
    categoryButtons.forEach(btn => btn.classList.remove("active"));
    button.classList.add("active");
    currentCategory = button.dataset.category;
    applyFilters();
  });
});

loadCatalog();

window.addEventListener("load", () => {
  document.body.classList.add("page-loaded");
});

const categoryCards = document.querySelectorAll(".home-category-card");

if (categoryCards.length) {
  const categoryObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const index = Array.from(categoryCards).indexOf(entry.target);

          setTimeout(() => {
            entry.target.classList.add("in-view");
          }, index * 90);

          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: "0px 0px -40px 0px"
    }
  );

  categoryCards.forEach((card) => {
    categoryObserver.observe(card);
  });
}