# 聲懸浮實驗室｜Acoustic Levitation Lab

東華普物實驗 2-9 的雙語互動教學網站，包含聲懸浮原理、放球模擬、Arduino 實作及阻尼振盪數據分析。

## 功能

- 原理介紹：駐波、壓力節點與小球振盪。
- 模擬實驗：從供應區拖曳小球、切換節點輔助線、記錄固定換能器間距與球數，自動計算波長和聲速。
- 動手實作：接線圖、裝置照片、Arduino 程式編輯／編譯／燒錄與實驗影片量測。
- 數據分析：資料匯入、手動與自動擬合阻尼振盪、CSV 匯出。
- 繁體中文與英文介面。

## 本機執行

網站使用原生 HTML、CSS、JavaScript，無需建置步驟。安裝 Node.js 後，在專案根目錄執行：

```sh
npx --yes http-server dist -a 127.0.0.1 -p 8765 -c-1
```

開啟 <http://127.0.0.1:8765>，結束時按 `Ctrl+C`。

也可先直接開啟 `dist/index.html` 閱讀教學；需要瀏覽器安全來源的功能，請使用 localhost 或 HTTPS。

## 部署到 Vercel

本專案的 `vercel.json` 已設定靜態網站輸出目錄為 `dist`。

1. 在 Vercel 匯入此 GitHub 儲存庫。
2. Root Directory 保持儲存庫根目錄；Framework Preset 使用 **Other**。
3. 無需 Build Command 或 Install Command；Output Directory 為 **dist**。
4. 部署後測試首頁、放球模擬與數據分析。

若已有透過 Vercel Drop 建立的網站，可在該 Vercel 專案的 Git 設定中連接本儲存庫，並確認上述根目錄與輸出設定。之後推送至正式分支即可觸發部署。

參考：[Vercel 建置設定](https://vercel.com/docs/builds/configure-a-build)。

## 檔案結構

| 檔案 | 用途 |
| --- | --- |
| `dist/index.html` | 網站入口與教學內容 |
| `dist/classroom.js`、`classroom.css` | 導覽、雙語介面與主要樣式 |
| `dist/node-lab.js` | 放球及聲速量測模擬 |
| `dist/sim.js`、`sim.css` | 阻尼振盪模擬與模擬頁樣式 |
| `dist/fit.js`、`fit.css` | 數據分析及曲線擬合 |
| `dist/measurement.js` | 影片量測 |
| `dist/arduino.js`、`arduino.css` | Arduino 編輯、編譯及燒錄介面 |
| `dist/firmware/` | `.ino` 原始碼、`.hex` 韌體、來源壓縮檔及授權資訊 |
| `dist/apparatus.png`、`wiring.png` | 裝置照片與接線圖 |

## 放球模擬的定義

`L` 是兩個換能器相對端面之間的距離；`N` 是學生實際放上的小球數。
模擬採用兩端為壓力波腹的理想共振模型，間距會自動對齊共振位置。

```text
λ = 2L / N
v = fλ
```

以 `L`、`λ` 的單位為 mm、`f` 的單位為 kHz，計算所得 `v` 的單位即為 m/s。
模型使用 340 m/s 作為參考聲速。漏放小球時，換能器間距保持固定，計算出的波長與聲速會偏大。
這個教學模型不適用於任意間距或任意端點相位的實際聲場；實驗量測還受端點修正、聲場強度與量測誤差影響。

## 外部服務與硬體

- Arduino 雲端編譯使用 `https://arduino-1-5.onrender.com/api/compile`。儲存庫包含呼叫此服務的前端，不包含該編譯伺服器的原始碼或服務本身。
- 內建 `.ino` 與 `.hex` 位於 `dist/firmware/`，可下載後使用。
- USB 燒錄需要相容的 Chrome／Edge、Arduino Uno R3、序列埠權限及 HTTPS 或 localhost。
- 學生的本機影片、量測檔與瀏覽器操作狀態不屬於本儲存庫內容。

## 課程來源與第三方授權

- [東華普物實驗 2-9：聲懸浮](https://sites.google.com/gms.ndhu.edu.tw/iots/semester-ii/2-9-acoustic-levitation)
- [原課程程式](https://sites.google.com/gms.ndhu.edu.tw/iots/semester-ii/2-9-acoustic-levitation/programming-codes)
- Arduino AVR Core、AVR-LibC 等韌體依賴的來源與授權，請見 [`dist/firmware/NOTICES.txt`](dist/firmware/NOTICES.txt) 及 [`firmware-sources.zip`](dist/firmware/firmware-sources.zip)。

請保留既有的來源及授權資訊。本儲存庫未另行指定統一的開源授權。
