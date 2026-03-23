(function () {
  const adminLoginBox = document.getElementById('adminLoginBox');
  const adminDashboard = document.getElementById('adminDashboard');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');
  const mealForm = document.getElementById('mealForm');
  const resetMealFormBtn = document.getElementById('resetMealFormBtn');
  const adminMealsTable = document.getElementById('adminMealsTable');
  const ordersTable = document.getElementById('ordersTable');
  const adminStats = document.getElementById('adminStats');
  const menuCountBadge = document.getElementById('menuCountBadge');
  const orderCountBadge = document.getElementById('orderCountBadge');
  const pendingCourierCountBadge = document.getElementById('pendingCourierCountBadge');
  const approvedCourierCountBadge = document.getElementById('approvedCourierCountBadge');
  const pendingCouriersTable = document.getElementById('pendingCouriersTable');
  const approvedCouriersTable = document.getElementById('approvedCouriersTable');
  const adminSearchInput = document.getElementById('adminSearchInput');
  const toast = document.getElementById('toast');

  let searchTerm = '';

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2400);
  }

  function updateAuthView() {
    const session = window.AppStore.getAdminSession();
    adminLoginBox.classList.toggle('hidden', session.loggedIn);
    adminDashboard.classList.toggle('hidden', !session.loggedIn);
    if (session.loggedIn) {
      renderAll();
    }
  }

  function twoFactorBadge(enabled) {
    return `<span class="status-badge ${enabled ? 'status-accepted' : 'status-new'}">${enabled ? 'Yoqilgan' : 'O‘chiq'}</span>`;
  }

  function courierSourceLabel(source) {
    const labels = {
      seed: 'Tizimniki',
      self_registered: 'Registratsiya',
      legacy: 'Eski yozuv',
    };
    return labels[source] || source || '—';
  }

  function renderStats() {
    const menu = window.AppStore.getMenu();
    const orders = window.AppStore.getOrders();
    const approvedCouriers = window.AppStore.getApprovedCouriers();
    const pendingCouriers = window.AppStore.getPendingCouriers();
    const revenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);

    adminStats.innerHTML = [
      { label: 'Taomlar soni', value: menu.length },
      { label: 'Tushgan buyurtmalar', value: orders.length },
      { label: 'Yangi buyurtmalar', value: orders.filter((order) => order.status === 'new').length },
      { label: 'Tasdiqlangan kuryerlar', value: approvedCouriers.length },
      { label: 'Kutilayotgan so‘rovlar', value: pendingCouriers.length },
      { label: 'Umumiy aylanma', value: window.AppStore.currency(revenue) },
    ].map((item) => `
      <article class="stat-card">
        <strong>${item.value}</strong>
        <span class="muted">${item.label}</span>
      </article>
    `).join('');
  }

  function getFilteredMeals() {
    const menu = window.AppStore.getMenu();
    if (!searchTerm.trim()) return menu;
    const q = searchTerm.toLowerCase();
    return menu.filter((item) => [
      item.titles.uz,
      item.titles.ru,
      item.titles.en,
      item.category,
    ].some((value) => String(value).toLowerCase().includes(q)));
  }

  function renderMealsTable() {
    const meals = getFilteredMeals();
    menuCountBadge.textContent = `${meals.length} ta`;

    adminMealsTable.innerHTML = meals.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>
          <strong>${item.titles.uz}</strong>
          <div class="muted">${item.titles.en}</div>
        </td>
        <td>${window.AppData.categories[item.category]?.uz || item.category}</td>
        <td>${window.AppStore.currency(item.price)}</td>
        <td>
          <div class="table-actions">
            <button class="mini-btn mini-btn--primary" data-action="edit" data-id="${item.id}">Tahrirlash</button>
            <button class="mini-btn mini-btn--danger" data-action="delete" data-id="${item.id}">O‘chirish</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function orderProductsMarkup(order) {
    return order.items.map((item) => `${item.titles.uz} × ${item.quantity}`).join('<br>');
  }

  function renderOrdersTable() {
    const orders = window.AppStore.getOrders();
    const approvedCouriers = window.AppStore.getApprovedCouriers();
    orderCountBadge.textContent = `${orders.length} ta`;

    if (!orders.length) {
      ordersTable.innerHTML = `
        <tr>
          <td colspan="7"><div class="empty-state"><p>Hozircha buyurtmalar mavjud emas.</p></div></td>
        </tr>
      `;
      return;
    }

    ordersTable.innerHTML = orders.map((order) => `
      <tr>
        <td><strong>${order.id}</strong></td>
        <td>
          <strong>${order.customerName}</strong>
          <div class="muted">${order.phone}</div>
          <div class="muted">${order.address}</div>
        </td>
        <td>${orderProductsMarkup(order)}</td>
        <td>${window.AppStore.currency(order.total)}</td>
        <td>
          <span class="status-badge ${window.AppStore.orderStatusClass(order.status)}">
            ${window.AppStore.orderStatusLabel(order.status)}
          </span>
        </td>
        <td>${order.courier ? window.AppStore.getCourierDisplayName(order.courier) : 'Biriktirilmagan'}</td>
        <td>
          <select class="input order-courier-select" data-order-id="${order.id}">
            <option value="">Tanlang</option>
            ${approvedCouriers.map((courier) => `
              <option value="${courier.username}" ${order.courier === courier.username ? 'selected' : ''}>${courier.fullName} (${courier.username})</option>
            `).join('')}
          </select>
        </td>
      </tr>
    `).join('');
  }

  function renderPendingCouriersTable() {
    const couriers = window.AppStore.getPendingCouriers();
    pendingCourierCountBadge.textContent = `${couriers.length} ta`;

    if (!couriers.length) {
      pendingCouriersTable.innerHTML = `
        <tr>
          <td colspan="6"><div class="empty-state"><p>Yangi registratsiya so‘rovlari yo‘q.</p></div></td>
        </tr>
      `;
      return;
    }

    pendingCouriersTable.innerHTML = couriers.map((courier) => `
      <tr>
        <td>
          <strong>${courier.fullName}</strong>
          <div class="muted">${new Date(courier.createdAt).toLocaleString('uz-UZ')}</div>
        </td>
        <td>${courier.username}</td>
        <td>${courier.phone}</td>
        <td>${twoFactorBadge(courier.twoFactorEnabled)}</td>
        <td><span class="status-badge status-new">Kutilmoqda</span></td>
        <td>
          <div class="table-actions">
            <button class="mini-btn mini-btn--primary" data-courier-action="approve" data-username="${courier.username}">Tasdiqlash</button>
            <button class="mini-btn mini-btn--danger" data-courier-action="reject" data-username="${courier.username}">Rad etish</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function renderApprovedCouriersTable() {
    const couriers = window.AppStore.getApprovedCouriers();
    approvedCourierCountBadge.textContent = `${couriers.length} ta`;

    if (!couriers.length) {
      approvedCouriersTable.innerHTML = `
        <tr>
          <td colspan="6"><div class="empty-state"><p>Tasdiqlangan kuryerlar mavjud emas.</p></div></td>
        </tr>
      `;
      return;
    }

    approvedCouriersTable.innerHTML = couriers.map((courier) => `
      <tr>
        <td>
          <strong>${courier.fullName}</strong>
          <div class="muted">${courier.approvedAt ? new Date(courier.approvedAt).toLocaleString('uz-UZ') : '—'}</div>
        </td>
        <td>${courier.username}</td>
        <td>${courier.phone || '—'}</td>
        <td>${twoFactorBadge(courier.twoFactorEnabled)}</td>
        <td>${courierSourceLabel(courier.source)}</td>
        <td>
          <div class="table-actions">
            <button class="mini-btn mini-btn--primary" data-courier-action="toggle-2fa" data-username="${courier.username}">${courier.twoFactorEnabled ? '2FA o‘chirish' : '2FA yoqish'}</button>
            <button class="mini-btn mini-btn--danger" data-courier-action="reject" data-username="${courier.username}">Bloklash</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function fillMealForm(item) {
    mealForm.elements.id.value = item.id;
    mealForm.elements.titleUz.value = item.titles.uz;
    mealForm.elements.titleRu.value = item.titles.ru;
    mealForm.elements.titleEn.value = item.titles.en;
    mealForm.elements.category.value = item.category;
    mealForm.elements.price.value = item.price;
    mealForm.elements.badge.value = item.badge || '';
    mealForm.elements.descriptionUz.value = item.descriptions.uz;
    mealForm.elements.descriptionRu.value = item.descriptions.ru;
    mealForm.elements.descriptionEn.value = item.descriptions.en;
    mealForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function resetMealForm() {
    mealForm.reset();
    mealForm.elements.id.value = '';
    mealForm.elements.category.value = 'lavash';
  }

  function renderAll() {
    renderStats();
    renderMealsTable();
    renderOrdersTable();
    renderPendingCouriersTable();
    renderApprovedCouriersTable();
  }

  adminLoginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = adminLoginForm.elements.password.value;
    const result = await window.AppStore.verifyAdminPassword(password);
    if (!result.ok) {
      showToast(result.message);
      return;
    }
    window.AppStore.setAdminSession({ loggedIn: true });
    adminLoginForm.reset();
    updateAuthView();
    showToast('Admin panelga kirildi.');
  });

  adminLogoutBtn.addEventListener('click', () => {
    window.AppStore.clearAdminSession();
    updateAuthView();
    showToast('Admin paneldan chiqildi.');
  });

  mealForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = mealForm.elements;
    const id = form.id.value || `meal-${Date.now()}`;
    const category = form.category.value;

    const item = {
      id,
      category,
      badge: form.badge.value.trim() || 'Yangi',
      price: Number(form.price.value),
      emoji: window.AppData.categories[category]?.emoji || '🍽️',
      titles: {
        uz: form.titleUz.value.trim(),
        ru: form.titleRu.value.trim(),
        en: form.titleEn.value.trim(),
      },
      descriptions: {
        uz: form.descriptionUz.value.trim(),
        ru: form.descriptionRu.value.trim(),
        en: form.descriptionEn.value.trim(),
      },
    };

    window.AppStore.upsertMenuItem(item);
    resetMealForm();
    renderAll();
    showToast('Taom saqlandi.');
  });

  resetMealFormBtn.addEventListener('click', resetMealForm);

  adminMealsTable.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const menu = window.AppStore.getMenu();
    const item = menu.find((meal) => meal.id === button.dataset.id);
    if (!item) return;

    if (button.dataset.action === 'edit') {
      fillMealForm(item);
      return;
    }

    if (button.dataset.action === 'delete') {
      const confirmed = window.confirm(`"${item.titles.uz}" ni o‘chirmoqchimisiz?`);
      if (!confirmed) return;
      window.AppStore.removeMenuItem(item.id);
      renderAll();
      showToast('Taom o‘chirildi.');
    }
  });

  ordersTable.addEventListener('change', (event) => {
    const select = event.target.closest('.order-courier-select');
    if (!select) return;
    if (!select.value) return;
    window.AppStore.assignCourier(select.dataset.orderId, select.value);
    renderAll();
    showToast(`Buyurtma ${window.AppStore.getCourierDisplayName(select.value)} ga biriktirildi.`);
  });

  function handleCourierAdminAction(event) {
    const button = event.target.closest('[data-courier-action]');
    if (!button) return;

    const action = button.dataset.courierAction;
    const username = button.dataset.username;

    if (action === 'approve') {
      const courier = window.AppStore.approveCourier(username);
      renderAll();
      showToast(`${courier?.fullName || username} tasdiqlandi.`);
      return;
    }

    if (action === 'reject') {
      const confirmed = window.confirm(`${username} akkauntini bloklash/rad etishni tasdiqlaysizmi?`);
      if (!confirmed) return;
      const courier = window.AppStore.rejectCourier(username);
      renderAll();
      showToast(`${courier?.fullName || username} uchun kirish bekor qilindi.`);
      return;
    }

    if (action === 'toggle-2fa') {
      const courier = window.AppStore.toggleCourierTwoFactor(username);
      renderAll();
      showToast(`${courier?.fullName || username} uchun 2FA holati yangilandi.`);
    }
  }

  pendingCouriersTable.addEventListener('click', handleCourierAdminAction);
  approvedCouriersTable.addEventListener('click', handleCourierAdminAction);

  adminSearchInput.addEventListener('input', (event) => {
    searchTerm = event.target.value;
    renderMealsTable();
  });

  window.addEventListener('storage', (event) => {
    const watched = [
      window.AppStore.STORAGE_KEYS.orders,
      window.AppStore.STORAGE_KEYS.menu,
      window.AppStore.STORAGE_KEYS.couriers,
      window.AppStore.STORAGE_KEYS.adminSession,
    ];
    if (watched.includes(event.key)) {
      updateAuthView();
    }
  });

  updateAuthView();
})();
