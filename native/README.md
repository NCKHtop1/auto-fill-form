# PandaStudy native Vercel application

Production: https://www.pandastudy.info.vn

## Working features

- Import public Google Forms by the /edit link without Apps Script.
- Preview and validate 50, 100 or another number of rows.
- Download question-by-question CSV. PREVIEW CSV DOES NOT SEND RESPONSES.
- Read a public Google Sheet's row count from a user-supplied Sheet link.
- Authorized QA step 6: send 1 test row into a duplicate Google Form, then the remaining validated rows. Stop on any ambiguous response, compare the count before/after and export a submission report.
- Read response counts through the connected public response Sheet when available. Ordinary sign-in does not request sensitive Google Forms API scopes; the Google Forms API does not provide a create-response method.

## Configure Google OAuth in Vercel

Configure Google Auth Platform and create an OAuth Client ID of type Web application. Production sign-in intentionally requests only `openid email profile`; published Google Forms are read through the respondent/public paths so ordinary login does not request sensitive Google Forms scopes.

Authorized JavaScript origin: https://www.pandastudy.info.vn

Authorized redirect URI: https://www.pandastudy.info.vn/api/auth/callback

Vercel project: ngochailuong/auto-fill-form. Root Directory: native.

Set these Vercel environment variables for Production (and Preview as needed):

- GOOGLE_CLIENT_ID: OAuth web client ID.
- GOOGLE_CLIENT_SECRET: OAuth client secret.
- APP_SESSION_SECRET: a random secret with at least 32 characters.
- PUBLIC_SITE_URL: https://www.pandastudy.info.vn
The existing Step 6 API checks Google sign-in, explicit consent and a supported public respondent Form. Legacy `PANDASTUDY_ADMIN_EMAILS`, `PANDASTUDY_TEST_FORM_IDS` and `ENABLE_QA_SUBMISSIONS` helpers are not called by the current submission route; they must not be mistaken for an enforced administrator boundary. Payment approval uses its separate verified `BILLING_ADMIN_EMAILS` role.

Enter secrets directly in Vercel Settings > Environment Variables. Do not paste secrets in chat or GitHub. Redeploy after updating environment variables. Production billing activation is always picked up through a fresh deployment so release flags and code stay in sync.

## Workflow

PandaStudy now requires Google sign-in before the main application shell is shown. The login wall is a UX boundary; all privileged APIs continue to enforce their own server-side authorization.

1. Sign in with Google.\n2. Upload Excel/CSV with data you are authorized to handle, or use a duplicate Form with synthetic QA data.
2. Import the Google Form link, map its questions to data.
3. Build the plan (4a), validate the data (4b).
4. Step 5 exports PREVIEW CSV only, not a Google submission.
5. Step 6 requires Google sign-in and consent: provide a link to the response Sheet, send 1 authorized test row, inspect the result, send the remaining rows, and download the submission report. Use a duplicate Form with synthetic data for testing.

Results distinguish page-confirmed, failed and unverified. Google Forms response creation via the public formResponse URL is unofficial and may change. There is no official Forms API response.create endpoint. Never assume a 200 HTTP status implies a response was recorded. There are no automatic retries after ambiguous results.

A difference in the public Sheet's count is evidence of a change to that Sheet, NOT proof that a particular submitted response is included if other users can submit concurrently.

Do not inject synthetic responses into a live study. Only test with a Form COPY, preserving genuine research responses. The user-provided live study Form and Sheet may be used for READ-ONLY verification.

## Quality checks

From the native directory run: npm test ; npm run check

CI browser tests include tests/qa_browser.py (mocked network, no real Google writes).

## Manual bank top-ups and usage credits

The new payment module is disabled by default and preserves the existing six-step flow. It adds a separate wallet modal and `/admin-topups.html`, a PostgreSQL ledger, durable email notifications, and server-side credit enforcement. The fixed price is 500 VND per credit. Approval only adds credits; it never resumes Form submission.

See [the billing deployment and UAT runbook](../qa/BILLING_RELEASE.md) for configuration, evidence, release gates and the incident procedure. Provision the real database before enabling `BILLING_ENABLED`. Email notification delivery is optional operational support; missing email configuration does not authorize or block bank approval, ledgering or credits. Apply the migration explicitly with `npm run migrate:billing`; application requests do not run migrations.

Merchant details, the approved QR URL and notification recipients are configured through the environment variables listed in `.env.example`; no real bank account or payment QR is included in this change. The QR asset must be served from the same origin as the application. Notification recipients and payment administrators are configured separately. Missing or invalid required configuration keeps purchases unavailable.

Use `BILLING_TOPUPS_PAUSED=true` to pause purchases after launch while keeping existing balances and approvals usable. Disabling billing enforcement after paid launch would restore the old free submission path and is not a financial rollback.

The GitHub workflow `billing-notifications.yml` retries the durable queue every five minutes after the repository variable `PANDASTUDY_BILLING_LIVE=true` and matching worker secret have been configured. Scheduled Actions may be delayed; an initial bounded delivery attempt happens during the payment report request and administrators can retry from their page.

`tests/billing_browser.py` exercises the wallet/admin UI with simulated APIs. `native/tests/billing-postgres.test.js` runs the real PostgreSQL concurrency gate when `BILLING_TEST_DATABASE_URL` points to an isolated UAT database. It creates and drops only its own random schema.

No Apps Script runtime. FinQuery is never modified.

## Data store, early-submit Google Form and Ebook uploads (December 2026)

- New navigation: #data (catalogue / paid dataset enquiry / custom data request) and #ebooks (ebook list/upload/admin moderation). Facebook community: https://www.facebook.com/groups/1999635177400102.
- New same-origin endpoint `/api/resources`, rewritten to the existing `api/billing.js?service=resources` to preserve the Vercel Hobby 12-function cap. It uses verified Google billingIdentity, role-scoped PostgreSQL writes and no separate API functions.
- Ebooks: PDF / EPUB, 12MB max, sequential 600KiB chunks, 3 new uploads per ordinary user/day, owner only until admin approval, download as attachment assembled client-side. No arbitrary direct external file links. Contributors confirm ownership and license. Uploaded files do not become public automatically. This release does not include antivirus scanning or automatic deletion.
- Paid datasets: only verified admins may upload; each has title, summary, size, method, classification (synthetic, licensed, public), price and rights statement. Buyers can submit an enquiry but cannot download paid files without separate fulfilment. No fabricated products seeded, no payment collection or credit debit; real inventory and price must be provided and approved by admin.
- Data request: 5 requests/day/account, stored with verified Google email; buyer views their request state in #data. An admin may mark a paid **buy** request as `fulfilled` only after separately confirming payment and licensing, enabling a signed-in buyer-specific download entitlement. No automatic payment or bank verification is implemented; free published samples are directly downloadable.
- `ps_resources`, `ps_resource_chunks`, `ps_resource_requests` are created transactionally at first resource API use under advisory lock, using existing `DATABASE_URL`; no additional database credentials are needed. Keep storage usage under review before encouraging high-volume uploads.
- Google Forms option 'Submit form' now resolves the selected page path for supported `FB_PUBLIC_LOAD_DATA_` negative submission sentinels. Only visited pages are validated and submitted; the app must re-check the form structure immediately before POST, require actual Google confirmation and must not retry unverified submissions. Other skipped-section branches are blocked. This is for owner-authorized QA only.
- CI regression: `node --test native/tests/early-submit.test.js` and PostgreSQL `native/tests/resource-postgres.test.js` plus `tests/resources_browser.py` simulate contributor/admin uploads and custom dataset enquiry without real customers/payments.


## Cập nhật Data/FAQ ngày 20/12/2026

- FAQ được gộp vào tab **Về PandaStudy**; liên kết #faq cũ vẫn cuộn đến phần hỏi đáp trong tab này. Tab Mua Data có viền xanh phát sáng nhẹ và chế độ giảm chuyển động.
- Bốn bộ dữ liệu thực hành gốc: SPSS hành vi mua sắm 180 dòng / 150.000đ; SPSS dịch vụ 260 dòng / 250.000đ; SmartPLS chấp nhận AI 320 dòng / 350.000đ; AMOS thương hiệu 450 dòng / 450.000đ.
- Các tệp CSV được sinh từ thuật toán dữ liệu mô phỏng tái lập (native/lib/curated-datasets.js). Chúng KHÔNG phải dữ liệu khảo sát thực tế, không đảm bảo chỉ số kiểm định tốt và không được dùng làm bằng chứng thu thập dữ liệu khoa học.
- Khi người dùng đã đăng nhập mở Gian hàng, ensureSchema() trong PostgreSQL seed bốn sản phẩm đã công bố một lần bằng khóa advisory và ps_curated_catalog, kèm nội dung tệp lưu trong ps_resource_chunks. Không thêm sản phẩm hoặc giao dịch giả của khách hàng.
- Giá mua là giá niêm yết cho bộ dữ liệu thực hành, không liên quan phiếu chạy Google Form. Khách gửi yêu cầu mua; quản trị viên tự đối chiếu thanh toán và quyền sử dụng, sau đó đánh dấu fulfilled. Chỉ tài khoản đã hoàn tất đơn mới tải được tệp.
- Bộ kiểm thử gồm native/tests/curated-datasets.test.js, tích hợp PostgreSQL trong native/tests/resource-postgres.test.js và UI browser trong tests/resources_browser.py.
