const SUITS = ["spades", "clubs", "diamonds", "hearts"];
const RANKS = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];

const RANK_INDEX = Object.fromEntries(RANKS.map((rank, index) => [rank, index]));
const SUIT_INDEX = Object.fromEntries(SUITS.map((suit, index) => [suit, index]));

export function createDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  return cards;
}

export function cardPower(card) {
  return RANK_INDEX[card.rank] * 4 + SUIT_INDEX[card.suit];
}

export function compareCards(a, b) {
  return cardPower(a) - cardPower(b);
}

export function sortCards(cards) {
  const list = cards || [];
  if (list.length <= 1) return list.slice();
  return list.slice().sort(compareCards);
}

export function lowestCard(cards) {
  if (!cards?.length) return null;
  return sortCards(cards)[0];
}

function sameRank(cards) {
  return cards.length > 0 && cards.every((card) => card.rank === cards[0].rank);
}

function ranksNoTwo(cards) {
  return cards.every((card) => card.rank !== "2");
}

function consecutiveRanks(sortedUniqueRanks) {
  if (sortedUniqueRanks.length < 2) return false;
  for (let i = 1; i < sortedUniqueRanks.length; i += 1) {
    if (sortedUniqueRanks[i] !== sortedUniqueRanks[i - 1] + 1) return false;
  }
  return true;
}

/** Phân loại tổ hợp. Trả null nếu không hợp lệ. */
export function classifyCombo(cards, rules = {}) {
  const list = sortCards(cards || []);
  const n = list.length;
  if (n === 0) return null;

  if (n === 1) {
    return { type: "single", cards: list, high: list[0], length: 1 };
  }

  if (n === 2 && sameRank(list)) {
    return { type: "pair", cards: list, high: list[1], length: 2 };
  }

  if (n === 3 && sameRank(list)) {
    return { type: "triple", cards: list, high: list[2], length: 3 };
  }

  if (n === 4 && sameRank(list)) {
    if (!rules.tuQuy) return null;
    return { type: "quad", cards: list, high: list[3], length: 4 };
  }

  if (n >= 3 && ranksNoTwo(list)) {
    const rankIdx = list.map((card) => RANK_INDEX[card.rank]);
    const unique = [...new Set(rankIdx)];
    if (unique.length === n && consecutiveRanks(unique)) {
      return { type: "straight", cards: list, high: list[n - 1], length: n };
    }
  }

  // Đôi thông: đúng 3 / 4 / 5 đôi liên tiếp (không gồm 2), khi bật Đôi thông.
  if (rules.doiThong && (n === 6 || n === 8 || n === 10) && ranksNoTwo(list)) {
    const byRank = new Map();
    for (const card of list) {
      const bucket = byRank.get(card.rank) || [];
      bucket.push(card);
      byRank.set(card.rank, bucket);
    }
    const rankKeys = [...byRank.keys()].sort((a, b) => RANK_INDEX[a] - RANK_INDEX[b]);
    const pairCount = rankKeys.length;
    const okShape = pairCount === n / 2
      && rankKeys.every((rank) => byRank.get(rank).length === 2)
      && consecutiveRanks(rankKeys.map((rank) => RANK_INDEX[rank]));
    if (okShape && (pairCount === 3 || pairCount === 4 || pairCount === 5)) {
      return {
        type: "seq-pairs",
        cards: list,
        high: list[n - 1],
        length: pairCount,
        pairCount,
      };
    }
  }

  return null;
}

/** Được mở vòng mới khi nắm cái. Đè cùng loại: canBeatSameType. */
function canLeadCombo(play, rules) {
  if (play?.type === "seq-pairs") return Boolean(rules.doiThong);
  if (play?.type === "quad") return Boolean(rules.tuQuy);
  return true;
}

function isHeoSingle(combo) {
  return combo?.type === "single" && combo.high.rank === "2";
}

function isHeoPair(combo) {
  return combo?.type === "pair" && combo.high.rank === "2";
}

function isHeoTriple(combo) {
  return combo?.type === "triple" && combo.high.rank === "2";
}

/**
 * Cùng loại tổ hợp thì chặt lẫn nhau bằng lá cao nhất (số rồi chất).
 * Lẻ/đôi/ba/tứ quý; sảnh cùng độ dài; đôi thông cùng số đôi (3 vs 3, 4 vs 4).
 */
export function canBeatSameType(play, table) {
  if (!play || !table) return false;
  if (play.type !== table.type) return false;
  if (play.type === "straight" && play.length !== table.length) return false;
  if (play.type === "seq-pairs" && play.pairCount !== table.pairCount) return false;
  return compareCards(play.high, table.high) > 0;
}

/**
 * Chặt khác loại.
 * Tứ quý: heo lẻ, đôi heo; (+ Đôi thông) 3 đôi thông.
 * 3: heo lẻ, đôi heo.
 * 4: heo lẻ, đôi heo, 3 heo; (+ Tứ quý) tứ quý.
 * 5: heo lẻ, đôi heo, 3 heo; 3/4 đôi thông; (+ Tứ quý) tứ quý.
 */
function canChop(play, table, rules) {
  if (!play || !table) return false;

  if (rules.tuQuy && play.type === "quad") {
    if (isHeoSingle(table) || isHeoPair(table)) return true;
    if (rules.doiThong && table.type === "seq-pairs" && table.pairCount === 3) return true;
  }

  if (rules.doiThong && play.type === "seq-pairs" && play.pairCount === 3) {
    if (isHeoSingle(table) || isHeoPair(table)) return true;
  }

  if (rules.doiThong && play.type === "seq-pairs" && play.pairCount === 4) {
    if (isHeoSingle(table) || isHeoPair(table) || isHeoTriple(table)) return true;
    if (rules.tuQuy && table.type === "quad") return true;
  }

  if (rules.doiThong && play.type === "seq-pairs" && play.pairCount === 5) {
    if (isHeoSingle(table) || isHeoPair(table) || isHeoTriple(table)) return true;
    if (table.type === "seq-pairs" && (table.pairCount === 3 || table.pairCount === 4)) {
      return true;
    }
    if (rules.tuQuy && table.type === "quad") return true;
  }

  return false;
}

/** play có đánh được lên table không. table null = vòng mới. */
export function canPlayOn(playCards, tableCards, rules, options = {}) {
  const play = classifyCombo(playCards, rules);
  if (!play) return false;
  if (options.mustInclude) {
    const id = options.mustInclude.id || options.mustInclude;
    if (!playCards.some((card) => card.id === id)) return false;
  }
  if (!tableCards?.length) return canLeadCombo(play, rules);
  const table = classifyCombo(tableCards, rules);
  if (!table) return false;
  if (canBeatSameType(play, table)) return true;
  return canChop(play, table, rules);
}

/** lastRank = bậc chót (đồng hạng bét dùng chung). */
export function rankLabel(orderIndex, total, lastRank = null) {
  if (total <= 1) return "Nhất";
  const chot = lastRank == null ? total - 1 : lastRank;
  if (orderIndex === 0) return "Nhất";
  if (orderIndex === chot) return "Bét";
  if (orderIndex === 1) return "Nhì";
  if (orderIndex === 2) return "Ba";
  return `Hạng ${orderIndex + 1}`;
}

/** Neon hạng: 4 người tím/xanh dương/xanh lá; 3 bỏ tím; 2 chỉ xanh lá. Bét không màu. */
export function rankTone(orderIndex, playerCount, lastRank = null) {
  const palette = ["purple", "blue", "green"];
  const chot = lastRank == null ? playerCount - 1 : lastRank;
  if (orderIndex < 0 || playerCount < 2 || orderIndex === chot) return null;
  const used = palette.slice(palette.length - (playerCount - 1));
  return used[orderIndex] || null;
}

export function lastRankOf(rankById) {
  let last = 0;
  for (const value of Object.values(rankById || {})) {
    if (typeof value === "number" && value > last) last = value;
  }
  return last;
}

const INSTANT_KIND_RANK = {
  quad2: 0,
  dragon: 1,
  seq6: 2,
};

const DRAGON_RANKS = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

function cardsByRank(hand) {
  const map = new Map();
  for (const card of hand || []) {
    const bucket = map.get(card.rank) || [];
    bucket.push(card);
    map.set(card.rank, bucket);
  }
  return map;
}

function findSeqPairsWin(hand, pairCount) {
  const byRank = cardsByRank(hand);
  const maxStart = RANKS.length - 1 - pairCount; // exclude trailing 2
  let best = null;
  for (let start = 0; start <= maxStart; start += 1) {
    const ranks = RANKS.slice(start, start + pairCount);
    if (ranks.some((rank) => rank === "2")) continue;
    if (!ranks.every((rank) => (byRank.get(rank) || []).length >= 2)) continue;
    const cards = [];
    for (const rank of ranks) {
      cards.push(...sortCards(byRank.get(rank)).slice(-2));
    }
    const high = sortCards(cards)[cards.length - 1];
    if (!best || compareCards(high, best.high) > 0) {
      best = { high };
    }
  }
  return best;
}

/** Tới trắng trên tay 13 lá: tứ quý heo > sảnh rồng > 6 đôi thông. */
export function findInstantWin(hand) {
  const list = hand || [];
  if (list.length < 4) return null;

  const byRank = cardsByRank(list);
  const twos = byRank.get("2") || [];
  if (twos.length >= 4) {
    return { kind: "quad2", high: sortCards(twos).at(-1) };
  }

  const hasDragon = DRAGON_RANKS.every((rank) => (byRank.get(rank) || []).length >= 1);
  if (hasDragon) {
    const ace = sortCards(byRank.get("A") || []).at(-1);
    if (ace) return { kind: "dragon", high: ace };
  }

  const seq6 = findSeqPairsWin(list, 6);
  if (seq6) return { kind: "seq6", high: seq6.high };

  return null;
}

export function compareInstantWins(a, b) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  const kindDiff = INSTANT_KIND_RANK[a.kind] - INSTANT_KIND_RANK[b.kind];
  if (kindDiff !== 0) return kindDiff;
  return -compareCards(a.high, b.high);
}

/**
 * Xếp hạng tới trắng: người có bài mạnh hơn trước; không tới trắng đồng hạng bét.
 * Trả { finishOrder, rankById } — finishOrder: tới trắng đã sort rồi tới người bét (thứ tự chỗ).
 */
export function rankInstantWins(entries) {
  const winners = [];
  const losers = [];
  for (const entry of entries || []) {
    const win = findInstantWin(entry.cards);
    if (win) winners.push({ id: entry.id, win, place: entry.place ?? 0 });
    else losers.push({ id: entry.id, place: entry.place ?? 0 });
  }
  if (winners.length === 0) return null;

  winners.sort((a, b) => {
    const cmp = compareInstantWins(a.win, b.win);
    if (cmp !== 0) return cmp;
    return a.place - b.place;
  });
  losers.sort((a, b) => a.place - b.place);

  const rankById = {};
  winners.forEach((item, index) => {
    rankById[item.id] = index;
  });
  const lastRank = winners.length;
  for (const item of losers) rankById[item.id] = lastRank;

  return {
    finishOrder: [...winners.map((item) => item.id), ...losers.map((item) => item.id)],
    rankById,
  };
}
