# Máy chủ luận giải Tử Vi (Cloudflare Worker)

Máy chủ nhỏ cho trang `/tu-vi/lap-la-so/`: nhận đơn, tạo mã QR chuyển khoản 50.000đ, nhận báo tiền
về từ SePay, rồi nhờ Claude viết bài luận giải. API key không bao giờ nằm trong trình duyệt hay trong
repo, chỉ nằm trong phần "bí mật" của Cloudflare.

```
Khách bấm "Xem luận giải đầy đủ"  →  POST /orders           → mã đơn RTxxxxxx + mã QR
Khách chuyển khoản, nội dung RTxxxxxx
SePay thấy tiền vào               →  POST /sepay            → đơn chuyển sang "đã thanh toán"
Trang khách tự kiểm tra           →  GET  /orders/RTxxxxxx  → thấy đã thanh toán
Trang khách gọi viết bài          →  POST /orders/RTxxxxxx/write → Claude viết (1–3 phút), lưu lại 1 năm
```

## Chi phí

| Dịch vụ | Gói | Ghi chú |
|---|---|---|
| Cloudflare Workers + KV | Miễn phí | 100.000 lượt gọi/ngày, đủ dùng |
| Claude API (Claude Opus 5.5) | Trả theo dùng | Khoảng 0,15–0,25 USD (4.000–6.500đ) mỗi bài |
| SePay | Miễn phí 50 giao dịch/tháng | Nhiều hơn thì gói từ 120.000đ/tháng |

## Cài đặt lần đầu (khoảng 20 phút)

Cần máy tính có Node.js 20 trở lên.

### 1. Claude API key
1. Vào <https://console.anthropic.com>, tạo tài khoản, nạp tiền (Billing).
2. **Settings → Limits**: đặt hạn mức chi tiêu tháng (ví dụ 20 USD) để không bao giờ tốn quá mức.
3. **API Keys → Create Key**, đặt tên `rabbit-tarot-tu-vi`, sao chép key (chỉ hiện một lần).

### 2. Cloudflare
```bash
cd worker
npm install
npx wrangler login                          # mở trình duyệt để đăng nhập Cloudflare
npx wrangler kv namespace create ORDERS     # in ra một id
```
Mở `wrangler.toml`, dán id vừa in vào dòng `id = "..."`, và điền tài khoản nhận tiền:
`BANK_NAME` (tên ngắn như `MBBank`, `Vietcombank`, `ACB`, `TPBank`), `BANK_ACCOUNT`, `BANK_HOLDER`
(viết hoa không dấu).

Đặt các bí mật (mỗi lệnh sẽ hỏi bạn dán giá trị vào):
```bash
npx wrangler secret put ANTHROPIC_API_KEY   # key ở bước 1
npx wrangler secret put SEPAY_API_KEY       # tự đặt một chuỗi dài ngẫu nhiên, dùng lại ở bước 3
npx wrangler secret put ADMIN_KEY           # tự đặt, dùng khi cần mở đơn bằng tay
npx wrangler deploy                         # in ra địa chỉ https://rabbit-tarot-tu-vi.<tên>.workers.dev
```

### 3. SePay
1. Đăng ký <https://sepay.vn>, liên kết tài khoản ngân hàng nhận tiền (tài khoản cá nhân được).
2. **Cấu hình công ty → Cấu trúc mã thanh toán**: tiền tố `RT`, phần sau gồm 6 ký tự chữ và số.
3. **Tích hợp WebHooks → Thêm webhook**:
   - Sự kiện: *Có tiền vào*
   - Gọi đến URL: `https://rabbit-tarot-tu-vi.<tên>.workers.dev/sepay`
   - Kiểu chứng thực: *API Key*, dán đúng chuỗi `SEPAY_API_KEY` ở bước 2
   - Bỏ qua các giao dịch không có mã thanh toán: *Có*

### 4. Bật trên web
Trong `assets/site-config.js`, điền địa chỉ Worker:
```js
window.RT_TUVI_API = 'https://rabbit-tarot-tu-vi.<tên>.workers.dev';
```
Đẩy lên GitHub. Khi để trống, trang lập lá số chỉ có giải nghĩa cơ bản và nút đặt qua Zalo.

### 5. Thử một đơn thật
Lập lá số của chính bạn trên web, bấm "Xem luận giải đầy đủ", chuyển 50.000đ bằng QR. Trong vòng
một phút trang phải chuyển sang "Đang viết luận giải…" rồi hiện bài.

## Xử lý tình huống

- **Khách chuyển sai nội dung:** tìm mã đơn khách gửi qua Zalo (dạng `RTxxxxxx`) rồi mở bằng tay:
  ```bash
  curl -X POST https://rabbit-tarot-tu-vi.<tên>.workers.dev/admin/orders/RTxxxxxx/paid -H "X-Admin-Key: <ADMIN_KEY>"
  ```
  Trang của khách sẽ tự viết bài.
- **Khách chuyển thiếu:** số đã nhận được cộng dồn; chuyển thêm phần còn thiếu với cùng nội dung là đủ.
- **Bài viết lỗi:** trang hiện nút "Viết lại", khách bấm không mất thêm phí.
- **Xem nhật ký:** `npx wrangler tail`.

## Chạy thử trên máy

```bash
printf 'ANTHROPIC_API_KEY=sk-ant-...\nSEPAY_API_KEY=test\nADMIN_KEY=admin\n' > .dev.vars
npx wrangler dev --var ALLOWED_ORIGINS:http://localhost:8080
```

Lá số do `../tu-vi/assets/tu-vi-engine.js` tính, cùng một file với trang web. Lời dặn cho Claude nằm
trong `src/prompt.js`.
