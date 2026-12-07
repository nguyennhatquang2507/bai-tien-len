import { canPlayOn, lowestCard, rankInstantWins, sortCards } from "./cards.js";
import { createDeckBox } from "./deck-box.js";
import {
  HAND_SIZE,
  MAX_SEATS,
  activePlayers,
  addSeat,
  allReady,
  allReplay,
  appendPlayLog,
  beginRound,
  cancelRound,
  clearTrick,
  createRoom,
  dealOrder,
  dealTo,
  finishHand,
  markReady,
  markReplay,
  moveSeat,
  msUntilReplayOpen,
  nextTurnId,
  removeSeat,
} from "./round.js";
import { normalizeRules } from "./rules.js";
import { cleanId, cleanName, parseWire } from "./shared/index.js";
import { toVisible } from "./visible.js";

const SHUFFLE_MS = 800;

function dealMsForCount(count) {
  const players = Math.min(MAX_SEATS, Math.max(2, count));
  return Math.round(Math.max(0.15, 0.45 - (players - 2) * 0.05) * 1000);
}

function closeAfterSend(conn) {
  const channel = conn?.dataChannel;
  let closed = false;
  const finish = () => {
    if (closed) return;
    closed = true;
    try {
      conn.close();
    } catch {
      // already closed
    }
  };
  const timer = setTimeout(finish, 700);
  if (!channel || channel.readyState !== "open") return;
  const done = () => {
    clearTimeout(timer);
    setTimeout(finish, 150);
  };
  if (channel.bufferedAmount === 0) {
    done();
    return;
  }
  channel.bufferedAmountLowThreshold = 0;
  channel.addEventListener("bufferedamountlow", done, { once: true });
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function createHostSession({ me, send, onChange, rules }) {
  let room = createRoom(me, normalizeRules(rules));
  let box = null;
  let handDeck = null;
  let hands = {};
  let handToken = 0;
  let starting = false;
  let myCards = null;
  let selectedIds = [];
  let notice = "";
  let replayUnlockTimer = 0;
  const conns = new Map();
  const devices = new Map();
  const banned = new Set();

  function render() {
    onChange(toVisible({
      room,
      myId: me.id,
      myCards,
      selectedIds,
      isHost: true,
      notice,
    }));
  }

  function scheduleReplayUnlock() {
    clearTimeout(replayUnlockTimer);
    const delay = msUntilReplayOpen(room);
    if (delay <= 0) return;
    replayUnlockTimer = setTimeout(() => {
      if (room.phase === "result") render();
    }, delay);
  }

  function publish(type, target) {
    room = { ...room, seq: room.seq + 1 };
    const message = { type, seq: room.seq, room };
    const list = target ? [conns.get(target)].filter(Boolean) : [...conns.values()];
    for (const conn of list) send(conn, message);
    render();
    if (type === "result") scheduleReplayUnlock();
  }

  function sendCards(id) {
    const cards = hands[id];
    if (!cards) return;
    const conn = conns.get(id);
    room = { ...room, seq: room.seq + 1 };
    const payload = { type: "your-cards", seq: room.seq, cards: cards.map((card) => ({ ...card })) };
    if (id === me.id) {
      myCards = cards.map((card) => ({ ...card }));
      selectedIds = [];
    } else if (conn) {
      send(conn, payload);
    }
  }

  function pushAllCards() {
    for (const seat of room.seats) {
      if (seat.inHand) sendCards(seat.id);
    }
    render();
  }

  function syncHandCounts() {
    const handCount = {};
    for (const seat of room.seats) {
      if (!seat.inHand) continue;
      handCount[seat.id] = hands[seat.id]?.length || 0;
    }
    room = { ...room, handCount };
  }

  function findOpening(allDealt) {
    return lowestCard(allDealt);
  }

  function holderOf(card) {
    if (!card) return dealOrder(room)[0]?.id || null;
    for (const [id, cards] of Object.entries(hands)) {
      if (cards.some((item) => item.id === card.id)) return id;
    }
    return dealOrder(room)[0]?.id || null;
  }

  async function beginHand() {
    if (starting || room.seats.length < 2) return;
    starting = true;
    notice = "";
    const token = handToken + 1;
    handToken = token;
    const order = dealOrder(room).map((seat) => seat.id);
    room = beginRound(room);
    myCards = null;
    selectedIds = [];
    hands = {};
    publish("shuffle");
    try {
      box = await createDeckBox(order);
      handDeck = box.deck;
      for (const id of order) {
        hands[id] = await box.cardsFor(id);
      }
    } catch {
      if (token !== handToken) return;
      box = null;
      handDeck = null;
      hands = {};
      room = cancelRound(room);
      notice = "Không xào được bài. Bấm Chia bài để thử lại.";
      publish("cancel");
      starting = false;
      return;
    }
    // Gửi bài riêng sớm để mỗi máy hiện từng lá lúc chia; bàn chung không hiện bộ bài.
    pushAllCards();
    await wait(SHUFFLE_MS);
    if (token !== handToken) return;
    const dealMs = dealMsForCount(order.length);
    const steps = [];
    for (let round = 0; round < HAND_SIZE; round += 1) {
      for (const id of order) steps.push(id);
    }
    for (const id of steps) {
      await wait(dealMs);
      if (token !== handToken) return;
      room = dealTo(room, id);
      publish("deal");
    }
    if (token !== handToken) return;

    syncHandCounts();

    const instantEntries = dealOrder(room)
      .filter((seat) => seat.inHand)
      .map((seat) => ({ id: seat.id, place: seat.place, cards: hands[seat.id] || [] }));
    const instant = rankInstantWins(instantEntries);
    if (instant) {
      room = {
        ...room,
        pulseSeatId: null,
        pile: null,
        pileBy: null,
        passed: {},
        turnId: null,
        freePlay: true,
        openingCard: null,
        mustInclude: null,
      };
      room = finishHand(room, instant.finishOrder, handDeck, instant.rankById);
      handDeck = null;
      box = null;
      selectedIds = [];
      starting = false;
      publish("result");
      return;
    }

    const allDealt = Object.values(hands).flat();
    const opening = findOpening(allDealt);
    const winnerStillHere = Boolean(
      room.lastWinnerId && room.seats.some((seat) => seat.id === room.lastWinnerId && seat.inHand),
    );
    const startWithOpening = !winnerStillHere;
    const turnId = startWithOpening ? holderOf(opening) : room.lastWinnerId;

    room = {
      ...room,
      phase: "play",
      pulseSeatId: null,
      turnId,
      freePlay: true,
      openingCard: startWithOpening ? opening : null,
      mustInclude: startWithOpening ? opening : null,
      pile: null,
      pileBy: null,
      passed: {},
      finishOrder: [],
    };

    starting = false;
    publish("seats");
    render();
  }

  function cancelHand() {
    handToken += 1;
    starting = false;
    box = null;
    handDeck = null;
    hands = {};
    myCards = null;
    selectedIds = [];
    room = cancelRound(room);
    notice = "Có người rời giữa ván. Ván này không tính.";
    publish("cancel");
  }

  function completeIfNeeded() {
    const active = activePlayers(room);
    if (active.length > 1) return false;
    const order = [...(room.finishOrder || [])];
    for (const seat of active) {
      if (!order.includes(seat.id)) order.push(seat.id);
    }
    room = finishHand(room, order, handDeck);
    handDeck = null;
    box = null;
    selectedIds = [];
    publish("result");
    return true;
  }

  function applyPlay(id, cardIds) {
    if (room.phase !== "play" || room.turnId !== id) return;
    if ((room.finishOrder || []).includes(id)) return;
    // Đã bỏ trong vòng chặt này thì phải chờ vòng mới mới được đi lại.
    if (!room.freePlay && room.passed?.[id]) return;
    const hand = hands[id];
    if (!hand) return;
    const ids = Array.isArray(cardIds) ? cardIds : [];
    const unique = [...new Set(ids)];
    if (unique.length !== ids.length) return;
    const chosen = [];
    for (const cardId of unique) {
      const card = hand.find((item) => item.id === cardId);
      if (!card) return;
      chosen.push(card);
    }
    const opts = room.mustInclude && room.freePlay
      ? { mustInclude: room.mustInclude }
      : {};
    if (!canPlayOn(chosen, room.freePlay ? null : room.pile, room.rules, opts)) return;

    const played = sortCards(chosen);
    hands[id] = hand.filter((card) => !unique.includes(card.id));
    if (id === me.id) {
      myCards = hands[id].map((card) => ({ ...card }));
      selectedIds = [];
    }
    syncHandCounts();
    let finishOrder = room.finishOrder || [];
    if (hands[id].length === 0) {
      finishOrder = [...finishOrder, id];
    }
    const seat = room.seats.find((item) => item.id === id);
    // Giữ danh sách đã bỏ trong vòng; chỉ xóa khi vòng mới (clearTrick).
    const passed = { ...(room.passed || {}) };
    delete passed[id];
    room = {
      ...room,
      finishOrder,
      pile: played.map((card) => ({ ...card })),
      pileBy: id,
      passed,
      freePlay: false,
      mustInclude: null,
    };
    room = appendPlayLog(room, {
      kind: "play",
      by: id,
      name: seat?.name || "",
      cards: played.map((card) => ({ id: card.id, rank: card.rank, suit: card.suit })),
    });
    // Chỉ còn ≤1 người còn bài → kết thúc ván (không phải hưởng sái, không bắt Bỏ).
    // publish play trước để lá lên bàn + guest xóa tay, rồi mới result.
    if (activePlayers(room).length <= 1) {
      publish("play");
      completeIfNeeded();
      return;
    }
    // Còn ≥2 người còn bài: hết bài vẫn để người sau chặt/bỏ; cả bàn bỏ mới clearTrick → hưởng sái.
    const next = nextTurnId(room, id);
    if (!next || next === id) {
      room = clearTrick(room, id);
    } else {
      room = { ...room, turnId: next };
    }
    if (room.freePlay && completeIfNeeded()) return;
    publish("play");
  }

  function applyPass(id) {
    if (room.phase !== "play" || room.turnId !== id || room.freePlay) return;
    if ((room.finishOrder || []).includes(id)) return;
    const seat = room.seats.find((item) => item.id === id);
    room = {
      ...room,
      passed: { ...room.passed, [id]: true },
    };
    room = appendPlayLog(room, {
      kind: "pass",
      by: id,
      name: seat?.name || "",
    });
    const next = nextTurnId(room, id);
    if (!next || next === room.pileBy) {
      room = clearTrick(room, room.pileBy);
    } else {
      room = { ...room, turnId: next };
    }
    if (completeIfNeeded()) return;
    publish("pass");
  }

  return {
    render,
    acceptConnection() {},
    onData(conn, raw) {
      const message = parseWire(raw);
      if (!message || conn.kicked) return;
      if (message.type === "join") {
        const name = cleanName(message.name);
        const id = typeof message.id === "string" ? message.id : "";
        const device = cleanId(message.device);
        if (!name || !id || id === me.id) {
          send(conn, { type: "error", reason: "name" });
          conn.close();
          return;
        }
        if (!device || banned.has(device)) {
          send(conn, { type: "error", reason: "banned" });
          conn.close();
          return;
        }
        if (!room.seats.some((seat) => seat.id === id) && room.seats.length >= MAX_SEATS) {
          send(conn, { type: "error", reason: "full" });
          conn.close();
          return;
        }
        conns.set(id, conn);
        devices.set(id, device);
        conn.playerId = id;
        room = addSeat(room, { id, name });
        publish("seats");
        if (room.phase === "play" && hands[id]) sendCards(id);
        return;
      }
      const id = conn.playerId;
      if (!id) return;
      if (message.type === "ready") {
        const next = markReady(room, id);
        if (next === room) return;
        room = next;
        publish("ready");
      } else if (message.type === "replay") {
        const next = markReplay(room, id);
        if (next === room) return;
        room = next;
        publish("replay");
      } else if (message.type === "play") {
        applyPlay(id, message.cardIds);
      } else if (message.type === "pass") {
        applyPass(id);
      }
    },
    onClose(conn) {
      const id = conn.playerId;
      if (!id || conns.get(id) !== conn) return;
      conns.delete(id);
      devices.delete(id);
      const seat = room.seats.find((item) => item.id === id);
      const active = seat?.inHand && ["shuffling", "dealing", "play"].includes(room.phase);
      delete hands[id];
      room = removeSeat(room, id);
      if (active) cancelHand();
      else publish("seats");
    },
    ready() {
      const next = markReady(room, me.id);
      if (next === room) return;
      room = next;
      publish("ready");
    },
    deal() {
      if (allReady(room) || allReplay(room)) beginHand();
    },
    play() {
      applyPlay(me.id, selectedIds);
    },
    pass() {
      applyPass(me.id);
    },
    toggleCard(cardId) {
      if (room.phase !== "play") return;
      if (!myCards?.some((card) => card.id === cardId)) return;
      if (selectedIds.includes(cardId)) {
        selectedIds = selectedIds.filter((id) => id !== cardId);
      } else {
        selectedIds = [...selectedIds, cardId];
      }
      render();
    },
    clearSelection() {
      if (room.phase !== "play") return;
      if (!selectedIds.length) return;
      selectedIds = [];
      render();
    },
    replay() {
      const next = markReplay(room, me.id);
      if (next === room) return;
      room = next;
      publish("replay");
    },
    move(id, direction) {
      const next = moveSeat(room, id, direction);
      if (next === room) return;
      room = next;
      publish("seats");
    },
    kick(id, ban = true) {
      if (id === me.id) return;
      if (room.phase !== "lobby" && room.phase !== "result") return;
      if (!room.seats.some((seat) => seat.id === id)) return;
      const device = devices.get(id);
      const conn = conns.get(id);
      const reason = ban && device ? "banned" : "removed";
      if (ban && device) banned.add(device);
      if (conn) {
        conn.kicked = true;
        send(conn, { type: "kick", reason });
      }
      delete hands[id];
      room = removeSeat(room, id);
      publish("seats");
      if (!conn) return;
      conns.delete(id);
      devices.delete(id);
      closeAfterSend(conn);
    },
    destroy() {
      handToken += 1;
      box = null;
      clearTimeout(replayUnlockTimer);
    },
  };
}
