/**
 * Route phòng dùng chung — không biết game nào.
 * `/` trang chủ (đặt tên / tạo / vào phòng); `/{mã}` vào bàn game.
 * Alphabet mã khớp `net.js` / `index.html` / `404.html`.
 */
import { normalizeRoomCode } from "./net.js";

/** Mã phòng 5 ký tự từ pathname hiện tại (hoặc path truyền vào); không hợp lệ → `""`. */
export function roomCodeFromPath(pathname = window.location.pathname) {
  const parts = String(pathname).split("/").filter(Boolean);
  return normalizeRoomCode(parts.at(-1) || "");
}

/** Path trang chủ theo `<base href>` (luôn có `/` cuối). */
export function homePath() {
  const path = new URL(".", document.baseURI).pathname;
  return path.endsWith("/") ? path : `${path}/`;
}

/** Đang ở trang chủ (không có mã phòng hợp lệ trên URL). */
export function isHome() {
  return !roomCodeFromPath();
}

/** Đưa URL về `/{mã}` (pushState). Không đổi nếu đã đúng mã. */
export function enterRoomUrl(code) {
  const normalized = normalizeRoomCode(code);
  if (!normalized) return;
  if (roomCodeFromPath() === normalized) return;
  const path = new URL(normalized, document.baseURI).pathname;
  history.pushState({ room: normalized }, "", path);
}

/** Đưa URL về trang chủ (replaceState) nếu đang lệch. */
export function replaceHomeUrl() {
  const path = homePath();
  const here = window.location.pathname.endsWith("/")
    ? window.location.pathname
    : `${window.location.pathname}/`;
  if (here !== path) history.replaceState({ screen: "home" }, "", path);
}
