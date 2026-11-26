const products = [
  { id: 1, name: "X-Jão Especial", price: 24.90, category: "Lanches", description: "Hambúrguer, queijo, bacon, salada e molho da casa.", emoji: "🍔" },
  { id: 2, name: "Cheddar Duplo", price: 28.50, category: "Lanches", description: "Dois burgers, muito cheddar cremoso e cebola crispy.", emoji: "🍔" },
  { id: 3, name: "X-Salada Artesanal", price: 21.90, category: "Lanches", description: "Pão artesanal, carne, queijo, alface e tomate.", emoji: "🥪" },
  { id: 4, name: "Batata Crocante", price: 14.90, category: "Porções", description: "Porção generosa de batata frita com tempero da casa.", emoji: "🍟" },
  { id: 5, name: "Onion Rings", price: 16.90, category: "Porções", description: "Anéis de cebola empanados e crocantes.", emoji: "🧅" },
  { id: 6, name: "Refrigerante", price: 8.00, category: "Bebidas", description: "Lata gelada de 350 ml. Consulte os sabores.", emoji: "🥤" },
  { id: 7, name: "Suco Natural", price: 10.50, category: "Bebidas", description: "Suco fresco de frutas. Consulte os sabores.", emoji: "🧃" },
  { id: 8, name: "Nuggets", price: 18.90, category: "Porções", description: "10 unidades crocantes com molho especial.", emoji: "🍗" }
];

const cart = new Map();
let activeCategory = "Todos";

const categoriesEl = document.getElementById("categories");
const productGrid = document.getElementById("productGrid");
const productCount = document.getElementById("productCount");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartPanel = document.getElementById("cartPanel");
const cartOverlay = document.getElementById("cartOverlay");
const toast = document.getElementById("toast");

const formatCurrency = value => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function renderCategories() {
  const categories = ["Todos", ...new Set(products.map(product => product.category))];
  categoriesEl.innerHTML = categories.map(category =>
    `<button class="category-button${category === activeCategory ? " active" : ""}" type="button" data-category="${category}" aria-pressed="${category === activeCategory}">${category}</button>`
  ).join("");
}

function renderProducts() {
  const filtered = activeCategory === "Todos" ? products : products.filter(product => product.category === activeCategory);
  productCount.textContent = `${filtered.length} ${filtered.length === 1 ? "produto" : "produtos"}`;
  productGrid.innerHTML = filtered.map(product => `
    <article class="product-card">
      <div class="product-image" aria-hidden="true"><span class="product-emoji">${product.emoji}</span></div>
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        <div class="product-bottom">
          <strong class="price">${formatCurrency(product.price)}</strong>
          <button class="add-button" type="button" data-id="${product.id}" aria-label="Adicionar ${product.name} ao carrinho">+</button>
        </div>
      </div>
    </article>
  `).join("");
}

function getCartItems() {
  return [...cart.entries()].map(([id, quantity]) => ({ ...products.find(product => product.id === id), quantity }));
}

function getTotal(items = getCartItems()) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

function renderCart() {
  const items = getCartItems();
  const count = items.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = count;
  cartTotal.textContent = formatCurrency(getTotal(items));

  if (!items.length) {
    cartItems.innerHTML = `<div class="empty-cart"><div><span>🛒</span><strong>Seu carrinho está vazio</strong><p>Adicione um lanche delicioso.</p></div></div>`;
  } else {
    cartItems.innerHTML = items.map(item => `
      <article class="cart-item">
        <div class="cart-item-image" aria-hidden="true">${item.emoji}</div>
        <div class="cart-item-info">
          <strong>${item.name}</strong>
          <small>${formatCurrency(item.price)}</small>
          <div class="quantity" aria-label="Quantidade de ${item.name}">
            <button type="button" data-action="decrease" data-id="${item.id}" aria-label="Diminuir quantidade">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-action="increase" data-id="${item.id}" aria-label="Aumentar quantidade">+</button>
          </div>
        </div>
        <button class="remove-item" type="button" data-action="remove" data-id="${item.id}" aria-label="Remover ${item.name}">×</button>
      </article>
    `).join("");
  }
  document.getElementById("checkout").disabled = items.length === 0;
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
  const button = event.target.closest("[data-id]");
  if (!button) return;
  const id = Number(button.dataset.id);
  cart.set(id, (cart.get(id) || 0) + 1);
  const product = products.find(item => item.id === id);
  renderCart();
  showToast(`${product.name} foi adicionado`);
});

cartItems.addEventListener("click", event => {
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
  renderCart();
});

document.getElementById("openCart").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && cartPanel.classList.contains("open")) closeCart();
});

document.getElementById("checkout").addEventListener("click", () => {
  const items = getCartItems();
  if (!items.length) {
    showToast("Adicione ao menos um item ao carrinho");
    return;
  }
  closeCart();
  document.getElementById("orderSummary").innerHTML = items.map(item =>
    `<div class="summary-row"><span>${item.quantity}× ${item.name}</span><strong>${formatCurrency(item.price * item.quantity)}</strong></div>`
  ).join("");
  document.getElementById("summaryTotal").textContent = `Total: ${formatCurrency(getTotal(items))}`;
  document.getElementById("confirmation").showModal();
  cart.clear();
  renderCart();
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

renderCategories();
renderProducts();
renderCart();
