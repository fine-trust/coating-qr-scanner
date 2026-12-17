// 施工報告フォーム（Apps Script の index.html、バージョン24）への修正。
// [変更前, 変更後] の組。変更前がちょうど1か所だけ見つかるときに限って置き換える。
const SCANNER_URL = "https://fine-trust.github.io/coating-qr-scanner/";

const REPLACEMENTS = [
  // 「かざして読み取る」ボタンを追加し、撮影ボタンは予備として残す
  [
`<label style="display:block;padding:14px;margin:10px 0;background:#1a73e8;color:#fff;border-radius:6px;font-size:18px;">
            📷 QRコードを撮影する`,
`<button type="button" id="qr-live" style="padding:16px;background:#1a73e8;color:#fff;border:0;border-radius:6px;font-size:18px;">QRコードをかざして読み取る</button>
        <label style="display:block;padding:10px;margin:6px 0;color:#1a73e8;border:1px solid #1a73e8;border-radius:6px;font-size:15px;">
            📷 写真から読み取る（予備）`],
  [
`const btn = document.getElementById("btn");`,
`// かざして読み取る：Googleの外に置いた読み取り画面を開き、在庫管理番号だけを受け取る
const SCANNER_URL = "${SCANNER_URL}";
let scannerWindow = null;
document.getElementById("qr-live").addEventListener("click", () => {
  if (scannerWindow && !scannerWindow.closed) scannerWindow.close();
  scannerWindow = window.open(SCANNER_URL + "#form=" + encodeURIComponent(window.origin), "_blank");
  document.getElementById("result2").textContent = scannerWindow
    ? ""
    : "読み取り画面を開けませんでした。「写真から読み取る」を使ってください。";
});
window.addEventListener("message", (event) => {
  if (!scannerWindow || event.source !== scannerWindow) return;
  if (event.origin !== new URL(SCANNER_URL).origin) return;
  const data = event.data;
  if (!data || data.type !== "coating-qr" || !/^\\d{1,10}$/.test(data.number)) return;
  html5QrCode.clear();
  document.getElementById("result2").textContent = "";
  // QRコードは15文字目から10桁が在庫管理番号なので、同じ形にそろえて渡す
  CURRENT_TEXT = "";
  onScanSuccess(" ".repeat(14) + data.number, null);
  event.source.postMessage({ type: "coating-qr-received" }, event.origin);
});

const btn = document.getElementById("btn");`],
];

function applyPatch(source) {
  let text = source.replace(/\r\n/g, "\n");
  for (const [before] of REPLACEMENTS) {
    const count = text.split(before).length - 1;
    if (count !== 1) throw new Error("変更前の文字列が" + count + "か所あります: " + before.slice(0, 40));
  }
  for (const [before, after] of REPLACEMENTS) text = text.replace(before, () => after);
  return text;
}

if (typeof module !== "undefined") module.exports = { applyPatch, SCANNER_URL };
