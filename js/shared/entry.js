/**
 * Form vào phòng / đặt tên — shared mọi game.
 * Checkbox Đã có phòng: sessionStorage key `game-has-room` (cùng origin).
 */
import { isRoomCode } from "./net.js";
import { isValidName, NAME_MAX_LENGTH } from "./user.js";

const HAS_ROOM_KEY = "game-has-room";

function readHasRoom() {
  try {
    return sessionStorage.getItem(HAS_ROOM_KEY) === "1";
  } catch {
    return false;
  }
}

function writeHasRoom(on) {
  try {
    if (on) sessionStorage.setItem(HAS_ROOM_KEY, "1");
    else sessionStorage.removeItem(HAS_ROOM_KEY);
  } catch {
    // Tab chặn storage thì bỏ qua.
  }
}

function field(labelText, input) {
  const label = document.createElement("label");
  label.textContent = labelText;
  label.append(input);
  return label;
}

/**
 * Tạo section.home với form (và popup xin tên nếu cần).
 * Game tự thêm hướng dẫn rồi gắn vào root.
 */
export function createEntry({
  error,
  busy,
  name,
  code,
  requireName,
  nameButton,
  onName,
  onRemember,
  onCreate,
  onJoin,
}) {
  const screen = document.createElement("section");
  screen.className = "home";

  const nameInput = document.createElement("input");
  nameInput.value = name || "";
  nameInput.maxLength = NAME_MAX_LENGTH;
  nameInput.autocomplete = "nickname";
  nameInput.placeholder = "Tên của bạn";

  const namePanel = document.createElement("form");
  namePanel.className = "panel";
  namePanel.append(field("Tên", nameInput));

  if (requireName) {
    const popup = document.createElement("div");
    popup.className = "overlay";
    const popupForm = document.createElement("form");
    popupForm.className = "sheet";
    const asked = document.createElement("input");
    asked.value = name || "";
    asked.maxLength = NAME_MAX_LENGTH;
    asked.autocomplete = "nickname";
    asked.placeholder = "Tên của bạn";
    const save = document.createElement("button");
    save.type = "submit";
    save.textContent = nameButton || "Xong";
    popupForm.append(field("Tên", asked), save);
    if (error) {
      const note = document.createElement("p");
      note.className = "home-error";
      note.textContent = error;
      popupForm.append(note);
    }
    const syncAsked = () => {
      save.disabled = !isValidName(asked.value);
    };
    asked.addEventListener("input", syncAsked);
    syncAsked();
    popupForm.addEventListener("click", (event) => event.stopPropagation());
    popupForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!save.disabled) onName(asked.value);
    });
    popup.append(popupForm);
    screen.append(popup);
    namePanel.inert = true;
  }

  if (!requireName) {
    let joining = Boolean(code) || readHasRoom();

    const hasRoom = document.createElement("label");
    hasRoom.className = "home-has-room";
    const hasRoomCheck = document.createElement("input");
    hasRoomCheck.type = "checkbox";
    hasRoomCheck.checked = joining;
    const hasRoomText = document.createElement("span");
    hasRoomText.textContent = "Đã có phòng";
    hasRoom.append(hasRoomCheck, hasRoomText);
    namePanel.append(hasRoom);

    const codeInput = document.createElement("input");
    codeInput.value = code || "";
    codeInput.maxLength = 5;
    codeInput.autocapitalize = "none";
    codeInput.autocomplete = "off";
    codeInput.placeholder = "Mã 5 ký tự";
    const codeField = field("Mã phòng", codeInput);
    codeField.hidden = !joining;
    namePanel.append(codeField);

    if (error) {
      const note = document.createElement("p");
      note.className = "home-error";
      note.textContent = error;
      namePanel.append(note);
    }

    const actions = document.createElement("div");
    actions.className = "home-actions";
    const action = document.createElement("button");
    action.type = "submit";
    actions.append(action);
    namePanel.append(actions);

    const sync = () => {
      const okName = isValidName(nameInput.value);
      if (joining) {
        action.textContent = busy ? "Đang vào phòng..." : "Vào phòng";
        action.disabled = busy || !okName || !isRoomCode(codeInput.value);
      } else {
        action.textContent = busy ? "Đang tạo phòng..." : "Tạo phòng";
        action.disabled = busy || !okName;
      }
    };

    const setJoining = (next) => {
      joining = next;
      hasRoomCheck.checked = next;
      codeField.hidden = !next;
      writeHasRoom(next);
      sync();
      if (next) codeInput.focus();
      else nameInput.focus();
    };

    nameInput.addEventListener("input", sync);
    codeInput.addEventListener("input", sync);
    hasRoomCheck.addEventListener("change", () => {
      setJoining(hasRoomCheck.checked);
    });
    writeHasRoom(joining);
    sync();

    namePanel.addEventListener("submit", (event) => {
      event.preventDefault();
      if (action.disabled) return;
      if (joining) onJoin(nameInput.value, codeInput.value);
      else onCreate(nameInput.value);
    });
  }

  screen.append(namePanel);
  nameInput.addEventListener("input", () => onRemember?.(nameInput.value));

  queueMicrotask(() => {
    if (requireName) {
      screen.querySelector(".overlay input")?.focus();
    } else if (code) {
      screen.querySelector('input[placeholder="Mã 5 ký tự"]')?.focus();
    } else {
      nameInput.focus();
    }
  });

  return screen;
}
