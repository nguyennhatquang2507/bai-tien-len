---
name: vo-game-shell
description: >-
  Builds or adjusts the shared vanilla HTML/CSS/JS game shell for this project:
  header/footer, neon buttons via styleButton, room-code cluster, keyboard-safe
  popups, js/shared/ (user, entry, net, route, shell, messages + index.js barrel),
  per-game core.js (peerPrefix), home guide, and copying the shell into a new
  game repo. Use when changing shell UI, shared modules, core.js peerPrefix,
  view-home.js guide, play.sh, cloning/scaffolding a new WebRTC game on GitHub
  Pages. Not for tiến lên dealing, combinations, or turn play — those go in DOMAIN.md then game core.
---

# Vỏ game shell

## Khi nào dùng

- Sửa header, footer, nút neon, nút mã phòng, popup, thoát phòng
- Sửa module trong `js/shared/` (user, entry, net, route, shell, messages)
- Sửa hướng dẫn trang chủ riêng game (`view-home.js`)
- Thêm nút/màn hình theo đúng vỏ hiện tại
- Copy / clone vỏ sang game mới cùng kiểu WebRTC + GitHub Pages

Không dùng skill này để đổi luật tiến lên (tổ hợp, lượt đánh, chặt) — đọc `DOMAIN.md`.

## Nguyên tắc

1. Đọc `DOMAIN.md` trước. Sửa xong mà đổi thứ người chơi thấy thì cập nhật `DOMAIN.md` cùng lượt.
2. Không React, không build, không unit test, không tự commit/push.
3. Việc chưa rõ thì hỏi lại.
4. File ngoài `js/shared/` chỉ `import … from "./shared/index.js"` — không import `shared/user.js` (v.v.) trực tiếp.

## Clone game mới — checklist bắt buộc

Khi user bảo clone / tạo game mới từ bài cào (hoặc copy vỏ):

1. **Header + footer dùng chung** — copy nguyên `.shell-header` và `.shell-footer`. Game mới **chỉ khác body** (`#app`: trang chủ, bàn, luật). Đổi chữ tiêu đề header; footer © giữ nguyên. Game bài giữ ♠ ♥ ♦ ♣; game khác có thể bỏ chất.
2. **Luôn copy nguyên thư mục `js/shared/`** — gồm `index.js`, shell, user, entry, net, route, messages. Không nhét prefix/tên game vào shared.
3. Giữ nguyên `localStorage` key **`game-user`**, `sessionStorage` key **`game-has-room`**, và field `id` / `name`.
4. **Tạo `js/core.js` riêng game** — `GAME.id` / `title` / `peerPrefix`, rồi `roomNet = createRoomNet({ peerPrefix })` import từ `./shared/index.js`.
5. Copy thêm: `css/shell.css`, `css/home.css`, khối `.shell` trong HTML.
6. Game mới import API dùng chung chỉ từ `./shared/index.js`; `roomNet` từ `core.js`.
7. Không viết lại shared “cho gọn” — cùng origin thì cùng hồ sơ và checkbox **Đã có phòng**.
8. `view-home.js` của game mới: gọi `createEntry`, rồi tự viết (hoặc bỏ) block **Cách chơi** / **Luật**.

## File vỏ

| File | Việc |
|------|------|
| `css/shell.css` | Font, palette `:root`, nút, header/footer, overlay bàn phím |
| `css/home.css` | Layout form vào phòng và `home-guide` |
| `js/shared/index.js` | **Barrel bắt buộc.** Re-export toàn bộ API shared |
| `js/shared/shell.js` | `styleButton`, `chevronIcon`, `createRoomCluster`, `setupShellNav`, `bindKeyboardSafeOverlays` |
| `js/shared/user.js` | Hồ sơ chung key `game-user` |
| `js/shared/entry.js` | Form tên / **Đã có phòng** / Tạo·Vào phòng; key `game-has-room` |
| `js/shared/net.js` | Mã phòng + `createRoomNet({ peerPrefix })` |
| `js/shared/route.js` | URL `/` trang chủ, `/{mã}` vào bàn |
| `js/shared/messages.js` | `parseWire`, `isFresh`, `describeNetError` |
| `js/core.js` | **Riêng từng game.** `GAME` + `roomNet` |
| `js/view-home.js` | Ghép `createEntry` + hướng dẫn riêng game |
| `index.html` / `404.html` | Khối `.shell`: header + footer dùng chung, `#app` body riêng |

## User (`js/shared/user.js`)

- Object JSON key `game-user`: `id` (máy bền), `name`, …
- `userId()`; tin `join` gửi `device: userId()`. `newPlayerId()` cho chỗ ngồi.
- Tên: 1–`NAME_MAX_LENGTH` ký tự.
- Game gọi API qua `./shared/index.js`, không `setItem` hồ sơ riêng.

## Entry (`js/shared/entry.js`)

- `createEntry(options)` trả về `section.home`; game tự thêm guide.
- Checkbox **Đã có phòng**: `sessionStorage` key **`game-has-room`**.

## Trang chủ

- Không popup bắt tên trên `/`.
- Form (entry): ô tên → checkbox **Đã có phòng** → nút full ngang **Tạo phòng** / **Vào phòng**.
- Busy: **Đang tạo phòng...** / **Đang vào phòng...**.
- `/{mã}`: về trang chủ, điền mã (+ tên nếu có); đủ thì vào phòng; thiếu tên → lỗi dưới ô tên **Tên không được để trống.** Không popup bắt tên.
- Guide trong `view-home.js` — nội dung riêng game.

## Nút

```js
import { styleButton, chevronIcon } from "./shared/index.js";

styleButton(button, { tone: "green", shape: "wide" });
button.innerHTML = chevronIcon("left");
```

- Header nhà/back: `square` + `white` qua `setupShellNav`
- Mã phòng: `createRoomCluster(code)` → `wide` + `yellow`

## Net + route + core

- Shared `net` / `route`: không hard-code tên game.
- `core.js`: `GAME.peerPrefix` + `roomNet`. Tiến lên: `bai-tien-len-` → `bai-tien-len-abcde`.
- Clone: copy `js/shared/` nguyên; đổi `peerPrefix` trong `core.js`.

## Popup và bàn phím

`openPopup({ title, body, onClose, sheetClass, mount, allowOutsideClose })` — khung popup dùng chung (title + body + × + bấm ngoài). Export từ `./shared/index.js`.

`bindKeyboardSafeOverlays()` — gọi một lần lúc boot trong `main.js`.

## Chơi thử

```bash
./play.sh
```

## Kiểm tra nhanh

- Trang chủ `/`: không popup tên; tick **Đã có phòng** nhớ `game-has-room`
- `/{mã}`: có tên → vào phòng; chưa tên → trang chủ + mã sẵn + lỗi tên trống
- Import game chỉ từ `./shared/index.js`
- Tên lưu `game-user`
