const products = window.ocopProducts;
const grid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const searchAction = document.getElementById("searchAction");
const emptyState = document.getElementById("emptyState");
const paginationNav = document.getElementById("paginationNav");
const cartCount = document.getElementById("cartCount");
const cartBackdrop = document.getElementById("cartBackdrop");
const cartItems = document.getElementById("cartItems");
const cartEmpty = document.getElementById("cartEmpty");
const toast = document.getElementById("toast");
const productDetailBackdrop = document.getElementById("productDetailBackdrop");
const backTopButton = document.getElementById("backTop");
const translateApp = (key) => window.ocopLocale ? window.ocopLocale.t(key) : key;

const pageSize = 6;
let currentPage = 1;
let activeCategory = "all";
let activeRating = "all";
let searchTerm = "";
let maxPrice = Infinity;
let sortMode = "popular";
let ascendingPrice = false;
const favorites = new Set();
const ratingCategories = { five: 5, four: 4, three: 3 };
let toastTimer;
let activeDetailProduct = null;

const productAreas = {
  1: "Nga Biên · Đồng Nai",
  2: "Định Quán · Đồng Nai",
  3: "Nhơn Trạch · Đồng Nai",
  4: "Đồng Nai",
  5: "Tân Triều · Vĩnh Cửu, Đồng Nai"
};

const productDescriptions = {
  1: "Hạt điều vị rang muối nguyên bản Nga Biên – đặc sản Đồng Nai. Quy cách tính giá theo kg; giá và mức sao theo danh sách chủ shop cung cấp. Phù hợp dùng hằng ngày hoặc làm quà.",
  2: "Bột cacao nguyên chất Trọng Đức, sản phẩm từ vùng Định Quán, Đồng Nai. Thích hợp pha đồ uống và chế biến món ăn; vui lòng xác nhận khối lượng hộp và hướng dẫn bảo quản với điểm bán.",
  3: "Trà sen Nhơn Trạch – đặc sản Đồng Nai mang hương vị trà sen truyền thống. Giá tính theo hộp; vui lòng liên hệ điểm bán để xác nhận quy cách đóng gói và hướng dẫn pha.",
  4: "Mật ong hoa tràm / hoa cao su Đồng Nai. Giá tính theo lít; nguồn sản phẩm và quy cách cần được xác nhận trực tiếp với điểm bán trước khi đặt hàng.",
  5: "Bưởi đường lá cam Tân Triều, đặc sản vùng Tân Triều, Vĩnh Cửu, Đồng Nai. Giá hiển thị là mức tham khảo theo kg; giá thực tế có thể thay đổi theo mùa vụ. Vui lòng xác nhận giá, độ chín và quy cách với HTX Nông nghiệp Dịch vụ Tân Triều trước khi đặt."
};

function formatPrice(price) {
  return `${price.toLocaleString("vi-VN")} đ`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function countProductsForCategory(category) {
  if (category === "all") return products.length;
  if (ratingCategories[category]) return products.filter((product) => product.rating === ratingCategories[category]).length;
  return products.filter((product) => product.category === category).length;
}

function renderFilterCounts() {
  document.querySelectorAll(".category[data-category]").forEach((button) => {
    button.querySelector("b").textContent = String(countProductsForCategory(button.dataset.category));
  });
  document.querySelectorAll(".rating-filter[data-rating]").forEach((button) => {
    const count = products.filter((product) => product.rating === Number(button.dataset.rating)).length;
    const countLabel = button.querySelector("small");
    if (countLabel) countLabel.textContent = `(${count})`;
  });
}

function productUnit(product) {
  const unitKey = product.unit === "hộp" ? "box" : product.unit === "lít" ? "liter" : "kg";
  return translateApp(`product.unit.${unitKey}`);
}

function renderCart() {
  const entries = window.ocopCart.getItems();
  const count = window.ocopCart.getCount();
  const subtotal = window.ocopCart.getSubtotal();
  cartCount.textContent = String(count);
  document.getElementById("cartItemCount").textContent = translateApp("cart.count").replace("{count}", String(count));
  document.getElementById("cartSubtotal").textContent = formatPrice(subtotal);
  document.getElementById("cartTotal").textContent = formatPrice(subtotal);
  cartEmpty.hidden = entries.length > 0;
  cartItems.hidden = entries.length === 0;
  cartItems.innerHTML = entries.map(({ product, quantity }) => `
    <article class="cart-item">
      <div class="cart-product-thumb product-image ${product.image}" aria-hidden="true"><div class="art"></div></div>
      <div class="cart-product-info">
        <strong>${product.name}</strong>
        <small>${translateApp("cart.productMeta").replace("{rating}", String(product.rating))}</small>
        <span>${formatPrice(product.price)} / ${productUnit(product)}</span>
      </div>
      <div class="cart-quantity">
        <button type="button" data-cart-action="decrease" data-id="${product.id}" aria-label="${translateApp("cart.decrease")}">−</button>
        <span>${quantity}</span>
        <button type="button" data-cart-action="increase" data-id="${product.id}" aria-label="${translateApp("cart.increase")}">+</button>
      </div>
      <strong class="cart-line-total">${formatPrice(product.price * quantity)}</strong>
      <button class="cart-remove" type="button" data-cart-action="remove" data-id="${product.id}" aria-label="${translateApp("cart.remove")}">×</button>
    </article>`).join("");
}

function openCart() {
  renderCart();
  cartBackdrop.hidden = false;
  document.body.classList.add("cart-modal-open");
  cartButton.setAttribute("aria-expanded", "true");
  document.getElementById("cartClose").focus();
}

function closeCart() {
  cartBackdrop.hidden = true;
  document.body.classList.remove("cart-modal-open");
  cartButton.setAttribute("aria-expanded", "false");
  cartButton.focus();
}

function addToCart(product, quantity, openAfterAdd) {
  window.ocopCart.add([{ id: product.id, quantity: quantity || 1 }]);
  showToast(translateApp("product.added").replace("{name}", product.name));
  if (openAfterAdd) window.location.href = `checkout.html?buy=${product.id}`;
}

window.ocopOpenCart = openCart;

function visibleProducts() {
  return products
    .filter((product) => {
      const area = productAreas[product.id] || "Đồng Nai";
      const matchesCategory = activeCategory === "all"
        || (ratingCategories[activeCategory] ? product.rating === ratingCategories[activeCategory] : product.category === activeCategory);
      const matchesRating = activeRating === "all" || product.rating === Number(activeRating);
      const matchesSearch = `${product.name} ${area} Đồng Nai`.toLocaleLowerCase("vi").includes(searchTerm.toLocaleLowerCase("vi"));
      return matchesCategory && matchesRating && matchesSearch && product.price <= maxPrice;
    })
    .sort((a, b) => sortMode === "bestseller" ? a.bestseller - b.bestseller : ascendingPrice ? a.price - b.price : a.id - b.id);
}

function renderPagination(totalItems, totalPages) {
  if (!paginationNav) return;
  if (totalItems === 0) {
    paginationNav.hidden = true;
    return;
  }
  paginationNav.hidden = false;
  const prevLabel = translateApp("shop.previous");
  const nextLabel = translateApp("shop.next");

  const pageButtons = [];
  for (let page = 1; page <= totalPages; page += 1) {
    const isCurrent = page === currentPage;
    pageButtons.push(
      `<button type="button" class="${isCurrent ? "current" : ""}" data-page="${page}" ${isCurrent ? 'aria-current="page"' : ""}>${page}</button>`
    );
  }

  paginationNav.innerHTML = `
    <button type="button" class="page-nav" data-page="${currentPage - 1}" ${currentPage <= 1 ? "disabled" : ""}>${prevLabel}</button>
    <div class="pagination-pages">${pageButtons.join("")}</div>
    <button type="button" class="page-nav" data-page="${currentPage + 1}" ${currentPage >= totalPages ? "disabled" : ""}>${nextLabel}</button>
  `;
}

function renderProducts() {
  const found = visibleProducts();
  const totalPages = Math.max(1, Math.ceil(found.length / pageSize));
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const start = (currentPage - 1) * pageSize;
  const paged = found.slice(start, start + pageSize);
  grid.dataset.lastRowThree = String(paged.length % 3);
  grid.dataset.lastRowTwo = String(paged.length % 2);

  grid.innerHTML = paged.map((product) => {
    const areaText = productAreas[product.id] || translateApp("product.province");
    return `
    <article class="product-card">
      <div class="product-image ${product.image}" role="img" aria-label="${product.name}">
        <span class="rating-badge">${translateApp("product.rating").replace("{rating}", String(product.rating))}</span>
        <div class="art" aria-hidden="true"></div>
      </div>
      <div class="product-info">
        <div class="product-meta">
          <span class="province">📍 ${areaText}</span>
          <span class="review">✓ OCOP ${product.rating}★</span>
        </div>
        <h3>${product.name}</h3>
        <div class="product-price">
          <span>${translateApp("product.price")}</span>
          <b>${formatPrice(product.price)} / ${productUnit(product)}</b>
        </div>
        <div class="product-card-footer">
          <button class="details-button" type="button" data-action="details" data-id="${product.id}">${translateApp("product.details")}</button>
          <div class="product-actions">
            <button class="buy" type="button" data-action="buy" data-id="${product.id}">${translateApp("product.buy")}</button>
            <button class="add-cart" type="button" data-action="cart" data-id="${product.id}" aria-label="${translateApp("product.addCart")}">🛒</button>
            <button class="favorite ${favorites.has(product.id) ? "saved" : ""}" type="button" data-action="favorite" data-id="${product.id}" aria-label="${translateApp("product.favorite")}">${favorites.has(product.id) ? "♥" : "♡"}</button>
          </div>
        </div>
      </div>
    </article>`;
  }).join("");

  emptyState.hidden = found.length > 0;
  grid.hidden = found.length === 0;
  renderPagination(found.length, totalPages);
}

if (paginationNav) {
  paginationNav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");
    if (!button || button.disabled) return;
    currentPage = Number(button.dataset.page);
    renderProducts();
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

document.getElementById("categoryFilters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  currentPage = 1;
  document.querySelectorAll(".category").forEach((item) => item.classList.toggle("active", item === button));
  renderProducts();
});

document.querySelectorAll(".rating-filter").forEach((button) => {
  button.addEventListener("click", () => {
    activeRating = button.dataset.rating;
    currentPage = 1;
    document.querySelectorAll(".rating-filter").forEach((item) => item.classList.toggle("active", item === button));
    renderProducts();
  });
});

document.querySelectorAll(".sort[data-sort]").forEach((button) => {
  button.addEventListener("click", () => {
    sortMode = button.dataset.sort;
    currentPage = 1;
    document.querySelectorAll(".sort[data-sort]").forEach((item) => item.classList.toggle("active", item === button));
    renderProducts();
  });
});

searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value.trim();
  currentPage = 1;
  renderProducts();
});

if (searchAction) {
  searchAction.addEventListener("click", () => {
    searchTerm = searchInput.value.trim();
    currentPage = 1;
    renderProducts();
    searchInput.focus();
  });
}

document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => {
    searchInput.value = button.dataset.search;
    searchTerm = button.dataset.search;
    currentPage = 1;
    renderProducts();
    document.getElementById("products").scrollIntoView({ behavior: "smooth" });
  });
});

document.querySelectorAll("[data-max]").forEach((button) => {
  button.addEventListener("click", () => {
    const chosenMax = Number(button.dataset.max);
    const isSame = maxPrice === chosenMax && button.classList.contains("active");
    document.querySelectorAll("[data-max]").forEach((btn) => btn.classList.remove("active"));
    if (isSame) {
      maxPrice = Infinity;
    } else {
      maxPrice = chosenMax;
      document.querySelectorAll(`[data-max="${chosenMax}"]`).forEach((btn) => btn.classList.add("active"));
      showToast(translateApp("product.budget").replace("{amount}", formatPrice(maxPrice)));
    }
    currentPage = 1;
    renderProducts();
  });
});

document.getElementById("priceSort").addEventListener("click", (event) => {
  ascendingPrice = !ascendingPrice;
  currentPage = 1;
  event.currentTarget.textContent = translateApp(ascendingPrice ? "shop.priceAscending" : "shop.priceDescending");
  renderProducts();
});

document.getElementById("resetFilters").addEventListener("click", () => {
  activeCategory = "all";
  activeRating = "all";
  searchTerm = "";
  maxPrice = Infinity;
  sortMode = "popular";
  ascendingPrice = false;
  currentPage = 1;
  searchInput.value = "";
  document.querySelectorAll(".category").forEach((item) => item.classList.toggle("active", item.dataset.category === "all"));
  document.querySelectorAll(".rating-filter").forEach((item) => item.classList.toggle("active", item.dataset.rating === "all"));
  document.querySelectorAll(".sort[data-sort]").forEach((item) => item.classList.toggle("active", item.dataset.sort === "popular"));
  document.querySelectorAll("[data-max]").forEach((item) => item.classList.remove("active"));
  document.getElementById("priceSort").textContent = translateApp("shop.price");
  renderProducts();
});

grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const product = products.find((item) => item.id === Number(button.dataset.id));
  if (!product) return;
  if (button.dataset.action === "details") {
    activeDetailProduct = product;
    const visual = document.getElementById("detailVisual");
    visual.className = `product-detail-visual product-image ${product.image}`;
    visual.setAttribute("aria-label", product.name);
    document.getElementById("productDetailTitle").textContent = product.name;
    document.getElementById("detailRating").textContent = `${product.rating} Sao OCOP`;
    document.getElementById("detailDescription").textContent = productDescriptions[product.id] || `${product.name} – đặc sản Đồng Nai đạt chuẩn OCOP ${product.rating} sao. Thông tin giá và quy cách được cung cấp theo danh mục cửa hàng.`;
    document.getElementById("detailPrice").textContent = `${formatPrice(product.price)} / ${productUnit(product)}`;
    productDetailBackdrop.hidden = false;
    document.body.classList.add("product-detail-open");
    document.getElementById("productDetailClose").focus();
  } else if (button.dataset.action === "cart" || button.dataset.action === "buy") {
    addToCart(product, 1, button.dataset.action === "buy");
  } else if (button.dataset.action === "favorite") {
    if (favorites.has(product.id)) favorites.delete(product.id);
    else favorites.add(product.id);
    renderProducts();
    showToast(translateApp(favorites.has(product.id) ? "product.favoriteAdded" : "product.favoriteRemoved"));
  }
});

function closeProductDetails() {
  productDetailBackdrop.hidden = true;
  document.body.classList.remove("product-detail-open");
}
document.getElementById("productDetailClose").addEventListener("click", closeProductDetails);
productDetailBackdrop.addEventListener("click", (event) => { if (event.target === productDetailBackdrop) closeProductDetails(); });
document.getElementById("detailBuy").addEventListener("click", () => {
  if (!activeDetailProduct) return;
  window.location.href = `checkout.html?buy=${activeDetailProduct.id}`;
});
document.getElementById("detailAddCart").addEventListener("click", () => {
  if (!activeDetailProduct) return;
  addToCart(activeDetailProduct, 1, false);
  closeProductDetails();
});
document.getElementById("detailChat").addEventListener("click", () => {
  closeProductDetails();
  document.getElementById("chatOpen")?.click();
});
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !productDetailBackdrop.hidden) closeProductDetails(); });

const cartButton = document.getElementById("cartButton");
cartButton.addEventListener("click", openCart);
document.getElementById("cartClose").addEventListener("click", closeCart);
document.getElementById("cartContinue").addEventListener("click", closeCart);
cartBackdrop.addEventListener("click", (event) => {
  if (event.target === cartBackdrop) closeCart();
});
cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const entry = window.ocopCart.getItems().find((item) => item.product.id === id);
  if (!entry) return;
  if (button.dataset.cartAction === "remove") window.ocopCart.remove(id);
  else window.ocopCart.setQuantity(id, entry.quantity + (button.dataset.cartAction === "increase" ? 1 : -1));
});
window.addEventListener("ocop:cartchange", renderCart);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !cartBackdrop.hidden) closeCart();
});

function updateBackTopVisibility() {
  if (!backTopButton) return;
  backTopButton.classList.toggle("visible", window.scrollY > 240);
}

if (backTopButton) {
  backTopButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  window.addEventListener("scroll", updateBackTopVisibility, { passive: true });
  updateBackTopVisibility();
}

document.querySelectorAll('a[href="#chatOpen"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    document.getElementById("chatOpen")?.click();
  });
});

window.addEventListener("ocop:languagechange", () => {
  document.getElementById("priceSort").textContent = translateApp(ascendingPrice ? "shop.priceAscending" : "shop.price");
  renderProducts();
  renderCart();
});

renderFilterCounts();
renderProducts();
renderCart();
