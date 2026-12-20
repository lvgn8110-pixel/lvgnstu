# LvgnStu — hướng dẫn tự cài (miễn phí hoàn toàn)

Sau khi làm xong, LvgnStu:
- chạy online ở link riêng của bạn: `https://TEN-GITHUB.github.io/lvgnstu/`;
- tách khỏi tài khoản Claude;
- dùng chung dữ liệu giữa điện thoại và máy tính (đăng nhập bằng Gmail của bạn);
- tự kiểm tra lịch thi SAT, HSA mỗi tuần.

**Cần có:** 1 Gmail, 1 tài khoản GitHub (tạo mới, miễn phí), 1 máy tính để cài lần đầu. Mất khoảng 30–45 phút.

**Ba dịch vụ dùng đến, đều miễn phí:**

| Dịch vụ | Dùng để |
|---|---|
| GitHub | Lưu code, chạy web (GitHub Pages), tự kiểm tra lịch thi hằng tuần (GitHub Actions) |
| Firebase (của Google) | Đăng nhập bằng Gmail, lưu dữ liệu của bạn |
| Google AI Studio | Khoá Gemini miễn phí để đọc lịch thi trên trang chính thức |

Trong hướng dẫn, `TEN-GITHUB` là tên tài khoản GitHub của bạn, còn `ban@gmail.com` là Gmail của bạn.

---

## Bước 1 — Đưa code lên GitHub

1. Vào **github.com** và bấm **Sign up** để tạo tài khoản. Xác nhận email.
2. Bấm dấu **+** ở góc trên bên phải, chọn **New repository**.
   - **Repository name:** `lvgnstu`
   - Chọn **Public**. GitHub Pages miễn phí chỉ chạy với kho Public. Kho chỉ chứa code, dữ liệu của bạn nằm ở Firebase nên vẫn riêng tư.
   - Bấm **Create repository**.
3. Trong trang kho vừa tạo, bấm link **uploading an existing file** (hoặc **Add file → Upload files**).
   - Giải nén file zip, mở thư mục `LvgnStu`.
   - Chọn **tất cả** những gì bên trong (index.html, các file .js, .json, các thư mục `katex`, `scripts`, `cai-dat`…) rồi kéo thả vào trang GitHub.
   - Bấm **Commit changes**.
   - ⚠️ `index.html` phải nằm ngay ngoài cùng của kho, **không** nằm trong một thư mục con tên `LvgnStu`.
4. Tạo file chạy tự động. Thư mục `.github` là thư mục ẩn nên thường không tải lên được bằng cách kéo thả, phải tạo tay:
   - Bấm **Add file → Create new file**.
   - Ô tên file gõ đúng: `.github/workflows/update-exams.yml`. Gõ dấu `/` thì GitHub tự tạo thư mục.
   - Trên máy, mở file `cai-dat/update-exams.yml` bằng Notepad, copy **toàn bộ**, dán vào ô nội dung.
   - Bấm **Commit changes**.
   - Nếu sau bước 3 kho đã có sẵn thư mục `.github` thì bỏ qua bước này.

## Bước 2 — Bật web (GitHub Pages)

1. Trong kho, vào **Settings → Pages**.
2. Mục **Build and deployment → Source** chọn **Deploy from a branch**. Mục **Branch** chọn **main** và **/(root)**, rồi bấm **Save**.
3. Đợi 1–2 phút rồi tải lại trang. Khi thấy dòng *Your site is live at https://TEN-GITHUB.github.io/lvgnstu/* là web đã chạy.

Mở thử link: thấy màn hình mật khẩu là đúng. Lúc này chưa có Firebase nên dữ liệu chỉ lưu tạm trên trình duyệt. Làm tiếp bước 3 để đồng bộ.

## Bước 3 — Firebase: đăng nhập và lưu dữ liệu

1. Vào **console.firebase.google.com** và đăng nhập bằng Gmail.
   - Bấm **Create a project** (Tạo dự án), đặt tên `lvgnstu`.
   - Google Analytics: tắt đi.
   - Bấm **Create**.
2. Bật đăng nhập Google:
   - Menu trái chọn **Build → Authentication**, bấm **Get started**.
   - Vào tab **Sign-in method**, chọn **Google**, bật **Enable**, chọn email hỗ trợ, bấm **Save**.
3. Cho phép web của bạn đăng nhập:
   - Vẫn trong Authentication, vào tab **Settings → Authorized domains**, bấm **Add domain**.
   - Gõ `TEN-GITHUB.github.io` (không có `https://`, không có `/lvgnstu`) rồi bấm **Add**.
4. Tạo kho dữ liệu:
   - Chọn **Build → Firestore Database**, bấm **Create database**.
   - **Location:** chọn `asia-southeast1 (Singapore)`.
   - Chọn **Start in production mode**, bấm **Create**.
5. Khoá dữ liệu để chỉ mình bạn đọc và ghi được:
   - Vào tab **Rules** của Firestore, xoá hết nội dung đang có.
   - Mở file `firestore.rules`, copy toàn bộ, dán vào.
   - Sửa `DIEN_email_cua_ban@gmail.com` thành Gmail của bạn, viết **thường** toàn bộ.
   - Bấm **Publish**.
6. Lấy cấu hình web:
   - Bấm bánh răng ⚙ → **Project settings → General**, kéo xuống **Your apps**, bấm biểu tượng web `</>`.
   - **App nickname:** `lvgnstu`. **Không** tích Firebase Hosting. Bấm **Register app**.
   - Trang hiện ra một đoạn `const firebaseConfig = { apiKey: "...", authDomain: "...", ... }`. Giữ trang này mở.
7. Dán cấu hình vào web:
   - Trên GitHub, mở file **config.js** trong kho, bấm biểu tượng bút chì ✏️ (Edit).
   - Thay từng chỗ `DIEN_...` bằng giá trị tương ứng trong `firebaseConfig`: `apiKey`, `authDomain`, `projectId`, `appId`. Ô `storageBucket` và `messagingSenderId` thì dán luôn.
   - Dòng `allowEmail` thay bằng Gmail của bạn, phải giống email ở bước 5.
   - Bấm **Commit changes**. Khoảng 1–2 phút sau web tự cập nhật.

> `apiKey` của Firebase cho web được phép để công khai, đây là thiết kế của Firebase. Dữ liệu được bảo vệ bằng luật ở bước 5: chỉ khi đăng nhập đúng Gmail của bạn mới đọc hoặc ghi được.

## Bước 4 — Gemini: tự đọc lịch thi mỗi tuần

1. Vào **aistudio.google.com** và đăng nhập bằng Gmail.
   - Bấm **Get API key → Create API key**, copy khoá.
   - Giữ khoá bí mật. **Không** dán khoá vào bất kỳ file nào trong kho.
2. Cất khoá vào GitHub:
   - Trong kho, vào **Settings → Secrets and variables → Actions**, bấm **New repository secret**.
   - **Name:** `GEMINI_API_KEY`. **Secret:** dán khoá vào.
   - Bấm **Add secret**.
3. Cho phép phần chạy tự động lưu lại file lịch thi:
   - Vào **Settings → Actions → General**, kéo xuống **Workflow permissions**.
   - Chọn **Read and write permissions**, bấm **Save**.
4. Chạy thử một lần:
   - Mở tab **Actions**. Nếu GitHub hỏi thì bấm **I understand my workflows, go ahead and enable them**.
   - Chọn **Cập nhật lịch thi**, bấm **Run workflow**, rồi **Run workflow** lần nữa.
   - Khoảng 1 phút sau: hiện ✅ là xong. Hiện ❌ nghĩa là có trang lịch thi chưa đọc được. Khi đó web **giữ nguyên lịch cũ** và ghi "chưa kiểm tra được" ở trang Lịch thi, và GitHub sẽ gửi email báo cho bạn.

Từ đó, cứ mỗi sáng thứ Hai nó tự chạy.

## Bước 5 — Dùng trên máy tính và điện thoại

- Mở `https://TEN-GITHUB.github.io/lvgnstu/`.
  - Lần đầu trên mỗi máy, bấm **Đăng nhập bằng Google** và chọn đúng Gmail đã điền ở bước 3.
  - Sau đó nhập mật khẩu LvgnStu, mật khẩu này giữ như cũ.
- Trên điện thoại, mở link bằng Chrome hoặc Safari, đăng nhập **cùng Gmail** là thấy cùng dữ liệu. Có thể đưa ra màn hình chính cho tiện:
  - Chrome: bấm **⋮ → Thêm vào màn hình chính**.
  - Safari: bấm nút **Chia sẻ → Thêm vào MH chính**.
- Quên mật khẩu: ở màn hình khoá, bấm **Quên mật khẩu? Xác minh bằng Google**, rồi đặt mật khẩu mới trong Cài đặt.

**Gặp lỗi khi đăng nhập:**
- *"Trình duyệt chặn cửa sổ đăng nhập":* cho phép popup với trang này rồi bấm lại.
- *"Tên miền trang này chưa được thêm vào Firebase":* làm lại bước 3.3.
- *"Tài khoản … không được phép":* bạn chọn nhầm Gmail, hoặc `allowEmail` trong config.js chưa đúng.
- *Đăng nhập được nhưng không lưu được:* kiểm tra lại email trong Rules ở bước 3.5.

## Bước 6 — Dọn dẹp bên Claude

Khi web mới đã chạy ổn trên cả máy tính và điện thoại, bạn có thể nhờ Claude xoá trang LvgnStu cũ, rồi xoá đoạn chat.

---

## Bước 7 — Bật Google Calendar (không bắt buộc)

Làm 1 lần, khoảng 10–15 phút. Dự án Firebase `lvgnstu` cũng là một dự án Google Cloud, nên làm hết trong đó.

1. Vào **console.cloud.google.com**, đăng nhập Gmail của bạn. Ở thanh trên cùng, bấm ô chọn dự án và chọn **lvgnstu**.
2. **Bật Calendar API:** ô tìm kiếm trên cùng → gõ `Google Calendar API` → bấm vào kết quả → **Enable** (Bật).
3. **Màn hình xin quyền:** menu ☰ → **APIs & Services** → **OAuth consent screen** (có thể hiện tên là *Google Auth Platform*).
   - Nếu Google hỏi cấu hình: chọn **External**, điền tên app `LvgnStu`, email của bạn, rồi **Save**.
   - Mục **Audience**: nếu trạng thái là **Testing**, bấm **Add users** và thêm `ban@gmail.com` (Gmail bạn dùng LvgnStu).
   - Mục **Data access** → **Add or remove scopes** → dán 3 dòng sau vào ô *Manually add scopes* → **Add to table** → **Update** → **Save**:
     ```
     https://www.googleapis.com/auth/calendar.app.created
     https://www.googleapis.com/auth/calendar.events.readonly
     https://www.googleapis.com/auth/calendar.calendarlist.readonly
     ```
4. **Lấy Client ID:** menu ☰ → **APIs & Services** → **Credentials**. Trong mục *OAuth 2.0 Client IDs* bấm vào **Web client (auto created by Google Service)**.
   - Ở **Authorized JavaScript origins** bấm **+ Add URI**, dán `https://TEN-GITHUB.github.io` (không có `/lvgnstu`, không có dấu `/` cuối) → **Save**.
   - Copy dòng **Client ID** (dạng `123456-abc….apps.googleusercontent.com`).
5. Trên GitHub, mở `config.js` → bấm ✏️ → thay `DIEN_CLIENT_ID.apps.googleusercontent.com` bằng Client ID vừa copy (giữ dấu ngoặc kép) → **Commit changes**.
6. Đợi 1–2 phút, mở LvgnStu → **Nai's** → **Google Calendar** → **Kết nối Google Calendar** → chọn Gmail → tick **tất cả** các ô quyền → **Continue**.
   - Nếu Google báo *“Google hasn't verified this app”*: bấm **Advanced** → **Go to lvgnstu (unsafe)**. Đây là app của chính bạn nên an toàn.

LvgnStu tạo một lịch riêng tên **LvgnStu** trên Google Calendar và đưa vào đó lịch Nai's (lặp lại mỗi tuần) và lịch thi học kì. Lịch chính của bạn chỉ được **đọc** để hiện trong Nai's. Mỗi lần kết nối dùng được khoảng 1 giờ; hết giờ thì trong Nai's hiện nút **Kết nối lại**, bấm một cái là xong.

## Giới hạn miễn phí (dư dùng cho 1 người)

- **Firestore:** 1 GiB dữ liệu, 50.000 lượt đọc và 20.000 lượt ghi mỗi ngày.
- **Tài liệu:** mỗi tệp tối đa 15 MB, lưu chung trong 1 GiB của Firestore. Không dùng Cloud Storage vì gói miễn phí của Firebase không có Cloud Storage.
- **GitHub Pages và GitHub Actions:** miễn phí với kho Public.
- **Gemini:** khoá miễn phí. Mỗi tuần chỉ dùng vài lượt.

## Sau này muốn sửa

- **Lịch thi:**
  - SAT và HSA tự cập nhật.
  - Thi tốt nghiệp THPT được Bộ công bố bằng công văn, không có trang lịch cố định. Vì vậy mỗi năm bạn tự sửa file `exams.json` trên GitHub (bấm bút chì), hoặc thêm kỳ thi ở trang **Lịch thi** của web.
- **Giao diện, tính năng:**
  - Sửa file trên GitHub (bút chì → Commit changes), web tự cập nhật sau 1–2 phút.
  - Có thể gửi file cần sửa cho một AI bản free nhờ sửa, rồi dán bản mới vào.
- **Sao lưu:** thỉnh thoảng vào **Cài đặt → Tải file sao lưu** để cất một bản trên máy.

## So với bản trên Claude

Bản này **không có** phần Claude tự điền nghĩa từ vựng. Mọi phần khác giữ nguyên.

Kho là Public nên ai cũng xem được **code**, nhưng không xem được **dữ liệu**. Dữ liệu chỉ mở được khi đăng nhập đúng Gmail của bạn. Màn hình mật khẩu là lớp khoá thêm, phòng khi dùng chung máy.
