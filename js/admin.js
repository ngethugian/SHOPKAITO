const ADMIN = {
  token: sessionStorage.getItem(SHOP_CONFIG.STORAGE_ADMIN_TOKEN) || "",
  data: null,

  toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 3200);
  },

  init() {
    document.getElementById("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await API.post({
          action: "admin_login",
          username: document.getElementById("admUser").value.trim(),
          password: document.getElementById("admPass").value
        });
        this.token = res.token;
        sessionStorage.setItem(SHOP_CONFIG.STORAGE_ADMIN_TOKEN, this.token);
        this.showPanel();
        await this.loadDashboard();
      } catch (err) { this.toast(err.message); }
    });

    document.getElementById("logoutBtn").addEventListener("click", () => {
      sessionStorage.removeItem(SHOP_CONFIG.STORAGE_ADMIN_TOKEN);
      location.reload();
    });

    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".adm-tab").forEach(t => t.style.display = "none");
        document.getElementById("tab-" + btn.dataset.tab).style.display = "block";
      });
    });

    if (this.token) { this.showPanel(); this.loadDashboard(); }
  },

  showPanel() {
    document.getElementById("loginBox").style.display = "none";
    document.getElementById("adminPanel").style.display = "block";
    document.getElementById("logoutBtn").style.display = "inline-flex";
  },

  async loadDashboard() {
    try {
      const res = await API.post({ action: "admin_dashboard", token: this.token });
      this.data = res;
      const m = res.metrics;
      document.getElementById("admMetrics").innerHTML = `
        <div class="stat-card"><div class="stat-num">${formatVND(m.revenue)}</div><div class="stat-label">Doanh thu (đã TT)</div></div>
        <div class="stat-card"><div class="stat-num">${m.total_orders}</div><div class="stat-label">Tổng đơn</div></div>
        <div class="stat-card"><div class="stat-num">${m.pending_orders}</div><div class="stat-label">Đơn chờ xử lý</div></div>
        <div class="stat-card"><div class="stat-num">${m.available_accounts}/${m.sold_accounts}</div><div class="stat-label">Còn / Đã bán</div></div>
      `;
      this.renderOrders();
      this.renderProducts();
      this.renderServices();
      this.renderCoupons();
      this.renderBanners();
      this.renderSettings();
    } catch (err) {
      this.toast(err.message);
    }
  },

  renderOrders() {
    const rows = this.data.orders.map(o => `
      <tr>
        <td><b>${escapeHTML(o.order_code)}</b></td>
        <td>${escapeHTML(o.customer_name)}<br><small>${escapeHTML(o.contact)}</small></td>
        <td><b>${formatVND(o.total)}</b></td>
        <td>
          <select id="pay_${o.order_code}" class="select" style="width:auto">
            <option value="pending_payment" ${o.payment_status==="pending_payment"?"selected":""}>Chờ TT</option>
            <option value="paid" ${o.payment_status==="paid"?"selected":""}>Đã TT</option>
          </select>
        </td>
        <td>
          <select id="ord_${o.order_code}" class="select" style="width:auto">
            <option value="pending" ${o.order_status==="pending"?"selected":""}>Chờ xử lý</option>
            <option value="processing" ${o.order_status==="processing"?"selected":""}>Đang xử lý</option>
            <option value="completed" ${o.order_status==="completed"?"selected":""}>Hoàn thành</option>
            <option value="cancelled" ${o.order_status==="cancelled"?"selected":""}>Đã hủy</option>
          </select>
        </td>
        <td><input id="note_${o.order_code}" class="input" value="${escapeHTML(o.note||"")}"></td>
        <td><button class="btn btn-primary btn-sm" onclick="ADMIN.updateOrder('${o.order_code}')">Lưu</button></td>
      </tr>
    `).join("");
    document.getElementById("tab-orders").innerHTML = `<div class="table-wrap"><table><thead><tr><th>Mã</th><th>Khách</th><th>Tổng</th><th>TT</th><th>Đơn</th><th>Ghi chú</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  },

  async updateOrder(orderCode) {
    await API.post({
      action: "admin_update_order", token: this.token, order_code: orderCode,
      payment_status: document.getElementById("pay_" + orderCode).value,
      order_status: document.getElementById("ord_" + orderCode).value,
      note: document.getElementById("note_" + orderCode).value
    });
    this.toast("Đã cập nhật đơn " + orderCode);
    this.loadDashboard();
  },

  renderProducts() {
    const rows = this.data.products.map(p => `
      <tr>
        <td>${escapeHTML(p.code)}</td><td>${escapeHTML(p.name)}</td><td>${formatVND(p.price)}</td><td>${escapeHTML(p.status)}</td>
        <td><button class="btn btn-danger btn-sm" onclick="ADMIN.del('admin_delete_product',{id:'${p.id}'})">Xóa</button></td>
      </tr>
    `).join("");
    document.getElementById("tab-products").innerHTML = `
      <form id="prodForm" class="card" style="padding:16px;margin-bottom:14px">
        <h3>Thêm / Cập nhật Tài khoản</h3>
        <div class="grid-4" style="gap:10px;margin-top:10px">
          <input id="pCode" class="input" placeholder="Mã (VD: ACC01)" required>
          <input id="pName" class="input" placeholder="Tên tài khoản" required>
          <select id="pCat" class="select"><option>VIP</option><option>Giá rẻ</option><option>Nổi bật</option></select>
          <input id="pPrice" type="number" class="input" placeholder="Giá bán (VNĐ)" required>
          <input id="pImgs" class="input" placeholder="Link ảnh (cách nhau dấu phẩy)">
          <input id="pSpecs" class="input" placeholder="Thông số nổi bật">
          <select id="pStatus" class="select"><option value="available">available</option><option value="sold">sold</option></select>
          <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="pFeat" checked> Nổi bật</label>
        </div>
        <textarea id="pDesc" class="textarea" rows="2" style="margin-top:10px" placeholder="Mô tả chi tiết"></textarea>
        <button class="btn btn-primary btn-sm" style="margin-top:10px;width:fit-content">Lưu tài khoản</button>
      </form>
      <div class="table-wrap"><table><thead><tr><th>Mã</th><th>Tên</th><th>Giá</th><th>Trạng thái</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    `;
    document.getElementById("prodForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await API.post({
        action: "admin_save_product", token: this.token,
        data: {
          code: pCode.value.trim(), name: pName.value.trim(), category: pCat.value,
          price: Number(pPrice.value), images: pImgs.value.trim(), specs: pSpecs.value.trim(),
          status: pStatus.value, featured: pFeat.checked, visible: true, description: pDesc.value.trim()
        }
      });
      this.toast("Đã lưu tài khoản!"); this.loadDashboard();
    });
  },

  renderServices() {
    const rows = this.data.services.map(s => `
      <tr><td>${escapeHTML(s.name)}</td><td>${escapeHTML(s.category)}</td><td>${formatVND(s.price)}</td><td>${escapeHTML(s.status)}</td>
      <td><button class="btn btn-danger btn-sm" onclick="ADMIN.del('admin_delete_service',{id:'${s.id}'})">Xóa</button></td></tr>
    `).join("");
    document.getElementById("tab-services").innerHTML = `
      <form id="srvForm" class="card" style="padding:16px;margin-bottom:14px">
        <h3>Thêm Dịch vụ cày thuê</h3>
        <div class="grid-4" style="gap:10px;margin-top:10px">
          <input id="sName" class="input" placeholder="Tên gói cày" required>
          <select id="sCat" class="select"><option>Cày cấp</option><option>Cày nhiệm vụ</option><option>Cày vật phẩm</option><option>Cày thành tựu</option><option>Cày sự kiện</option></select>
          <input id="sPrice" type="number" class="input" placeholder="Giá (VNĐ)" required>
          <input id="sEta" class="input" placeholder="Thời gian (VD: 24-48h)">
          <input id="sImg" class="input" placeholder="Link ảnh">
          <select id="sStatus" class="select"><option value="open">open</option><option value="closed">closed</option></select>
          <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="sFeat" checked> Nổi bật</label>
        </div>
        <textarea id="sDesc" class="textarea" rows="2" style="margin-top:10px" placeholder="Mô tả"></textarea>
        <button class="btn btn-primary btn-sm" style="margin-top:10px;width:fit-content">Lưu dịch vụ</button>
      </form>
      <div class="table-wrap"><table><thead><tr><th>Tên</th><th>Danh mục</th><th>Giá</th><th>Trạng thái</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    `;
    document.getElementById("srvForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await API.post({
        action: "admin_save_service", token: this.token,
        data: { name: sName.value.trim(), category: sCat.value, price: Number(sPrice.value), eta: sEta.value.trim(), image: sImg.value.trim(), status: sStatus.value, featured: sFeat.checked, description: sDesc.value.trim() }
      });
      this.toast("Đã lưu dịch vụ!"); this.loadDashboard();
    });
  },

  renderCoupons() {
    const rows = this.data.coupons.map(c => `<tr><td>${escapeHTML(c.code)}</td><td>${c.discount_type}</td><td>${c.discount_value}</td><td>${c.used_count}/${c.max_uses}</td><td><button class="btn btn-danger btn-sm" onclick="ADMIN.del('admin_delete_coupon',{code:'${c.code}'})">Xóa</button></td></tr>`).join("");
    document.getElementById("tab-coupons").innerHTML = `
      <form id="cpForm" class="card" style="padding:16px;margin-bottom:14px">
        <h3>Tạo mã giảm giá</h3>
        <div class="grid-4" style="gap:10px;margin-top:10px">
          <input id="cCode" class="input" placeholder="MÃ (VD: VIP10)" required>
          <select id="cType" class="select"><option value="percent">percent (%)</option><option value="fixed">fixed (VNĐ)</option></select>
          <input id="cVal" type="number" class="input" placeholder="Giá trị giảm" required>
          <input id="cMax" type="number" class="input" placeholder="Giới hạn lượt (0=vô hạn)" value="100">
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:10px;width:fit-content">Lưu mã</button>
      </form>
      <div class="table-wrap"><table><thead><tr><th>Mã</th><th>Loại</th><th>Giá trị</th><th>Đã dùng</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    `;
    document.getElementById("cpForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await API.post({ action: "admin_save_coupon", token: this.token, data: { code: cCode.value.trim(), discount_type: cType.value, discount_value: Number(cVal.value), max_uses: Number(cMax.value), active: true } });
      this.toast("Đã lưu coupon!"); this.loadDashboard();
    });
  },

  renderBanners() {
    const rows = this.data.banners.map(b => `<tr><td>${escapeHTML(b.title)}</td><td>${escapeHTML(b.active)}</td><td><button class="btn btn-danger btn-sm" onclick="ADMIN.del('admin_delete_banner',{id:'${b.id}'})">Xóa</button></td></tr>`).join("");
    document.getElementById("tab-banners").innerHTML = `
      <form id="bnForm" class="card" style="padding:16px;margin-bottom:14px">
        <h3>Thêm Banner Trang chủ</h3>
        <div class="grid-2" style="gap:10px;margin-top:10px">
          <input id="bTitle" class="input" placeholder="Tiêu đề banner" required>
          <input id="bImg" class="input" placeholder="Link ảnh banner">
          <input id="bSub" class="input" placeholder="Mô tả ngắn">
          <input id="bBtn1" class="input" placeholder="Nút 1" value="MUA ACC NGAY">
        </div>
        <button class="btn btn-primary btn-sm" style="margin-top:10px;width:fit-content">Lưu banner</button>
      </form>
      <div class="table-wrap"><table><thead><tr><th>Tiêu đề</th><th>Kích hoạt</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    `;
    document.getElementById("bnForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await API.post({ action: "admin_save_banner", token: this.token, data: { title: bTitle.value.trim(), image_url: bImg.value.trim(), subtitle: bSub.value.trim(), btn1_text: bBtn1.value.trim(), active: true } });
      this.toast("Đã lưu banner!"); this.loadDashboard();
    });
  },

  renderSettings() {
    const s = this.data.settings || {};
    const fields = ["shop_name","notice_bar","logo_url","contact_zalo","contact_facebook","contact_email","bank_id","bank_name","bank_account_no","bank_account_name","transfer_prefix","warranty_policy"];
    document.getElementById("tab-settings").innerHTML = `
      <form id="setForm" class="card" style="padding:16px">
        <h3>Cấu hình Website & VietQR</h3>
        <div class="grid-2" style="gap:10px;margin-top:10px">
          ${fields.map(k => `<div class="form-group"><label>${k}</label><input id="set_${k}" class="input" value="${escapeHTML(s[k]||"")}"></div>`).join("")}
        </div>
        <button class="btn btn-primary" style="width:fit-content">Lưu cấu hình</button>
      </form>
    `;
    document.getElementById("setForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const map = {};
      fields.forEach(k => map[k] = document.getElementById("set_" + k).value);
      await API.post({ action: "admin_save_settings", token: this.token, data: map });
      this.toast("Đã lưu cấu hình!"); this.loadDashboard();
    });
  },

  async del(action, extra) {
    await API.post({ action, token: this.token, ...extra });
    this.toast("Đã xóa!"); this.loadDashboard();
  }
};

document.addEventListener("DOMContentLoaded", () => ADMIN.init());
