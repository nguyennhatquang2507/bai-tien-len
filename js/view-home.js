import { createEntry } from "./shared/index.js";

function fillList(list, lines) {
  for (const line of lines) {
    const item = document.createElement("li");
    item.textContent = line;
    list.append(item);
  }
}

export function showHome(root, options) {
  const screen = createEntry(options);

  const guide = document.createElement("section");
  guide.className = "home-guide";
  const howTitle = document.createElement("h2");
  howTitle.textContent = "Cách chơi";
  const how = document.createElement("ol");
  fillList(how, [
    "Tạo phòng, cấu hình luật đặc biệt, gửi link hoặc mã cho bạn bè.",
    "Bạn bè mở link hoặc tick Đã có phòng, nhập mã, rồi Vào phòng.",
    "2–4 người. Sẵn sàng rồi chủ phòng Chia bài. Mỗi người 13 lá.",
    "Ván đầu người có lá thấp nhất đã chia đi trước (thường 3 bích). Ván sau người thắng đi trước. Chiều kim đồng hồ.",
    "Chạm lá để chọn, Đánh hoặc Bỏ. Hết bài xếp hạng; điểm từ chót +0, mỗi bậc trên +1.",
  ]);
  const ruleTitle = document.createElement("h2");
  ruleTitle.textContent = "Luật";
  const rules = document.createElement("ul");
  fillList(rules, [
    "Tiến lên miền Nam. Số: 3 thấp nhất, 2 cao nhất. Chất: ♠ < ♣ < ♦ < ♥.",
    "Đánh lẻ, đôi, sảnh, ba lá, tứ quý. Đôi thông và luật chặt cấu hình lúc tạo phòng (mặc định bật hết).",
    "Chủ phòng giữ tab mở.",
  ]);
  guide.append(howTitle, how, ruleTitle, rules);
  screen.append(guide);

  root.replaceChildren(screen);
}
