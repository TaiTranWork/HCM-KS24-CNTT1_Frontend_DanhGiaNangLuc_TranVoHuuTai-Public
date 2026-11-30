# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 02
- **Họ tên:**
- **Lớp:**
- **Link repository:**
- **Hệ điều hành (Windows/macOS):**
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):**
- **Phiên bản Node.js (gõ `node -v`):**

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục booknest_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [x] 4.1.1. Bố cục trang
- [x] 4.1.2. Bảng sản phẩm
- [x] 4.1.3. Định dạng dữ liệu
- [x] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục booknest_admin.

- [x] 4.2.1. Tải danh sách
- [x] 4.2.2. Form thêm sản phẩm
- [x] 4.2.3. Gửi form
- [x] 4.2.4. Sửa sản phẩm
- [x] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [x] 4.3.1. Tìm kiếm và lọc
- [x] 4.3.2. Phân trang
- [x] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Chạy API bằng npm run api:cham, trang danh sách dùng hook src/ai/useProductSearch_ai.js.
2. Mở /products, chờ danh sách tải xong.
3. Gõ "tieu" vào ô tìm kiếm, chờ khoảng 1 giây (request q=tieu đã gửi, server trả sau 2,5 giây).
4. Trước khi request "tieu" trả về, xoá và gõ "kham", chờ khoảng 3 giây.
```

Kết quả hiển thị:

```text
Ô tìm kiếm là "kham". Lúc đầu danh sách hiện đúng 4 sản phẩm "Khám phá vũ trụ…",
nhưng khoảng 2 giây sau bị thay bằng 8 sản phẩm "Tiểu thuyết…" (kết quả của từ khoá "tieu").
```

Kết quả đúng:

```text
Danh sách giữ nguyên 4 sản phẩm khớp từ khoá "kham" (Khám phá vũ trụ, Plus, Mini, Pro).
```

#### b) Vì sao hook hiển thị sai

`useEffect` của hook không có hàm cleanup để huỷ hoặc bỏ qua request cũ khi tham số đổi. Khi mạng chậm, các response về không theo thứ tự gửi: "kham" (0,1 giây) về trước, "tieu" (2,5 giây) về sau. Response nào về sau sẽ gọi `setData` ghi đè, nên danh sách không khớp với từ khoá mới nhất.

#### c) Hook đã sửa

> Chấm trực tiếp trên file src/hooks/useProductSearch.js và trang danh sách.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |

### Lần 1
#### Câu lệnh chính gửi cho AI 
Yêu cầu
4.3. Tìm kiếm, lọc và phân trang
Pha 2 – Mức AI: AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).
API có 120 sản phẩm. Mọi thay đổi ở mục này vẫn giữ các trạng thái đang tải, lỗi, rỗng
của Mục 4.2.1.
4.3.1. Tìm kiếm và lọc
Ô search-input
tìm theo tên hoặc SKU (tham số q). Chỉ gọi API khi người dùng
ngừng gõ 500 ms: gõ liền "tieu" chỉ gửi một request.
Ô category-filter
(danh mục lấy từ API, thêm lựa chọn "Tất cả") và ô
status filter
(Tất cả, Đang phát hành, Ngừng phát hành) lọc danh sách.
Đổi từ khoá hoặc bộ lọc thì quay về trang 1.
4.3.2. Phân trang
8 sản phẩm mỗi trang; tổng số trang tính từ
total page-current hiển thị dạng "2 / 15". Nút page-prev bị khoá ở trang 1, nút page next bị khoá ở trang cuối.
4.3.3. Đồng bộ URL
Từ khoá, bộ lọc và trang hiện tại nằm trên URL, ví dụ /products?
q=truyen&category=comic&status=active&page=2.
Mở thẳng một URL như trên, hoặc bấm Back/Forward của trình duyệt: ô tìm kiếm,
ô lọc, số trang và danh sách hiển thị đúng theo URL.

Thực hiện triển khai yêu cầu trên, tuyệt đối không tự suy diễn phải hỏi lại tôi trước khi đưa ra quyết định. Thực hiện từng mục một không triển khai hết một lần

Có thể tạo mới thêm dữ liệu để test nhưng tuyệt đối không chỉnh sửa  các file đã command đầu dòng "không sửa"

Điều kiệu hoàn thành:
-Các chức năng được yêu cầu thực hiện đúng theo mô tả
-Các trường hợp phải được test qua ít nhất một lần. Nếu phát hiện lỗi không vượt qua được test tiến hành kiểm tra đưa ra lý do và tiến hành khắc phục
#### Đoạn mã hoặc ý AI đưa ra
Mục 4.3.1 đã xong và đã kiểm chứng
Ô tìm kiếm chỉ gọi API sau khi ngừng gõ 500 ms; gõ liền "tieu" chỉ gửi một request. Hai ô lọc danh mục và trạng thái hoạt động, đổi từ khoá hay bộ lọc đều quay về trang 1, và các trạng thái đang tải / lỗi / rỗng của 4.2.1 vẫn giữ nguyên. Mình làm theo đúng 8 quyết định bạn đã chốt.

Các file thay đổi:

src/hooks/useProductSearch.js (mới): hook gọi API danh sách. Khi tham số đổi, request cũ bị huỷ bằng AbortController, nên kết quả cũ về muộn không thể ghi đè danh sách mới. File AI ở src/ai/ không bị đụng tới.
src/components/ProductFilters.jsx (mới): ô tìm kiếm và 2 ô lọc, gắn đúng các data-testid mà đề yêu cầu.
src/pages/Product.jsx:
URL là nơi lưu trạng thái duy nhất (dùng useSearchParams).
Ô input có state riêng, chỉ đẩy lên URL sau 500 ms.
Từ khoá được trim; nếu chỉ toàn khoảng trắng thì không gửi q.
Đổi từ khoá hoặc bộ lọc thì xoá page khỏi URL, tức là về trang 1.
src/App.css: thêm style cho thanh lọc, có xử lý cho điện thoại.
Có thể hình dung custom hook giống một service class trong Java, gói logic gọi API để trang chỉ việc dùng lại. AbortController thì tương tự Future.cancel(true).

Kết quả kiểm thử:

tests/search-filter.test.jsx: 16/16 đạt, dùng API giả lập. Test bao gồm đếm số request khi gõ "tieu", trim khoảng trắng, các lựa chọn của ô lọc, về trang 1, đủ 3 trạng thái tải / lỗi / rỗng, và huỷ request cũ.
Mình cố ý phá code (tắt debounce, bỏ abort) để thử: 3 test fail đúng như mong đợi, nên test không đạt giả. Sau đó đã khôi phục code.
tests/e2e-mock-server.test.jsx: 3/3 đạt khi chạy với mock server thật. Log server xác nhận gõ "tieu" chỉ có 1 request. Ở chế độ cham, request "tieu" có aborted: true và danh sách hiển thị đúng kết quả của "kham".
Lúc đầu test chế độ chậm bị fail. Nguyên nhân nằm ở chính test chứ không phải ứng dụng: act(() => sleep(3000)) giữ lại các cập nhật React cho tới khi act kết thúc, nên request "kham" bị gửi trễ. Mình đã sửa bằng cách chờ theo từng đoạn ngắn 50 ms.
Test này mặc định được bỏ qua. Muốn chạy: $env:API_ADMIN='1'; npm run api, sau đó $env:E2E='1'; npx vitest run tests/e2e-mock-server.test.jsx.
3 test tự kiểm tra trong tu_kiem_tra vẫn đạt, vite build thành công.
Lưu ý:

Mình chưa mở app trên trình duyệt thật. UI được kiểm tra trong jsdom kèm server thật.
Lệnh build tạo ra thư mục dist/. Thư mục này đã có trong .gitignore, mình để nguyên, không xoá.
Mình chưa commit và chưa điền nhật ký AI (4.3.5) trong bai_lam.md.
Hiện mỗi lần đổi bộ lọc sẽ thêm một mục vào lịch sử trình duyệt. Việc đổi sang ghi đè mục hiện tại hay giữ như vậy ảnh hưởng tới nút Back, nên mình sẽ hỏi bạn ở 4.3.3.
Mình dừng ở đây đúng như yêu cầu làm từng mục. Khi bạn muốn làm tiếp 4.3.2 (Phân trang), mình sẽ hỏi bạn các quyết định của mục đó trước khi bắt tay vào làm, ví dụ:

Khi total = 0 thì hiển thị "1 / 1" hay ẩn thanh phân trang.
Xoá hết sản phẩm ở trang cuối thì có lùi về trang trước không.

#### Quyết định
**Giữ** hook `src/hooks/useProductSearch.js` (AbortController), debounce 500 ms, lưu q/category/status/page trên URL. **Loại bỏ** đề xuất hiển thị 2 câu rỗng khác nhau, giữ một câu "Chưa có sản phẩm nào.".
#### Lý do 
- AbortController huỷ hẳn request cũ, tránh kết quả "tieu" về muộn ghi đè danh sách mới.
- Đưa state lên URL ngay từ đầu để 4.3.3 không phải viết lại.
- Một câu rỗng là đủ cho đề, không cần thêm logic.
#### Bằng chứng kiểm chứng
- `tests/search-filter.test.jsx`: 16/16 đạt. Cố ý tắt debounce và bỏ abort thì 3 test fail.
- `tests/e2e-mock-server.test.jsx` với mock server thật: gõ "tieu" chỉ có 1 request trong `/__admin/log`. Ở chế độ `api:cham`, request "tieu" có `aborted: true`, danh sách hiển thị đúng kết quả "kham".



### Lần 2
#### Câu lệnh chính gửi cho AI 
tiếp tục làm 4.3.2, vẫn đảm bảo điều kiện hoàn thành như ở request trước
#### Đoạn mã hoặc ý AI đưa ra
Mục 4.3.2 đã xong và đã kiểm chứng
Mỗi trang 8 sản phẩm, số trang tính từ total và hiển thị dạng "2 / 15". Nút Trước bị khoá ở trang 1, nút Sau bị khoá ở trang cuối. Mình làm theo 4 quyết định bạn đã chốt.

Thay đổi:

src/components/Pagination.jsx (mới): nút "Trước", ô page-current và nút "Sau".
src/pages/Product.jsx:
Số trang = Math.ceil(total / 8), tối thiểu là 1.
Thanh phân trang ẩn khi đang tải lần đầu, khi lỗi và khi danh sách rỗng.
Khi đang tải trang mới, thanh vẫn hiện số trang sắp tới và khoá cả 2 nút.
Bấm Trước/Sau chỉ đổi page trên URL và giữ nguyên từ khoá, bộ lọc. Trang 1 thì URL không có page.
Sau khi xoá thành công thì tải lại trang hiện tại. Nếu vừa xoá sản phẩm duy nhất của một trang lớn hơn 1 thì lùi về trang trước.
src/hooks/useProductSearch.js: bỏ removeLocal vì không còn xoá cục bộ nữa. total giữ giá trị của lần tải thành công gần nhất để thanh phân trang không bị nhảy.
src/App.css: thêm style cho thanh phân trang.
Kết quả kiểm thử:

tests/pagination.test.jsx: 22/22 đạt. Test bao gồm:
Làm tròn lên: total 8 → 1 trang, 9 → 2, 17 → 3.
Khoá nút ở trang đầu và trang cuối.
Chuyển trang mà vẫn giữ bộ lọc.
Ẩn hoặc hiện thanh phân trang trong từng trạng thái.
Khoá nút khi đang tải.
4 trường hợp xoá.
Mình cố ý phá code bằng 3 lỗi (floor thay ceil, bỏ khoá nút khi đang tải, bỏ bước lùi trang sau khi xoá). 7 test fail như mong đợi, sau đó đã khôi phục code.
tests/e2e-pagination.test.jsx: 3/3 đạt khi chạy với mock server thật:
Bấm Sau 14 lần từ "1 / 15" tới "15 / 15", nút Sau bị khoá.
Lọc comic cho ra 3 trang.
Xoá sản phẩm duy nhất của trang 2 thì lùi về "1 / 1".
E2E của 4.3.1 chạy lại vẫn đạt 3/3. tu_kiem_tra đạt 3/3, vite build thành công.
Trong lần chạy toàn bộ, 6 test E2E hiện là "skipped" vì chúng cần server và chỉ chạy khi đặt E2E=1. Mình đã chạy riêng chúng và cả 6 đều đạt.
Vẫn chưa thử trên trình duyệt thật, chưa commit.
Khi bạn muốn làm tiếp 4.3.3 (Đồng bộ URL), mình sẽ hỏi trước các điểm sau:

Đổi bộ lọc hoặc trang thì thêm mục mới vào lịch sử trình duyệt hay ghi đè mục hiện tại. Lựa chọn này quyết định nút Back hoạt động thế nào.
URL có giá trị sai như page=-3, page=999, status=abc hay danh mục không tồn tại thì xử lý ra sao.
Ô tìm kiếm có lấy lại từ khoá từ URL khi bấm Back/Forward không. Hiện tại ô lọc và số trang đã tự đúng theo URL, nhưng ô tìm kiếm thì chưa.
#### Quyết định
**Giữ** component `Pagination.jsx` và cách tính `Math.ceil(total / 8)`. **Sửa** hành vi xoá của 4.2.5: bỏ xoá cục bộ (`removeLocal`), đổi sang tải lại trang hiện tại, và lùi một trang nếu vừa xoá sản phẩm cuối cùng của trang đó.
#### Lý do 
- Nếu xoá cục bộ thì trang chỉ còn 7 sản phẩm, `total` có thể sai, và có thể còn lại một trang trống.
- Khoá 2 nút khi đang tải để tránh bấm liên tục.
#### Bằng chứng kiểm chứng
- `tests/pagination.test.jsx`: 22/22 đạt. Cố ý đổi `ceil` thành `floor`, bỏ khoá nút và bỏ bước lùi trang thì 7 test fail.
- `tests/e2e-pagination.test.jsx` với mock server thật: đi từ "1 / 15" tới "15 / 15" thì nút Sau bị khoá. Xoá sản phẩm duy nhất của trang 2 thì về "1 / 1".

### Lần 3
#### Câu lệnh chính gửi cho AI 
tiếp tục làm 4.3.3
#### Đoạn mã hoặc ý AI đưa ra
Trong `src/pages/Product.jsx`:
- Chuẩn hoá giá trị đọc từ URL và xoá giá trị sai bằng `setSearchParams(next, { replace: true })`: `page` sai (-3, 0, abc, 1.5) → trang 1; `status=abc`, `category=xyz` (kiểm tra sau khi tải xong danh mục), `q` chỉ có khoảng trắng → bỏ.
- `page=999` → sau khi có `total` thì chuyển về trang cuối (replace), hiện "Đang tải..." trong lúc chuyển.
- Back/Forward: khi `q` trên URL đổi thì ô tìm kiếm lấy lại theo URL (so sánh sau khi trim).
#### Quyết định
**Giữ** cả 3 ý. Đổi bộ lọc/trang dùng push; sửa URL sai dùng replace.
#### Lý do 
- Push để Back quay lại đúng từng bước lọc/trang.
- Replace để URL hỏng không nằm lại trong lịch sử.
- Chuẩn hoá giúp ô lọc, số trang và URL luôn khớp nhau.
#### Bằng chứng kiểm chứng
- `tests/url-sync.test.jsx`: 20/20 đạt (mở thẳng URL mẫu, Back/Forward 3 bước, `page` sai, `page=999`, bộ lọc sai). Cố ý bỏ từng phần (đồng bộ ô tìm kiếm, chuẩn hoá URL, chuyển trang cuối, replace) thì test fail.
- `tests/e2e-url-sync.test.jsx` với `BrowserRouter` và `window.history.back()/go()` trên mock server thật: 6/6 đạt, cả khi bật `StrictMode`.
- Test cũ `pagination.test.jsx` fail 1 ca vì dữ liệu giả có danh sách danh mục rỗng nên `category=novel` bị coi là sai. Đây là lỗi dữ liệu test, đã sửa dữ liệu giả.

### Lần 4
#### Câu lệnh chính gửi cho AI 
làm 4.3.4: dùng hook `src/ai/useProductSearch_ai.js` với `npm run api:cham` tìm thao tác làm danh sách hiển thị sai, giải thích và viết hook đã sửa
#### Đoạn mã hoặc ý AI đưa ra
- Test `tests/e2e-ai-hook-race.test.jsx`: chạy trang danh sách thật với mock server chế độ `cham`, dùng `vi.mock` để thay hook bằng bản AI rồi bằng bản đã sửa. Không sửa mã trang.
- Giải thích: hook AI không có cleanup trong `useEffect`, response nào về sau sẽ ghi đè.
- Hook đã sửa `src/hooks/useProductSearch.js` (dùng `AbortController`) cùng test `tests/useProductSearch.test.js`.
#### Quyết định
**Giữ** hook đã sửa và cách tái hiện lỗi bằng test.
#### Lý do 
- Test tái hiện lỗi chạy lại được nhiều lần và cho ra cùng kết quả, không phụ thuộc thao tác tay.
- Huỷ request bằng `AbortController` tốt hơn cờ `ignore` vì request cũ bị huỷ hẳn, server thấy `aborted`.
#### Bằng chứng kiểm chứng
- Với hook AI: ô tìm kiếm là "kham" nhưng danh sách cuối cùng là 8 sản phẩm "Tiểu thuyết…"; server ghi request "tieu" có `aborted: false`.
- Với hook đã sửa: danh sách giữ 4 sản phẩm "Khám phá vũ trụ…"; request "tieu" có `aborted: true`.
- `tests/useProductSearch.test.js`: 6/6 đạt. Cố ý bỏ `controller.abort()` thì 4 test fail.

## Ghi chú (không tính điểm)

(Trường hợp biên em đã xử lý và cách xử lý, ví dụ từ khoá chỉ có khoảng trắng, page=-3, page=999 – xoá dòng này)
