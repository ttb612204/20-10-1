# ✨ ENCHANTED CHRISTMAS NIGHT — GỬI boo cute (24/12)

Website Giáng Sinh tương tác cao cấp dành riêng cho **Bùi Thị Hương Giang** (*boo cute*), xây dựng trên nền tảng **HTML5 / CSS3 / Vanilla JS + Canvas 2D + Web Audio API**, sẵn sàng chạy trực tiếp và triển khai lên **Cloudflare Workers / Pages** hoặc **GitHub Pages**.

---

## 📁 CẤU TRÚC MÃ NGUỒN

```text
noel-huong-giang/
├── index.html                        # Giao diện tối giản, màn mở đầu, Drawer & 3 Modals
├── css/
│   └── style.css                     # Hệ thống màu cao cấp, Mobile-First, Snowglobe & Thư
├── js/
│   ├── config.js                     # Cấu hình cá nhân hóa tập trung (tên, nickname, lời chúc, 5 bảng màu)
│   ├── photos-data.js                # 5 ảnh gốc của Bùi Thị Hương Giang (Base64 an toàn)
│   ├── environment.js                # Rừng tuyết 8 lớp, tuyết 3 tầng 6 cánh, tuần lộc vector, Audio SFX
│   ├── scene-modes.js                # Engine 4 chế độ (Cây tên, Xoắn 3D, Trái tim, Thiên hà), Morphing & PNG Export
│   └── main.js                       # Điều khiển HUD, Drawer, Quả cầu tuyết, Mở quà, Thư, Thẻ cào & Điều ước
├── assets/
│   └── audio/
│       └── last-christmas-remix.m4a  # Nhạc nền gốc
└── .gitignore
```

---

## 🔧 VỊ TRÍ CHỈNH SỬA NHANH

- **Đổi tên đầy đủ (`Bùi Thị Hương Giang`), tên thân mật (`boo cute`), ngày lễ, lời chúc, nội dung thư, điều ước bí mật:** chỉnh trực tiếp trong **`js/config.js`** (`PERSONALIZATION`).
- **Đổi 5 bức ảnh cá nhân:** thay chuỗi Base64 hoặc đường dẫn trong **`js/photos-data.js`** (`window.NOEL_PHOTOS`).

---

## 🚀 CHẠY LOCALHOST & TRIỂN KHAI

### 1. Chạy trên máy (Localhost)
```powershell
cd C:\Users\Pi\Desktop\noel-huong-giang
npx serve -l 8765
```
Sau đó mở trình duyệt tại `http://localhost:8765`.

### 2. Triển khai lên Cloudflare Workers / Pages
Dự án là 100% Static Assets (không cần bước build bundler):
```powershell
npx wrangler pages deploy . --project-name=noel-huong-giang
```
*(Hoặc dùng Cloudflare Workers Static Assets bằng `wrangler deploy` với `assets = { directory = "." }`).*

### 3. Khôi phục phiên bản cũ nếu cần
Nhánh dự phòng trước khi nâng cấp đã được lưu tại `backup-before-enchanted-upgrade`:
```powershell
git checkout backup-before-enchanted-upgrade
```
