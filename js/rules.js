/** Luật đặc biệt phòng — mặc định bật hết. */
export const RULE_KEYS = [
  "doiThong",
  "baDoiThongChatDoiHeo",
  "bonDoiThongChatBaHeo",
  "tuQuyChatHeo",
  "chatHeo",
];

export const RULE_LABELS = {
  doiThong: "Đôi thông",
  baDoiThongChatDoiHeo: "3 đôi thông → đôi heo",
  bonDoiThongChatBaHeo: "4 đôi thông → ba heo",
  tuQuyChatHeo: "Tứ quý → heo",
  chatHeo: "Cho chặt heo",
};

export function defaultRules() {
  return {
    doiThong: true,
    baDoiThongChatDoiHeo: true,
    bonDoiThongChatBaHeo: true,
    tuQuyChatHeo: true,
    chatHeo: true,
  };
}

export function normalizeRules(raw) {
  const base = defaultRules();
  if (!raw || typeof raw !== "object") return base;
  const next = { ...base };
  for (const key of RULE_KEYS) {
    if (typeof raw[key] === "boolean") next[key] = raw[key];
  }
  return next;
}

export function rulesSummary(rules) {
  const on = normalizeRules(rules);
  const lines = RULE_KEYS.filter((key) => on[key]).map((key) => RULE_LABELS[key]);
  if (lines.length === 0) return "Không bật luật đặc biệt.";
  if (lines.length === RULE_KEYS.length) return "Đôi thông và chặt heo: bật hết.";
  return lines.join("; ");
}
