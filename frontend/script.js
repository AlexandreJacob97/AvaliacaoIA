let products = [];
let categories = [];
const cart = new Map();
let activeCategory = "Todos";
let checkoutInProgress = false;
const productImages = {
  1: { src: "images/x-jao-especial.jpg", fallbackSrc: "images/x-jao-especial.svg", alt: "Hambúrguer artesanal com salada e queijo" },
  2: { src: "images/cheddar-duplo.jpg", fallbackSrc: "images/cheddar-duplo.svg", alt: "Hambúrguer duplo com camadas de queijo cheddar" },
  3: { src: "images/x-salada.jpg", fallbackSrc: "images/x-salada.svg", alt: "X-salada com carne, queijo, alface e tomate" },
  4: { src: "images/batata-crocante.jpg", fallbackSrc: "images/batata-crocante.svg", alt: "Porção de batatas fritas douradas" },
  5: { src: "images/onion-rings.jpg", fallbackSrc: "images/onion-rings.svg", alt: "Anéis de cebola empanados e crocantes" },
  6: { src: "images/refrigerante.jpg", fallbackSrc: "images/refrigerante.svg", alt: "Refrigerante gelado servido com gelo" },
  7: { src: "images/suco-natural.jpg", fallbackSrc: "images/suco-natural.svg", alt: "Copo de suco natural de laranja" },
  8: { src: "images/nuggets.jpg", fallbackSrc: "images/nuggets.svg", alt: "Nuggets de frango empanados" }
};
const cartStorageKey = "jaolanches-cart";

document.addEventListener("error", event => {
  if (!(event.target instanceof HTMLImageElement)) return;
  const fallbackSrc = event.target.dataset.fallback;
  if (!fallbackSrc) return;
  event.target.removeAttribute("data-fallback");
  event.target.src = fallbackSrc;
}, true);

const categoriesEl = document.getElementById("categories");
const productGrid = document.getElementById("productGrid");
const productCount = document.getElementById("productCount");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartPanel = document.getElementById("cartPanel");
const cartOverlay = document.getElementById("cartOverlay");
const toast = document.getElementById("toast");
const configuredApiBaseUrl = new URLSearchParams(window.location.search).get("apiBaseUrl");
const defaultApiBaseUrl = window.location.port === "5501"
  ? `${window.location.protocol}//${window.location.hostname}:5500`
  : "";
const apiBaseUrl = configuredApiBaseUrl
  ? configuredApiBaseUrl.replace(/\/$/, "")
  : defaultApiBaseUrl;

const formatCurrency = value => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const formatCurrencyCents = cents => formatCurrency(cents / 100);
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;"
})[character]);

async function apiRequest(url, options) {
  let response;
  try {
    response = await fetch(`${apiBaseUrl}${url}`, options);
  } catch {
    throw new Error("Não foi possível conectar à API. Verifique se o servidor está funcionando.");
  }

  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error("A API retornou uma resposta inválida. Tente novamente.");
  }
  if (!response.ok) {
    throw new Error(body.error?.message || "Não foi possível concluir a solicitação.");
  }
  return body;
}

function renderCategories() {
  const allCategories = ["Todos", ...categories];
  categoriesEl.innerHTML = allCategories.map(category =>
    `<button class="category-button${category === activeCategory ? " active" : ""}" type="button" data-category="${escapeHtml(category)}" aria-pressed="${category === activeCategory}">${escapeHtml(category)}</button>`
  ).join("");
}

function renderProducts() {
  const filtered = activeCategory === "Todos" ? products : products.filter(product => product.category === activeCategory);
  productCount.textContent = `${filtered.length} ${filtered.length === 1 ? "produto" : "produtos"}`;
  productGrid.innerHTML = filtered.map(product => `
    <article class="product-card">
      <div class="product-image">
        <img class="product-photo" src="${product.src}" data-fallback="${product.fallbackSrc}" alt="${escapeHtml(product.alt)}" loading="lazy" decoding="async">
      </div>
      <div class="product-info">
        <span class="product-category">${escapeHtml(product.category)}</span>
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.description)}</p>
        <div class="product-bottom">
          <strong class="price">${formatCurrencyCents(product.priceCents)}</strong>
          <button class="add-button" type="button" data-id="${product.id}" aria-label="Adicionar ${escapeHtml(product.name)} ao carrinho"${checkoutInProgress ? " disabled" : ""}>+</button>
        </div>
      </div>
    </article>
  `).join("");
}

async function loadCatalog() {
  categoriesEl.replaceChildren();
  productCount.textContent = "Carregando...";
  productGrid.innerHTML = `<p role="status">Carregando cardápio...</p>`;
  try {
    const [catalog, categoryList] = await Promise.all([
      apiRequest("/api/products"),
      apiRequest("/api/categories")
    ]);
    products = catalog.map((product, index) => ({
      ...product,
      priceCents: Math.round(product.price * 100),
      ...productImages[product.id]
    }));
    categories = categoryList;
    if (!categories.includes(activeCategory)) activeCategory = "Todos";
    restoreCart();
    renderCategories();
    renderProducts();
    renderCart();
  } catch (error) {
    productCount.textContent = "";
    productGrid.innerHTML = `
      <div role="alert">
        <p>${escapeHtml(error.message)}</p>
        <button class="category-button" id="retryCatalog" type="button">Tentar novamente</button>
      </div>
    `;
  }
}

function getCartItems() {
  return [...cart.entries()].map(([id, quantity]) => ({ ...products.find(product => product.id === id), quantity }));
}

function getTotal(items = getCartItems()) {
  return items.reduce((total, item) => total + item.priceCents * item.quantity, 0);
}

function persistCart() {
  try {
    localStorage.setItem(cartStorageKey, JSON.stringify(
      [...cart.entries()].map(([productId, quantity]) => ({ productId, quantity }))
    ));
  } catch {
    showToast("Não foi possível salvar o carrinho neste navegador.");
  }
}

function restoreCart() {
  let savedItems;
  try {
    const savedCart = localStorage.getItem(cartStorageKey);
    if (!savedCart) return;
    savedItems = JSON.parse(savedCart);
  } catch {
    showToast("Não foi possível ler o carrinho salvo neste navegador.");
    return;
  }

  const invalidCart = !Array.isArray(savedItems) || savedItems.some(item =>
    !item ||
    !Number.isSafeInteger(item.productId) ||
    !Number.isSafeInteger(item.quantity) ||
    item.quantity <= 0
  );
  if (invalidCart) {
    cart.clear();
    try {
      localStorage.removeItem(cartStorageKey);
    } catch {
      showToast("O carrinho salvo está inválido e não pôde ser limpo.");
      return;
    }
    showToast("O carrinho salvo estava inválido e foi limpo.");
    return;
  }

  let unavailableItem = false;
  for (const item of savedItems) {
    if (!products.some(product => product.id === item.productId)) {
      unavailableItem = true;
      continue;
    }
    const quantity = (cart.get(item.productId) || 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) {
      cart.clear();
      try {
        localStorage.removeItem(cartStorageKey);
      } catch {
        showToast("O carrinho salvo excede os limites e não pôde ser limpo.");
        return;
      }
      showToast("O carrinho salvo excedia os limites e foi limpo.");
      return;
    }
    cart.set(item.productId, quantity);
  }
  if (unavailableItem) {
    persistCart();
    showToast("Itens indisponíveis foram removidos do carrinho salvo.");
  }
}

function renderCart() {
  const items = getCartItems();
  const count = items.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = count;
  cartTotal.textContent = formatCurrencyCents(getTotal(items));

  if (!items.length) {
    cartItems.innerHTML = `<div class="empty-cart"><div><span>🛒</span><strong>Seu carrinho está vazio</strong><p>Adicione um lanche delicioso.</p></div></div>`;
  } else {
    cartItems.innerHTML = items.map(item => `
      <article class="cart-item">
        <img class="cart-item-image" src="${item.src}" data-fallback="${item.fallbackSrc}" alt="" loading="lazy" decoding="async">
        <div class="cart-item-info">
          <strong>${escapeHtml(item.name)}</strong>
          <small>${formatCurrencyCents(item.priceCents)}</small>
          <div class="quantity" aria-label="Quantidade de ${escapeHtml(item.name)}">
            <button type="button" data-action="decrease" data-id="${item.id}" aria-label="Diminuir quantidade"${checkoutInProgress ? " disabled" : ""}>−</button>
            <span>${item.quantity}</span>
            <button type="button" data-action="increase" data-id="${item.id}" aria-label="Aumentar quantidade"${checkoutInProgress ? " disabled" : ""}>+</button>
          </div>
          <small>Subtotal: ${formatCurrencyCents(item.priceCents * item.quantity)}</small>
        </div>
        <button class="remove-item" type="button" data-action="remove" data-id="${item.id}" aria-label="Remover ${escapeHtml(item.name)}"${checkoutInProgress ? " disabled" : ""}>×</button>
      </article>
    `).join("");
  }
  document.getElementById("checkout").disabled = items.length === 0 || checkoutInProgress;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2200);
}

function openCart() {
  cartPanel.classList.add("open");
  cartOverlay.classList.add("open");
  cartPanel.setAttribute("aria-hidden", "false");
  cartOverlay.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  document.getElementById("closeCart").focus();
}

function closeCart() {
  cartPanel.classList.remove("open");
  cartOverlay.classList.remove("open");
  cartPanel.setAttribute("aria-hidden", "true");
  cartOverlay.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  document.getElementById("openCart").focus();
}

categoriesEl.addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderCategories();
  renderProducts();
});

productGrid.addEventListener("click", event => {
  if (event.target.closest("#retryCatalog")) loadCatalog();
});

productGrid.addEventListener("click", event => {
  if (checkoutInProgress) return;
  const button = event.target.closest("[data-id]");
  if (!button) return;
  const id = Number(button.dataset.id);
  cart.set(id, (cart.get(id) || 0) + 1);
  persistCart();
  const product = products.find(item => item.id === id);
  renderCart();
  showToast(`${product.name} foi adicionado`);
});

cartItems.addEventListener("click", event => {
  if (checkoutInProgress) return;
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const action = button.dataset.action;
  if (action === "increase") cart.set(id, (cart.get(id) || 0) + 1);
  if (action === "decrease") {
    const quantity = (cart.get(id) || 0) - 1;
    quantity > 0 ? cart.set(id, quantity) : cart.delete(id);
  }
  if (action === "remove") cart.delete(id);
  persistCart();
  renderCart();
});

document.getElementById("openCart").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && cartPanel.classList.contains("open")) closeCart();
});

document.getElementById("checkout").addEventListener("click", async () => {
  const items = getCartItems();
  if (!items.length || checkoutInProgress) {
    showToast("Adicione ao menos um item ao carrinho");
    return;
  }
  checkoutInProgress = true;
  renderCart();
  try {
    const order = await apiRequest("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items: items.map(item => ({ productId: item.id, quantity: item.quantity }))
      })
    });
    document.getElementById("orderSummary").innerHTML = order.items.map(item =>
      `<div class="summary-row"><span class="summary-item"><img src="${productImages[item.productId].src}" data-fallback="${productImages[item.productId].fallbackSrc}" alt="">${item.quantity}× ${escapeHtml(item.name)}</span><strong>${formatCurrency(item.subtotal)}</strong></div>`
    ).join("");
    document.getElementById("summaryTotal").textContent = `Total: ${formatCurrency(order.total)}`;
    cart.clear();
    persistCart();
    closeCart();
    document.getElementById("confirmation").showModal();
  } catch (error) {
    showToast(error.message);
  } finally {
    checkoutInProgress = false;
    renderCart();
  }
});

function closeConfirmation() {
  document.getElementById("confirmation").close();
  document.getElementById("openCart").focus();
}
document.getElementById("closeConfirmation").addEventListener("click", closeConfirmation);
document.getElementById("backToMenu").addEventListener("click", closeConfirmation);
document.getElementById("confirmation").addEventListener("click", event => {
  if (event.target === event.currentTarget) closeConfirmation();
});

renderCart();
loadCatalog();
