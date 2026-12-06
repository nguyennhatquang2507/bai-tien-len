import { invalidNameMessage } from "./user.js";

export function isFresh(lastSeq, message) {
  return typeof message?.seq === "number" && message.seq > lastSeq;
}

export function parseWire(raw) {
  try {
    const message = typeof raw === "string" ? JSON.parse(raw) : raw;
    return message && typeof message === "object" ? message : null;
  } catch {
    return null;
  }
}

export function describeNetError(error) {
  const type = error?.type || error?.message || "";
  if (type === "peer-unavailable") return "Không thấy phòng này. Kiểm tra lại mã.";
  if (type === "unavailable-id") return "Mã phòng vừa bị trùng. Thử tạo lại.";
  if (type === "network" || type === "server-error" || type === "socket-error") {
    return "Không nối được máy bắt tay. Kiểm tra mạng rồi thử lại.";
  }
  if (type === "timeout") return "Hết thời gian chờ kết nối. Thử lại.";
  if (type === "full") return "Phòng đã đầy.";
  if (type === "banned") return "Bạn đã bị mời ra khỏi phòng này.";
  if (type === "removed") return "Bạn đã được mời ra khỏi phòng.";
  if (type === "name") return invalidNameMessage();
  if (type === "browser") return "Trình duyệt này không nối được WebRTC.";
  return "Không vào được phòng. Thử lại.";
}
