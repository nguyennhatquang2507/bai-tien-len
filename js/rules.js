/** Luật đặc biệt phòng — Tứ quý mặc định bật; Đôi thông mặc định tắt. */
export const RULE_KEYS = ["tuQuy", "doiThong"];

export const RULE_LABELS = {
  tuQuy: "Tứ quý",
  doiThong: "Đôi thông",
};

/** Mô tả luật khi bật Tứ quý (chưa kể tương tác với đôi thông). */
export const TU_QUY_BLURB = [
  "Khi nắm cái (vòng mới) được đánh tứ quý như nước thường.",
  "Luôn đè được tứ quý nhỏ hơn (so lá cao nhất).",
  "Chặt heo lẻ và đôi heo. Không chặt lá đơn thường.",
].join(" ");

/** Mô tả luật khi bật Đôi thông (chưa kể tương tác với tứ quý). */
export const DOI_THONG_BLURB = [
  "Khi nắm cái được đánh 3, 4 hoặc 5 đôi thông (không gồm đôi 2).",
  "Cùng số đôi thì đè nhau bằng lá cao nhất (3 vs 3, 4 vs 4, 5 vs 5).",
  "3 đôi thông chặt heo lẻ và đôi heo (không chặt 3 heo).",
  "4 đôi thông chặt heo lẻ, đôi heo và 3 heo.",
  "5 đôi thông chặt heo lẻ, đôi heo và 3 heo; chặt thêm 3 đôi thông và 4 đôi thông.",
].join(" ");

/** Hiện khi bật cả hai — luật tương tác. */
export const INTERACT_BLURB = [
  "Tứ quý chặt được 3 đôi thông.",
  "4 đôi thông và 5 đôi thông chặt được tứ quý.",
].join(" ");

export function defaultRules() {
  return {
    tuQuy: true,
    doiThong: false,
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
  if (lines.length === RULE_KEYS.length) return "Luật đặc biệt: Tứ quý và Đôi thông.";
  return lines.join("; ");
}
