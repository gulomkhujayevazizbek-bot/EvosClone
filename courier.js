(function () {
  const courierLoginBox = document.getElementById('courierLoginBox');
  const courierDashboard = document.getElementById('courierDashboard');
  const courierLoginForm = document.getElementById('courierLoginForm');
  const courierRegisterForm = document.getElementById('courierRegisterForm');
  const courierOtpForm = document.getElementById('courierOtpForm');
  const courierAuthForms = document.getElementById('courierAuthForms');
  const courierOtpBox = document.getElementById('courierOtpBox');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const cancelOtpBtn = document.getElementById('cancelOtpBtn');
  const otpCodePreview = document.getElementById('otpCodePreview');
  const courierLogoutBtn = document.getElementById('courierLogoutBtn');
  const courierWelcome = document.getElementById('courierWelcome');
  const courierSubline = document.getElementById('courierSubline');
  const courierStats = document.getElementById('courierStats');
  const courierOrders = document.getElementById('courierOrders');
  const courierFilters = document.getElementById('courierFilters');
  const toast = document.getElementById('toast');

  let activeFilter = 'all';

  const filters = [
    { id: 'all', label: 'Barchasi' },
    { id: 'new', label: 'Yangi' },
    { id: 'accepted', label: 'Qabul qilingan' },
    { id: 'on_way', label: 'Yo‘lda' },
    { id: 'delivered', label: 'Yetkazib berildi' },
  ];

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2400);
  }

  function currentCourier() {
    return window.AppStore.getCourierSession().username;
  }

  function getCurrentCourierRecord() {
    return window.AppStore.getCourierByUsername(currentCourier());
  }

  function ensureValidSession() {
    const session = window.AppStore.getCourierSession();
    if (!session.loggedIn) return;
    const courier = window.AppStore.getCourierByUsername(session.username);
    if (!courier || courier.status !== 'approved') {
      window.AppStore.clearCourierSession();
      showToast('Akkauntingiz admin tomonidan o‘chirildi yoki bloklandi.');
    }
  }

  function updateOtpPreview() {
    const session = window.AppStore.getCourierSession();
    otpCodePreview.textContent = session.code || '000000';
  }

  function updateAuthView() {
    ensureValidSession();
    const session = window.AppStore.getCourierSession();

    courierLoginBox.classList.toggle('hidden', session.loggedIn);
    courierDashboard.classList.toggle('hidden', !session.loggedIn);

    if (!session.loggedIn) {
      const otpStage = session.stage === 'otp';
      courierAuthForms.classList.toggle('hidden', otpStage);
      courierOtpBox.classList.toggle('hidden', !otpStage);
      if (otpStage) {
        updateOtpPreview();
      }
      return;
    }

    const courier = getCurrentCourierRecord();
    const title = courier ? `${courier.fullName} (${courier.username})` : `${session.fullName || session.username}`;
    courierWelcome.textContent = title;
    courierSubline.textContent = courier?.twoFactorEnabled
      ? '2-bosqichli himoya yoqilgan. Biriktirilgan va yangi buyurtmalarni boshqarish mumkin.'
      : 'Biriktirilgan va yangi buyurtmalarni boshqarish mumkin.';
    renderAll();
  }

  function getVisibleOrders() {
    const username = currentCourier();
    const allOrders = window.AppStore.getOrders();

    const available = allOrders.filter((order) => {
      const belongsToCourier = order.courier === username;
      const unassignedAndNew = !order.courier && order.status === 'new';
      return belongsToCourier || unassignedAndNew;
    });

    if (activeFilter === 'all') return available;
    return available.filter((order) => order.status === activeFilter);
  }

  function renderFilters() {
    courierFilters.innerHTML = filters.map((filter) => `
      <button class="status-chip ${activeFilter === filter.id ? 'active' : ''}" data-filter="${filter.id}">
        ${filter.label}
      </button>
    `).join('');
  }

  function renderStats() {
    const courier = getCurrentCourierRecord();
    const username = currentCourier();
    const orders = window.AppStore.getOrders();

    const ownOrders = orders.filter((order) => order.courier === username);
    const availableNew = orders.filter((order) => !order.courier && order.status === 'new').length;

    courierStats.innerHTML = [
      { label: 'Menga biriktirilgan', value: ownOrders.length },
      { label: 'Bo‘sh yangi buyurtmalar', value: availableNew },
      { label: 'Qabul qilingan', value: ownOrders.filter((o) => o.status === 'accepted').length },
      { label: 'Yo‘lda', value: ownOrders.filter((o) => o.status === 'on_way').length },
      { label: 'Yetkazib berildi', value: ownOrders.filter((o) => o.status === 'delivered').length },
      { label: '2FA holati', value: courier?.twoFactorEnabled ? 'Yoqilgan' : 'O‘chiq' },
    ].map((item) => `
      <article class="stat-card">
        <strong>${item.value}</strong>
        <span class="muted">${item.label}</span>
      </article>
    `).join('');
  }

  function productLines(order) {
    return order.items.map((item) => `
      <div class="order-summary">
        <span>${item.titles.uz}</span>
        <strong>${item.quantity} × ${window.AppStore.currency(item.price)}</strong>
      </div>
    `).join('');
  }

  function buildActions(order) {
    const username = currentCourier();
    const actions = [];
    const lockedToOtherCourier = order.courier && order.courier !== username;

    if (lockedToOtherCourier) return '';

    if (!order.courier && order.status === 'new') {
      actions.push(`<button class="btn btn--primary" data-action="accept" data-id="${order.id}">Qabul qilish</button>`);
    }

    if (order.courier === username && order.status === 'accepted') {
      actions.push(`<button class="btn btn--dark" data-action="on_way" data-id="${order.id}">Yo‘lda</button>`);
    }

    if (order.courier === username && order.status === 'on_way') {
      actions.push(`<button class="btn btn--primary" data-action="delivered" data-id="${order.id}">Yetkazib berildi</button>`);
    }

    if (order.courier === username && order.status === 'new') {
      actions.push(`<button class="btn btn--primary" data-action="accept" data-id="${order.id}">Qabul qilish</button>`);
    }

    return actions.join('');
  }

  function renderOrders() {
    const orders = getVisibleOrders();

    if (!orders.length) {
      courierOrders.innerHTML = `<div class="empty-state"><p>Ko‘rsatish uchun buyurtmalar yo‘q.</p></div>`;
      return;
    }

    courierOrders.innerHTML = orders.map((order) => `
      <article class="order-card">
        <div class="order-summary">
          <h3>${order.id}</h3>
          <span class="status-badge ${window.AppStore.orderStatusClass(order.status)}">${window.AppStore.orderStatusLabel(order.status)}</span>
        </div>
        <div class="order-meta">
          <span class="chip">Mijoz: ${order.customerName}</span>
          <span class="chip">Telefon: ${order.phone}</span>
          <span class="chip">Kuryer: ${order.courier ? window.AppStore.getCourierDisplayName(order.courier) : 'Biriktirilmagan'}</span>
        </div>
        <div class="meta-list">
          <span><strong>Manzil:</strong> ${order.address}</span>
          <span><strong>Izoh:</strong> ${order.comment || '—'}</span>
          <span><strong>Vaqt:</strong> ${new Date(order.createdAt).toLocaleString('uz-UZ')}</span>
        </div>
        <div class="order-products">
          ${productLines(order)}
        </div>
        <div class="order-summary">
          <strong>${window.AppStore.currency(order.total)}</strong>
          <span>${order.itemCount} ta mahsulot</span>
        </div>
        <div class="order-actions">
          ${buildActions(order)}
        </div>
      </article>
    `).join('');
  }

  function renderAll() {
    renderFilters();
    renderStats();
    renderOrders();
  }

  courierLoginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = courierLoginForm.elements.username.value.trim().toLowerCase();
    const password = courierLoginForm.elements.password.value;
    const result = await window.AppStore.authenticateCourier(username, password);

    if (!result.ok) {
      showToast(result.message);
      return;
    }

    courierLoginForm.reset();
    updateAuthView();

    if (result.requiresTwoFactor) {
      showToast('2-bosqichli kod yuborildi.');
      return;
    }

    showToast(`Xush kelibsiz, ${result.courier.fullName}.`);
  });

  courierRegisterForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = courierRegisterForm.elements;
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    if (password !== confirmPassword) {
      showToast('Parollar mos emas.');
      return;
    }

    const result = await window.AppStore.registerCourier({
      fullName: form.fullName.value,
      username: form.username.value,
      phone: form.phone.value,
      password,
      twoFactorEnabled: form.twoFactorEnabled.checked,
    });

    if (!result.ok) {
      showToast(result.message);
      return;
    }

    courierRegisterForm.reset();
    showToast(result.message);
  });

  courierOtpForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = courierOtpForm.elements.otp.value.trim();
    const result = window.AppStore.verifyCourierTwoFactor(code);

    if (!result.ok) {
      showToast(result.message);
      updateAuthView();
      return;
    }

    courierOtpForm.reset();
    updateAuthView();
    showToast(`Tasdiqlandi. Xush kelibsiz, ${result.courier.fullName}.`);
  });

  resendOtpBtn.addEventListener('click', () => {
    const result = window.AppStore.resendCourierTwoFactor();
    if (!result.ok) {
      showToast(result.message);
      updateAuthView();
      return;
    }
    updateAuthView();
    showToast('Yangi OTP yaratildi.');
  });

  cancelOtpBtn.addEventListener('click', () => {
    window.AppStore.clearCourierSession();
    courierOtpForm.reset();
    updateAuthView();
    showToast('2-bosqichli kirish bekor qilindi.');
  });

  courierLogoutBtn.addEventListener('click', () => {
    window.AppStore.clearCourierSession();
    updateAuthView();
    showToast('Courier paneldan chiqildi.');
  });

  courierFilters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    activeFilter = button.dataset.filter;
    renderAll();
  });

  courierOrders.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const orderId = button.dataset.id;
    const username = currentCourier();

    if (action === 'accept') {
      window.AppStore.assignCourier(orderId, username);
      window.AppStore.updateOrderStatus(orderId, 'accepted', username);
      showToast('Buyurtma qabul qilindi.');
    }

    if (action === 'on_way') {
      window.AppStore.updateOrderStatus(orderId, 'on_way', username);
      showToast('Buyurtma yo‘lga chiqdi.');
    }

    if (action === 'delivered') {
      window.AppStore.updateOrderStatus(orderId, 'delivered', username);
      showToast('Buyurtma yetkazildi deb belgilandi.');
    }

    renderAll();
  });

  window.addEventListener('storage', (event) => {
    const watched = [
      window.AppStore.STORAGE_KEYS.orders,
      window.AppStore.STORAGE_KEYS.couriers,
      window.AppStore.STORAGE_KEYS.courierSession,
    ];
    if (watched.includes(event.key)) {
      updateAuthView();
    }
  });

  updateAuthView();
})();
