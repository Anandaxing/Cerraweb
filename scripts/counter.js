const counter = document.getElementById("blockedCount");

export function reloadCount(number = 1) {
  let countValue = parseInt(counter.innerText);
  counter.innerText = countValue + number;
}