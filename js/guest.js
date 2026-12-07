import { acceptSnapshot, msUntilReplayOpen } from "./round.js";
import { isFresh, parseWire } from "./shared/index.js";
import { toVisible } from "./visible.js";

export function createGuestSession({ myId, send, onChange }) {
  let room = null;
  let lastSeq = 0;
  let myCards = null;
  let selectedIds = [];
  let notice = "";
  let replayUnlockTimer = 0;

  function render() {
    if (!room) {
      onChange({ waiting: true });
      return;
    }
    onChange(toVisible({
      room,
      myId,
      myCards,
      selectedIds,
      isHost: false,
      notice,
    }));
  }

  function scheduleReplayUnlock() {
    clearTimeout(replayUnlockTimer);
    if (!room) return;
    const delay = msUntilReplayOpen(room);
    if (delay <= 0) return;
    replayUnlockTimer = setTimeout(() => {
      if (room?.phase === "result") render();
    }, delay);
  }

  function resetLocalHand() {
    myCards = null;
    selectedIds = [];
  }

  return {
    render,
    onMessage(raw) {
      const message = parseWire(raw);
      if (!message) return;
      if (message.type === "kick" || message.type === "error") {
        const reason = ["full", "banned", "removed", "name"].includes(message.reason)
          ? message.reason
          : "name";
        onChange({ fatal: reason });
        return;
      }
      if (typeof message.seq === "number") {
        if (!isFresh(lastSeq, message)) return;
        lastSeq = message.seq;
      }
      if (message.room) {
        const next = acceptSnapshot(room, message.room);
        if (room && next !== room && next.handId !== room.handId) {
          resetLocalHand();
        }
        room = next;
        if (room && !room.seats.some((seat) => seat.id === myId)) {
          onChange({ fatal: "removed" });
          return;
        }
        if (message.type === "result" || room?.phase === "result") scheduleReplayUnlock();
      }
      if (message.type === "your-cards" && Array.isArray(message.cards)) {
        myCards = message.cards.map((card) => ({ ...card }));
        selectedIds = [];
        notice = "";
      }
      // Keep local hand in sync after play when host broadcasts counts only —
      // guest removes selected cards locally on successful play echo via room.handCount.
      if (message.type === "play" && room?.pileBy === myId && myCards && room.pile) {
        const played = new Set(room.pile.map((card) => card.id));
        myCards = myCards.filter((card) => !played.has(card.id));
        selectedIds = [];
      }
      // Phòng hờ: handCount lệch (vd. result bỏ qua nhánh play) thì cắt tay cho khớp.
      if (myCards && room) {
        const count = room.handCount?.[myId];
        if (typeof count === "number" && myCards.length > count) {
          if (count <= 0) {
            myCards = [];
            selectedIds = [];
          } else if (selectedIds.length) {
            const drop = new Set(selectedIds);
            const next = myCards.filter((card) => !drop.has(card.id));
            if (next.length === count) {
              myCards = next;
              selectedIds = [];
            }
          }
        }
      }
      render();
    },
    ready() {
      send({ type: "ready" });
    },
    play() {
      if (!selectedIds.length) return;
      send({ type: "play", cardIds: selectedIds.slice() });
    },
    pass() {
      send({ type: "pass" });
    },
    toggleCard(cardId) {
      if (!room || room.phase !== "play") return;
      if (!myCards?.some((card) => card.id === cardId)) return;
      if (selectedIds.includes(cardId)) {
        selectedIds = selectedIds.filter((id) => id !== cardId);
      } else {
        selectedIds = [...selectedIds, cardId];
      }
      render();
    },
    clearSelection() {
      if (!room || room.phase !== "play") return;
      if (!selectedIds.length) return;
      selectedIds = [];
      render();
    },
    replay() {
      send({ type: "replay" });
    },
    move() {},
    destroy() {
      clearTimeout(replayUnlockTimer);
    },
  };
}
