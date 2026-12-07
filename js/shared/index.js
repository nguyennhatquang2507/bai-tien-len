/**
 * Vỏ / lib dùng chung mọi game — import từ đây, không import file con trực tiếp từ ngoài.
 */
export {
  bindKeyboardSafeOverlays,
  chevronIcon,
  createRoomCluster,
  openPopup,
  setupShellNav,
  styleButton,
} from "./shell.js";

export {
  NAME_MAX_LENGTH,
  cleanId,
  cleanName,
  invalidNameMessage,
  isValidName,
  newPlayerId,
  readUser,
  setUserName,
  updateUser,
  userId,
  userName,
} from "./user.js";

export { createEntry } from "./entry.js";

export {
  ROOM_CODE_PATTERN,
  createRoomNet,
  isRoomCode,
  makeRoomCode,
  normalizeRoomCode,
} from "./net.js";

export {
  enterRoomUrl,
  homePath,
  isHome,
  replaceHomeUrl,
  roomCodeFromPath,
} from "./route.js";

export { describeNetError, isFresh, parseWire } from "./messages.js";
