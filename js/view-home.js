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
    "Nhập tên. Tạo phòng → chọn luật → gửi mã hoặc link cho bạn.",
    "Bạn bè mở link (tự điền mã) hoặc tick Đã có phòng, nhập mã, rồi Vào phòng.",
    "2–4 người. Mọi người Sẵn sàng; chủ phòng Chia bài khi đủ ít nhất 2 người sẵn sàng.",
  ]);
  const ruleTitle = document.createElement("h2");
  ruleTitle.textContent = "Luật";
  const rules = document.createElement("ul");
  fillList(rules, [
    "Tiến lên miền Nam. Số: 3 thấp nhất → 2 cao nhất. Chất: ♠ < ♣ < ♦ < ♥.",
    "Luôn đánh được: lẻ, đôi, sảnh (không gồm 2), ba lá. Người sau phải cùng loại và cao hơn, hoặc bỏ.",
    "Tứ quý (có thể bật tắt): đánh khi nắm cái; đè tứ quý nhỏ hơn; chặt heo lẻ và đôi heo; không chặt lá đơn thường. Tắt = cấm hết nước tứ quý.",
    "Đôi thông (có thể bật tắt): đánh 3 / 4 / 5 đôi thông khi nắm cái (không gồm đôi 2); cùng số đôi đè nhau bằng lá cao nhất. 3 chặt heo lẻ và đôi heo. 4 chặt heo lẻ, đôi heo và 3 heo. 5 cũng chặt heo lẻ, đôi heo và 3 heo; chặt thêm 3 / 4 đôi thông.",
    "Bật cả Tứ quý và Đôi thông: tứ quý chặt 3 đôi thông; 4 và 5 đôi thông chặt tứ quý.",
    "Tới trắng sau chia: tứ quý heo > sảnh rồng 3→Át (lá thứ 13 bất kỳ) > 6 đôi thông. 5 đôi thông không tới trắng. Nhiều người: so loại, rồi so Át hoặc lá cao nhất chuỗi; người không tới trắng đồng hạng Bét.",
  ]);
  guide.append(howTitle, how, ruleTitle, rules);
  screen.append(guide);

  root.replaceChildren(screen);
}
