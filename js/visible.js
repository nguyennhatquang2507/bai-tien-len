import { canPlayOn, rankLabel, rankTone, sortCards } from "./cards.js";
import { rulesSummary } from "./rules.js";
import { allReady, allReplay, canMarkReplay } from "./round.js";

export function toVisible({ room, myId, myCards, selectedIds, isHost, notice }) {
  const me = room.seats.find((seat) => seat.id === myId);
  const inHand = Boolean(me?.inHand);
  const finished = room.finishOrder || [];
  const myTurn = room.phase === "play" && room.turnId === myId && inHand && !finished.includes(myId);
  const selected = Array.isArray(selectedIds) ? selectedIds : [];
  const selectedCards = (myCards || []).filter((card) => selected.includes(card.id));
  const must = room.mustInclude || null;
  const canPlay = myTurn && canPlayOn(
    selectedCards,
    room.freePlay ? null : room.pile,
    room.rules,
    must && room.freePlay ? { mustInclude: must } : {},
  );
  const canPass = myTurn && !room.freePlay;

  let action = null;
  if (room.phase === "lobby") {
    action = room.ready[myId] ? "ready-done" : "ready";
  } else if (room.phase === "play" && inHand && !finished.includes(myId)) {
    action = "play";
  } else if (room.phase === "result") {
    if (room.replay[myId]) action = "replay-done";
    else if (!canMarkReplay(room)) action = "replay-locked";
    else action = "replay";
  }

  const showDeal = isHost && (room.phase === "lobby" || room.phase === "result");
  const canDeal = showDeal && (allReady(room) || allReplay(room));
  const total = room.seats.filter((seat) => seat.inHand).length;

  const seats = room.seats.map((seat) => {
    const count = room.phase === "dealing" || room.phase === "shuffling"
      ? (room.dealt?.[seat.id] || 0)
      : (room.handCount?.[seat.id] ?? (seat.id === myId && myCards ? myCards.length : 0));
    const rankIndex = finished.indexOf(seat.id);
    const ranked = rankIndex >= 0;
    let label = null;
    if (room.phase === "result" && room.result?.scores) {
      const points = room.result.scores[seat.id];
      const order = room.result.finishOrder || finished;
      const idx = order.indexOf(seat.id);
      label = idx >= 0 ? `${rankLabel(idx, order.length)} · +${points}` : null;
    } else if (ranked) {
      label = rankLabel(rankIndex, Math.max(total, finished.length));
    } else if (room.phase === "play" && room.passed?.[seat.id]) {
      label = "Bỏ";
    } else if ((room.phase === "play" || room.phase === "dealing" || room.phase === "shuffling") && seat.inHand) {
      label = String(count);
    }

    return {
      id: seat.id,
      name: seat.name,
      place: seat.place,
      isMe: seat.id === myId,
      isHostSeat: seat.id === room.hostId,
      inHand: seat.inHand,
      ready: Boolean(room.ready[seat.id]),
      turn: room.turnId === seat.id,
      passed: Boolean(room.passed?.[seat.id]),
      finished: ranked,
      rankIndex: ranked ? rankIndex : null,
      rankTone: ranked ? rankTone(rankIndex, Math.max(total, finished.length)) : null,
      cardCount: count,
      label,
      outcome: ranked && rankIndex === 0 ? "win" : ranked ? "done" : null,
      top: ranked && rankIndex === 0,
      wins: room.stats[seat.id]?.wins || 0,
      fresh: room.pulseSeatId === seat.id,
      replayed: Boolean(room.replay[seat.id]),
    };
  });

  const dealing = room.phase === "dealing" || room.phase === "shuffling";
  const allMine = myCards || [];
  // Lúc chia: đúng thứ tự nhận (ngẫu nhiên). Xong chia mới xếp nhỏ → lớn.
  const shownMine = dealing
    ? allMine.slice(0, room.dealt?.[myId] || 0)
    : sortCards(allMine);
  const hand = shownMine.map((card, index) => ({
    ...card,
    up: true,
    selected: !dealing && selected.includes(card.id),
    fresh: dealing && index === shownMine.length - 1 && room.pulseSeatId === myId,
  }));

  const pile = (room.pile || []).map((card) => ({ ...card, up: true }));
  let playOrder = 0;
  const playLog = (room.playLog || [])
    .map((entry) => {
      if (entry?.kind !== "play" && entry?.kind !== "pass") return { ...entry };
      playOrder += 1;
      return { ...entry, order: playOrder };
    })
    .reverse();

  return {
    phase: room.phase,
    handId: room.handId,
    isHost,
    count: room.seats.length,
    seats,
    action,
    hand,
    pile,
    playLog,
    freePlay: Boolean(room.freePlay),
    myTurn,
    canPlay,
    canPass,
    showDeal,
    canDeal,
    notice: notice || "",
    canReorder: isHost && (room.phase === "lobby" || room.phase === "result"),
    shuffling: room.phase === "shuffling",
    rulesText: rulesSummary(room.rules),
    history: [...(room.history || [])].reverse(),
  };
}
