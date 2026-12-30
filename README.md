# 鏡伴 Meeror｜Phase 1 前端原型

依《鏡伴 Meeror 產品規格書 V1.0》製作的手機優先響應式 Web App（繁體中文）。純 HTML / CSS / JavaScript，不需要建置工具，直接用瀏覽器開 `index.html` 即可（建議用任一靜態伺服器，例如 `npx serve .`）。

## 檔案結構

```
index.html            頁面骨架與載入順序
css/app.css           所有樣式（色彩依規格書 3.4）
assets/               hero_sky.svg（首頁橫幅）、auth_sky.svg 與 auth_clouds.svg（登入頁背景），皆為原創向量圖；以及 logo（logo_main 發光版用於登入頁；logo_flat 平面版用於首頁標頭與 favicon）
                      intro_*.webp（引導頁插畫，取自設計稿）、logo_light_400.webp（淺色背景用的 logo）
js/config.js          USE_MOCK 開關、API_BASE_URL、WS_URL、ASSET_BASE_URL
js/api.js             API 介面層：畫面只呼叫 window.Api；這裡已寫好真實 HTTP / WebSocket 版本
js/app.js             所有畫面與互動（不直接碰模擬資料）
js/mock/              ★ 模擬資料與模擬後端，接上真實後端後整個刪除
  data.js             假人物、假劇本、劇情節點、場景素材清單、聊天紀錄
  scenes.js           原型內建的向量場景圖（mock://scene/... → data URI）
  service.js          MockApi：用 localStorage 假裝資料庫、用計時器假裝即時推播
```

## 移除模擬資料、接上你的後端

1. `js/config.js`：`USE_MOCK: false`，填入 `API_BASE_URL`、`WS_URL`、`ASSET_BASE_URL`。
2. 刪除 `js/mock/` 資料夾。
3. 刪除 `index.html` 裡標註「模擬資料」的三行 `<script>`。
4. 刪除 `js/app.js` 裡的 `mockLine()` 提示列（找 `mockLine` 即可，USE_MOCK 為 false 時本來就不會顯示）。

畫面程式不需要改，只要後端回傳格式與 `js/mock/service.js` 相同。

## 需要後端實作的介面（js/api.js 的 Http 版本）

| 方法 | 建議路徑 | 說明 |
| --- | --- | --- |
| auth.oauth / forgot | GET /auth/oauth/:provider、POST /auth/password/forgot | Google、Apple 登入導向；寄送重設密碼連結。原型都沒有串接，畫面會明確說明 |
| auth.login / signup / me | POST /auth/login、POST /auth/signup、GET /me | 回傳 `{ user, token }`，token 以 Bearer 帶入 |
| persona.get / save | GET / PUT /persona | `fields[]` 每項含 `priv: public｜twin｜private`。年齡、身高、體重只收整數（可留空），後端也要檢查 |
| persona.generate | POST /persona/generate | 回傳 `{ desc, traits }` |
| persona.importParse | POST /persona/import/parse | 回傳 `{ facts, confirmed, unconfirmed, unknown }`，原始文字不保存 |
| persona.publicView | GET /persona/public-preview | **後端依權限過濾**，只回公開欄位 |
| persona.exportData / deleteMemory / deleteAll | GET /persona/export、DELETE /twin/memory、DELETE /me | 匯出與刪除 |
| ideal.schema / get / save / preview | GET /ideal/schema、GET / PUT /ideal、POST /ideal/preview | schema 是條件定義；get / save 為 `{ version: 2, strict, conditions[] }`；preview 用未儲存的內容試算 `{ count }` |
| twin.get / save / log | /twin/settings、/twin/log | `mimic`（預設 true）表示表現風格模仿主人，依 Persona 的相處風格推得，對應表是 `js/app.js` 的 `MIMIC`，後端產生 Twin 回覆時要用同一套規則；關閉後用 `style` 六項表現風格（low｜mid｜high）。`style.privacy` 不模仿，一律以使用者設定為準。兩者都與行為權限 `autoChat`、`contact`、`offline` 分開；另有話題界線、離線上限、暫停、撤銷。資料權限永遠優先於表現風格 |
| interests.get / save | /interests | Onboarding 偏好 |
| onboarding.get / save | GET、PUT /onboarding | 註冊後兩個步驟的狀態：`{ persona, stories }` 為空字串、done 或 skipped，`hidden` 表示關閉首頁提醒；沒有紀錄回傳 null。流程為歡迎頁 → 註冊或訪客 → 打造 Persona → 展開故事 → 自己的 Twin 聊天室（可直接前往首頁） |
| home.feed / notifications / continueStories | /home/feed、/notifications、/home/continue | 首頁模組 |
| home.shortcuts / saveShortcuts | GET、PUT /home/shortcuts | 首頁自訂入口：代號陣列（1–8 個，依顯示順序），沒設定過回傳 null。代號定義在 app.js 的 `SHORTCUTS` |
| match.list / act / resetPasses | GET /match/recommendations、POST /match/:id/:action、DELETE /match/passes | list 回傳 `{ results:[…], excludedCount }`；action 為 `like｜pass｜save`，回傳 `{ status: liked｜matched｜passed｜saved｜unsaved, match? }` |
| match.saved | GET /match/saved | 收藏的對象 `[{ user, status: none｜liked｜matched }]`，只有本人看得到，不受目前篩選影響 |
| match.likedMe | GET /match/liked-me | `[{ user, status: pending｜matched, at }]`，`user` 與推薦結果同格式 |
| scripts.list / mine / get / lineage | GET /scripts、/me/scripts、/scripts/:id、/scripts/:id/lineage | 每部作品帶 `creator`、`parent`、`origin`、`publication_status`，以及依上游授權算好的 `rights: { read, play, derive, share, effective_license, limits }` |
| scripts.interview / generate / update / publish / delist / removeDraft | /scripts/interview、POST /scripts、PATCH /scripts/:id、/publish、/delist、DELETE | 創作流程：訪談題目 → AI 產生草稿 → 編輯 → 授權與發布。**授權繼承必須由後端檢查** |
| scripts.shareLink / revokeLink / openLink | POST /scripts/:id/links、DELETE、GET /share-links/:token | `type: read｜play`，兩種權限分開；授權關閉或違規下架時連結失效 |
| scripts.requestTakedown | POST /scripts/:id/takedown-requests | `scope: single｜branch｜all`，只建立待審核申請 |
| rooms.memories / removeMemory | GET /memories、DELETE /memories/:id | 共同回憶，只有本人看得到 |
| chat.twinWelcome | POST /chats/twin/welcome | 引導結束後由自己的 Twin 開場，重複呼叫不會再送一次；訊息的 `quick[]` 是快速回覆 |
| rooms.history | GET /me/stories | 完成過的故事 `[{ id, script_id, end, picks, completed_at }]` |
| rooms.saveProgress | PUT /rooms/:id/progress | `{ node, picks, log }`。私人房間做過選擇後，每一幕自動保存；完成後清除。`rooms.join` 帶 `resume: true` 時回傳 `progress`；`home.continueStories` 回傳 `[{ script, with, step, total }]` |
| rooms.finish | POST /rooms/:id/finish | `{ ended_by: player｜ending, end, picks }`，記錄完成體驗並取得評價資格 |
| reviews.list / submit / remove | GET /scripts/:id/reviews、PUT / DELETE /scripts/:id/reviews/mine | 回傳 `{ summary, mine, items, can_review }`；**資格必須由後端以完成紀錄檢查**。每人每部作品一則有效評價，更新時保留 `history` |
| reviews.helpful / report / insight | /reviews/:id/helpful、/reviews/:id/reports、GET /scripts/:id/reviews/insight | insight 只有作者能讀，每一點附上原評論與樣本數，不足時回傳 `enough: false` |
| scripts.story / fav | /scripts、/scripts/:id/story、/scripts/:id/favorite | story 為節點圖，每個節點帶結構化場景需求 `scene` |
| scenes.resolve | POST /scenes/resolve | 依規格書 16.2 回傳 `{ asset, fallback: none｜genre｜neutral, source: library }` |
| rooms.join / sync / choose / vote / requestTakeover / becomePlayer / leave / saveMemory | /rooms/... | 房間、回合同步、分支決策、觀戰投票、接替 |
| chat.list / messages / send / read / twinMode / openWith | /chats/... | twinMode: watch｜assist｜takeover｜paused。訊息 `kind`：沒有為文字、`invite`（劇本）、`sticker`（`sticker` 為貼圖代號）、`image`（`image`、`w`、`h`，讀取時帶 `url`）、`story`（`script`、`story: { title, end, picks }`） |
| chat.uploadImage | POST /chats/:id/images | 上傳圖片內容，回傳 `{ id }`。前端已縮到最長邊 1280 並重新編碼；**後端仍須檢查格式、大小與內容安全** |
| safety.listBlocked / block / unblock / report | GET /safety/blocks、POST /safety/blocks、DELETE /safety/blocks/:userId、POST /safety/reports | 聊天室安全選單、封鎖清單與檢舉原因 |

理想型每項條件的格式：`{ condition_id, category, condition_type: range｜choice｜multi｜select｜tags｜text, selected_value, min_value, max_value, preference_level: must_have｜nice_to_have｜no_preference, is_public }`。畫面依 schema 產生，新增條件只要在 schema 加一筆；新增輸入類型才需要在 `js/app.js` 的 `ICTL` 加元件。`compat` 定義每個選項的可接受範圍（核心 1、可接受 0.8、邊界 0.5），對應表在 `js/mock/data.js`，為暫定值。標籤用 `aliases` 合併同義詞。無偏好、沒有內容或選「不限／都可以」的條件不參與篩選與計分。

配對結果的每個人都帶 `conditions`，兩個方向分開：`theyFitMe`（對方符合我的條件）與 `iFitThem`（我符合對方的條件），各有 `must[]`、`nice[]`。每一項是 `{ id, label, status: yes｜no｜unknown, detail, why?: missing｜unclear, relaxed? }`。**未提供、設為私人或僅 Twin 可用的資料，後端一律回傳 `unknown`，不可回傳原值，也不可當成不符合。** `relaxed` 表示不符合但因條件彈性放寬而仍顯示。

即時推播頻道（WebSocket，格式 `{ channel, data }`）：`chat:<id>`（message、typing）、`room:<id>`（tally、comment、player-left、decided、takeover）。

## 規格書「待確認」項目，原型先採用的預設

> **注意**：產品負責人已確認劇本匹配系統與劇本房間系統的規則（產品規格書 V1.7 第 11、12 章），以下標「需要修正」的是原型仍採用的舊做法，不可視為規格。劇本匹配、房間大廳、房主權限與留言分頻道尚未開發。

- 房主／邀請流程（需要修正，應由雙方確認後才建立故事）：雙人劇本預設和配對對象一起開房；邀請以聊天室的劇本卡片送出。
- 分支決策（多人與平票規則需要修正，已確認玩家上限 2 人，投票不自動改變劇情）：雙人房意見一致就採用，不一致時輪流擁有決定權；多人房玩家多數決，平票時依觀戰投票較高者決定。
- 觀戰投票（需要修正，應由玩家 A、B 發起）：每個選擇開始時開放、截止前可改票、玩家送出決定時截止；只顯示比例與總票數。
- 接替：玩家離開後開放申請，依申請順序排隊，由房主同意後從下一個選擇開始生效。目前由程式自動同意（需要修正）。
- 公開／私人房間（需要修正，應由大廳提供兩種房間）：依劇本設定固定，房間內不能切換；私人房間不開放觀戰。
- 續玩：單人與雙人的私人房間會保留進度，每部劇本一份，從頭開始並做出選擇後才會覆蓋。公開房間有其他玩家，不能中途續玩。
- 場景檢索：類型 +5、時間 +2、氛圍 +2、天氣 +1、題材每項 +1，6 分以上採用；否則用同題材預設背景，再不行用中性背景；圖片載入失敗也改用中性背景，劇情不中斷。
- 配對：推薦只有一份清單，依理想型設定篩選與排序，沒有次分類；放寬後才出現的人排在最後。必要條件雙向硬篩選，未知不排除。`strict` 預設 100（完全照設定）；調低時年齡、身高、體重、距離依比例放寬（最多 4 歲、6 公分、6 公斤、40 公里），低於 40 時居住地不再硬篩，放寬後不符合的項目會標示 ❌。相容度＝加分條件 40%（各項權重相同，未知不列入計算）＋人格、關係、興趣各 20%，不含「你符合對方」的方向。對方沒有公開的條件仍用於篩選，但不顯示。
- 全息人體：男性藍、女性紫，非二元或不透露用藍紫漸層。
- Twin：預設不允許離線自主互動；開啟後預設每日 5 次、30 分鐘；感情史、收入、健康預設為不談的話題。
- 自己的 Twin：聊天頁最上方的獨立卡片，不列入其他對話的分類，不能取消置頂。
- 劇本創作：訪談 4 至 6 題，可修改標題、簡介與每一幕文字；原型的 AI 產生內容是固定範本。衍生作品的授權只能與上游相同或更嚴格。核心世界觀以原作簡介呈現，是否違反由人工審核判斷。分享連結不會過期，可由建立者撤銷，原型連結只能在同一台裝置開啟。
- 劇本評價：整體與四個面向都用五星（已確認）；只有整體必填。作者不能評自己的作品（已確認）。評論滿 5 則才整理重點，原型用關鍵字分類。重複內容或短時間大量評價只加上標記，等待人工複核。熱度公式與創作者點數規則未定，沒有實作。
- 劇本推薦：原本的契合度，加上評價品質（則數少時往 4 星靠攏）與個人偏好（自己的評價、遊玩、收藏），權重為暫定；關閉「依劇本行為個人化推薦」時不使用個人偏好。
- 聊天：支援文字、劇本、故事、貼圖與圖片；已讀狀態待後端定案。「故事」目前是自己玩過的劇本結局，可選擇是否附上自己的選擇，不帶出同伴。貼圖為影 Mist（檔名 `yao`）、映 Rose（檔名 `liri`）各 16 張（`assets/stickers`，344×248 去背 WebP）。Twin 之間的對話只有真人接管時能傳貼圖、圖片與故事；和自己的 Twin 只能傳文字與圖片。原型的圖片存在瀏覽器 IndexedDB。
- 封鎖／檢舉：原型已提供聊天室入口、理由選單、封鎖清單與解除封鎖；目前記錄只存在本機，不會送交審核團隊，也不會在伺服器端阻止聯絡。正式上線需要接上表格中的後端端點、審核工作台、申訴和年齡政策。
- 人物圖片：原型用程式繪製的插畫；後端在推薦對象回傳 `photo`（圖片網址）時，配對卡會改用照片；`online` 為 true 時顯示在線綠點，是否公開在線狀態待規格確認。
- 帳號：原型的帳密只在本機驗證格式，不會送出；正式版需由後端處理。

## 注意

- `js/mock/scenes.js` 的場景圖是原型自製向量圖，正式上線前需換成具商用授權的素材，並在 `usage_rights` 記錄來源。
- 所有人物、劇本、配對結果都是虛構示範資料。
- `safety` 操作在模擬模式下會寫入 `localStorage`，清除瀏覽器資料後即消失；檢舉回條只用於原型展示，並不代表有人收到或處理案件。
