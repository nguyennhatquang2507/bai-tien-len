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
  return cards.slice().sort(compareCards);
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
    return { type: "quad", cards: list, high: list[3], length: 4 };
  }

  if (n >= 3 && ranksNoTwo(list)) {
    const rankIdx = list.map((card) => RANK_INDEX[card.rank]);
    const unique = [...new Set(rankIdx)];
    if (unique.length === n && consecutiveRanks(unique)) {
      return { type: "straight", cards: list, high: list[n - 1], length: n };
    }
  }

  if (rules.doiThong && n >= 6 && n % 2 === 0 && ranksNoTwo(list)) {
    const byRank = new Map();
    for (const card of list) {
      const bucket = byRank.get(card.rank) || [];
      bucket.push(card);
      byRank.set(card.rank, bucket);
    }
    const rankKeys = [...byRank.keys()].sort((a, b) => RANK_INDEX[a] - RANK_INDEX[b]);
    if (
      rankKeys.length === n / 2
      && rankKeys.every((rank) => byRank.get(rank).length === 2)
      && consecutiveRanks(rankKeys.map((rank) => RANK_INDEX[rank]))
    ) {
      return {
        type: "seq-pairs",
        cards: list,
        high: list[n - 1],
        length: rankKeys.length,
        pairCount: rankKeys.length,
      };
    }
  }

  return null;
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

function sameTypeBeat(play, table) {
  if (!play || !table) return false;
  if (play.type !== table.type) return false;
  if (play.type === "straight" && play.length !== table.length) return false;
  if (play.type === "seq-pairs" && play.pairCount !== table.pairCount) return false;
  return compareCards(play.high, table.high) > 0;
}

function canChop(play, table, rules) {
  if (!rules.chatHeo || !play || !table) return false;

  if (rules.tuQuyChatHeo && play.type === "quad") {
    if (isHeoSingle(table) || isHeoPair(table)) return true;
  }

  if (rules.baDoiThongChatDoiHeo && play.type === "seq-pairs" && play.pairCount === 3) {
    if (isHeoPair(table)) return true;
  }

  if (rules.bonDoiThongChatBaHeo && play.type === "seq-pairs" && play.pairCount >= 4) {
    if (isHeoTriple(table) || table.type === "quad") return true;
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
  if (!tableCards?.length) return true;
  const table = classifyCombo(tableCards, rules);
  if (!table) return false;
  if (sameTypeBeat(play, table)) return true;
  return canChop(play, table, rules);
}

export function rankLabel(orderIndex, total) {
  if (total <= 1) return "Nhất";
  if (orderIndex === 0) return "Nhất";
  if (orderIndex === total - 1) return "Bét";
  if (orderIndex === 1) return "Nhì";
  if (orderIndex === 2) return "Ba";
  return `Hạng ${orderIndex + 1}`;
}

/** Neon hạng: 4 người tím/xanh dương/xanh lá; 3 bỏ tím; 2 chỉ xanh lá. Bét không màu. */
export function rankTone(orderIndex, playerCount) {
  const palette = ["purple", "blue", "green"];
  if (orderIndex < 0 || playerCount < 2 || orderIndex >= playerCount - 1) return null;
  const used = palette.slice(palette.length - (playerCount - 1));
  return used[orderIndex] || null;
}

/** Điểm từ hạng chót: chót 0, mỗi bậc trên +1. finishOrder[0] = nhất. */
export function pointsForFinish(finishOrder, playerId) {
  const total = finishOrder.length;
  const index = finishOrder.indexOf(playerId);
  if (index < 0) return 0;
  return total - 1 - index;
}
