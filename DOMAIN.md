# Domain — Bài Tiến Lên

Cập nhật lần cuối: 2026-12-06.

Đây là bản đang chạy, và là domain của cả project. Sửa code mà đổi cách chơi thì sửa file này cùng lúc. Không ghi việc chưa làm trong file này.

Nguyên tắc cao nhất, không được quên: không viết unit test. Người dùng tự commit và tự push. Người viết code không chạy `git add`, `git commit`, hay `git push`. Việc chưa rõ thì hỏi lại, không tự ý quyết định.

Bản chơi chạy trên trình duyệt. HTML, CSS, JavaScript thuần, không framework, không bước build. Không tài khoản. Không chip, không tiền. GitHub Pages phục vụ thư mục gốc nhánh `main`.

### Vỏ

Vỏ dùng chung nằm trong repo này: `css/shell.css`, `css/home.css`, thư mục `js/shared/` (`index.js` export một chỗ: shell, user, entry, net, route, messages), và khối `.shell` trong `index.html` / `404.html` (header + `#app` body + footer). Game sau copy các phần đó sang repo riêng; mỗi game khóa một bản, sửa vỏ game mới không đổi game cũ. File game chỉ `import … from "./shared/index.js"`, không import file con trong `shared/` trực tiếp. `js/core.js` là cấu hình riêng từng game (tên, `peerPrefix`, …), không nhét vào shared.

Mọi màn có header và footer. Header ghi **BÀI TIẾN LÊN** cùng font UI chung, chữ vàng gold neon. Hai bên tiêu đề có bốn chất bài neon: trái ♠ ♥, phải ♦ ♣. Bên trái header có một nút **square white**: ở trang chủ là hình ngôi nhà, bấm chưa chuyển trang. Ở địa chỉ phòng `/{mã}` nút đổi thành mũi tên back; bấm thì hiện popup **Thoát phòng?** với **Ở lại** và **Thoát**. Bấm **Thoát** thì rời phòng về trang chủ. Footer ghi **© 2026 Made with ❤️ by nguyennhatquang2507.**

**Vibe UI:** giống **bài cào** — nền tối, chữ/viền **neon phát sáng**, không đổi palette hay kiểu nút riêng cho tiến lên. Toàn bộ màn (trang chủ, popup cấu hình luật, bàn chơi, lịch sử) dùng chung `css/shell.css` và `styleButton`: nền nút đen, viền + glow theo tone. Không thêm màu neon ngoài bốn tone đã có.

UI (header, nút, mã phòng…) font **Noto Sans**. Rank trên lá bài (**3–10, J, Q, K, A, 2**) dùng **Playfair Display** — chữ J có chân xuống và móc; chất ♠♥♦♣ vẫn Noto Sans. Nút dùng `styleButton` từ `js/shared/`. Màu class tiếng Anh: **white**, **green**, **red**, **yellow**. Hình: **square** hoặc **wide**. Nút mặc định nền đen, viền neon theo màu. Nút mã phòng là **wide yellow**, chiều ngang cố định, ghi **Mã phòng:** rồi đúng mã. Bấm vào thì nút mờ, hiện **Đã copy**, không bấm được, sau 2 giây trở lại đúng mã. Không có nút **Copy link**.

Popup có ô nhập nằm cao hơn giữa màn hình. Khi bàn phím điện thoại mở, popup neo theo `visualViewport` để không bị che.

### Vào phòng

- Trang chủ không có dòng giới thiệu phía trên form. Form vào phòng nằm trong `js/shared/entry.js`: ô tên, checkbox **Đã có phòng** ngay dưới ô tên, rồi một nút full chiều ngang **Tạo phòng**. Chưa nhập tên thì nút không bấm được. Tick **Đã có phòng** thì hiện thêm ô **Mã phòng**, và nút đổi thành **Vào phòng**. **Vào phòng** chưa bấm được cho đến khi tên hợp lệ và mã đúng 5 ký tự hợp lệ. Bỏ tick thì ẩn ô mã và nút trở lại **Tạo phòng**. Trạng thái checkbox nhớ trong `sessionStorage` key `game-has-room` (đóng tab thì mất; cùng origin mọi game dùng chung). Trang chủ không bắt popup nhập tên.
- Hồ sơ user chung: `js/shared/user.js`, `localStorage` key `game-user` (object JSON; `id` máy bền và `name`). Validate trong user module. Cùng origin GitHub Pages thì các game đọc chung hồ sơ này. Lần sau ô tên đã có sẵn. Tên từ 1 đến 30 ký tự; ô nhập không cho gõ quá 30. Trùng tên vẫn vào được.
- Địa chỉ phòng là `/{mã}`, ví dụ `/abcde` (`js/shared/route.js`). Không dùng `?phong=`.
- PeerJS qua `js/shared/net.js`. Prefix peer id nằm trong `js/core.js`: `peerPrefix: "bai-tien-len-"` → peer id `bai-tien-len-{mã}`. Người chơi chỉ thấy và nhập mã 5 ký tự.
- Bấm **Tạo phòng** (đã có tên hợp lệ) thì hiện popup **Cấu hình luật** trước khi mở phòng. Tiêu đề **Cấu hình luật**; năm dòng luật ngắn một hàng, mỗi dòng một **toggle** bật/tắt (mặc định bật hết), các toggle thẳng một cột bên phải. Chỉ còn nút **Tạo phòng** (green wide); bấm ra ngoài overlay thì hủy, ở lại trang chủ. Chỉ chủ phòng cấu hình lúc tạo; khách vào phòng nhận đúng bộ luật đã chọn.

### Luật

Biến thể **tiến lên miền Nam**. 2 đến 4 người. Một bộ 52 lá.

**Thứ tự số (thấp → cao):** 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K, A, 2. **2** cao nhất.

**Thứ tự chất (thấp → cao):** ♠ (bích) < ♣ (chuồn) < ♦ (rô) < ♥ (cơ). So hai lá cùng số thì so chất.

**Tổ hợp luôn được đánh** (không nằm trong cấu hình):
- **Lẻ** — một lá
- **Đôi** — hai lá cùng số
- **Sảnh** — từ ba lá số liên tiếp trở lên, không gồm **2**; mỗi số một lá
- **Ba lá** (xám) — ba lá cùng số
- **Tứ quý** — bốn lá cùng số

Trong một vòng (kể cả chuỗi **chặt liên tục**), người sau phải đánh **cùng loại tổ hợp** và **cao hơn** bài đang trên bàn (so lá cao nhất của tổ hợp: số trước, rồi chất), hoặc **bỏ** (pass). **Ai đã bỏ thì hết lượt cho đến hết vòng** — dù người khác còn chặt tiếp cũng không được đi lại; chỉ khi vòng kết thúc và có **vòng mới** thì mới được đánh tiếp. Cả bàn bỏ hết trừ người vừa đánh (hoặc không còn ai chưa bỏ để đáp) thì người đó được **vòng mới** (đánh tổ hợp bất kỳ hợp lệ). Vòng mới không được bỏ.

**Hết bài / hưởng sái:** người **đánh hết bài** vẫn để nước trên bàn; người kế (chiều kim đồng hồ, còn bài) phải **chặt hoặc bỏ**. Chỉ khi **cả bàn bỏ hết** (không ai chặt được nước đó) thì mới **hưởng sái**: người kế còn bài theo chiều kim đồng hồ (sau người vừa về) được **vòng mới**. Không hưởng sái ngay lúc vừa hết bài.

**Chia bài**
- Mỗi người trong ván nhận đúng **13 lá** (tối đa cố định), dù phòng 2, 3 hay 4 người.
- Xào rồi chia **lần lượt từng lá** theo chỗ ngồi (chiều kim đồng hồ), **13 vòng**. 2 người dùng 26 lá, 3 người 39 lá, 4 người cả 52 lá. Lá còn lại trong bộ (nếu có) không chia, không dùng trong ván.

**Ai đi trước**
- Ván đầu tiên trong phòng: người cầm **lá mở đầu** đi trước. Lá mở đầu là lá **thấp nhất đang được chia** theo thứ tự số rồi chất (3♠ → 3♣ → 3♦ → 3♥ → 4♠ → …). Nước đầu **luôn** phải gồm đúng lá mở đầu đó. Không cấu hình tắt.
- Các ván sau: người **thắng ván trước** (hạng nhất) đi trước, đánh tổ hợp bất kỳ hợp lệ.
- Chiều đánh: **theo chiều kim đồng hồ**.

**Xếp hạng và điểm** (mỗi ván, cộng vào **Thắng** trong phòng — đóng phòng thì mất). Xếp theo thứ tự hết bài. Điểm đếm **từ hạng chót**:
- Hạng chót: **+0**; mỗi bậc cao hơn chót thêm **+1**.
- Ví dụ: **2 người** → nhất +1, chót +0. **3 người** → nhất +2, nhì +1, chót +0. **4 người** → nhất +3, nhì +2, ba +1, chót +0.

### Luật đặc biệt (cấu hình phòng)

Khi tạo phòng, popup cho chủ phòng **bật/tắt** từng mục. Bộ luật gắn với phòng đến khi đóng phòng. Mặc định **bật hết**.

1. Cho phép đánh **đôi thông** (chuỗi đôi số liên tiếp; không gồm đôi **2** trong chuỗi).
2. **3 đôi thông** chặt **đôi heo** (đôi 2).
3. **4 đôi thông** chặt **ba heo** (ba lá 2) và chặt **tứ quý**.
4. **Tứ quý** chặt heo lẻ (một lá 2) và **đôi heo**.
5. Cho phép **chặt heo** (bật thì các mục 2–4 có hiệu lực chặt heo / liên quan; tắt thì không chặt heo dù mục 2–4 vẫn bật).

### Cách chơi

1. Tạo phòng → popup cấu hình luật → gửi link hoặc mã; hoặc tick **Đã có phòng** → nhập mã → **Vào phòng**.
2. 2–4 người. Mọi người **Sẵn sàng**; chủ phòng **Chia bài** khi mọi người sẵn sàng và đủ ít nhất 2 người.
3. Mỗi người 13 lá; chia lần lượt từng lá, 13 vòng. Chia xong mỗi máy thấy mặt bài của mình.
4. Ván đầu: người có lá mở đầu đi trước; nước đầu gồm lá đó. Ván sau: người thắng đi trước. Chiều kim đồng hồ.
5. Chạm lá để chọn; **Đánh** hoặc **Bỏ**. Đã bỏ trong vòng chặt thì chờ vòng mới mới được đi lại. Hết vòng (cả bàn bỏ) thì người vừa ăn vòng được vòng mới; nếu người đó đã hết bài thì **hưởng sái** sang người kế còn bài.
6. **Hết bài** → xếp hạng ngay, nhưng nước cuối vẫn để người sau chặt/bỏ; cả bàn bỏ mới hưởng sái vòng mới. Điểm từ chót +0 lên từng bậc +1.
7. **Sẵn sàng** rồi chủ **Chia bài** cho ván mới.

### Giao diện bàn

Layout tương đối quanh người cầm máy (xoay theo **số chỗ cố định 1–4**, mình luôn dưới):

```
        [chỗ đối diện]
[trái]     [nước]     [phải]
        [mình + tay bài]
```

Chỗ tăng 1 (1→2→3→4→1) theo **chiều kim đồng hồ**, hiện bên **trái** người cầm máy; giảm 1 hiện bên **phải**. Nếu A thấy B bên trái thì B thấy A bên phải.

- Tối đa **4 chỗ**. Người mới ngồi chỗ trống số nhỏ nhất (1→4). Chỗ là thứ tự chia và chiều kim đồng hồ.
- Ô người: tên giữa; chủ có vương miện vàng neon góc trái; tên máy mình sáng trắng neon. Đang tới lượt: viền **vàng** neon. Sẵn sàng (chờ): viền **trắng** neon. Hạng (trừ bét): **tím** / **xanh dương** / **xanh lá** neon theo bậc — 4 người đủ 3 màu; 3 người bỏ tím; 2 người chỉ xanh lá. Bình thường: viền đen mỏng.
- Ô người đang ván: hiện **số lá còn** (không mặt bài). Lúc chia, ô vừa nhận lá flash vàng nhẹ. Vừa **Bỏ**: nhãn **Bỏ**. Hết bài: nhãn hạng (**Nhất** / **Nhì** / **Ba** / **Bét**).
- Giữa bàn: tổ hợp nước vừa đánh bằng lá **rất nhỏ**. Vòng mới thì xóa nước trên giữa (chữ **Vòng mới**). Lúc **xào/chia**: bàn chung **không** hiện bộ bài; tay riêng hiện **từng lá** theo đúng thứ tự vừa chia (ngẫu nhiên, chưa xếp). Hết chia mới tự xếp tay bài từ nhỏ đến lớn. **Bấm giữa bàn** mở popup **Các nước đi**: nước gần nhất trên cùng; gồm cả nước **Đánh** (số thứ tự, tên, lá **to** dễ nhìn) và nước **Bỏ** (số thứ tự, tên · Bỏ). Khi vòng mới, danh sách có **đường ngang** neon tách chuỗi chặt trước đó.
- Tay mình: lá to hơn một chút, **viền đen**, lưới **2 hàng × tối đa 7 lá/hàng**. Chạm chọn/bỏ chọn — lá chọn **viền trắng neon nhẹ**. Không **Xem bài** / **Lật bài**.
- Nút dưới: **Đánh** (green) bật khi đúng lượt và bộ chọn hợp lệ; **Bỏ** (white) bật khi đúng lượt và không phải vòng mới. Ngoài lượt: nút tắt, vẫn chọn lá được. Lúc chờ: **Sẵn sàng** / **Chia bài** (chủ) như bài cào; sau kết quả khóa **Sẵn sàng** ~2 giây.
- Hàng mã phòng: **Đổi chỗ** (chủ, lúc chờ) · **Lịch sử** · **Mã phòng**. Chủ **×** mời ra + chặn vào lại (giống bài cào). Bấm ô → popup tên, **Thắng: N**, luật phòng tóm tắt (lúc chờ) hoặc hạng/điểm ván (lúc kết).
- **Lịch sử**: ván mới nhất trên; dòng số ván + tên theo hạng. Bấm dòng → chi tiết; nút bộ bài xem snapshot thứ tự chia. Không popup chiến thắng full màn.
- Không drag-and-drop, không gợi ý nước hộ, không chat, không timer, không hiện mặt bài đối thủ.

### Bàn và mạng

Chủ phòng giữ bộ bài. Xào Fisher–Yates + `crypto.getRandomValues`. Bộ đã xào khóa AES-GCM trong `sessionStorage` (key `bai-tien-len-deck`). Khóa chỉ trong bộ nhớ tab. Máy khách nhận 13 lá của mình sau khi chia xong (`your-cards`). Đánh / bỏ chỉ gửi ý định; chủ phòng kiểm tra rồi công bố snapshot phòng.

WebRTC hình sao qua PeerJS (`0.peerjs.com`). STUN: năm máy Google và `stun.cloudflare.com`. Tối đa 4 người. Tắt tab chủ phòng là phòng mất. Ai rớt mạng giữa ván thì hủy ván, không cộng điểm.

Tin: `join`, `seats`, `ready`, `shuffle`, `deal`, `your-cards`, `play`, `pass`, `result`, `replay`, `cancel`, `kick` / `error`.

### File

Không build. `index.html` mở qua `./play.sh`, không mở thẳng file. PeerJS tải từ CDN.

```
bai-tien-len/
├── index.html
├── 404.html
├── play.sh
├── css/
│   ├── shell.css
│   ├── base.css
│   ├── home.css
│   ├── table.css
│   └── card.css
└── js/
    ├── shared/
    │   ├── index.js
    │   ├── shell.js
    │   ├── user.js
    │   ├── entry.js
    │   ├── net.js
    │   ├── route.js
    │   └── messages.js
    ├── main.js
    ├── core.js
    ├── rules.js
    ├── cards.js
    ├── round.js
    ├── deck-box.js
    ├── visible.js
    ├── host.js
    ├── guest.js
    ├── view-home.js
    ├── view-config.js
    └── view-table.js
```

Chơi thử: `./play.sh` → http://127.0.0.1:8765/

### Git

Repo https://github.com/nguyennhatquang2507/bai-tien-len.git. Người viết code không tự commit, không tự push. Không viết unit test. Việc chưa rõ thì hỏi lại, không tự ý quyết định.

### Cố ý không làm

Chip, tài khoản, camera, micro, gọi tiếng, gọi video, manifest, service worker, khóa giao hoán, ảnh lá bài có bản quyền. Drag-and-drop lá, gợi ý nước tự động, chat, timer đếm ngược.
