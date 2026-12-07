import { defaultRules, normalizeRules } from "./rules.js";
import { lastRankOf } from "./cards.js";

export const REPLAY_GUARD_MS = 2000;
export const MAX_SEATS = 4;
export const HAND_SIZE = 13;

function blankStats() {
  return { hands: 0, wins: 0 };
}

function omit(source, id) {
  const next = { ...source };
  delete next[id];
  return next;
}

function firstFreePlace(seats) {
  const used = new Set(seats.map((seat) => seat.place));
  for (let place = 1; place <= MAX_SEATS; place += 1) {
    if (!used.has(place)) return place;
  }
  return null;
}

export function createRoom(player, rules = defaultRules()) {
  return {
    seq: 0,
    handId: 0,
    hostId: player.id,
    phase: "lobby",
    rules: normalizeRules(rules),
    seats: [{ id: player.id, name: player.name, inHand: true, place: 1 }],
    ready: {},
    replay: {},
    dealt: {},
    handCount: {},
    passed: {},
    pile: null,
    pileBy: null,
    playLog: [],
    turnId: null,
    freePlay: true,
    openingCard: null,
    mustInclude: null,
    finishOrder: [],
    lastWinnerId: null,
    pulseSeatId: null,
    result: null,
    resultAt: null,
    history: [],
    stats: { [player.id]: blankStats() },
  };
}

export function canMarkReplay(room) {
  if (room.phase !== "result") return false;
  if (typeof room.resultAt !== "number") return true;
  return Date.now() - room.resultAt >= REPLAY_GUARD_MS;
}

export function msUntilReplayOpen(room) {
  if (room.phase !== "result" || typeof room.resultAt !== "number") return 0;
  return Math.max(0, room.resultAt + REPLAY_GUARD_MS - Date.now());
}

export function acceptSnapshot(previous, incoming) {
  if (!incoming || typeof incoming.seq !== "number") return previous;
  if (previous && incoming.seq <= previous.seq) return previous;
  return incoming;
}

export function addSeat(room, player) {
  if (room.seats.some((seat) => seat.id === player.id)) return room;
  const place = firstFreePlace(room.seats);
  if (place === null) return room;
  return {
    ...room,
    seats: [
      ...room.seats,
      { id: player.id, name: player.name, inHand: room.phase === "lobby", place },
    ],
    stats: { ...room.stats, [player.id]: blankStats() },
  };
}

export function removeSeat(room, id) {
  return {
    ...room,
    seats: room.seats.filter((seat) => seat.id !== id),
    ready: omit(room.ready, id),
    replay: omit(room.replay, id),
    dealt: omit(room.dealt, id),
    handCount: omit(room.handCount, id),
    passed: omit(room.passed, id),
    stats: omit(room.stats, id),
    finishOrder: (room.finishOrder || []).filter((item) => item !== id),
  };
}

export function dealOrder(room) {
  return room.seats.slice().sort((a, b) => a.place - b.place);
}

export function moveSeat(room, id, direction) {
  if (room.phase !== "lobby" && room.phase !== "result") return room;
  if (direction !== -1 && direction !== 1) return room;
  const seat = room.seats.find((item) => item.id === id);
  if (!seat) return room;
  const nextPlace = direction === 1
    ? (seat.place === MAX_SEATS ? 1 : seat.place + 1)
    : (seat.place === 1 ? MAX_SEATS : seat.place - 1);
  const other = room.seats.find((item) => item.place === nextPlace);
  return {
    ...room,
    seats: room.seats.map((item) => {
      if (item.id === id) return { ...item, place: nextPlace };
      if (other && item.id === other.id) return { ...item, place: seat.place };
      return item;
    }),
  };
}

export function markReady(room, id) {
  if (room.phase !== "lobby" || room.ready[id]) return room;
  return { ...room, ready: { ...room.ready, [id]: true } };
}

export function markReplay(room, id) {
  if (!canMarkReplay(room) || room.replay[id]) return room;
  return { ...room, replay: { ...room.replay, [id]: true } };
}

function everyoneFlagged(room, flag) {
  return room.seats.length >= 2 && room.seats.every((seat) => flag[seat.id]);
}

export function allReady(room) {
  return room.phase === "lobby" && everyoneFlagged(room, room.ready);
}

export function allReplay(room) {
  return room.phase === "result" && everyoneFlagged(room, room.replay);
}

export function beginRound(room) {
  return {
    ...room,
    handId: room.handId + 1,
    phase: "shuffling",
    seats: room.seats.map((seat) => ({ ...seat, inHand: true })),
    ready: {},
    replay: {},
    dealt: {},
    handCount: {},
    passed: {},
    pile: null,
    pileBy: null,
    playLog: [],
    turnId: null,
    freePlay: true,
    openingCard: null,
    mustInclude: null,
    finishOrder: [],
    pulseSeatId: null,
    result: null,
    resultAt: null,
  };
}

export function dealTo(room, id) {
  return {
    ...room,
    phase: "dealing",
    dealt: { ...room.dealt, [id]: (room.dealt[id] || 0) + 1 },
    pulseSeatId: id,
  };
}

export function cancelRound(room) {
  return {
    ...room,
    handId: room.handId + 1,
    phase: "lobby",
    seats: room.seats.map((seat) => ({ ...seat, inHand: true })),
    ready: {},
    replay: {},
    dealt: {},
    handCount: {},
    passed: {},
    pile: null,
    pileBy: null,
    playLog: [],
    turnId: null,
    freePlay: true,
    openingCard: null,
    mustInclude: null,
    finishOrder: [],
    pulseSeatId: null,
    result: null,
    resultAt: null,
  };
}

export function activePlayers(room) {
  return dealOrder(room).filter(
    (seat) => seat.inHand && !(room.finishOrder || []).includes(seat.id),
  );
}

export function nextTurnId(room, fromId) {
  const active = activePlayers(room);
  if (active.length === 0) return null;
  const activeIds = new Set(active.map((seat) => seat.id));
  // Luôn đi từ chỗ fromId theo chiều kim đồng hồ (kể cả when fromId vừa hết bài).
  const seats = dealOrder(room);
  const start = seats.findIndex((seat) => seat.id === fromId);
  const base = start >= 0 ? start : -1;
  for (let step = 1; step <= seats.length; step += 1) {
    const id = seats[(base + step) % seats.length].id;
    if (!activeIds.has(id)) continue;
    if (!room.passed?.[id]) return id;
  }
  return null;
}

/**
 * Người được vòng mới. Nếu preferred đã hết bài thì **hưởng sái**:
 * chuyển cho người kế còn bài theo chiều kim đồng hồ.
 */
export function freePlayLeader(room, preferredId) {
  const active = activePlayers(room);
  if (active.length === 0) return null;
  if (preferredId && active.some((seat) => seat.id === preferredId)) {
    return preferredId;
  }
  const seats = dealOrder(room);
  const start = seats.findIndex((seat) => seat.id === preferredId);
  const base = start >= 0 ? start : -1;
  for (let step = 1; step <= seats.length; step += 1) {
    const id = seats[(base + step) % seats.length].id;
    if (active.some((seat) => seat.id === id)) return id;
  }
  return active[0].id;
}

export function clearTrick(room, leaderId) {
  const log = Array.isArray(room.playLog) ? room.playLog : [];
  const last = log[log.length - 1];
  const playLog = last?.kind === "break" || log.length === 0
    ? log
    : [...log, { kind: "break" }];
  const turnId = freePlayLeader(room, leaderId);
  return {
    ...room,
    pile: null,
    pileBy: null,
    playLog,
    passed: {},
    turnId,
    freePlay: true,
    mustInclude: null,
  };
}

export function appendPlayLog(room, entry) {
  const log = Array.isArray(room.playLog) ? room.playLog : [];
  return { ...room, playLog: [...log, entry] };
}

/**
 * Kết thúc ván. `rankById` tùy chọn (tới trắng đồng hạng bét); không có thì suy từ finishOrder.
 */
export function finishHand(room, finishOrder, deck = null, rankById = null) {
  const order = finishOrder.slice();
  const inHandSeats = dealOrder(room).filter((seat) => seat.inHand);
  const ranks = rankById && typeof rankById === "object"
    ? { ...rankById }
    : Object.fromEntries(order.map((id, index) => [id, index]));
  const lastRank = lastRankOf(ranks);
  const stats = { ...room.stats };
  const players = inHandSeats.map((seat) => {
    const rank = typeof ranks[seat.id] === "number" ? ranks[seat.id] : order.indexOf(seat.id);
    const prev = stats[seat.id] || blankStats();
    stats[seat.id] = {
      hands: prev.hands + 1,
      wins: (prev.wins || 0) + (rank === 0 ? 1 : 0),
    };
    return {
      id: seat.id,
      name: seat.name,
      place: seat.place,
      rank,
    };
  });
  const winner = players.find((player) => player.rank === 0) || null;
  const deckSnap = Array.isArray(deck)
    ? deck.map((card) => ({ rank: card.rank, suit: card.suit }))
    : [];
  return {
    ...room,
    phase: "result",
    finishOrder: order,
    dealt: {},
    pulseSeatId: null,
    ready: {},
    turnId: null,
    pile: null,
    resultAt: Date.now(),
    lastWinnerId: winner?.id || room.lastWinnerId,
    result: { finishOrder: order, rankById: ranks, lastRank },
    history: [
      ...(room.history || []),
      {
        handId: room.handId,
        winnerName: winner ? winner.name : "",
        players,
        lastRank,
        deck: deckSnap,
      },
    ],
    stats,
  };
}
