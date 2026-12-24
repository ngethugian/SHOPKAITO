const APP = {
  state: {
    settings: {},
    banners: [],
    stats: { sold_accounts: 0, total_orders: 0, total_customers: 0, completed_services: 0 },
    products: [],
    services: [],
    cart: JSON.parse(localStorage.getItem(SHOP_CONFIG.STORAGE_CART_KEY) || "[]"),
    coupon: null
  },

  async init() {
    this.bindEvents();
    this.renderCartBadge();
    try {
      const data = await API.get({ action: "init" });
      this.state.settings = data.settings || {};
      this.state.banners = data.banners || [];
      this.state.stats = data.stats || this.state.stats;
      this.state.products = data.products || [];
      this.state.services = data.services || [];
      this.applySettings();
      document.dispatchEvent(new CustomEvent("shop:ready", { detail: this.state }));
    } catch (err) {
      this.toast("Lỗi tải dữ liệu: " + err.message);
      document.dispatchEvent(new CustomEvent("shop:error", { detail: err }));
    }
  },

  applySettings() {
    const s = this.state.settings;
    const notice = document.getElementById("noticeBar");
    if (notice && s.notice_bar) notice.textContent = s.notice_bar;

    const brandName = s.shop_name || SHOP_CONFIG.SITE_NAME;
    document.querySelectorAll("[data-brand-name]").forEach(el => el.textContent = brandName);

    const logoImg = document.getElementById("logoImg");
    if (logoImg && s.logo_url) {
      logoImg.src = s.logo_url;
      logoImg.style.display = "block";
    }

    const fContact = document.getElementById("footerContact");
    if (fContact) {
      fContact.innerHTML = `
        <p>Zalo/SĐT: <b>${escapeHTML(s.contact_zalo || "Đang cập nhật")}</b></p>
        <p>Email: <b>${escapeHTML(s.contact_email || "Đang cập nhật")}</b></p>
        <p>Fanpage: <a href="${escapeHTML(s.contact_facebook || "#")}" target="_blank" style="color:var(--blue)">Mở liên kết</a></p>
      `;
    }
    const fWarranty = document.getElementById("footerWarranty");
    if (fWarranty) fWarranty.textContent = s.warranty_policy || "";
  },

  bindEvents() {
    const burger = document.getElementById("hamburgerBtn");
    const nav = document.getElementById("mainNav");
    if (burger && nav) burger.addEventListener("click", () => nav.classList.toggle("open"));

    document.getElementById("openCartBtn")?.addEventListener("click", () => this.openCart());
    document.getElementById("closeCartBtn")?.addEventListener("click", () => this.closeCart());
    document.getElementById("cartBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "cartBackdrop") this.closeCart();
    });

    document.getElementById("applyCouponBtn")?.addEventListener("click", () => this.applyCoupon());
    document.getElementById("checkoutForm")?.addEventListener("submit", (e) => this.submitOrder(e));
    document.getElementById("closeCheckoutModal")?.addEventListener("click", () => {
      document.getElementById("checkoutModal")?.classList.remove("open");
    });
    document.getElementById("closeDetailModal")?.addEventListener("click", () => {
      document.getElementById("detailModal")?.classList.remove("open");
    });
  },

  toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(this._t);
    this._t = setTimeout(() => el.classList.remove("show"), 3500);
  },

  saveCart() {
    localStorage.setItem(SHOP_CONFIG.STORAGE_CART_KEY, JSON.stringify(this.state.cart));
    this.renderCartBadge();
    this.renderCartDrawer();
  },

  renderCartBadge() {
    const count = this.state.cart.reduce((sum, i) => sum + (i.qty || 1), 0);
    document.querySelectorAll("[data-cart-count]").forEach(el => el.textContent = count);
  },

  addToCart(item, openDrawer = true) {
    if (item.type === "account") {
      if (this.state.cart.some(x => x.type === "account" && x.id === item.id)) {
        this.toast("Tài khoản này đã có trong giỏ hàng.");
        if (openDrawer) this.openCart();
        return;
      }
      this.state.cart.push({ ...item, qty: 1 });
    } else {
      const existing = this.state.cart.find(x => x.type === "boosting" && x.id === item.id);
      if (existing) existing.qty = (existing.qty || 1) + (item.qty || 1);
      else this.state.cart.push({ ...item, qty: item.qty || 1 });
    }
    this.saveCart();
    this.toast("Đã thêm vào giỏ hàng!");
    if (openDrawer) this.openCart();
  },

  removeCartItem(idx) {
    this.state.cart.splice(idx, 1);
    this.saveCart();
  },

  openCart() {
    this.renderCartDrawer();
    document.getElementById("cartBackdrop")?.classList.add("open");
  },

  closeCart() {
    document.getElementById("cartBackdrop")?.classList.remove("open");
  },

  renderCartDrawer() {
    const wrap = document.getElementById("cartItems");
    if (!wrap) return;
    if (!this.state.cart.length) {
      wrap.innerHTML = `<p style="color:var(--muted)">Giỏ hàng đang trống.</p>`;
      document.getElementById("cartSubtotal").textContent = "0đ";
      document.getElementById("cartDiscount").textContent = "0đ";
      document.getElementById("cartTotal").textContent = "0đ";
      return;
    }

    let subtotal = 0;
    wrap.innerHTML = this.state.cart.map((item, idx) => {
      const line = Number(item.price) * (item.qty || 1);
      subtotal += line;
      return `
        <div style="display:flex;justify-content:space-between;gap:10px;padding:10px;border:1px solid var(--border);border-radius:10px;margin-bottom:8px;">
          <div>
            <div style="font-weight:700;font-size:14px">${escapeHTML(item.name)}</div>
            <div style="font-size:12px;color:var(--muted)">${item.type === "account" ? "Tài khoản" : `Cày thuê x${item.qty}`} • ${formatVND(item.price)}</div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="APP.removeCartItem(${idx})">Xóa</button>
        </div>
      `;
    }).join("");

    const discount = this.state.coupon ? Math.min(subtotal, Number(this.state.coupon.discount || 0)) : 0;
    document.getElementById("cartSubtotal").textContent = formatVND(subtotal);
    document.getElementById("cartDiscount").textContent = "-" + formatVND(discount);
    document.getElementById("cartTotal").textContent = formatVND(Math.max(0, subtotal - discount));
  },

  async applyCoupon() {
    const code = (document.getElementById("couponInput")?.value || "").trim().toUpperCase();
    const subtotal = this.state.cart.reduce((s, i) => s + Number(i.price) * (i.qty || 1), 0);
    if (!code) return this.toast("Vui lòng nhập mã giảm giá.");
    try {
      const res = await API.get({ action: "validate_coupon", code, subtotal });
      this.state.coupon = res;
      this.renderCartDrawer();
      this.toast(`Áp dụng mã ${code} (-${formatVND(res.discount)})`);
    } catch (err) {
      this.state.coupon = null;
      this.renderCartDrawer();
      this.toast(err.message);
    }
  },

  openProductDetail(productId) {
    const p = this.state.products.find(x => x.id === productId);
    if (!p) return;
    const imgs = p.images && p.images.length ? p.images : ["https://placehold.co/600x360/0e1324/38bdf8?text=BF+VIP+SHOP"];
    document.getElementById("detailTitle").textContent = `${p.name} (${p.code})`;
    document.getElementById("detailBody").innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:14px;">
        ${imgs.map(u => `<img src="${escapeHTML(u)}" style="border-radius:10px;height:150px;width:100%;object-fit:cover;">`).join("")}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <b style="font-size:22px;color:var(--blue)">${formatVND(p.price)}</b>
        ${statusBadge(p.status)}
      </div>
      <p style="color:var(--muted);margin-bottom:10px;"><b>Danh mục:</b> ${escapeHTML(p.category)} | <b>Thông số:</b> ${escapeHTML(p.specs || "Đang cập nhật")}</p>
      <p style="margin-bottom:12px;">${escapeHTML(p.description || "")}</p>
      <div style="padding:12px;background:var(--bg-elev);border-radius:10px;font-size:13px;color:var(--muted);margin-bottom:14px;">
        <b>Chính sách bảo hành:</b> ${escapeHTML(this.state.settings.warranty_policy || "Bảo hành theo quy định shop.")}
      </div>
      <button class="btn btn-primary" style="width:100%" ${p.status !== "available" ? "disabled" : ""} onclick="APP.addToCart({type:'account',id:'${p.id}',code:'${escapeHTML(p.code)}',name:'${escapeHTML(p.name)}',price:${p.price}});document.getElementById('detailModal').classList.remove('open');">
        ${p.status === "available" ? "THÊM VÀO GIỎ HÀNG" : "TÀI KHOẢN ĐÃ BÁN / GIỮ CHỖ"}
      </button>
    `;
    document.getElementById("detailModal")?.classList.add("open");
  },

  async submitOrder(e) {
    e.preventDefault();
    if (!this.state.cart.length) return this.toast("Giỏ hàng đang trống.");
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Đang tạo đơn...";
    try {
      const payload = {
        action: "create_order",
        order_type: this.state.cart.every(i => i.type === "boosting") ? "boosting" : "account",
        customer_name: document.getElementById("checkoutName").value.trim(),
        contact: document.getElementById("checkoutContact").value.trim(),
        note: document.getElementById("checkoutNote").value.trim(),
        coupon_code: this.state.coupon ? this.state.coupon.code : "",
        items: this.state.cart
      };
      const res = await API.post(payload);
      this.state.cart = [];
      this.state.coupon = null;
      this.saveCart();
      this.closeCart();

      const o = res.order;
      document.getElementById("checkoutResult").innerHTML = `
        <div style="padding:14px;background:var(--bg-elev);border:1px solid var(--ok);border-radius:12px;">
          <h3 style="color:var(--ok);margin-bottom:8px;">Đặt hàng thành công! Mã đơn: ${escapeHTML(o.order_code)}</h3>
          <p>Số tiền cần thanh toán: <b style="color:var(--blue)">${formatVND(o.total)}</b></p>
          <p>Ngân hàng: <b>${escapeHTML(o.bank_name)}</b> - STK: <b>${escapeHTML(o.bank_account_no)}</b> - Chủ TK: <b>${escapeHTML(o.bank_account_name)}</b></p>
          <p>Nội dung CK: <b style="color:var(--purple)">${escapeHTML(o.transfer_content)}</b></p>
          ${o.qr_url ? `<img src="${escapeHTML(o.qr_url)}" alt="VietQR" style="max-width:260px;margin:12px auto;border-radius:12px;">` : ""}
          <p style="font-size:12px;color:var(--warn);">Lưu ý: Trạng thái sẽ chuyển sang "Đã thanh toán" sau khi Admin xác minh giao dịch thực tế.</p>
          <a href="track.html" class="btn btn-outline btn-sm" style="margin-top:10px;">Đi tới Tra cứu đơn hàng</a>
        </div>
      `;
      document.getElementById("checkoutModal")?.classList.add("open");
      await this.init();
    } catch (err) {
      this.toast(err.message);
    } finally {
      btn.disabled = false; btn.textContent = "Xác nhận đặt hàng";
    }
  }
};

document.addEventListener("DOMContentLoaded", () => APP.init());
