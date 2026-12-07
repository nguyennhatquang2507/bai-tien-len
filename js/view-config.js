import {
  DOI_THONG_BLURB,
  INTERACT_BLURB,
  RULE_KEYS,
  RULE_LABELS,
  TU_QUY_BLURB,
  defaultRules,
  normalizeRules,
} from "./rules.js";
import { openPopup, styleButton } from "./shared/index.js";

function createToggle(checked, { disabled = false } = {}) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = "rules-toggle-input";
  input.checked = checked;
  input.disabled = disabled;
  const track = document.createElement("span");
  track.className = "rules-toggle-track";
  track.setAttribute("aria-hidden", "true");
  const wrap = document.createElement("span");
  wrap.className = "rules-toggle";
  wrap.append(input, track);
  return { wrap, input };
}

function appendRuleBlock(list, key, blurb, rules, toggles, { editable }) {
  const block = document.createElement("div");
  block.className = "rules-block";

  const row = document.createElement("label");
  row.className = "rules-item";
  if (!editable) row.classList.add("is-readonly");
  const text = document.createElement("span");
  text.className = "rules-item-label rules-group-label";
  text.textContent = RULE_LABELS[key];
  const { wrap, input } = createToggle(Boolean(rules[key]), { disabled: !editable });
  input.setAttribute("aria-label", RULE_LABELS[key]);
  toggles[key] = input;
  row.append(text, wrap);

  const note = document.createElement("p");
  note.className = "rules-blurb";
  note.textContent = blurb;

  block.append(row, note);
  list.append(block);
  return input;
}

/** Body luật: 2 toggle + mô tả (+ khối tương tác nếu bật cả hai). */
function buildRulesBody({ rules, editable, withCreateButton, onCreate }) {
  const normalized = normalizeRules(rules);
  const list = document.createElement("div");
  list.className = "rules-list";
  const toggles = {};

  appendRuleBlock(list, "tuQuy", TU_QUY_BLURB, normalized, toggles, { editable });
  appendRuleBlock(list, "doiThong", DOI_THONG_BLURB, normalized, toggles, { editable });

  const interact = document.createElement("div");
  interact.className = "rules-interact";
  const interactTitle = document.createElement("p");
  interactTitle.className = "rules-interact-title";
  interactTitle.textContent = "Tương tác Tứ quý ↔ Đôi thông";
  const interactBody = document.createElement("p");
  interactBody.className = "rules-blurb rules-interact-blurb";
  interactBody.textContent = INTERACT_BLURB;
  interact.append(interactTitle, interactBody);
  list.append(interact);

  function syncInteract() {
    const both = Boolean(toggles.tuQuy?.checked) && Boolean(toggles.doiThong?.checked);
    interact.hidden = !both;
  }
  syncInteract();
  if (editable) {
    for (const key of RULE_KEYS) {
      toggles[key].addEventListener("change", syncInteract);
    }
  }

  const nodes = [list];
  if (withCreateButton) {
    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.textContent = "Tạo phòng";
    styleButton(confirm, { tone: "green", shape: "wide" });
    confirm.classList.add("rules-create");
    confirm.addEventListener("click", () => {
      const next = { ...normalized };
      for (const key of RULE_KEYS) next[key] = Boolean(toggles[key].checked);
      onCreate?.(next);
    });
    nodes.push(confirm);
  }
  return nodes;
}

function openRulesOverlay({ rules, editable, withCreateButton }) {
  return new Promise((resolve) => {
    let settled = false;
    let popup = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
      popup?.close();
    };

    popup = openPopup({
      title: "Cấu hình luật",
      sheetClass: "rules-sheet",
      body: buildRulesBody({
        rules,
        editable,
        withCreateButton,
        onCreate: (next) => finish(next),
      }),
      onClose: () => {
        if (settled) return;
        settled = true;
        resolve(null);
      },
    });
  });
}

/** Popup cấu hình luật lúc tạo phòng. Trả Promise<rules|null>. */
export function openRulesConfig() {
  return openRulesOverlay({
    rules: defaultRules(),
    editable: true,
    withCreateButton: true,
  });
}

/** Popup xem luật phòng (toggle khóa, không nút). */
export function openRulesView(rules) {
  return openRulesOverlay({
    rules,
    editable: false,
    withCreateButton: false,
  });
}
