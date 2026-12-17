# コーティング施工報告 QR読み取り画面

施工報告フォーム（Google Apps Script「コーティング実績」）から開く、QRコードの読み取り画面です。

## なぜ分けているか

Google は Apps Script の画面の中でカメラを使うことを制限しています。公式ガイドの方法に従い、カメラを使う部分だけを Google の外に置きます。
https://developers.google.com/apps-script/guides/support/troubleshooting

## 動き

1. フォームの「QRコードをかざして読み取る」を押すと、この画面が開く
2. QRコードの15文字目から10桁（在庫管理番号）を読み取り、開いた元のフォームにだけ返す
3. フォームが受け取ったら、この画面は自動で閉じる

顧客情報や施工記録は持たず、何も保存しません。

## 中身

| 場所 | 内容 |
| --- | --- |
| `docs/` | 公開する画面。`html5-qrcode.min.js` は 2.3.8（Apache License 2.0） |
| `form/patch.js` | フォーム（`index.html`、バージョン24）への修正内容 |
| `test/e2e.js` | 擬似カメラを使ったテスト。実行には playwright-core・qrcode と、本番フォームから取り出したHTMLが必要 |
| `test/send.js` | 送信処理のテスト（成功・保存エラー・通信断・応答なし）。必要なものは同じ |

公開先のURLを変えるときは、`form/patch.js` の `SCANNER_URL` も変えてください。
