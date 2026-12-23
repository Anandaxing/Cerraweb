const counter = document.getElementById("blockedCount");

export function reloadCount(number = 1) {
  if (number != 0) {
    let countValue = parseInt(counter.innerText);
    counter.innerText = countValue + number;
    return;
  }
  counter.innerText = 0;
}

export function getCurrentCount() {
  return parseInt(counter.innerText);
}