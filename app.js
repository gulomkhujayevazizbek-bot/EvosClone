(function () {
  const menuGrid = document.getElementById('menuGrid');
  const categoryTabs = document.getElementById('categoryTabs');
  const partnersGrid = document.getElementById('partnersGrid');
  const cartItems = document.getElementById('cartItems');
  const cartDrawerItems = document.getElementById('cartDrawerItems');
  const itemsTotalCount = document.getElementById('itemsTotalCount');
  const grandTotal = document.getElementById('grandTotal');
  const drawerTotal = document.getElementById('drawerTotal');
  const cartCountBadge = document.getElementById('cartCountBadge');
  const searchInput = document.getElementById('searchInput');
  const checkoutForm = document.getElementById('checkoutForm');
  const clearCartBtn = document.getElementById('clearCartBtn');
  const toast = document.getElementById('toast');
  const cartToggle = document.getElementById('cartToggle');
  const cartCloseBtn = document.getElementById('cartCloseBtn');
  const cartDrawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('overlay');
  const goCheckoutBtn = document.getElementById('goCheckoutBtn');

  let state = {
    category: 'all',
    search: '',
  };

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function getCurrentLang() {
    return window.AppStore.getLanguage();
  }

  function getLocalizedTitle(item) {
    const lang = getCurrentLang();
    return item.titles[lang] || item.titles.uz;
  }

  function getLocalizedDescription(item) {
    const lang = getCurrentLang();
    return item.descriptions[lang] || item.descriptions.uz;
  }

  function getFilteredMenu() {
    const menu = window.AppStore.getMenu();
    return menu.filter((item) => {
      const matchCategory = state.category === 'all' ? true : item.category === state.category;
      const query = state.search.trim().toLowerCase();
      const titleMatch = Object.values(item.titles).some((title) => title.toLowerCase().includes(query));
      const descriptionMatch = Object.values(item.descriptions).some((text) => text.toLowerCase().includes(query));
      const matchQuery = !query || titleMatch || descriptionMatch;
      return matchCategory && matchQuery;
    });
  }

  function renderCategories() {
    const categories = ['all', 'lavash', 'burger', 'drink'];
    categoryTabs.innerHTML = categories.map((category) => `
      <button class="category-tab ${state.category === category ? 'active' : ''}" data-category="${category}">
        ${window.I18N.getCategoryLabel(category)}
      </button>
    `).join('');
  }

  function mediaClass(category) {
    const map = {
      lavash: 'media-lavash',
      burger: 'media-burger',
      drink: 'media-drink',
    };
    return map[category] || 'media-lavash';
  }

  function renderMenu() {
    const products = getFilteredMenu();

    if (!products.length) {
      menuGrid.innerHTML = `
        <div class="empty-state">
          <strong>0</strong>
          <p>${window.I18N.t('searchPlaceholder')}</p>
        </div>
      `;
      return;
    }

    menuGrid.innerHTML = products.map((item) => `
      <article class="menu-card">
        <div class="menu-card__media ${mediaClass(item.category)}">
          <span class="menu-card__badge">${item.badge || window.I18N.getCategoryLabel(item.category)}</span>
          <div class="menu-card__emoji">${item.emoji || '🍽️'}</div>
        </div>
        <div class="menu-card__body">
          <div class="menu-card__row">
            <div>
              <h3>${getLocalizedTitle(item)}</h3>
              <p class="muted">${window.I18N.getCategoryLabel(item.category)}</p>
            </div>
            <div class="price-tag">${window.AppStore.currency(item.price)}</div>
          </div>
          <p class="muted">${getLocalizedDescription(item)}</p>
          <div class="card-actions">
            <button class="btn btn--primary add-to-cart-btn" data-id="${item.id}">${window.I18N.t('addToCart')}</button>
          </div>
        </div>
      </article>
    `).join('');
  }

  function renderPartners() {
    const lang = getCurrentLang();
    partnersGrid.innerHTML = window.AppData.partners.map((partner) => `
      <article class="partner-card">
        <div class="partner-logo">${partner.initials}</div>
        <div>
          <h3>${partner.name}</h3>
        </div>
        <div class="partner-meta">
          <span>${window.I18N.t('partnerSector', lang)}: ${partner.sector}</span>
          <span>${partner.city}</span>
        </div>
      </article>
    `).join('');
  }

  function renderCartList(targetNode, detailedCart) {
    if (!detailedCart.length) {
      targetNode.innerHTML = `<div class="empty-state"><p>${window.I18N.t('emptyCart')}</p></div>`;
      return;
    }

    targetNode.innerHTML = detailedCart.map((item) => `
      <article class="cart-item">
        <div class="cart-item__media ${mediaClass(item.category)}">${item.emoji || '🍽️'}</div>
        <div>
          <h3>${getLocalizedTitle(item)}</h3>
          <p class="muted">${window.AppStore.currency(item.price)} × ${item.quantity}</p>
          <p class="muted">${window.AppStore.currency(item.price * item.quantity)}</p>
        </div>
        <div class="qty-control">
          <button class="cart-qty-btn" data-id="${item.id}" data-delta="-1">−</button>
          <span>${item.quantity}</span>
          <button class="cart-qty-btn" data-id="${item.id}" data-delta="1">+</button>
        </div>
      </article>
    `).join('');
  }

  function renderCart() {
    const detailedCart = window.AppStore.getCartDetailed();
    const totals = window.AppStore.cartTotals();
    renderCartList(cartItems, detailedCart);
    renderCartList(cartDrawerItems, detailedCart);
    itemsTotalCount.textContent = `${totals.quantity} ${window.I18N.t('itemWord')}`;
    grandTotal.textContent = window.AppStore.currency(totals.total);
    drawerTotal.textContent = window.AppStore.currency(totals.total);
    cartCountBadge.textContent = totals.quantity;
  }

  function openDrawer() {
    cartDrawer.classList.add('open');
    overlay.classList.add('show');
  }

  function closeDrawer() {
    cartDrawer.classList.remove('open');
    overlay.classList.remove('show');
  }

  function bindLanguage() {
    document.querySelectorAll('.lang-btn').forEach((button) => {
      button.addEventListener('click', () => {
        window.AppStore.setLanguage(button.dataset.lang);
        rerender();
      });
    });
  }

  function rerender() {
    window.I18N.applyPageTranslations();
    renderCategories();
    renderMenu();
    renderPartners();
    renderCart();
  }

  categoryTabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.dataset.category;
    renderCategories();
    renderMenu();
  });

  menuGrid.addEventListener('click', (event) => {
    const button = event.target.closest('.add-to-cart-btn');
    if (!button) return;
    window.AppStore.addToCart(button.dataset.id);
    renderCart();
    showToast(window.I18N.t('addedToCart'));
  });

  [cartItems, cartDrawerItems].forEach((node) => {
    node.addEventListener('click', (event) => {
      const button = event.target.closest('.cart-qty-btn');
      if (!button) return;
      const delta = Number(button.dataset.delta);
      window.AppStore.updateCartQuantity(button.dataset.id, delta);
      renderCart();
    });
  });

  searchInput.addEventListener('input', (event) => {
    state.search = event.target.value;
    renderMenu();
  });

  clearCartBtn.addEventListener('click', () => {
    window.AppStore.clearCart();
    renderCart();
    showToast(window.I18N.t('cartCleared'));
  });

  checkoutForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const totals = window.AppStore.cartTotals();
    if (!totals.quantity) {
      showToast(window.I18N.t('validationCart'));
      return;
    }

    const formData = new FormData(checkoutForm);
    const payload = {
      customerName: String(formData.get('customerName') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      address: String(formData.get('address') || '').trim(),
      comment: String(formData.get('comment') || '').trim(),
    };

    if (!payload.customerName || !payload.phone || !payload.address) {
      showToast(window.I18N.t('validationForm'));
      return;
    }

    window.AppStore.createOrder(payload);
    checkoutForm.reset();
    renderCart();
    closeDrawer();
    showToast(window.I18N.t('orderPlaced'));
  });

  cartToggle.addEventListener('click', openDrawer);
  cartCloseBtn.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  goCheckoutBtn.addEventListener('click', closeDrawer);

  window.addEventListener('storage', (event) => {
    const watchedKeys = [
      window.AppStore.STORAGE_KEYS.cart,
      window.AppStore.STORAGE_KEYS.menu,
      window.AppStore.STORAGE_KEYS.language,
    ];
    if (watchedKeys.includes(event.key)) {
      rerender();
    }
  });

  bindLanguage();
  rerender();
})();
