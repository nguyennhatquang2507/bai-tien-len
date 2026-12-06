import { roomNet } from "./core.js";
import { createGuestSession } from "./guest.js";
import { createHostSession } from "./host.js";
import {
  bindKeyboardSafeOverlays,
  cleanName,
  describeNetError,
  enterRoomUrl,
  invalidNameMessage,
  isRoomCode,
  makeRoomCode,
  newPlayerId,
  normalizeRoomCode,
  replaceHomeUrl,
  roomCodeFromPath,
  setUserName,
  setupShellNav,
  userId,
  userName,
} from "./shared/index.js";
import { openRulesConfig } from "./view-config.js";
import { showHome } from "./view-home.js";
import { createTableView } from "./view-table.js";

const root = document.querySelector("#app");

let link = null;
let session = null;
let attempt = 0;

const shellNav = setupShellNav({
  onLeave: () => {
    attempt += 1;
    destroySession();
    goHome();
  },
});

function syncShellNav() {
  shellNav.setMode(roomCodeFromPath() ? "room" : "home");
}

function destroySession() {
  const currentSession = session;
  const currentLink = link;
  session = null;
  link = null;
  currentSession?.destroy();
  currentLink?.destroy();
}

function goHome(error = "", draft = {}) {
  replaceHomeUrl();
  syncShellNav();
  showEntry(error, false, draft);
}

function showEntry(error, busy = false, draft = {}) {
  syncShellNav();
  const name = draft.name ?? userName();
  const roomCode = roomCodeFromPath();
  showHome(root, {
    error,
    busy,
    name,
    code: draft.code || "",
    requireName: Boolean(roomCode) && !busy && !cleanName(name),
    nameButton: "Vào phòng",
    onName: (value) => {
      const kept = setUserName(value);
      if (!kept) {
        showEntry(invalidNameMessage());
        return;
      }
      const code = roomCodeFromPath();
      if (code) startGuest(kept, code);
      else showEntry("");
    },
    onRemember: (value) => setUserName(value),
    onCreate: (value) => startHost(value),
    onJoin: (value, code) => startGuest(value, code),
  });
}

function boot() {
  syncShellNav();
  const code = roomCodeFromPath();
  const name = userName();
  if (code && name) {
    startGuest(name, code);
    return;
  }
  showEntry("");
}

function mountTable(code) {
  const table = createTableView(root, {
    code,
    onAction: (action) => session?.[action]?.(),
    onMove: (id, direction) => session?.move(id, direction),
    onKick: (id, ban) => session?.kick?.(id, ban),
    onToggleCard: (cardId) => session?.toggleCard?.(cardId),
  });
  return (model) => {
    if (model?.fatal) {
      destroySession();
      goHome(describeNetError({ type: model.fatal }));
      return;
    }
    if (model?.waiting) {
      table.renderWaiting();
      return;
    }
    table.render(model);
  };
}

async function startHost(rawName) {
  const token = ++attempt;
  const name = setUserName(rawName);
  if (!name) {
    showEntry(invalidNameMessage(), false, { name: rawName });
    return;
  }
  const rules = await openRulesConfig();
  if (token !== attempt) return;
  if (!rules) {
    showEntry("", false, { name });
    return;
  }
  showEntry("", true, { name });
  const me = { id: newPlayerId(), name };
  const bridge = { send() {} };
  let hostLink = null;
  let lastError = null;
  for (let tryNumber = 0; tryNumber < 5; tryNumber += 1) {
    const code = makeRoomCode();
    try {
      const render = mountTable(code);
      session = createHostSession({
        me,
        send: (conn, message) => bridge.send(conn, message),
        onChange: render,
        rules,
      });
      hostLink = await roomNet.openHost(code, {
        onConnection() {},
        onData: (conn, data) => session?.onData(conn, data),
        onClose: (conn) => session?.onClose(conn),
      });
      if (token !== attempt) {
        hostLink.destroy();
        return;
      }
      bridge.send = (conn, message) => hostLink.send(conn, message);
      link = hostLink;
      enterRoomUrl(code);
      syncShellNav();
      session.render();
      return;
    } catch (error) {
      destroySession();
      lastError = error;
      if (token !== attempt) return;
      if (error?.type !== "unavailable-id") break;
    }
  }
  if (token !== attempt) return;
  showEntry(describeNetError(lastError), false, { name });
}

async function startGuest(rawName, rawCode) {
  const token = ++attempt;
  const name = setUserName(rawName);
  const code = normalizeRoomCode(rawCode);
  if (!name) {
    showEntry(invalidNameMessage(), false, { name: rawName, code: rawCode });
    return;
  }
  if (!isRoomCode(code)) {
    goHome("Mã phòng gồm 5 ký tự.", { name });
    return;
  }
  showEntry("", true, { name, code });
  const me = { id: newPlayerId(), name };
  const render = mountTable(code);
  session = createGuestSession({
    myId: me.id,
    send: (message) => link?.send(message),
    onChange: render,
  });
  try {
    link = await roomNet.openGuest(code, {
      onData: (data) => session?.onMessage(data),
      onClose: () => {
        if (!session) return;
        destroySession();
        goHome("Mất kết nối với chủ phòng.", { name });
      },
    });
    if (token !== attempt) {
      link.destroy();
      link = null;
      return;
    }
    link.send({ type: "join", id: me.id, name, device: userId() });
    enterRoomUrl(code);
    syncShellNav();
    session.render();
  } catch (error) {
    destroySession();
    if (token !== attempt) return;
    const message = describeNetError(error);
    if (error?.type === "peer-unavailable") goHome(message, { name });
    else showEntry(message, false, { name, code });
  }
}

bindKeyboardSafeOverlays();
boot();
window.addEventListener("pagehide", destroySession);
window.addEventListener("popstate", () => {
  attempt += 1;
  destroySession();
  boot();
});
