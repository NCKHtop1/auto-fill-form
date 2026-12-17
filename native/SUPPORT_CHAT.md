# PandaStudy — Live chat với quản trị viên

Bổ sung hệ thống hỗ trợ vào **native web** đang được triển khai cho www.pandastudy.info.vn.

## Trải nghiệm người dùng
- Widget nổi góc phải, hiển thị online xanh chỉ khi quản trị viên Google \`trangnguyen11850@gmail.com\` đã đăng nhập và có heartbeat còn hiệu lực (~85 giây). Khi offline vẫn nhận và lưu tin.
- Tab **Câu hỏi phổ biến**: 11 chủ đề Google Forms, Excel, mapping, Likert, kiểm thử, nạp lượt và nghiên cứu, với hướng dẫn chi tiết tức thì. Đây là câu trả lời dựng sẵn, không phải người thật/AI trả lời.
- Tab **Chat quản trị viên**: gửi tin nhắn cho quản trị viên, xem lịch sử, cập nhật tự động ~25 giây, phân trang tin cũ, giao diện điện thoại.
- Với tài khoản quản trị viên, tab Chat biến thành **Hộp thư quản trị**: danh sách hội thoại, đếm chưa đọc, xem nội dung và trả lời.

## Bảo mật
- Xác thực Google OAuth phía máy chủ bằng \`billingIdentity\`; quyền quản trị được gán theo **email đã xác minh**, không dựa trên email do giao diện gửi.
- PostgreSQL lưu riêng mỗi cuộc hội thoại theo Google \`sub\`. Người dùng thường không thể chọn ID của người khác.
- Có giới hạn độ dài 3.000 ký tự, rate limit 12 tin/phút/người (60 tin/phút quản trị), kiểm tra Origin, HTML được hiển thị dạng text.
- Nội dung chat **được lưu trên máy chủ**. Không nhập mật khẩu, OTP hoặc thông tin khảo sát nhạy cảm. Phải bổ sung nội dung chat vào chính sách quyền riêng tư trước khi phát hành rộng rãi.

## Triển khai
1. Giữ Vercel project **auto-fill-form**, Root Directory \`native\`; không sử dụng project \`finquery-web\`.
2. Sử dụng \`DATABASE_URL\` PostgreSQL có quyền tạo bảng/index. Chạy migration \`native/migrations/003_support_chat.sql\` trước khi bật sản phẩm (API cũng tự bảo đảm schema theo cơ chế khóa giao dịch).
3. Giữ cấu hình Google OAuth hiện có và \`APP_SESSION_SECRET\` trong Vercel. Không cần tạo tài khoản quản trị riêng hoặc thêm quyền Google mới.
4. Triển khai commit lên Vercel production, kiểm tra OAuth admin, trạng thái online/offline, người dùng thường gửi tin, admin phản hồi, giới hạn quyền, di động và độ trễ polling.
5. Nếu GitHub Actions triển khai thất bại: kiểm tra quyền truy cập Vercel project và **VERCEL_TOKEN** trong GitHub repository secrets; không sao chép token vào chat. Workflow trước đây đã lỗi do thiếu biến này.

## Kiểm tra
\`\`\`bash
cd native
npm ci
npm test
npm run check
\`\`\`

**Lưu ý:** websocket chưa có; cập nhật bằng polling 25 giây, hiệu quả với lượng khách truy cập nhỏ. Với nhiều người dùng đồng thời cần cân nhắc realtime broker hoặc Supabase Realtime và chống spam bằng IP/rate limit phân tán.

## Vercel Hobby deployment

The existing site already has 12 serverless functions. To avoid a paid plan upgrade, `/api/support-chat` is a **rewrite** in `native/vercel.json` to `/api/billing?service=support`. The billing function delegates the marked request to `native/lib/support-chat-http.js` and preserves the original `/api/support-chat` public endpoint, method, auth and message protocol. Do not recreate `native/api/support-chat.js`: that would exceed the 12-function Hobby limit. The Node test enforces the entrypoint count, rewrite and delegated HTTP behavior.

## PandaStudy v4 – two admins, private attachments and AI guidance

- Verified Google admins: `trangnguyen11850@gmail.com` and `bennten008@gmail.com` (second account also has billing/blog admin privileges). The original configured BILLING_ADMIN_EMAILS values are preserved.
- User chat supports paste screenshot (Ctrl+V), drag/drop and choosing up to two safe files, max 1,250,000 bytes each (to fit Vercel request limits). Accepted: PNG/JPG/WebP/GIF, PDF, XLS/XLSX/XLSM/ODS, CSV/TSV/JSON/TXT/LOG/MD/XML/YAML/IPYNB, DOC/DOCX/PPTX, SAV/DTA and code/script data text files. No executables/SVG/HTML. Files are stored privately in PostgreSQL; only the owner and the verified admins may fetch them.
- Normal **Gửi**: human support only. **✨ Hỏi AI**: send to admin then call Google Gemini Developer API or Groq API directly to analyze available screenshots, PDFs and sample previews. Save AI responses as separate `ai` role with a clear label. Never claim unsupported binary files were parsed. AI cannot change a users Google Form or payment status.
- Server rate limits: max 12 human messages/min, 25 files and 15 MB per user per 24h; AI 4 requests per 10min, 24 per user per 24h, single reply per source message.
- Deploy existing Vercel project `auto-fill-form`, folder `native`. Use its existing 12-function Hobby rewrite `/api/support-chat -> /api/billing?service=support`. `native/migrations/004_support_ai_attachments.sql` is additive and backend cold-start ensureSchema also performs this migration.
- AI is configured via GEMINI_API_KEY (Gemini 3.5 Flash-Lite) or GROQ_API_KEY (Groq GPT-OSS 20B), server side. AI Gateway is not used. Images/PDFs require Gemini; Groq is text only. Details below.
- Update privacy notice before release; validate mobile, Google auth, admin review, binary ownership, and the AI labeled response. Do not upload sensitive production data in tests.

## PandaStudy V5: Direct API integration (17 December 2026)

1. Create a Gemini Developer API key at https://aistudio.google.com/api-keys (free tier availability depends on the account) or a Groq key at https://console.groq.com/keys.
2. In Vercel project ngochailuong/auto-fill-form → Settings → Environment Variables, add **GEMINI_API_KEY** OR **GROQ_API_KEY** as a sensitive secret for Production. Never put keys into browser JS, GitHub or a chat message.
3. Redeploy the current main branch to Production after saving the environment secret.
4. Gemini uses https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent and x-goog-api-key. Image/PDF inputs are inlineData. Groq uses https://api.groq.com/openai/v1/chat/completions, model openai/gpt-oss-20b, and supports text only.
5. If both keys exist Gemini is preferred. Set PANDA_AI_PROVIDER=groq to explicitly use Groq only. Never automatically transmit user uploads to a different provider.
6. Signed-in user must test a real Hỏi AI request after setup. Until then, production is code-deployed but no real AI response can be guaranteed.
7. Human-only Gửi works regardless of AI provider configuration. Gemini free-tier input may be used to improve Google products. Remind users to remove sensitive information before asking AI.
8. No new NPM SDK packages were introduced; direct REST calls use Node's fetch; existing 12-function Hobby limit and PostgreSQL permission checks are preserved.
