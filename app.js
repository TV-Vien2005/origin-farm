(() => {
  const DATA = window.ORIGIN_FARM_DATA;
  const STORAGE_KEY = 'origin_farm_state_v2';
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('origin_farm_sync_v2') : null;

  function buildDefaultInventory() {
    const inv = {};
    DATA.products.forEach((p) => {
      inv[p.id] = typeof p.stock === 'number' ? p.stock : 20;
    });
    return inv;
  }

  function buildDefaultCustomerNotifications() {
    return [
      {
        id: 'n_promo_1',
        category: 'promo',
        kind: 'promo',
        title: 'Mã khuyến mãi mới: ORIGINFARM10 & FREESHIP',
        body: 'Giảm 10% (tối đa 30.000đ) và miễn phí giao chuỗi lạnh 1–2h tại Nha Trang – Khánh Hòa. Bấm để xem & áp mã!',
        time: 'Hôm nay',
        read: false,
        action: { type: 'view', value: 'policy' }
      },
      {
        id: 'n_fresh_1',
        category: 'promo',
        kind: 'fresh',
        title: 'Hàng tươi mới về kho lạnh sáng nay (05:00)',
        body: 'Cải Kale hữu cơ Đà Lạt (18 gói), Phi lê Cá hồi Na Uy Sashimi (còn 5 khay) và Dâu tây Nhật (còn 4 hộp) đã lên kệ.',
        time: '05:30',
        read: false,
        action: { type: 'product', value: 'OF-TC02' }
      },
      {
        id: 'n_fresh_2',
        category: 'promo',
        kind: 'fresh',
        title: 'Mới bổ sung 5 đặc sản sạch chuẩn ATTP',
        body: 'Xà lách Romaine thủy canh, Thăn bò Úc mát, Táo Envy New Zealand, Gạo ST25 hữu cơ & Mật ong hoa cà phê.',
        time: 'Hôm qua',
        read: true,
        action: { type: 'view', value: 'store' }
      }
    ];
  }

  function buildDefaultAdminNotifications() {
    return [
      {
        id: 'na_1',
        category: 'order',
        kind: 'error',
        title: 'Có 1 phiếu đối soát chờ xử lý: TK-8801',
        body: 'Đơn OF20261225-1001 (241.000đ • Mã FT26359991204) đang chờ đối chiếu sao kê.',
        time: '25/12 14:44',
        read: false,
        action: { type: 'view', value: 'admin' }
      },
      {
        id: 'na_2',
        category: 'promo',
        kind: 'fresh',
        title: 'Cảnh báo kho lạnh FEFO: 2 mặt hàng sắp hết',
        body: 'Phi lê Cá hồi Na Uy (còn 5) và Dâu tây Đà Lạt (còn 4) có HSD ngắn 2–3 ngày — ưu tiên xuất kho & nhập thêm.',
        time: '06:00',
        read: false,
        action: { type: 'view', value: 'admin' }
      }
    ];
  }

  function buildDefaultNotifications() {
    return {
      guest: buildDefaultCustomerNotifications(),
      '0912345678': buildDefaultCustomerNotifications(),
      admin: buildDefaultAdminNotifications()
    };
  }

  const defaultState = () => ({
    cart: {},
    inventory: buildDefaultInventory(),
    notificationsByUser: buildDefaultNotifications(),
    currentUser: null,
    registeredUsers: [
      {
        name: 'Nguyễn Thanh Viên',
        phone: '0912345678',
        email: 'nguyenthanhvien@gmail.com',
        gender: 'Nam',
        note: 'Gọi trước khi giao 10 phút',
        password: '123456',
        role: 'customer',
        address: '45 Mai Xuân Thưởng, P. Vĩnh Hải, TP. Nha Trang'
      },
      {
        name: 'Nguyễn Thanh Viên',
        phone: 'admin',
        email: 'cskh@originfarm.vn',
        gender: 'Nam',
        note: 'Quản trị viên hệ thống & Đối soát CSKH',
        password: '123456',
        role: 'admin',
        address: 'Kho trung tâm Vĩnh Hải, TP. Nha Trang, Khánh Hòa'
      }
    ],
    orders: JSON.parse(JSON.stringify(DATA.sampleOrders)),
    tickets: JSON.parse(JSON.stringify(DATA.sampleTickets)),
    bankStatements: JSON.parse(JSON.stringify(DATA.bankStatements)),
    auditLogs: [
      {
        id: 'log_init_2',
        time: '2026-12-25 14:44',
        level: 'warn',
        text: 'Hệ thống tiếp nhận Ticket TK-8801 (Đơn OF20261225-1001 • 241.000đ • Mã FT26359991204) — đã khóa giữ hàng lạnh.'
      },
      {
        id: 'log_init_1',
        time: '2026-12-25 13:15',
        level: 'ok',
        text: 'Webhook VietQR tự động khớp lệnh FT26359880119 (241.000đ) cho đơn OF20261225-1002.'
      }
    ],
    chatThreads: {
      guest: [
        {
          id: 'm1',
          sender: 'bot',
          author: 'CSKH Origin Farm 24/7',
          text: 'Xin chào! Chào mừng bạn đến với Origin Farm ("Biết rõ nguồn gốc, ăn trọn niềm tin."). Mình có thể hỗ trợ tra cứu chứng nhận ATTP, kiểm tra đơn hàng hoặc xử lý sự cố chuyển khoản VietQR chưa ghi nhận ngay lập tức.',
          time: formatTime(new Date())
        }
      ]
    },
    activeOrderId: null,
    deliveryAreaId: 'nt-vh',
    appliedVoucherCode: null,
    customReviews: {},
    externalWidget: { provider: 'none', id: '' }
  });

  let state = loadState();
  let activeCategory = 'all';
  let activeCert = 'all';
  let activeExpiry = 'all';
  let currentProductId = null;
  let selectedAdminThreadKey = 'guest';
  let authMode = 'login';
  let qrCountdownInterval = null;
  let deliverySimInterval = null;
  let qrSecondsLeft = 900;
  let pendingReceiptDataUrl = null;
  let activeNotifFilter = 'all';
  let pendingAuthAction = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const merged = { ...defaultState(), ...parsed };
      if (!merged.chatThreads || typeof merged.chatThreads !== 'object') {
        merged.chatThreads = defaultState().chatThreads;
      }
      if (!Array.isArray(merged.auditLogs)) {
        merged.auditLogs = defaultState().auditLogs;
      }
      merged.inventory = { ...buildDefaultInventory(), ...(parsed.inventory || {}) };
      if (!merged.notificationsByUser || typeof merged.notificationsByUser !== 'object') {
        merged.notificationsByUser = buildDefaultNotifications();
      }
      // Migrate older demo customer name & warehouse-duplicate address automatically
      if (merged.currentUser && merged.currentUser.phone === '0912345678') {
        if (merged.currentUser.name === 'Nguyễn Văn A') merged.currentUser.name = 'Nguyễn Thanh Viên';
        if (merged.currentUser.email === 'nguyenvana@gmail.com') merged.currentUser.email = 'nguyenthanhvien@gmail.com';
        if (merged.currentUser.address === '28 Phạm Văn Đồng, P. Vĩnh Hải, TP. Nha Trang') {
          merged.currentUser.address = '45 Mai Xuân Thưởng, P. Vĩnh Hải, TP. Nha Trang';
        }
      }
      if (Array.isArray(merged.registeredUsers)) {
        merged.registeredUsers.forEach((u) => {
          if (u.phone === '0912345678') {
            if (u.name === 'Nguyễn Văn A') u.name = 'Nguyễn Thanh Viên';
            if (u.email === 'nguyenvana@gmail.com') u.email = 'nguyenthanhvien@gmail.com';
            if (u.address === '28 Phạm Văn Đồng, P. Vĩnh Hải, TP. Nha Trang') {
              u.address = '45 Mai Xuân Thưởng, P. Vĩnh Hải, TP. Nha Trang';
            }
          }
        });
      }
      return merged;
    } catch {
      return defaultState();
    }
  }

  function getActiveNotifKey() {
    if (isAdmin()) return 'admin';
    if (state.currentUser?.phone) return state.currentUser.phone;
    return 'guest';
  }

  function ensureNotifList(key) {
    if (!state.notificationsByUser || typeof state.notificationsByUser !== 'object') {
      state.notificationsByUser = buildDefaultNotifications();
    }
    if (!Array.isArray(state.notificationsByUser[key])) {
      state.notificationsByUser[key] =
        key === 'admin' ? buildDefaultAdminNotifications() : buildDefaultCustomerNotifications();
    }
    return state.notificationsByUser[key];
  }

  function pushNotification(targetKey, notif) {
    const key = targetKey || getActiveNotifKey();
    const list = ensureNotifList(key);
    list.unshift({
      id: `ntf_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      category: notif.category || 'order',
      kind: notif.kind || 'payment',
      title: notif.title || 'Thông báo từ Origin Farm',
      body: notif.body || '',
      time: formatTime(new Date()),
      read: false,
      action: notif.action || null
    });
    if (list.length > 25) list.length = 25;
    if (key === getActiveNotifKey()) {
      const bell = document.getElementById('notifBellBtn');
      if (bell) {
        bell.classList.remove('ringing');
        void bell.offsetWidth;
        bell.classList.add('ringing');
      }
    }
  }

  function broadcastCustomerNotification(notif) {
    const keys = new Set(['guest']);
    (state.registeredUsers || []).forEach((u) => {
      if (u.role !== 'admin' && u.phone) keys.add(u.phone);
    });
    Object.keys(state.notificationsByUser || {}).forEach((k) => {
      if (k !== 'admin') keys.add(k);
    });
    keys.forEach((k) => pushNotification(k, notif));
  }

  function getNotifIconSvg(kind) {
    if (kind === 'payment') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    }
    if (kind === 'error') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
    }
    if (kind === 'promo') {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4.97 0 9-4.03 9-9-4.97 0-9 4.03-9 9Z"/><path d="M12 22c0-4.97-4.03-9-9-9 0 4.97 4.03 9 9 9Z"/><path d="M12 22V8"/><path d="M12 8a4 4 0 0 0 4-4c-2.21 0-4 1.79-4 4Z"/></svg>';
  }

  function renderNotifications() {
    const key = getActiveNotifKey();
    const list = ensureNotifList(key);
    const unreadCount = list.filter((n) => !n.read).length;

    const badge = document.getElementById('notifBadge');
    if (badge) {
      badge.hidden = unreadCount === 0;
      badge.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
    }

    const sub = document.getElementById('notifHeadSub');
    if (sub) {
      sub.textContent =
        unreadCount > 0
          ? `${unreadCount} thông báo chưa đọc`
          : 'Bạn đã xem tất cả thông báo';
    }

    const listEl = document.getElementById('notifList');
    if (!listEl) return;

    const filtered = list.filter((n) => {
      if (activeNotifFilter === 'all') return true;
      return n.category === activeNotifFilter;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="notif-empty">Chưa có thông báo nào trong mục này.</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (n) => `
        <button type="button" class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}">
          <span class="notif-ico kind-${escapeHtml(n.kind || 'fresh')}">${getNotifIconSvg(n.kind)}</span>
          <div class="notif-body-col">
            <div class="notif-title">${escapeHtml(n.title)}</div>
            <div class="notif-desc">${escapeHtml(n.body)}</div>
            <div class="notif-time">${escapeHtml(n.time)}</div>
          </div>
          ${n.read ? '' : '<span class="notif-unread-dot" aria-label="Chưa đọc"></span>'}
        </button>
      `
      )
      .join('');

    listEl.querySelectorAll('[data-notif-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = list.find((x) => x.id === btn.dataset.notifId);
        if (!item) return;
        item.read = true;
        saveState();
        renderNotifications();
        closeNotifDropdown();

        if (item.action?.type === 'receipt') {
          openOrderReceiptModal(item.action.value);
        } else if (item.action?.type === 'product') {
          openProductModal(item.action.value);
        } else if (item.action?.type === 'view') {
          switchView(item.action.value);
        }
      });
    });
  }

  function closeNotifDropdown() {
    const dd = document.getElementById('notifDropdown');
    const bell = document.getElementById('notifBellBtn');
    if (dd) dd.hidden = true;
    if (bell) bell.setAttribute('aria-expanded', 'false');
  }

  const notifBellBtn = document.getElementById('notifBellBtn');
  if (notifBellBtn) {
    notifBellBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dd = document.getElementById('notifDropdown');
      const willOpen = dd.hidden;
      dd.hidden = !willOpen;
      notifBellBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) renderNotifications();
    });
  }

  document.getElementById('markAllNotifReadBtn')?.addEventListener('click', () => {
    const list = ensureNotifList(getActiveNotifKey());
    list.forEach((n) => {
      n.read = true;
    });
    saveState();
    renderNotifications();
    showToast('Đã đánh dấu tất cả thông báo là đã đọc.');
  });

  document.querySelectorAll('#notifFilterTabs [data-notif-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeNotifFilter = tab.dataset.notifFilter;
      document.querySelectorAll('#notifFilterTabs .notif-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.notifFilter === activeNotifFilter);
      });
      renderNotifications();
    });
  });

  document.getElementById('notifGoPolicyBtn')?.addEventListener('click', () => {
    closeNotifDropdown();
    switchView('policy');
  });

  document.getElementById('notifGoReconcileBtn')?.addEventListener('click', () => {
    closeNotifDropdown();
    switchView(isAdmin() ? 'admin' : 'reconcile');
  });

  document.addEventListener('click', (e) => {
    const wrap = document.getElementById('notifWrap');
    if (wrap && !wrap.contains(e.target)) closeNotifDropdown();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNotifDropdown();
  });

  function getProductStock(productId) {
    if (!state.inventory) state.inventory = buildDefaultInventory();
    if (typeof state.inventory[productId] === 'number') return Math.max(0, state.inventory[productId]);
    const p = DATA.products.find((x) => x.id === productId);
    return typeof p?.stock === 'number' ? p.stock : 20;
  }

  function reserveOrderStock(order) {
    if (!order || order.stockDeducted || !Array.isArray(order.items) || order.items.length === 0) return false;
    if (!state.inventory) state.inventory = buildDefaultInventory();
    order.items.forEach((item) => {
      const cur = getProductStock(item.id);
      state.inventory[item.id] = Math.max(0, cur - Number(item.qty || 0));
    });
    order.stockDeducted = true;
    return true;
  }

  function releaseOrderStock(order) {
    if (!order || !order.stockDeducted || !Array.isArray(order.items) || order.items.length === 0) return false;
    if (!state.inventory) state.inventory = buildDefaultInventory();
    order.items.forEach((item) => {
      const cur = getProductStock(item.id);
      state.inventory[item.id] = cur + Number(item.qty || 0);
    });
    order.stockDeducted = false;
    return true;
  }

  function addAuditLog(text, level = 'ok') {
    if (!Array.isArray(state.auditLogs)) state.auditLogs = [];
    state.auditLogs.unshift({
      id: `log_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      time: formatDateTime(new Date()),
      level,
      text
    });
    if (state.auditLogs.length > 40) state.auditLogs.length = 40;
  }

  function saveState(broadcast = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (broadcast && channel) channel.postMessage({ type: 'state_updated' });
    } catch (e) {
      console.warn('Could not persist state', e);
    }
  }

  if (channel) {
    channel.onmessage = (ev) => {
      if (ev.data?.type === 'state_updated') {
        state = loadState();
        renderAllViews();
      }
    };
  }

  // ==================== HELPERS ====================
  function formatMoney(v) {
    return Number(v || 0).toLocaleString('vi-VN') + 'đ';
  }

  function formatTime(d) {
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateTime(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${formatTime(d)}`;
  }

  function formatDateVN(d) {
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  function generateOrderId() {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    return `OF${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function getProductDates(p) {
    const nsx = new Date();
    const hsd = new Date(nsx.getTime());
    hsd.setDate(hsd.getDate() + Math.max(1, Number(p?.expiryDays || 3)));
    return {
      nsxStr: formatDateVN(nsx),
      hsdStr: formatDateVN(hsd)
    };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeVi(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchesSearchQuery(p, rawQuery) {
    const q = normalizeVi(rawQuery);
    if (!q) return true;
    const catName = DATA.categories.find((c) => c.id === p.category)?.name || '';
    const hay = normalizeVi(
      `${p.name} ${catName} ${p.origin} ${p.unit} ${p.certType} ${p.certCode} ${p.lotCode} ${p.certStandard}`
    );
    const tokens = q.split(' ').filter(Boolean);
    return tokens.every((tk) => hay.includes(tk));
  }

  function showToast(msg) {
    const wrap = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function getStatusLabel(status) {
    const map = {
      waiting_payment: { text: 'Chờ thanh toán QR', cls: 'status-waiting' },
      payment_error: { text: 'Sự cố: Chưa ghi nhận CK', cls: 'status-error' },
      payment_rejected: { text: 'Từ chối đối soát (Chưa thấy tiền)', cls: 'status-error' },
      reconciling: { text: 'Đang đối soát sao kê', cls: 'status-reconciling' },
      paid: { text: 'Đã thanh toán thành công', cls: 'status-paid' },
      cod: { text: 'Thanh toán khi nhận (COD)', cls: 'status-paid' }
    };
    return map[status] || { text: status, cls: 'status-waiting' };
  }

  function isAdmin() {
    return state.currentUser?.role === 'admin';
  }

  // ==================== NAVIGATION ====================
  function switchView(viewName) {
    if (viewName === 'admin' && !isAdmin()) {
      showToast('Khu vực nội bộ Quản trị CSKH — vui lòng đăng nhập tài khoản Admin (Nguyễn Thanh Viên).');
      openAuthModal();
      return;
    }
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.view === viewName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const chatLauncherWrap = document.getElementById('chatLauncherWrap');
    if (chatLauncherWrap) chatLauncherWrap.hidden = viewName === 'admin';
    if (viewName === 'reconcile') renderReconcileView();
    if (viewName === 'admin') {
      closeChatWidget();
      renderAdminView();
    }
    if (viewName === 'certs') renderCertsView();
    if (viewName === 'policy') renderPolicyView();
    if (viewName === 'profile') renderProfilePage();
  }

  function getSelectedArea() {
    const id = state.deliveryAreaId || 'nt-vh';
    return DATA.deliveryAreas.find((a) => a.id === id) || DATA.deliveryAreas[0];
  }

  let activeLocZone = 'all';

  function syncLocationHeaderLabel() {
    const area = getSelectedArea();
    const lbl = document.getElementById('selectedAreaLabel');
    if (lbl) lbl.textContent = area.label;
    const sel = document.getElementById('deliveryArea');
    if (sel) sel.value = area.id;
  }

  function selectDeliveryArea(areaId, announce = true) {
    state.deliveryAreaId = areaId;
    saveState();
    syncLocationHeaderLabel();
    const area = getSelectedArea();
    renderCartSummary();
    renderCartDrawerBody();
    if (currentProductId && document.getElementById('view-product-detail').classList.contains('active')) {
      renderProductDetailPage(currentProductId);
    }
    if (announce) {
      showToast(`Đã chọn giao tại ${area.label} (Cách kho ${area.distanceKm} km • ${area.eta} • Ship ${formatMoney(area.fee)}).`);
    }
  }

  function renderLocationCards() {
    const grid = document.getElementById('locCardsGrid');
    if (!grid) return;
    const q = normalizeVi(document.getElementById('locSearchInput')?.value || '');
    const currentId = state.deliveryAreaId || 'nt-vh';

    const list = DATA.deliveryAreas.filter((a) => {
      const zoneOk =
        activeLocZone === 'all' ||
        (activeLocZone === 'nt' && a.id.startsWith('nt-')) ||
        (activeLocZone === 'kh' && a.id.startsWith('kh-'));
      if (!zoneOk) return false;
      if (!q) return true;
      return normalizeVi(`${a.label} ${a.zone} ${a.eta}`).includes(q);
    });

    if (list.length === 0) {
      grid.innerHTML = '<div class="small-muted" style="grid-column:1/-1;text-align:center;padding:18px;">Không tìm thấy khu vực phù hợp tại Khánh Hòa.</div>';
      return;
    }

    grid.innerHTML = list
      .map((a) => {
        const isAct = a.id === currentId;
        return `
          <button type="button" class="loc-card-btn ${isAct ? 'active' : ''}" data-pick-area="${a.id}">
            <div class="loc-card-top">
              <span class="loc-card-name">${escapeHtml(a.label)}</span>
              ${isAct ? '<span class="loc-card-check">✓</span>' : ''}
            </div>
            <div class="loc-card-pills">
              <span class="loc-eta-pill">${escapeHtml(a.eta)}</span>
              <span class="loc-dist-pill">Cách kho ${a.distanceKm} km</span>
            </div>
            <div class="loc-card-foot">Phí giao lạnh: <strong>${formatMoney(a.fee)}</strong> • Freeship từ ${formatMoney(a.freeFrom)}</div>
          </button>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-pick-area]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectDeliveryArea(btn.dataset.pickArea, true);
        document.getElementById('locationModalBackdrop').hidden = true;
      });
    });
  }

  function openLocationModal() {
    const inp = document.getElementById('locSearchInput');
    if (inp) inp.value = '';
    renderLocationCards();
    document.getElementById('locationModalBackdrop').hidden = false;
    setTimeout(() => inp?.focus(), 40);
  }

  document.getElementById('locationPickerBtn')?.addEventListener('click', openLocationModal);
  document.getElementById('closeLocationModal')?.addEventListener('click', () => {
    document.getElementById('locationModalBackdrop').hidden = true;
  });
  document.getElementById('locationModalBackdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) e.currentTarget.hidden = true;
  });
  document.getElementById('locSearchInput')?.addEventListener('input', renderLocationCards);
  document.querySelectorAll('#locZoneTabs [data-loc-zone]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeLocZone = tab.dataset.locZone;
      document.querySelectorAll('#locZoneTabs .loc-zone-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.locZone === activeLocZone);
      });
      renderLocationCards();
    });
  });

  const deliveryAreaSelect = document.getElementById('deliveryArea');
  if (deliveryAreaSelect) {
    deliveryAreaSelect.addEventListener('change', () => {
      selectDeliveryArea(deliveryAreaSelect.value, true);
    });
  }
  syncLocationHeaderLabel();

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('navLogo').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('store');
  });

  // ==================== AUTHENTICATION (PHÂN QUYỀN KHÁCH HÀNG & ADMIN CSKH) ====================
  function renderAuthHeader() {
    const nameEl = document.getElementById('authUserLabel');
    const subEl = document.getElementById('authSubLabel');
    const adminTab = document.getElementById('adminNavTab');
    const agentChatSwitch = document.getElementById('switchToAgentViewBtn');

    if (state.currentUser) {
      nameEl.textContent = state.currentUser.name;
      subEl.textContent = isAdmin() ? 'Quản trị CSKH (Admin)' : state.currentUser.phone;
    } else {
      nameEl.textContent = 'Đăng nhập';
      subEl.textContent = 'Tài khoản & Đơn';
    }

    if (adminTab) adminTab.hidden = !isAdmin();
    if (agentChatSwitch) agentChatSwitch.hidden = !isAdmin();

    const roleTxt = document.getElementById('demoCurrentRoleText');
    const custBtn = document.getElementById('demoSwitchCustomerBtn');
    const admBtn = document.getElementById('demoSwitchAdminBtn');
    if (roleTxt) {
      roleTxt.innerHTML = state.currentUser
        ? `Đang xem: <strong>${isAdmin() ? 'Quản trị CSKH' : 'Khách hàng'} (${escapeHtml(state.currentUser.name)})</strong>`
        : `Đang xem: <strong>Khách vãng lai</strong>`;
    }
    if (custBtn) custBtn.classList.toggle('active', Boolean(state.currentUser && !isAdmin()));
    if (admBtn) admBtn.classList.toggle('active', isAdmin());
  }

  function setAuthMode(mode) {
    authMode = mode;
    document.querySelectorAll('.auth-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.authMode === mode);
    });
    const isReg = mode === 'register';
    document.getElementById('authNameGroup').hidden = !isReg;
    document.getElementById('authNameInput').required = isReg;
    document.getElementById('authModalTitle').textContent = isReg
      ? 'Đăng ký thành viên Origin Farm'
      : 'Đăng nhập Origin Farm';
    document.getElementById('authSubmitBtn').textContent = isReg ? 'Tạo tài khoản' : 'Đăng nhập';
  }

  function requireLogin(actionLabel, onAuthed = null) {
    if (state.currentUser) {
      return true;
    }
    pendingAuthAction = typeof onAuthed === 'function' ? onAuthed : null;
    const notice = document.getElementById('authRequireNotice');
    if (notice) {
      notice.textContent = `Vui lòng đăng nhập tài khoản để ${actionLabel} (hoặc bấm "Đăng nhập nhanh" bên dưới).`;
      notice.hidden = false;
    }
    openAuthModal();
    showToast(`Vui lòng đăng nhập để ${actionLabel}!`);
    return false;
  }

  function runPendingAuthAction() {
    const notice = document.getElementById('authRequireNotice');
    if (notice) notice.hidden = true;
    const fn = pendingAuthAction;
    pendingAuthAction = null;
    if (typeof fn === 'function') {
      setTimeout(() => fn(), 60);
    }
  }

  function openAuthModal() {
    const guestPane = document.getElementById('authGuestPane');
    const profilePane = document.getElementById('authProfilePane');
    if (state.currentUser) {
      guestPane.hidden = true;
      profilePane.hidden = false;
      document.getElementById('profileRoleKicker').textContent = isAdmin()
        ? 'QUẢN TRỊ VIÊN CSKH & ĐỐI SOÁT (ADMIN)'
        : 'TÀI KHOẢN KHÁCH HÀNG THÀNH VIÊN';
      document.getElementById('profileUserName').textContent = state.currentUser.name;
      document.getElementById('profileUserMeta').textContent = `${state.currentUser.phone} • ${
        state.currentUser.address || 'TP. Nha Trang, Khánh Hòa'
      }`;
      document.getElementById('profileAdminBtn').hidden = !isAdmin();
    } else {
      guestPane.hidden = false;
      profilePane.hidden = true;
      setAuthMode('login');
    }
    document.getElementById('authModalBackdrop').hidden = false;
  }

  function renderProfilePage() {
    if (!state.currentUser) {
      switchView('store');
      openAuthModal();
      return;
    }
    const u = state.currentUser;
    const parts = (u.name || 'OF').trim().split(/\s+/);
    const initials = (parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : u.name.slice(0, 2)).toUpperCase();

    document.getElementById('profAvatarInitials').textContent = initials;
    document.getElementById('profRoleBadge').textContent = isAdmin() ? 'Quản trị CSKH (Admin)' : 'Khách hàng thành viên';
    document.getElementById('profSideName').textContent = u.name;
    document.getElementById('profSidePhone').textContent = u.phone;
    document.getElementById('profGoAdminBtn').hidden = !isAdmin();

    document.getElementById('profNameInput').value = u.name || '';
    document.getElementById('profPhoneInput').value = u.phone || '';
    document.getElementById('profEmailInput').value = u.email || '';
    document.getElementById('profGenderInput').value = u.gender || 'Nam';
    document.getElementById('profAddressInput').value = u.address || '';
    document.getElementById('profNoteInput').value = u.note || '';

    const myOrders = isAdmin()
      ? state.orders
      : state.orders.filter(
          (o) =>
            o.phone === u.phone ||
            o.customerName.toLowerCase() === (u.name || '').toLowerCase()
        );
    const myOrderIds = new Set(myOrders.map((o) => o.orderId));
    const myTickets = state.tickets.filter((t) => myOrderIds.has(t.orderId));

    document.getElementById('profOrderCount').textContent = String(myOrders.length);
    document.getElementById('profTicketCount').textContent = String(myTickets.length);

    const listEl = document.getElementById('profOrdersList');
    if (myOrders.length === 0) {
      listEl.innerHTML = `<p class="small-muted">Tài khoản chưa có đơn hàng nào. Hãy chọn thực phẩm sạch để trải nghiệm thanh toán VietQR động!</p>`;
    } else {
      listEl.innerHTML = myOrders
        .map((o) => {
          const st = getStatusLabel(o.status);
          return `
            <div class="order-card-item">
              <div class="order-card-top">
                <strong class="mono">${o.orderId}</strong>
                <span class="status-pill ${st.cls}">${st.text}</span>
              </div>
              <div class="small-muted">${o.createdAt} • ${o.address}</div>
              <div style="font-size:12.5px;margin:4px 0;">${o.itemsSummary}</div>
              <div class="bi-row">
                <span>Tổng tiền: <strong class="price-red">${formatMoney(o.total)}</strong></span>
                <span>Mã GD: <strong class="mono">${o.bankRef || 'Chưa có'}</strong></span>
              </div>
              ${o.issueReason ? `<div class="small-muted" style="color:#b45309;margin-top:4px;">Ghi chú sự cố: ${escapeHtml(o.issueReason)}</div>` : ''}
              ${
                o.status === 'reconciling'
                  ? '<div class="rec-sla-inline">⏱ Đang khóa giữ hàng lạnh • Kế toán CSKH đối soát trong &lt; 5 phút</div>'
                  : ''
              }
              ${buildOrderCardActionsHtml(o)}
            </div>
          `;
        })
        .join('');
      bindOrderCardActionEvents(listEl);
    }
  }

  document.getElementById('profileUpdateForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.currentUser) return;
    state.currentUser.name = document.getElementById('profNameInput').value.trim();
    state.currentUser.email = document.getElementById('profEmailInput').value.trim();
    state.currentUser.gender = document.getElementById('profGenderInput').value;
    state.currentUser.address = document.getElementById('profAddressInput').value.trim();
    state.currentUser.note = document.getElementById('profNoteInput').value.trim();

    state.registeredUsers = state.registeredUsers.map((u) =>
      u.phone === state.currentUser.phone ? { ...u, ...state.currentUser } : u
    );
    saveState();
    renderAuthHeader();
    renderProfilePage();
    showToast('Đã cập nhật thông tin cá nhân thành công!');
  });

  document.getElementById('profGoAdminBtn').addEventListener('click', () => switchView('admin'));
  document.getElementById('profLogoutBtn').addEventListener('click', () => {
    state.currentUser = null;
    state.cart = {};
    state.appliedVoucherCode = null;
    pendingAuthAction = null;
    saveState();
    renderAllViews();
    switchView('store');
    showToast('Đã đăng xuất tài khoản.');
  });

  document.getElementById('openAuthBtn').addEventListener('click', () => {
    if (state.currentUser) {
      switchView('profile');
    } else {
      const notice = document.getElementById('authRequireNotice');
      if (notice) notice.hidden = true;
      pendingAuthAction = null;
      openAuthModal();
    }
  });
  document.getElementById('profileOpenPageBtn').addEventListener('click', () => {
    document.getElementById('authModalBackdrop').hidden = true;
    switchView('profile');
  });
  document.getElementById('footerAdminPortalBtn').addEventListener('click', () => {
    if (isAdmin()) switchView('admin');
    else {
      showToast('Đăng nhập tài khoản Quản trị CSKH (admin / 123456) để truy cập cổng nội bộ.');
      openAuthModal();
    }
  });
  document.getElementById('closeAuthModal').addEventListener('click', () => {
    document.getElementById('authModalBackdrop').hidden = true;
    const notice = document.getElementById('authRequireNotice');
    if (notice) notice.hidden = true;
    pendingAuthAction = null;
  });

  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => setAuthMode(tab.dataset.authMode));
  });

  document.getElementById('authForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const phone = document.getElementById('authPhoneInput').value.trim();
    const password = document.getElementById('authPasswordInput').value.trim();

    if (authMode === 'register') {
      const name = document.getElementById('authNameInput').value.trim();
      const user = { name, phone, password, role: 'customer', address: '' };
      state.registeredUsers = state.registeredUsers.filter((u) => u.phone !== phone);
      state.registeredUsers.push(user);
      state.currentUser = user;
      ensureChatThread(user.phone, user.name);
      ensureNotifList(user.phone);
      saveState();
      renderAllViews();
      document.getElementById('authModalBackdrop').hidden = true;
      document.getElementById('authForm').reset();
      showToast(`Đăng ký thành công! Xin chào ${name}.`);
      runPendingAuthAction();
    } else {
      // Ensure default admin account always exists even if older localStorage existed
      const defaults = defaultState().registeredUsers;
      const pool = [...state.registeredUsers, ...defaults];
      const found = pool.find((u) => u.phone.toLowerCase() === phone.toLowerCase() && u.password === password);
      if (!found) {
        showToast('Sai tài khoản hoặc mật khẩu. Dùng các nút đăng nhập mẫu bên dưới nhé!');
        return;
      }
      state.currentUser = found;
      if (found.role !== 'admin') ensureChatThread(found.phone, found.name);
      saveState();
      renderAllViews();
      document.getElementById('authModalBackdrop').hidden = true;
      document.getElementById('authForm').reset();
      showToast(`Đăng nhập thành công (${found.role === 'admin' ? 'Admin CSKH' : 'Khách hàng'}): ${found.name}.`);
      if (found.role === 'admin') {
        pendingAuthAction = null;
        const notice = document.getElementById('authRequireNotice');
        if (notice) notice.hidden = true;
        switchView('admin');
      } else {
        runPendingAuthAction();
      }
    }
  });

  function loginAsDemoCustomer() {
    state.currentUser = {
      name: 'Nguyễn Thanh Viên',
      phone: '0912345678',
      email: 'nguyenthanhvien@gmail.com',
      gender: 'Nam',
      note: 'Gọi trước khi giao 10 phút',
      role: 'customer',
      address: '45 Mai Xuân Thưởng, P. Vĩnh Hải, TP. Nha Trang'
    };
    ensureChatThread('0912345678', 'Nguyễn Thanh Viên');
    saveState();
    renderAllViews();
    document.getElementById('authModalBackdrop').hidden = true;
    if (document.getElementById('view-admin').classList.contains('active')) switchView('store');
    showToast('Đã chuyển sang vai trò Khách hàng: Nguyễn Thanh Viên.');
    runPendingAuthAction();
  }

  function loginAsDemoAdmin() {
    state.currentUser = {
      name: 'Nguyễn Thanh Viên',
      phone: 'admin',
      email: 'cskh@originfarm.vn',
      gender: 'Nam',
      note: 'Quản trị viên hệ thống & Đối soát CSKH',
      role: 'admin',
      address: 'Kho trung tâm Vĩnh Hải, TP. Nha Trang, Khánh Hòa'
    };
    saveState();
    renderAllViews();
    document.getElementById('authModalBackdrop').hidden = true;
    showToast('Đã chuyển sang vai trò Quản trị CSKH (Admin): Nguyễn Thanh Viên.');
    switchView('admin');
  }

  document.getElementById('quickDemoLoginBtn').addEventListener('click', loginAsDemoCustomer);
  document.getElementById('quickAdminLoginBtn').addEventListener('click', loginAsDemoAdmin);
  document.getElementById('demoSwitchCustomerBtn').addEventListener('click', loginAsDemoCustomer);
  document.getElementById('demoSwitchAdminBtn').addEventListener('click', loginAsDemoAdmin);

  document.getElementById('openDemoGuideBtn').addEventListener('click', () => {
    document.getElementById('demoGuideBackdrop').hidden = false;
  });
  document.getElementById('closeDemoGuideModal').addEventListener('click', () => {
    document.getElementById('demoGuideBackdrop').hidden = true;
  });
  document.getElementById('guideCloseOkBtn').addEventListener('click', () => {
    document.getElementById('demoGuideBackdrop').hidden = true;
  });
  document.getElementById('guideGoQrDemoBtn').addEventListener('click', () => {
    document.getElementById('demoGuideBackdrop').hidden = true;
    if (!state.currentUser || isAdmin()) loginAsDemoCustomer();
    openCheckoutModal(true);
  });

  document.getElementById('profileAdminBtn').addEventListener('click', () => {
    document.getElementById('authModalBackdrop').hidden = true;
    switchView('admin');
  });

  document.getElementById('profileViewOrdersBtn').addEventListener('click', () => {
    document.getElementById('authModalBackdrop').hidden = true;
    switchView('reconcile');
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    const wasAdminView = document.getElementById('view-admin').classList.contains('active');
    state.currentUser = null;
    state.cart = {};
    state.appliedVoucherCode = null;
    pendingAuthAction = null;
    saveState();
    renderAllViews();
    document.getElementById('authModalBackdrop').hidden = true;
    if (wasAdminView) switchView('store');
    showToast('Đã đăng xuất — quay lại góc nhìn Khách vãng lai.');
  });

  // ==================== SIDEBAR & STOREFRONT RENDER ====================
  function renderSidebarCategories() {
    const ul = document.getElementById('sidebarCatMenu');
    const items = [
      { id: 'all', name: 'Tất cả sản phẩm', count: DATA.products.length },
      ...DATA.categories.map((c) => ({
        id: c.id,
        name: c.name,
        count: DATA.products.filter((p) => p.category === c.id).length
      }))
    ];

    ul.innerHTML = items
      .map(
        (item) => `
        <li>
          <button type="button" class="${activeCategory === item.id ? 'active' : ''}" data-cat-id="${item.id}">
            <span>${item.name}</span>
            <span class="cat-count">${item.count}</span>
          </button>
        </li>
      `
      )
      .join('');

    ul.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.catId;
        document.getElementById('categoryFilter').value = activeCategory;
        renderSidebarCategories();
        renderProductGrid();
        document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function buildProductCardHtml(p) {
    const qty = state.cart[p.id] || 0;
    const stock = getProductStock(p.id);
    const discountPct = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const urgentExpiry = p.expiryDays <= 3;
    const stockCls = stock === 0 ? 'out' : stock <= 5 ? 'low' : 'ok';
    const stockLabel =
      stock === 0 ? 'Tạm hết hàng' : stock <= 5 ? `Sắp hết: còn ${stock}` : `Còn ${stock} trong kho`;

    return `
      <article class="product-card ${stock === 0 ? 'is-out-of-stock' : ''}" data-id="${p.id}">
        <div class="product-thumb" data-open-product="${p.id}">
          <span class="tag-cert">${p.certType}</span>
          ${discountPct > 0 ? `<span class="tag-discount">-${discountPct}%</span>` : ''}
          ${stock === 0 ? `<span class="tag-out">Hết hàng</span>` : ''}
          <img src="${p.image}" alt="${escapeHtml(p.name)}" class="${p.imgFit === 'cover' ? 'fit-cover' : 'fit-contain'}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.hidden=false;" />
          <div class="img-missing-ph" hidden>
            <span>Chờ ảnh thật</span>
            <small class="mono">${p.image}</small>
          </div>
        </div>
        <div class="product-body">
          <h3 class="product-title" data-open-product="${p.id}">${p.name}</h3>
          <div class="product-meta-line">${p.origin} • ${p.unit}</div>
          <div class="product-hsd-row ${urgentExpiry ? 'urgent' : ''}">
            <span>${p.expiryText}</span>
            <button type="button" class="cert-inspect-btn" data-open-product="${p.id}">ATTP</button>
          </div>
          <div class="product-stock-row ${stockCls}">
            <span class="stock-dot"></span>
            <span>${stockLabel}</span>
          </div>
          <div class="price-row">
            <span class="price-now">${formatMoney(p.price)}</span>
            ${p.oldPrice ? `<span class="price-old">${formatMoney(p.oldPrice)}</span>` : ''}
          </div>
          <div class="card-cta">
            ${
              stock === 0
                ? `<button type="button" class="btn-buy btn-out" disabled>Tạm hết hàng</button>`
                : qty > 0
                ? `<div class="qty-stepper">
                     <button type="button" data-cart-dec="${p.id}" aria-label="Giảm">−</button>
                     <span>${qty}</span>
                     <button type="button" data-cart-inc="${p.id}" aria-label="Tăng">+</button>
                   </div>`
                : `<button type="button" class="btn-buy" data-cart-inc="${p.id}">Mua</button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderDealsGrid() {
    const deals = DATA.products.filter((p) => p.deal).slice(0, 4);
    const grid = document.getElementById('dealsGrid');
    grid.innerHTML = deals.map(buildProductCardHtml).join('');
    bindProductCardEvents(grid);
  }

  function renderProductGrid() {
    const rawSearch = document.getElementById('searchInput').value.trim();
    const sort = document.getElementById('sortFilter').value;

    const catObj = DATA.categories.find((c) => c.id === activeCategory);
    document.getElementById('catalogHeading').textContent = rawSearch
      ? `Kết quả tìm kiếm cho "${rawSearch}"`
      : catObj
      ? catObj.name
      : 'Tất cả thực phẩm sạch';

    let list = DATA.products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (activeCert !== 'all' && p.certType !== activeCert) return false;
      if (activeExpiry === 'today' && p.expiryGroup !== 'today') return false;
      if (activeExpiry === 'short' && p.expiryDays > 5) return false;
      if (activeExpiry === 'long' && p.expiryDays <= 5) return false;
      if (rawSearch && !matchesSearchQuery(p, rawSearch)) return false;
      return true;
    });

    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sort === 'expiry-asc') list.sort((a, b) => a.expiryDays - b.expiryDays);

    document.getElementById('resultCount').textContent = `(${list.length} sản phẩm)`;
    const grid = document.getElementById('productGrid');
    if (list.length === 0) {
      grid.innerHTML = `<div class="panel-block" style="grid-column:1/-1;text-align:center;">
        <p style="margin:0 0 8px;">Không tìm thấy sản phẩm khớp với <strong>"${escapeHtml(rawSearch || 'bộ lọc hiện tại')}"</strong>.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="resetAllFiltersBtn">Xem lại tất cả sản phẩm</button>
      </div>`;
      const resetBtn = document.getElementById('resetAllFiltersBtn');
      if (resetBtn) resetBtn.addEventListener('click', resetAllCatalogFilters);
      return;
    }
    grid.innerHTML = list.map(buildProductCardHtml).join('');
    bindProductCardEvents(grid);
  }

  function resetAllCatalogFilters() {
    activeCategory = 'all';
    activeCert = 'all';
    activeExpiry = 'all';
    document.getElementById('searchInput').value = '';
    document.getElementById('clearSearchBtn').hidden = true;
    document.getElementById('categoryFilter').value = 'all';
    const certAll = document.querySelector('input[name="certRadio"][value="all"]');
    if (certAll) certAll.checked = true;
    const expAll = document.querySelector('input[name="expiryRadio"][value="all"]');
    if (expAll) expAll.checked = true;
    renderSidebarCategories();
    renderProductGrid();
  }

  function bindProductCardEvents(container) {
    container.querySelectorAll('[data-cart-inc]').forEach((btn) => {
      btn.addEventListener('click', () => updateCartQty(btn.dataset.cartInc, 1));
    });
    container.querySelectorAll('[data-cart-dec]').forEach((btn) => {
      btn.addEventListener('click', () => updateCartQty(btn.dataset.cartDec, -1));
    });
    container.querySelectorAll('[data-open-product]').forEach((el) => {
      el.addEventListener('click', () => openProductModal(el.dataset.openProduct));
    });
  }

  // Sidebar & Search Filters
  document.querySelectorAll('input[name="certRadio"]').forEach((r) => {
    r.addEventListener('change', () => {
      activeCert = r.value;
      renderProductGrid();
    });
  });

  document.querySelectorAll('input[name="expiryRadio"]').forEach((r) => {
    r.addEventListener('change', () => {
      activeExpiry = r.value;
      renderProductGrid();
    });
  });

  document.getElementById('categoryFilter').addEventListener('change', (e) => {
    activeCategory = e.target.value;
    renderSidebarCategories();
    renderProductGrid();
  });

  document.getElementById('sortFilter').addEventListener('change', renderProductGrid);

  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const searchDropdown = document.getElementById('searchDropdown');
  const headerSearchWrap = document.getElementById('headerSearchWrap');
  const POPULAR_KEYWORDS = ['Cá hồi', 'Thịt bò Úc', 'Thịt ba rọi', 'Tôm sú', 'Cải Kale', 'Xà lách', 'Táo Envy', 'Gạo ST25', 'Mật ong', 'Sữa TH', 'VietGAP'];

  function renderSearchDropdown() {
    const q = searchInput.value.trim();
    if (!q) {
      searchDropdown.innerHTML = `
        <div class="sd-section-head">Từ khóa tìm kiếm phổ biến</div>
        <div class="sd-popular-wrap">
          ${POPULAR_KEYWORDS.map((kw) => `<button type="button" class="sd-tag" data-sd-kw="${kw}">${kw}</button>`).join('')}
        </div>
      `;
      searchDropdown.querySelectorAll('[data-sd-kw]').forEach((btn) => {
        btn.addEventListener('click', () => {
          searchInput.value = btn.dataset.sdKw;
          clearSearchBtn.hidden = false;
          executeHeaderSearch();
        });
      });
      searchDropdown.hidden = false;
      return;
    }

    const matches = DATA.products.filter((p) => matchesSearchQuery(p, q));
    if (matches.length === 0) {
      searchDropdown.innerHTML = `<div class="sd-empty">Không tìm thấy sản phẩm phù hợp với "<strong>${escapeHtml(q)}</strong>". Thử gõ không dấu như: <em>ca hoi, tom su, thit, sua, vietgap</em>...</div>`;
      searchDropdown.hidden = false;
      return;
    }

    const top = matches.slice(0, 6);
    searchDropdown.innerHTML = `
      <div class="sd-section-head">Gợi ý sản phẩm (${matches.length} kết quả)</div>
      ${top
        .map(
          (p) => `
          <div class="sd-item" data-sd-open="${p.id}">
            <img src="${p.image}" alt="${escapeHtml(p.name)}" class="sd-thumb" />
            <div class="sd-info">
              <strong>${p.name}</strong>
              <div class="sd-meta">${p.certType} • ${p.expiryText} • ${p.origin}</div>
            </div>
            <div class="sd-right">
              <span class="sd-price">${formatMoney(p.price)}</span>
              <button type="button" class="sd-add-btn" data-sd-add="${p.id}">+ Mua</button>
            </div>
          </div>
        `
        )
        .join('')}
      <button type="button" class="sd-footer-btn" id="sdShowAllBtn">
        Xem tất cả ${matches.length} kết quả cho "${escapeHtml(q)}"
      </button>
    `;

    searchDropdown.querySelectorAll('[data-sd-open]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-sd-add]')) return;
        searchDropdown.hidden = true;
        openProductModal(row.dataset.sdOpen);
      });
    });

    searchDropdown.querySelectorAll('[data-sd-add]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        updateCartQty(btn.dataset.sdAdd, 1);
      });
    });

    const showAllBtn = document.getElementById('sdShowAllBtn');
    if (showAllBtn) showAllBtn.addEventListener('click', executeHeaderSearch);
    searchDropdown.hidden = false;
  }

  function executeHeaderSearch() {
    const q = searchInput.value.trim();
    searchDropdown.hidden = true;
    switchView('store');

    // If current category/cert/expiry filter hides all search matches, auto-reset filters so user always finds the product
    if (q) {
      const hasMatchInCurrentFilter = DATA.products.some((p) => {
        if (activeCategory !== 'all' && p.category !== activeCategory) return false;
        if (activeCert !== 'all' && p.certType !== activeCert) return false;
        if (activeExpiry === 'today' && p.expiryGroup !== 'today') return false;
        if (activeExpiry === 'short' && p.expiryDays > 5) return false;
        if (activeExpiry === 'long' && p.expiryDays <= 5) return false;
        return matchesSearchQuery(p, q);
      });
      const hasGlobalMatch = DATA.products.some((p) => matchesSearchQuery(p, q));
      if (!hasMatchInCurrentFilter && hasGlobalMatch) {
        activeCategory = 'all';
        activeCert = 'all';
        activeExpiry = 'all';
        document.getElementById('categoryFilter').value = 'all';
        const certAll = document.querySelector('input[name="certRadio"][value="all"]');
        if (certAll) certAll.checked = true;
        const expAll = document.querySelector('input[name="expiryRadio"][value="all"]');
        if (expAll) expAll.checked = true;
        renderSidebarCategories();
      }
    }

    renderProductGrid();
    document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
  }

  searchInput.addEventListener('focus', renderSearchDropdown);
  searchInput.addEventListener('input', () => {
    clearSearchBtn.hidden = !searchInput.value;
    renderSearchDropdown();
    renderProductGrid();
  });

  document.getElementById('headerSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    executeHeaderSearch();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearSearchBtn.hidden = true;
    renderProductGrid();
    renderSearchDropdown();
    searchInput.focus();
  });

  document.addEventListener('click', (e) => {
    if (!headerSearchWrap.contains(e.target)) {
      searchDropdown.hidden = true;
    }
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') searchDropdown.hidden = true;
  });

  document.querySelectorAll('[data-quick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView('store');
      activeCategory = btn.dataset.quickCat;
      document.getElementById('categoryFilter').value = activeCategory;
      renderSidebarCategories();
      renderProductGrid();
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // ==================== FULL PRODUCT DETAIL PAGE ====================
  function openProductModal(productId) {
    currentProductId = productId;
    renderProductDetailPage(productId);
    switchView('product-detail');
  }

  function getProductReviewEligibility(productId) {
    if (!state.currentUser) {
      return { status: 'guest', order: null };
    }
    const u = state.currentUser;
    const matchingOrders = state.orders.filter((o) => {
      const isPaidOrCod = o.status === 'paid' || o.status === 'cod';
      if (!isPaidOrCod) return false;
      const ownsOrder = o.phone === u.phone;
      if (!ownsOrder) return false;
      return Array.isArray(o.items) && o.items.some((i) => i.id === productId);
    });

    const deliveredOrder = matchingOrders.find((o) => Number(o.deliveryStage || 0) >= 4);
    if (deliveredOrder) {
      return { status: 'delivered', order: deliveredOrder };
    }
    if (matchingOrders.length > 0) {
      return { status: 'in_delivery', order: matchingOrders[0] };
    }
    return { status: 'not_purchased', order: null };
  }

  function compressImageFileToDataUrl(file, maxDim = 720, quality = 0.78) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch {
            resolve(reader.result);
          }
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderProductDetailPage(productId) {
    const p = DATA.products.find((item) => item.id === productId);
    if (!p) return;
    const cat = DATA.categories.find((c) => c.id === p.category);
    const meta = DATA.productDetailsMeta?.[p.id] || {
      desc: 'Thực phẩm sạch tuyển chọn đạt chuẩn an toàn vệ sinh thực phẩm, truy xuất rõ nguồn gốc.',
      storage: `Bảo quản theo hướng dẫn nhãn mác (${p.expiryText}).`,
      cooking: 'Phù hợp chế biến các món ăn gia đình hàng ngày.',
      sold: 150
    };
    const area = getSelectedArea();
    const discountPct = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const saveMoney = p.oldPrice ? p.oldPrice - p.price : 0;
    const reviews = [...(state.customReviews?.[p.id] || []), ...(DATA.defaultReviews || [])];
    const related = DATA.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
    const dates = getProductDates(p);
    const gallery =
      Array.isArray(p.gallery) && p.gallery.length > 0
        ? p.gallery
        : [{ src: p.image, caption: p.name, fit: p.imgFit || 'contain' }];

    let pdpQty = 1;
    let activeImgIdx = 0;
    const container = document.getElementById('productDetailContainer');
    container.innerHTML = `
      <div class="pdp-breadcrumb">
        <button type="button" class="pdp-back-btn" id="pdpBackBtn">
          <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          Quay lại
        </button>
        <span class="pdp-bc-sep" aria-hidden="true">|</span>
        <div class="pdp-crumbs">
          <button type="button" id="pdpHomeBtn">Siêu thị thực phẩm sạch</button>
          <span class="pdp-crumb-arrow">›</span>
          <button type="button" id="pdpCatBtn">${cat ? cat.name : 'Danh mục'}</button>
          <span class="pdp-crumb-arrow">›</span>
          <span class="pdp-crumb-current">${p.name}</span>
        </div>
      </div>

      <div class="panel-block pdp-hero-card">
        <div class="pdp-top-grid">
          <div class="pdp-gallery-col">
            <div class="pdp-gallery-card">
              <span class="tag-cert">${p.certType}</span>
              ${discountPct > 0 ? `<span class="tag-discount">-${discountPct}%</span>` : ''}
              <img id="pdpMainImg" src="${gallery[0].src}" alt="${escapeHtml(p.name)}" class="pdp-main-img ${gallery[0].fit === 'cover' ? 'fit-cover' : 'fit-contain'}" />
              ${
                gallery.length > 1
                  ? `<button type="button" class="pdp-gal-nav prev" id="pdpGalPrev" aria-label="Ảnh trước">‹</button>
                     <button type="button" class="pdp-gal-nav next" id="pdpGalNext" aria-label="Ảnh tiếp theo">›</button>
                     <div class="pdp-gal-caption-bar">
                       <span id="pdpGalCaption">${escapeHtml(gallery[0].caption)}</span>
                       <span class="pdp-gal-count mono" id="pdpGalCount">1 / ${gallery.length}</span>
                     </div>`
                  : ''
              }
            </div>
            ${
              gallery.length > 1
                ? `<div class="pdp-thumbs-row" id="pdpThumbsRow">
                    ${gallery
                      .map(
                        (g, idx) => `
                        <button type="button" class="pdp-thumb-btn ${idx === 0 ? 'active' : ''}" data-gal-idx="${idx}" title="${escapeHtml(g.caption)}">
                          <img src="${g.src}" alt="${escapeHtml(g.caption)}" class="${g.fit === 'cover' ? 'fit-cover' : 'fit-contain'}" />
                          <span>${idx === 0 ? 'Ảnh chính' : idx === 1 ? 'Cận cảnh tươi' : 'Gợi ý món'}</span>
                        </button>
                      `
                      )
                      .join('')}
                  </div>`
                : ''
            }
            <div class="pdp-trust-badges">
              <div class="pdp-trust-pill">
                <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="#008848" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                <span>${p.certType}</span>
              </div>
              <div class="pdp-trust-pill">
                <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="#008848" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <span>${area.eta}</span>
              </div>
              <div class="pdp-trust-pill">
                <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="#008848" stroke-width="2.2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                <span>Đổi trả 24h</span>
              </div>
            </div>
          </div>

          <div class="pdp-info-col">
            <div class="pdp-code-row">
              <span class="cert-pill">${p.certType}</span>
              <span class="pdp-sku mono">${p.id} • Lô ${p.lotCode}</span>
            </div>

            <h1 class="pdp-title">${p.name}</h1>

            <div class="pdp-rating-row">
              <span class="pdp-stars">★ 4.9</span>
              <span>(${reviews.length} đánh giá)</span>
              <span class="pdp-dot">•</span>
              <span>Đã bán <strong>${meta.sold}</strong></span>
              <span class="pdp-dot">•</span>
              <span>Xuất xứ: <strong>${p.origin}</strong></span>
            </div>

            <div class="pdp-price-box">
              <span class="pdp-price-now">${formatMoney(p.price)}</span>
              ${p.oldPrice ? `<span class="price-old" style="font-size:15px;">${formatMoney(p.oldPrice)}</span>` : ''}
              ${saveMoney > 0 ? `<span class="pdp-save-badge">Tiết kiệm ${formatMoney(saveMoney)}</span>` : ''}
              <span class="pdp-unit-pill">${p.unit}</span>
            </div>

            <div class="pdp-bento-grid">
              <div class="pdp-bento-card">
                <div class="pdp-bento-head">
                  <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="#008848" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  Độ tươi &amp; Hạn sử dụng (NĐ 43/2017)
                </div>
                <div class="pdp-bento-val">${p.expiryText}</div>
                <div class="pdp-bento-sub">NSX: <strong>${dates.nsxStr}</strong> • HSD: <strong class="price-red">${dates.hsdStr}</strong> (${p.harvestLabel})</div>
              </div>
              <div class="pdp-bento-card">
                <div class="pdp-bento-head">
                  <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="#008848" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                  Giao lạnh tại ${area.label} (Cách kho ${area.distanceKm} km)
                </div>
                <div class="pdp-bento-val">${area.eta} • Phí ${formatMoney(area.fee)} <span class="pdp-free-hint">(Freeship ≥ ${formatMoney(area.freeFrom)})</span></div>
                <div class="pdp-bento-sub">Xuất từ ${area.warehouse}</div>
              </div>
            </div>

            <div class="pdp-qty-row">
              <span class="pdp-qty-label">Số lượng</span>
              <div class="qty-stepper pdp-stepper">
                <button type="button" id="pdpQtyDec">−</button>
                <span id="pdpQtyVal">${getProductStock(p.id) > 0 ? 1 : 0}</span>
                <button type="button" id="pdpQtyInc">+</button>
              </div>
              <span class="pdp-stock-pill ${getProductStock(p.id) === 0 ? 'out' : getProductStock(p.id) <= 5 ? 'low' : 'ok'}">
                ${
                  getProductStock(p.id) === 0
                    ? 'Tạm hết hàng trong kho lạnh'
                    : getProductStock(p.id) <= 5
                    ? `Sắp hết • Chỉ còn ${getProductStock(p.id)} trong kho`
                    : `Còn ${getProductStock(p.id)} sản phẩm trong kho lạnh`
                }
              </span>
              <span class="small-muted">Đang có trong giỏ: <strong>${state.cart[p.id] || 0}</strong></span>
            </div>

            <div class="pdp-buy-actions">
              <button type="button" class="btn btn-primary btn-pdp-lg" id="pdpAddCartBtn" ${getProductStock(p.id) === 0 ? 'disabled' : ''}>
                <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
                ${getProductStock(p.id) === 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ hàng'}
              </button>
              <button type="button" class="btn btn-pdp-qr btn-pdp-lg" id="pdpBuyNowBtn" ${getProductStock(p.id) === 0 ? 'disabled' : ''}>
                <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/></svg>
                Mua ngay VietQR động
              </button>
              <button type="button" class="btn btn-secondary btn-pdp-lg" id="pdpAskChatBtn">
                <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                Hỏi CSKH
              </button>
            </div>

            <div class="pdp-guarantee-strip">
              <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="#008848" stroke-width="2.4"><path d="M20 6 9 17l-5-5"/></svg>
              <span>Đổi 1-1 hoặc hoàn tiền 100% trong 24h nếu hàng dập nát, sai HSD hoặc sai nhiệt độ lạnh. <button type="button" class="btn-link-green" id="pdpPolicyLink">Xem chính sách →</button></span>
            </div>
          </div>
        </div>
      </div>

      <div class="pdp-details-grid">
        <div class="panel-block pdp-card-modern">
          <div class="pdp-sec-head">
            <h2 class="sub-h2">Hồ sơ Chứng nhận ATTP &amp; Truy xuất nguồn gốc</h2>
            <span class="cert-pill">${p.certCode}</span>
          </div>
          <p class="small-muted mb-14">Công khai đầy đủ theo Nghị định 43/2017/NĐ-CP &amp; Luật ATTP 55/2010/QH12.</p>
          <div class="pdp-spec-list">
            <div class="pdp-spec-item"><span>Quy chuẩn áp dụng</span><strong>${p.certStandard}</strong></div>
            <div class="pdp-spec-item"><span>Mã số chứng nhận</span><strong class="mono text-green">${p.certCode}</strong></div>
            <div class="pdp-spec-item"><span>Tổ chức đánh giá</span><strong>${p.certIssuer}</strong></div>
            <div class="pdp-spec-item"><span>Mã lô thu hoạch (Batch)</span><strong class="mono">${p.lotCode}</strong></div>
            <div class="pdp-spec-item"><span>Vùng trồng / Trang trại</span><strong>${p.origin}</strong></div>
            <div class="pdp-spec-item"><span>Ngày SX / Thu hoạch (NSX)</span><strong>${dates.nsxStr} (${p.harvestLabel})</strong></div>
            <div class="pdp-spec-item"><span>Hạn sử dụng (HSD)</span><strong class="price-red">${dates.hsdStr} — ${p.expiryText}</strong></div>
            <div class="pdp-spec-item"><span>Kết quả kiểm nghiệm</span><span>${p.labNote}</span></div>
          </div>
        </div>

        <div class="panel-block pdp-card-modern">
          <h2 class="sub-h2" style="margin-bottom:8px;">Mô tả sản phẩm, Bảo quản &amp; Chế biến</h2>
          <p class="muted-lead" style="margin-top:0;">${meta.desc}</p>
          <div class="pdp-guide-cards">
            <div class="pdp-guide-box">
              <strong>Hướng dẫn bảo quản</strong>
              <p>${meta.storage}</p>
            </div>
            <div class="pdp-guide-box">
              <strong>Gợi ý chế biến ngon</strong>
              <p>${meta.cooking}</p>
            </div>
          </div>
          <div class="form-actions" style="margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" id="pdpGoCertsBtn">Tra cứu toàn bộ hồ sơ ATTP</button>
            <button type="button" class="btn btn-secondary btn-sm" id="pdpGoPolicyBtn">Xem ưu đãi &amp; Mã giảm giá</button>
          </div>
        </div>
      </div>

      <div class="panel-block pdp-card-modern">
        <div class="pdp-sec-head">
          <h2 class="sub-h2">Đánh giá từ khách hàng đã mua (${reviews.length})</h2>
          <span class="rev-verified-pill">✓ 100% Người mua xác thực</span>
        </div>
        <div class="pdp-review-list">
          ${reviews
            .map((r) => {
              const ini = escapeHtml((r.user || 'K').trim().slice(0, 1).toUpperCase());
              const photosHtml =
                Array.isArray(r.photos) && r.photos.length > 0
                  ? `<div class="rev-photos-grid">
                      ${r.photos
                        .map(
                          (src, pi) =>
                            `<button type="button" class="rev-photo-thumb" data-zoom-rev-img="${escapeHtml(src)}" title="Bấm để phóng to ảnh khách chụp">
                               <img src="${src}" alt="Ảnh đánh giá ${pi + 1}" />
                             </button>`
                        )
                        .join('')}
                    </div>`
                  : '';
              return `
                <div class="pdp-review-item">
                  <div class="pdp-rev-row">
                    <span class="pdp-rev-avatar">${ini}</span>
                    <div style="flex:1;min-width:0;">
                      <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;flex-wrap:wrap;align-items:center;">
                        <div>
                          <strong>${escapeHtml(r.user)}</strong>
                          <span class="rev-verified-pill">✓ Đã mua hàng${r.orderId ? ` • ${escapeHtml(r.orderId)}` : ''}</span>
                        </div>
                        <span class="small-muted"><span class="pdp-stars">${'★'.repeat(r.rating || 5)}</span> • ${r.date}</span>
                      </div>
                      <div style="color:var(--text-sec);">${escapeHtml(r.text)}</div>
                      ${photosHtml}
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        ${(() => {
          const elig = getProductReviewEligibility(p.id);
          if (elig.status === 'in_delivery') {
            return `
              <div class="pdp-review-note in-delivery">
                <div class="rev-note-text">
                  <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                  <span>Đơn <strong class="mono">${escapeHtml(elig.order.orderId)}</strong> đang trên đường giao lạnh — bạn có thể gửi đánh giá sau khi nhận hàng thành công.</span>
                </div>
                <button type="button" class="btn-link-green" id="revTrackOrderBtn" data-track-oid="${escapeHtml(elig.order.orderId)}">Theo dõi đơn hàng →</button>
              </div>
            `;
          }
          if (elig.status !== 'delivered') {
            return `
              <div class="pdp-review-note">
                <div class="rev-note-text">
                  <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                  <span>Chỉ khách hàng đã mua và nhận hàng thành công sản phẩm này mới có thể viết đánh giá kèm ảnh.</span>
                </div>
                ${
                  elig.status === 'guest'
                    ? '<button type="button" class="btn-link-green" id="revLoginLinkBtn">Đăng nhập</button>'
                    : ''
                }
              </div>
            `;
          }
          const verifiedOrder = elig.order;
          return `
            <div class="pdp-review-form-box">
              <div class="rev-form-head">
                <div>
                  <strong style="font-size:13.5px;color:var(--brand-darker);">Viết đánh giá của bạn (kèm ảnh thực tế)</strong>
                  <span class="rev-verified-pill">✓ Đã nhận hàng • Đơn ${escapeHtml(verifiedOrder.orderId)}</span>
                </div>
                <div class="rev-star-picker" id="revStarPicker" aria-label="Chọn số sao">
                  ${[1, 2, 3, 4, 5]
                    .map(
                      (s) =>
                        `<button type="button" class="rev-star-btn active" data-star="${s}" aria-label="${s} sao">★</button>`
                    )
                    .join('')}
                  <span class="rev-star-label" id="revStarLabel">Tuyệt vời (5★)</span>
                </div>
              </div>
              <form id="pdpReviewForm" class="form-stack">
                <div class="form-row-2">
                  <div class="form-group">
                    <label for="revNameInput">Tên hiển thị</label>
                    <input type="text" id="revNameInput" value="${escapeHtml(state.currentUser?.name || '')}" required />
                  </div>
                  <div class="form-group">
                    <label for="revTextInput">Nhận xét về độ tươi, đóng gói giữ lạnh &amp; giao hàng *</label>
                    <input type="text" id="revTextInput" placeholder="VD: Hàng rất tươi, thùng đá gel mát lạnh, đúng hạn sử dụng..." required />
                  </div>
                </div>
                <div class="rev-photo-upload-row">
                  <label class="rev-upload-btn" for="revPhotoInput">
                    <svg class="ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    Thêm ảnh chụp sản phẩm (tối đa 3 ảnh)
                  </label>
                  <input type="file" id="revPhotoInput" accept="image/*" multiple hidden />
                  <span class="small-muted">Hỗ trợ JPG, PNG — ảnh sẽ hiển thị ngay dưới nhận xét của bạn.</span>
                </div>
                <div class="rev-preview-list" id="revPreviewList" hidden></div>
                <div>
                  <button type="submit" class="btn btn-primary btn-sm">Gửi đánh giá đã xác thực</button>
                </div>
              </form>
            </div>
          `;
        })()}
      </div>

      ${
        related.length > 0
          ? `<section class="panel-block pdp-card-modern">
               <h2 class="sub-h2" style="margin-bottom:12px;">Sản phẩm cùng danh mục</h2>
               <div class="product-grid grid-4" id="pdpRelatedGrid">
                 ${related.map(buildProductCardHtml).join('')}
               </div>
             </section>`
          : ''
      }
    `;

    document.getElementById('pdpHomeBtn').addEventListener('click', () => switchView('store'));
    document.getElementById('pdpBackBtn').addEventListener('click', () => switchView('store'));

    if (gallery.length > 1) {
      const mainImg = document.getElementById('pdpMainImg');
      const capEl = document.getElementById('pdpGalCaption');
      const cntEl = document.getElementById('pdpGalCount');
      const thumbBtns = container.querySelectorAll('#pdpThumbsRow [data-gal-idx]');

      const setGalleryIndex = (idx) => {
        activeImgIdx = (idx + gallery.length) % gallery.length;
        const item = gallery[activeImgIdx];
        mainImg.classList.add('is-switching');
        setTimeout(() => {
          mainImg.src = item.src;
          mainImg.alt = item.caption;
          mainImg.className = `pdp-main-img ${item.fit === 'cover' ? 'fit-cover' : 'fit-contain'}`;
          if (capEl) capEl.textContent = item.caption;
          if (cntEl) cntEl.textContent = `${activeImgIdx + 1} / ${gallery.length}`;
        }, 90);
        thumbBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.galIdx) === activeImgIdx));
      };

      thumbBtns.forEach((b) => {
        b.addEventListener('click', () => setGalleryIndex(Number(b.dataset.galIdx)));
      });
      document.getElementById('pdpGalPrev')?.addEventListener('click', () => setGalleryIndex(activeImgIdx - 1));
      document.getElementById('pdpGalNext')?.addEventListener('click', () => setGalleryIndex(activeImgIdx + 1));
    }
    document.getElementById('pdpCatBtn').addEventListener('click', () => {
      activeCategory = p.category;
      document.getElementById('categoryFilter').value = activeCategory;
      renderSidebarCategories();
      renderProductGrid();
      switchView('store');
    });

    const qtyValEl = document.getElementById('pdpQtyVal');
    const maxAvail = Math.max(0, getProductStock(p.id) - (state.cart[p.id] || 0));
    if (maxAvail === 0 && getProductStock(p.id) === 0) pdpQty = 0;
    document.getElementById('pdpQtyInc').addEventListener('click', () => {
      const liveStock = getProductStock(p.id);
      const inCart = state.cart[p.id] || 0;
      if (pdpQty + inCart >= liveStock) {
        showToast(`Kho lạnh hiện chỉ còn ${liveStock} ${p.unit} ${p.name}.`);
        return;
      }
      pdpQty += 1;
      qtyValEl.textContent = String(pdpQty);
    });
    document.getElementById('pdpQtyDec').addEventListener('click', () => {
      if (pdpQty > 1) {
        pdpQty -= 1;
        qtyValEl.textContent = String(pdpQty);
      }
    });

    document.getElementById('pdpAddCartBtn').addEventListener('click', () => {
      if (getProductStock(p.id) <= 0) {
        showToast('Sản phẩm hiện tạm hết hàng trong kho lạnh.');
        return;
      }
      updateCartQty(p.id, Math.max(1, pdpQty));
      renderProductDetailPage(p.id);
    });
    document.getElementById('pdpBuyNowBtn').addEventListener('click', () => {
      if (getProductStock(p.id) <= 0) {
        showToast('Sản phẩm hiện tạm hết hàng trong kho lạnh.');
        return;
      }
      const buyQty = Math.max(1, pdpQty);
      if (
        !requireLogin('mua ngay và thanh toán VietQR động', () => {
          updateCartQty(p.id, buyQty);
          openCheckoutModal(false);
        })
      ) {
        return;
      }
      updateCartQty(p.id, buyQty);
      openCheckoutModal(false);
    });
    document.getElementById('pdpAskChatBtn').addEventListener('click', () => {
      openChatWidget();
      sendUserChatMessage(`Mình cần hỏi thêm về chứng nhận ${p.certCode} và hạn sử dụng của ${p.name} (Lô ${p.lotCode}).`);
    });
    document.getElementById('pdpPolicyLink').addEventListener('click', () => switchView('policy'));
    document.getElementById('pdpGoCertsBtn').addEventListener('click', () => switchView('certs'));
    document.getElementById('pdpGoPolicyBtn').addEventListener('click', () => switchView('policy'));

    container.querySelectorAll('[data-zoom-rev-img]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const body = document.getElementById('productModalBody');
        body.innerHTML = `
          <div style="text-align:center;">
            <h2 id="pmTitle" style="margin:0 0 8px;font-size:17px;">Ảnh chụp thực tế từ khách hàng đã mua</h2>
            <p class="small-muted" style="margin:0 0 12px;">${escapeHtml(p.name)} • Origin Farm Khánh Hòa</p>
            <img src="${btn.dataset.zoomRevImg}" alt="Ảnh đánh giá phóng to" style="max-width:100%;max-height:70vh;border-radius:10px;border:1px solid var(--border);box-shadow:var(--shadow-sm);" />
          </div>
        `;
        document.getElementById('productModalBackdrop').hidden = false;
      });
    });

    document.getElementById('revTrackOrderBtn')?.addEventListener('click', (ev) => {
      openOrderReceiptModal(ev.currentTarget.dataset.trackOid);
    });
    document.getElementById('revLoginLinkBtn')?.addEventListener('click', () => {
      requireLogin('kiểm tra lịch sử mua hàng và đánh giá', () => renderProductDetailPage(p.id));
    });

    const revForm = document.getElementById('pdpReviewForm');
    if (revForm) {
      let selectedRating = 5;
      let pendingRevPhotos = [];
      const starLabels = {
        1: 'Chưa hài lòng (1★)',
        2: 'Bình thường (2★)',
        3: 'Hài lòng (3★)',
        4: 'Rất tốt (4★)',
        5: 'Tuyệt vời (5★)'
      };

      const starBtns = container.querySelectorAll('#revStarPicker [data-star]');
      const starLbl = document.getElementById('revStarLabel');
      starBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedRating = Number(btn.dataset.star);
          starBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.star) <= selectedRating));
          if (starLbl) starLbl.textContent = starLabels[selectedRating];
        });
      });

      const previewList = document.getElementById('revPreviewList');
      const renderRevPreviews = () => {
        if (!previewList) return;
        if (pendingRevPhotos.length === 0) {
          previewList.hidden = true;
          previewList.innerHTML = '';
          return;
        }
        previewList.hidden = false;
        previewList.innerHTML = pendingRevPhotos
          .map(
            (src, idx) => `
            <div class="rev-prev-item">
              <img src="${src}" alt="Ảnh xem trước ${idx + 1}" />
              <button type="button" class="rev-prev-del" data-del-rev-photo="${idx}" aria-label="Xóa ảnh">×</button>
            </div>
          `
          )
          .join('');
        previewList.querySelectorAll('[data-del-rev-photo]').forEach((delBtn) => {
          delBtn.addEventListener('click', () => {
            pendingRevPhotos.splice(Number(delBtn.dataset.delRevPhoto), 1);
            renderRevPreviews();
          });
        });
      };

      document.getElementById('revPhotoInput')?.addEventListener('change', async (ev) => {
        const files = Array.from(ev.target.files || []).slice(0, 3 - pendingRevPhotos.length);
        for (const f of files) {
          const compressed = await compressImageFileToDataUrl(f, 720, 0.78);
          if (pendingRevPhotos.length < 3) pendingRevPhotos.push(compressed);
        }
        renderRevPreviews();
        ev.target.value = '';
      });

      revForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const elig = getProductReviewEligibility(p.id);
        if (elig.status !== 'delivered' || !elig.order) {
          showToast('Bạn chỉ có thể đánh giá sau khi đơn hàng sản phẩm này được giao hoàn tất!');
          return;
        }
        const verifiedOrder = elig.order;
        const user = document.getElementById('revNameInput').value.trim();
        const text = document.getElementById('revTextInput').value.trim();
        if (!user || !text) return;
        if (!state.customReviews) state.customReviews = {};
        if (!state.customReviews[p.id]) state.customReviews[p.id] = [];
        state.customReviews[p.id].unshift({
          user,
          rating: selectedRating,
          date: new Date().toLocaleDateString('vi-VN'),
          text,
          orderId: verifiedOrder.orderId,
          photos: [...pendingRevPhotos]
        });
        saveState();
        showToast('Cảm ơn bạn! Đánh giá đã xác thực mua hàng đã được đăng tải.');
        renderProductDetailPage(p.id);
      });
    }

    const relGrid = document.getElementById('pdpRelatedGrid');
    if (relGrid) bindProductCardEvents(relGrid);
  }

  document.getElementById('closeProductModal').addEventListener('click', () => {
    document.getElementById('productModalBackdrop').hidden = true;
  });

  // ==================== POLICY & VOUCHERS VIEW ====================
  function renderPolicyView() {
    const grid = document.getElementById('policyVoucherGrid');
    if (!grid) return;
    grid.innerHTML = DATA.vouchers
      .map((v) => {
        const isApplied = state.appliedVoucherCode === v.code;
        return `
          <div class="voucher-card">
            <span class="voucher-code-pill mono">${v.code}</span>
            <strong style="font-size:14px;">${v.title}</strong>
            <div class="small-muted">${v.desc}</div>
            <div style="margin-top:6px;">
              <button type="button" class="btn ${isApplied ? 'btn-secondary' : 'btn-primary'} btn-sm" data-policy-voucher="${v.code}">
                ${isApplied ? 'Đang áp dụng trong giỏ' : 'Áp dụng mã này ngay'}
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-policy-voucher]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyVoucherCode(btn.dataset.policyVoucher);
        renderPolicyView();
        openCartDrawer();
      });
    });
  }

  document.getElementById('policyOpenChatReturnBtn').addEventListener('click', () => {
    openChatWidget();
    sendUserChatMessage('Tôi muốn gửi ảnh sản phẩm để yêu cầu đổi trả 1-1 trong 24h theo chính sách Origin Farm.');
  });

  // ==================== CART & DYNAMIC KHÁNH HÒA SHIPPING + VOUCHERS ====================
  function calculateCartDiscount(subtotal, baseShipping, code) {
    if (!code || subtotal === 0) return { discount: 0, voucher: null, error: null };
    const v = DATA.vouchers.find((item) => item.code === code.toUpperCase());
    if (!v) return { discount: 0, voucher: null, error: 'Mã khuyến mãi không tồn tại.' };
    if (subtotal < v.minOrder) {
      return { discount: 0, voucher: null, error: `Mã ${v.code} yêu cầu đơn tối thiểu ${formatMoney(v.minOrder)}.` };
    }
    let discount = 0;
    if (v.type === 'percent') {
      discount = Math.min(Math.round((subtotal * v.value) / 100), v.maxDiscount);
    } else if (v.type === 'fixed') {
      discount = Math.min(v.value, subtotal);
    } else if (v.type === 'freeship') {
      discount = baseShipping;
    }
    return { discount, voucher: v, error: null };
  }

  function getCartTotals() {
    let count = 0;
    let subtotal = 0;
    const items = [];
    for (const [id, qty] of Object.entries(state.cart)) {
      if (qty <= 0) continue;
      const p = DATA.products.find((prod) => prod.id === id);
      if (!p) continue;
      count += qty;
      subtotal += p.price * qty;
      items.push({ ...p, qty });
    }
    const area = getSelectedArea();
    const baseShipping = subtotal === 0 || subtotal >= area.freeFrom ? 0 : area.fee;
    const { discount, voucher } = calculateCartDiscount(subtotal, baseShipping, state.appliedVoucherCode);
    const shipping = voucher?.type === 'freeship' ? 0 : baseShipping;
    const productDiscount = voucher?.type === 'freeship' ? 0 : discount;
    const grandTotal = Math.max(0, subtotal - productDiscount + shipping);

    return {
      count,
      subtotal,
      baseShipping,
      shipping,
      discount: voucher?.type === 'freeship' ? baseShipping : productDiscount,
      voucher,
      area,
      grandTotal,
      items
    };
  }

  function applyVoucherCode(rawCode) {
    if (!requireLogin('áp dụng mã khuyến mãi', () => applyVoucherCode(rawCode))) return;
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) return;
    const { subtotal, baseShipping } = getCartTotals();
    if (subtotal === 0) {
      state.appliedVoucherCode = code;
      saveState();
      renderCartDrawerBody();
      showToast(`Đã lưu mã ${code} — thêm sản phẩm vào giỏ để hệ thống tự giảm giá!`);
      return;
    }
    const check = calculateCartDiscount(subtotal, baseShipping, code);
    if (check.error) {
      showToast(check.error);
      return;
    }
    state.appliedVoucherCode = check.voucher.code;
    saveState();
    renderCartSummary();
    renderCartDrawerBody();
    showToast(`Đã áp dụng mã ${check.voucher.code} (${check.voucher.title})!`);
  }

  function updateCartQty(productId, delta) {
    if (delta > 0 && !requireLogin('thêm sản phẩm vào giỏ hàng', () => updateCartQty(productId, delta))) {
      return;
    }
    const p = DATA.products.find((x) => x.id === productId);
    const stock = getProductStock(productId);
    const cur = state.cart[productId] || 0;
    let next = cur + delta;

    if (delta > 0) {
      if (stock <= 0) {
        showToast(`${p ? p.name : 'Sản phẩm'} hiện tạm hết hàng trong kho lạnh!`);
        return;
      }
      if (next > stock) {
        next = stock;
        showToast(`Kho lạnh hiện chỉ còn ${stock} ${p ? p.unit : 'sản phẩm'} ${p ? p.name : ''}!`);
        if (cur >= stock) return;
      }
    }

    if (next <= 0) delete state.cart[productId];
    else state.cart[productId] = next;
    saveState();
    renderCartSummary();
    renderDealsGrid();
    renderProductGrid();
    renderCartDrawerBody();
    if (delta > 0) showToast(`Đã thêm vào giỏ hàng (Kho còn ${stock}).`);
  }

  function renderCartSummary() {
    const { count, grandTotal } = getCartTotals();
    document.getElementById('cartBadgeNum').textContent = String(count);
    document.getElementById('cartTotalLabel').textContent = formatMoney(grandTotal);
  }

  function renderCartDrawerBody() {
    const { items, subtotal, shipping, discount, voucher, area, grandTotal } = getCartTotals();
    const wrap = document.getElementById('cartItemsContainer');
    if (items.length === 0) {
      wrap.innerHTML = `<div class="panel-block" style="text-align:center;"><p style="margin:0 0 6px;font-weight:600;">Giỏ hàng đang trống</p><p class="small-muted" style="margin:0;">Chọn thực phẩm sạch để trải nghiệm thanh toán VietQR động.</p></div>`;
    } else {
      wrap.innerHTML = items
        .map(
          (item) => `
          <div class="cart-item-row">
            <div class="cart-mini-thumb"><img src="${item.image}" alt="${escapeHtml(item.name)}" /></div>
            <div>
              <strong style="font-size:13px;display:block;">${item.name}</strong>
              <div class="small-muted">${formatMoney(item.price)} • ${item.certType}</div>
              <div class="small-muted">${item.expiryText}</div>
            </div>
            <div class="qty-stepper" style="width:92px;">
              <button type="button" data-drawer-dec="${item.id}">−</button>
              <span>${item.qty}</span>
              <button type="button" data-drawer-inc="${item.id}">+</button>
            </div>
          </div>
        `
        )
        .join('');

      wrap.querySelectorAll('[data-drawer-inc]').forEach((b) =>
        b.addEventListener('click', () => updateCartQty(b.dataset.drawerInc, 1))
      );
      wrap.querySelectorAll('[data-drawer-dec]').forEach((b) =>
        b.addEventListener('click', () => updateCartQty(b.dataset.drawerDec, -1))
      );
    }

    const areaStrip = document.getElementById('drawerAreaStrip');
    if (areaStrip) {
      areaStrip.textContent = `${area.label} • Cách kho ${area.distanceKm} km (${area.eta}) • Miễn phí ship từ ${formatMoney(area.freeFrom)}`;
    }

    const chipsWrap = document.getElementById('drawerVoucherChips');
    if (chipsWrap) {
      chipsWrap.innerHTML = DATA.vouchers
        .map(
          (v) =>
            `<button type="button" class="voucher-chip ${state.appliedVoucherCode === v.code ? 'active' : ''}" data-pick-voucher="${v.code}">${v.code}</button>`
        )
        .join('');
      chipsWrap.querySelectorAll('[data-pick-voucher]').forEach((b) =>
        b.addEventListener('click', () => applyVoucherCode(b.dataset.pickVoucher))
      );
    }

    const appliedNote = document.getElementById('appliedVoucherNote');
    if (appliedNote) {
      if (voucher) {
        appliedNote.hidden = false;
        appliedNote.innerHTML = `<span>Đã áp mã <strong>${voucher.code}</strong> (${voucher.title})</span> <button type="button" class="btn-link-green" id="removeVoucherBtn">Gỡ mã</button>`;
        document.getElementById('removeVoucherBtn').addEventListener('click', () => {
          state.appliedVoucherCode = null;
          saveState();
          renderCartSummary();
          renderCartDrawerBody();
        });
      } else {
        appliedNote.hidden = true;
      }
    }

    document.getElementById('drawerSubtotal').textContent = formatMoney(subtotal);
    const discRow = document.getElementById('drawerDiscountRow');
    if (discount > 0 && voucher?.type !== 'freeship') {
      discRow.hidden = false;
      document.getElementById('drawerDiscount').textContent = `-${formatMoney(discount)}`;
    } else {
      discRow.hidden = true;
    }

    document.getElementById('drawerShippingLabel').textContent = `Phí giao lạnh (${area.zone})`;
    document.getElementById('drawerShipping').textContent =
      shipping === 0 ? (subtotal === 0 ? '0đ' : 'Miễn phí') : formatMoney(shipping);
    document.getElementById('drawerGrandTotal').textContent = formatMoney(grandTotal);
  }

  document.getElementById('applyVoucherBtn').addEventListener('click', () => {
    const inp = document.getElementById('voucherInput');
    applyVoucherCode(inp.value);
    inp.value = '';
  });

  function openCartDrawer() {
    renderCartDrawerBody();
    document.getElementById('cartBackdrop').hidden = false;
    document.getElementById('cartDrawer').hidden = false;
  }

  function closeCartDrawer() {
    document.getElementById('cartBackdrop').hidden = true;
    document.getElementById('cartDrawer').hidden = true;
  }

  document.getElementById('openCartBtn').addEventListener('click', openCartDrawer);
  document.getElementById('closeCartBtn').addEventListener('click', closeCartDrawer);
  document.getElementById('cartBackdrop').addEventListener('click', closeCartDrawer);

  // ==================== CHECKOUT & DYNAMIC VIETQR ====================
  function openCheckoutModal(autoSample = false) {
    if (!requireLogin('đặt hàng và thanh toán VietQR động', () => openCheckoutModal(autoSample))) {
      return;
    }
    let totals = getCartTotals();
    if (totals.items.length === 0) {
      const sampleIds = ['OF-RC01', 'OF-TC02'].filter((id) => getProductStock(id) > 0);
      const fallbackId = sampleIds.length > 0 ? sampleIds : DATA.products.filter((p) => getProductStock(p.id) > 0).slice(0, 2).map((p) => p.id);
      if (fallbackId.length === 0) {
        showToast('Toàn bộ kho mẫu hiện đã hết hàng — Admin có thể bấm "+10" nhập kho hoặc Khôi phục mẫu.');
        return;
      }
      fallbackId.forEach((id) => {
        state.cart[id] = 1;
      });
      saveState();
      renderCartSummary();
      renderDealsGrid();
      renderProductGrid();
      totals = getCartTotals();
      showToast('Đã thêm nhanh sản phẩm mẫu còn hàng vào giỏ để thử VietQR động.');
    }

    closeCartDrawer();
    document.getElementById('checkoutFormPane').hidden = false;
    document.getElementById('checkoutQrPane').hidden = true;
    document.getElementById('checkoutReceiptPane').hidden = true;
    document.getElementById('demoSimPanel').hidden = false;

    const { items, subtotal, discount, shipping, voucher, area, grandTotal } = totals;
    const ckSlotEl = document.getElementById('ckSlot');
    if (ckSlotEl && ckSlotEl.options[0]) {
      const fastLabel = `${area.eta} (Cách kho ${area.distanceKm} km — Thùng giữ lạnh 0–5°C)`;
      ckSlotEl.options[0].value = fastLabel;
      ckSlotEl.options[0].textContent = fastLabel;
      ckSlotEl.selectedIndex = 0;
    }
    const fastSlotSub = document.getElementById('ckFastSlotSub');
    if (fastSlotSub) fastSlotSub.textContent = `${area.eta} • Cách kho ${area.distanceKm} km`;
    document.querySelectorAll('#ckSlotCards .ck-option-card').forEach((card, idx) => {
      card.classList.toggle('active', idx === 0);
    });

    const paySelect = document.getElementById('ckPayMethod');
    if (paySelect) {
      document.querySelectorAll('#ckPayCards .ck-pay-card').forEach((card) => {
        card.classList.toggle('active', card.dataset.payVal === paySelect.value);
      });
      syncCheckoutSubmitLabel(paySelect.value);
    }

    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const preview = document.getElementById('ckOrderPreview');
    preview.innerHTML = `
      <div class="ck-sum-head">
        <strong>Tóm tắt đơn hàng (${totalQty} món)</strong>
        <span class="small-muted">${escapeHtml(area.label)}</span>
      </div>
      <div class="ck-sum-items">
        ${items
          .map(
            (i) => `
          <div class="ck-sum-item">
            <img src="${i.image}" alt="${escapeHtml(i.name)}" class="ck-sum-thumb" />
            <div style="min-width:0;">
              <div class="ck-sum-name">${escapeHtml(i.name)}</div>
              <div class="ck-sum-meta">${escapeHtml(i.unit)} × ${i.qty} • <span class="mono">${escapeHtml(i.lotCode)}</span></div>
            </div>
            <div class="ck-sum-price">${formatMoney(i.price * i.qty)}</div>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="ck-sum-rows">
        <div class="ck-sum-row"><span>Tạm tính</span><strong>${formatMoney(subtotal)}</strong></div>
        ${
          discount > 0
            ? `<div class="ck-sum-row text-green"><span>Giảm giá (${escapeHtml(voucher?.code || 'KM')})</span><strong>-${formatMoney(discount)}</strong></div>`
            : ''
        }
        <div class="ck-sum-row">
          <span>Phí giao lạnh (${area.distanceKm} km)</span>
          <strong class="${shipping === 0 ? 'text-green' : ''}">${shipping === 0 ? 'Miễn phí' : formatMoney(shipping)}</strong>
        </div>
        <div class="ck-sum-row">
          <span>Dự kiến nhận hàng</span>
          <strong class="text-green">${escapeHtml(area.eta)}</strong>
        </div>
      </div>
      <div class="ck-sum-total">
        <span>Tổng thanh toán</span>
        <strong>${formatMoney(grandTotal)}</strong>
      </div>
      <div class="small-muted" style="text-align:right;margin-top:2px;">Đã bao gồm thùng đá gel giữ nhiệt 0–5°C</div>
    `;

    const savedCard = document.getElementById('ckSavedAddressCard');
    const addrWrap = document.getElementById('ckAddressInputsWrap');
    const changeBtn = document.getElementById('ckChangeAddrBtn');
    const sampleBtn = document.getElementById('ckFillSampleBtn');
    const areaMetaEl = document.getElementById('ckSavedAreaMeta');
    const hasSavedAddress = Boolean(
      state.currentUser &&
        state.currentUser.name &&
        state.currentUser.phone &&
        state.currentUser.address &&
        state.currentUser.address.trim()
    );

    if (hasSavedAddress) {
      document.getElementById('ckName').value = state.currentUser.name;
      document.getElementById('ckPhone').value = state.currentUser.phone;
      document.getElementById('ckAddress').value = state.currentUser.address;
      document.getElementById('ckSavedNamePhone').textContent = `${state.currentUser.name} • ${state.currentUser.phone}`;
      document.getElementById('ckSavedAddrText').textContent = state.currentUser.address;
      if (areaMetaEl) areaMetaEl.textContent = `${area.warehouse} • Cách kho ${area.distanceKm} km (${area.eta})`;
      savedCard.hidden = false;
      addrWrap.hidden = true;
      changeBtn.textContent = 'Thay đổi';
      if (sampleBtn) sampleBtn.hidden = true;
    } else {
      savedCard.hidden = true;
      addrWrap.hidden = false;
      if (state.currentUser) {
        document.getElementById('ckName').value = state.currentUser.name || '';
        document.getElementById('ckPhone').value = state.currentUser.phone || '';
        document.getElementById('ckAddress').value = '';
        if (sampleBtn) sampleBtn.hidden = true;
      } else {
        if (sampleBtn) sampleBtn.hidden = false;
        if (autoSample) {
          fillSampleCheckoutForm();
        } else {
          document.getElementById('ckName').value = '';
          document.getElementById('ckPhone').value = '';
          document.getElementById('ckAddress').value = '';
        }
      }
    }
    document.getElementById('checkoutModalBackdrop').hidden = false;
  }

  function syncCheckoutSubmitLabel(payVal) {
    const btn = document.getElementById('ckSubmitOrderBtn');
    if (!btn) return;
    btn.textContent =
      payVal === 'cod' ? 'Xác nhận đặt đơn COD ngay →' : 'Tạo đơn & Sinh mã VietQR động →';
  }

  document.querySelectorAll('#ckSlotCards [data-slot-idx]').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.slotIdx);
      const sel = document.getElementById('ckSlot');
      if (sel && sel.options[idx]) sel.selectedIndex = idx;
      document.querySelectorAll('#ckSlotCards .ck-option-card').forEach((c) => {
        c.classList.toggle('active', c === card);
      });
    });
  });

  document.querySelectorAll('#ckPayCards [data-pay-val]').forEach((card) => {
    card.addEventListener('click', () => {
      const val = card.dataset.payVal;
      const sel = document.getElementById('ckPayMethod');
      if (sel) sel.value = val;
      document.querySelectorAll('#ckPayCards .ck-pay-card').forEach((c) => {
        c.classList.toggle('active', c === card);
      });
      syncCheckoutSubmitLabel(val);
    });
  });

  document.getElementById('ckChangeAddrBtn')?.addEventListener('click', () => {
    const addrWrap = document.getElementById('ckAddressInputsWrap');
    const btn = document.getElementById('ckChangeAddrBtn');
    const willShow = addrWrap.hidden;
    addrWrap.hidden = !willShow;
    btn.textContent = willShow ? 'Thu gọn' : 'Thay đổi';
    if (willShow) document.getElementById('ckAddress').focus();
  });

  function fillSampleCheckoutForm() {
    const area = getSelectedArea();
    document.getElementById('ckName').value = 'Nguyễn Thanh Viên';
    document.getElementById('ckPhone').value = '0912345678';
    document.getElementById('ckAddress').value = `45 Mai Xuân Thưởng, ${area.label}, Khánh Hòa`;
  }

  document.getElementById('proceedCheckoutBtn').addEventListener('click', () => openCheckoutModal(false));
  document.getElementById('heroDemoFlowBtn').addEventListener('click', () => openCheckoutModal(true));
  document.getElementById('ckFillSampleBtn').addEventListener('click', fillSampleCheckoutForm);
  document.getElementById('closeCheckoutModal').addEventListener('click', () => {
    document.getElementById('checkoutModalBackdrop').hidden = true;
    clearInterval(qrCountdownInterval);
    clearInterval(deliverySimInterval);
    deliverySimInterval = null;
  });

  document.getElementById('checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const { items, subtotal, discount, shipping, voucher, area, grandTotal } = getCartTotals();
    if (items.length === 0) return;

    const insufficient = items.find((i) => i.qty > getProductStock(i.id));
    if (insufficient) {
      const avail = getProductStock(insufficient.id);
      if (avail <= 0) delete state.cart[insufficient.id];
      else state.cart[insufficient.id] = avail;
      saveState();
      renderAllViews();
      showToast(`Kho lạnh chỉ còn ${avail} ${insufficient.unit} ${insufficient.name}. Đã tự động cập nhật lại giỏ hàng.`);
      return;
    }

    const finalCustomerName = document.getElementById('ckName').value.trim();
    const finalPhone = document.getElementById('ckPhone').value.trim();
    const finalAddress = document.getElementById('ckAddress').value.trim();

    // Auto-save address to logged-in profile if not saved yet
    if (state.currentUser && !state.currentUser.address && finalAddress) {
      state.currentUser.address = finalAddress;
      state.registeredUsers = state.registeredUsers.map((u) =>
        u.phone === state.currentUser.phone ? { ...u, address: finalAddress } : u
      );
    }

    const method = document.getElementById('ckPayMethod').value;
    const orderId = generateOrderId();
    const newOrder = {
      orderId,
      customerName: finalCustomerName,
      phone: finalPhone,
      address: finalAddress,
      deliveryAreaId: area.id,
      deliveryAreaLabel: area.label,
      deliveryDistanceKm: area.distanceKm,
      deliveryEta: area.eta,
      deliveryWarehouse: area.warehouse,
      deliveryStage: 0,
      deliverySlot: document.getElementById('ckSlot').value,
      items: items.map((i) => {
        const d = getProductDates(i);
        return {
          id: i.id,
          name: i.name,
          unit: i.unit,
          lotCode: i.lotCode,
          expiryText: `${i.expiryText} (NSX ${d.nsxStr} – HSD ${d.hsdStr})`,
          price: i.price,
          qty: i.qty
        };
      }),
      itemsSummary: items.map((i) => `${i.name} x${i.qty}`).join(', '),
      subtotal,
      discount,
      voucherCode: voucher?.code || null,
      shipping,
      total: grandTotal,
      paymentMethod: method,
      status: method === 'cod' ? 'cod' : 'waiting_payment',
      createdAt: formatDateTime(new Date()),
      paidAt: method === 'cod' ? formatDateTime(new Date()) : null,
      bankRef: null,
      bankName: method === 'cod' ? 'COD' : (QR_CHANNELS[method]?.badge || 'VietQR Động'),
      issueReason: null,
      stockDeducted: false
    };

    reserveOrderStock(newOrder);
    addAuditLog(
      `[TỒN KHO LẠNH] Đã trừ & khóa giữ hàng cho đơn ${orderId}: ${newOrder.itemsSummary}.`,
      'ok'
    );
    state.orders.unshift(newOrder);
    state.activeOrderId = orderId;
    state.cart = {};
    state.appliedVoucherCode = null;
    saveState();
    renderAllViews();

    if (method === 'cod') {
      pushNotification(getActiveNotifKey(), {
        category: 'order',
        kind: 'payment',
        title: `Đặt đơn COD thành công — ${orderId}`,
        body: `Tổng thu hộ ${formatMoney(grandTotal)}. Kho lạnh Origin Farm đang đóng gói giữ nhiệt 0–5°C. Bấm để xem Hóa đơn điện tử.`,
        action: { type: 'receipt', value: orderId }
      });
      saveState();
      renderNotifications();
      showOrderReceiptPane(newOrder);
      showToast(`Đặt đơn COD ${orderId} thành công! Đã tự động trừ tồn kho lạnh.`);
      return;
    }

    showDynamicQrPane(newOrder);
  });

  const QR_CHANNELS = {
    'vietqr-mb': {
      badge: 'VietQR • MB Bank',
      bankLabel: 'MB Bank (NAPAS 247 — Kênh chính)',
      bankCode: 'MB',
      accountNo: '090123456789',
      accent: '#008848',
      tip: 'Quét bằng App Ngân hàng, MoMo, VNPAY hoặc ZaloPay — Số tiền & Mã đơn tự động điền.'
    },
    'vietqr-vcb': {
      badge: 'VietQR • Vietcombank',
      bankLabel: 'Vietcombank (NAPAS 247 — Dự phòng)',
      bankCode: 'VCB',
      accountNo: '1029384756',
      accent: '#006b38',
      tip: 'Kênh nhận tiền dự phòng Vietcombank chuẩn VietQR — dùng khi ngân hàng chính bảo trì.'
    },
    momo: {
      badge: 'MoMo • VietQR',
      bankLabel: 'MoMo (Liên thông VietQR MB Bank)',
      bankCode: 'MB',
      accountNo: '090123456789',
      accent: '#a50064',
      tip: 'Mở ứng dụng MoMo → chọn "Quét mã" để thanh toán liên thông VietQR, tự điền tiền & mã đơn.'
    },
    vnpay: {
      badge: 'VNPAY-QR • VietQR',
      bankLabel: 'VNPAY-QR (Liên thông VietQR VCB)',
      bankCode: 'VCB',
      accountNo: '1029384756',
      accent: '#005baa',
      tip: 'Mở App Ngân hàng hỗ trợ VNPAY-QR → quét mã liên thông để thanh toán nhanh.'
    },
    zalopay: {
      badge: 'ZaloPay • VietQR',
      bankLabel: 'ZaloPay (Liên thông VietQR MB Bank)',
      bankCode: 'MB',
      accountNo: '090123456789',
      accent: '#0068ff',
      tip: 'Mở Zalo / ZaloPay → chọn "Quét mã QR" để thanh toán liên thông VietQR, tự điền tiền & mã đơn.'
    }
  };

  function applyQrChannelToPane(order, channelId) {
    const ch = QR_CHANNELS[channelId] || QR_CHANNELS['vietqr-mb'];
    order.paymentMethod = channelId;
    order.bankName = ch.badge;

    const memo = `ORIGINFARM ${order.orderId}`;
    document.getElementById('qrChannelBadge').textContent = ch.badge;
    document.getElementById('qrChannelBadge').style.background = ch.accent;
    const accentBar = document.getElementById('qrCardAccent');
    if (accentBar) accentBar.style.background = ch.accent;
    document.getElementById('qrBankLabelText').textContent = ch.bankLabel;
    document.getElementById('qrAccountNo').textContent = ch.accountNo;
    document.getElementById('qrScanTip').textContent = ch.tip;

    document.querySelectorAll('#qrChannelSwitcher [data-qr-ch]').forEach((btn) => {
      const isAct = btn.dataset.qrCh === channelId;
      btn.classList.toggle('active', isAct);
      btn.style.background = isAct ? ch.accent : '';
    });

    const qrUrl = `https://img.vietqr.io/image/${ch.bankCode}-${ch.accountNo}-compact2.png?amount=${order.total}&addInfo=${encodeURIComponent(
      memo
    )}&accountName=${encodeURIComponent('CUA HANG ORIGIN FARM')}`;

    const img = document.getElementById('dynamicQrImg');
    const fallback = document.getElementById('qrSvgFallback');
    img.hidden = false;
    fallback.hidden = true;
    img.src = qrUrl;
    img.onerror = () => {
      img.hidden = true;
      fallback.hidden = false;
      fallback.innerHTML = buildOfflineQrSvg(order.orderId, order.total, memo);
    };

    document.getElementById('copyAccountBtn').onclick = () => copyText(ch.accountNo, 'Đã sao chép số tài khoản.');
    document.getElementById('copyAmountBtn').onclick = () => copyText(String(order.total), 'Đã sao chép số tiền.');
    document.getElementById('copyMemoBtn').onclick = () => copyText(memo, 'Đã sao chép nội dung chuyển khoản.');
    saveState();
  }

  document.querySelectorAll('#qrChannelSwitcher [data-qr-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const order = state.orders.find((o) => o.orderId === state.activeOrderId);
      if (!order) return;
      applyQrChannelToPane(order, btn.dataset.qrCh);
      showToast(`Đã chuyển kênh QR sang ${QR_CHANNELS[btn.dataset.qrCh].badge}.`);
    });
  });

  function showDynamicQrPane(order) {
    document.getElementById('checkoutFormPane').hidden = true;
    document.getElementById('checkoutQrPane').hidden = false;
    document.getElementById('checkoutReceiptPane').hidden = true;
    document.getElementById('demoSimPanel').hidden = false;
    document.getElementById('qrErrorActionBox').hidden = true;
    const switcher = document.getElementById('qrChannelSwitcher');
    if (switcher) switcher.hidden = false;
    const expOv = document.getElementById('qrExpiredOverlay');
    if (expOv) expOv.hidden = true;

    const memo = `ORIGINFARM ${order.orderId}`;
    document.getElementById('qrOrderIdText').textContent = order.orderId;
    document.getElementById('qrAmountText').textContent = formatMoney(order.total);
    document.getElementById('qrAddInfoText').textContent = memo;

    const initialCh = QR_CHANNELS[order.paymentMethod] ? order.paymentMethod : 'vietqr-mb';
    applyQrChannelToPane(order, initialCh);
    updateQrStatusBanner(order.status);
    startQrCountdown();
  }

  function buildOfflineQrSvg(orderId, amount, memo) {
    return `
      <div style="text-align:center;padding:6px;">
        <svg viewBox="0 0 120 120" width="165" height="165" style="margin:auto;">
          <rect width="120" height="120" rx="6" fill="#ffffff" stroke="#008848" stroke-width="3"/>
          <rect x="12" y="12" width="28" height="28" fill="#0f172a"/><rect x="18" y="18" width="16" height="16" fill="#fff"/><rect x="22" y="22" width="8" height="8" fill="#0f172a"/>
          <rect x="80" y="12" width="28" height="28" fill="#0f172a"/><rect x="86" y="18" width="16" height="16" fill="#fff"/><rect x="90" y="22" width="8" height="8" fill="#0f172a"/>
          <rect x="12" y="80" width="28" height="28" fill="#0f172a"/><rect x="18" y="86" width="16" height="16" fill="#fff"/><rect x="22" y="90" width="8" height="8" fill="#0f172a"/>
          <rect x="46" y="46" width="28" height="28" rx="4" fill="#e8f5ee" stroke="#008848" stroke-width="2"/>
          <text x="60" y="64" text-anchor="middle" font-size="11" font-weight="bold" fill="#006b38">QR</text>
        </svg>
        <div class="small-muted" style="margin-top:6px;">VietQR: <strong>${memo}</strong><br/>Số tiền: <strong>${formatMoney(amount)}</strong></div>
      </div>
    `;
  }

  function startQrCountdown() {
    clearInterval(qrCountdownInterval);
    qrSecondsLeft = 900;
    const label = document.getElementById('qrCountdownLabel');
    const expOv = document.getElementById('qrExpiredOverlay');
    if (expOv) expOv.hidden = true;
    const renderTimer = () => {
      const m = String(Math.floor(qrSecondsLeft / 60)).padStart(2, '0');
      const s = String(qrSecondsLeft % 60).padStart(2, '0');
      label.textContent = `${m}:${s}`;
    };
    renderTimer();
    qrCountdownInterval = setInterval(() => {
      if (qrSecondsLeft > 0) {
        qrSecondsLeft -= 1;
        renderTimer();
        if (qrSecondsLeft === 0) {
          clearInterval(qrCountdownInterval);
          if (expOv) expOv.hidden = false;
          showToast('Mã QR đã hết thời gian giữ đơn (00:00). Bấm "Tạo lại mã QR mới" để tiếp tục.');
        }
      }
    }, 1000);
  }

  document.getElementById('refreshQrBtn')?.addEventListener('click', () => {
    const order = state.orders.find((o) => o.orderId === state.activeOrderId);
    if (!order) return;
    applyQrChannelToPane(order, order.paymentMethod || 'vietqr-mb');
    startQrCountdown();
    showToast('Đã làm mới mã QR động với thời hạn 15 phút.');
  });

  function updateQrStatusBanner(status) {
    const banner = document.getElementById('qrStatusBanner');
    const title = document.getElementById('qrStatusTitle');
    const sub = document.getElementById('qrStatusSub');

    banner.className = 'order-status-pill';
    if (status === 'paid') {
      banner.classList.add('status-paid');
      title.textContent = 'Đã thanh toán';
      sub.textContent = 'Hệ thống đã khớp lệnh tự động và chuyển kho đóng gói giữ lạnh giao trong 2 giờ.';
    } else if (status === 'payment_error' || status === 'reconciling') {
      banner.classList.add('status-error');
      title.textContent = 'Chưa ghi nhận CK';
      sub.textContent = 'Đơn hàng được giữ ưu tiên. Hãy báo lỗi qua Live Chat hoặc gửi Ticket đối soát bên dưới.';
    } else {
      banner.classList.add('status-waiting');
      title.textContent = 'Chờ xác nhận...';
      sub.textContent = 'Hệ thống tự động kiểm tra giao dịch qua Webhook mỗi 5 giây.';
    }
  }

  function copyText(txt, toastMsg) {
    navigator.clipboard?.writeText(txt);
    showToast(toastMsg);
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copy, 'Đã sao chép số tài khoản.'));
  });

  function getDeliveryStagesForOrder(order) {
    const area =
      DATA.deliveryAreas.find((a) => a.id === order.deliveryAreaId) ||
      DATA.deliveryAreas.find((a) => a.label === order.deliveryAreaLabel) ||
      getSelectedArea();
    const dist = typeof order.deliveryDistanceKm === 'number' ? order.deliveryDistanceKm : (area.distanceKm || 4.5);
    const eta = order.deliveryEta || area.eta || 'Giao lạnh 50–70 phút';
    const warehouse = order.deliveryWarehouse || area.warehouse || 'Kho lạnh Vĩnh Hải (28 Phạm Văn Đồng)';
    const destLabel = order.deliveryAreaLabel || order.address || area.label;

    return {
      dist,
      eta,
      warehouse,
      destLabel,
      stages: [
        {
          title: 'Xác nhận & Giữ tồn kho',
          desc: `Đã khớp ${order.paymentMethod === 'cod' ? 'đơn COD' : 'VietQR'} & khóa giữ lô hàng tươi sống FEFO.`,
          temp: '2.4°C',
          remainKm: dist,
          pct: 6,
          statusText: `Đơn ${order.orderId} đã xác nhận — chuẩn bị xuất kho lạnh.`
        },
        {
          title: 'Đóng gói tại Kho lạnh',
          desc: `Nhân viên ${warehouse.split('(')[0].trim()} dán tem mã lô ATTP & chèn đá gel 0–5°C.`,
          temp: '2.5°C',
          remainKm: dist,
          pct: 28,
          statusText: `Đang đóng thùng giữ nhiệt 0–5°C tại ${warehouse}.`
        },
        {
          title: 'Bàn giao Xe lạnh NT-01',
          desc: 'Tài xế Nguyễn Minh Khôi (79C-168.xx) đã nhận đơn & quét cảm biến nhiệt.',
          temp: '2.8°C',
          remainKm: Number((dist * 0.85).toFixed(1)),
          pct: 52,
          statusText: `Xe lạnh NT-01 vừa rời ${warehouse.split('(')[0].trim()} hướng về ${destLabel}.`
        },
        {
          title: 'Đang giao đến bạn',
          desc: `Tài xế đang trên tuyến đường đến ${destLabel} (${eta}).`,
          temp: '3.1°C',
          remainKm: Number(Math.max(0.4, dist * 0.28).toFixed(1)),
          pct: 78,
          statusText: `Sắp tới nơi! Tài xế cách điểm giao ~${Math.max(0.4, dist * 0.28).toFixed(1)} km — sẽ gọi trước 5 phút.`
        },
        {
          title: 'Đã giao tận tay',
          desc: 'Khách đã kiểm tra độ tươi, nhãn HSD & nhận hàng thành công (Bảo hành 24h).',
          temp: '2.9°C • Đạt chuẩn',
          remainKm: 0,
          pct: 100,
          statusText: `Hoàn tất giao lạnh đến ${order.customerName}! Cảm ơn bạn đã tin chọn Origin Farm.`
        }
      ]
    };
  }

  function showOrderReceiptPane(order) {
    clearInterval(qrCountdownInterval);
    clearInterval(deliverySimInterval);
    deliverySimInterval = null;
    document.getElementById('checkoutFormPane').hidden = true;
    document.getElementById('checkoutQrPane').hidden = true;
    const pane = document.getElementById('checkoutReceiptPane');
    pane.hidden = false;

    const isCod = order.paymentMethod === 'cod';
    if (typeof order.deliveryStage !== 'number') order.deliveryStage = 0;
    const routeMeta = getDeliveryStagesForOrder(order);

    const itemRows = Array.isArray(order.items) && order.items.length > 0
      ? order.items
          .map(
            (i, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td>
                <strong>${escapeHtml(i.name)}</strong><br/>
                <span class="small-muted mono">Lô: ${escapeHtml(i.lotCode)}</span> • <span class="small-muted">${escapeHtml(i.expiryText)}</span>
              </td>
              <td>${i.qty} ${escapeHtml(i.unit)}</td>
              <td>${formatMoney(i.price)}</td>
              <td><strong>${formatMoney(i.price * i.qty)}</strong></td>
            </tr>
          `
          )
          .join('')
      : `<tr><td>1</td><td colspan="3">${escapeHtml(order.itemsSummary)}</td><td><strong>${formatMoney(order.total)}</strong></td></tr>`;

    pane.innerHTML = `
      <div class="receipt-hero-ok">
        <span class="receipt-check-circle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>
        </span>
        <div>
          <h2>${isCod ? 'Đặt hàng thành công!' : 'Thanh toán VietQR thành công — Đơn hàng đã được xác nhận!'}</h2>
          <p>Kho lạnh Origin Farm đang xử lý và giao theo lộ trình <strong>${escapeHtml(routeMeta.eta)}</strong> (Cách kho ~<strong>${routeMeta.dist} km</strong>).</p>
        </div>
      </div>

      <!-- LIVE COLD-CHAIN DELIVERY TRACKER -->
      <div class="delivery-tracker-card" id="deliveryTrackerCard"></div>

      <div class="receipt-paper" id="printableReceiptPaper">
        <div class="receipt-paper-head">
          <div class="receipt-brand-col">
            <img src="images/logo.jpg" alt="Origin Farm" />
            <div>
              <strong style="font-size:15px;color:var(--brand);display:block;">HÓA ĐƠN ĐIỆN TỬ — ORIGIN FARM</strong>
              <span class="small-muted">"Biết rõ nguồn gốc, ăn trọn niềm tin." • Hotline: 1900 6868</span>
            </div>
          </div>
          <span class="receipt-stamp">${isCod ? 'XÁC NHẬN ĐƠN COD' : 'ĐÃ THANH TOÁN VIETQR'}</span>
        </div>

        <div class="receipt-meta-grid">
          <div><span>Mã đơn hàng:</span> <strong class="mono">${escapeHtml(order.orderId)}</strong></div>
          <div><span>Thời gian xác nhận:</span> <strong>${escapeHtml(order.paidAt || order.createdAt)}</strong></div>
          <div><span>Khách hàng:</span> <strong>${escapeHtml(order.customerName)} (${escapeHtml(order.phone)})</strong></div>
          <div><span>Phương thức:</span> <strong>${isCod ? 'Thanh toán tiền mặt (COD)' : `VietQR Động (${escapeHtml(order.bankName)})`}</strong></div>
          <div><span>Địa chỉ giao lạnh:</span> <strong>${escapeHtml(order.address)}</strong></div>
          <div><span>Mã giao dịch NH:</span> <strong class="mono text-green">${escapeHtml(order.bankRef || 'Thanh toán khi nhận hàng')}</strong></div>
        </div>

        <div class="table-wrap">
          <table class="mini-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Sản phẩm &amp; Truy xuất lô / HSD</th>
                <th>SL</th>
                <th>Đơn giá</th>
                <th>Thành tiền</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
        </div>

        <div class="receipt-totals">
          ${order.subtotal ? `<div class="rt-row"><span>Tạm tính:</span><strong>${formatMoney(order.subtotal)}</strong></div>` : ''}
          ${order.discount > 0 ? `<div class="rt-row text-green"><span>Giảm giá (${escapeHtml(order.voucherCode || 'KM')}):</span><strong>-${formatMoney(order.discount)}</strong></div>` : ''}
          <div class="rt-row"><span>Phí giao chuỗi lạnh:</span><strong>${order.shipping ? formatMoney(order.shipping) : 'Miễn phí'}</strong></div>
          <div class="rt-row rt-grand"><span>${isCod ? 'Tổng tiền thu hộ (COD):' : 'Tổng tiền đã thanh toán:'}</span><span>${formatMoney(order.total)}</span></div>
        </div>
      </div>

      <div class="receipt-actions">
        <button type="button" class="btn btn-secondary" id="receiptPrintBtn">In / Lưu Hóa đơn</button>
        <button type="button" class="btn btn-secondary" id="receiptTrackBtn">Xem lịch sử đơn hàng</button>
        <button type="button" class="btn btn-primary" id="receiptContinueBtn">Tiếp tục mua sắm</button>
      </div>
    `;

    const stageIcons = [
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>',
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m9 14 2 2 4-4"/></svg>'
    ];

    function renderDeliveryTracker() {
      const box = document.getElementById('deliveryTrackerCard');
      if (!box) return;
      const curIdx = Math.min(4, Math.max(0, Number(order.deliveryStage || 0)));
      const curStage = routeMeta.stages[curIdx];
      const isRunning = Boolean(deliverySimInterval);
      const isFinished = curIdx >= 4;

      box.innerHTML = `
        <div class="dt-head">
          <div>
            <h3>Lộ trình giao lạnh từ Kho đến tay bạn (Giả lập thời gian thực)</h3>
            <div class="small-muted">Chặng ${curIdx + 1}/5 • Dự kiến: <strong>${escapeHtml(routeMeta.eta)}</strong> (Quãng đường ~${routeMeta.dist} km)</div>
          </div>
          <div class="dt-telemetry">
            <span class="dt-pill dt-pill-cold">❄ Thùng lạnh: ${escapeHtml(curStage.temp)}</span>
            <span class="dt-pill dt-pill-dist">${curStage.remainKm > 0 ? `📍 Còn cách bạn ~${curStage.remainKm} km` : '✓ Đã giao đến tay khách!'}</span>
          </div>
        </div>

        <div class="dt-route-visual">
          <div class="dt-route-endpoints">
            <span><strong>Điểm xuất phát:</strong> ${escapeHtml(routeMeta.warehouse)}</span>
            <span><strong>Điểm giao:</strong> ${escapeHtml(routeMeta.destLabel)}</span>
          </div>
          <div class="dt-track-rail">
            <div class="dt-track-fill ${isRunning ? 'flowing' : ''}" style="width:${curStage.pct}%;"></div>
            ${routeMeta.stages
              .map(
                (st, i) =>
                  `<span class="dt-node ${i < curIdx ? 'done' : i === curIdx ? 'active' : ''}" style="left:${st.pct}%;" title="Chặng ${i + 1}: ${escapeHtml(st.title)}"></span>`
              )
              .join('')}
            <div class="dt-truck-marker ${isFinished ? 'arrived' : 'moving'}" style="left:${curStage.pct}%;" title="Xe lạnh Origin Farm NT-01">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
            </div>
          </div>
          <div class="dt-route-status-line">
            <strong>${escapeHtml(curStage.statusText)}</strong>
            <span class="dt-pct-pill mono">${curStage.pct}% hành trình</span>
          </div>
        </div>

        <div class="dt-steps-grid">
          ${routeMeta.stages
            .map((st, idx) => {
              const cls = idx < curIdx ? 'done' : idx === curIdx ? (idx === 4 ? 'active finished' : 'active') : 'pending';
              const badgeHtml =
                idx < curIdx
                  ? '<span class="dt-badge done">✓ Xong</span>'
                  : idx === curIdx
                  ? idx === 4
                    ? '<span class="dt-badge finished">✓ Hoàn tất</span>'
                    : '<span class="dt-badge live"><i class="dt-live-dot"></i>Đang chạy</span>'
                  : '<span class="dt-badge pending">Chờ</span>';
              return `
                <button type="button" class="dt-step ${cls}" data-jump-stage="${idx}" title="Bấm để xem Chặng ${idx + 1}">
                  <div class="dt-step-top">
                    <span class="dt-step-ico">${idx < curIdx ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><path d="M20 6 9 17l-5-5"/></svg>' : stageIcons[idx]}</span>
                    ${badgeHtml}
                  </div>
                  <div class="dt-step-num">Chặng ${idx + 1}</div>
                  <strong>${escapeHtml(st.title)}</strong>
                  <div class="dt-step-desc">${escapeHtml(st.desc)}</div>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="dt-controls">
          <span class="small-muted">Tài xế phụ trách: <strong>Nguyễn Minh Khôi</strong> • Xe lạnh NT-01 (0–5°C)</span>
          <div class="dt-ctrl-btns">
            <button type="button" class="btn btn-primary btn-xs" id="dtAutoPlayBtn">
              ${isRunning ? '⏸ Tạm dừng giả lập' : isFinished ? '↻ Chạy lại hành trình' : '▶ Chạy giả lập đường đi'}
            </button>
            <button type="button" class="btn btn-secondary btn-xs" id="dtNextStepBtn" ${isFinished ? 'disabled' : ''}>
              Chặng tiếp theo →
            </button>
            <button type="button" class="btn btn-secondary btn-xs" id="dtResetBtn">Đặt lại</button>
          </div>
        </div>
      `;

      box.querySelectorAll('[data-jump-stage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (deliverySimInterval) {
            clearInterval(deliverySimInterval);
            deliverySimInterval = null;
          }
          order.deliveryStage = Number(btn.dataset.jumpStage);
          if (order.deliveryStage === 4 && !order.deliveredNotified) {
            order.deliveredNotified = true;
            addAuditLog(`[GIAO LẠNH HOÀN TẤT] Xe lạnh NT-01 đã giao thành công đơn ${order.orderId} đến ${routeMeta.destLabel} (2.9°C).`, 'ok');
            pushNotification(getActiveNotifKey(), {
              category: 'order',
              kind: 'payment',
              title: `Giao hàng thành công — Đơn ${order.orderId}!`,
              body: `Tài xế xe lạnh NT-01 đã giao đơn đến ${routeMeta.destLabel} đạt chuẩn 2.9°C. Bảo hành đổi trả 1-1 trong 24h.`,
              action: { type: 'receipt', value: order.orderId }
            });
            showToast(`Đơn ${order.orderId} đã giao tận tay khách hàng thành công!`);
          }
          saveState();
          renderNotifications();
          renderReconcileView();
          renderDeliveryTracker();
          if (currentProductId && document.getElementById('view-product-detail').classList.contains('active')) {
            renderProductDetailPage(currentProductId);
          }
        });
      });

      const advanceOneStage = () => {
        if (order.deliveryStage >= 4) {
          clearInterval(deliverySimInterval);
          deliverySimInterval = null;
          renderDeliveryTracker();
          return;
        }
        order.deliveryStage += 1;
        if (order.deliveryStage === 4) {
          clearInterval(deliverySimInterval);
          deliverySimInterval = null;
          if (!order.deliveredNotified) {
            order.deliveredNotified = true;
            addAuditLog(`[GIAO LẠNH HOÀN TẤT] Xe lạnh NT-01 đã giao thành công đơn ${order.orderId} đến ${routeMeta.destLabel} (2.9°C).`, 'ok');
            pushNotification(getActiveNotifKey(), {
              category: 'order',
              kind: 'payment',
              title: `Giao hàng thành công — Đơn ${order.orderId}!`,
              body: `Tài xế xe lạnh NT-01 đã giao đơn đến ${routeMeta.destLabel} đạt chuẩn 2.9°C. Bạn đã có thể đánh giá sản phẩm kèm ảnh chụp thực tế!`,
              action: { type: 'receipt', value: order.orderId }
            });
          }
          showToast(`Đơn ${order.orderId} đã giao tận tay — bạn đã có thể đánh giá sản phẩm vừa mua!`);
        }
        saveState();
        renderNotifications();
        renderReconcileView();
        renderDeliveryTracker();
        if (currentProductId && document.getElementById('view-product-detail').classList.contains('active')) {
          renderProductDetailPage(currentProductId);
        }
      };

      document.getElementById('dtAutoPlayBtn').addEventListener('click', () => {
        if (deliverySimInterval) {
          clearInterval(deliverySimInterval);
          deliverySimInterval = null;
          renderDeliveryTracker();
          return;
        }
        if (order.deliveryStage >= 4) {
          order.deliveryStage = 0;
          saveState();
        }
        renderDeliveryTracker();
        deliverySimInterval = setInterval(advanceOneStage, 1500);
        advanceOneStage();
      });

      document.getElementById('dtNextStepBtn').addEventListener('click', () => {
        if (deliverySimInterval) {
          clearInterval(deliverySimInterval);
          deliverySimInterval = null;
        }
        advanceOneStage();
      });

      document.getElementById('dtResetBtn').addEventListener('click', () => {
        if (deliverySimInterval) {
          clearInterval(deliverySimInterval);
          deliverySimInterval = null;
        }
        order.deliveryStage = 0;
        saveState();
        renderDeliveryTracker();
      });
    }

    renderDeliveryTracker();

    document.getElementById('receiptPrintBtn').addEventListener('click', () => {
      const w = window.open('', '_blank', 'width=820,height=720');
      if (!w) {
        window.print();
        return;
      }
      const content = document.getElementById('printableReceiptPaper').innerHTML;
      w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Hóa đơn ${order.orderId} — Origin Farm</title><link rel="stylesheet" href="styles.css"><style>body{background:#fff;padding:24px;}</style></head><body><div class="receipt-paper">${content}</div><script>window.onload=function(){window.print();}</script></body></html>`);
      w.document.close();
    });

    document.getElementById('receiptTrackBtn').addEventListener('click', () => {
      clearInterval(deliverySimInterval);
      deliverySimInterval = null;
      document.getElementById('checkoutModalBackdrop').hidden = true;
      switchView(state.currentUser ? 'profile' : 'reconcile');
    });

    document.getElementById('receiptContinueBtn').addEventListener('click', () => {
      clearInterval(deliverySimInterval);
      deliverySimInterval = null;
      document.getElementById('checkoutModalBackdrop').hidden = true;
      switchView('store');
    });
  }

  function openOrderQrModal(orderId) {
    const order = state.orders.find((o) => o.orderId === orderId);
    if (!order) return;
    state.activeOrderId = order.orderId;
    document.getElementById('checkoutModalBackdrop').hidden = false;
    showDynamicQrPane(order);
  }

  function openOrderReceiptModal(orderId) {
    const order = state.orders.find((o) => o.orderId === orderId);
    if (!order) return;
    state.activeOrderId = order.orderId;
    document.getElementById('checkoutModalBackdrop').hidden = false;
    showOrderReceiptPane(order);
  }

  function prefillReconcileForm(order) {
    switchView('reconcile');
    if (!order) return;
    document.getElementById('recOrderId').value = order.orderId;
    document.getElementById('recAmount').value = order.total;
    document.getElementById('recBankRef').value =
      order.bankRef && order.bankRef !== 'Đính kèm qua ảnh biên lai' ? order.bankRef : '';
    const bankSelect = document.getElementById('recBankName');
    if (bankSelect && order.bankName) {
      const matchOpt = Array.from(bankSelect.options).find((opt) =>
        normalizeVi(order.bankName).includes(normalizeVi(opt.value.split(' ')[0]))
      );
      if (matchOpt) bankSelect.value = matchOpt.value;
    }
    const formEl = document.getElementById('reconcileForm');
    if (formEl) formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function createOrUpdateReconcileTicket({
    orderId,
    amount,
    bankRef,
    bankName = 'MB Bank',
    reason = 'Đã trừ tiền nhưng màn hình QR chưa chuyển trạng thái',
    receiptImg = null,
    source = 'Form Đối soát'
  }) {
    const cleanOrderId = String(orderId || '').trim().toUpperCase();
    const cleanRef = String(bankRef || '').trim() || 'Đính kèm qua ảnh biên lai';

    let existingOrder = state.orders.find((o) => o.orderId.toUpperCase() === cleanOrderId);
    const finalAmount = Number(amount) || existingOrder?.total || 0;

    if (existingOrder) {
      if (existingOrder.status !== 'paid') {
        existingOrder.status = 'reconciling';
      }
      if (cleanRef !== 'Đính kèm qua ảnh biên lai' || !existingOrder.bankRef) {
        existingOrder.bankRef = cleanRef;
      }
      if (bankName) existingOrder.bankName = bankName;
      existingOrder.issueReason = reason;
    } else {
      existingOrder = {
        orderId: cleanOrderId,
        customerName: state.currentUser?.name || 'Khách hàng gửi đối soát',
        phone: state.currentUser?.phone || 'Đang cập nhật',
        address: state.currentUser?.address || 'Nha Trang',
        itemsSummary: 'Đơn hàng gửi đối soát thủ công',
        total: finalAmount,
        paymentMethod: 'vietqr-mb',
        status: 'reconciling',
        createdAt: formatDateTime(new Date()),
        bankRef: cleanRef,
        bankName,
        issueReason: reason
      };
      state.orders.unshift(existingOrder);
    }

    const existingPending = state.tickets.find(
      (t) => t.orderId.toUpperCase() === cleanOrderId && t.status === 'pending'
    );
    let ticket;
    let isUpdate = false;

    if (existingPending) {
      isUpdate = true;
      ticket = existingPending;
      if (finalAmount > 0) ticket.amount = finalAmount;
      if (cleanRef !== 'Đính kèm qua ảnh biên lai') ticket.bankRef = cleanRef;
      if (bankName) ticket.bankName = bankName;
      if (reason) ticket.reason = reason;
      if (receiptImg) ticket.receiptImg = receiptImg;
      ticket.updatedAt = formatDateTime(new Date());
      addAuditLog(
        `Cập nhật Ticket ${ticket.ticketId} (${source}) cho đơn ${cleanOrderId} • Mã ${ticket.bankRef}${receiptImg ? ' (đã bổ sung ảnh biên lai)' : ''}.`,
        'warn'
      );
    } else {
      const ticketId = `TK-${Math.floor(1000 + Math.random() * 9000)}`;
      ticket = {
        ticketId,
        orderId: cleanOrderId,
        customerName: existingOrder.customerName || state.currentUser?.name || 'Khách hàng',
        customerPhone: existingOrder.phone || state.currentUser?.phone || 'guest',
        chatThreadKey: isAdmin()
          ? (state.chatThreads?.[existingOrder.phone] ? existingOrder.phone : 'guest')
          : getCurrentChatThreadKey(),
        amount: finalAmount,
        bankRef: cleanRef,
        bankName,
        reason,
        source,
        status: 'pending',
        createdAt: formatDateTime(new Date()),
        receiptImg: receiptImg || null
      };
      state.tickets.unshift(ticket);
      addAuditLog(
        `Tiếp nhận Ticket ${ticketId} qua ${source} cho đơn ${cleanOrderId} (${formatMoney(finalAmount)} • Mã ${cleanRef}) — đã khóa giữ hàng tươi sống.`,
        'warn'
      );
      pushNotification('admin', {
        category: 'order',
        kind: 'error',
        title: `Phiếu đối soát mới ${ticketId} — Đơn ${cleanOrderId}`,
        body: `Khách ${ticket.customerName} gửi đối soát ${formatMoney(finalAmount)} (${cleanRef}) qua ${source}. Bấm để kiểm tra sao kê.`,
        action: { type: 'view', value: 'admin' }
      });
    }

    return { ticket, order: existingOrder, isUpdate };
  }

  function buildOrderCardActionsHtml(o) {
    if (o.status === 'paid' || o.status === 'cod') {
      const stageLabel =
        o.deliveryStage >= 4
          ? '✓ Đã giao tận tay • Xem lại Hành trình & Hóa đơn'
          : '🚚 Theo dõi lộ trình giao & Hóa đơn điện tử';
      return `
        <div class="order-card-actions">
          <button type="button" class="btn btn-primary btn-xs" data-view-receipt="${o.orderId}">${stageLabel}</button>
        </div>
      `;
    }
    if (o.status === 'waiting_payment') {
      return `
        <div class="order-card-actions">
          <button type="button" class="btn btn-primary btn-xs" data-reopen-qr="${o.orderId}">Mở lại mã QR thanh toán</button>
          <button type="button" class="btn btn-secondary btn-xs" data-prefill-rec="${o.orderId}">Đã CK nhưng chưa ghi nhận?</button>
        </div>
      `;
    }
    if (o.status === 'payment_error') {
      return `
        <div class="order-card-actions">
          <button type="button" class="btn btn-primary btn-xs" data-prefill-rec="${o.orderId}">Gửi phiếu đối soát ngay</button>
          <button type="button" class="btn btn-secondary btn-xs" data-chat-error="${o.orderId}">Báo lỗi qua Live Chat</button>
        </div>
      `;
    }
    if (o.status === 'payment_rejected') {
      return `
        <div class="order-card-actions">
          <button type="button" class="btn btn-primary btn-xs" data-reopen-qr="${o.orderId}">Mở lại mã QR thanh toán lại</button>
          <button type="button" class="btn btn-secondary btn-xs" data-prefill-rec="${o.orderId}">Gửi lại phiếu kèm biên lai gốc</button>
        </div>
      `;
    }
    if (o.status === 'reconciling') {
      return `
        <div class="order-card-actions">
          <button type="button" class="btn btn-secondary btn-xs" data-prefill-rec="${o.orderId}">Bổ sung mã GD / Ảnh biên lai</button>
          <button type="button" class="btn btn-secondary btn-xs" data-chat-progress="${o.orderId}">Hỏi CSKH tiến độ xử lý</button>
        </div>
      `;
    }
    return '';
  }

  function bindOrderCardActionEvents(container) {
    container.querySelectorAll('[data-view-receipt]').forEach((btn) => {
      btn.addEventListener('click', () => openOrderReceiptModal(btn.dataset.viewReceipt));
    });
    container.querySelectorAll('[data-reopen-qr]').forEach((btn) => {
      btn.addEventListener('click', () => openOrderQrModal(btn.dataset.reopenQr));
    });
    container.querySelectorAll('[data-prefill-rec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const order = state.orders.find((o) => o.orderId === btn.dataset.prefillRec);
        prefillReconcileForm(order);
      });
    });
    container.querySelectorAll('[data-chat-error]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const order = state.orders.find((o) => o.orderId === btn.dataset.chatError);
        if (!order) return;
        const { ticket } = createOrUpdateReconcileTicket({
          orderId: order.orderId,
          amount: order.total,
          bankRef: order.bankRef,
          bankName: order.bankName || 'MB Bank',
          reason: order.issueReason || 'Khách báo lỗi chuyển khoản VietQR qua Live Chat',
          source: 'Live Chat 24/7'
        });
        saveState();
        renderAllViews();
        openChatWidget();
        sendUserChatMessage(
          `Tôi đã chuyển khoản VietQR ${formatMoney(order.total)} cho đơn ${order.orderId} (Mã bút toán ${order.bankRef || 'đang kiểm tra'}) nhưng hệ thống chưa ghi nhận. Nhờ CSKH kiểm tra giúp Ticket ${ticket.ticketId}!`
        );
      });
    });
    container.querySelectorAll('[data-chat-progress]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChatWidget();
        sendUserChatMessage(`Kiểm tra giúp tôi tiến độ đối soát đơn hàng ${btn.dataset.chatProgress}.`);
      });
    });
  }

  document.getElementById('simSuccessBtn').addEventListener('click', () => {
    const order = state.orders.find((o) => o.orderId === state.activeOrderId);
    if (!order || order.status === 'paid') return;
    const ref = `FT${Math.floor(26360000000 + Math.random() * 999999)}`;
    reserveOrderStock(order);
    order.status = 'paid';
    order.bankRef = ref;
    order.paidAt = formatDateTime(new Date());
    order.issueReason = '';
    state.bankStatements.unshift({
      bankRef: ref,
      time: new Date().toLocaleString('vi-VN'),
      amount: order.total,
      memo: `ORIGINFARM ${order.orderId}`,
      matched: true
    });
    state.tickets.forEach((t) => {
      if (t.orderId === order.orderId && t.status === 'pending') t.status = 'resolved';
    });
    addAuditLog(
      `[WEBHOOK AUTO] Khớp lệnh tự động ${ref} (${formatMoney(order.total)}) → Đơn ${order.orderId} chuyển "Đã thanh toán".`,
      'ok'
    );
    pushNotification(getActiveNotifKey(), {
      category: 'order',
      kind: 'payment',
      title: `Thanh toán VietQR thành công — ${order.orderId}`,
      body: `Đã ghi nhận ${formatMoney(order.total)} (Mã GD ${ref}). Kho lạnh đang đóng gói giao nhanh 1–2 giờ. Bấm để mở Hóa đơn điện tử.`,
      action: { type: 'receipt', value: order.orderId }
    });
    saveState();
    renderAllViews();
    showOrderReceiptPane(order);
    showToast(`Thanh toán thành công đơn ${order.orderId}! Đã xuất hóa đơn điện tử.`);
  });

  document.getElementById('simErrorBtn').addEventListener('click', () => {
    const order = state.orders.find((o) => o.orderId === state.activeOrderId);
    if (!order || order.status === 'paid') return;
    const ref = `FT${Math.floor(26360000000 + Math.random() * 999999)}`;
    order.status = 'payment_error';
    order.bankRef = ref;
    order.issueReason = 'Khách đã quét QR chuyển khoản thành công nhưng Webhook chưa trả về';

    if (!state.bankStatements.some((b) => b.bankRef === ref)) {
      state.bankStatements.unshift({
        bankRef: ref,
        time: new Date().toLocaleString('vi-VN'),
        amount: order.total,
        memo: `ORIGINFARM ${order.orderId} (TRE WEBHOOK)`,
        matched: false
      });
    }

    addAuditLog(
      `[WEBHOOK LỖI] Sao kê ngân hàng đã nhận ${formatMoney(order.total)} (Mã ${ref}) nhưng Webhook chưa ghi nhận đơn ${order.orderId}.`,
      'warn'
    );
    pushNotification(getActiveNotifKey(), {
      category: 'order',
      kind: 'error',
      title: `Đơn ${order.orderId} chưa ghi nhận chuyển khoản`,
      body: `Hệ thống phát hiện độ trễ Webhook cho mã GD ${ref} (${formatMoney(order.total)}). Hàng lạnh vẫn được giữ ưu tiên — bấm để gửi phiếu đối soát.`,
      action: { type: 'view', value: 'reconcile' }
    });
    pushNotification('admin', {
      category: 'order',
      kind: 'error',
      title: `Cảnh báo lỗi Webhook — Đơn ${order.orderId}`,
      body: `Sao kê nhận ${formatMoney(order.total)} (Mã ${ref}) nhưng đơn chưa tự khớp. Kiểm tra ngay tại Quản trị CSKH.`,
      action: { type: 'view', value: 'admin' }
    });
    saveState();
    updateQrStatusBanner('payment_error');
    document.getElementById('demoSimPanel').hidden = true;
    const switcher = document.getElementById('qrChannelSwitcher');
    if (switcher) switcher.hidden = true;
    const simReceiptEl = document.getElementById('qrSimBankReceipt');
    if (simReceiptEl) {
      simReceiptEl.innerHTML = `Biên lai từ App Ngân hàng (mô phỏng): Đã trừ <strong>${formatMoney(
        order.total
      )}</strong> • Mã giao dịch: <strong class="mono text-green">${ref}</strong>`;
    }
    document.getElementById('qrErrorActionBox').hidden = false;
    renderAllViews();
    showToast('Đã mô phỏng sự cố: Ngân hàng trừ tiền nhưng hệ thống chưa ghi nhận.');
  });

  document.getElementById('openChatFromQrErrorBtn').addEventListener('click', () => {
    const order = state.orders.find((o) => o.orderId === state.activeOrderId);
    document.getElementById('checkoutModalBackdrop').hidden = true;
    let createdTicket = null;
    if (order) {
      const res = createOrUpdateReconcileTicket({
        orderId: order.orderId,
        amount: order.total,
        bankRef: order.bankRef,
        bankName: order.bankName || 'MB Bank',
        reason: order.issueReason || 'Đã trừ tiền nhưng màn hình QR chưa chuyển trạng thái',
        source: 'Live Chat 24/7'
      });
      createdTicket = res.ticket;
      saveState();
      renderAllViews();
    }
    openChatWidget();
    if (order) {
      sendUserChatMessage(
        `Tôi đã chuyển khoản VietQR ${formatMoney(order.total)} cho đơn ${order.orderId} (Mã bút toán ${order.bankRef || 'đang kiểm tra'}) nhưng hệ thống chưa ghi nhận!${
          createdTicket ? ` [Đã tự động tạo phiếu ${createdTicket.ticketId}]` : ''
        }`
      );
      showToast(`Đã mở Live Chat và chuyển tự động Ticket ${createdTicket?.ticketId || ''} sang hàng chờ CSKH.`);
    }
  });

  document.getElementById('openReconcileFromQrBtn').addEventListener('click', () => {
    const order = state.orders.find((o) => o.orderId === state.activeOrderId);
    document.getElementById('checkoutModalBackdrop').hidden = true;
    prefillReconcileForm(order);
  });

  // ==================== CERTS VIEW (MODERN CARDS + DETAIL MODAL) ====================
  let activeCertViewFilter = 'all';

  function openCertDetailModal(productId) {
    const p = DATA.products.find((item) => item.id === productId);
    if (!p) return;
    const isAnimal = p.category === 'thit-ca' || p.category === 'trung-sua-kho';
    const dates = getProductDates(p);
    const body = document.getElementById('productModalBody');
    body.innerHTML = `
      <div class="cert-modal-sheet" id="printableCertSheet">
        <div class="cert-sheet-head">
          <div class="receipt-brand-col">
            <img src="images/logo.jpg" alt="Origin Farm" />
            <div>
              <strong style="font-size:15px;color:var(--brand);display:block;">PHIẾU CHỨNG NHẬN ATTP &amp; TRUY XUẤT LÔ HÀNG</strong>
              <span class="small-muted">Origin Farm Khánh Hòa • Minh bạch theo NĐ 43/2017/NĐ-CP</span>
            </div>
          </div>
          <span class="receipt-stamp">ĐÃ XÁC THỰC ATTP</span>
        </div>

        <div class="cert-validity-bar">
          <span><strong>Hiệu lực chứng chỉ:</strong> 01/01/2026 – 31/12/2027</span>
          <span><strong>Trạng thái:</strong> ✓ Còn hiệu lực • Mã lô <span class="mono">${p.lotCode}</span></span>
        </div>

        <div class="cert-sheet-body">
          <div class="cert-sheet-side">
            <img src="${p.image}" alt="${escapeHtml(p.name)}" style="object-fit:${p.imgFit === 'cover' ? 'cover' : 'contain'};" />
            <span class="cert-pill">${p.certType}</span>
            <div class="mono" style="font-size:11.5px;font-weight:700;margin-top:6px;">${p.certCode}</div>
            <div class="small-muted" style="margin-top:2px;">${p.harvestLabel}</div>
          </div>

          <div>
            <h2 id="pmTitle" style="margin:0 0 10px;font-size:18px;">${p.name}</h2>
            <div class="pdp-spec-list">
              <div class="pdp-spec-item"><span>Quy chuẩn áp dụng</span><strong>${p.certStandard}</strong></div>
              <div class="pdp-spec-item"><span>Đơn vị đánh giá</span><strong>${p.certIssuer}</strong></div>
              <div class="pdp-spec-item"><span>Nguồn gốc / Vùng trồng</span><strong>${p.origin}</strong></div>
              <div class="pdp-spec-item"><span>Ngày SX &amp; Hạn sử dụng</span><strong class="price-red">NSX ${dates.nsxStr} • HSD ${dates.hsdStr} (${p.expiryText})</strong></div>
              <div class="pdp-spec-item"><span>Kết luận kiểm nghiệm</span><span>${p.labNote}</span></div>
            </div>
          </div>
        </div>

        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text);">Chỉ tiêu kiểm nghiệm an toàn thực phẩm (Mẫu lô ${p.lotCode})</div>
          <div class="cert-lab-grid">
            <div class="cert-lab-item">
              <strong>✓ ĐẠT — Âm tính</strong>
              <span>${isAnimal ? 'Tồn dư kháng sinh / Chất tạo nạc' : 'Dư lượng thuốc BVTV (QCVN 8-2)'}</span>
            </div>
            <div class="cert-lab-item">
              <strong>✓ ĐẠT — Âm tính</strong>
              <span>Vi sinh vật E.coli &amp; Salmonella (QCVN 8-3)</span>
            </div>
            <div class="cert-lab-item">
              <strong>✓ ĐẠT — An toàn</strong>
              <span>Kim loại nặng (Chì, Cadimi, Thủy ngân)</span>
            </div>
          </div>
        </div>

        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text);">Hành trình Nông trại → Bàn ăn (Chuỗi lạnh Khánh Hòa)</div>
          <div class="cert-timeline">
            <div class="cert-tl-step"><span>Chặng 01</span><strong>Thu hoạch / Khai thác</strong>${p.origin}</div>
            <div class="cert-tl-step"><span>Chặng 02</span><strong>Kiểm định &amp; Đóng gói</strong>Đạt chuẩn ${p.certType}</div>
            <div class="cert-tl-step"><span>Chặng 03</span><strong>Xe lạnh về Nha Trang</strong>Giữ nhiệt chuẩn chuỗi lạnh</div>
            <div class="cert-tl-step"><span>Chặng 04</span><strong>Kho lạnh Vĩnh Hải</strong>Giao tận nhà 1–2 giờ</div>
          </div>
        </div>

        <div class="receipt-actions" style="padding-top:10px;border-top:1px solid var(--border);">
          <button type="button" class="btn btn-secondary btn-sm" id="certModalPrintBtn">In / Lưu Phiếu ATTP</button>
          <button type="button" class="btn btn-secondary btn-sm" id="certModalAskBtn">Hỏi CSKH về lô hàng</button>
          <button type="button" class="btn btn-primary btn-sm" id="certModalGoPdpBtn">Xem sản phẩm &amp; Đặt mua →</button>
        </div>
      </div>
    `;

    document.getElementById('productModalBackdrop').hidden = false;

    document.getElementById('certModalPrintBtn').addEventListener('click', () => {
      const w = window.open('', '_blank', 'width=860,height=740');
      if (!w) {
        window.print();
        return;
      }
      const html = document.getElementById('printableCertSheet').innerHTML;
      w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Phiếu ATTP ${p.lotCode} — Origin Farm</title><link rel="stylesheet" href="styles.css"><style>body{background:#fff;padding:24px;}.receipt-actions{display:none!important;}</style></head><body>${html}<script>window.onload=function(){window.print();}</script></body></html>`);
      w.document.close();
    });
    document.getElementById('certModalGoPdpBtn').addEventListener('click', () => {
      document.getElementById('productModalBackdrop').hidden = true;
      openProductModal(p.id);
    });
    document.getElementById('certModalAskBtn').addEventListener('click', () => {
      document.getElementById('productModalBackdrop').hidden = true;
      openChatWidget();
      sendUserChatMessage(`Mình muốn kiểm tra thêm về chứng nhận ${p.certCode} và HSD của ${p.name} (Lô ${p.lotCode}).`);
    });
  }

  document.getElementById('productModalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'productModalBackdrop') {
      document.getElementById('productModalBackdrop').hidden = true;
    }
  });

  function renderCertsView() {
    const filterBar = document.getElementById('certFilterBar');
    const types = ['all', 'VietGAP', 'USDA Organic', 'GlobalGAP', 'HACCP'];
    const labels = { all: 'Tất cả sản phẩm', VietGAP: 'VietGAP', 'USDA Organic': 'USDA Organic', GlobalGAP: 'GlobalG.A.P.', HACCP: 'HACCP' };

    if (filterBar) {
      filterBar.innerHTML = types
        .map((t) => {
          const cnt = t === 'all' ? DATA.products.length : DATA.products.filter((p) => p.certType === t).length;
          return `<button type="button" class="cert-filter-pill ${activeCertViewFilter === t ? 'active' : ''}" data-cert-tab="${t}">${labels[t]} (${cnt})</button>`;
        })
        .join('');
      filterBar.querySelectorAll('[data-cert-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCertViewFilter = btn.dataset.certTab;
          renderCertsView();
        });
      });
    }

    const list = activeCertViewFilter === 'all'
      ? DATA.products
      : DATA.products.filter((p) => p.certType === activeCertViewFilter);

    const grid = document.getElementById('certSummaryGrid');
    grid.innerHTML = list
      .map(
        (p) => `
        <article class="cert-card" data-open-cert="${p.id}" tabindex="0" role="button">
          <div class="cert-card-main">
            <img src="${p.image}" alt="${escapeHtml(p.name)}" class="cert-card-thumb ${p.imgFit === 'cover' ? 'fit-cover' : ''}" loading="lazy" />
            <div class="cert-card-info">
              <div class="cert-card-badges">
                <span class="cert-pill">${p.certType}</span>
                <span class="cert-verified-dot">✓ Đã kiểm định</span>
              </div>
              <strong class="cert-card-name">${p.name}</strong>
              <div class="cert-card-sub">${p.origin} • ${p.expiryText}</div>
            </div>
          </div>
          <div class="cert-card-foot">
            <span class="mono small-muted">${p.certCode} • ${p.lotCode}</span>
            <span class="cert-view-cta">Xem chi tiết →</span>
          </div>
        </article>
      `
      )
      .join('');

    grid.querySelectorAll('[data-open-cert]').forEach((card) => {
      card.addEventListener('click', () => openCertDetailModal(card.dataset.openCert));
    });
  }

  document.getElementById('traceSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = document.getElementById('traceCodeInput').value.trim();
    const q = normalizeVi(raw);
    const box = document.getElementById('traceResultBox');
    if (!q) {
      box.hidden = false;
      box.innerHTML = 'Nhập mã lô (VD: <code>LOT-DL-2612-K1</code>) hoặc tên sản phẩm để mở phiếu chứng nhận.';
      return;
    }
    const found = DATA.products.find((p) =>
      normalizeVi(`${p.lotCode} ${p.certCode} ${p.id} ${p.name} ${p.certType}`).includes(q)
    );
    if (!found) {
      box.hidden = false;
      box.innerHTML = `Không tìm thấy lô hàng khớp với "<strong>${escapeHtml(raw)}</strong>". Thử mã: <code>LOT-DL-2612-K1</code>.`;
      return;
    }
    box.hidden = true;
    openCertDetailModal(found.id);
  });

  // ==================== RECONCILIATION VIEW ====================
  document.getElementById('recQuickChatBtn').addEventListener('click', () => {
    openChatWidget();
  });

  document.getElementById('toggleBankRefHelp').addEventListener('click', () => {
    const box = document.getElementById('bankRefHelpBox');
    box.hidden = !box.hidden;
  });

  document.getElementById('recReceiptFile').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    const wrap = document.getElementById('recPreviewWrap');
    if (!file) {
      pendingReceiptDataUrl = null;
      wrap.hidden = true;
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingReceiptDataUrl = reader.result;
      wrap.hidden = false;
      wrap.innerHTML = `<img src="${pendingReceiptDataUrl}" alt="Ảnh biên lai" />`;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('fillSampleReconcileBtn').addEventListener('click', () => {
    const scoped =
      state.currentUser && !isAdmin()
        ? state.orders.filter((o) => o.phone === state.currentUser.phone)
        : state.orders;
    const targetOrder =
      scoped.find((o) => o.status === 'payment_error' || o.status === 'waiting_payment') || scoped[0];
    document.getElementById('recOrderId').value = targetOrder ? targetOrder.orderId : generateOrderId();
    document.getElementById('recAmount').value = targetOrder ? targetOrder.total : 197700;
    document.getElementById('recBankRef').value =
      targetOrder?.bankRef || `FT${Math.floor(26360110000 + Math.random() * 88888)}`;
  });

  document.getElementById('reconcileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireLogin('gửi phiếu đối soát giao dịch lỗi')) return;
    const orderId = document.getElementById('recOrderId').value.trim();
    const amount = Number(document.getElementById('recAmount').value);
    const rawRef = document.getElementById('recBankRef').value.trim();
    const bankName = document.getElementById('recBankName').value;
    const reason = document.getElementById('recReason').value;

    if (!rawRef && !pendingReceiptDataUrl) {
      showToast('Vui lòng nhập Mã giao dịch (FT...) HOẶC tải ảnh chụp biên lai chuyển khoản.');
      document.getElementById('bankRefHelpBox').hidden = false;
      return;
    }
    const bankRef = rawRef || 'Đính kèm qua ảnh biên lai';

    const { ticket, isUpdate } = createOrUpdateReconcileTicket({
      orderId,
      amount,
      bankRef,
      bankName,
      reason,
      receiptImg: pendingReceiptDataUrl,
      source: 'Form Đối soát'
    });

    pendingReceiptDataUrl = null;
    document.getElementById('reconcileForm').reset();
    document.getElementById('recPreviewWrap').hidden = true;
    saveState();
    renderAllViews();

    pushSystemChatMessage(
      `${isUpdate ? 'Hệ thống đã cập nhật thông tin cho' : 'Hệ thống đã tiếp nhận'} Ticket đối soát ${ticket.ticketId} — đơn ${ticket.orderId} (${formatMoney(
        ticket.amount
      )} • Mã GD ${ticket.bankRef}). Hàng tươi sống đã được khóa giữ lạnh; CSKH đang đối chiếu sao kê và sẽ báo kết quả tại đây.`
    );
    showToast(`${isUpdate ? 'Đã cập nhật' : 'Đã gửi'} phiếu đối soát ${ticket.ticketId}.`);
  });

  function renderReconcileView() {
    const q = document.getElementById('lookupOrderInput').value.trim().toLowerCase();
    const wrap = document.getElementById('reconcileOrderList');

    let list = [];
    if (isAdmin()) {
      list = state.orders.filter(
        (o) => !q || o.orderId.toLowerCase().includes(q) || o.phone.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q)
      );
    } else if (state.currentUser) {
      const ownOrders = state.orders.filter(
        (o) =>
          o.phone === state.currentUser.phone ||
          o.customerName.toLowerCase() === (state.currentUser.name || '').toLowerCase()
      );
      if (!q) {
        list = ownOrders;
      } else {
        // Allow filtering own orders OR looking up an exact order code
        list = ownOrders.filter(
          (o) => o.orderId.toLowerCase().includes(q) || (o.bankRef || '').toLowerCase().includes(q)
        );
        if (list.length === 0) {
          const exact = state.orders.find((o) => o.orderId.toLowerCase() === q);
          if (exact) list = [exact];
        }
      }
    } else {
      // Guest: protect other customers' privacy; show active guest order or exact order/phone search
      if (!q) {
        list = state.activeOrderId
          ? state.orders.filter((o) => o.orderId === state.activeOrderId)
          : [];
      } else {
        list = state.orders.filter(
          (o) => o.orderId.toLowerCase() === q || o.phone.toLowerCase() === q
        );
      }
    }

    if (list.length === 0) {
      wrap.innerHTML =
        !state.currentUser && !q
          ? `<div class="rec-empty-state">
               <div class="rec-empty-ico"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="10" x="5" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
               <strong>Bảo mật thông tin đơn hàng</strong>
               <p>Vui lòng <strong>Đăng nhập</strong> để xem danh sách đơn hàng của bạn, hoặc nhập chính xác <strong>Mã đơn hàng</strong> (VD: <code>OF20261225-1001</code>) vào ô tìm kiếm phía trên.</p>
               <button type="button" class="btn btn-primary btn-sm" id="recEmptyLoginBtn">Đăng nhập xem đơn của tôi</button>
             </div>`
          : `<div class="rec-empty-state">
               <div class="rec-empty-ico"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg></div>
               <strong>Chưa có đơn hàng nào cần đối soát</strong>
               <p>Khi bạn tạo đơn thanh toán VietQR hoặc gửi phiếu báo lỗi bên trái, tiến độ đối chiếu sao kê sẽ hiện trực tiếp tại đây.</p>
               <button type="button" class="btn btn-secondary btn-sm" id="recEmptyChatBtn">Cần hỗ trợ? Mở Live Chat</button>
             </div>`;
      const loginBtn = document.getElementById('recEmptyLoginBtn');
      if (loginBtn) loginBtn.addEventListener('click', openAuthModal);
      const chatBtn = document.getElementById('recEmptyChatBtn');
      if (chatBtn) chatBtn.addEventListener('click', openChatWidget);
      return;
    }
    wrap.innerHTML = list
      .map((o) => {
        const st = getStatusLabel(o.status);
        const isPaid = o.status === 'paid' || o.status === 'cod';
        const isRec = o.status === 'reconciling' || o.status === 'payment_error';
        return `
          <div class="order-card-item">
            <div class="order-card-top">
              <strong class="mono">${o.orderId}</strong>
              <span class="status-pill ${st.cls}">${st.text}</span>
            </div>
            <div class="small-muted">${o.customerName} • ${o.phone} • ${o.createdAt}</div>
            <div style="font-size:12.5px;margin:4px 0;">${o.itemsSummary}</div>
            <div class="bi-row">
              <span>Tổng tiền: <strong class="price-red">${formatMoney(o.total)}</strong></span>
              <span>Mã GD: <strong class="mono">${o.bankRef || 'Chưa có'}</strong></span>
            </div>
            ${o.issueReason ? `<div class="small-muted" style="color:#b45309;margin-top:4px;">Sự cố: ${o.issueReason}</div>` : ''}
            ${
              o.status === 'reconciling'
                ? '<div class="rec-sla-inline">⏱ Đang khóa giữ hàng lạnh • Kế toán CSKH đối soát trong &lt; 5 phút</div>'
                : ''
            }
            <div class="order-progress-mini">
              <span class="op-step done">✓ Tạo đơn</span>
              <span>›</span>
              <span class="op-step ${isPaid ? 'done' : isRec ? 'active' : ''}">${isPaid ? '✓ Đã đối soát' : isRec ? '● Đang đối soát' : '○ Chờ CK'}</span>
              <span>›</span>
              <span class="op-step ${isPaid ? 'done' : ''}">${isPaid ? '✓ Xuất kho lạnh' : '○ Chờ xác nhận'}</span>
            </div>
            ${buildOrderCardActionsHtml(o)}
          </div>
        `;
      })
      .join('');
    bindOrderCardActionEvents(wrap);
  }

  document.getElementById('lookupOrderInput').addEventListener('input', renderReconcileView);
  document.getElementById('clearLookupBtn').addEventListener('click', () => {
    document.getElementById('lookupOrderInput').value = '';
    renderReconcileView();
  });

  // ==================== ADMIN & CSKH VIEW (AUTO-MATCH, FEFO & AUDIT LOG) ====================
  function evaluateTicketMatch(ticket) {
    const refRaw = String(ticket.bankRef || '').trim();
    const isReceiptOnly = !refRaw || refRaw === 'Đính kèm qua ảnh biên lai';

    if (isReceiptOnly) {
      const byMemo = state.bankStatements.find(
        (b) => !b.matched && String(b.memo || '').toUpperCase().includes(String(ticket.orderId || '').toUpperCase())
      );
      if (byMemo && Number(byMemo.amount) === Number(ticket.amount)) {
        return {
          status: 'receipt_match',
          label: `Khách gửi ảnh biên lai • Sao kê khớp đơn (${byMemo.bankRef}) — Xem ảnh & duyệt`,
          cls: 'match-warn',
          stmt: byMemo
        };
      }
      if (byMemo) {
        return {
          status: 'amount_mismatch',
          label: `Cảnh báo: Sao kê khớp đơn (${byMemo.bankRef}) nhưng lệch tiền (${formatMoney(byMemo.amount)})`,
          cls: 'match-warn',
          stmt: byMemo
        };
      }
      return {
        status: 'not_found',
        label: 'Khách chỉ gửi ảnh biên lai — Chưa thấy tiền vào sao kê, cần CSKH xác minh!',
        cls: 'match-err',
        stmt: null
      };
    }

    const stmt = state.bankStatements.find(
      (b) => b.bankRef.toLowerCase() === refRaw.toLowerCase()
    );
    if (!stmt) return { status: 'not_found', label: 'Cảnh báo: Chưa thấy tiền vào sao kê — Cần xác minh!', cls: 'match-err', stmt: null };
    if (Number(stmt.amount) !== Number(ticket.amount)) {
      return {
        status: 'amount_mismatch',
        label: `Cảnh báo: Lệch số tiền (Sao kê nhận ${formatMoney(stmt.amount)})`,
        cls: 'match-warn',
        stmt
      };
    }
    return { status: 'exact_match', label: 'Auto-Match: Khớp 100% Mã FT & Số tiền sao kê', cls: 'match-ok', stmt };
  }

  function openReceiptPreviewModal(imgSrc, ticketId, orderId) {
    const body = document.getElementById('productModalBody');
    body.innerHTML = `
      <div style="text-align:center;">
        <h2 id="pmTitle" style="margin:0 0 8px;font-size:17px;">Ảnh biên lai chuyển khoản — ${escapeHtml(ticketId)} (${escapeHtml(orderId)})</h2>
        <p class="small-muted" style="margin:0 0 12px;">Kiểm tra kỹ Mã giao dịch (FT...), Số tiền, Tên đơn vị thụ hưởng và Thời gian chuyển khoản.</p>
        <img src="${imgSrc}" alt="Biên lai phóng to" style="max-width:100%;max-height:70vh;border-radius:10px;border:1px solid var(--border);box-shadow:var(--shadow-sm);" />
      </div>
    `;
    document.getElementById('productModalBackdrop').hidden = false;
  }

  function renderAdminView() {
    const paidOrders = state.orders.filter((o) => o.status === 'paid').length;
    const actionOrderIds = new Set([
      ...state.tickets.filter((t) => t.status === 'pending').map((t) => t.orderId),
      ...state.orders.filter((o) => o.status === 'payment_error' || o.status === 'reconciling').map((o) => o.orderId)
    ]);
    const protectedVal = state.tickets
      .filter((t) => t.status === 'resolved')
      .reduce((acc, t) => acc + Number(t.amount || 0), 0);

    document.getElementById('adminKpis').innerHTML = `
      <div class="kpi-pill"><strong>${state.orders.length}</strong><span>Tổng đơn hàng</span></div>
      <div class="kpi-pill"><strong>${paidOrders}</strong><span>Đã khớp VietQR</span></div>
      <div class="kpi-pill"><strong>${actionOrderIds.size}</strong><span>Đơn cần đối soát</span></div>
      <div class="kpi-pill"><strong>&lt; 3 phút</strong><span>SLA Đối soát • Đã bảo vệ ${formatMoney(protectedVal)}</span></div>
    `;

    const ticketWrap = document.getElementById('adminTicketList');
    const pendingOrderIds = new Set(state.tickets.filter((t) => t.status === 'pending').map((t) => t.orderId));
    const unreportedErrors = state.orders.filter(
      (o) => o.status === 'payment_error' && !pendingOrderIds.has(o.orderId)
    );

    const unreportedHtml = unreportedErrors
      .map(
        (o) => `
        <div class="admin-unreported-alert">
          <div>
            <strong>⚠ Phát hiện đơn lỗi Webhook chưa gửi Ticket: <span class="mono">${o.orderId}</span></strong>
            <div class="small-muted">${escapeHtml(o.customerName)} (${escapeHtml(o.phone)}) • ${formatMoney(o.total)} • Mã GD: <strong class="mono">${escapeHtml(o.bankRef || 'Chưa rõ')}</strong></div>
          </div>
          <button type="button" class="btn btn-primary btn-xs" data-proactive-ticket="${o.orderId}">Chủ động tạo Ticket &amp; Đối soát</button>
        </div>
      `
      )
      .join('');

    if (state.tickets.length === 0 && unreportedErrors.length === 0) {
      ticketWrap.innerHTML = `<p class="small-muted">Chưa có ticket đối soát nào.</p>`;
    } else {
      const ticketsHtml = state.tickets
        .map((t) => {
          const isDone = t.status === 'resolved';
          const isRejected = t.status === 'rejected';
          const isPending = t.status === 'pending';
          const match = isPending ? evaluateTicketMatch(t) : null;
          const ord = state.orders.find((o) => o.orderId === t.orderId);
          const custLabel = t.customerName || ord?.customerName || 'Khách hàng';
          const phoneLabel = t.customerPhone || ord?.phone || '';
          const statusBadge = isDone
            ? '<span class="status-pill status-paid">Đã khớp lệnh</span>'
            : isRejected
            ? '<span class="status-pill status-error">Đã từ chối</span>'
            : '<span class="status-pill status-reconciling">Chờ CSKH đối soát</span>';

          return `
            <div class="order-card-item">
              <div class="order-card-top">
                <strong>${t.ticketId} • Đơn <span class="mono">${t.orderId}</span></strong>
                ${statusBadge}
              </div>
              <div class="small-muted">Khách: <strong>${escapeHtml(custLabel)}</strong>${phoneLabel ? ` (${escapeHtml(phoneLabel)})` : ''}${t.source ? ` • Nguồn: ${escapeHtml(t.source)}` : ''}</div>
              <div class="small-muted">Số tiền: <strong>${formatMoney(t.amount)}</strong> • NH: ${escapeHtml(t.bankName)} • Mã GD: <strong class="mono">${escapeHtml(t.bankRef)}</strong></div>
              <div class="small-muted">Lý do: ${escapeHtml(t.reason)}</div>
              ${isRejected && t.rejectReason ? `<div class="small-muted" style="color:#b91c1c;margin-top:4px;">Lý do từ chối: ${escapeHtml(t.rejectReason)}</div>` : ''}
              ${match ? `<div class="match-badge ${match.cls}">${match.label}</div>` : ''}
              ${
                t.receiptImg
                  ? `<div style="margin-top:6px;"><button type="button" class="receipt-thumb-btn" data-preview-receipt="${t.ticketId}" title="Bấm để phóng to biên lai"><img src="${t.receiptImg}" alt="Biên lai" /><span>Phóng to ảnh biên lai</span></button></div>`
                  : ''
              }
              ${
                isPending
                  ? `<div class="form-actions" style="margin-top:8px;">
                       <button type="button" class="btn btn-primary btn-sm" data-approve-ticket="${t.ticketId}">
                         ${match?.status === 'exact_match' ? 'Duyệt khớp lệnh ngay' : 'Xác minh & Khớp thủ công'}
                       </button>
                       <button type="button" class="btn btn-secondary btn-sm" data-ask-proof="${t.ticketId}">Nhắn xin thêm biên lai</button>
                       <button type="button" class="btn btn-reject-sm btn-sm" data-reject-ticket="${t.ticketId}">Từ chối (Chưa thấy tiền)</button>
                     </div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      ticketWrap.innerHTML = unreportedHtml + ticketsHtml;

      ticketWrap.querySelectorAll('[data-proactive-ticket]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const o = state.orders.find((x) => x.orderId === btn.dataset.proactiveTicket);
          if (!o) return;
          const { ticket } = createOrUpdateReconcileTicket({
            orderId: o.orderId,
            amount: o.total,
            bankRef: o.bankRef,
            bankName: o.bankName || 'MB Bank',
            reason: o.issueReason || 'Admin chủ động tạo phiếu đối soát từ cảnh báo lỗi Webhook',
            source: 'Admin chủ động phát hiện'
          });
          saveState();
          renderAllViews();
          showToast(`Đã tạo Ticket ${ticket.ticketId} cho đơn ${o.orderId} — sẵn sàng Auto-Match!`);
        });
      });

      ticketWrap.querySelectorAll('[data-preview-receipt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = state.tickets.find((x) => x.ticketId === btn.dataset.previewReceipt);
          if (t?.receiptImg) openReceiptPreviewModal(t.receiptImg, t.ticketId, t.orderId);
        });
      });

      ticketWrap.querySelectorAll('[data-approve-ticket]').forEach((btn) => {
        btn.addEventListener('click', () => approveTicket(btn.dataset.approveTicket));
      });
      ticketWrap.querySelectorAll('[data-reject-ticket]').forEach((btn) => {
        btn.addEventListener('click', () => rejectTicket(btn.dataset.rejectTicket));
      });
      ticketWrap.querySelectorAll('[data-ask-proof]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = state.tickets.find((x) => x.ticketId === btn.dataset.askProof);
          if (!t) return;
          const ord = state.orders.find((o) => o.orderId === t.orderId);
          const targetKey = resolveTicketThreadKey(t, ord);
          pushAgentChatMessage(
            `Chào bạn, đối với Ticket ${t.ticketId} (đơn ${t.orderId}), hệ thống chưa đối chiếu được số tiền/mã bút toán ${t.bankRef}. Bạn vui lòng bấm biểu tượng ghim giấy (📎) gửi bổ sung ảnh biên lai chuyển khoản rõ mã giao dịch để kế toán xác minh ngay nhé.`,
            targetKey
          );
          addAuditLog(`Admin Nguyễn Thanh Viên yêu cầu bổ sung biên lai cho Ticket ${t.ticketId} (Mã ${t.bankRef}).`, 'warn');
          saveState();
          renderAdminView();
          showToast('Đã gửi yêu cầu bổ sung chứng từ qua Live Chat của khách.');
        });
      });
    }

    const tbody = document.getElementById('bankStatementBody');
    tbody.innerHTML = state.bankStatements
      .map(
        (b) => `
        <tr>
          <td class="mono">${b.bankRef}</td>
          <td>${b.time}</td>
          <td><strong>${formatMoney(b.amount)}</strong></td>
          <td class="mono">${b.memo}</td>
          <td><span class="status-pill ${b.matched ? 'status-paid' : 'status-reconciling'}">${
          b.matched ? 'Đã khớp đơn' : 'Tiền treo chưa khớp'
        }</span></td>
        </tr>
      `
      )
      .join('');

    // Render FEFO Cold-Chain Lot Table (sorted shortest shelf life first!)
    const fefoBody = document.getElementById('adminFefoBody');
    if (fefoBody) {
      const sortedLots = [...DATA.products].sort((a, b) => a.expiryDays - b.expiryDays);
      fefoBody.innerHTML = sortedLots
        .map((p) => {
          const stock = getProductStock(p.id);
          const stockBadge =
            stock === 0
              ? '<span class="status-pill status-error">Hết hàng (0)</span>'
              : stock <= 5
              ? `<span class="status-pill status-reconciling">Sắp hết: ${stock}</span>`
              : `<span class="status-pill status-paid">Còn ${stock}</span>`;
          const badge =
            p.expiryDays <= 3
              ? '<span class="status-pill status-error">Ưu tiên xuất kho &amp; Sale ngay</span>'
              : p.expiryDays <= 7
              ? '<span class="status-pill status-reconciling">Theo dõi xuất trong tuần</span>'
              : '<span class="status-pill status-paid">Ổn định dài ngày</span>';
          return `
            <tr>
              <td class="mono">${p.lotCode}</td>
              <td><strong>${p.name}</strong></td>
              <td>
                <div class="admin-stock-cell">
                  ${stockBadge}
                  <button type="button" class="restock-mini-btn" data-restock-prod="${p.id}" title="Nhập thêm 10 sản phẩm vào kho lạnh">+10</button>
                </div>
              </td>
              <td>${p.expiryText}</td>
              <td>${badge}</td>
            </tr>
          `;
        })
        .join('');

      fefoBody.querySelectorAll('[data-restock-prod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.dataset.restockProd;
          const prod = DATA.products.find((x) => x.id === pid);
          if (!state.inventory) state.inventory = buildDefaultInventory();
          state.inventory[pid] = getProductStock(pid) + 10;
          addAuditLog(
            `Admin Nguyễn Thanh Viên nhập kho +10 ${prod?.unit || ''} ${prod?.name || pid} (Tồn mới: ${state.inventory[pid]}).`,
            'ok'
          );
          broadcastCustomerNotification({
            category: 'promo',
            kind: 'fresh',
            title: `Hàng tươi mới vừa nhập kho lạnh!`,
            body: `Origin Farm vừa nhập thêm +10 ${prod?.unit || ''} ${prod?.name || pid} (tồn kho hiện có ${state.inventory[pid]}). Bấm để xem & đặt giao lạnh 1–2h!`,
            action: { type: 'product', value: pid }
          });
          saveState();
          renderAllViews();
          showToast(`Đã nhập thêm +10 ${prod?.name || pid} (Kho hiện có ${state.inventory[pid]}).`);
        });
      });
    }

    // Render Audit Log
    const auditWrap = document.getElementById('adminAuditLog');
    if (auditWrap) {
      const logs = state.auditLogs || [];
      auditWrap.innerHTML = logs.length === 0
        ? '<p class="small-muted">Chưa có bản ghi kiểm toán.</p>'
        : logs
            .map(
              (l) => `
              <div class="audit-log-item ${l.level === 'warn' ? 'warn' : ''}">
                <span class="audit-log-time mono">${escapeHtml(l.time)}</span>
                <div>${escapeHtml(l.text)}</div>
              </div>
            `
            )
            .join('');
    }

    renderAgentChatMessages();
  }

  function resolveTicketThreadKey(ticket, order) {
    if (ticket?.chatThreadKey && state.chatThreads?.[ticket.chatThreadKey]) {
      return ticket.chatThreadKey;
    }
    if (order?.phone && state.chatThreads?.[order.phone]) {
      return order.phone;
    }
    if (order?.phone && state.registeredUsers.some((u) => u.phone === order.phone)) {
      return order.phone;
    }
    return 'guest';
  }

  function approveTicket(ticketId, viaAuto = false) {
    const t = state.tickets.find((x) => x.ticketId === ticketId);
    if (!t || t.status === 'resolved') return;

    const match = evaluateTicketMatch(t);
    const resolvedRef =
      (t.bankRef === 'Đính kèm qua ảnh biên lai' || !t.bankRef) && match.stmt
        ? match.stmt.bankRef
        : t.bankRef;

    t.status = 'resolved';
    t.bankRef = resolvedRef;

    const order = state.orders.find((o) => o.orderId === t.orderId);
    if (order) {
      reserveOrderStock(order);
      order.status = 'paid';
      order.bankRef = resolvedRef;
      order.paidAt = formatDateTime(new Date());
      order.issueReason = '';
    }

    const stmt =
      match.stmt ||
      state.bankStatements.find((b) => b.bankRef.toLowerCase() === String(resolvedRef).toLowerCase());
    if (stmt) stmt.matched = true;

    addAuditLog(
      `${viaAuto ? '[AUTO-MATCH]' : 'Admin Nguyễn Thanh Viên'} đã khớp lệnh ${resolvedRef} (${formatMoney(t.amount)}) → Đơn ${t.orderId} chuyển "Đã thanh toán".`,
      'ok'
    );

    const targetKey = resolveTicketThreadKey(t, order);
    pushNotification(targetKey, {
      category: 'order',
      kind: 'payment',
      title: `Đã duyệt thanh toán — Đơn ${t.orderId}!`,
      body: `CSKH đã đối soát khớp sao kê mã ${resolvedRef} (${formatMoney(t.amount)}). Kho đang đóng gói giao giữ lạnh. Bấm để xem & in Hóa đơn điện tử!`,
      action: { type: 'receipt', value: t.orderId }
    });
    saveState();
    renderAllViews();

    pushAgentChatMessage(
      `[ĐỐI SOÁT THÀNH CÔNG] Origin Farm đã đối chiếu sao kê mã GD ${resolvedRef} (${formatMoney(
        t.amount
      )}) và cập nhật đơn hàng ${t.orderId} sang trạng thái "Đã thanh toán". Kho đang đóng gói giao giữ lạnh cho bạn ạ. Bạn có thể mở trang Đơn hàng / Đối soát để xem & in Hóa đơn điện tử!`,
      targetKey
    );
    if (!viaAuto) showToast(`Đã khớp lệnh đơn ${t.orderId} và ghi vào Nhật ký kiểm toán.`);
  }

  function rejectTicket(ticketId) {
    const t = state.tickets.find((x) => x.ticketId === ticketId);
    if (!t || t.status !== 'pending') return;

    const match = evaluateTicketMatch(t);
    const rejectReason =
      match.status === 'amount_mismatch'
        ? `Số tiền thực nhận trên sao kê (${formatMoney(match.stmt?.amount || 0)}) không khớp với giá trị đơn hàng (${formatMoney(t.amount)}).`
        : `Chưa ghi nhận giao dịch mã ${t.bankRef} (${formatMoney(t.amount)}) trên sao kê ngân hàng Origin Farm.`;

    t.status = 'rejected';
    t.rejectReason = rejectReason;

    const order = state.orders.find((o) => o.orderId === t.orderId);
    let releasedStock = false;
    if (order && order.status !== 'paid') {
      releasedStock = releaseOrderStock(order);
      order.status = 'payment_rejected';
      order.issueReason = `Từ chối đối soát (${t.ticketId}): ${rejectReason}`;
    }

    addAuditLog(
      `Admin Nguyễn Thanh Viên TỪ CHỐI Ticket ${t.ticketId} (Đơn ${t.orderId} • Mã ${t.bankRef}): ${rejectReason}${releasedStock ? ' — Đã mở khóa hoàn trả tồn kho lạnh.' : ''}`,
      'warn'
    );

    const targetKey = resolveTicketThreadKey(t, order);
    pushNotification(targetKey, {
      category: 'order',
      kind: 'error',
      title: `Đối soát đơn ${t.orderId} chưa khớp sao kê`,
      body: `${rejectReason} Bấm để kiểm tra đơn hoặc gửi bổ sung ảnh biên lai gốc.`,
      action: { type: 'view', value: 'reconcile' }
    });
    saveState();
    renderAllViews();

    pushAgentChatMessage(
      `[THÔNG BÁO ĐỐI SOÁT — CHƯA KHỚP] Đối với Ticket ${t.ticketId} (đơn ${t.orderId}): ${rejectReason} Bạn vui lòng kiểm tra lại trạng thái trừ tiền trên App Ngân hàng hoặc gửi bổ sung ảnh biên lai gốc tại đây để CSKH hỗ trợ ngay nhé!`,
      targetKey
    );
    showToast(`Đã từ chối Ticket ${t.ticketId} và thông báo lý do cho khách hàng qua Live Chat.`);
  }

  document.getElementById('autoMatchBtn').addEventListener('click', () => {
    const pending = state.tickets.filter((t) => t.status === 'pending');
    if (pending.length === 0) {
      showToast('Hiện không có Ticket nào đang chờ đối soát.');
      return;
    }
    let matchedCount = 0;
    let flaggedCount = 0;
    pending.forEach((t) => {
      const res = evaluateTicketMatch(t);
      if (res.status === 'exact_match') {
        approveTicket(t.ticketId, true);
        matchedCount += 1;
      } else {
        flaggedCount += 1;
        addAuditLog(
          `[AUTO-MATCH CẢNH BÁO] Ticket ${t.ticketId} (Đơn ${t.orderId} • Mã ${t.bankRef}): ${res.label}`,
          'warn'
        );
      }
    });
    saveState();
    renderAllViews();
    showToast(`Auto-Match xong: Khớp tự động ${matchedCount} phiếu • Cảnh báo rủi ro ${flaggedCount} phiếu.`);
  });

  document.getElementById('simFraudTicketBtn').addEventListener('click', () => {
    const oid = generateOrderId();
    const tid = `TK-${Math.floor(9000 + Math.random() * 900)}`;
    const fakeRef = `FT-CHUAVE-${Math.floor(100 + Math.random() * 899)}`;
    state.orders.unshift({
      orderId: oid,
      customerName: 'Khách thử nghiệm biên lai lệch',
      phone: '0933445566',
      address: 'P. Lộc Thọ, TP. Nha Trang',
      itemsSummary: 'Phi lê Cá hồi Na Uy x2',
      total: 330000,
      paymentMethod: 'vietqr',
      status: 'reconciling',
      createdAt: formatDateTime(new Date()),
      bankRef: fakeRef,
      bankName: 'Techcombank',
      issueReason: 'Khách báo đã chuyển nhưng tiền chưa vào sao kê ngân hàng'
    });
    state.tickets.unshift({
      ticketId: tid,
      orderId: oid,
      amount: 330000,
      bankRef: fakeRef,
      bankName: 'Techcombank',
      reason: 'Khách gửi mã GD chưa xuất hiện trên sao kê (Mô phỏng kiểm soát rủi ro)',
      status: 'pending',
      createdAt: formatDateTime(new Date()),
      receiptImg: null
    });
    addAuditLog(`Tiếp nhận Ticket ${tid} (Mã ${fakeRef}) — chưa tìm thấy giao dịch tương ứng trên sao kê.`, 'warn');
    saveState();
    renderAllViews();
    showToast(`Đã tạo mẫu cảnh báo lệch sao kê ${tid} — bấm "Chạy Auto-Match" để xem cơ chế chặn rủi ro!`);
  });

  document.getElementById('resetDemoDataBtn').addEventListener('click', () => {
    state = defaultState();
    saveState();
    renderAllViews();
    showToast('Đã khôi phục dữ liệu demo ban đầu.');
  });

  // ==================== REAL-TIME LIVE CHAT (TÁCH RIÊNG THEO TỪNG TÀI KHOẢN) ====================
  function getCurrentChatThreadKey() {
    if (state.currentUser && !isAdmin()) return state.currentUser.phone;
    return 'guest';
  }

  function ensureChatThread(threadKey, customerName = '') {
    if (!state.chatThreads) state.chatThreads = {};
    if (!state.chatThreads[threadKey]) {
      const greet = customerName ? `Xin chào ${customerName}!` : 'Xin chào!';
      state.chatThreads[threadKey] = [
        {
          id: `m_init_${Date.now()}`,
          sender: 'bot',
          author: 'CSKH Origin Farm 24/7',
          text: `${greet} Chào mừng bạn đến với Origin Farm ("Biết rõ nguồn gốc, ăn trọn niềm tin."). Mình có thể hỗ trợ tra cứu chứng nhận ATTP, theo dõi đơn hàng hoặc xử lý sự cố chuyển khoản VietQR ngay lập tức.`,
          time: formatTime(new Date())
        }
      ];
    }
    return state.chatThreads[threadKey];
  }

  function getThreadLabel(key) {
    if (key === 'guest') return 'Khách vãng lai (Chưa đăng nhập)';
    const u = state.registeredUsers.find((x) => x.phone === key);
    if (u) return `${u.name} (${u.phone})`;
    const o = state.orders.find((x) => x.phone === key);
    if (o) return `${o.customerName} (${o.phone})`;
    return `Khách hàng (${key})`;
  }

  let mascotBubbleDismissed = false;

  function openChatWidget() {
    document.getElementById('chatWidget').hidden = false;
    document.getElementById('chatUnreadBadge').hidden = true;
    const bubble = document.getElementById('chatMascotBubble');
    if (bubble) bubble.hidden = true;
    renderChatMessages();
  }

  function closeChatWidget() {
    document.getElementById('chatWidget').hidden = true;
    const bubble = document.getElementById('chatMascotBubble');
    if (bubble && !mascotBubbleDismissed) bubble.hidden = false;
  }

  document.getElementById('chatMascotBubbleBtn')?.addEventListener('click', openChatWidget);
  document.getElementById('dismissMascotBubbleBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    mascotBubbleDismissed = true;
    const bubble = document.getElementById('chatMascotBubble');
    if (bubble) bubble.hidden = true;
  });

  function startMascotTipsRotation() {
    const tips = [
      'Chào bạn! Hỏi Bé Bơ chọn rau củ tươi nhé 🥑',
      'Chuyển tiền QR chưa qua? Nhắn Bé Bơ đối soát < 2 phút!',
      'Đang có mã ORIGINFARM10 giảm 10% hôm nay!',
      '100% sản phẩm công khai mã lô ATTP & hạn sử dụng!'
    ];
    let idx = 0;
    const el = document.getElementById('chatMascotBubbleText');
    if (!el) return;
    setInterval(() => {
      const widget = document.getElementById('chatWidget');
      if (mascotBubbleDismissed || (widget && !widget.hidden)) return;
      idx = (idx + 1) % tips.length;
      el.textContent = tips[idx];
    }, 6500);
  }

  document.getElementById('chatLauncherBtn').addEventListener('click', () => {
    const w = document.getElementById('chatWidget');
    if (w.hidden) openChatWidget();
    else closeChatWidget();
  });
  document.getElementById('closeChatBtn').addEventListener('click', closeChatWidget);
  document.getElementById('quickOpenChatHelp').addEventListener('click', openChatWidget);
  document.getElementById('footerOpenChatBtn').addEventListener('click', openChatWidget);
  document.getElementById('switchToAgentViewBtn').addEventListener('click', () => {
    closeChatWidget();
    switchView('admin');
  });

  function renderChatMessagesHtml(list) {
    return list
      .map((m) => {
        const prodCards = Array.isArray(m.productIds) && m.productIds.length > 0
          ? `<div class="chat-prod-list">
              ${m.productIds
                .map((pid) => {
                  const p = DATA.products.find((x) => x.id === pid);
                  if (!p) return '';
                  return `
                    <div class="chat-prod-card">
                      <img src="${p.image}" alt="${escapeHtml(p.name)}" />
                      <div class="chat-prod-info">
                        <strong data-chat-open-prod="${p.id}">${p.name}</strong>
                        <div class="chat-prod-meta">${p.certType} • ${p.expiryText}</div>
                        <div class="chat-prod-price">${formatMoney(p.price)} <span style="color:#64748b;font-weight:400;">/${p.unit}</span></div>
                      </div>
                      <div class="chat-prod-btns">
                        <button type="button" class="chat-mini-btn solid" data-chat-add-prod="${p.id}">+ Giỏ</button>
                        <button type="button" class="chat-mini-btn" data-chat-open-prod="${p.id}">Xem</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : '';

        const actionBtns = Array.isArray(m.actions) && m.actions.length > 0
          ? `<div class="chat-action-row">
              ${m.actions
                .map(
                  (a) =>
                    `<button type="button" class="chat-mini-btn solid" data-chat-act-type="${escapeHtml(
                      a.type
                    )}" data-chat-act-val="${escapeHtml(a.value || '')}">${escapeHtml(a.label)}</button>`
                )
                .join('')}
            </div>`
          : '';

        return `
          <div class="chat-msg ${m.sender}">
            <div style="white-space:pre-line;">${escapeHtml(m.text)}</div>
            ${m.image ? `<img src="${m.image}" alt="Ảnh đính kèm"/>` : ''}
            ${prodCards}
            ${actionBtns}
            <span class="chat-msg-meta">${escapeHtml(m.author)} • ${m.time}</span>
          </div>
        `;
      })
      .join('');
  }

  function bindChatRichEvents(container) {
    container.querySelectorAll('[data-chat-open-prod]').forEach((el) => {
      el.addEventListener('click', () => {
        closeChatWidget();
        openProductModal(el.dataset.chatOpenProd);
      });
    });
    container.querySelectorAll('[data-chat-add-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateCartQty(btn.dataset.chatAddProd, 1);
      });
    });
    container.querySelectorAll('[data-chat-act-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.chatActType;
        const val = btn.dataset.chatActVal;
        if (type === 'voucher') {
          applyVoucherCode(val);
          openCartDrawer();
        } else if (type === 'view') {
          closeChatWidget();
          switchView(val);
        } else if (type === 'category') {
          closeChatWidget();
          activeCategory = val;
          document.getElementById('categoryFilter').value = val;
          renderSidebarCategories();
          renderProductGrid();
          switchView('store');
        }
      });
    });
  }

  function renderChatMessages() {
    const box = document.getElementById('chatMessages');
    const key = getCurrentChatThreadKey();
    const list = ensureChatThread(key, state.currentUser && !isAdmin() ? state.currentUser.name : '');
    box.innerHTML = renderChatMessagesHtml(list);
    bindChatRichEvents(box);
    box.scrollTop = box.scrollHeight;
  }

  function renderAgentChatMessages() {
    const box = document.getElementById('agentChatMessages');
    const select = document.getElementById('agentThreadSelect');
    if (!box) return;
    ensureChatThread('guest');
    const keys = Object.keys(state.chatThreads);
    if (!keys.includes(selectedAdminThreadKey)) selectedAdminThreadKey = keys[0] || 'guest';

    if (select) {
      select.innerHTML = keys
        .map(
          (k) =>
            `<option value="${escapeHtml(k)}" ${k === selectedAdminThreadKey ? 'selected' : ''}>${escapeHtml(
              getThreadLabel(k)
            )} (${state.chatThreads[k].length} tin)</option>`
        )
        .join('');
    }
    const list = state.chatThreads[selectedAdminThreadKey] || [];
    box.innerHTML = renderChatMessagesHtml(list);
    box.scrollTop = box.scrollHeight;
  }

  const agentThreadSelect = document.getElementById('agentThreadSelect');
  if (agentThreadSelect) {
    agentThreadSelect.addEventListener('change', () => {
      selectedAdminThreadKey = agentThreadSelect.value;
      renderAgentChatMessages();
    });
  }

  function pushSystemChatMessage(text, threadKey = null, extras = {}) {
    const key = threadKey || getCurrentChatThreadKey();
    const list = ensureChatThread(key, state.currentUser && !isAdmin() ? state.currentUser.name : '');
    list.push({
      id: `m_${Date.now()}`,
      sender: 'bot',
      author: 'Origin Farm Support',
      text,
      ...extras,
      time: formatTime(new Date())
    });
    if (key === getCurrentChatThreadKey() && document.getElementById('chatWidget').hidden) {
      const badge = document.getElementById('chatUnreadBadge');
      badge.hidden = false;
      badge.textContent = '!';
    }
    saveState();
    renderChatMessages();
    renderAgentChatMessages();
  }

  function pushAgentChatMessage(text, threadKey = null) {
    const key = threadKey || selectedAdminThreadKey || getCurrentChatThreadKey();
    selectedAdminThreadKey = key;
    const list = ensureChatThread(key);
    list.push({
      id: `m_${Date.now()}`,
      sender: 'agent',
      author: 'Admin CSKH (Nguyễn Thanh Viên)',
      text,
      time: formatTime(new Date())
    });
    if (key === getCurrentChatThreadKey() && document.getElementById('chatWidget').hidden) {
      const badge = document.getElementById('chatUnreadBadge');
      badge.hidden = false;
      badge.textContent = '1';
    }
    saveState();
    renderChatMessages();
    renderAgentChatMessages();
  }

  function sendUserChatMessage(text, image = null, meta = {}) {
    const key = getCurrentChatThreadKey();
    const list = ensureChatThread(key, state.currentUser && !isAdmin() ? state.currentUser.name : '');
    selectedAdminThreadKey = key;
    list.push({
      id: `m_${Date.now()}`,
      sender: 'user',
      author: state.currentUser?.name || 'Khách hàng',
      text,
      image,
      time: formatTime(new Date())
    });
    saveState();
    renderChatMessages();
    renderAgentChatMessages();

    // Show brief typing indicator
    const box = document.getElementById('chatMessages');
    const typingEl = document.createElement('div');
    typingEl.className = 'chat-msg bot chat-typing';
    typingEl.textContent = 'CSKH Origin Farm đang kiểm tra thông tin...';
    box.appendChild(typingEl);
    box.scrollTop = box.scrollHeight;

    setTimeout(() => {
      typingEl.remove();
      autoRespondToUser(text, Boolean(image), key, meta);
    }, 480);
  }

  function findMentionedProducts(rawText) {
    const norm = normalizeVi(rawText);
    const keywordMap = [
      { id: 'OF-RC01', keys: ['kale', 'cai xoan'] },
      { id: 'OF-RC02', keys: ['ca chua'] },
      { id: 'OF-RC03', keys: ['bong cai', 'sup lo'] },
      { id: 'OF-RC04', keys: ['ca rot'] },
      { id: 'OF-TC01', keys: ['ba roi', 'thit heo', 'thit lon', 'thit mat'] },
      { id: 'OF-TC02', keys: ['ca hoi', 'sashimi'] },
      { id: 'OF-TC03', keys: ['uc ga', 'thit ga'] },
      { id: 'OF-TC04', keys: ['tom su', 'tom tuoi', 'tom'] },
      { id: 'OF-FR01', keys: ['xoai', 'hoa loc'] },
      { id: 'OF-FR02', keys: ['bo 034', 'trai bo', 'qua bo', 'bo sap'] },
      { id: 'OF-FR03', keys: ['dau tay'] },
      { id: 'OF-DK01', keys: ['trung ga', 'trung'] },
      { id: 'OF-DK02', keys: ['sua tuoi', 'sua th', 'th true', 'sua thanh trung', 'sua'] },
      { id: 'OF-RC05', keys: ['xa lach', 'romaine', 'salad'] },
      { id: 'OF-TC05', keys: ['thit bo', 'than bo', 'bo uc', 'steak', 'bit tet'] },
      { id: 'OF-FR04', keys: ['tao envy', 'tao do', 'tao'] },
      { id: 'OF-DK03', keys: ['gao st25', 'st25', 'gao huu co', 'gao'] },
      { id: 'OF-DK04', keys: ['mat ong', 'hoa ca phe'] }
    ];
    const matched = [];
    for (const item of keywordMap) {
      if (item.keys.some((k) => norm.includes(k))) {
        const p = DATA.products.find((x) => x.id === item.id);
        if (p) matched.push(p);
      }
    }
    return matched;
  }

  function autoRespondToUser(text, hasImage, threadKey, meta = {}) {
    const norm = normalizeVi(text);
    const orderMatch = text.match(/OF\d{8}-\d{4}/i);

    if (hasImage) {
      if (meta.linkedTicketId && meta.linkedOrderId) {
        pushSystemChatMessage(
          `Đã tiếp nhận ảnh biên lai và tự động đính kèm vào phiếu đối soát ${meta.linkedTicketId} (đơn ${meta.linkedOrderId})! Hàng tươi sống đang được khóa giữ lạnh — kế toán CSKH sẽ đối chiếu sao kê và phản hồi ngay tại khung chat này.`,
          threadKey,
          { actions: [{ type: 'view', value: 'reconcile', label: 'Theo dõi trạng thái đối soát' }] }
        );
      } else {
        pushSystemChatMessage(
          'Cảm ơn bạn đã gửi ảnh! Nếu đây là biên lai chuyển khoản VietQR, bạn vui lòng nhắn kèm Mã đơn hàng (VD: OF20261228-xxxx) hoặc mở trang Đối soát lỗi để hệ thống gắn ảnh vào phiếu ngay. Nếu là ảnh sản phẩm cần đổi trả 24h, CSKH sẽ xác nhận đổi mới 1-1 ngay trong vài phút ạ.',
          threadKey,
          { actions: [{ type: 'view', value: 'reconcile', label: 'Mở trang Đối soát lỗi' }] }
        );
      }
      return;
    }

    // 1. Order ID Lookup
    if (orderMatch) {
      const oid = orderMatch[0].toUpperCase();
      const order = state.orders.find((o) => o.orderId === oid);
      if (order) {
        const st = getStatusLabel(order.status);
        const pendingTk = state.tickets.find((t) => t.orderId === order.orderId && t.status === 'pending');
        pushSystemChatMessage(
          `Tra cứu đơn ${order.orderId}:\n• Tổng tiền: ${formatMoney(order.total)}\n• Trạng thái: ${st.text}${
            pendingTk ? `\n• Phiếu đối soát đang xử lý: ${pendingTk.ticketId} (CSKH đang đối chiếu sao kê)` : ''
          }\n${
            order.status === 'payment_error' || order.status === 'waiting_payment'
              ? 'Hệ thống đang ưu tiên giữ hàng tươi sống. Bạn hãy bấm biểu tượng ghim giấy (📎) để gửi ảnh biên lai hoặc mở trang Đối soát lỗi để CSKH khớp lệnh trong 2 phút nhé.'
              : order.status === 'reconciling'
              ? 'Đơn hàng của bạn đã được khóa giữ lạnh và chuyển sang hàng chờ đối soát của kế toán CSKH. Bạn có thể gửi thêm ảnh biên lai (📎) ngay tại đây nếu cần!'
              : 'Đơn hàng của bạn đã được xác nhận và đang xử lý giao giữ lạnh bình thường ạ!'
          }`,
          threadKey,
          order.status === 'payment_error' || order.status === 'waiting_payment' || order.status === 'reconciling'
            ? { actions: [{ type: 'view', value: 'reconcile', label: 'Xem trang Đối soát lỗi' }] }
            : {}
        );
        return;
      }
    }

    // 2A. How to find Transaction ID / Bank Ref (FT...) / Receipt
    if (norm.includes('ma giao dich') || norm.includes('but toan') || norm.includes('ma tham chieu') || norm.includes('ma gd') || norm.includes('lay ma') || norm.includes('xem ma') || norm.includes('bien lai')) {
      pushSystemChatMessage(
        'Cách xem Mã giao dịch (Mã tham chiếu / Bút toán) để đối soát:\n1. Mở App Ngân hàng hoặc Ví (MoMo, ZaloPay) → vào Lịch sử giao dịch → chọn giao dịch vừa chuyển cho Origin Farm.\n2. Xem dòng "Mã giao dịch / Mã tham chiếu" (MB Bank, Techcombank có dạng FT...; Vietcombank, BIDV là dãy 8–12 số).\n3. Nếu không tìm thấy mã, bạn chỉ cần bấm biểu tượng ghim giấy (📎) gửi ảnh chụp màn hình biên lai tại đây hoặc tải lên trang Đối soát lỗi, CSKH sẽ tự đọc mã giúp bạn nhé!',
        threadKey,
        { actions: [{ type: 'view', value: 'reconcile', label: 'Mở trang Đối soát lỗi' }] }
      );
      return;
    }

    // 2B. Payment failed / Transfer didn't go through / VietQR issue — Step-by-step guide
    if (
      norm.includes('chuyen tien') ||
      norm.includes('chuyen khoan') ||
      norm.includes('khong qua') ||
      norm.includes('ko qua') ||
      norm.includes('khong duoc') ||
      norm.includes('ko duoc') ||
      norm.includes('khong thanh cong') ||
      norm.includes('chua ghi nhan') ||
      norm.includes('loi thanh toan') ||
      norm.includes('loi qr') ||
      norm.includes('quet qr') ||
      norm.includes('tru tien') ||
      norm.includes('vietqr') ||
      norm.includes('bao tri') ||
      norm.includes('doi soat')
    ) {
      const userOrders =
        state.currentUser && !isAdmin()
          ? state.orders.filter((o) => o.phone === state.currentUser.phone)
          : state.activeOrderId
          ? state.orders.filter((o) => o.orderId === state.activeOrderId)
          : [];
      const latestErr = userOrders.find(
        (o) =>
          o.status === 'payment_error' ||
          o.status === 'reconciling' ||
          o.status === 'waiting_payment' ||
          o.status === 'payment_rejected'
      );

      const guideLines = [
        'Hướng dẫn các bước xử lý khi chuyển tiền không qua / lỗi thanh toán QR:',
        '',
        '▸ Trường hợp 1 — App Ngân hàng báo lỗi / CHƯA bị trừ tiền:',
        '  • Bước 1: Kiểm tra số dư tài khoản và kết nối mạng.',
        '  • Bước 2: Ngay trên màn hình mã QR, bấm chuyển sang cổng dự phòng (VietQR Vietcombank, MoMo, VNPAY-QR hoặc ZaloPay) để quét lại — không cần tạo đơn mới.',
        '  • Bước 3: Nếu ngân hàng đang bảo trì toàn hệ thống, bạn có thể chọn thanh toán tiền mặt khi nhận hàng (COD).',
        '',
        '▸ Trường hợp 2 — ĐÃ bị trừ tiền nhưng web vẫn báo "Chờ thanh toán":',
        '  • Bước 1: KHÔNG chuyển khoản lại lần 2 — Origin Farm đã tự động khóa giữ hàng tươi sống cho bạn.',
        '  • Bước 2: Mở Lịch sử giao dịch trên App Ngân hàng, chụp ảnh biên lai hoặc ghi lại Mã giao dịch (FT...).',
        '  • Bước 3: Bấm biểu tượng ghim giấy (📎) gửi ảnh biên lai ngay tại ô chat này HOẶC bấm nút "Mở trang Đối soát lỗi" bên dưới.',
        '  • Bước 4: Kế toán CSKH đối chiếu sao kê trong 2–5 phút → khi duyệt thành công bạn sẽ nhận thông báo trên Chuông 🔔 & mở được Hóa đơn điện tử ngay!'
      ];

      if (latestErr) {
        guideLines.push(
          '',
          `📌 Đơn gần nhất của bạn đang cần xử lý: ${latestErr.orderId} (${formatMoney(latestErr.total)} • ${getStatusLabel(latestErr.status).text}).`
        );
      }

      pushSystemChatMessage(guideLines.join('\n'), threadKey, {
        actions: [{ type: 'view', value: 'reconcile', label: 'Mở trang Đối soát lỗi' }]
      });
      return;
    }

    // 3. Specific Product Consultation (price, cert, expiry, storage, cooking!)
    const mentioned = findMentionedProducts(text);
    if (mentioned.length > 0) {
      const p = mentioned[0];
      const meta = DATA.productDetailsMeta?.[p.id];
      const liveStock = getProductStock(p.id);
      const lines = [
        `Thông tin sản phẩm ${p.name}:`,
        `• Giá bán: ${formatMoney(p.price)} / ${p.unit}${p.oldPrice ? ` (giá gốc ${formatMoney(p.oldPrice)})` : ''}`,
        `• Tồn kho lạnh hiện tại: ${liveStock > 0 ? `Còn ${liveStock} ${p.unit}` : 'Tạm hết hàng hôm nay'}`,
        `• Chứng nhận & Nguồn gốc: ${p.certStandard} — ${p.origin} (Mã lô: ${p.lotCode})`,
        `• Độ tươi & HSD: ${p.harvestLabel} • ${p.expiryText}`
      ];
      if (meta && (norm.includes('bao quan') || norm.includes('tu lanh') || norm.includes('de duoc'))) {
        lines.push(`• Bảo quản: ${meta.storage}`);
      } else if (meta && (norm.includes('nau') || norm.includes('che bien') || norm.includes('mon') || norm.includes('an'))) {
        lines.push(`• Gợi ý chế biến: ${meta.cooking}`);
      }
      pushSystemChatMessage(lines.join('\n'), threadKey, { productIds: mentioned.slice(0, 3).map((x) => x.id) });
      return;
    }

    // 4. Category & Menu / Eat Clean / Fresh Deals Consultation
    if (norm.includes('rau') || norm.includes('huu co') || norm.includes('cu qua')) {
      const items = DATA.products.filter((p) => p.category === 'rau-cu').slice(0, 3);
      pushSystemChatMessage(
        'Nhóm Rau củ hữu cơ & VietGAP Đà Lạt hôm nay có Cải Kale, Cà chua bi chùm, Bông cải xanh Baby và Cà rốt hữu cơ (thu hoạch mới mỗi sáng, bảo quản mát 2–8°C). Bạn bấm vào món bên dưới để xem chứng nhận hoặc thêm giỏ ngay:',
        threadKey,
        {
          productIds: items.map((x) => x.id),
          actions: [{ type: 'category', value: 'rau-cu', label: 'Xem tất cả Rau củ' }]
        }
      );
      return;
    }

    if (norm.includes('thit') || norm.includes('hai san') || norm.includes('ca ')) {
      const items = DATA.products.filter((p) => p.category === 'thit-ca').slice(0, 3);
      pushSystemChatMessage(
        'Nhóm Thịt mát & Hải sản tươi chuỗi lạnh 0–4°C hôm nay có Ba rọi heo mát VietGAP, Phi lê cá hồi Na Uy (chuẩn Sashimi), Ức gà sạch và Tôm sú sinh thái Cà Mau:',
        threadKey,
        {
          productIds: items.map((x) => x.id),
          actions: [{ type: 'category', value: 'thit-ca', label: 'Xem tất cả Thịt, cá' }]
        }
      );
      return;
    }

    if (norm.includes('trai cay') || norm.includes('hoa qua')) {
      const items = DATA.products.filter((p) => p.category === 'trai-cay');
      pushSystemChatMessage(
        'Trái cây sạch hôm nay có Xoài Cát Hòa Lộc GlobalG.A.P., Bơ 034 Đắk Lắk và Dâu tây thủy canh Đà Lạt hái sáng sớm:',
        threadKey,
        {
          productIds: items.map((x) => x.id),
          actions: [{ type: 'category', value: 'trai-cay', label: 'Xem tất cả Trái cây' }]
        }
      );
      return;
    }

    if (norm.includes('eat clean') || norm.includes('giam can') || norm.includes('an gi') || norm.includes('goi y') || norm.includes('hang hoa') || norm.includes('ban chay') || norm.includes('tu van')) {
      pushSystemChatMessage(
        'Gợi ý các mặt hàng tươi mới bán chạy nhất sáng nay tại Origin Farm (rất hợp bữa cơm gia đình & chế độ Eat Clean):',
        threadKey,
        {
          productIds: ['OF-RC01', 'OF-TC02', 'OF-TC01'],
          actions: [{ type: 'view', value: 'store', label: 'Xem toàn bộ siêu thị' }]
        }
      );
      return;
    }

    // 5. Vouchers / Promotions
    if (norm.includes('voucher') || norm.includes('ma giam') || norm.includes('khuyen mai') || norm.includes('uu dai') || norm.includes('giam gia')) {
      pushSystemChatMessage(
        'Origin Farm đang có 3 mã ưu đãi áp dụng trực tiếp trước khi sinh Mã VietQR động:\n• ORIGINFARM10: Giảm 10% (tối đa 30.000đ)\n• TUOISONG20: Giảm 20.000đ cho đơn từ 200.000đ\n• FREESHIP: Miễn phí giao lạnh cho đơn từ 100.000đ',
        threadKey,
        {
          actions: [
            { type: 'voucher', value: 'ORIGINFARM10', label: 'Áp mã ORIGINFARM10' },
            { type: 'voucher', value: 'FREESHIP', label: 'Áp mã FREESHIP' }
          ]
        }
      );
      return;
    }

    // 6. Shipping & Cold-chain delivery in Khanh Hoa
    if (norm.includes('ship') || norm.includes('giao hang') || norm.includes('van chuyen') || norm.includes('nha trang') || norm.includes('dien khanh') || norm.includes('cam lam') || norm.includes('cam ranh') || norm.includes('ninh hoa') || norm.includes('bao lau')) {
      const area = getSelectedArea();
      pushSystemChatMessage(
        `Thời gian & biểu phí giao chuỗi lạnh 0–5°C tính theo khoảng cách từ Kho lạnh Vĩnh Hải (28 Phạm Văn Đồng):\n• Cận kho (< 3 km — Vĩnh Hải, Vĩnh Phước): Siêu tốc 30–55 phút • Ship 15.000đ (Freeship ≥ 250k).\n• Trung tâm Nha Trang (3.5–6.5 km — Lộc Thọ, Tân Lập, Phước Hòa, Vĩnh Ngọc, Vĩnh Điềm Trung): 50–85 phút • Ship 15.000đ.\n• Phía Nam Nha Trang (7–10 km — Phước Hải, Phước Long, Vĩnh Nguyên): 70–110 phút • Ship 15.000đ.\n• Lân cận Khánh Hòa (Diên Khánh, Cam Lâm, Ninh Hòa, Cam Ranh): Xe lạnh 2–4.5 giờ • Ship 25.000đ (Freeship ≥ 400k).\n(Khu vực bạn đang chọn: ${area.label} — Cách kho ${area.distanceKm} km • ${area.eta})`,
        threadKey,
        { actions: [{ type: 'view', value: 'policy', label: 'Xem bảng phí & khoảng cách' }] }
      );
      return;
    }

    // 7. Return / Refund 24h Policy
    if (norm.includes('doi tra') || norm.includes('hoan tien') || norm.includes('dap') || norm.includes('hong') || norm.includes('uon') || norm.includes('can date')) {
      pushSystemChatMessage(
        'Origin Farm cam kết ĐỔI 1-1 HOẶC HOÀN TIỀN 100% TRONG 24 GIỜ nếu thực phẩm dập úng, không đúng HSD công bố hoặc giao sai nhiệt độ lạnh.\nBạn chỉ cần bấm biểu tượng ghim giấy (📎) gửi 1–2 ảnh sản phẩm kèm mã đơn hàng ngay tại đây, CSKH sẽ giao bù miễn phí trong 2 giờ ạ!',
        threadKey,
        { actions: [{ type: 'view', value: 'policy', label: 'Xem chính sách Đổi trả 24h' }] }
      );
      return;
    }

    // 8. Certifications & Food Safety
    if (norm.includes('chung nhan') || norm.includes('attp') || norm.includes('han su dung') || norm.includes('hsd') || norm.includes('nguon goc') || norm.includes('vietgap') || norm.includes('organic')) {
      pushSystemChatMessage(
        '100% sản phẩm tại Origin Farm công khai chứng nhận ATTP (VietGAP TCVN 11892-1:2017, Thịt mát TCVN 12429-1:2018, Hữu cơ TCVN 11041 / USDA, GlobalG.A.P., HACCP) và ghi nhãn NSX/HSD chuẩn Nghị định 43/2017/NĐ-CP. Bạn có thể tra cứu theo mã lô bất kỳ:',
        threadKey,
        { actions: [{ type: 'view', value: 'certs', label: 'Tra cứu Hồ sơ ATTP' }] }
      );
      return;
    }

    // 9. Helpful General Fallback
    pushSystemChatMessage(
      'Cảm ơn bạn đã nhắn tin cho Origin Farm! Bạn có thể hỏi trực tiếp mình các nội dung như:\n• Giá, HSD, cách bảo quản từng món (VD: "cá hồi bao nhiêu", "sữa TH hạn bao lâu", "bơ 034")\n• Gợi ý thực đơn / rau củ / thịt cá hôm nay\n• Mã giảm giá, phí giao lạnh Nha Trang – Khánh Hòa, đổi trả 24h\n• Kiểm tra mã đơn hoặc báo lỗi chuyển khoản VietQR!',
      threadKey
    );
  }

  document.getElementById('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chatInput');
    const txt = input.value.trim();
    if (!txt) return;
    input.value = '';
    sendUserChatMessage(txt);
  });

  document.getElementById('chatFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!requireLogin('gửi ảnh biên lai / chứng từ trong Live Chat')) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const imgData = reader.result;
      const scopedOrders =
        state.currentUser && !isAdmin()
          ? state.orders.filter((o) => o.phone === state.currentUser.phone)
          : state.activeOrderId
          ? state.orders.filter((o) => o.orderId === state.activeOrderId)
          : [];
      const activeErrOrder = scopedOrders.find(
        (o) => o.status === 'payment_error' || o.status === 'reconciling' || o.status === 'waiting_payment'
      );

      let meta = {};
      if (activeErrOrder) {
        const { ticket } = createOrUpdateReconcileTicket({
          orderId: activeErrOrder.orderId,
          amount: activeErrOrder.total,
          bankRef: activeErrOrder.bankRef,
          bankName: activeErrOrder.bankName || 'MB Bank',
          reason: activeErrOrder.issueReason || 'Khách gửi ảnh biên lai chuyển khoản qua Live Chat',
          receiptImg: imgData,
          source: 'Live Chat (Ảnh biên lai)'
        });
        meta = { linkedTicketId: ticket.ticketId, linkedOrderId: activeErrOrder.orderId };
        saveState();
        renderAllViews();
      }

      sendUserChatMessage(
        activeErrOrder
          ? `Gửi ảnh biên lai chuyển khoản cho đơn ${activeErrOrder.orderId} (${meta.linkedTicketId}).`
          : 'Gửi ảnh biên lai chuyển khoản để đối soát đơn hàng.',
        imgData,
        meta
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  document.querySelectorAll('#chatQuickActions .quick-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const act = chip.dataset.action;
      if (act === 'browse-products') {
        sendUserChatMessage('Tư vấn giúp mình các mặt hàng thực phẩm sạch tươi mới bán chạy hôm nay.');
      } else if (act === 'vouchers') {
        sendUserChatMessage('Cửa hàng đang có mã giảm giá hay khuyến mãi nào không?');
      } else if (act === 'shipping') {
        sendUserChatMessage('Cho mình hỏi phí ship và thời gian giao lạnh tại Nha Trang – Khánh Hòa.');
      } else if (act === 'return-policy') {
        sendUserChatMessage('Chính sách đổi trả 24h nếu hàng bị dập lỗi như thế nào?');
      } else if (act === 'payment-error') {
        sendUserChatMessage('Cho mình hỏi các bước xử lý khi chuyển tiền không qua hoặc đã chuyển khoản QR nhưng hệ thống chưa ghi nhận.');
      } else if (act === 'bank-ref-help') {
        sendUserChatMessage('Hướng dẫn giúp mình cách xem mã giao dịch / mã bút toán (FT) trên biên lai ngân hàng.');
      } else if (act === 'lookup-order') {
        const myOrders =
          state.currentUser && !isAdmin()
            ? state.orders.filter((o) => o.phone === state.currentUser.phone)
            : state.orders;
        const first = myOrders[0];
        sendUserChatMessage(
          first
            ? `Kiểm tra giúp tôi trạng thái đơn hàng ${first.orderId}.`
            : 'Tài khoản của tôi hiện chưa có đơn hàng nào, hướng dẫn giúp tôi cách đặt hàng và thanh toán VietQR nhé.'
        );
      } else if (act === 'check-cert') {
        sendUserChatMessage('Cho mình hỏi cách kiểm tra chứng nhận ATTP và hạn sử dụng sản phẩm.');
      }
    });
  });

  document.getElementById('agentChatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('agentChatInput');
    const txt = input.value.trim();
    if (!txt) return;
    input.value = '';
    pushAgentChatMessage(txt);
  });

  document.querySelectorAll('.agent-quick-replies .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('agentChatInput').value = btn.dataset.reply;
    });
  });

  // ==================== COUNTDOWN & RENDER ALL ====================
  function startFreshDealCountdown() {
    let sec = 9919;
    const el = document.getElementById('freshCountdown');
    setInterval(() => {
      sec = sec > 0 ? sec - 1 : 9919;
      const h = String(Math.floor(sec / 3600)).padStart(2, '0');
      const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      el.textContent = `${h}:${m}:${s}`;
    }, 1000);
  }

  function renderAllViews() {
    let pendingCount = state.tickets.filter((t) => t.status === 'pending').length;
    if (state.currentUser && !isAdmin()) {
      const myOrderIds = new Set(
        state.orders.filter((o) => o.phone === state.currentUser.phone).map((o) => o.orderId)
      );
      pendingCount = state.tickets.filter((t) => t.status === 'pending' && myOrderIds.has(t.orderId)).length;
    }
    document.getElementById('pendingReconcileCount').textContent = `${pendingCount} phiếu chờ`;
    renderAuthHeader();
    renderNotifications();
    renderCartSummary();
    renderSidebarCategories();
    renderDealsGrid();
    renderProductGrid();
    renderReconcileView();
    renderAdminView();
    renderCertsView();
    renderPolicyView();
    renderChatMessages();
    if (state.currentUser && document.getElementById('view-profile').classList.contains('active')) {
      renderProfilePage();
    }
    if (currentProductId && document.getElementById('view-product-detail').classList.contains('active')) {
      renderProductDetailPage(currentProductId);
    }
  }

  renderAllViews();
  startFreshDealCountdown();
  startMascotTipsRotation();
})();
