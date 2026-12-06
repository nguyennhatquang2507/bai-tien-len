const HOME_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3 2.8 11.2h2.7V21h5.3v-5.6h2.4V21h5.3v-9.8h2.7L12 3z"/></svg>`;
const CHEVRON_PATH = `<path fill="currentColor" d="M14.7 5.3 8 12l6.7 6.7 1.4-1.4L10.8 12l5.3-5.3-1.4-1.4z"/>`;
const BACK_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true">${CHEVRON_PATH}</svg>`;
const CHEVRON_TURN = { left: 0, up: 90, right: 180, down: 270 };
const TONE = ["white", "green", "red", "yellow"];
const SHAPE = ["square", "wide"];

export function chevronIcon(direction) {
  const turn = CHEVRON_TURN[direction] ?? 0;
  return `<svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${turn}deg)">${CHEVRON_PATH}</svg>`;
}

export function styleButton(el, { tone, shape } = {}) {
  el.classList.remove(...TONE, ...SHAPE);
  if (TONE.includes(tone)) el.classList.add(tone);
  if (SHAPE.includes(shape)) el.classList.add(shape);
}

function typingField(el) {
  if (!(el instanceof HTMLElement)) return null;
  if (el.matches("textarea")) return el;
  if (!el.matches("input")) return null;
  const type = (el.getAttribute("type") || "text").toLowerCase();
  return ["checkbox", "radio", "button", "submit", "hidden", "file"].includes(type) ? null : el;
}

export function bindKeyboardSafeOverlays() {
  const sync = () => {
    const vv = window.visualViewport;
    const overlays = document.querySelectorAll(".overlay:not([hidden]), .shell-confirm");
    const active = typingField(document.activeElement);
    for (const overlay of overlays) {
      const field = active && overlay.contains(active) ? active : null;
      const covered = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      if (field && covered > 60 && vv) {
        overlay.style.setProperty("--vv-top", `${vv.offsetTop}px`);
        overlay.style.setProperty("--vv-height", `${vv.height}px`);
        overlay.classList.add("is-keyboard");
        field.scrollIntoView({ block: "center", inline: "nearest" });
      } else {
        overlay.classList.remove("is-keyboard");
        overlay.style.removeProperty("--vv-top");
        overlay.style.removeProperty("--vv-height");
      }
    }
  };

  window.visualViewport?.addEventListener("resize", sync);
  window.visualViewport?.addEventListener("scroll", sync);
  document.addEventListener("focusin", sync);
  document.addEventListener("focusout", () => setTimeout(sync, 50));
  return sync;
}

export function setupShellNav({ onLeave }) {
  const button = document.querySelector(".shell-nav");
  if (!button) {
    return {
      setMode() {},
      closeConfirm() {},
    };
  }

  let mode = "home";
  let confirm = null;

  function paint() {
    button.dataset.mode = mode;
    button.setAttribute("aria-label", mode === "home" ? "Trang chủ" : "Thoát phòng");
    button.innerHTML = mode === "home" ? HOME_ICON : BACK_ICON;
    styleButton(button, { tone: "white", shape: "square" });
  }

  function closeConfirm() {
    confirm?.remove();
    confirm = null;
  }

  function openConfirm() {
    if (confirm) return;
    confirm = document.createElement("div");
    confirm.className = "shell-confirm";
    const sheet = document.createElement("div");
    sheet.className = "shell-confirm-sheet";
    const note = document.createElement("p");
    note.textContent = "Thoát phòng?";
    const actions = document.createElement("div");
    actions.className = "shell-confirm-actions";
    const stay = document.createElement("button");
    stay.type = "button";
    stay.textContent = "Ở lại";
    styleButton(stay, { tone: "green", shape: "wide" });
    const leave = document.createElement("button");
    leave.type = "button";
    leave.textContent = "Thoát";
    styleButton(leave, { tone: "red", shape: "wide" });
    actions.append(stay, leave);
    sheet.append(note, actions);
    confirm.append(sheet);
    document.body.append(confirm);
    stay.addEventListener("click", closeConfirm);
    leave.addEventListener("click", () => {
      closeConfirm();
      onLeave?.();
    });
    confirm.addEventListener("click", closeConfirm);
    sheet.addEventListener("click", (event) => event.stopPropagation());
  }

  button.addEventListener("click", () => {
    if (mode === "home") return;
    openConfirm();
  });
  paint();

  return {
    setMode(next) {
      mode = next === "room" ? "room" : "home";
      if (mode === "home") closeConfirm();
      paint();
    },
    closeConfirm,
  };
}

export function createRoomCluster(code) {
  const cluster = document.createElement("div");
  cluster.className = "room-cluster";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "room-code";
  styleButton(button, { tone: "yellow", shape: "wide" });
  const shown = `Mã phòng: ${code.toUpperCase()}`;
  button.textContent = shown;
  const hidden = document.createElement("input");
  hidden.className = "copy-field";
  hidden.readOnly = true;
  hidden.tabIndex = -1;
  hidden.setAttribute("aria-hidden", "true");
  cluster.append(button, hidden);
  button.addEventListener("click", () => copyRoomCode(button, hidden, code, shown));
  return cluster;
}

async function copyRoomCode(button, hidden, value, restore) {
  hidden.value = value;
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    hidden.select();
    document.execCommand("copy");
  }
  button.textContent = "Đã copy";
  button.disabled = true;
  setTimeout(() => {
    button.textContent = restore;
    button.disabled = false;
  }, 2000);
}
