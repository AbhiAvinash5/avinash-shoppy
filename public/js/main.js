const API = '';
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let allProducts = [];
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let currentCategory = 'all';

// ── INIT ──────────────────────────────────────────────────
window.onload = () => {
  updateNavUI();
  showPage('store');
  loadProducts();
};

// ── PAGE ROUTER ───────────────────────────────────────────
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${page}`)?.classList.remove('hidden');

  if (page === 'cart') renderCart();
  if (page === 'orders') loadMyOrders();
  if (page === 'admin') loadAdminProducts();
  if (page === 'auth' && currentUser) { showPage('store'); return; }
}

// ── NAV UI ────────────────────────────────────────────────
function updateNavUI() {
  const loggedIn = !!currentUser;
  document.getElementById('nav-login').style.display = loggedIn ? 'none' : 'block';
  document.getElementById('nav-user').style.display = loggedIn ? 'flex' : 'none';
  document.getElementById('cart-btn').style.display = loggedIn ? 'flex' : 'none';
  document.getElementById('nav-orders').style.display = loggedIn ? 'block' : 'none';
  document.getElementById('nav-admin').style.display = (loggedIn && currentUser.role === 'admin') ? 'block' : 'none';
  if (loggedIn) document.getElementById('nav-username').textContent = currentUser.name;
  updateCartBadge();
}

function updateCartBadge() {
  const total = cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById('cart-badge').textContent = total;
}

// ── AUTH ──────────────────────────────────────────────────
function switchTab(tab) {
  document.getElementById('f-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('f-reg').classList.toggle('hidden', tab !== 'register');
  document.getElementById('t-login').classList.toggle('active', tab === 'login');
  document.getElementById('t-reg').classList.toggle('active', tab !== 'login');
}

async function login() {
  const email = document.getElementById('l-email').value.trim();
  const password = document.getElementById('l-pass').value;
  const err = document.getElementById('l-err');
  err.textContent = '';
  try {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!data.success) { err.textContent = data.message; return; }
    token = data.token; currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    updateNavUI();
    showPage('store');
  } catch { err.textContent = 'Server error.'; }
}

async function register() {
  const name = document.getElementById('r-name').value.trim();
  const email = document.getElementById('r-email').value.trim();
  const password = document.getElementById('r-pass').value;
  const err = document.getElementById('r-err');
  err.textContent = '';
  if (!name || !email || !password) { err.textContent = 'Fill all fields'; return; }
  try {
    const res = await fetch(`${API}/api/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!data.success) { err.textContent = data.message; return; }
    token = data.token; currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    updateNavUI();
    showPage('store');
  } catch { err.textContent = 'Server error.'; }
}

function logout() {
  token = null; currentUser = null; cart = [];
  localStorage.clear();
  updateNavUI();
  showPage('store');
}

// ── PRODUCTS ──────────────────────────────────────────────
async function loadProducts() {
  try {
    const res = await fetch(`${API}/api/products`);
    const data = await res.json();
    if (!data.success) return;
    allProducts = data.data;
    renderCategories();
    renderProducts(allProducts);
  } catch { document.getElementById('product-grid').innerHTML = '<p class="loading">Failed to load products.</p>'; }
}

function renderCategories() {
  const cats = ['all', ...new Set(allProducts.map(p => p.category))];
  document.getElementById('cat-filters').innerHTML = cats.map(c => `
    <button class="cat-btn ${c === 'all' ? 'active' : ''}" onclick="setCategory('${c}')">${c === 'all' ? 'All' : c}</button>
  `).join('');
}

function setCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  filterProducts();
}

function filterProducts() {
  const search = document.getElementById('search-box').value.toLowerCase();
  let filtered = allProducts;
  if (currentCategory !== 'all') filtered = filtered.filter(p => p.category === currentCategory);
  if (search) filtered = filtered.filter(p => p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search));
  renderProducts(filtered);
}

function renderProducts(products) {
  const grid = document.getElementById('product-grid');
  if (products.length === 0) { grid.innerHTML = '<p class="loading">No products found.</p>'; return; }
  grid.innerHTML = products.map(p => `
    <div class="product-card">
      <div class="product-img">${p.image || '📦'}</div>
      <div class="product-body">
        <div class="product-cat">${p.category}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-desc">${p.description}</div>
        <div class="product-footer">
          <div class="product-price">₹${p.price.toLocaleString()}</div>
          <div class="product-stock">${p.stock > 0 ? `${p.stock} left` : 'Out of stock'}</div>
        </div>
        <button class="btn-cart" onclick="addToCart('${p._id}')" ${p.stock === 0 ? 'disabled' : ''}>
          ${p.stock === 0 ? 'Out of Stock' : '+ Add to Cart'}
        </button>
      </div>
    </div>
  `).join('');
}

// ── CART ──────────────────────────────────────────────────
function addToCart(id) {
  if (!currentUser) { showPage('auth'); return; }
  const product = allProducts.find(p => p._id === id);
  if (!product) return;
  const existing = cart.find(i => i.id === id);
  if (existing) existing.quantity++;
  else cart.push({ id, name: product.name, price: product.price, image: product.image || '📦', quantity: 1 });
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartBadge();
  showCartToast(product.name);
}

function showCartToast(name) {
  // Simple feedback — change button text temporarily
  const btns = document.querySelectorAll('.btn-cart');
  // just update badge, clean UX
  updateCartBadge();
}

function renderCart() {
  const itemsEl = document.getElementById('cart-items');
  const rowsEl = document.getElementById('summary-rows');
  const totalEl = document.getElementById('summary-total');

  if (cart.length === 0) {
    itemsEl.innerHTML = '<div style="color:var(--text-muted);padding:3rem;text-align:center;font-size:1.1rem;">Your cart is empty. <br/><br/><button class="btn-primary" style="width:auto;padding:0.6rem 1.5rem" onclick="showPage(\'store\')">Shop Now</button></div>';
    rowsEl.innerHTML = ''; totalEl.innerHTML = '';
    return;
  }

  itemsEl.innerHTML = cart.map((item, i) => `
    <div class="cart-card">
      <div class="cart-icon">${item.image}</div>
      <div class="cart-info">
        <div class="cart-name">${item.name}</div>
        <div class="cart-price">₹${item.price.toLocaleString()} each</div>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="changeQty(${i}, -1)">−</button>
        <span class="qty-num">${item.quantity}</span>
        <button class="qty-btn" onclick="changeQty(${i}, 1)">+</button>
      </div>
      <div style="font-family:var(--mono);font-weight:700;color:var(--red);min-width:80px;text-align:right">₹${(item.price * item.quantity).toLocaleString()}</div>
      <button class="btn-remove" onclick="removeFromCart(${i})">🗑</button>
    </div>
  `).join('');

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  rowsEl.innerHTML = cart.map(i => `<div class="summary-row"><span>${i.name} ×${i.quantity}</span><span>₹${(i.price * i.quantity).toLocaleString()}</span></div>`).join('');
  totalEl.innerHTML = `<div class="summary-total-row"><span>Total</span><span class="total-amount">₹${total.toLocaleString()}</span></div>`;
}

function changeQty(index, delta) {
  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) cart.splice(index, 1);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartBadge();
  renderCart();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartBadge();
  renderCart();
}

// ── CHECKOUT ──────────────────────────────────────────────
async function checkout() {
  const err = document.getElementById('checkout-err');
  err.textContent = '';
  if (cart.length === 0) { err.textContent = 'Cart is empty'; return; }
  const street = document.getElementById('addr-street').value.trim();
  const city = document.getElementById('addr-city').value.trim();
  const state = document.getElementById('addr-state').value.trim();
  const pincode = document.getElementById('addr-pin').value.trim();
  if (!street || !city || !state || !pincode) { err.textContent = 'Fill complete delivery address'; return; }

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const items = cart.map(i => ({ product: i.id, name: i.name, price: i.price, quantity: i.quantity }));

  try {
    const res = await fetch(`${API}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ items, total, address: { street, city, state, pincode } })
    });
    const data = await res.json();
    if (!data.success) { err.textContent = data.message; return; }
    cart = [];
    localStorage.removeItem('cart');
    updateCartBadge();
    document.getElementById('success-modal').classList.remove('hidden');
  } catch { err.textContent = 'Order failed. Try again.'; }
}

function closeSuccess() {
  document.getElementById('success-modal').classList.add('hidden');
  showPage('store');
}

// ── MY ORDERS ─────────────────────────────────────────────
async function loadMyOrders() {
  const el = document.getElementById('my-orders-list');
  el.innerHTML = '<p class="loading">Loading orders...</p>';
  if (!currentUser) { showPage('auth'); return; }
  try {
    const res = await fetch(`${API}/api/orders/my`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    if (!data.success || data.data.length === 0) { el.innerHTML = '<p style="color:var(--text-muted)">No orders yet.</p>'; return; }
    el.innerHTML = data.data.map(o => `
      <div class="order-card">
        <div class="order-header">
          <div>
            <div class="order-id">Order #${o._id.slice(-8).toUpperCase()}</div>
            <div class="order-date">${new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          </div>
          <span class="status status-${o.status}">${o.status.toUpperCase()}</span>
        </div>
        <div class="order-items">${o.items.map(i => `<span class="order-item-tag">${i.name} ×${i.quantity}</span>`).join('')}</div>
        <div class="order-footer">
          <div>📍 ${o.address?.city || 'N/A'}, ${o.address?.state || ''}</div>
          <div class="order-total">₹${o.total.toLocaleString()}</div>
        </div>
      </div>
    `).join('');
  } catch { el.innerHTML = '<p style="color:var(--text-muted)">Failed to load orders.</p>'; }
}

// ── ADMIN ─────────────────────────────────────────────────
function switchAdminTab(tab) {
  document.getElementById('admin-products').classList.toggle('hidden', tab !== 'products');
  document.getElementById('admin-orders').classList.toggle('hidden', tab !== 'orders');
  document.getElementById('at-products').classList.toggle('active', tab === 'products');
  document.getElementById('at-orders').classList.toggle('active', tab !== 'products');
  if (tab === 'orders') loadAdminOrders();
}

async function loadAdminProducts() {
  const body = document.getElementById('admin-product-body');
  try {
    const res = await fetch(`${API}/api/products`);
    const data = await res.json();
    body.innerHTML = data.data.map(p => `
      <tr>
        <td style="font-size:1.5rem">${p.image || '📦'}</td>
        <td>${p.name}</td>
        <td>${p.category}</td>
        <td style="font-family:var(--mono)">₹${p.price.toLocaleString()}</td>
        <td>${p.stock}</td>
        <td>
          <div class="tbl-actions">
            <button class="btn-tbl edit" onclick="editProduct('${p._id}')">Edit</button>
            <button class="btn-tbl del" onclick="deleteProduct('${p._id}')">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch { body.innerHTML = '<tr><td colspan="6">Failed to load</td></tr>'; }
}

async function loadAdminOrders() {
  const body = document.getElementById('admin-order-body');
  try {
    const res = await fetch(`${API}/api/orders/all`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    body.innerHTML = data.data.map(o => `
      <tr>
        <td style="font-family:var(--mono);font-size:0.78rem">#${o._id.slice(-8).toUpperCase()}</td>
        <td>${o.user?.name || 'Unknown'}<br/><span style="font-size:0.75rem;color:var(--text-muted)">${o.user?.email || ''}</span></td>
        <td style="font-family:var(--mono)">₹${o.total.toLocaleString()}</td>
        <td>${o.items.length} item(s)</td>
        <td>
          <select class="status-select" onchange="updateOrderStatus('${o._id}', this.value)">
            ${['pending','processing','shipped','delivered','cancelled'].map(s => `<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </td>
        <td style="font-size:0.8rem;color:var(--text-muted)">${new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
      </tr>
    `).join('');
  } catch { body.innerHTML = '<tr><td colspan="6">Failed to load</td></tr>'; }
}

async function updateOrderStatus(id, status) {
  await fetch(`${API}/api/orders/${id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status })
  });
}

// ── PRODUCT MODAL ─────────────────────────────────────────
let editingProductId = null;

function openProductModal() {
  editingProductId = null;
  document.getElementById('pm-title').textContent = 'Add Product';
  ['pm-id','pm-name','pm-desc','pm-price','pm-stock','pm-category','pm-image'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('pm-err').textContent = '';
  document.getElementById('product-modal').classList.remove('hidden');
}

function editProduct(id) {
  const p = allProducts.find(p => p._id === id);
  if (!p) return;
  editingProductId = id;
  document.getElementById('pm-title').textContent = 'Edit Product';
  document.getElementById('pm-id').value = p._id;
  document.getElementById('pm-name').value = p.name;
  document.getElementById('pm-desc').value = p.description;
  document.getElementById('pm-price').value = p.price;
  document.getElementById('pm-stock').value = p.stock;
  document.getElementById('pm-category').value = p.category;
  document.getElementById('pm-image').value = p.image || '';
  document.getElementById('pm-err').textContent = '';
  document.getElementById('product-modal').classList.remove('hidden');
}

function closeProductModal(e) {
  if (e && e.target !== document.getElementById('product-modal')) return;
  document.getElementById('product-modal').classList.add('hidden');
}

async function saveProduct() {
  const name = document.getElementById('pm-name').value.trim();
  const price = parseFloat(document.getElementById('pm-price').value);
  const stock = parseInt(document.getElementById('pm-stock').value);
  const category = document.getElementById('pm-category').value.trim();
  const err = document.getElementById('pm-err');
  err.textContent = '';

  if (!name || !price || !category) { err.textContent = 'Name, price, category required'; return; }

  const payload = {
    name, description: document.getElementById('pm-desc').value.trim(),
    price, stock: stock || 0, category,
    image: document.getElementById('pm-image').value.trim()
  };

  const url = editingProductId ? `${API}/api/products/${editingProductId}` : `${API}/api/products`;
  const method = editingProductId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.success) { err.textContent = data.message; return; }
    document.getElementById('product-modal').classList.add('hidden');
    await loadProducts();
    loadAdminProducts();
  } catch { err.textContent = 'Server error.'; }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  await fetch(`${API}/api/products/${id}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${token}` }
  });
  await loadProducts();
  loadAdminProducts();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.getElementById('product-modal').classList.add('hidden');
    document.getElementById('success-modal').classList.add('hidden');
  }
});
