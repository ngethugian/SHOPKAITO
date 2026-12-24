const API = {
  async get(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = `${SHOP_CONFIG.API_URL}?${query}`;
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) throw new Error(`Lỗi kết nối máy chủ (${res.status})`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || "Không thể tải dữ liệu.");
    return data;
  },

  async post(payload = {}) {
    // Apps Script Web App nhận text/plain tốt nhất để tránh preflight CORS lỗi
    const res = await fetch(SHOP_CONFIG.API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`Lỗi gửi dữ liệu (${res.status})`);
    const data = await res.json();
    if (!data.success) {
      if (data.unauthorized) {
        sessionStorage.removeItem(SHOP_CONFIG.STORAGE_ADMIN_TOKEN);
      }
      throw new Error(data.error || "Thao tác thất bại.");
    }
    return data;
  }
};

function formatVND(num) {
  return Number(num || 0).toLocaleString("vi-VN") + "đ";
}

function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusBadge(status) {
  const map = {
    available: '<span class="badge badge-ok">Còn hàng</span>',
    reserved: '<span class="badge badge-warn">Đang giữ chỗ</span>',
    sold: '<span class="badge badge-sold">Đã bán</span>',
    open: '<span class="badge badge-ok">Đang nhận đơn</span>',
    closed: '<span class="badge badge-sold">Tạm ngưng</span>',
    pending_payment: '<span class="badge badge-warn">Chờ thanh toán</span>',
    paid: '<span class="badge badge-ok">Đã thanh toán</span>',
    pending: '<span class="badge badge-warn">Chờ xử lý</span>',
    processing: '<span class="badge badge-info">Đang xử lý</span>',
    completed: '<span class="badge badge-ok">Hoàn thành</span>',
    cancelled: '<span class="badge badge-sold">Đã hủy</span>'
  };
  return map[status] || `<span class="badge">${escapeHTML(status)}</span>`;
}
