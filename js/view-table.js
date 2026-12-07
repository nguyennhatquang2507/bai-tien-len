import { chevronIcon, createRoomCluster, openPopup, styleButton } from "./shared/index.js";
import { rankLabel } from "./cards.js";
import { openRulesView } from "./view-config.js";

const SUIT = { spades: "♠", hearts: "♥", diamonds: "♦", clubs: "♣" };
/** Chỗ 1→2→3→4 theo chiều kim đồng hồ; từ chỗ mình, +1 = bên trái màn hình. */
const PLACE_COUNT = 4;
const SLOT_ORDER = ["bottom", "left", "top", "right"];
const MOVE_STEP = {
  bottom: [{ dir: "left", label: "Trái", step: 1 }, { dir: "right", label: "Phải", step: -1 }],
  left: [{ dir: "up", label: "Lên", step: 1 }, { dir: "down", label: "Xuống", step: -1 }],
  top: [{ dir: "right", label: "Phải", step: 1 }, { dir: "left", label: "Trái", step: -1 }],
  right: [{ dir: "down", label: "Xuống", step: 1 }, { dir: "up", label: "Lên", step: -1 }],
};

function hostCrown(className = "seat-crown") {
  const crown = document.createElement("span");
  crown.className = className;
  crown.setAttribute("aria-hidden", "true");
  crown.innerHTML = `<svg viewBox="0 0 24 16" width="14" height="10" aria-hidden="true"><path fill="currentColor" d="M2 14h20l-1.5-8-4.5 4L12 2 8 10 3.5 6 2 14zm1.2 1.5h17.6V16H3.2z"/></svg>`;
  return crown;
}

const DECK_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="11" height="15" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="7.5" y="2.5" width="11" height="15" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="11" y="1" width="11" height="15" rx="1.4" fill="currentColor" stroke="currentColor" stroke-width="1.2" opacity="0.22"/></svg>`;

function cardFace(card, { fresh = false, size = "" } = {}) {
  const el = document.createElement("div");
  const sizeClass = size === "hand" ? " is-hand" : size === "tiny" ? " is-tiny" : size === "large" ? " is-large" : "";
  el.className = `card${card.up ? " is-up" : " is-down"}${fresh ? " is-fresh" : ""}${sizeClass}${card.selected ? " is-selected" : ""}`;
  if (!card.up) return el;
  el.dataset.suit = card.suit;
  const corner = document.createElement("div");
  corner.className = "corner";
  corner.textContent = card.rank;
  const pip = document.createElement("div");
  pip.className = "pip";
  pip.textContent = SUIT[card.suit] || "";
  el.append(corner, pip);
  return el;
}

function visualSlots(seats, myPlace) {
  const slots = { top: null, left: null, right: null, bottom: null };
  const origin = Number.isInteger(myPlace) ? myPlace : 1;
  for (const seat of seats) {
    const offset = (seat.place - origin + PLACE_COUNT) % PLACE_COUNT;
    const slot = SLOT_ORDER[offset];
    if (slot) slots[slot] = seat;
  }
  return slots;
}

function historyLine(entry, handNumber) {
  const names = (entry.players || [])
    .slice()
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
    .map((player) => player.name)
    .filter(Boolean);
  return `${handNumber} · ${names.join(" → ")}`;
}

export function createTableView(root, { code, onAction, onMove, onKick, onToggleCard }) {
  let historyOpen = false;
  let lastModel = null;
  let reordering = false;
  let detailId = null;
  let overlayMode = null;
  let kickId = null;
  let kickGuard = 0;
  let winGlowHandId = null;
  let activePopup = null;

  const screen = document.createElement("section");
  screen.className = "table-screen";
  const top = document.createElement("header");
  top.className = "topbar";
  const codeLine = document.createElement("div");
  codeLine.className = "code-line";
  const tools = document.createElement("div");
  tools.className = "code-tools";
  const moveButton = document.createElement("button");
  moveButton.type = "button";
  moveButton.textContent = "Đổi chỗ";
  moveButton.hidden = true;
  const historyButton = document.createElement("button");
  historyButton.type = "button";
  historyButton.textContent = "Lịch sử";
  tools.append(moveButton, historyButton);
  codeLine.append(createRoomCluster(code), tools);
  const rulesInfo = document.createElement("button");
  rulesInfo.type = "button";
  rulesInfo.className = "rules-info";
  rulesInfo.textContent = "i";
  rulesInfo.setAttribute("aria-label", "Luật phòng");
  rulesInfo.title = "Luật phòng";
  top.append(codeLine, rulesInfo);

  const status = document.createElement("p");
  status.className = "status";
  status.setAttribute("role", "status");
  status.hidden = true;
  const felt = document.createElement("div");
  felt.className = "felt";
  const board = document.createElement("div");
  board.className = "board";
  const history = document.createElement("div");
  history.className = "history";
  history.hidden = true;
  const myHand = document.createElement("div");
  myHand.className = "my-hand";
  myHand.hidden = true;
  felt.append(board, myHand, history);

  const bar = document.createElement("div");
  bar.className = "action-bar";
  const deal = document.createElement("button");
  deal.type = "button";
  styleButton(deal, { tone: "green", shape: "wide" });
  deal.textContent = "Chia bài";
  deal.hidden = true;
  const readyBtn = document.createElement("button");
  readyBtn.type = "button";
  styleButton(readyBtn, { tone: "white", shape: "wide" });
  readyBtn.hidden = true;
  const passBtn = document.createElement("button");
  passBtn.type = "button";
  passBtn.classList.add("action-pass");
  styleButton(passBtn, { tone: "red", shape: "wide" });
  passBtn.textContent = "Bỏ lượt";
  passBtn.hidden = true;
  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.classList.add("action-play");
  styleButton(playBtn, { tone: "green", shape: "wide" });
  playBtn.textContent = "Đánh";
  playBtn.hidden = true;
  bar.append(deal, readyBtn, passBtn, playBtn);
  screen.append(top, status, felt, bar);

  function clearPopupState() {
    activePopup = null;
    overlayMode = null;
    detailId = null;
    kickId = null;
  }

  function closeOverlay() {
    const popup = activePopup;
    clearPopupState();
    popup?.close();
  }

  function openTablePopup({ title, body, sheetClass = "", mode, allowOutsideClose }) {
    if (activePopup) {
      const prev = activePopup;
      clearPopupState();
      prev.close();
    }
    overlayMode = mode;
    activePopup = openPopup({
      title,
      body,
      sheetClass,
      allowOutsideClose,
      onClose: clearPopupState,
    });
    return activePopup;
  }

  function confirmKick(seat) {
    kickId = seat.id;
    kickGuard = Date.now();
    detailId = null;
    const choice = document.createElement("label");
    choice.className = "kick-choice";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = true;
    const text = document.createElement("span");
    text.textContent = "Ngăn người này vào lại";
    choice.append(box, text);
    const yes = document.createElement("button");
    yes.type = "button";
    styleButton(yes, { tone: "red", shape: "wide" });
    yes.textContent = "Mời ra";
    yes.addEventListener("click", () => {
      onKick(seat.id, box.checked);
      closeOverlay();
    });
    const no = document.createElement("button");
    no.type = "button";
    styleButton(no, { tone: "green", shape: "wide" });
    no.textContent = "Hủy";
    no.addEventListener("click", () => closeOverlay());
    openTablePopup({
      title: `Mời ${seat.name} ra khỏi phòng?`,
      body: [choice, yes, no],
      mode: "kick",
      allowOutsideClose: () => Date.now() - kickGuard >= 400,
    });
  }

  function detailBody(seat) {
    const nodes = [];
    const wins = document.createElement("p");
    wins.textContent = `Thắng: ${seat.wins}`;
    nodes.push(wins);
    if (seat.label && !seat.replayed) {
      const score = document.createElement("p");
      score.textContent = seat.label;
      nodes.push(score);
    }
    return nodes;
  }

  function detailTitle(seat) {
    const title = document.createElement("span");
    title.className = "detail-name";
    if (seat.isHostSeat) title.append(hostCrown("detail-crown"));
    title.append(document.createTextNode(seat.name));
    return title;
  }

  function fillDetail(seat, model) {
    detailId = seat.id;
    if (overlayMode === "detail" && activePopup) {
      activePopup.setTitle(detailTitle(seat));
      activePopup.setBody(detailBody(seat));
      return;
    }
    openTablePopup({
      title: detailTitle(seat),
      body: detailBody(seat),
      mode: "detail",
    });
  }

  rulesInfo.addEventListener("click", () => {
    openRulesView(lastModel?.rules);
  });

  moveButton.addEventListener("click", () => {
    reordering = !reordering;
    detailId = null;
    if (overlayMode === "detail") closeOverlay();
    if (lastModel) render(lastModel);
  });
  historyButton.addEventListener("click", () => {
    historyOpen = !historyOpen;
    if (historyOpen) reordering = false;
    if (!historyOpen && overlayMode === "history") closeOverlay();
    if (lastModel) render(lastModel);
  });
  deal.addEventListener("click", () => onAction("deal"));
  readyBtn.addEventListener("click", () => {
    const name = readyBtn.dataset.action;
    if (name) onAction(name);
  });
  playBtn.addEventListener("click", () => onAction("play"));
  passBtn.addEventListener("click", () => onAction("pass"));

  function playLogBody(model) {
    const list = document.createElement("div");
    list.className = "play-log";
    const entries = model.playLog || [];
    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "Chưa có nước nào.";
      list.append(empty);
      return list;
    }
    for (const entry of entries) {
      if (entry.kind === "break") {
        const rule = document.createElement("hr");
        rule.className = "play-log-break";
        rule.setAttribute("aria-label", "Vòng mới");
        list.append(rule);
        continue;
      }
      const row = document.createElement("article");
      row.className = "play-log-row";
      const name = document.createElement("strong");
      const order = typeof entry.order === "number" ? entry.order : "";
      const who = entry.name || "";
      if (entry.kind === "pass") {
        name.textContent = order ? `${order}. ${who} · Bỏ` : `${who} · Bỏ`;
        row.append(name);
      } else {
        name.textContent = order ? `${order}. ${who}` : who;
        const cards = document.createElement("div");
        cards.className = "play-log-cards";
        for (const card of entry.cards || []) {
          cards.append(cardFace({ ...card, up: true }, { size: "hand" }));
        }
        row.append(name, cards);
      }
      list.append(row);
    }
    return list;
  }

  function showPlayLog(model) {
    detailId = null;
    kickId = null;
    if (overlayMode === "plays" && activePopup) {
      activePopup.setTitle("Các nước đi");
      activePopup.setBody(playLogBody(model));
      return;
    }
    openTablePopup({
      title: "Các nước đi",
      body: playLogBody(model),
      mode: "plays",
    });
  }

  function showHistory(entry, handNumber) {
    detailId = null;
    kickId = null;

    function paintPlayers() {
      const nodes = [];
      if (entry.deck?.length) {
        const head = document.createElement("div");
        head.className = "history-detail-head";
        const deckBtn = document.createElement("button");
        deckBtn.type = "button";
        styleButton(deckBtn, { tone: "yellow", shape: "square" });
        deckBtn.classList.add("history-deck-btn");
        deckBtn.setAttribute("aria-label", "Xem bộ bài đã xào");
        deckBtn.innerHTML = DECK_ICON;
        deckBtn.addEventListener("click", paintDeck);
        head.append(deckBtn);
        nodes.push(head);
      }
      const list = document.createElement("div");
      list.className = "history-list";
      const players = (entry.players || []).slice().sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
      const historyLast = typeof entry.lastRank === "number"
        ? entry.lastRank
        : Math.max(0, ...players.map((player) => player.rank ?? 0));
      for (const player of players) {
        const row = document.createElement("article");
        row.className = "history-player";
        const name = document.createElement("strong");
        const label = rankLabel(player.rank ?? 0, players.length, historyLast);
        name.textContent = `${label} · ${player.name}`;
        row.append(name);
        list.append(row);
      }
      nodes.push(list);
      if (overlayMode === "history" && activePopup) {
        activePopup.setTitle(historyLine(entry, handNumber));
        activePopup.setBody(nodes);
        return;
      }
      openTablePopup({
        title: historyLine(entry, handNumber),
        body: nodes,
        sheetClass: "is-history",
        mode: "history",
      });
    }

    function paintDeck() {
      if (!activePopup || overlayMode !== "history") return;
      const head = document.createElement("div");
      head.className = "history-detail-head";
      const back = document.createElement("button");
      back.type = "button";
      styleButton(back, { tone: "white", shape: "square" });
      back.classList.add("history-deck-back");
      back.setAttribute("aria-label", "Quay lại chi tiết ván");
      back.innerHTML = chevronIcon("left");
      back.addEventListener("click", paintPlayers);
      head.append(back);
      const hint = document.createElement("p");
      hint.className = "history-deck-hint";
      hint.textContent = "Thứ tự từ trên xuống: lá đầu chia trước, theo chỗ 1 → 4, mỗi vòng một lá, đủ 13 vòng.";
      const grid = document.createElement("div");
      grid.className = "history-deck-grid";
      entry.deck.forEach((card, index) => {
        const cell = document.createElement("div");
        cell.className = "history-deck-card";
        const num = document.createElement("span");
        num.textContent = String(index + 1);
        cell.append(num, cardFace({ ...card, up: true }, { size: "tiny" }));
        grid.append(cell);
      });
      activePopup.setTitle("Bộ bài đã xào");
      activePopup.setBody([head, hint, grid]);
    }

    paintPlayers();
  }

  function fillHistory(model) {
    history.replaceChildren();
    const list = document.createElement("div");
    list.className = "history-list";
    if (model.history.length === 0) {
      const empty = document.createElement("button");
      empty.type = "button";
      empty.className = "history-row";
      empty.disabled = true;
      empty.textContent = "Chưa có lịch sử trận đấu";
      list.append(empty);
      history.append(list);
      return;
    }
    model.history.forEach((item, index) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "history-row";
      const handNumber = model.history.length - index;
      row.textContent = historyLine(item, handNumber);
      row.addEventListener("click", () => showHistory(item, handNumber));
      list.append(row);
    });
    history.append(list);
  }

  function paintSeat(cell, seat, model, slotName) {
    if (!seat) {
      cell.classList.add("is-empty");
      return;
    }
    const waiting = model.phase === "lobby" || model.phase === "result";
    const readySeat = waiting && ((model.phase === "lobby" && seat.ready) || seat.replayed);
    if (seat.isHostSeat) cell.append(hostCrown());
    if (seat.isMe) cell.classList.add("is-me");
    if (seat.isHostSeat) cell.classList.add("is-host");
    if (readySeat) cell.classList.add("is-ready");
    if (seat.turn && model.phase === "play") cell.classList.add("is-turn");
    if (seat.fresh && (model.phase === "dealing" || model.phase === "shuffling")) {
      cell.classList.add("is-deal-pulse");
    }
    if (seat.rankTone && !seat.replayed) {
      cell.classList.add("is-rank", `is-rank-${seat.rankTone}`);
      if (seat.top && model.phase === "result" && model.handId !== winGlowHandId) {
        cell.classList.add("is-rank-glow");
      }
    }
    const head = document.createElement("div");
    head.className = "seat-head";
    const name = document.createElement("strong");
    name.textContent = seat.name;
    head.append(name);
    cell.append(head);
    if (seat.watching) cell.classList.add("is-watching");
    if (seat.label) {
      const note = document.createElement("p");
      note.className = "meta";
      if (seat.watching) {
        note.classList.add("is-watching");
        note.setAttribute("aria-label", "Chỉ xem");
        note.title = "Chỉ xem";
      }
      if (seat.rankTone) note.classList.add(`is-rank-${seat.rankTone}`);
      note.textContent = seat.label;
      cell.append(note);
    }
    if (reordering) {
      if (!seat.isMe && onKick) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "seat-kick";
        styleButton(remove, { tone: "red", shape: "square" });
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Mời ra");
        remove.addEventListener("click", (event) => {
          event.stopPropagation();
          confirmKick(seat);
        });
        cell.append(remove);
      }
      const actions = document.createElement("div");
      actions.className = "seat-actions";
      for (const move of MOVE_STEP[slotName] || []) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "seat-move";
        styleButton(button, { tone: "green", shape: "square" });
        button.innerHTML = chevronIcon(move.dir);
        button.setAttribute("aria-label", move.label);
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          onMove(seat.id, move.step);
        });
        actions.append(button);
      }
      cell.append(actions);
    } else {
      cell.addEventListener("click", () => {
        detailId = seat.id;
        fillDetail(seat, model);
      });
    }
  }

  function render(model) {
    lastModel = model;
    if (!model.canReorder) reordering = false;
    if (!screen.isConnected) root.replaceChildren(screen);
    status.hidden = !model.notice;
    status.textContent = model.notice || "";
    if (historyOpen) reordering = false;
    moveButton.hidden = !model.canReorder || historyOpen;
    moveButton.textContent = reordering ? "Xong" : "Đổi chỗ";
    moveButton.classList.toggle("is-on", reordering);
    historyButton.textContent = historyOpen ? "Đóng" : "Lịch sử";
    history.hidden = !historyOpen;
    board.hidden = historyOpen;
    if (historyOpen) fillHistory(model);

    const mine = model.seats.find((seat) => seat.isMe);
    const dealing = model.phase === "dealing" || model.phase === "shuffling";
    myHand.replaceChildren();
    myHand.hidden = historyOpen || !mine || !model.hand?.length;
    if (!myHand.hidden) {
      const grid = document.createElement("div");
      grid.className = "my-hand-cards";
      for (const card of model.hand) {
        const el = cardFace(card, { size: "hand", fresh: Boolean(card.fresh) });
        if (!dealing) {
          el.classList.add("is-selectable");
          el.addEventListener("click", () => onToggleCard?.(card.id));
        }
        grid.append(el);
      }
      const clearCard = document.createElement("div");
      clearCard.className = "card is-hand is-up is-clear";
      clearCard.setAttribute("role", "button");
      clearCard.setAttribute("aria-label", "Bỏ chọn tất cả");
      clearCard.title = "Bỏ chọn tất cả";
      if (!dealing && model.phase === "play") {
        clearCard.classList.add("is-selectable");
        clearCard.tabIndex = 0;
        clearCard.addEventListener("click", () => onAction("clearSelection"));
        clearCard.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onAction("clearSelection");
          }
        });
      }
      grid.append(clearCard);
      myHand.append(grid);
    }

    board.replaceChildren();
    const myPlace = mine?.place || 1;
    const slots = visualSlots(model.seats, myPlace);
    for (const slotName of ["top", "left", "right", "bottom"]) {
      const cell = document.createElement("article");
      cell.className = `seat slot-${slotName}`;
      paintSeat(cell, slots[slotName], model, slotName);
      board.append(cell);
    }

    const pileCell = document.createElement("div");
    pileCell.className = "pile-cell slot-pile";
    if (dealing) {
      // Bàn chung lúc chia: không hiện bộ bài / lá.
    } else if (model.pile?.length) {
      const row = document.createElement("div");
      row.className = "pile-cards";
      for (const card of model.pile) row.append(cardFace(card, { size: "tiny" }));
      pileCell.append(row);
    } else if (model.phase === "play") {
      const hint = document.createElement("p");
      hint.className = "pile-hint";
      hint.textContent = model.freePlay ? "Vòng mới" : "";
      if (hint.textContent) pileCell.append(hint);
    }
    const canOpenPlays = (model.playLog?.length || 0) > 0 && !model.shuffling && model.phase !== "dealing";
    if (canOpenPlays) {
      pileCell.classList.add("is-clickable");
      pileCell.setAttribute("role", "button");
      pileCell.tabIndex = 0;
      pileCell.setAttribute("aria-label", "Xem các nước đi");
      pileCell.addEventListener("click", (event) => {
        event.stopPropagation();
        showPlayLog(model);
      });
      pileCell.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          showPlayLog(model);
        }
      });
    }
    board.append(pileCell);

    if (model.phase === "result" && model.handId !== winGlowHandId) winGlowHandId = model.handId;
    if (model.phase !== "result") winGlowHandId = null;
    if (overlayMode === "kick" && kickId && !model.seats.some((item) => item.id === kickId)) closeOverlay();
    if (!reordering && overlayMode === "kick") closeOverlay();
    if (overlayMode === "plays") {
      showPlayLog(model);
    } else if (overlayMode !== "kick" && overlayMode !== "history" && detailId) {
      const seat = model.seats.find((item) => item.id === detailId);
      if (seat) fillDetail(seat, model);
      else closeOverlay();
    }

    deal.hidden = !model.showDeal;
    deal.disabled = !model.canDeal;

    const readyAction = model.action === "ready" || model.action === "replay"
      ? model.action
      : null;
    const readyDone = model.action === "ready-done" || model.action === "replay-done";
    const readyLocked = model.action === "replay-locked";
    const spectating = model.action === "spectate";
    readyBtn.hidden = !(readyAction || readyDone || readyLocked || spectating);
    readyBtn.disabled = readyDone || readyLocked || spectating;
    readyBtn.dataset.action = readyAction || "";
    readyBtn.textContent = spectating
      ? "Chỉ xem"
      : readyDone || readyLocked
        ? "Đã sẵn sàng"
        : "Sẵn sàng";

    const playing = model.action === "play";
    playBtn.hidden = !playing;
    passBtn.hidden = !playing;
    playBtn.disabled = !model.canPlay;
    passBtn.disabled = !model.canPass;
  }

  function renderWaiting() {
    if (!screen.isConnected) root.replaceChildren(screen);
    status.hidden = false;
    status.textContent = "Đang vào phòng...";
    board.replaceChildren();
    myHand.replaceChildren();
    myHand.hidden = true;
    history.hidden = true;
    deal.hidden = true;
    readyBtn.hidden = true;
    playBtn.hidden = true;
    passBtn.hidden = true;
    closeOverlay();
  }

  styleButton(moveButton, { tone: "white", shape: "wide" });
  styleButton(historyButton, { tone: "white", shape: "wide" });

  return { render, renderWaiting };
}
