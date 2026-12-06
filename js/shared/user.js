/**
 * Hồ sơ user dùng chung mọi game trên cùng origin GitHub Pages.
 * Key localStorage: `game-user` (object: `id`, `name`, …).
 *
 * Khi clone / tạo game mới: BẮT BUỘC copy nguyên thư mục `js/shared/` (gồm user.js),
 * giữ nguyên key `game-user` và API (`userId`, `userName`, `setUserName`, …).
 * Không đổi tên key, không tách id ra key khác — để các game đọc cùng một hồ sơ.
 * File game chỉ import từ `./shared/index.js`, không import file con shared trực tiếp.
 */
export const NAME_MAX_LENGTH = 30;

const USER_KEY = "game-user";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function blank() {
  return {};
}

function readRaw() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { ...parsed };
      }
    }
  } catch {
    // Trình duyệt có thể chặn bộ nhớ hoặc JSON hỏng.
  }
  return null;
}

function writeRaw(user) {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Trình duyệt có thể chặn bộ nhớ. Hồ sơ vẫn dùng được trong lượt này.
  }
}

/** Chuẩn hóa id máy (UUID). Hợp lệ thì trả về; không thì `""`. */
export function cleanId(raw) {
  if (typeof raw !== "string") return "";
  const id = raw.trim().toLowerCase();
  return UUID_RE.test(id) ? id : "";
}

/** Id chỗ ngồi trong một lượt vào phòng (mỗi lần vào tạo mới). */
export function newPlayerId() {
  return crypto.randomUUID();
}

/** Chuẩn hóa và kiểm tra tên. Hợp lệ thì trả về tên; không thì `null`. */
export function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFC").trim().replace(/\s+/g, " ");
  const length = [...name].length;
  if (length < 1 || length > NAME_MAX_LENGTH) return null;
  return name;
}

export function isValidName(raw) {
  return cleanName(raw) !== null;
}

export function invalidNameMessage() {
  return `Tên cần từ 1 đến ${NAME_MAX_LENGTH} ký tự.`;
}

function withUserId(user) {
  const next = { ...user };
  if (typeof next.name === "string") next.name = cleanName(next.name) || "";
  const id = cleanId(next.id);
  if (id) {
    next.id = id;
    return { user: next, wrote: false };
  }
  next.id = crypto.randomUUID();
  writeRaw(next);
  return { user: next, wrote: true };
}

/** Hồ sơ user chung trên cùng origin (key `game-user`: `id`, `name`, …). */
export function readUser() {
  return withUserId(readRaw() || blank()).user;
}

/** Gộp field vào hồ sơ rồi lưu. Truyền `null`/`""` để xóa một field chuỗi (không xóa `id`). */
export function updateUser(patch) {
  const user = readUser();
  for (const [key, value] of Object.entries(patch || {})) {
    if (key === "id") continue;
    if (value === null || value === "") delete user[key];
    else user[key] = value;
  }
  writeRaw(user);
  return { ...user };
}

export function userName() {
  const name = readUser().name;
  return typeof name === "string" ? name : "";
}

export function setUserName(raw) {
  const name = cleanName(raw) || "";
  updateUser({ name });
  return name;
}

/** Id máy bền trong hồ sơ user (cấm vào lại / dùng chung các game). */
export function userId() {
  return readUser().id;
}
