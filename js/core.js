/**
 * Core bài tiến lên — cấu hình riêng game. Nối vào thư viện dùng chung (shared).
 * Clone game mới: copy file này, đổi id / title / peerPrefix; không sửa shared/.
 */
import { createRoomNet } from "./shared/index.js";

export const GAME = {
  id: "bai-tien-len",
  title: "BÀI TIẾN LÊN",
  peerPrefix: "bai-tien-len-",
};

export const roomNet = createRoomNet({ peerPrefix: GAME.peerPrefix });
