# Royal Battle

بازی استراتژی سه‌بعدی قبیله‌ای (Three.js) روی Cloudflare Workers + Durable Objects.

## راه‌اندازی (بدون هیچ دستورِ دستی)
1. این پوشه را در یک ریپوی GitHub بریزید.
2. Cloudflare Dashboard ← Workers & Pages ← Create ← Import a repository ← همین ریپو.
3. Deploy را بزنید (دستور deploy پیش‌فرض: `npx wrangler deploy`). تمام.

## ادمین
آدرس `/admin` — رمز پیش‌فرض `admin123`.
بعد از اولین دیپلوی: Worker ← Settings ← Variables and Secrets ← Secret با نام `ADMIN_PASSWORD` بسازید.

## بخش‌ها
- `/` شهر آنلاین (سه‌بعدی): ساخت، ارتقا، جابه‌جایی ساختمان، حمله با موشک به شهر بازیکنان دیگر.
- `/solo.html` نبرد تک‌نفره با ربات (آسان/متوسط/سخت): تصرف خاک، پایگاه‌سازی، موشک‌اندازی.
