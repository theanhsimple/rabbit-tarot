/* Rabbit Tarot — site switches.
   RT_BOOKING_OPEN = false hides the booking flow, booking lookup and every "Đặt lịch" call to action,
   and shows the Zalo reader picker in the booking section instead. Set to true when online booking launches. */
window.RT_BOOKING_OPEN = false;

/* Page content (readers, services, texts, images) lives in content/site.json and is edited at /admin. */

/* Tử Vi: địa chỉ máy chủ luận giải AI (Cloudflare Worker, xem worker/README.md), ví dụ
   "https://rabbit-tarot-tu-vi.<tên-tài-khoản>.workers.dev". Để trống thì trang lập lá số chỉ
   có giải nghĩa cơ bản và nút đặt luận giải qua Zalo. */
window.RT_TUVI_API = '';
