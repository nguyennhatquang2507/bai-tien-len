import { createDeck } from "./cards.js";
import { HAND_SIZE } from "./round.js";

const STORAGE_KEY = "bai-tien-len-deck";

function randomIndex(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const roll = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(roll);
    value = roll[0];
  } while (value >= limit);
  return value % max;
}

function shuffle(cards) {
  const next = cards.slice();
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    [next[index], next[swap]] = [next[swap], next[index]];
  }
  return next;
}

function bytesToBase64(bytes) {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
}

function base64ToBytes(text) {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

async function writeCipher(key, hands) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(hands));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(cipher)),
  }));
}

export async function createDeckBox(playerIds) {
  const deck = shuffle(createDeck());
  const hands = Object.fromEntries(playerIds.map((id) => [id, []]));
  let cursor = 0;
  for (let round = 0; round < HAND_SIZE; round += 1) {
    for (const id of playerIds) {
      hands[id].push(deck[cursor]);
      cursor += 1;
    }
  }
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  await writeCipher(key, hands);
  return {
    deck: deck.map((card) => ({ id: card.id, rank: card.rank, suit: card.suit })),
    async cardsFor(id) {
      const pack = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      const iv = base64ToBytes(pack.iv);
      const data = base64ToBytes(pack.data);
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
      const stored = JSON.parse(new TextDecoder().decode(plain));
      return stored[id].map((card) => ({ ...card }));
    },
  };
}
