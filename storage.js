(function () {
  const STORAGE_KEYS = {
    menu: 'evosClone_menu',
    cart: 'evosClone_cart',
    orders: 'evosClone_orders',
    language: 'evosClone_language',
    adminSession: 'evosClone_adminSession',
    courierSession: 'evosClone_courierSession',
    couriers: 'evosClone_couriers',
    adminConfig: 'evosClone_adminConfig',
    authSecurity: 'evosClone_authSecurity',
  };

  const PASSWORD_ALGO = 'PBKDF2-SHA256-150000';
  const PBKDF2_ITERATIONS = 150000;
  const SESSION_TTL_MS = 60 * 60 * 1000;
  const OTP_TTL_MS = 2 * 60 * 1000;
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_MS = 15 * 60 * 1000;

  const DEFAULT_ADMIN_SESSION = {
    loggedIn: false,
    issuedAt: '',
    expiresAt: '',
  };

  const DEFAULT_COURIER_SESSION = {
    loggedIn: false,
    username: '',
    fullName: '',
    stage: 'login',
    twoFactorEnabled: false,
    code: '',
    expiresAt: '',
    issuedAt: '',
  };

  const DEFAULT_SECURITY_STATE = {
    admin: {
      failedAttempts: 0,
      lockUntil: '',
    },
    couriers: {},
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.error(`Storage read error for ${key}:`, error);
      return fallback;
    }
  }

  function safeWrite(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function randomHex(byteLength = 16) {
    const bytes = new Uint8Array(byteLength);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  function hexToBytes(hex) {
    return Uint8Array.from((hex || '').match(/.{1,2}/g) || [], (byte) => parseInt(byte, 16));
  }

  async function derivePasswordHash(password, saltHex) {
    const encoder = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      encoder.encode(String(password || '')),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const derived = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(saltHex),
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );

    return toHex(derived);
  }

  async function createPasswordRecord(password) {
    const passwordSalt = randomHex(16);
    const passwordHash = await derivePasswordHash(password, passwordSalt);
    return {
      passwordHash,
      passwordSalt,
      passwordAlgo: PASSWORD_ALGO,
    };
  }

  async function verifyPasswordRecord(record, plainPassword) {
    if (record?.passwordHash && record?.passwordSalt) {
      const candidateHash = await derivePasswordHash(plainPassword, record.passwordSalt);
      return {
        ok: candidateHash === record.passwordHash,
        needsUpgrade: false,
      };
    }

    if (record?.password) {
      return {
        ok: String(record.password) === String(plainPassword || ''),
        needsUpgrade: String(record.password) === String(plainPassword || ''),
      };
    }

    return { ok: false, needsUpgrade: false };
  }

  function getStrongPasswordError(password) {
    const value = String(password || '');
    if (value.length < 10) return 'Parol kamida 10 belgidan iborat bo‘lsin.';
    if (!/[a-z]/.test(value)) return 'Parolda kamida 1 ta kichik lotin harfi bo‘lsin.';
    if (!/[A-Z]/.test(value)) return 'Parolda kamida 1 ta katta lotin harfi bo‘lsin.';
    if (!/[0-9]/.test(value)) return 'Parolda kamida 1 ta raqam bo‘lsin.';
    if (!/[^A-Za-z0-9]/.test(value)) return 'Parolda kamida 1 ta maxsus belgi bo‘lsin.';
    return '';
  }

  function normalizeCourierRecord(record) {
    const username = String(record.username || '').trim().toLowerCase();
    return {
      id: record.id || `courier-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fullName: String(record.fullName || '').trim(),
      username,
      phone: String(record.phone || '').trim(),
      password: record.password ? String(record.password).trim() : '',
      passwordHash: String(record.passwordHash || '').trim(),
      passwordSalt: String(record.passwordSalt || '').trim(),
      passwordAlgo: String(record.passwordAlgo || '').trim(),
      twoFactorEnabled: Boolean(record.twoFactorEnabled),
      status: record.status || 'pending',
      createdAt: record.createdAt || new Date().toISOString(),
      approvedAt: record.approvedAt || '',
      approvedBy: record.approvedBy || '',
      source: record.source || 'self_registered',
      rejectedAt: record.rejectedAt || '',
    };
  }

  function initializeMenu() {
    const stored = safeRead(STORAGE_KEYS.menu, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      safeWrite(STORAGE_KEYS.menu, clone(window.AppData.defaultMenu));
    }
  }

  function initializeAdminConfig() {
    const stored = safeRead(STORAGE_KEYS.adminConfig, null);
    if (!stored || typeof stored !== 'object' || !stored.passwordHash || !stored.passwordSalt) {
      safeWrite(STORAGE_KEYS.adminConfig, clone(window.AppData.adminConfig));
    }
  }

  function initializeCouriers() {
    const stored = safeRead(STORAGE_KEYS.couriers, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      safeWrite(STORAGE_KEYS.couriers, clone(window.AppData.defaultCourierAccounts).map(normalizeCourierRecord));
      return;
    }

    const normalized = stored
      .filter(Boolean)
      .map((item) => {
        if (typeof item === 'string') {
          return normalizeCourierRecord({
            username: item,
            fullName: item,
            phone: '',
            password: item,
            status: 'approved',
            source: 'legacy',
          });
        }
        return normalizeCourierRecord(item);
      });

    safeWrite(STORAGE_KEYS.couriers, normalized);
  }

  function initializeSessions() {
    const adminSession = safeRead(STORAGE_KEYS.adminSession, null);
    if (!adminSession || typeof adminSession !== 'object') {
      safeWrite(STORAGE_KEYS.adminSession, DEFAULT_ADMIN_SESSION);
    }

    const courierSession = safeRead(STORAGE_KEYS.courierSession, null);
    if (!courierSession || typeof courierSession !== 'object') {
      safeWrite(STORAGE_KEYS.courierSession, DEFAULT_COURIER_SESSION);
    }
  }

  function initializeSecurity() {
    const security = safeRead(STORAGE_KEYS.authSecurity, null);
    if (!security || typeof security !== 'object') {
      safeWrite(STORAGE_KEYS.authSecurity, DEFAULT_SECURITY_STATE);
      return;
    }

    safeWrite(STORAGE_KEYS.authSecurity, {
      admin: {
        failedAttempts: Number(security.admin?.failedAttempts || 0),
        lockUntil: security.admin?.lockUntil || '',
      },
      couriers: security.couriers || {},
    });
  }

  initializeMenu();
  initializeAdminConfig();
  initializeCouriers();
  initializeSessions();
  initializeSecurity();

  async function migrateLegacyCourierSecrets() {
    const couriers = getCouriers();
    let changed = false;
    const migrated = [];

    for (const courier of couriers) {
      if (courier.password && !courier.passwordHash) {
        const passwordRecord = await createPasswordRecord(courier.password);
        migrated.push({
          ...courier,
          password: '',
          ...passwordRecord,
        });
        changed = true;
      } else {
        migrated.push(courier);
      }
    }

    if (changed) {
      setCouriers(migrated);
    }
  }

  function getMenu() {
    return safeRead(STORAGE_KEYS.menu, clone(window.AppData.defaultMenu));
  }

  function setMenu(menu) {
    safeWrite(STORAGE_KEYS.menu, menu);
  }

  function getCart() {
    return safeRead(STORAGE_KEYS.cart, []);
  }

  function setCart(cart) {
    safeWrite(STORAGE_KEYS.cart, cart);
  }

  function clearCart() {
    safeWrite(STORAGE_KEYS.cart, []);
  }

  function getOrders() {
    return safeRead(STORAGE_KEYS.orders, []);
  }

  function setOrders(orders) {
    safeWrite(STORAGE_KEYS.orders, orders);
  }

  function getLanguage() {
    return localStorage.getItem(STORAGE_KEYS.language) || 'uz';
  }

  function setLanguage(language) {
    localStorage.setItem(STORAGE_KEYS.language, language);
  }

  function getAdminConfig() {
    return safeRead(STORAGE_KEYS.adminConfig, clone(window.AppData.adminConfig));
  }

  function isExpired(isoString) {
    if (!isoString) return false;
    const expiry = new Date(isoString).getTime();
    return Number.isFinite(expiry) && expiry < Date.now();
  }

  function getAdminSession() {
    const session = {
      ...DEFAULT_ADMIN_SESSION,
      ...safeRead(STORAGE_KEYS.adminSession, DEFAULT_ADMIN_SESSION),
    };

    if (session.loggedIn && isExpired(session.expiresAt)) {
      safeWrite(STORAGE_KEYS.adminSession, DEFAULT_ADMIN_SESSION);
      return clone(DEFAULT_ADMIN_SESSION);
    }

    return session;
  }

  function setAdminSession(value) {
    const next = {
      ...DEFAULT_ADMIN_SESSION,
      ...value,
    };

    if (next.loggedIn) {
      next.issuedAt = new Date().toISOString();
      next.expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
    }

    safeWrite(STORAGE_KEYS.adminSession, next);
  }

  function clearAdminSession() {
    safeWrite(STORAGE_KEYS.adminSession, DEFAULT_ADMIN_SESSION);
  }

  function getCourierSession() {
    const session = {
      ...DEFAULT_COURIER_SESSION,
      ...safeRead(STORAGE_KEYS.courierSession, DEFAULT_COURIER_SESSION),
    };

    if ((session.loggedIn || session.stage === 'otp') && isExpired(session.expiresAt)) {
      safeWrite(STORAGE_KEYS.courierSession, DEFAULT_COURIER_SESSION);
      return clone(DEFAULT_COURIER_SESSION);
    }

    return session;
  }

  function setCourierSession(value) {
    const next = {
      ...DEFAULT_COURIER_SESSION,
      ...value,
    };

    if (next.stage === 'otp') {
      next.expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
      next.issuedAt = new Date().toISOString();
    }

    if (next.loggedIn) {
      next.stage = 'authenticated';
      next.code = '';
      next.expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
      next.issuedAt = new Date().toISOString();
    }

    safeWrite(STORAGE_KEYS.courierSession, next);
  }

  function clearCourierSession() {
    safeWrite(STORAGE_KEYS.courierSession, DEFAULT_COURIER_SESSION);
  }

  function getCouriers() {
    return safeRead(STORAGE_KEYS.couriers, clone(window.AppData.defaultCourierAccounts)).map(normalizeCourierRecord);
  }

  function setCouriers(couriers) {
    safeWrite(STORAGE_KEYS.couriers, couriers.map(normalizeCourierRecord));
  }

  function getCourierByUsername(username) {
    const normalized = String(username || '').trim().toLowerCase();
    return getCouriers().find((item) => item.username === normalized) || null;
  }

  function getApprovedCouriers() {
    return getCouriers().filter((item) => item.status === 'approved');
  }

  function getPendingCouriers() {
    return getCouriers().filter((item) => item.status === 'pending');
  }

  function getCourierDisplayName(username) {
    const courier = getCourierByUsername(username);
    if (!courier) return username || 'Biriktirilmagan';
    return `${courier.fullName} (${courier.username})`;
  }

  function getSecurityState() {
    return safeRead(STORAGE_KEYS.authSecurity, clone(DEFAULT_SECURITY_STATE));
  }

  function setSecurityState(value) {
    safeWrite(STORAGE_KEYS.authSecurity, value);
  }

  function getAdminGuard() {
    const state = getSecurityState();
    return {
      failedAttempts: Number(state.admin?.failedAttempts || 0),
      lockUntil: String(state.admin?.lockUntil || ''),
    };
  }

  function getCourierGuard(username) {
    const normalized = String(username || '').trim().toLowerCase();
    const state = getSecurityState();
    const guard = state.couriers?.[normalized] || {};
    return {
      failedAttempts: Number(guard.failedAttempts || 0),
      lockUntil: String(guard.lockUntil || ''),
    };
  }

  function isLocked(guard) {
    if (!guard?.lockUntil) return false;
    return new Date(guard.lockUntil).getTime() > Date.now();
  }

  function lockTimeText(guard) {
    const ms = new Date(guard.lockUntil).getTime() - Date.now();
    const minutes = Math.max(1, Math.ceil(ms / 60000));
    return `${minutes} daqiqadan keyin qayta urinib ko‘ring.`;
  }

  function registerFailure(scope, username) {
    const state = getSecurityState();

    if (scope === 'admin') {
      const failedAttempts = Number(state.admin?.failedAttempts || 0) + 1;
      state.admin = {
        failedAttempts,
        lockUntil: failedAttempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS).toISOString() : '',
      };
      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        state.admin.failedAttempts = 0;
      }
      setSecurityState(state);
      return getAdminGuard();
    }

    const normalized = String(username || '').trim().toLowerCase();
    const current = state.couriers[normalized] || { failedAttempts: 0, lockUntil: '' };
    const failedAttempts = Number(current.failedAttempts || 0) + 1;
    state.couriers[normalized] = {
      failedAttempts,
      lockUntil: failedAttempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS).toISOString() : '',
    };
    if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
      state.couriers[normalized].failedAttempts = 0;
    }
    setSecurityState(state);
    return getCourierGuard(normalized);
  }

  function clearFailures(scope, username) {
    const state = getSecurityState();

    if (scope === 'admin') {
      state.admin = { failedAttempts: 0, lockUntil: '' };
      setSecurityState(state);
      return;
    }

    const normalized = String(username || '').trim().toLowerCase();
    state.couriers[normalized] = { failedAttempts: 0, lockUntil: '' };
    setSecurityState(state);
  }

  async function verifyAdminPassword(password) {
    const guard = getAdminGuard();
    if (isLocked(guard)) {
      return { ok: false, reason: 'locked', message: `Admin kirishi vaqtincha bloklangan. ${lockTimeText(guard)}` };
    }

    const result = await verifyPasswordRecord(getAdminConfig(), password);
    if (!result.ok) {
      const nextGuard = registerFailure('admin');
      if (isLocked(nextGuard)) {
        return { ok: false, reason: 'locked', message: `Admin kirishi vaqtincha bloklandi. ${lockTimeText(nextGuard)}` };
      }
      return { ok: false, reason: 'bad_password', message: 'Parol noto‘g‘ri.' };
    }

    clearFailures('admin');
    return { ok: true };
  }

  async function registerCourier(payload) {
    const fullName = String(payload.fullName || '').trim();
    const username = String(payload.username || '').trim().toLowerCase();
    const phone = String(payload.phone || '').trim();
    const password = String(payload.password || '');
    const twoFactorEnabled = Boolean(payload.twoFactorEnabled);

    if (!fullName || !username || !phone || !password) {
      return { ok: false, reason: 'required', message: 'Barcha maydonlarni to‘ldiring.' };
    }

    if (!/^[a-z0-9_\-]{4,20}$/.test(username)) {
      return { ok: false, reason: 'username', message: 'Login 4-20 belgidan iborat bo‘lsin va faqat lotin, raqam, _ yoki - ishlating.' };
    }

    const strongPasswordError = getStrongPasswordError(password);
    if (strongPasswordError) {
      return { ok: false, reason: 'password', message: strongPasswordError };
    }

    const couriers = getCouriers();
    if (couriers.some((item) => item.username === username)) {
      return { ok: false, reason: 'exists', message: 'Bu login allaqachon band.' };
    }

    const passwordRecord = await createPasswordRecord(password);
    const courier = normalizeCourierRecord({
      id: `courier-${Date.now()}`,
      fullName,
      username,
      phone,
      ...passwordRecord,
      twoFactorEnabled,
      status: 'pending',
      createdAt: new Date().toISOString(),
      source: 'self_registered',
    });

    couriers.unshift(courier);
    setCouriers(couriers);
    return { ok: true, courier, message: 'So‘rov yuborildi. Admin tasdiqlaganidan keyin kira olasiz.' };
  }

  function approveCourier(username) {
    const normalized = String(username || '').trim().toLowerCase();
    const couriers = getCouriers().map((item) => {
      if (item.username !== normalized) return item;
      return {
        ...item,
        status: 'approved',
        approvedAt: new Date().toISOString(),
        approvedBy: 'admin',
        rejectedAt: '',
      };
    });
    setCouriers(couriers);
    return getCourierByUsername(normalized);
  }

  function rejectCourier(username) {
    const normalized = String(username || '').trim().toLowerCase();
    const couriers = getCouriers().map((item) => {
      if (item.username !== normalized) return item;
      return {
        ...item,
        status: 'rejected',
        rejectedAt: new Date().toISOString(),
      };
    });
    setCouriers(couriers);

    const session = getCourierSession();
    if (session.username === normalized) {
      clearCourierSession();
    }

    return getCourierByUsername(normalized);
  }

  function toggleCourierTwoFactor(username) {
    const normalized = String(username || '').trim().toLowerCase();
    const couriers = getCouriers().map((item) => {
      if (item.username !== normalized) return item;
      return {
        ...item,
        twoFactorEnabled: !item.twoFactorEnabled,
      };
    });
    setCouriers(couriers);

    const updated = getCourierByUsername(normalized);
    const session = getCourierSession();
    if (session.loggedIn && session.username === normalized && updated) {
      setCourierSession({
        loggedIn: true,
        username: updated.username,
        fullName: updated.fullName,
        twoFactorEnabled: updated.twoFactorEnabled,
      });
    }
    return updated;
  }

  async function authenticateCourier(username, password) {
    const normalized = String(username || '').trim().toLowerCase();
    const plainPassword = String(password || '');

    const guard = getCourierGuard(normalized);
    if (isLocked(guard)) {
      return { ok: false, reason: 'locked', message: `Kuryer kirishi vaqtincha bloklangan. ${lockTimeText(guard)}` };
    }

    const courier = getCourierByUsername(normalized);
    if (!courier) {
      const nextGuard = registerFailure('courier', normalized);
      if (isLocked(nextGuard)) {
        return { ok: false, reason: 'locked', message: `Kuryer kirishi vaqtincha bloklandi. ${lockTimeText(nextGuard)}` };
      }
      return { ok: false, reason: 'not_found', message: 'Bunday login topilmadi.' };
    }

    const verified = await verifyPasswordRecord(courier, plainPassword);
    if (!verified.ok) {
      const nextGuard = registerFailure('courier', normalized);
      if (isLocked(nextGuard)) {
        return { ok: false, reason: 'locked', message: `Kuryer kirishi vaqtincha bloklandi. ${lockTimeText(nextGuard)}` };
      }
      return { ok: false, reason: 'bad_password', message: 'Parol noto‘g‘ri.' };
    }

    if (verified.needsUpgrade) {
      const couriers = getCouriers();
      const index = couriers.findIndex((item) => item.username === normalized);
      if (index > -1) {
        const passwordRecord = await createPasswordRecord(plainPassword);
        couriers[index] = {
          ...couriers[index],
          password: '',
          ...passwordRecord,
        };
        setCouriers(couriers);
      }
    }

    if (courier.status === 'pending') {
      return { ok: false, reason: 'pending', message: 'Akkaunt hali admin tomonidan tasdiqlanmagan.' };
    }

    if (courier.status !== 'approved') {
      return { ok: false, reason: 'rejected', message: 'Akkaunt faollashtirilmagan yoki rad etilgan.' };
    }

    clearFailures('courier', normalized);

    if (courier.twoFactorEnabled) {
      const challenge = startCourierTwoFactor(courier);
      return { ok: true, requiresTwoFactor: true, courier, challenge };
    }

    setCourierSession({
      loggedIn: true,
      username: courier.username,
      fullName: courier.fullName,
      twoFactorEnabled: courier.twoFactorEnabled,
    });
    return { ok: true, requiresTwoFactor: false, courier };
  }

  function generateOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function startCourierTwoFactor(courier) {
    const code = generateOtp();
    const session = {
      loggedIn: false,
      username: courier.username,
      fullName: courier.fullName,
      twoFactorEnabled: true,
      stage: 'otp',
      code,
    };
    setCourierSession(session);
    return getCourierSession();
  }

  function resendCourierTwoFactor() {
    const session = getCourierSession();
    if (session.stage !== 'otp' || !session.username) {
      return { ok: false, message: 'OTP bosqichi faol emas.' };
    }
    const courier = getCourierByUsername(session.username);
    if (!courier || courier.status !== 'approved') {
      clearCourierSession();
      return { ok: false, message: 'Akkaunt tasdiqlanmagan.' };
    }
    const challenge = startCourierTwoFactor(courier);
    return { ok: true, challenge };
  }

  function verifyCourierTwoFactor(code) {
    const session = getCourierSession();
    if (session.stage !== 'otp' || !session.username) {
      return { ok: false, reason: 'no_challenge', message: '2-bosqichli tekshiruv topilmadi.' };
    }

    if (!session.expiresAt || new Date(session.expiresAt).getTime() < Date.now()) {
      clearCourierSession();
      return { ok: false, reason: 'expired', message: 'Tasdiqlash kodi eskirdi. Qaytadan kiring.' };
    }

    if (String(code || '').trim() !== String(session.code)) {
      return { ok: false, reason: 'invalid_code', message: 'Tasdiqlash kodi noto‘g‘ri.' };
    }

    const courier = getCourierByUsername(session.username);
    if (!courier || courier.status !== 'approved') {
      clearCourierSession();
      return { ok: false, reason: 'not_approved', message: 'Akkaunt hozir faol emas.' };
    }

    setCourierSession({
      loggedIn: true,
      username: courier.username,
      fullName: courier.fullName,
      twoFactorEnabled: courier.twoFactorEnabled,
    });

    return { ok: true, courier };
  }

  function currency(amount) {
    return `${new Intl.NumberFormat('uz-UZ').format(amount)} so'm`;
  }

  function orderStatusLabel(status) {
    const labels = {
      new: 'Yangi',
      accepted: 'Qabul qilingan',
      on_way: 'Yo‘lda',
      delivered: 'Yetkazib berildi',
    };
    return labels[status] || status;
  }

  function orderStatusClass(status) {
    const map = {
      new: 'status-new',
      accepted: 'status-accepted',
      on_way: 'status-onway',
      delivered: 'status-delivered',
    };
    return map[status] || 'status-new';
  }

  function upsertMenuItem(item) {
    const menu = getMenu();
    const index = menu.findIndex((menuItem) => menuItem.id === item.id);
    if (index > -1) {
      menu[index] = item;
    } else {
      menu.unshift(item);
    }
    setMenu(menu);
    return menu;
  }

  function removeMenuItem(id) {
    const nextMenu = getMenu().filter((item) => item.id !== id);
    setMenu(nextMenu);
    return nextMenu;
  }

  function addToCart(itemId) {
    const menu = getMenu();
    const item = menu.find((product) => product.id === itemId);
    if (!item) return getCart();

    const cart = getCart();
    const existing = cart.find((cartItem) => cartItem.id === itemId);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: item.id,
        quantity: 1,
      });
    }

    setCart(cart);
    return cart;
  }

  function updateCartQuantity(itemId, delta) {
    const cart = getCart()
      .map((item) => item.id === itemId ? { ...item, quantity: item.quantity + delta } : item)
      .filter((item) => item.quantity > 0);
    setCart(cart);
    return cart;
  }

  function getCartDetailed() {
    const menu = getMenu();
    return getCart().map((cartItem) => {
      const product = menu.find((item) => item.id === cartItem.id);
      return product ? { ...product, quantity: cartItem.quantity } : null;
    }).filter(Boolean);
  }

  function cartTotals() {
    const detailed = getCartDetailed();
    const quantity = detailed.reduce((sum, item) => sum + item.quantity, 0);
    const total = detailed.reduce((sum, item) => sum + item.quantity * item.price, 0);
    return { quantity, total };
  }

  function createOrder(payload) {
    const orders = getOrders();
    const detailed = getCartDetailed();
    const totals = cartTotals();

    const order = {
      id: `ORD-${Date.now()}`,
      customerName: payload.customerName,
      phone: payload.phone,
      address: payload.address,
      comment: payload.comment || '',
      items: detailed.map((item) => ({
        id: item.id,
        titles: item.titles,
        category: item.category,
        price: item.price,
        quantity: item.quantity,
      })),
      itemCount: totals.quantity,
      total: totals.total,
      status: 'new',
      courier: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    orders.unshift(order);
    setOrders(orders);
    clearCart();
    return order;
  }

  function assignCourier(orderId, courierUsername) {
    const courier = getCourierByUsername(courierUsername);
    const approvedUsername = courier && courier.status === 'approved' ? courier.username : '';

    const orders = getOrders().map((order) => {
      if (order.id !== orderId) return order;
      return {
        ...order,
        courier: approvedUsername,
        updatedAt: new Date().toISOString(),
      };
    });
    setOrders(orders);
    return orders;
  }

  function updateOrderStatus(orderId, status, courierUsername) {
    const orders = getOrders().map((order) => {
      if (order.id !== orderId) return order;
      return {
        ...order,
        status,
        courier: courierUsername || order.courier,
        updatedAt: new Date().toISOString(),
      };
    });
    setOrders(orders);
    return orders;
  }

  migrateLegacyCourierSecrets().catch((error) => {
    console.error('Legacy courier security migration failed:', error);
  });

  window.AppStore = {
    STORAGE_KEYS,
    PASSWORD_ALGO,
    getStrongPasswordError,
    derivePasswordHash,
    getMenu,
    setMenu,
    getCart,
    setCart,
    clearCart,
    getOrders,
    setOrders,
    getLanguage,
    setLanguage,
    getAdminConfig,
    getAdminSession,
    setAdminSession,
    clearAdminSession,
    getCourierSession,
    setCourierSession,
    clearCourierSession,
    getCouriers,
    setCouriers,
    getCourierByUsername,
    getApprovedCouriers,
    getPendingCouriers,
    getCourierDisplayName,
    verifyAdminPassword,
    registerCourier,
    approveCourier,
    rejectCourier,
    toggleCourierTwoFactor,
    authenticateCourier,
    resendCourierTwoFactor,
    verifyCourierTwoFactor,
    currency,
    orderStatusLabel,
    orderStatusClass,
    upsertMenuItem,
    removeMenuItem,
    addToCart,
    updateCartQuantity,
    getCartDetailed,
    cartTotals,
    createOrder,
    assignCourier,
    updateOrderStatus,
  };
})();
