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
  // 写真からの読み取り：大きさと切り出しを変えながら試す（バージョン26で追加、27で高速化）
  [
`const html5QrCode = new Html5Qrcode("reader");`,
`const html5QrCode = new Html5Qrcode("reader");
// スマホの写真は大きすぎて読めないことがあるため、縮小と切り出しを変えながら読めるまで試す
async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight;
    for (const crop of [1, 0.6, 0.35]) {
      for (const size of [1000, 600, 400, 1600]) {
        const sw = w * crop, sh = h * crop;
        const rate = Math.min(1, size / Math.max(sw, sh));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(sw * rate);
        canvas.height = Math.round(sh * rate);
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
        // toBlob はフォームの中では1回に約1秒待たされるため使わない
        const bytes = Uint8Array.from(atob(canvas.toDataURL("image/png").split(",")[1]), (c) => c.charCodeAt(0));
        try {
          return await html5QrCode.scanFileV2(new File([bytes], "qr.png", { type: "image/png" }), true);
        } catch (e) { /* 次の大きさで試す */ }
      }
    }
  } finally {
    URL.revokeObjectURL(url);
  }
  return html5QrCode.scanFileV2(file, true);
}`],
  [
`const result = await html5QrCode.scanFileV2(file, true);`,
`const result = await readPhoto(file);`],
  // 送信：保存の結果を確かめてから知らせる（バージョン28で追加）
  [
`  result2.innerHTML = number + "," + person + "," + coating + "," + option + "を送信しました。";
`,
`  const summary = number + "," + person + "," + coating + "," + option;
  const controls = ["btn", "qr-live", "qr-file"].map((id) => document.getElementById(id));
  const setSending = (sending) => controls.forEach((el) => { el.disabled = sending; });
  setSending(true);
  result2.textContent = summary + "を送信しています…";
  const slowTimer = setTimeout(() => {
    result2.textContent = "⚠ 保存できたか確認できていません（" + summary + "）。電波の良い場所でしばらく待ってください。変わらないときは、シートに記録があるか確認してから、フォームを開き直してください。";
  }, 30000);

  // 保存できたことを確かめてから、表示と入力欄を切り替える
  const onSaved = () => {
  clearTimeout(slowTimer);
  setSending(false);
  result2.textContent = summary + "を送信しました。";
`],
  [
`  google.script.run
    .withFailureHandler(function (error) {
      console.log(\`"\${decodedText}"の保存に失敗しました: \${error}\`);
    })
`,
`  };
  google.script.run
    .withSuccessHandler(onSaved)
    .withFailureHandler(function (error) {
      console.error("保存エラー:", error);
      clearTimeout(slowTimer);
      setSending(false);
      // 通信が切れたときは保存できている場合もあるので、二重に記録しないよう確認を促す
      result2.textContent = String(error).includes("NetworkError")
        ? "⚠ 通信が切れたため、保存できたか確認できません（" + summary + "）。シートに記録がないことを確かめてから、もう一度送信してください。"
        : "⚠ 保存できませんでした（" + summary + "）。入力した内容は残っています。もう一度送信してください。";
    })
`],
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
