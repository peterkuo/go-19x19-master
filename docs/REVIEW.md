# 產品評審團審查意見：`go-19x19-master`

> 修繕進度：已於 v003 完成 Top 3 與關鍵 Bug 修繕
> 審閱日期：2026-12-26｜審閱模式：多觀點產品評審團（唯讀審閱，未修改任何程式碼）
> 綜合評分：**83 / 100**（🟡 75-89 堪用待打磨）｜美學 86 · 介面合理性 80 · 極簡 76 · 傳播 84 · 護城河 91
> 一句總評：引擎把 KataGo WebGPU 塞進純靜態網頁是真功夫，可惜死子領地接線沒吃滿大師算力、主頁分析按鈕又自己拆成兩套自打嘴巴。

---

## 1. 一句總評與五維短評

這是一款**引擎護城河點滿、但首屏與分析入口還沒做完最後減法的純靜態棋類佳作**：在零後端瀏覽器手寫 WGSL 跑官方 KataGo `b20c256x2` 加上手機 19 路放大鏡極具誠意，可惜主畫面的「形勢估算」與「評估」雙軌分家、低頻設定外露，加上 `ai.js` 領地／死子接線沒真正吃滿 `b20c256`，讓 83 分的體質差臨門一腳跨進 90+ 精品。

| 審查維度 | 分數 | 一句短評 |
| --- | :---: | --- |
| 🎨 美學與視覺氣質 | **86** | 和紙色系、墨綠強調色、SVG 棋子立體層次與 `tabular-nums` 極具無印禪意；唯獨頂欄膠囊與三層底欄讓手機版略顯緊湊。 |
| 🖐️ 介面與互動合理性 | **80** | 手機 5×5 放大鏡＋兩段確認超神，但 `#territoryBtn` 僅 28px 高未達熱區底線，`ai.js` 下載失敗鎖死與死活題暴雷也扣分。 |
| ✂️ 80/20 極簡與 KISS | **76** | 受限棋類憲法必須保留完整工具，但主畫面 8 鍵底欄外露 `#evalStrengthSelect`、模式選單又重複「分享」，加上工程師腔快取字樣，仍有明顯減法空間。 |
| 🚀 病毒傳播與分享力 | **84** | R053 原生分享＋PNG 帶圖分享＋QR＋P2P 觀戰室完整度極高；若分享圖能疊加 KataGo 勝率徽章，社群吸睛度會再跳一級。 |
| 🛡️ 差異化護城河 | **91** | 零 CDN 純前端原生 WGSL 跑 44.8 MB KataGo 分片權重＋自動降級 `b6c96`＋2.96 MB 離線單檔，技術壁壘幾乎是同類網頁棋盤天花板。 |

---

## 2. 七問直擊

### 1. 賣點是什麼？誰在什麼情境下最受益？
- **核心賣點**：免裝 App、免伺服器、在瀏覽器本機 GPU（WebGPU）直接對戰與覆盤官方 **KataGo `b20c256x2`**（行動端與無 GPU 自動降級 `b6c96`），同時兼具 19 路防誤觸放大鏡與 P2P 4 碼觀戰房。
- **最受益對象與情境**：① 桌機端想用免費零門檻工具做 **KataGo 級覆盤／研究變化**的業餘段位棋友；② 通勤用手機下 19 路、受夠小螢幕手指遮擋誤點的棋友；③ 教師／社團臨時開房間實戰示範並讓 8 位學生掃 QR 觀戰。
- **模糊之處**：打開首頁預設為 **L3 輕量引擎**，畫面上沒有任何地方優雅告知「切到 L6 或按 ◎ 評估即可啟用 44.8 MB KataGo WebGPU」。一般玩家若沒看 `README.md`，會以為它只是另一個普通 19 路網頁圍棋，最貴的護城河反而藏在背後。

### 2. 操作方式與介面配置合理、最佳化了嗎？
- **動線與熱區**：
  - 桌機兩欄佈局（左盤右控）流暢；手機端 `#boardLoupe`（5×5 十字準星放大鏡）與 `#touchConfirmBar` 精準解決 19×19 在 `390px` 螢幕單格僅約 `18px` 的先天痛點，且支援 `Esc` 取消與「？」開關切換，體驗極佳。
  - **高頻誤觸風險**：`.status-right` 裡的 `#territoryBtn`（形勢估算）套用 `.mini-pill` 只有 **`height: 28px`**（`style.css` L176），遠低於 `--tap-min: 44px` 規範，就緊鄰 `#capturesInfo` 與頂欄下拉區，拇指極易點偏。
- **手機首屏擁擠度**：
  - 在 `≤ 440px` 手機寬度，`.topbar` 強制折成兩列（約 `96px`），依序接著 `.status-bar`（`~52px`）、`#moveLog`（`40px`）、棋盤（`~366px`），以及 **3 排高的 `#playBar`**（`~150px`）。還沒算進 `#katagoBar` 或 `#scoringBanner` 就已經逼近 `720px`，只要一觸發下載進度條或進入點目，底部「新局／模式」就會被擠出螢幕下緣。
  - 且 `#moveLog` 在手機版放在「狀態列與棋盤之間」，實戰時反而把棋盤往下推，增加手指在狀態與棋盤間穿梭的視覺阻礙。
- **回饋與狀態異常（實碼落差）**：
  - `ai.js` 的 `ensureModelLoaded()` 一旦因斷網或切頁導致 44.8 MB 分片下載失敗，`loadPromise` **沒有在 `.catch()` 清回 `null`**，使用者按再多次 `◎ 評估` 或切 L6 都會永遠卡在失敗狀態直到重整網頁。
  - 初次點擊 `◎ 評估` 時，若正在下載 `b20c256`，`#evalBtn` 本身無讀取中指示，只靠上方突然跳出的 `#katagoBar` 撐開版面（且沒有取消下載鈕），在行動網路或慢速環境下會讓人誤以為按鈕失靈。

### 3. KISS 了嗎？最簡了嗎？
- **主頁 80/20 檢視（HTML 89 按鈕、12 個 `<select>`）**：
  - `#playBar` 塞了 8 個操作件，其中第二排硬把 `#evalStrengthSelect`（快速／深入／極致）常駐在主畫面佔掉將近半行。對 80% 玩家來說，「開啟／關閉評估」是高頻決策，「算力深度」則是低頻偏好，理應收進「？」設定區或點開評估後才浮現。
  - **分析雙頭馬車**：頂部 `.status-right` 放一個 `#territoryBtn`（「形勢估算」），底部 `#playBar` 又放一個 `#evalBtn`（「◎ 評估」），兩者都在算盤面優劣，卻拆在畫面一上一下，心智負擔重。
- **選單冗餘與去工程師腔**：
  - `#modesDialog` 內同時存在 `#ioModeBtn`（「存取 SGF 與棋譜」）與 `#notationModeBtn`（「分享與棋譜」，點擊後只是轉觸發右上角 `#quickShareBtn`），而 `#shareDialog` 裡的 `#copyNotationBtn` 又跟 `#ioDialog` 裡的 `#ioCopySgfBtn` 重複，同一個 SGF 複製動作多達三個入口。
  - `#helpDialog` 內的 `#katagoCacheStatus` 直接顯示 `b20c256 · WEBGPU | Cache: b20=0.0MB, b6=2.0MB`，旁邊按鈕寫著 `載入本機 .fp16.bin`（`#katagoLocalFileInput`），對一般棋友來說宛如後台除錯面板。

### 4. 有達到預期的目標嗎？（宣稱 vs 實作落差）
- **多數達標且驗證紮實**：MIT 授權、44.8 MB 四片裝 SHA-256 校驗、18 語系、2.96 MB 隔離單檔 `offline.html`、R053 分享、錯誤逃生條與 P2P 觀戰室皆已落實且有 `AUDIT_REPORT.md` 實測紀錄。
- **抓出 4 個關鍵實作落差**：
  1. **KataGo `b20c256` 沒接進領地與死子判定（`ai.js` L387–396）**：`estimateTerritory` 不管 `Net.isLoaded()` 真假都直接回傳 `Lite.estimateTerritory`；更誇張的是 `estimateDeadStones` 明確寫著 `if (!Net.isLoaded() || activeModelId !== 'b6c96') return Lite.estimateDeadStones(state)`——意思是桌機好不容易載完 44.8 MB 的旗艦 `b20c256`，點目抓死子竟然反而退回啟發式 `Lite`！
  2. **CPU 評估檔位名實不符（`ai.js` L373–376）**：無 WebGPU 走 `b6c96` 時，選「快速 (200ms)」跟「深入 (450ms)」都只跑 **2 次神經網路評估**，體感幾乎沒差別；而「極致 (950ms)」在 19 路開局也只跑 4 次（WebGPU 為 16 次），「極致」名號過於誇張。
  3. **死活題猜棋直接暴雷正解（`classics.js` L176–217 & `app.js` L1116）**：在 `#studyBar` 開啟「猜棋模式 (`#studyGuessBtn`)」時，`#studyNote` 依然掛在標題下方，而「死活題 2」說明直接寫著「黑先點中 P19 要害」、「死活題 3」直接寫著「佔據二之二（B18）」，完全破梗。
  4. **結束打譜漏還原規則（`app.js` L1831）**：`#studyExitBtn` 重建棋局時只傳了 `komi: defaultKomi`，漏傳 `ruleset: defaultRule`（和 `v002` 修掉的 `setupStartBtn` 是同一類殘留 Bug）。

### 5. 有更好的做法嗎？（跳脫現狀的結構升級）
- **把「AI 評估」整併為單一分析視圖**：將「形勢估算 (`#territoryBtn`)」收編為開啟 `◎ 評估` 時同步顯示（或在棋盤角落切換圖層），把 `#evalStrengthSelect` 收進「？」，主畫面底欄 `#playBar` 就能從 **3 排瘦身成 2 排**：第一排「↶ 悔棋｜↷ 前進｜⇅ 換手｜⏭ 虛手」，第二排「◎ 評估｜↺ 新局｜☰ 模式」，手機首屏立刻多出約 `50px` 呼吸空間。
- **讓 `b20c256` 真正接管「實時領地＋死子＋覆盤勝率曲線」**：打通 `KataGoNet` 的 `ownership` 輸出給 `b20c256` 使用，並在 `#moveLog` 或狀態列提供「一鍵看整局關鍵轉折」，才對得起 `19×19 Go Master` 的「Master」名號。

---

## 3. 六大評審犀利點評

- 🎨 **美學與視覺總監**：和紙暖白底色與木紋 SVG 盤面質感是全場模範生，但 `.status-right` 硬塞一顆 `28px` 膠囊 `#territoryBtn` 像衣服上多縫的補丁，拿掉它改由 `◎ 評估` 統籌，整張畫面的無印極簡氣場立刻回來。
- 🖐️ **互動與介面合理性審查員**：手機 5×5 放大鏡與兩段確認做得極好，但 `ai.js` 的 `loadPromise` 失敗不重設、下載 44.8 MB 沒取消鍵、`#territoryBtn` 只有 `28px` 高、加上手機版 `#moveLog` 卡在盤面上面，都是實戰會立刻撞牆的硬傷。
- ✂️ **80/20 減法極簡師**：`#playBar` 八個元件外露 `#evalStrengthSelect`，`#modesDialog` 的「分享與棋譜」根本是右上角 `#quickShareBtn` 的分身，而「？」裡的 `b20=0.0MB, b6=2.0MB` 與 `.fp16.bin` 更是沒人看得懂的開發者後台語氣——全數收斂會清爽至少兩成。
- 🚀 **病毒傳播與分享顧問**：R053 雙層分享＋QR＋帶局網址已經做到 85 分了，但最能幫這支 App 出圈的畫面其實是「**KataGo 特級大師給出的前 3 選點與勝率圖**」，現在按「分享棋盤圖」如果沒把評估圓圈跟這局的 KataGo 勝率一起畫進 PNG，就只是普通靜態棋盤照而已。
- 😈 **魔鬼代言人**：你花 44.8 MB 下載「特級大師 KataGo `b20c256x2`」，結果點目判死子 (`estimateDeadStones`) 居然寫死 `activeModelId !== 'b6c96'` 直接跳回土砲啟發式、領地估算 (`estimateTerritory`) 也永遠不看 KataGo——這就像買了法拉利引擎卻只在打倒車檔時切換回腳踏車鏈條！
- 🎯 **領域／目標族群專家**：支援中日規則（0/0.5/5.5/6.5/7.5 貼目＋2–9 讓子）、劫爭標記與 SGF 匯入很對圍棋人胃口；但「死活題 2、3」在猜棋模式下把答案 `P19`、`B18` 直接寫在 `#studyNote` 裡給玩家看，任何圍棋老師看到都會笑出來。

> **評審衝突點標註**：**✂️ 極簡師**主張把 `#moveLog` 與 `#territoryBtn` 都從手機首屏拿掉或收進摺疊列以保住盤面呼吸感；**🎯 領域專家**則提醒圍棋對局中途常需點手數回看劫材與上一手位置（尤其手機無滑鼠懸停），折衷解法是**保留 `#moveLog`，但在手機版改放到 `#playBar` 底下**（與桌機版「先操作、後棋譜」的視覺邏輯一致），既不搶首屏也不犧牲覆盤效率。

---

## 4. 🏆 Top 3 最該改的高槓桿升級建議

1. **接通 `b20c256` 真實領地／死子並修復 `loadPromise` 死鎖（`ai.js`）**
   - **哪裡改**：`ai.js` 的 `ensureModelLoaded`（L116–198）、`estimateTerritory`（L387）與 `estimateDeadStones`（L392）。
   - **怎麼改**：下載失敗時在 `.catch()` 清空 `loadPromise = null` 並顯示錯誤提示讓用戶可重試；移除 `activeModelId !== 'b6c96'` 的人工限制，讓已載入的 `b20c256` 也能用 `Net.evaluate(E, state).ownership` 做即時領地與死子判定；順手把 `app.js` L1831 `#studyExitBtn` 補回 `ruleset: defaultRule`。
   - **爽度**：投入不到 20 行程式碼，直接修掉旗艦功能「斷網即死＋點目沒吃滿大師算力」的根本缺陷。

2. **主畫面減重 2→1 分析入口，釋放手機首屏高度（`index.html` + `style.css` + `app.js`）**
   - **哪裡改**：移除 `.status-right` 僅 `28px` 高的 `#territoryBtn`，改在 `◎ 評估 (#evalBtn)` 開啟時同步顯示領地熱區（或於其旁整合）；將 `#evalStrengthSelect`（「快速／深入／極致」）移進 `#helpDialog` 的 `.prefs-box` 偏好設定區，讓 `#playBar` 第二排從 `[evalBtn + select]` 搭配 `[newGame + menu]` 變成整齊單排 3 鍵（`◎ 評估｜↺ 新局｜☰ 模式`）；手機版 CSS 將 `#moveLog` 排至 `#playBar` 之後。
   - **爽度**：一次消滅未達 `44px` 的誤觸熱區、消除「形勢估算 vs 評估」雙重疑惑，並讓 390px 手機首屏多出約 `60px` 安全空間不再怕彈出橫幅擠爆底欄。

3. **清理選單冗餘與去工程師腔，並修掉死活題猜棋暴雷（`index.html` + `app.js` + `classics.js`）**
   - **哪裡改**：
     - `#modesDialog` 移除與右上角 `#quickShareBtn` 功能完全重複的 `#notationModeBtn`（保留 6 個清晰選項），避免「分享」與「SGF」在三個彈窗互相打架。
     - `#helpDialog` 內的 `#katagoCacheStatus` 改成人話（例如：「已就緒：特級大師模型 (WebGPU) · 已快取 44.8 MB」），「載入本機 `.fp16.bin`」改為「手動匯入離線模型檔（進階）」。
     - `app.js` 在 `studyGuessMode === true` 時自動隱藏 `#studyNote`（或等答對該題最後一手才顯示詳解），避免 `P19`、`B18` 直接破梗。
   - **爽度**：幾乎零風險純文案與顯示邏輯微調，馬上讓產品從「工程師展示品」升級成「給棋友用的專業工具」。

---

## 5. 💎 最值得保留、千萬別改壞的原亮點

- **手機 19×19「5×5 十字準星放大鏡＋兩段式確認」**（`#boardLoupe` + `#touchConfirmBar`）：這是把 19 路圍棋真正做到手機單手可玩的靈魂設計，手感遠勝一般網頁縮放棋盤，絕對不能拔掉或改成雙指縮放。
- **純靜態原生 WGSL KataGo 分片架構＋自動降級機制**（`vendor/katago/katago-net.js` + `ai.js`）：44.8 MB 切 4 片完美閃過 GitHub 容量限制、IndexedDB 永久快取、手機自動切換 `b6c96` 防崩潰，加上 2.96 MB 無連網隔離版 `offline.html`，是本專案最無可取代的核心價值。
- **棋類憲法級完整規格與防禦性底線**：包含 `schemaVersion` 雙向容錯儲存、`#errorEscapeBar` 不擠版逃生條、原生分享＋PNG＋QR＋P2P 觀戰室，以及極致節制的無印和紙盤面美學。

---

## 6. 📋 給開發窗口的討論起手式（精準改版指令）

> 請針對 `go-19x19-master` 進行一次精準的「**Master 實力接線＋80/20 減法打磨**」討論與排程（不動核心棋盤美學、不動 5×5 放大鏡與棋類憲法底線）：
> 1. **引擎接線修復（`ai.js` & `app.js`）**：修復 `ensureModelLoaded()` 失敗未重設 `loadPromise = null` 的卡死 Bug；解除 `estimateDeadStones` 僅限 `b6c96` 的限制並讓 `estimateTerritory` 在已載入 KataGo 時吃滿 `ownership` 推論；補齊 `#studyExitBtn` 的 `ruleset: defaultRule`。
> 2. **首屏 80/20 瘦身（`index.html`、`style.css`、`app.js`）**：討論把僅 `28px` 高的 `#territoryBtn` 整併進 `◎ 評估`、將低頻 `#evalStrengthSelect` 收進 `#helpDialog` 偏好設定、手機版將 `#moveLog` 下移至 `#playBar` 之後，讓 `#playBar` 精簡為 2 排高、徹底消除首屏高度吃緊。
> 3. **去重與去工程師腔（`index.html`、`app.js`、`locales.js`）**：移除 `#modesDialog` 冗餘的 `#notationModeBtn`；將 `#katagoCacheStatus` 的 `b20=..MB, b6=..MB` 與 `.fp16.bin` 文案白話化；並在 `studyGuessMode` 開啟時隱藏 `#studyNote` 直至解題成功，避免死活題破梗。
