# 鏡伴 Meeror｜Phase 1 前端原型

依《鏡伴 Meeror 產品規格書》（目前為 V2.3）製作的手機優先響應式 Web App（繁體中文）。純 HTML / CSS / JavaScript，不需要建置工具，直接用瀏覽器開 `index.html` 即可（建議用任一靜態伺服器，例如 `npx serve .`）。

## 檔案結構

```
index.html            頁面骨架與載入順序，以及打開 App 的載入畫面（淺藍的起霧鏡子擦開後看見 logo，水滴流下；樣式寫在檔案裡，才能在其他檔案載完前顯示，由 js/app.js 的 bootDone 收掉。0.25 秒內載好就不出現，載好馬上收掉；兩道光相遇用在配對成功和找到玩伴，是 js/app.js 的 duo）
css/app.css           所有樣式（色彩依規格書 3.4）
assets/               hero_sky.svg（首頁橫幅）、auth_sky.svg 與 auth_clouds.svg（登入頁背景），皆為原創向量圖
                      scenes/（83 張場景圖與 23 段短片，來源與授權見 CREDITS.md，自己算的圖程式在 source/）、fonts/（劇本區的明體字型子集，授權見 OFL.txt）。品牌名「鏡伴」是 js/app.js 裡的 SVG 外框，取自 Noto Sans TC 字重 700（SIL OFL 1.1）
                      music/（素材庫內建的 57 首音樂：每個主題一首通用，其餘給各種情境與標籤用，來源與授權見 CREDITS.md）
                      logo/（正式 logo 的去背版：horizontal 橫式、word 只有英文字、icon 圖示，light／navy 用在淺底、dark／glow 用在深底；app_icon_192.png 是 favicon 與 app 圖示。_navy 結尾是把黑色部分換成深藍的試用版，由 js/app.js 的 LOGO_INK 切換。首頁是一行：圖示、鏡伴、Meeror，由 HOME_LOGO 切換。「我」與聊天頁是上下兩行（鏡伴大、Meeror 小），由 BRAND_LAYOUT 切換。配對頁只有圖示，劇本庫是打開的書（icon_book：發光版去掉小星點、加粗門右邊的細框，縮到 40 高才看得清楚）加「劇本庫」。原始檔在 source/，程式不載入）
                      intro_*.webp（導覽頁插畫，取自設計稿）
                      fonts/ 裡的 kai、round、tech、heavy、hud、type 是介面風格用的字型，中文依常用程度切成七份、用到才下載，來源與授權見 fonts/CREDITS.md
                      frames/（三種立體雕花鏡框的拼圖，和進入鏡子用的整面拱形鏡框 arch.webp，由 source/carve.py 算出來，沒有外部素材；重算後把輸出的位置貼回 js/frames.js 的 CUT。source/ 程式不載入）
js/config.js          USE_MOCK 開關、API_BASE_URL、WS_URL、ASSET_BASE_URL
js/api.js             API 介面層：畫面只呼叫 window.Api；這裡已寫好真實 HTTP / WebSocket 版本
js/app.js             所有畫面與互動（不直接碰模擬資料）
js/motion.js          共用動效：時間、曲線、入口、光環、星點，減少動態效果時直接到最終狀態
js/body.js            立體全息人體與鏡子的繪製：第一次生成 Persona 的鏡中復刻、更新時的鏡面掃過，鏡子外觀集中在檔案開頭的 MIR；模型資料在 js/body-model.js，靜態備用圖在 assets/body/
js/swipe.js           左右滑動切換分頁：「我的」、劇本庫、配對頁（精選先翻卡片，到頭尾再滑才換分頁），首頁、劇本庫、配對、聊天列表、「我的」也依序相接；聊天室往右滑回列表、往左滑看對方的個人卡片
js/soul.js            配對頁「精選」靈魂之鏡的固定場景：天空、鏡框、倒影與靈光；樣式在 css/soul.css。圖在 assets/soul，由 source/paint.py 與 mirror.py 畫成，沒有外部素材
js/picks.js           「精選」鏡中換人（跟著手指）、反光，與每天第一次的鏡子翻面；樣式在 css/soul.css、css/picks.css
js/mirror.js          鏡面反光、點大封面時的按壓彈回與漣漪，以及開始玩劇本時進入一面上緣半圓、下緣方形的雕花鏡子：背後是星空和雲，還沒載好時鏡面映著 logo、鏡框光圈順時針繞，一載好就現出場景走進去（不支援 WebGL 時沒有水波，圖片讀不到才用 js/motion.js 的拱門）
js/book.js            打開保存的故事來讀：封面當書本翻開，往書頁裡走進去，不震動；樣式在 css/book.css
js/frames.js          區隔卡片的雕花鏡框：高相容度、高劇本契合度、推廣（保留，還沒啟用）；用在喜歡我、推薦（完整卡片的第一張照片）與探索，精選只有一面鏡子，改用文字標示；喜歡我、推薦、探索是對角的開放式雕花（使用者要求避免像遺像），探索只框照片；門檻與拼圖位置在這裡，樣式在 css/frames.css，圖在 assets/frames
js/fog.js             鏡子翻面後鏡面起霧、用手指擦亮；樣式也在 css/picks.css
js/haptics.js         震動回饋：所有震動節奏集中在這裡，畫面只呼叫 play('名稱')；哪些手機感覺得到寫在檔頭
js/feel.js            沉浸式劇本的現場感：場景微粒、氣氛改變、選擇、揭曉、倒數與結局；樣式在 css/feel.css
css/script.css        劇本區的統一樣式：明體標題、紙白與灰、圓角、點按範圍。長說明收進「？」的做法在 js/app.js 的 TIPS 與 qm
js/reading.js         閱讀：字級、行距、讀的時候收起工具。樣式在 css/reading.css，偏好只存在這台裝置
js/music.js           劇本背景音樂：循環、交叉淡入淡出與開關。每一輪播哪一首由 js/engine/music.js 決定
js/tour.js            新手引導：在實際畫面上介紹各項功能，接在導覽頁後面
js/import-view.js     從其他 AI 匯入 Persona 的畫面，註冊頁與面板共用；樣式在 css/hints.css
js/hint-view.js       小提示的畫面，以及空白頁、故事結束後「和 Twin 聊聊」的入口；樣式在 css/hints.css
js/ledger.js          遊玩中的「手冊」：狀態、資訊、筆記、紀錄，房間和 AI 故事共用；樣式在 css/ledger.css
js/tracks-form.js     創作最後一步「狀態與資訊」
js/dress.js           劇本的封面（作者上傳）、遊玩背景與背景音樂（都從素材庫選，可以不選），創作與編輯頁共用
js/survey.js          故事喜好調查的畫面：一頁選完、滑劇本、先看看這幾部；樣式在 css/survey.css，主題的小圖在 assets/survey（從 assets/scenes 剪的，來源見 assets/survey/CREDITS.md）
js/series.js          劇集的畫面：劇集頁、新增與編輯、加入劇本、邀請與回覆、分享，以及劇本介紹裡的「相關劇集」；樣式在 css/series.css
js/looks.js           劇本的介面風格：遊玩時套用、字型用到才載入、進場，以及創作時的選擇與實際大小的預覽；樣式在 css/looks.css（素頁就是原本的樣子，不在裡面）
js/studio.js          劇本創建（自行設定、AI 訪談、預覽生成）與 AI 故事的畫面；樣式在 css/studio.css
js/profile.js          卡片編輯與查看別人的公開簡介
js/card.js             個人卡片的順序與樣式，配對頁和卡片編輯共用；樣式在 css/card.css
js/friends.js          玩完後加朋友、點頭像看個人卡片（聊天室也是）、還差幾場的提示與再來一場、通知裡的朋友邀請；模擬後端在 js/mock/friends.js
js/account.js          刪除 AI 記憶、刪除我的所有資料、註銷帳號：三種範圍與確認步驟
js/records.js          我的紀錄：聊天紀錄、Twin 互動紀錄、AI 記憶、劇本紀錄，各自一頁；樣式在 css/social.css
js/engine/day.js       換日：全 app 唯一判斷「今天」的地方，時區只改這裡的 ZONE，瀏覽器與伺服器共用
js/engine/persona-ai.js Persona 每日整理與理想型魔法棒的規則，瀏覽器與伺服器共用
js/engine/import.js   交給其他 AI 的提示詞，以及把回答讀成一項一項資料的規則，瀏覽器與伺服器共用
js/engine/hints.js    ★ 小提示什麼時候出現、什麼時候不再出現，次數與間隔都在 RULES，瀏覽器與伺服器共用
js/engine/social.js    個人簡介、Persona 權限、聊天、Twin 授權與紀錄的共用規則，瀏覽器與伺服器共用
js/stories.js          我的故事、閱讀頁、故事分享、聊天室的暫存故事與關閉倒數；樣式在 css/stories.css
js/chat-bar.js         個人聊天室標題下面的那一行（雙人頭與模式、故事、接手），以及換模式的面板（說明在裡面的「？」）；樣式在 css/chat-bar.css
js/engine/taste.js    ★ 故事喜好怎麼影響推薦：調查的答案、滑過的劇本、計分的比重（W）、滑幾張（DECK）、挑哪幾部。瀏覽器與伺服器共用
js/engine/library.js  劇本庫「優先顯示」的排序，以及個人卡片推薦劇本的上限；瀏覽器與伺服器共用
js/engine/turns.js    雙人故事的輪次：三輪逾時、回來、自己繼續、角色死亡，房間與伺服器共用
js/engine/prologue.js 等待時可以放哪些文字：劇本背景只取公開介紹的欄位，前情提要只用自己看過的內容
js/engine/mates.js    一起玩完幾場才能看同伴的個人卡片：場數（GAMES）與怎麼算一場，瀏覽器與伺服器共用
js/engine/stories.js   故事紀錄的規則：全文、分享時遮蔽、下載文字、72 小時期限，瀏覽器與伺服器共用
js/engine/            劇本創作與 AI 遊玩的引擎，瀏覽器與伺服器共用
  themes.js           ★ 劇本的 10 個主題與 46 個分類標籤，以及每個主題怎麼寫。要增減或改順序只改這裡
  schema.js           劇本 8 個模組與其他資料表的唯一定義：欄位、選項、檢查規則
  params.js           AI 敘事設定換算成每輪的具體參數
  interview.js        AI 訪談：出題、整理、核對原話
  story.js            每輪的提示詞、檢查與狀態更新
  tracks.js           狀態追蹤、數值與故事資訊：作者設定、AI 更新的檢查、依座位過濾
  notes.js            玩家筆記本：權限、自動保存、衝突與舊版本。不接模型，會用到 AI 的模組也碰不到它的資料表
  llm.js              模型接口
  service.js          權限與流程，ROUTES 是 API 的唯一定義
  store-browser.js    沒有伺服器時存在 localStorage
  scenes.js           素材庫的場景圖：分類、標籤、檢索與換圖判斷
  backdrops.js        ★ 擴充的遊玩背景清單：名稱、標籤、來源與授權、短片、燈火。要加圖只改這裡和 CREDITS.md
  music.js            ★ 素材庫的音樂：每首的編號與標示，以及每一輪依場景、氛圍和情境挑哪一首。加新音樂的步驟寫在檔頭
  covers.js           作者上傳的劇本封面：檢查、歸屬、沒在用的清掉，以及還沒有封面時的預設圖
  series.js           ★ 劇集的規則與權限：誰能新增與移出、邀請與同意、公開與分享連結、沒公開的劇本不外露。資料表與 ROUTES 也在這裡
  looks.js            ★ 劇本的介面風格：有哪幾種、各適合哪個主題、沒選過的舊劇本用哪一種。要增減只改這裡和 css/looks.css
  upgrade.js          舊的劇本類型轉成主題與分類標籤，每部只轉一次；也替以前的劇本補上介面風格
server/               可以獨立執行的伺服器（Node 內建 SQLite、模型供應商）
  library.js          素材庫放在哪裡：這台伺服器（預設）或雲端，以及記憶體裡的那一份
  library-pack.js     素材庫搬家：匯出、匯入、核對（npm run library）
  cloud/              雲端的連接方式，目前有 Firebase（Firestore 與 Cloud Storage）
  firebase/           搬到 Firebase 的步驟、安全規則與模擬器設定
test/                 引擎與伺服器的測試
js/play.js            劇本房間、劇本匹配與推薦玩家的畫面與流程，由 app.js 啟動
js/turn-view.js       每一輪的「行動」鍵，以及同伴離開、回來、角色死亡時的提示，房間和 AI 故事共用；樣式在 css/turns.css
js/scape.js           選劇本、找玩伴、等同伴共用的全螢幕場景與兩道光；樣式在 css/scape.css
js/prologue-view.js  等待時先看的劇本背景與前情提要：等同伴、等第一輪、接續故事與手冊共用；樣式在 css/prologue.css
js/scene-view.js      劇本背景的亮度、色調、霧氣與模糊，以及動態：實景短片與燈火；樣式在 css/scenes.css
admin/                素材後台（場景圖與音樂），只給管理者用的獨立頁面，App 不載入。公開的網站不要放這個資料夾，由伺服器在 /admin/ 提供。音樂的規則在 music.js、畫面在 music-ui.js
js/cast.js            招募廣播：發送，以及首頁、劇本庫、聊天列表頂端的跑馬燈；樣式在 css/cast.css
js/mock/              ★ 模擬資料與模擬後端，接上真實後端後整個刪除
  data.js             假人物、假劇本、場景素材清單、聊天紀錄
  tales.js            內建示範劇本的設定（世界、角色、目標、結局條件），劇情由 js/engine/story.js 逐輪寫出
  play.js             劇本房間與劇本匹配的模擬後端，暫定規則集中在最上方的 RULES。其他玩家是模擬的，劇情由接上的 AI 寫
  service.js          MockApi：用 localStorage 假裝資料庫、用計時器假裝即時推播
  series.js           示範的劇集，以及假裝其他作者回覆邀請
```

## 移除模擬資料、接上你的後端

1. `js/config.js`：`USE_MOCK: false`，填入 `API_BASE_URL`、`WS_URL`、`ASSET_BASE_URL`。
2. 刪除 `js/mock/` 資料夾。
3. 刪除 `index.html` 裡標註「模擬資料」的六行 `<script>`。
4. 刪除 `js/app.js` 裡的 `mockLine()` 提示列（找 `mockLine` 即可，USE_MOCK 為 false 時本來就不會顯示）。

畫面程式不需要改，只要後端回傳格式與 `js/mock/service.js` 相同。

## 需要後端實作的介面（js/api.js 的 Http 版本）

| 方法 | 建議路徑 | 說明 |
| --- | --- | --- |
| auth.oauth / forgot | GET /auth/oauth/:provider、POST /auth/password/forgot | Google、Apple 登入導向；寄送重設密碼連結。原型都沒有串接，畫面會明確說明 |
| auth.login / signup / me | POST /auth/login、POST /auth/signup、GET /me | 回傳 `{ user, token }`，token 以 Bearer 帶入 |
| persona.get / save | GET / PUT /persona | `fields[]` 每項含 `priv: public｜twin｜private`。年齡、身高、體重只收整數（可留空），後端也要檢查 |
| persona.generate | POST /persona/generate | 回傳 `{ desc, traits }` |
| persona.importParse | POST /persona/import/parse | `{ text }`，回傳 `{ facts, confirmed, unconfirmed, unknown, dropped }`，原始文字不保存。前三個是 `{ id, label, value, soft? }` 的陣列，`id` 是 Persona 欄位、`extra`（性格補充）或 `story`（故事類型），`soft` 表示比較私人；`unknown` 是項目名稱；`dropped` 是拿掉的敏感項目數。規則是 `js/engine/import.js` 的 `parse`，`server/` 已經有這個網址 |
| persona.publicView | GET /persona/public-preview | **後端依權限過濾**，只回公開欄位 |
| persona.exportData / deleteMemory / deleteAll | GET /persona/export、DELETE /twin/memory、DELETE /me/data | 匯出與刪除。deleteAll 只清空內容，帳號、封鎖名單與檢舉紀錄保留，不登出 |
| auth.deleteAccount | DELETE /me | 註銷：帳號和所有資料都刪除，成功後才登出。規則見「註銷帳號」 |
| profile.get / saveDraft / dropDraft / publish / compose / preview / of | GET /profile、PUT、DELETE /profile/draft、POST /profile/publish、POST /profile/compose、GET /users/:id/profile | 個人簡介（卡片），和 Persona 分開的資料表。修改先存成草稿（`profile_drafts`），`publish` 檢查後才取代公開的版本。`pending` 是還沒公開的草稿，只回傳給本人；`/users/:id/profile`、配對與 Twin 都只讀公開的版本。`photos` 是照片，每張縮小成不超過約 90 KB 的 JPEG，正式版應改存圖片服務。`draft` 是沒填時的系統草稿。`compose` 依公開資料與風格產生整張卡片，不存檔，沒有接上 AI 時 `ai` 為 false |
| memory.list / add / remove | GET、POST /twin/memories、DELETE /twin/memories/:id | 使用者按「記住」才會新增的 AI 記憶 |
| ideal.schema / get / save / preview | GET /ideal/schema、GET / PUT /ideal、POST /ideal/preview | schema 是條件定義；get / save 為 `{ version: 2, strict, conditions[] }`；preview 用未儲存的內容試算 `{ count }` |
| twin.get / save / log | /twin/settings、/twin/log | `mimic`（預設 true）表示表現風格模仿主人，依 Persona 的相處風格推得，對應表是 `js/app.js` 的 `MIMIC`，後端產生 Twin 回覆時要用同一套規則；關閉後用 `style` 六項表現風格（low｜mid｜high）。`style.privacy` 不模仿，一律以使用者設定為準。兩者都與行為權限 `autoChat`、`contact`、`offline` 分開；另有話題界線、離線上限、暫停、撤銷。資料權限永遠優先於表現風格 |
| interests.get / save | GET、PUT /interests | 故事喜好 `{ picks, avoid, cards: [{ id, v: 1｜-1, at }] }`，格式與整理規則在 `js/engine/taste.js`，`server/` 已實作。沒做過調查回傳 null；全部空白時帶 `skipped: true`。劇本清單要帶 `fit`（算入喜好的契合度，可以有小數，排序用）、`match`（畫面上的整數）、`base_match`（還沒算喜好的）、`hits`、`avoid`、`card`，都由 `taste.apply` 算出來 |
| onboarding.get / save | GET、PUT /onboarding | 註冊後兩個步驟的狀態：`{ persona, stories }` 為空字串、done 或 skipped，`hidden` 表示關閉首頁提醒；沒有紀錄回傳 null。流程為歡迎頁 → 註冊或訪客 → 打造 Persona → 展開故事 → 新手引導 → 自己的 Twin 聊天室（可直接前往首頁） |
| hints.get / mark / set | GET、POST、PUT /hints | 小提示的紀錄。mark 送 `{ id: twin｜import, event: shown｜opened｜closed｜done, spot }`，或 `{ event: quiet }`；set 送 `{ on }`。三個都回傳 `{ on, since, quiet, shown, opened, closed, done }`，只有日期與種類。沒有紀錄的人從註冊那天算起，已經和自己的 Twin 說過話的記成 done。刪除所有資料時保留，關掉的提示才不會回來。`server/` 已經有這個網址（`user_hints`） |
| home.feed / notifications / continueStories | /home/feed、/notifications、/home/continue | 首頁模組 |
| home.shortcuts / saveShortcuts | GET、PUT /home/shortcuts | 首頁自訂入口：代號陣列（1–8 個，依顯示順序），沒設定過回傳 null。代號定義在 app.js 的 `SHORTCUTS`，依類型分成交友配對、劇本、AI Twin、我、聊天、通知六組。功能改名或搬家時只改名稱與連結，代號不變，使用者選過的入口才會保留。預設為 pmatch、ideal、likes、twin。新功能適合從首頁進入時加在這裡，不改預設 |
| match.list / act | GET /match/recommendations、POST /match/:id/:action | list 回傳 `{ results:[…], excludedCount }`；action 為 `like｜pass｜flower`，回傳 `{ status: liked｜matched｜passed, flower, room_id?, match? }`，送花時 `room_id` 是和對方的聊天室，畫面直接打開。推薦結果的 `flower` 表示我送過花，`room_id` 是還在等回應的聊天室 |
| match.deck / nextDeck / undo | GET、POST /match/deck、POST /match/deck/undo | 一組最多 10 位：`{ cards, done: [{ user, action, flower, status }], more, passed }`，`more` 是這一組以外還有幾位。nextDeck 換一組，多回傳 `{ changed, left }`。undo 撤銷這一組的上一個動作，配對成功的要拒絕。從推薦頁送出的 act 帶 `{ from: 'deck' }` |
| match.daily / explore | GET /match/daily?day=、GET /match/explore | 精選對象，首頁與配對頁共用，最多 3 位：`{ day, none, items: [{ user, status: none｜liked｜matched }] }`，`none` 表示沒有人選。`day` 是今天的日期，後端要用 `js/engine/day.js` 核對，不能只相信畫面送來的值。explore 回傳目前可以出現的人，依相容度排序 |
| match.likedMe | GET /match/liked-me | `[{ user, status: pending｜matched, kind: like｜flower, at }]`，`user` 與推薦結果同格式 |
| scripts.list / mine / get / lineage | GET /scripts、/me/scripts、/scripts/:id、/scripts/:id/lineage | 每部作品帶 `creator`、`parent`、`origin`、`publication_status`，以及依上游授權算好的 `rights: { read, play, derive, share, effective_license, limits }`。「優先顯示」另外需要 `published_at`（第一次公開的時間，下架後重新公開不變）與 `popular: { plays, favs }`（近 30 天開始玩的人數、目前收藏的人數） |
| scripts 的 `rounds` | 同上 | `{ finished, avg_rounds }`，平均體驗輪數，只計算玩到結束的紀錄；沒有紀錄時為 null。劇本沒有總輪數，任何介面都不要回傳總數 |
| scripts 的 `theme`、`tags`、`keywords`、`cover`、`music`、`look` | 同上 | 主題 1 個、分類標籤 1–5 個，名稱以 `themes.js` 為準；`keywords` 是作者自己寫的關鍵字，只給 AI。`cover` 是 `file:cv…`（作者上傳）、`SC…`（以前從素材庫選的）或空的；`coverAsset` 是算好要顯示的圖（`covers.js` 的 `asset`）。`music`（MU 開頭）與 `backdrop`（SC 或 BG 開頭）是作者從素材庫選的編號，空的就由 AI 依劇情挑；`music_scope`、`backdrop_scope` 是 `all`（全局相同）或 `open`（只當開場），空的等於 `all`。`look` 是介面風格的代號（`looks.js`），正式生成前必選；沒有值的舊作品由畫面用主題的那一種。故事（`GET /stories/:id`）也會回傳 `look`，兩位玩家看到的一樣 |
| covers.upload | POST /covers | 上傳劇本封面，直接送圖檔（JPEG、PNG、WebP，3 MB 以內，短邊至少 480），回傳 `{ cover, width, height }`。圖從 `/scene-files/` 讀。只能用在自己的劇本與劇集；上傳一天後沒有劇本、劇集或保存的故事在用就清掉 |
| scripts.update / publish / delist / removeDraft | PATCH /scripts/:id、/publish、/delist、DELETE | 編輯、授權與發布。**授權繼承必須由後端檢查** |
| scripts.adopt | POST /scripts/adopt | AI 劇本正式生成後放進「我的創作」。只存劇本庫需要的資料（`engine: 'ai'`），設定與故事由 studio 保存。授權不能比上游寬 |
| scripts.recordPlay | POST /me/stories | AI 故事結束時記錄一次完成，取得評價資格 |
| scenes.list | GET /scenes | 可用的共用背景，遊玩時由 AI 依劇情挑；還沒有封面的劇本也用它當預設圖 |
| scenes.vocab | GET /scenes/vocab | 後台目前的分類與標籤 |
| notes.of(故事編號) | GET、POST /stories/:id/notes；GET、PATCH、DELETE /notes/:id；PUT …/sharing；GET …/revisions；POST …/restore | 玩家筆記本，路徑由 `js/engine/notes.js` 的 ROUTES 產生。`PATCH` 要帶 `version`，別人先改過時回 409 和 `current` |
| studio.* | 見下方「劇本創作與 AI 遊玩」 | 路徑由 `js/engine/service.js` 的 ROUTES 產生 |
| scripts.shareLink / revokeLink / openLink | POST /scripts/:id/links、DELETE、GET /share-links/:token | `type: read｜play`，兩種權限分開；授權關閉或違規下架時連結失效 |
| scripts.requestTakedown | POST /scripts/:id/takedown-requests | `scope: single｜branch｜all`，只建立待審核申請 |
| series.list / mine / get / of | GET /series、/me/series、/series/:id、/scripts/:id/series | 公開的劇集、我的劇集、單一劇集、某部劇本的相關劇集。路徑由 `js/engine/series.js` 的 ROUTES 產生。回傳 `{ id, title, summary, cover, creator, mine, publication_status, rights: { read, share }, count, scripts[] }`，`get` 另帶 `items[]`；只有創建者拿得到 `invites[]` 和沒公開的劇本。**沒公開的劇本連名稱和數量都不能給別人** |
| series.create / update / publish / delist / remove | POST /series、PATCH /series/:id、/publish、/delist、DELETE | `{ title, summary, cover, share_permission }`，建立時可以帶 `script_id` 一起放進第一部。一律從私人開始。刪除只拆開劇集 |
| series.add / drop / order | POST /series/:id/scripts、DELETE /series/:id/scripts/:script、PUT /series/:id/order | 只有創建者可以，而且只能直接加入自己的劇本 |
| series.invite / cancel / respond / inbox | POST /series/:id/invites、DELETE 與 POST /series-invites/:id、GET /me/series-invites | 別人的劇本要先邀請。只有那部劇本的作者可以回覆 `{ accept }`，同意後才加入。`inbox` 是 `{ invites, answers }`，也會放進通知 |
| series.shareLink / revokeLink / openLink | POST /series/:id/links、DELETE 與 GET /series-links/:token | `type: read｜play`。關掉分享就失效，打開時只有公開、而且作者允許分享的劇本 |
| rooms.memories / removeMemory | GET /memories、DELETE /memories/:id | 共同回憶，只有本人看得到。每筆帶劇本的 `title` 與 `coverAsset`，畫面用來顯示封面 |
| chat.twinWelcome | POST /chats/twin/welcome | 新手引導結束後由自己的 Twin 開場，重複呼叫不會再送一次；訊息的 `quick[]` 是快速回覆 |
| rooms.history | GET /me/stories | 完成過的故事 `[{ id, script_id, end, picks, completed_at }]` |
| rooms.played | GET /me/played | 開始玩過的劇本，包含還沒玩完的 `[{ script_id, done, at }]`，最近的在前。劇本庫的「玩過沒」篩選使用 |
| scripts.markPlayed | POST /me/played | AI 劇本開始遊玩時記一筆，內容 `{ script_id }` |
| rooms.saveProgress | PUT /rooms/:id/progress | `{ picks, log }`，AI 接著寫需要的紀錄由伺服器自己保存。私人房間做過選擇後，每次選完與每一輪自動保存；完成後清除。`rooms.solo` 帶 `resume: true` 或 `rooms.enter` 進入有進度的房間時回傳 `progress`；`home.continueStories` 回傳 `[{ script, with, round }]` |
| rooms.finish | POST /rooms/:id/finish | `{ ended_by: player｜ending｜away｜fallen, end, picks }`，記錄完成體驗並取得評價資格。`away` 是同伴沒有回來而結束並保存，不計入完成率與平均輪數；`fallen` 是角色死亡後退出 |
| reviews.list / submit / remove | GET /scripts/:id/reviews、PUT / DELETE /scripts/:id/reviews/mine | 回傳 `{ summary, mine, items, can_review }`；**資格必須由後端以完成紀錄檢查**。每人每部作品一則有效評價，更新時保留 `history` |
| reviews.helpful / report / insight | /reviews/:id/helpful、/reviews/:id/reports、GET /scripts/:id/reviews/insight | insight 只有作者能讀，每一點附上原評論與樣本數，不足時回傳 `enough: false` |
| scripts.viewed | POST /me/script-views | 打開劇本介紹時記一筆，內容 `{ script_id }`，只用於本人的推算 |
| scripts.story / fav | /scripts/:id/story、/scripts/:id/favorite | story 是閱讀用的劇本介紹，格式和 `GET /scripts/:id/public` 相同，另帶 `decision`、`decider`。不含角色秘密、隱藏內容與結局條件。等同伴與等第一輪時也會先讀，給玩家看劇本背景；讀不到時照原本的畫面走 |
| scenes.resolve | POST /scenes/resolve | 傳場景需求，回傳背景與 `scene_asset_id`、`asset_uri`、`aspect_ratio`、`match_score` |
| music.list | GET /music | 每個主題現在播哪一首，以及作者可以選的全部音樂：`{ fallback, themes: [{ key, name, music: { music_asset_id, name, artist, asset_uri, loop_start, loop_end } 或 null }], tracks: [{ …同上, themes, tags, moments, moods, places, tempo, energy, instruments, style }] }`。現在播哪一首放在故事的 `music`（操作版是每一輪 node 的 `music`），只有編號。回傳 404 時，App 改用跟著 App 的那些 |
| （後台專用，App 不呼叫） | /admin/scenes/…、/admin/music/… | 素材後台，完整路徑見 `admin/engine.js` 與 `admin/music.js` 的 ROUTES；圖檔另外送到 `POST /admin/scenes/files?kind=image｜thumb`，音檔送到 `POST /admin/music/files` |
| rooms.list / get / create / join / confirm / quit | /rooms、/rooms/:id/... | 房間大廳與等待畫面。摘要格式見 `js/api.js`；公開或私人在建立時決定，滿 2 人後拒絕加入。同伴到了以後，兩人各按一次「準備」（confirm）才開始 |
| rooms.invite / inviteByChat / respondInvite | /rooms/:id/invites、/rooms/chat-invites、/room-invites/:id | 只有房主能邀請；伺服器要檢查雙方的體驗授權 |
| rooms.enter / solo / sync / leave / saveMemory | /rooms/... | 進入房間、單人與作者試玩、回合同步。回傳的 `story` 帶 `now`（目前這一輪，還在等 AI 寫時是 null）、`intro`、`roles`、`questions`；`need` 是這一輪要選的座位。`sync` 是有人進入這一輪，這時才開始倒數。私人房間必須拒絕觀戰 |
| rooms.choose | POST /rooms/:id/choice | `{ nodeId, index }` 選自己那三個 AI 選項，或 `{ nodeId, text }` 自訂行動（200 字內）。回傳 `{ mine, others, rule }`，同伴的處境 `facing`、選擇 `t` 與那邊的劇情 `lines` 到這時才給；`auto` 表示沒有回應、由 AI 代選。選完之前伺服器不能把同伴的處境與選項交給對方 |
| rooms.advance | POST /rooms/:id/advance | 由 AI 寫下一輪，一次寫出兩邊，回傳這位玩家看得到的部分 `{ id, round, scene, lines, facing, choices, asking, end, state }`。觀戰者另外拿到 `groups`（兩位玩家各自的處境與選項）。同時呼叫只能寫一次；失敗時選擇要保留，可以再呼叫 |
| rooms.ai | GET /status | AI 是否可用。不可用時畫面說明原因，不開始故事 |
| rooms.extendTime | POST /rooms/:id/clock/extend | 每輪思考時間由作品的 `think_seconds` 決定（預設 60）。每次延長 60 秒，期限由伺服器計算並推播 `clock`。倒數完還沒送出的人，由伺服器用寫選項時標好的最保守選項代選 |
| rooms.answerAway / comeBack / stayWatch | POST /rooms/:id/away、/back、/watch | 同伴連續沒有回應時在場的人怎麼決定（`ai`、`wait`、`solo`、`end`）；離開的人按「回到故事」，下一輪接上；角色死亡後留在房間觀戰。何時要問由伺服器判斷並推播 `turn`。死亡的人座位保留，不能走接替 |
| rooms.requestEnd / cancelEnd | POST、DELETE /rooms/:id/end-requests | 雙人提前結束要雙方同意，回傳 `{ agreed, by }`。`rooms.finish` 必須檢查 |
| rooms.startVote / endVote / vote / comment | /rooms/:id/votes、/rooms/:id/comments | 只有玩家能發起與提前結束投票，只有觀戰者能投票；留言分 `public` 與 `spectator` 頻道 |
| rooms.requestTakeover / decideTakeover | /rooms/:id/takeover | 觀戰者申請、房主審核。交接內容只有角色、故事狀態與進度，不得包含前玩家的 Persona、測驗、偏好、記憶或聊天 |
| playmatch.* | /playmatch/... | 劇本匹配：隱私設定、推薦玩家名單（candidates）、即時配對（auto）、公開簡介、邀請（propose）。`auto` 只配對雙方都正在找人的玩家，找到就建立 `playing` 的私人房間並回傳 `{ status: 'found', player, room }`；已取消的搜尋不能建立房間。`propose` 建立私人房間並送出邀請，不代為準備；對方婉拒時推播 `lobby:<id>` 的 `declined`，邀請收回、房間留著。`scriptsWith`（GET /playmatch/players/:id/scripts）列出兩個人都有授權的雙人劇本 `[{ id, title, done }]`。玩家簡介在一起玩完的場數不夠時 `card` 是 null，只給紀錄、風格和想玩的劇本。分數與交友配對分開計算。每位玩家帶 `record: { completion, rating }`，沒有紀錄為 null |
| playmatch.ratePlayer | PUT /play-sessions/:id/partner-rating | `{ stars: 1–5 }`，伺服器要確認兩人一起玩到結束，每場一次，可以修改 |
| chat.list / messages / send / read / twinMode / twinAll / openWith | /chats/... | twinMode: watch｜assist｜takeover｜paused。訊息 `kind`：沒有為文字、`invite`（劇本）、`series`（劇集，只帶 `series` 編號與 `title`）、`sticker`（`sticker` 為貼圖代號）、`image`（`image`、`w`、`h`，讀取時帶 `url`）、`story`（`script`、`story: { title, end, picks }`） |
| chat.uploadImage | POST /chats/:id/images | 上傳圖片內容，回傳 `{ id }`。前端已縮到最長邊 1280 並重新編碼；**後端仍須檢查格式、大小與內容安全** |
| chat.leave | POST /chats/:id/leave | 退出聊天室，回傳 `{ closing_at }`。任一方退出就開始 72 小時倒數，不能重新計時 |
| stories.inRoom / unsaved / peek | GET /chats/:id/stories、GET /me/unsaved-stories、POST /me/unsaved-stories/read | 聊天室裡的暫存故事、還沒保存的故事、保存前先讀 |
| stories.list / get / save / remove | GET、POST /me/saved-stories、GET、DELETE /me/saved-stories/:id | 我的故事。保存的內容由伺服器自己產生，不採用前端送來的全文 |
| stories.preview / setLink / chatLink / open / stopLink | POST …/preview、PUT …/link、POST …/chat-links、GET、DELETE /story-links/:id | 閱讀分享，只能讀。**劇本授權與遮蔽必須由後端檢查** |
| friends.mate / add / respond / card | GET /play-sessions/:id/partner、POST /friends/requests、POST /friends/requests/:userId、GET /friends/:id/card | 玩完後加朋友。`status`：none｜sent｜received｜friend｜unavailable，**雙方都同意才成為朋友並開啟聊天室**。被略過時仍回傳 sent，不通知邀請的人。資格以完成紀錄檢查；封鎖或檢舉時一併取消，也不能再邀請或看卡片。卡片只含公開資料，並遵守本人與劇本作者的限制。**看卡片的場數由後端檢查**，規則見下面「看同伴的個人卡片」：場數不夠時回傳 `lock: { left, need }`（拒絕時放在錯誤裡，狀態碼 403），因為其他原因看不到時 `lock` 是 null。mate 另外帶 `online`、`unlocked`（這一場剛好讓卡片開放時的場數，否則是 0）、`again`（還能再邀他玩） |
| safety.listBlocked / block / unblock / report | GET /safety/blocks、POST /safety/blocks、DELETE /safety/blocks/:userId、POST /safety/reports | 聊天室安全選單、封鎖清單與檢舉原因 |

理想型每項條件的格式：`{ condition_id, category, condition_type: range｜choice｜multi｜select｜tags｜shared｜text, selected_value, min_value, max_value, preference_level: must_have｜nice_to_have｜no_preference, is_public }`。畫面依 schema 產生，新增條件只要在 schema 加一筆；新增輸入類型才需要在 `js/app.js` 的 `ICTL` 加元件。`compat` 定義每個選項的可接受範圍（核心 1、可接受 0.8、邊界 0.5），對應表在 `js/mock/data.js`，為暫定值。標籤用 `aliases` 合併同義詞。無偏好、沒有內容或選「不限／都可以」的條件不參與篩選與計分。

配對結果的每個人都帶 `conditions`，兩個方向分開：`theyFitMe`（對方符合我的條件）與 `iFitThem`（我符合對方的條件），各有 `must[]`、`nice[]`。每一項是 `{ id, label, status: yes｜no｜unknown, detail, why?: missing｜unclear, relaxed? }`。**未提供、設為私人或僅 Twin 可用的資料，後端一律回傳 `unknown`，不可回傳原值，也不可當成不符合。** `relaxed` 表示不符合但因條件彈性放寬而仍顯示。

即時推播頻道（WebSocket，格式 `{ channel, data }`）：`matches`（matched，送花後對方回應）、`chat:<id>`（message、typing）、`series`（answer：作者回覆了我的邀請；invite：有人邀請我的劇本）、`lobby:<id>`（joined、confirmed、start、declined、left）、`room:<id>`（vote、comment、clock、timeout、player-left、takeover-request、takeover、seat-filled、decided），`chat:<id>` 另有 invite。

## 劇本創作與 AI 遊玩

一部 AI 劇本拆成 8 個模組，各自一張表，修改一個模組只會寫入那張表：`scripts`（基本資料）、`script_worlds`、`script_characters`、`script_story_configs`、`script_interaction_configs`、`script_ai_configs`、`script_licenses`、`script_pricings`（收費未定案，拒絕寫入，沒有任何數值）。玩家的故事另外存在 `stories`、`story_players`、`story_states`、`story_rounds`、`event_log`、`decision_log`，不會寫回劇本。

**在哪裡執行**

| 情況 | 資料 | AI |
|---|---|---|
| 沒有設定伺服器（預設） | 這台裝置的 localStorage | 開啟者自己的 Claude（只在 claude.ai 的 Artifact 裡有效） |
| `STUDIO_API_URL` 指向 server/ | 伺服器的 SQLite | 伺服器設定的模型 |

一般網頁直接打開時沒有 AI：可以填寫和儲存設定，訪談、AI 提議、生成與遊玩會停用並說明原因。

**啟動伺服器**（Node 22.13 以上）

```
cd server && npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
ALLOW_ORIGIN=https://你的網站 npm start
```

其他環境變數：`PORT`、`DB_FILE`、`ACCESS_CODE`、`AI_PER_MINUTE`、`AI_MODEL`、`AI_EFFORT`。素材庫（場景圖與音樂）：`SCENE_ADMIN_CODE`（後台管理代碼。設定後，用瀏覽器開伺服器網址加 `/admin/` 並輸入代碼就能進後台；沒設定就沒有這個頁面）、`SCENE_DIR`（圖檔與音檔的資料夾）、`SCENE_CDN_URL`（選填，圖片與音檔改由 CDN 提供，CDN 要保留 `Access-Control-Allow-Origin`，音樂才讀得到）、`SCENE_TRIAL=1`（試用素材也能用在故事裡，只給測試環境）、`LIBRARY_DB` 與 `LIBRARY_FILES`（素材庫的資料與檔案放哪裡，沒設定就是這台伺服器，`firebase` 是雲端）。改用別家模型：`AI_PROVIDER=openai-compatible` 加上 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`。預設模型 `claude-opus-5-6` 需要 30 天資料保留；被安全分類拒絕時會改用備援模型。

**素材庫搬到雲端**：還沒有搬，程式已經準備好。圖片、影片、音樂連同分類、標籤、授權與啟用狀態可以整包匯出、匯入與核對，改兩個設定就換成 Firebase，素材編號不變。費用、限制與步驟見 `server/firebase/README.md`。

**API**（都在 `/v1` 之下）

| 方法與路徑 | 用途 |
|---|---|
| GET /status | AI 是否可用、能否連線遊玩 |
| GET、POST /scripts；GET、DELETE /scripts/:id | 草稿 |
| PATCH /scripts/:id/modules/:module | 只更新一個模組裡有送來的欄位 |
| POST /scripts/:id/tracks、/infos；PATCH、DELETE …/tracks/:tid、…/infos/:iid | 追蹤項目與故事資訊，只有草稿能改；AI 提議用 `assist` 的 `module: 'tracks'` |
| POST /scripts/:id/characters；PATCH、DELETE …/characters/:cid | 角色 |
| POST /scripts/:id/assist；POST …/suggestions/:sid | AI 提議；採用或不要 |
| GET、POST /scripts/:id/interview；…/answers、/answers/:seq、/skip、/facts、/finish、/apply | AI 訪談 |
| POST /scripts/:id/generate、/revise；GET …/public | 正式生成、調整並重新生成、給玩家看的介紹 |
| GET、POST /scripts/:id/stories；POST /stories/join；GET /stories/:id；POST …/choices、/advance、/end；…/timeout、/extend、/away、/back、/fallen | 遊玩；倒數、同伴離開與回來、角色死亡後的去留 |

故事紀錄的路由在 `js/engine/stories.js` 的 ROUTES。聊天室關閉由 `server/index.js` 在啟動時與每 10 分鐘檢查一次；到期後即使還沒刪除也讀不到。

**狀態、數值、資訊與筆記**

| 資料 | 資料表 | 誰能改 |
|---|---|---|
| 作者設定 | `state_definitions`、`script_information` | 作者，生成後鎖定 |
| 這一次故事的狀態與數值 | `story_track_values`（角色、關係、世界、資源、自訂）、`story_states`（任務、人物、地點）、`state_history` | AI，通過檢查才寫入 |
| 這一次故事的資訊 | `story_information`、`story_information_permissions`（哪個座位從第幾輪知道） | AI，通過檢查才寫入 |
| 筆記 | `private_notes`、`shared_notes`、`note_permissions`、`note_revisions` | 只有玩家 |

AI 在原本每輪那一次呼叫裡一起回報變化，不多呼叫。沒有對應事件或原因、超出範圍、提前說出秘密的變化不採用，也不會因此重問。`GET /stories/:id` 的 `book` 已經依座位過濾：沒有權限的項目不送出，未解鎖的資訊只給數量。房間的 `rooms.enter`、`solo` 與 `advance` 也要帶同樣格式的 `book`。

筆記的隔離在後端：`server/index.js` 只有 `notes` 拿到完整的資料庫，其他模組拿到 `Notes.fence(store)`，讀寫筆記的資料表會直接失敗。故事刪除時筆記一起刪除；保存過故事的人仍留著自己的私人筆記，刪掉保存的故事後才消失。

**每一輪**：先存下玩家的選擇，再由程式擲出行動結果與意外事件，把世界規則、相關角色、目前狀態、最近三輪、較早的摘要與重要事件交給模型。模型的回覆要通過檢查（規則逐條確認、視角、篇幅、三個選項、死亡與離場的角色、結局條件等）才會寫入；不合格會要求重寫一次，仍不合格就保留玩家的選擇並請玩家再試。

**測試**：`cd server && npm install && npm test`。`server/social.js` 提供個人簡介、Persona 權限、聊天與 Twin 紀錄的介面與後端檢查，尚未部署；聊天室由配對服務在伺服器內部呼叫 `openRoom` 建立，沒有公開網址。測試使用 `test/fake-model.js`，App 與伺服器都不會載入它。

## 規格書「待確認」項目，原型先採用的預設

劇本匹配與劇本房間的規則以產品規格書第 11、12 章為準，原型已依已確認規則實作。以下是規格還沒定案、原型先採用的做法（暫定）：

- 招募廣播：最多 10 分鐘，每人同時一則，有人加入、開始或關閉房間就結束。第一位加入的人成為玩伴，不用房主審核，兩人都按「準備」後才開始。私人房間也能廣播，仍不開放觀戰。內容只有暱稱、劇本、類型，不能自己打字。封鎖的人和沒有體驗授權的劇本不會出現
- 多人劇本：玩家上限改為 2 人後，《霧之記憶》與舊的多人作品改成雙人，原設定留在 `legacy`，可以還原。
- 雙人玩法（使用者 2027-01-01 確認）：兩人在同一個世界，每一輪各自的處境與選項可能不同，每人只替自己的角色選，三個 AI 選項加一個自訂行動。兩邊的選擇都影響對方與世界；互相衝突時由 AI 依世界的因果寫出結果，玩家之間不投票。作者可以改成只由其中一位玩家選擇。觀戰投票是另一項功能，只供參考。
- 雙人玩法的暫定細節：選完之前看不到對方的處境與選項，兩人都選完後才看得到對方那邊的劇情；觀戰者兩邊都看得到。兩人分開時各看各的背景，會合後回到同一張，觀戰者看共同的那一張。一輪仍只呼叫一次 AI，總篇幅上限比單人多四分之一。
- 留言：公開頻道玩家與觀戰者都能發言，觀戰頻道只有觀戰者能發言；玩家遮蔽時兩個頻道的觀戰留言都隱藏。
- 投票：2 到 4 個選項，時間為 30 秒、1、2 或 5 分鐘，同時只能有一個投票，結束前可以改票。
- 接替：只要求體驗授權與房主同意，不需要額外填寫角色資料。
- 房主離開：等待中會關閉房間；公開房間開始後，玩家離開就不能再回來。玩家斷線與主動離開還沒有區分。
- 思考時間：作者可選 30、60、90、120、180、300 秒。延長以每輪每位玩家各一次計算。單人劇本與同一台裝置輪流玩沒有強制的倒數。
- 送出行動（使用者 2027-01-01 確認）：選項與自訂行動都要按「行動」才送出。點選項只是選起來，再點一次取消；開始打字就改成送出自己寫的。選起來但沒有按「行動」不算送出。
- 等待時先看的內容（使用者 2027-01-02 提出：載入第一輪和等待夥伴期間，先載入前情提要或劇本背景）。規則在 `js/engine/prologue.js`，只整理已經有的資料，不多呼叫 AI，也不為了顯示文字多等：
  - 新的故事看劇本背景：找玩伴、等同伴、AI 寫第一輪時都在，AI 創作的劇本與重玩也一樣。內容只取公開的劇本介紹：這個世界、會遇到的人（名稱與身分）、要記住的規則、你扮演、要做的事。不放開場與接下來的劇情、角色個性與秘密、作者的自由補充、隱藏內容、結局，也不寫另一位玩家的身分；觀戰的人看不到任何一位玩家的身分。
  - 接續的故事看前情提要：AI 還在寫下一輪時放在最上面，內容是最近 3 輪的選擇和目前的情況。那一輪早就寫好、不用等時直接進去，前情提要收成一行。
  - 第一輪寫好時，人還在最上面就直接開始；已經往下看的就留在原處，最下面出現「第一輪寫好了」和「開始」。房間在有人進入這一輪時才開始倒數；倒數已經在走時，同一個位置會顯示剩幾秒，時間到就直接進去。開始之後，第一輪的最上面和手冊的「資訊」都能再打開劇本背景。
  - 暫定：還沒決定是哪一部時（多個或不限劇本），先列出最多 6 部可能會玩到的劇本簡介；用邀請碼加入沒有公開的劇本時，只寫自己扮演誰，並說明作者沒有公開背景；回顧 3 輪、往下捲超過 24 像素才算在看。
- 逾時（使用者 2027-01-01 確認），規則在 `js/engine/turns.js`，房間與連線的 AI 故事相同：
  - 第一輪：倒數完沒有送出也沒有延長就算逾時，由 AI 替他選最保守的行動。
  - 連續第二輪：前 40 秒照常等，最後 20 秒問同伴「AI 代替選擇」或「繼續等待」；繼續等待到倒數完，一樣由 AI 選最保守的。
  - 連續第三輪起：同樣在最後 20 秒問同伴「我自己繼續」或「結束並保存」。自己繼續之後只等這位玩家，不再倒數，離開的人的角色由 AI 在同一次呼叫裡決定；結束並保存直接存進「我的故事」。
  - 回來：下一輪接上，並看到「AI 剛剛替你選擇了」與查看紀錄的捷徑；如果同伴已經結束，看到「已結束遊戲」與故事紀錄的捷徑。
  - 最保守的選項是 AI 寫三個選項時一起標出來的（`safe`），所以代選不會多呼叫一次 AI。代選的角色不會死亡，也不會發生無法挽回的事。
  - 暫定：沒有回答問題就當作繼續等待；按過延長代表人在，那一輪沒選只算第一次逾時；兩人都連續兩輪沒有回應，故事停下來等人回來，不再呼叫 AI；作者把思考時間設得更長時，一樣在最後 20 秒問；因為同伴沒有回來而結束的場次，不影響兩人的完成率。
- 角色死亡（使用者 2027-01-01 確認）：玩家扮演的角色可以死亡，作者可以設定不允許（`story.death`）。沒有復活環節（`story.revival` 空白）時，死亡的玩家選「留在房間」觀戰或「退出遊戲」，位置保留，其他人不能取代，另一位玩家繼續，不再倒數；有復活環節時，死亡的玩家照樣有選項，內容是推進復活。暫定：只有自己選擇冒險的那一輪才會死亡，第 1 輪不會；單人、或兩人都死亡而不能復活時，故事就在那一輪結束；結束故事不需要已經死亡的人同意。
- 所有劇本都是同一種玩法（使用者 2027-01-01 確認）：內建示範劇本也由 AI 逐輪寫出，不再有預先寫好的分支，用「第 N 輪」顯示，不顯示總數。以前固定分支的進度與作品會自動轉換：已經發生的劇情和選擇保留，接下來由 AI 寫。沒有接上 AI 時不能開始，畫面會說明原因，不用寫好的內容代替。創作區生成的雙人 AI 劇本還不能用房間大廳與找玩伴。點數與系統找人接替都已寫進規格書 V1.9，但還沒有製作；連續沒有回應的處理改用下面「逾時」的規則。
- 內建劇本《滿水位之前》（2027-01-02 加入）：設定寫滿的雙人長篇，角色、追蹤項目與故事資訊都用到全部欄位。這類劇本在 `js/mock/tales.js` 可以把角色寫成物件、用 `infos` 直接列出全部資訊；主持方式寫在 `guide`，只交給 AI，不會出現在劇本介紹與等待畫面。第一輪交給 AI 的內容約 1.1 萬字，是其他內建劇本的兩倍多。封面沿用自製場景「霧中老街」，還沒有人玩完，所以不寫示範輪數。
- 邀請與房間沒有期限。大廳只能搜尋劇本名稱與完整房號，沒有其他篩選。
- 找玩伴有兩條路（使用者 2027-01-01 確認）：「即時配對」找到人就直接開始，不再確認，也不經過等待畫面；想自己挑人，就從首頁、劇本庫與房間大廳底部的「推薦玩家」邀請，對方同意後一起進房間，兩人都按「準備」才開始。公開房間、招募廣播與聊天室邀請也要準備（暫定）。選了多個或不限劇本時，玩兩人都收藏的，沒有就選共同想玩的，再沒有就選對方收藏的（暫定）
- 看同伴的個人卡片（使用者 2027-01-01 確認）：玩劇本認識的人，同一位同伴一起玩完 2 場才能看；玩完第 1 場時，結算頁引導兩人再來一場。場數與怎麼算一場只寫在 `js/engine/mates.js`，要改場數只改 `GAMES`。
  - 每一條路都由後端檢查：結算頁與聊天室的頭像、「更多」選單、往左滑、破冰話題、朋友邀請的通知、推薦玩家、申請接替時的一行簡介，以及伺服器的 `GET /users/:id/profile`。
  - 結算頁的提示在評分下面，不會蓋住保存與評分；按「再來一場」選一部兩人都能玩的劇本，接著走推薦玩家的邀請。對方婉拒、離開或不在線時房間留著，可以再邀或改邀其他人，返回會回到結算頁。讓卡片開放的那一場，同一個位置改成「看卡片」。
  - 暫定：哪一部劇本都算，誰邀誰都算，這個規則上線以前玩完的也算。走到結局、雙方同意結束、其中一位的角色死亡後離開，都算一場；同伴中途離開、「結束並保存」、最後由一個人「自己繼續」走完的，以及作者試玩都不算。
  - 暫定：加朋友仍是玩完 1 場就可以，成為朋友也要滿 2 場才看得到卡片。在配對頁認識的人卡片本來就公開，不受影響。
  - 暫定：推薦玩家點頭像，場數不夠時只顯示完成率、評分、遊玩風格與想玩的劇本。
  - 本人關閉「允許他人查看個人簡介」、劇本作者關閉「開放查看候選玩家簡介」、封鎖或檢舉時，照舊看不到，也不會說再玩幾場。一起玩完的每一場都來自作者關閉的劇本時，從別的地方也看不到。給同伴 1 或 2 星時不顯示再來一場。
  - 伺服器每完成一個兩人連線的故事，就在 `play_pairs` 記一筆是哪兩位和時間（伺服器尚未部署，沒有更早的紀錄要補），沒有故事內容，故事或聊天室刪除後仍然保留；註銷帳號時要一起刪除。聊天室由加朋友開啟時，`openRoom` 第三個參數傳 `'story'`，配對成功的不用傳。
- 劇本匹配：體驗資格是前提，再優先排評分 3 星以上且完成率 50% 以上的玩家，其中契合度高的在前（已確認）；沒有紀錄的新玩家視為達標（暫定）。未達標只排在後面，不會被排除。完成率與評分不計入契合度；因同伴離開而結束的場次不影響留下的人。契合度四個方向同等重要，沒有資料的方向不列入。「共同想玩」要雙方都有興趣才列（已確認）：都收藏，或都喜歡同一個類型；主動選的劇本算自己想玩；一方收藏、另一方喜歡該類型也算（暫定）；都收藏的排最前，邀請時預選第一部。後端 `POST /playmatch/candidates` 與 `/playmatch/auto` 的 `shared` 要用同一套判定。關閉「顯示匹配契合者」後不列出候選名單，自己也不會被列出，仍可使用即時配對。
- 續玩：單人與雙人的私人房間會保留進度，每次遊玩各自一份；重玩同一部劇本是全新的故事，不會覆蓋原本的進度。公開房間有其他玩家，不能中途續玩。
- 故事機制：選擇與分支只記在當次故事，不寫回劇本。聊天室是暫存空間，可以有多個故事、隨時切換。任一方退出後 72 小時關閉，刪除聊天內容與沒保存的故事；存進「我的故事」的不受影響。單人故事不套用這個期限。
- 退出的細節（暫定）：退出後不能取消，雙方都不能再傳訊息或繼續一起玩，仍可讀、保存與下載。單人未保存的故事沒有期限。
- 註銷帳號（暫定）：設定最下面，分兩步確認，不限制註銷的條件。訪客也能用，文字改成「結束訪客並刪除資料」。註銷後不再出現在任何名單，發布的劇本下架，別人已經衍生的作品保留並顯示「已註銷的作者」；聊天室等同退出，對方看到「已註銷的使用者」，72 小時後刪除。對方已保存的故事留著，名字換掉。
- 註銷帳號還沒做的：原型只刪除這台裝置上的資料。`server/` 沒有 `DELETE /me` 與 `DELETE /me/data`（劇集的部分已備好 `series.system.wipeUser`），上線前要補：刪除帳號與每一張表的個人資料、圖片、備份與第三方的副本，讓所有登入失效，寄出完成通知；用 Apple 登入的要撤銷權杖；有自動續訂時先提醒去取消；因安全或法規保留的紀錄（例如檢舉）要列出項目與期限。
- 上架要求（2026-12 查證）：Google Play 要求 App 內和網頁都能申請刪除帳號，網址要填在 Play Console；App Store 要求 App 內能開始刪除，只提供停用不夠，自動建立的訪客帳號也要能刪除。申請刪除的網頁還沒有。
- 故事分享：故事卡片（封面、名稱、摘要、結局）與劇本體驗邀請是兩種訊息。閱讀連結預設關閉，只能讀，可以停止。可以附上自己的選擇，絕不附同伴的名字與選擇；和結果不同的選擇不顯示，避免反推。AI 雙人故事的內文會寫到同伴的行動，所以閱讀分享只放開場（暫定）。劇本授權不允許分享內容時不能開閱讀分享，故事卡片仍可傳（暫定）。公開與限制分享的完整權限待確認。
- 首頁自訂入口：設定清單點左側的圖示或名稱直接進入功能，右側維持排序與增減。返回時回到清單原本的位置：頁面有返回鍵就用它，沒有的在最上方顯示「返回自訂入口」（`js/app.js` 的 `scEnter`、`scBack`）。
- 品牌標示：會被傳出去的內容結尾放橫式 logo（圖上的英文字）與「鏡伴」（`brandMark`），包含故事卡片、劇本邀請、故事閱讀連結、劇本的閱讀與體驗連結；下載的故事檔以文字「由鏡伴 Meeror 保存」結尾。首頁與「我的」頂端有橫幅；聊天頁標題是圖示加「鏡伴」，劇本庫標題左邊放發光的書（`LOGO.icon_book`，只用在這裡）；配對頁只放圖示，在四個分頁左邊。
- 雙人的兩邊劇情、互相影響與衝突的結果，都寫在提示詞並由程式檢查格式，尚未用真實模型驗證，等待時間也還沒有實測。
- 下載：在 Artifact 裡要宣告 `downloads` 才能存檔，沒有時改為顯示全文供複製。原型的閱讀連結只能在同一台裝置打開。
- 主題與分類標籤（使用者 2027-01-02 確認，取代原本的 8 種劇本類型）：主題只能選 1 種：浪漫、懸疑、古風、溫馨、科幻、驚悚、冒險、年代、災難、其它；分類標籤有 46 個，可以選 1 到 5 個，分 8 組，相似的放在一起、熱門的在前（分組與順序是暫定）。全部寫在 `js/engine/themes.js`，創作、篩選、搜尋、喜好、配對、場景標籤與音樂都從這裡取，要加標籤只改這一個檔案。
- 溫馨和年代（使用者 2027-01-03 加入）：溫馨寫平凡日子裡的人情，不一定是愛情；年代寫近代到上個世紀、有特定年份和生活物件的故事，和古代背景的古風分開。「溫馨」和「時代」同時還是分類標籤，和「災難」一樣，兩邊都能選。通用音樂、預設封面和背景先從現有素材挑合適的。已經在用的素材庫下次開啟時補上新主題（`themes.js` 標 `later`，`scenes.js` 的 `join`），只補一次，管理者刪掉後不會再加回來。
- AI 依主題寫（`themes.js` 的 `guide`）：每個主題各有推進方式、選項、文字與要避免的寫法，每一輪都交給 AI；正式生成與訪談用 `startGuide` 定基調和先問什麼。標籤以一句說明交給 AI，當成故事裡要有的元素。作者自己寫的設定優先。
- 舊類型的轉換（`themes.js` 的 `fromGenres`、`upgrade.js`）：科幻、懸疑、冒險直接成為主題；推理變成懸疑加「推理」；奇幻變成「魔幻」標籤，只有奇幻時主題是冒險；只有療癒、青春或日常時主題是其它，並留下同名標籤。原本自由填寫的「主題標籤」改名為關鍵字。原本的類型留在資料裡不刪。衍生作品先帶入原作的主題和標籤，可以改。
- 劇本封面：作者自己上傳一張，在裝置上縮到長邊 1440 並重新存成 JPEG，會去掉拍攝資訊。還沒上傳時用主題的預設圖（`covers.js` 的 `PLAIN`）；以前從素材庫選的封面照舊。AI 生成的劇本內容固定之後，封面、遊玩背景和背景音樂仍可以在「我的創作」更換。衍生作品不帶入原作者上傳的封面。操作版沒有伺服器，封面存在這台裝置的 IndexedDB，換裝置看不到，會改用預設圖。遊玩時的背景和封面無關，見「作者選背景和音樂」。
- 劇集（使用者 2027-01-03：「由作者將同個作者的劇本合併成同個劇集，也可以創建劇本時就設定加入或新增至某劇集」「若你的劇集欲加入的劇本作者不是你，你可以邀請並由該劇本作者同意後加入」「劇集創建者可以放封面、取名、公開/私人、分享（模式和劇本一樣）」）：
  - 「劇集只有劇集創建者可以新增、刪減」：受邀的作者同意之後不能自己移出，邀請畫面會先說清楚。作者原本就有的權利不變：下架、改私人或刪除自己的劇本後，別人在劇集裡就看不到。
  - 劇集不改變任何一部劇本的權限。還沒公開或已下架的劇本放在公開的劇集裡，別人看不到，也不會知道它存在；創建者看得到自己的，並標明別人看不到，別人收起來的只剩名稱與作者。裡面沒有公開的劇本時，劇本庫不列出這個劇集。
  - 「劇集要加入劇本時優先顯示衍生劇本、我的劇本」：衍生劇本是從這個劇集裡的劇本或我的劇本延伸的，不分作者。排列在 `series.js` 的 `sortPicks`。
  - 「劇本介紹頁除了衍生劇本也會寫該劇本相關劇集」：劇本面板與劇本介紹最下面。公開的劇集人人看得到；私人的只有創建者，以及劇本在裡面的作者看得到。用閱讀連結打開的介紹不列。
  - 創建劇本的第一步與預覽頁都能選劇集或新增劇集，草稿就可以先放。同一部劇本可以在好幾個劇集。順序由創建者排。
  - 暫定：每人 50 個劇集、每個 50 部；同時最多 20 則等待中的邀請；婉拒後 30 天內不能再邀同一部；邀請結果在通知裡留 14 天。都在 `series.js` 最上面。
- 背景檢索（`js/engine/scenes.js`）：劇本 AI 每輪只輸出場景需求，不能指定素材編號。地點、時段、天氣沒變就沿用同一張，氣氛改變只調整亮度、色調與霧氣。要換圖時依序找：標籤符合、同地點放寬標籤、同分類的相近氛圍或主題、分類預設、中性背景。圖片讀不到時改用分類預設，再不行用中性背景，劇情不中斷。提示詞會告訴 AI 走到新的地方就換，一個故事可以換很多次（使用者 2027-01-02）。
- 遊玩背景的擴充（使用者 2027-01-02：「不用讓我挑 自己找適合的」「如果能動態效果更好」「一場遊戲可能會變換很多背景」）：`js/engine/backdrops.js` 有 76 張，53 張是 Pexels 的實景，23 張是專案自己建模算的，每個主題各至少 10 個不同地點（後來加的主題列在 `ALSO`），也多了 29 個子分類（宮殿樓閣、淹水的城市、太空船等）。全新的素材庫直接寫入；已經在用的下次開啟時補上，只補一次，管理者改過或刪掉的不動。編號用 BG 開頭，和後台上傳的 SC 分開。
  - 動態分三種，都在圖出現之後才加上：實景短片（5 到 6 秒循環、沒有聲音、每段 600 KB 以內）、燈火（跟著圖裡的燈明暗，只改透明度）、微粒（`js/feel.js`，多了灰燼、風沙、氣泡、光點）。關閉動態效果或手機設定減少動態時三種都不出現；省流量、3G 以下、畫面需要模糊、手機不准自動播放（例如低耗電模式）時不載入短片，只看圖。切到別的 App 就暫停。
  - 室內不下雨雪；短片裡已經在下雪時，不再疊一層雪。
  - 編號用 BG 開頭，不和後台上傳的 SC 編號相撞。已經在用的素材庫（本機或搬上 Firebase 的）開啟時會自己補上缺的背景，管理者改過或刪掉的不動。
  - 圖的主體放在上半部，因為下半部會被文字蓋住。還沒有圖的地點會用同分類氣氛最接近的一張。
- 每日更新：一律在 00:00 換日，時區暫定台灣時間，只由 `js/engine/day.js` 決定。換日時更新精選對象、推薦（依當時相容度重新發一組 10 位，昨天的選擇保留但不能再反悔）、探索與劇本推薦的排序、首頁各區塊、聊天列表的日期，Persona 每日整理也以此為準。App 開著跨過 00:00 會自動更新；正在看的完整卡片、聊天室、劇本和開著的面板不動，資料在背後換好。即時的不等換日：聊天、通知、喜歡與送花、個人資料與理想型的修改。以經過時間計算的不受影響：聊天室 72 小時、聊天紀錄 90 天、略過後 7 天。Twin 的每日次數與時間上限目前只有設定，之後實作時也用同一個換日。
- 首頁招呼語：照使用者裝置的時間，5:00 到 10:59 說「早安」，11:00 到 16:59 說「午安」，其他時間和讀不到時間時說「嗨」。頁面開著跨過時段或切回 app 時會自己換。規則在 `js/engine/day.js` 的 `hello`。
- 首頁今日精選：自訂入口上方，預設 6 張一起輪播，精選對象在前、精選劇本在後；標題旁可以只看其中一類，再點一次取消。自動輪播，也能用手滑動或點下方靠左的進度橫條；沒有暫停鍵，按住或滑動時會停，裝置開啟減少動態效果時不自動輪播。同一行右邊的滑桿圖示是自訂入口。精選對象和配對頁的精選是同一份名單，點進去開啟那個人的完整卡片。精選劇本暫定為劇本庫推薦順序的前 3 本。
- 頁面頂端：配對頁最上面一行左邊是 logo 圖示，中間是四個分頁，右邊是理想型設定（拉桿圖示），固定在最上面；下方維持全站導覽列。從右上角進理想型設定，上方有「返回配對」，會回到原本的分頁，開著完整卡片時回到同一個人。條件明細的右上角也有理想型設定，點開「符合 N 項」才會出現；從那裡進去，理想型上方有「返回配對」，會回到同一個人並重新展開明細。條件改變後那個人不在名單裡時，改為說明並顯示新的名單。首頁和「我的」的橫幅不變。
- 配對推薦：完整版面，一次一位，每組 10 位。照片左右留邊框並置中，寬度是畫面扣掉 32px 後的 95%（暫定），內容往下捲動，略過、送花、喜歡三個按鍵直接懸浮在內容上，後面沒有底色，反悔與刷新在照片右上角，和左上角的相容度垂直置中、底色一樣淡，按下後都先確認才執行；沒有可以反悔的對象時不顯示反悔。畫面不顯示剩幾位、共幾位或進度。只用按鍵選擇，沒有左右滑動手勢。略過時卡片往左離開，喜歡與送花往右，反悔時從原本的方向回來（0.3 秒，這段時間不收下一次選擇）；裝置開啟減少動態效果時改成淡出。從精選、喜歡我、探索點進來的卡片也一樣。順序是照片 1、最近、基本資訊、興趣、喜歡的劇本類型、個人簡介、破冰話題（位置暫定）、個人標籤與其他、照片 2 以後、對方公開的理想型、推薦依據，由 `js/card.js` 決定，和卡片編輯共用。條件疊在照片 1 右下角，顯示「✓ 符合 9 項」（必要加上加分），不寫總數，沒有外框和箭頭，用底線表示可以點，和名字在同一行。勾是綠色代表必要條件全部符合，橘色代表有必要條件不符合或未知；點開後明細接在照片下方，分成必要與加分，各自寫出符合、不符合和未知幾項。只比對自己的條件，不會透露對方沒公開的條件。個人名稱最多 5 個中文字或 10 個英文字母（全形字算 2、半形算 1，總和 10，換算暫定），註冊、卡片編輯、AI 故事的玩家名字與伺服器用同一條規則（`js/engine/schema.js` 的 `nameErr`）；以前取的長名字不會改，只在畫面上用「…」截斷。暫定：同一組內可以連續反悔，配對成功後不能反悔；中途刷新時沒看的人排到後面再出現；不足 10 位時有幾位顯示幾位；理想型改變後重新發一組；沒有次數或時間限制。
- 共同興趣（`shared` 條件）：可設為必要或加分，暫定至少一項相同就算符合。只用雙方公開的興趣比對，任一方沒有公開就是「未知」。
- 導覽列順序：首頁、劇本、配對、聊天、我的。新手引導照同樣的順序介紹。
- 分頁切換的動效：換到另一個主要分頁時，底部導覽列的圖示各做一個小動作（房子輕跳、場記板打板、愛心跳兩下、對話點點跳動、人點頭），不到半秒，樣式在 `css/feel.css`。劇本庫的分頁是滑動光條，亮線往上射出稍微張開的柔光、墊在文字後面，點分頁和左右滑用同一個算法（`js/motion.js` 的 `beam`）。關閉動態效果時都直接切換。
- 配對頁分頁：精選、推薦、喜歡我、探索，每次從導覽列進入都先到推薦，不記住上次的分頁（「我的」同樣一律先到 Persona）。精選橫向滑動，一個畫面完整 1 張加下一張一部分；喜歡我是 2×2 方格；探索是直向條列，一個畫面 2 個完整加第 3 個一部分，每張只放對觀看者有吸引力的資訊：「符合 N 項」一律用綠勾、不提不符合或未知（點進完整卡片才看得到橘勾與明細），接著是符合的條件（必要在前，公開的項目直接寫內容）、共同興趣、學歷與年薪（本人公開、而且沒有不符合你的條件才放，年薪標「自填」）、其他興趣和介紹，放得下幾個就放幾個，不列關係目標，也不重複；螢幕較矮時依序省略介紹、興趣（暫定）。精選的縮圖也寫「符合 N 項」。三處都點進同一張完整卡片，再用略過、送花、喜歡選擇。
- 精選與推薦：精選是目前沒有配對失敗的相容度前 3 名，推薦從第 4 名開始；其他人不到 10 位時，前 3 名才會補在推薦最後面。略過一位就由下一名補上；當天喜歡或配對成功的人留到當天結束並標示（暫定）。探索列出所有目前可以出現的人，依相容度排序（暫定），可以和精選、推薦重複。
- 配對失敗：任一方按略過就算，滿 7 日可以再出現在精選、推薦或探索，再略過就重新計時。已喜歡、對方還沒回應是等待中，不算失敗。封鎖、檢舉或已註銷的人不再出現。我喜歡的人略過我時，也從對方略過起算 7 日：這段時間維持「已喜歡」，滿 7 日後那次喜歡失效，可以重新選擇。被略過不主動通知，後端也不回傳略過紀錄（模擬資料的 `passesIn`）。
- 送花：取代個人卡片原本的收藏，「收藏對象」已取消（劇本的收藏不變）。喜歡我的 `kind`：`like` 是按喜歡，`flower` 是送花，會標示「送花給你」。送花後直接進聊天室，對方回應前最多傳兩則，滿了就停用輸入；對方本人回應視同配對成功，之後不限則數。match.likedMe 另外回傳 `room_id` 與 `message`（對方送花後開的聊天室和最後一則訊息），match.deck 的 `done` 另外帶 `talked`（送花後傳過訊息，undo 要拒絕）。聊天室的 `flower` 是 `{ by: me｜mate, sent }`，配對成功後是 null；規則在 `js/engine/social.js` 的 `flowerWhy`，伺服器由 `openFlower` 開聊天室、`send` 檢查則數、`onMatch` 通知配對服務（配對服務本身還沒有伺服器版）。收花的人在「喜歡我」和聊天列表都看得到花與訊息。暫定：等待期間只能傳文字和貼圖（貼圖也算一則），雙方的 Twin 都不代聊，配對後維持本人發言；收花的人可以回覆、喜歡或略過，略過後聊天室從自己的列表隱藏，不告訴對方；則數另外記，不因訊息到期或再按一次送花而重來。原型裡只有在線上的示範人物會在第二則之後約 6 秒回應，其他人維持等待。送花也算喜歡，對方也喜歡你就配對成功；已經按過喜歡的人可以再補送花；在推薦送出後可以反悔，聊天室一起收回，傳過訊息就不能反悔。**目前不收費、不扣點，價格與次數限制待決定。**對方收到只有示範資料，正式版要由後端送達。
- 相容度：依理想型篩選，放寬後才出現的人排在最後。必要條件雙向硬篩選，未知不排除。`strict` 預設 100（完全照設定）；調低時年齡、身高、體重、距離、年薪依比例放寬（最多 4 歲、6 公分、6 公斤、40 公里、年薪 20 萬元），低於 40 時居住地不再硬篩，放寬後不符合的項目會標示 ❌。相容度＝雙方理想型 70%＋雙方公開的個人簡介 30%，一邊沒有資料就只看另一邊。雙方理想型分成「對方符合我」與「我符合對方」，各自以必要條件 2、加分條件 1 計算，再取幾何平均；未知與「不限」不列入。個人簡介比對興趣（3）、簡介文字、最近、破冰話題與「和我相處」等自填欄位（2）、個人標籤（1），兩邊都有的項目才列入。以上權重都是暫定值。**簡介目前用關鍵字、同義詞與標籤比對，沒有使用 AI，看不懂用字不同但意思相近的內容。** 不讀 Persona 私人資料；喜歡的劇本類型屬於劇本契合度，不列入。對方沒有公開的條件仍用於篩選與計分，但不會出現在推薦依據、細項或數量裡。推薦依據只寫實際算進去的項目。這套分數和劇本契合度分開，互不讀取。
- 立體人體：即時繪製的 3D 模型，會緩慢轉動，也能左右拖曳。男藍、女紫，其他或不透露為青白。只有 AI 更新 Persona 或個人簡介更新時，鏡面掃過一次（`scanBody()`，約 1.1 秒），平常不播。模型由 MakeHuman 基礎人體（CC0）調整而成。
- 「生成 Persona／更新 Persona」按鍵在 Persona 分頁的資料完成度下方，人體與鏡子的說明收在旁邊的「？」。還沒生成過時播完整版，生成過則留在原頁、鏡面掃過一次。左右小卡在手機字體較大時收起標題前的圖示，不折行（`fitInfo`）。
- 第一次生成 Persona（`playGen`）：3D 人站在鏡前，倒影成形，鏡面掃過後成為一模一樣的另一位，約 5 到 6 秒，點一下略過（暫定）。動畫跟著真正的結果走：`persona.generate` 和存檔還沒回來時停在「倒影成形」，超過 8 秒加一行說明；失敗或超過 60 秒時倒影散去，可以「再試一次」或「稍後再生成」，已填的資料保留。關閉動態效果時直接顯示結果，不支援 WebGL 時用靜態圖。鏡中的是 Persona，不是 AI Twin，畫面文字不要混用。
- Twin：預設不允許離線自主互動；開啟後預設每日 5 次、30 分鐘；感情史、收入、健康預設為不談的話題。
- 自動輪播：首頁今日精選與劇本頁大卡共用同一套。大卡的內容是目前分頁與篩選的結果，點封面開啟劇本詳情。暫定每 5 秒換一張，播完回到第一張；碰到、滑動、滑鼠停留、鍵盤操作或開著面板時暫停，離開頁面、切到背景、系統設定減少動態效果或只有一本時不播放。兩處都沒有暫停鍵，按住或滑動就會停。劇本庫的大卡是滿版，右側不露出下一張，底部淡入背景，短進度條疊在封面內左下角。
- 劇本庫「依關係階段」：每個階段三張一組，中間最大、兩側稍小，左右滑動前後循環，不自動輪播。點中間的封面打開劇本，點兩側先移到中間，鍵盤用左右鍵。1 部放中間；2 部不循環也不重複。其他分區是一排封面。
- 劇本庫大封面的按鍵：符號、文字與底部一條光（`js/app.js` 的 `coverLight`），取代封面左下角原本的短進度條。光條隨這張封面的展示時間由左走到右，走完是換下一張封面，不會自動開始；停下時淡出，減少動態效果或只有一本時是不動的整條光。
- 劇本匹配與劇本房間：去背，大線條符號加小文字，左匹配右房間，整塊都能按。
- 劇本標籤：每部劇本在標題下面用一行淡字標出人數、主題與分類標籤。卡片放主題和前兩個標籤，詳情頁全部列出。人數是單色圖示（單人一個人形、雙人兩個人形，篩選面板的人數選項也有同樣的圖示），用字和篩選面板一樣（`js/app.js` 的 `sTags`）。為了沉浸，不用底色或外框、不壓在圖上，遊玩時不顯示。
- 劇本庫篩選：漏斗圖示的面板有人數（不限、雙人、單人）、玩過沒（不限、沒玩過、有玩過）、主題（選 1 種）、標籤（可以選好幾個，要全部符合；只列出目前有劇本用到的），可以同時套用。人數和分頁是同一件事：選雙人就切到「雙人共遊」，不限就是「為你推薦」，所以兩邊不會矛盾；在收藏裡選人數則留在收藏。切換分頁會保留其他條件。「有玩過」包含還沒玩完的劇本。
- 優先顯示（使用者 2027-01-01 確認）：篩選面板最上面可以選熱門、最新、評分，只換順序，不會藏起任何劇本，能和人數、玩過沒、主題、標籤、搜尋、收藏一起用。沒選就照原本的推薦順序（「有玩過」是最近玩的在前），再點一次取消。規則在 `js/engine/library.js`：最新看第一次公開的時間；評分看畫面上的平均星數，同分時評價多的在前，還沒有評價的排在最後；熱門是近 30 天開始玩的人數 ×3 加上收藏人數 ×2（比重與天數暫定）。下方「依你的興趣推薦」與「依關係階段」不受影響。人數是示範資料，`server/` 還沒有劇本庫，正式版由後端統計。
- 推薦的劇本（`recs`，使用者 2027-01-01 確認）：放在個人卡片「喜歡的主題和標籤」下面，本人從公開劇本庫挑，最多 5 部。卡片上先寫最多 2 個名稱，第二個放不下就不顯示；右邊的書本按鍵附總數，點了往下展開全部的封面與名稱，再點封面看劇本介紹。只存劇本編號，改名、換封面會跟著變，下架後別人就看不到，本人在編輯時可以移除。和其他欄位一樣先存成草稿，按「公開」別人才看得到；不影響相容度，魔法棒也不會改。
- 作者選背景和音樂（使用者 2027-01-03：「改成可以由作者選，但是非必要條件。若未選則由ai自選，若選了則可以選擇「全局相同/只當開場」」）：兩樣分開選，都可以不選。沒有選，從開場起依劇情挑；選了「全局相同」整場不換；選了「只當開場」，背景用到 AI 第一次換場景，音樂用在前兩輪，第三輪起由 AI 挑（第二輪就遇到緊張的場面會提早換）。以前選過音樂、沒有範圍的劇本等於「全局相同」，因為原本就是整場播那一首。
- 遊玩時換音樂（使用者 2027-01-03：「除了根據劇本場景也根據當下氣氛」）：AI 每一輪寫場景時多填一個情境（`themes.js` 的 `MOMENTS`，24 種，例如追逐、告白、離別），程式再依情境、氛圍、主題、標籤、地點和強度替每首算分，挑分數最高的（`music.js` 的 `step`），不多呼叫 AI，也不把歌單交給 AI。同一種氣氛不換；剛換過兩輪內不換，除非進入或離開緊張的場面。雙人兩邊永遠同一首，分開在不同地方時氛圍合起來看。換的時候新的載好了才交叉淡入，載不到就繼續播舊的；手機開了省流量時整場同一首。
- 每個素材都有編號和標示（使用者 2027-01-03：「每個素材都要有編號和風格描述或標籤方便Ai快速選擇，系統化」）：音樂每首都要有主題、分類標籤、情境、氛圍、地點、節奏、強度、主要樂器和一句風格描述，用字只能從清單選，沒有的寫「無」，漏寫時測試會擋下（`music.js` 的 `check`）。氛圍和地點沿用場景圖的清單。編號不改、不重用：內建的用 MU001 到 MU999，後台上傳的從 MU1001 起。作者的選擇頁和素材後台都能用編號、標籤、情境或樂器找。
- 背景音樂（使用者 2027-01-02 要求納入素材庫）：每個主題至少一首，其餘依分類標籤增加（`music.js` 的 `SEED`，後台也可以加）。在後台換掉通用音樂後，App 下次進入故事就播新的（清單最多沿用 10 分鐘）。授權沒確認的不能啟用；標為不可使用後就不再提供，改播同主題的其他音樂；正在當通用音樂的要先換一首才能停用或刪除。上傳的要聽過整首才能啟用，內建的已經在播，後台標示「沒試聽」。預設開啟，開關記在這個裝置（`meeror.music`）。瀏覽器要求先有點按才能發聲；切到背景時暫停。
- 介面風格（使用者 2027-01-03 要求「依照劇本風格設計不同主題(UI)，可以讓作者選擇(必要條件)」）：作者創建劇本時一定要選一種，遊玩的畫面跟著變：字體、紙張、選項、按鍵、倒數、手冊、選單和進場。按鍵的位置、順序、大小與玩法每一種都一樣；兩位玩家看到的一樣；App 其他頁面不受影響。
  - 先做基本款，每個主題一種：信箋（浪漫）、卷宗（懸疑）、墨卷（古風）、拼布（溫馨）、光屏（科幻）、裂影（驚悚）、探路（冒險）、票根（年代）、警報（災難）、素頁（其它，就是原本的樣子）。名稱和對應是暫定值，作者可以不照推薦選。
  - 沒選就不能正式生成。以前的劇本、草稿與內建劇本用主題對應的那一種；衍生與重新生成沿用原作選的，可以改。生成後在「封面、背景、音樂和介面」隨時可以換。AI 不替作者選，訪談也不會問。
  - 劇情文字底下一律有自己的紙張，場景圖留在上面，所以不管圖是亮是暗、會不會動，字都看得清楚。字級放大、行距、「減少動態效果」照常有效；進場只播一次，不閃爍。
  - 等玩伴的畫面、劇本介紹與結算頁維持原本的樣子。
- 導覽頁與新手引導：導覽頁是歡迎、打造 Persona、故事喜好調查三段；新手引導是實際畫面上的逐步說明，分五段共 15 步，其中一步要使用者親自打開「卡片編輯」。前四段接在導覽頁後面，Twin 段在第一次進入自己的 Twin 聊天室時出現。引導只自動出現一次，可以略過，也能從設定重看。狀態存在 `onboarding.tour` 與 `onboarding.twin`；同一個裝置的訪客看過後再註冊，不會重複出現（`meeror.tour`）。
- 小提示（使用者 2027-01-01 要求多一些引導，但不能讓人覺得煩）：只有「和 Twin 聊聊」和「帶入其他 AI 對你的了解」兩種，出現在首頁（自訂入口下面，和「還有設定可以補完」同一格，兩者不會同時出現）與 Persona 總覽（Persona 卡片下面），是版面裡的一格，不蓋住內容。聊天、故事、配對、等待與付款的畫面一律沒有。暫定的次數與間隔都在 `js/engine/hints.js` 的 `RULES`：註冊隔天起才出現；出現過之後至少隔 3 天；同一天只有一種、只在一個位置；每種最多 3 天；按 × 關掉的那一種不再出現，另一種也休息 14 天；點進去的當天不再出現；已經和 Twin 說過話、已經匯入過，就不再提示那一種；相處風格填了 3 項以上不提示匯入；Twin 暫停、撤銷或關閉記憶時兩種都不出現；剛收起「還有設定可以補完」時休息 3 天，之後首頁也不提示匯入。紀錄跟著帳號，換裝置一樣。設定的「偏好」可以整個關掉，重新打開會從頭算。文字只說做了有什麼好處，不說資料不夠，也不說會影響配對。
- 固定的引導入口（不算次數）：「最近從聊天學到的」與 AI 記憶還是空的時候、理想型魔法棒找不到依據時、劇本結算頁與 AI 故事結束後，都可以直接去和 Twin 聊聊。從故事過去時，輸入框先放好「我剛玩了《…》。」，不會自己送出，也不寫同伴的事。匯入 Persona 另外放進設定的「我的資料」與自訂入口（「匯入資料」，不是預設）。
- 群組聊天暫緩：`js/config.js` 的 `GROUP_CHAT` 為 false 時，介面不顯示群組分頁與群組聊天室，程式與示範資料保留。
- 「我的故事」固定入口：只有書本圖示，在劇本庫標題右邊和「我的」最上面一行的鈴鐺左邊（四個分頁都看得到）。返回時回到原本那一頁與分頁。首頁自訂入口的選項照舊。
- 劇本庫標題右邊由左到右是搜尋、收藏（愛心）、我的故事（書本）、創作（筆）。收藏不在分頁列：點愛心只看收藏，再點一次回到原本的分頁。下排只放分類，右邊是篩選和「>」（換到下一個分類，最後一個再按回到第一個）；放不下時只有分頁文字會捲動，並自動捲到選到的那一個。
- 「我的」：分頁為 Persona、卡片編輯、理想型、Twin 設定。Persona 唯讀，資訊卡與描述上的對話框圖示會打開自己的 Twin 聊天室；個人資料欄位與三層權限在 Persona 分頁的「資料與權限」（暫定位置）。
- 卡片編輯：畫面照配對推薦，點哪一塊就在原地改。停手約半秒自動存成草稿，改回和公開版一樣時草稿會移除。按「公開」才會被別人看到，「放棄修改」回到上次公開的版本。照片 3 到 6 張，第 1 張是主照片與頭像，左下角只放名字（配對頁另有上線圓點）；照片比例在直式 3:4 到橫式 4:3 之間（暫定），超出的自動置中裁掉，本人可以按「裁剪」移動、放大和選比例。只存裁剪後的圖，原圖留在當次開啟的頁面，重新開啟後只能在現有範圍內再裁；未滿 3 張可以存草稿，不能公開。以前公開過、照片較少的卡片仍可更新，只是不能再變少（`publishable`）。
- 喜歡的主題和標籤（欄位名稱仍是 `genres`）：卡片上獨立一欄，選項是 9 個主題和 41 個標籤（`themes.js` 的 `LIKES`，不含「其它」和角色視角那組），最多 12 個。沒選就不顯示，雙方公開的相同項目標「共同」，不影響相容度。選過的故事喜好不會自動公開，在卡片編輯按「帶入我的故事喜好」才放進草稿。按魔法棒時重新推算：先依本人在劇本庫的瀏覽（1 分）、自己按的收藏（2 分）、遊玩（3 分），至少 3 部劇本才算資料足夠；不足時改用公開的興趣推，有 AI 時由 AI 從同一份清單挑，都推不出來就保留原本的選擇。取最高分一半以上的，最多 5 個。分數、門檻與對照表（`ACT`、`HINT`）都是暫定值。結果只進草稿，來源（`genresFrom`）只有本人看得到。瀏覽紀錄在打開劇本介紹時記一筆，不影響劇本推薦排序，關閉「依劇本行為個人化推薦」時停止記錄並刪除；保存期限未定。劇本與預設收藏是示範資料，預設收藏不計入。`server/` 還沒有劇本庫、收藏與瀏覽紀錄的介面，目前在伺服器上一律用 Persona 推。
- 學校（`school`）：卡片編輯基本資訊的選填項目，最多 20 字，只能由本人填寫、未經驗證。公開時，探索與完整個人卡片用校名取代學歷（`shownBasics`）；沒填或關掉顯示就照舊寫學歷。填入時顯示開關會自動打開（暫定），按公開後才對外。理想型的學歷條件仍看學歷，不看校名。魔法棒不會送出或推測校名，Twin 送出訊息前會攔下沒有公開的校名。示範人物的校名都是虛構的。
- 年薪（`income`）：卡片編輯基本資訊的選填項目，單位新台幣萬元，1 到 9999 的整數，只能由本人填寫。沒填就不顯示；填入時顯示開關會自動打開（暫定），按公開後才對外。輸入處註明自行填寫、未經驗證與誰看得到。魔法棒不會推測或填寫，也不把年薪當素材。填了但沒公開（含草稿）時，Twin 送出的訊息若帶出這個數字會被擋下。理想型的年薪是雙向拉桿，可設必要、加分與是否公開；暫定 0 到 300、每格 10，拉到最右邊代表 300 萬元以上，兩端都拉滿等於不限。對方沒填或沒公開都是「未知」，不會被排除，也不計分。
- Persona 每日整理（`js/engine/persona-ai.js` 的 `organize`）：有聊天的日子，隔天 00:00 後整理一次，沒聊天就不動。只讀本人親自打的文字，不讀對方、Twin 代聊、系統提示與群組。結果存在 `persona_digests`，畫面是 Persona 分頁的「最近從聊天學到的」，預設收合，說明放在「？」；分成「你說過」與「AI 推測」，每一則都要能在原話找到依據；同時更新人格描述，但不改本人填的欄位，也不自動公開。描述設為公開或完全私人時不改寫描述。敏感主題與聯絡方式不記錄。遵守「允許 Twin 保留長期記憶」，關閉期間的聊天之後也不會回頭讀。整理出來的內容只給自己的 Twin，不受聊天 90 天期限影響，可以逐則刪除。暫定：伺服器在 00:00 換日時整理，之後每 30 分鐘補做一次，失敗同一天最多試 3 次，停很久時最多補 7 天。**操作版沒有伺服器排程**，由打開 Persona 頁時補做，需要接上開啟者的 Claude；沒有接上就不整理，也不顯示假結果。
- 從其他 AI 匯入（`js/engine/import.js`）：畫面上一律寫「GPT、Gemini、Claude、Muse 等 AI」，不列成只限某幾家，要改只改 `AIS`。故事喜好的選項取自 `themes.js`（9 個主題加 12 個熱門標籤，和註冊頁一樣）。提示詞只問現在真的用得到的項目：性別、年齡、居住地、學經歷、星座、MBTI、興趣、七項相處風格、說話習慣、價值觀、生活習慣、相處期待、喜歡的故事類型；選項取自 `PERSONA_FIELDS`，欄位改了提示詞跟著改。身高、體重、身材不問，回答裡有寫才讀。要求對方把說過的和推測的分開，不寫密碼、證件、地址、聯絡方式、學校與公司名稱、收入、健康、政治宗教、感情經歷和其他人的資料。
- 匯入的確認：每一項都由本人勾選才會存，下面寫出目前的權限與用途。說過的預設勾選；推測的、比較私人的（和 Twin「不談的話題」同一份定義）、會取代原本內容的都不預設勾選；已經有的不再列出。有欄位的放進欄位，說話習慣、價值觀、生活習慣、相處期待放進「性格補充」並寫上名稱，故事類型併進故事喜好。密碼、證件、電話、信箱、地址直接拿掉，只說拿掉幾項。沒有分段的回答一律當成推測。解析不呼叫 AI，貼上的原文不保存；舊提示詞拿到的回答也讀得懂。
- 理想型魔法棒（`composeIdeal`）：按下就授權這一次，由 Twin 依 Persona 列出建議與依據，勾選後才填入，按「儲存設定」才生效，可以復原。本人設過的條件預設不勾；新增的一律是加分且不公開，取代時保留原本的必要或加分。性別、年齡、外型、距離、學歷、職業、年薪、星座與 MBTI 不推測，完全私人的 Persona 欄位不使用。沒有接上 AI 時只用填好的欄位直接對應。 兩處魔法棒按鈕是同一個線條圖示，沒有底色，白色描邊讓它疊在照片上也看得清楚。
- 公開的理想型：在卡片編輯逐項打開，預設全部不公開。公開時把條件的文字存進個人簡介（`ideal`），沒公開的條件不會存進去，但仍用於配對。之後改了理想型設定，卡片編輯會提示更新。
- Persona 與個人簡介：Persona 由 AI 整理、只能透過補充資料、匯入、重新生成或每日整理更新；個人簡介由使用者自己寫，配對、候選名單與聊天對象都讀它。沒寫時顯示系統草稿（`draftProfile`），只使用公開的 Persona 欄位，是固定句型。
- 最近與破冰話題：兩個都是公開欄位，沒填就不顯示。使用者可以自己寫，也可以按卡片編輯右下角的魔法棒（`composeCard`）。素材只有卡片會公開的項目與公開的 Persona 欄位，語氣依 Twin 風格設定或公開的相處風格，不含聊天與 AI 記憶；Persona 沒有公開的項目會在草稿裡關閉；本人沒寫近況時「最近」一定留空。結果只進草稿，可以復原。配對成功後，本人接手且還沒說過話時，對方的破冰話題會出現在輸入框上方。
- 預設權限：公開為性別、年齡、居住地、興趣；完全私人為體重、外型與身材；其餘僅 Twin 可用。舊資料只收緊仍停在舊預設的欄位，使用者改過的不動。輸入欄位旁的用途說明由 `useNote` 產生。
- 保存期限：只有聊天訊息保留 90 天。Persona、AI 記憶、Twin 活動、劇本紀錄不套用。Twin 活動只記訊息編號，不另存回覆內容。Twin 活動本身要保留多久待確認。
- 個人聊天室與 Twin 代聊：每間個人聊天室都有 `mode`，群組沒有。watch、assist 算開，takeover、paused 算關；總設定（全開、全關、自訂）的開關在聊天頁最上列，鈴鐺左邊，由各聊天室推算，一致時記在 `twin.autoChat`，新配對照它決定預設模式。`chat.twinAll(on)`（PUT /chats/twin-mode）一次套用到所有個人聊天室。名稱依雙方即時狀態顯示，`/chats` 需回傳 `mode` 與 `partnerTwin`（對方最後一則是否由 Twin 發出）。`twin.told` 表示已看過第一次代聊的說明。舊資料的 Twin 對話會併入同一個人的聊天室，原本只有真人的聊天室維持本人回覆。
- 自己的 Twin：聊天頁最上方的獨立卡片，可以改名（`twin.name`，最多 12 字，只有本人看得到），不列入其他對話的分類，不能取消置頂。
- 劇本創作：新作品使用分步設定或 AI 訪談，生成後內容不能直接修改；早期的作品仍然可以修改標題、簡介、世界背景、故事起點、核心目標與每輪由誰選擇。衍生作品的授權只能與上游相同或更嚴格。核心世界觀以原作簡介呈現，是否違反由人工審核判斷。分享連結不會過期，可由建立者撤銷，原型連結只能在同一台裝置開啟。
- 劇本評價：整體與四個面向都用五星（已確認）；只有整體必填。作者不能評自己的作品（已確認）。評論滿 5 則才整理重點，原型用關鍵字分類。重複內容或短時間大量評價只加上標記，等待人工複核。熱度公式與創作者點數規則未定，沒有實作。
- 劇本推薦：原本的契合度，加上評價品質（則數少時往 4 星靠攏）與個人偏好（自己的評價、遊玩、收藏），權重為暫定；關閉「依劇本行為個人化推薦」時不使用個人偏好。再加上故事喜好（下一條），首頁的精選劇本、劇本庫「為你推薦」與「依你的興趣推薦」都照這個順序。
- 故事喜好調查（使用者 2027-01-03：「主要目的是作為剛開始的用戶調查，幫助推薦符合用戶喜好的內容」「先2讓用戶一頁直接選擇，之後再接3滑卡但滑的是真的劇本庫的熱門劇本(依照前面選擇的主題及標籤)，若這邊滑喜歡的劇本優先推薦，相關主題及標籤也增強演算法，背滑不喜歡的反之」「滑卡大概滑5~15張，依照所選的主題或標籤數量調整，選越多給滑越多」「調查滑卡時會顯示滑卡進度，滑對象不用顯示」）：
  - 三步：一頁選完（主題、標籤、玩法、不想看到的，下方預覽跟著變）→ 滑劇本 → 先看看這幾部。每一步都能跳過。從設定「修改故事喜好」打開時可以只儲存、重滑或清除滑過的紀錄。
  - 張數：5 張，每多選一個主題或標籤多 1 張，最多 15 張（`taste.js` 的 `DECK`）。公開的劇本不夠時有幾部就幾張，不重複。先放符合的、各主題輪流、熱門的在前，不夠用相近的補，再用整體熱門的；不放自己寫的、玩過的、有不想看到的。
  - 分量（暫定，`taste.js` 的 `W`）：自己選的主題 20、標籤各 8（最多 3 個），都不符合扣 15；人數符合加 6、不符合扣 10；滑過的卡片讓相關的主題每張 4、標籤每張 2.5（最多算 2 張）。加分越接近滿分加得越少。滑喜歡、還沒玩過的排在其他劇本前面；滑不喜歡的那一部扣 30，也不主動推薦。
  - 自己選的比滑卡大：選了喜歡的主題，不會因為滑不喜歡變成扣分；不想看到的不會因為滑喜歡又出現。一張不喜歡不會把整個主題藏起來。
  - 不重複算：玩過或評過的劇本只看真的紀錄，不看滑卡；滑過的不再另外算收藏。滑喜歡不會加入收藏，也不算瀏覽，不影響個人卡片。
  - 「不想看到」只是不推薦，搜尋、篩選和劇本庫最後面都還找得到；劇本匹配不限劇本時也先不挑這些。
  - 關閉「依劇本行為個人化推薦」時不看滑卡，也不請人滑；自己選的喜好照用。
  - 答案只用來推薦劇本和玩伴，不顯示給別人。以前的調查問過、現在不再問的（作品、氛圍、和誰玩、自訂）不影響推薦，留在資料裡，本人可以在設定拿掉。不問健康、政治、宗教等敏感的事。
  - 進度只在調查的滑卡顯示，配對頁滑對象不顯示；兩邊是不同的元件。
- 聊天：支援文字、劇本、故事、貼圖與圖片；已讀狀態待後端定案。「故事」目前是自己玩過的劇本結局，可選擇是否附上自己的選擇，不帶出同伴。貼圖為影 Mist（檔名 `yao`）、映 Rose（檔名 `liri`）各 16 張（`assets/stickers`，344×248 去背 WebP）。個人聊天室只有真人接管時能傳貼圖、圖片與故事；和自己的 Twin 只能傳文字與圖片。原型的圖片存在瀏覽器 IndexedDB。
- 聊天室標題下面的一行（使用者 2027-01-02 選定）：原本劇本、四種模式、「誰在發言」各佔一排，共約 171px（360 寬的手機），收成一行 49px。由左到右：
  - 雙人頭與模式：Twin 和本人的頭像，圈圈框住正在參與回覆的人，換模式時圈圈會移過去（使用者指定保留）。本人的頭像用「卡片編輯」公開的第一張照片，沒有照片才用預設頭像。這一行的名稱縮成旁觀、協作、接管、暫停，點開的面板寫全名（暫定）。
  - 故事：只放一個，依序是最近玩、還在進行的，等人加入的，最近結束的。封面角落的 +幾個只算其他進行中的故事，結束的不算（使用者 2027-01-02 同意），等人加入的還沒開始，也不算（暫定）。這個聊天室還有別的故事時，名稱旁有小箭頭，點了列出全部；只有一個時直接打開「接著玩、保存、閱讀」（暫定）。
  - 接手：「我來回」馬上換成真人接管；已經是本人在回覆時，同一個位置是「交給 Twin」，換成旁觀（按鍵名稱暫定）。Twin 在設定裡停止運作時不顯示「交給 Twin」。
  - 排法（使用者 2027-01-02 選定）：模式在左、故事在中間撐滿、接手在右。沒有故事時左右兩顆照樣在兩端。放不下時先縮短故事名稱，再來只剩封面；其他兩格不收。有人退出時只留下故事，送花等待回應時仍是送花那一條。
  - 旁觀和暫停時，輸入框的位置是一顆「切換模式才能輸入」的按鍵，點了就能換模式。打到一半的字在換成不能輸入的模式時先留著，換回來還在。
  - 換模式的面板（使用者 2027-01-02 指定整合成一個）：點雙人頭或「切換模式才能輸入」打開。標題旁的「？」在同一個面板裡展開和收起說明：圈圈與虛線的意思、每種模式的完整說明（換掉平常那一句短的）、Twin 會標示 AI 與不代表本人承諾。每次打開都是收起的。展開後 0.4 秒內不換模式，避免連點兩下誤觸（暫定）。
- 聊天室的左右滑（使用者 2027-01-01 確認）：手指往右滑離開聊天室，往左滑看對方的個人卡片，程式在 `js/swipe.js`。離開是回到聊天列表，和左上角的返回相同，不是選單裡會開始 72 小時倒數的「退出聊天室」。點頭像和「更多」選單打開的是同一張卡片，看完回到原本的捲動位置，在卡片上往右滑也能回來（暫定）。自己的 Twin 與群組沒有「對方」，往左滑不換頁（暫定）。螢幕左右邊緣 28px 留給手機的返回手勢，打字的那一列、貼圖、長按選字都不觸發。還沒送出的字離開時先留著，再進來會放回輸入框，重新打開 App 就清掉。
- 封鎖／檢舉：配對頁的個人卡片捲到最底下有檢舉，送出後對方從配對頁的名單移除，推薦換下一位，完整卡片回到名單。封鎖只在聊天室。原型已提供聊天室入口、理由選單、封鎖清單與解除封鎖；目前記錄只存在本機，不會送交審核團隊，也不會在伺服器端阻止聯絡。正式上線需要接上表格中的後端端點、審核工作台、申訴和年齡政策。
- 人物圖片：原型用程式繪製的插畫；後端在推薦對象回傳 `photo`（圖片網址）時，配對卡會改用照片；`online` 為 true 時顯示在線綠點，是否公開在線狀態待規格確認。
- 帳號：原型的帳密只在本機驗證格式，不會送出；正式版需由後端處理。

## 注意

- `assets/scenes/` 原本的 7 張場景圖是專案自製的程式算圖，專案負責人 2027-01-01 確認可以正式使用，狀態是「啟用」。2027-01 擴充的 76 張依專案負責人「可以去網路上找能商用沒有版權問題的公開素材或是自己生成」加入：Pexels 的 53 張逐一打開來源頁確認過授權，可以商用、可以修改，但不能原樣轉賣，也不能拿去做圖庫，所以素材後台不要對外開放。逐張的作者與來源在 `assets/scenes/CREDITS.md`。
- 背景素材的內容安全由管理者人工確認，沒有自動審核。
- 所有人物、劇本、配對結果都是虛構示範資料。
- `safety` 操作在模擬模式下會寫入 `localStorage`，清除瀏覽器資料後即消失；檢舉回條只用於原型展示，並不代表有人收到或處理案件。
