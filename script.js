const categoryIcons = {
  electronics: 'icons/4k-display-svgrepo-com.svg',
  fashion: 'icons/verified-user-svgrepo-com.svg',
  home: 'icons/website-home-page-svgrepo-com.svg',
  sports: 'icons/1st-medal-svgrepo-com.svg'
};

function isVideo(url) {
  return /\.(mp4|webm|mov|avi|mkv)(\?.*)?$/i.test(url);
}

function mediaTag(url, alt, cls) {
  if (!url) return '';
  if (isVideo(url)) {
    return '<video src="' + url + '" autoplay loop muted playsinline class="' + cls + '"></video>';
  }
  return '<img src="' + url + '" alt="' + alt + '" class="' + cls + '">';
}

let products = [];

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    products = await res.json();
  } catch {
    console.error('Failed to load products from server');
  }
}

let cart = JSON.parse(localStorage.getItem('cart')) || [];

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartUI();
}

function updateCartUI() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll('#cartCount').forEach(el => { el.textContent = count; });
  renderCartItems();
}

function renderCartItems() {
  const container = document.getElementById('cartItems');
  if (!container) return;
  if (cart.length === 0) {
    container.innerHTML = '<div class="cart-empty"><img src="icons/add-to-cart-svgrepo-com.svg" alt="" class="icon-svg-lg"><br>السلة فارغة</div>';
    document.getElementById('cartTotal').textContent = '0';
    return;
  }
  let html = '';
  let total = 0;
  cart.forEach(item => {
    total += item.price * item.qty;
    html += `
      <div class="cart-item">
        <div class="cart-item-img">${item.image ? mediaTag(item.image, item.name, '') : '<img src="' + (categoryIcons[item.category] || 'icons/verified-badge-svgrepo-com.svg') + '" alt="' + item.name + '">'}</div>
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <p>$${item.price} × ${item.qty}</p>
        </div>
        <button class="cart-item-remove" data-id="${item.id}">
          <img src="icons/delete-circled-outline-svgrepo-com.svg" alt="حذف" class="icon-svg-sm">
        </button>
      </div>`;
  });
  container.innerHTML = html;
  document.getElementById('cartTotal').textContent = total.toFixed(2);
  container.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      cart = cart.filter(item => item.id !== id);
      saveCart();
      showToast('تم إزالة المنتج من السلة', 'icons/delete-circled-outline-svgrepo-com.svg');
    });
  });
}

function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;
  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  saveCart();
  showToast(`تمت إضافة "${product.name}" إلى السلة`, 'icons/add-to-cart-svgrepo-com.svg');
  openCart();
}

function showToast(msg, icon) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = icon ? `<img src="${icon}" alt="" class="icon-svg-sm"> ${msg}` : msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function openCart() {
  document.getElementById('cartOverlay')?.classList.add('open');
  document.getElementById('cartSidebar')?.classList.add('open');
}

function closeCart() {
  document.getElementById('cartOverlay')?.classList.remove('open');
  document.getElementById('cartSidebar')?.classList.remove('open');
}

function renderProducts(containerId, list) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (list.length === 0) {
    container.innerHTML = '<p style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-secondary)">لا توجد منتجات</p>';
    return;
  }
  container.innerHTML = list.map(p => `
    <div class="product-card">
      <div class="product-image">${p.image ? mediaTag(p.image, p.name, '') : '<img src="' + (categoryIcons[p.category] || 'icons/verified-badge-svgrepo-com.svg') + '" alt="' + p.name + '">'}
      </div>
      <div class="product-info">
        <h3>${p.sticker ? '<img src="' + p.sticker + '" class="product-name-sticker" alt=""> ' : ''}${p.name}</h3>
        <p class="product-category">${getCategoryName(p.category)}</p>
        <p class="product-price">$${p.price.toFixed(2)}</p>
        <button class="add-to-cart" data-id="${p.id}">
          <img src="icons/add-to-cart-svgrepo-com.svg" alt="أضف" class="icon-svg-sm"> أضف إلى السلة
        </button>
      </div>
    </div>
  `).join('');
  container.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', function() {
      const orig = this.innerHTML;
      this.innerHTML = '<img src="icons/check-svgrepo-com.svg" alt="تم" class="icon-svg-sm"> تم';
      this.classList.add('added');
      setTimeout(() => {
        this.innerHTML = orig;
        this.classList.remove('added');
      }, 1500);
      addToCart(parseInt(this.dataset.id));
    });
  });
}

function getCategoryName(cat) {
  const map = { electronics: 'إلكترونيات', fashion: 'أزياء', home: 'منزل', sports: 'رياضة' };
  return map[cat] || cat;
}

async function initHomePage() {
  await loadProducts();
  const featured = products.slice(0, 8);
  renderProducts('featuredProducts', featured);
}

let currentFilter = 'all';
let currentSearch = '';

async function initShopPage() {
  await loadProducts();
  const urlParams = new URLSearchParams(window.location.search);
  const catParam = urlParams.get('cat');
  if (catParam) {
    currentFilter = catParam;
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === catParam);
    });
  }
  filterAndRender();

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentFilter = this.dataset.filter;
      filterAndRender();
    });
  });

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      currentSearch = this.value.trim().toLowerCase();
      filterAndRender();
    });
  }
}

function filterAndRender() {
  let filtered = [...products];
  if (currentFilter !== 'all') {
    filtered = filtered.filter(p => p.category === currentFilter);
  }
  if (currentSearch) {
    filtered = filtered.filter(p => p.name.toLowerCase().includes(currentSearch));
  }
  renderProducts('shopProducts', filtered);
}

async function initDetailPage() {
  await loadProducts();
  const urlParams = new URLSearchParams(window.location.search);
  const id = parseInt(urlParams.get('id'));
  const product = products.find(p => p.id === id) || products[0];

  if (product.sticker) {
    document.getElementById('detailTitle').innerHTML = '<img src="' + product.sticker + '" class="product-name-sticker" style="width:36px;height:36px;" alt=""> ' + product.name;
  } else {
    document.getElementById('detailTitle').textContent = product.name;
  }
  document.getElementById('detailCategory').textContent = getCategoryName(product.category);
  document.getElementById('detailPrice').textContent = `$${product.price.toFixed(2)}`;
  document.getElementById('detailDesc').textContent = `منتج ${product.name} عالي الجودة. مثالي للاستخدام اليومي، متوفر بتصميم عصري وألوان متعددة.`;

  const imgEl = document.querySelector('.product-img-placeholder');
  if (imgEl) {
    if (product.image) {
      if (isVideo(product.image)) {
        imgEl.innerHTML = '<video src="' + product.image + '" autoplay loop muted playsinline style="max-width:100%;max-height:300px;border-radius:12px;"></video>';
      } else {
        imgEl.innerHTML = '<img src="' + product.image + '" alt="' + product.name + '" style="max-width:100%;max-height:300px;border-radius:12px;">';
      }
    } else {
      imgEl.innerHTML = '<img src="' + (categoryIcons[product.category] || 'icons/verified-badge-svgrepo-com.svg') + '" alt="' + product.name + '" class="icon-svg-xl">';
    }
    if (product.sticker) {
      // sticker shown next to title instead
    }
  }

  const addBtn = document.getElementById('addToCartDetail');
  if (addBtn) {
    addBtn.addEventListener('click', function() {
      const orig = this.innerHTML;
      this.innerHTML = '<img src="icons/check-svgrepo-com.svg" alt="تم" class="icon-svg-sm"> تمت الإضافة';
      setTimeout(() => { this.innerHTML = orig; }, 1500);
      addToCart(product.id);
    });
  }
}

function initNav() {
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => links.classList.remove('open'));
    });
  }
}

function initTheme() {
  const themeToggle = document.getElementById('theme-toggle');
  const htmlElement = document.documentElement;
  if (!themeToggle) return;

  if (localStorage.getItem('theme') === 'dark') {
    htmlElement.setAttribute('data-theme', 'dark');
    themeToggle.checked = true;
  }

  themeToggle.addEventListener('change', function() {
    if (this.checked) {
      htmlElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      htmlElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
  });
}

function initCartEvents() {
  document.getElementById('cartBtn')?.addEventListener('click', openCart);
  document.getElementById('cartClose')?.addEventListener('click', closeCart);
  document.getElementById('cartOverlay')?.addEventListener('click', closeCart);
  document.getElementById('checkoutBtn')?.addEventListener('click', () => {
    if (cart.length === 0) {
      showToast('السلة فارغة', 'icons/add-to-cart-svgrepo-com.svg');
      return;
    }
    showToast('تم إتمام الطلب بنجاح!', 'icons/verified-badge-svgrepo-com.svg');
    cart = [];
    saveCart();
    closeCart();
  });
}

function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    showToast('تم إرسال رسالتك بنجاح! سنتواصل معك قريباً.', 'icons/chat-bubble-svgrepo-com.svg');
    this.reset();
  });
}

document.addEventListener('DOMContentLoaded', function() {
  initTheme();
  initNav();
  initCartEvents();
  updateCartUI();

  if (document.getElementById('featuredProducts')) initHomePage();
  if (document.getElementById('shopProducts')) initShopPage();
  if (document.getElementById('productDetail')) initDetailPage();
  initContactForm();
});
