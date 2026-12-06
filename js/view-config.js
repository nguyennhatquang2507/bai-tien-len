import { RULE_KEYS, RULE_LABELS, defaultRules } from "./rules.js";
import { styleButton } from "./shared/index.js";

function createToggle(checked) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = "rules-toggle-input";
  input.checked = checked;
  const track = document.createElement("span");
  track.className = "rules-toggle-track";
  track.setAttribute("aria-hidden", "true");
  const wrap = document.createElement("span");
  wrap.className = "rules-toggle";
  wrap.append(input, track);
  return { wrap, input };
}

/** Popup cấu hình luật lúc tạo phòng. Trả Promise<rules|null>. */
export function openRulesConfig() {
  return new Promise((resolve) => {
    const rules = defaultRules();
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    const sheet = document.createElement("div");
    sheet.className = "sheet rules-sheet";

    const title = document.createElement("strong");
    title.className = "rules-title";
    title.textContent = "Cấu hình luật";

    const list = document.createElement("div");
    list.className = "rules-list";
    const toggles = {};
    for (const key of RULE_KEYS) {
      const row = document.createElement("label");
      row.className = "rules-item";
      const text = document.createElement("span");
      text.className = "rules-item-label";
      text.textContent = RULE_LABELS[key];
      const { wrap, input } = createToggle(true);
      input.setAttribute("aria-label", RULE_LABELS[key]);
      toggles[key] = input;
      row.append(text, wrap);
      list.append(row);
    }

    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.textContent = "Tạo phòng";
    styleButton(confirm, { tone: "green", shape: "wide" });
    confirm.classList.add("rules-create");

    function close(result) {
      overlay.remove();
      resolve(result);
    }

    confirm.addEventListener("click", () => {
      const next = { ...rules };
      for (const key of RULE_KEYS) next[key] = Boolean(toggles[key].checked);
      close(next);
    });
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close(null);
    });

    sheet.append(title, list, confirm);
    overlay.append(sheet);
    document.body.append(overlay);
  });
}
