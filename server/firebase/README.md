# 素材庫搬到 Firebase

素材庫是遊玩背景（圖片、影片）和音樂，加上它們的分類、標籤、來源與授權、啟用狀態，以及每個主題的通用音樂。這份說明把整個素材庫搬到 Firebase：資料放 **Firestore**，檔案放 **Cloud Storage**。

現在只是準備好，還沒有開任何 Firebase 專案。沒有改設定之前，素材庫照舊放在鏡伴的伺服器。

**不會跟著搬的：** 劇本、故事、聊天、個人資料、作者自己上傳的劇本封面。它們留在鏡伴的伺服器。素材編號（SC001、MU001）搬家後不變，所以劇本和故事裡用到的素材不會斷掉。

## 開始之前要先知道

| 事情 | 說明 |
|---|---|
| 要先有伺服器 | Firebase 只負責存放。素材後台和檢查授權的規則在 `server/`，要先找地方把它跑起來。操作版沒有用到伺服器，不受影響 |
| 地區選了就不能改 | Firestore 和 Cloud Storage 都一樣，選錯只能重開一個再搬一次 |
| Cloud Storage 要付費方案 | 一定要升級成 Blaze（用多少付多少）才能放檔案。Firestore 在免費的 Spark 方案就能用 |
| Blaze 沒有自動煞車 | 預算通知只會寄信，不會停止服務。請一定要設預算通知 |
| 請開新的專案 | 安全規則是整個專案共用一份。和其他網站共用專案，發布這裡的規則會蓋掉那個網站原本的 |

**費用大概怎麼算**（2027-01-02 查官方頁面，以當時的公告為準）

- **Firestore：** 每天免費讀 5 萬筆、寫 2 萬筆，免費存 1 GiB。鏡伴的伺服器每次啟動讀一次整份素材庫（一張場景圖大約 6 到 10 筆），之後每分鐘最多讀 1 筆確認有沒有變，所以玩家再多也不會增加讀取。
- **Cloud Storage：** 免費額度（每月存 5 GB、下載 100 GB）只給美國的 `us-central1`、`us-west1`、`us-east1`。放台灣沒有免費額度，存放每 GB 每月約 0.02 美元，下載到亞洲每 GB 約 0.12 美元。伺服器會把下載過的檔案留在自己的資料夾，同一個檔案不會一直重複下載。

## 搬家步驟

### 一、在 Firebase 網頁上準備（只做一次）

1. 建立一個新的 Firebase 專案，記下**專案編號**。
2. 升級到 **Blaze** 方案，並設定預算通知。
3. 建立 **Firestore**：版本選 Standard，資料庫編號用預設的 `(default)`，地區選 `asia-east1`（台灣），規則選「正式版模式」。
4. 建立 **Cloud Storage**，記下**儲存桶名稱**（通常是 `專案編號.firebasestorage.app`）。想用免費額度選 `us-central1`；檔案會先存到鏡伴的伺服器再給玩家，放美國只有第一次讀比較慢。想讓資料都在台灣就選 `asia-east1`。
5. 發布安全規則：把 `firestore.rules` 和 `storage.rules` 的內容，分別貼到 Firestore 和 Storage 的「規則」分頁，按發布。
6. 到「專案設定 > 服務帳戶」產生新的私密金鑰，下載的檔案放在伺服器上，**不要放進這個程式庫、不要傳給別人**。

### 二、設定金鑰

在伺服器的環境變數加上這三個：

```
FIREBASE_PROJECT_ID=專案編號
FIREBASE_STORAGE_BUCKET=儲存桶名稱
GOOGLE_APPLICATION_CREDENTIALS=金鑰檔的完整位置
```

主機不能放檔案時，改用 `FIREBASE_SERVICE_ACCOUNT`，內容是整個金鑰檔的文字。跑在 Google Cloud Run 時兩個都不用設，直接給那個服務帳戶 Firestore 和這個儲存桶的讀寫權限。

### 三、搬

先停用素材後台（搬家時不要新增或修改素材），再到 `server/` 依序執行：

```
npm run library -- export ../library-pack --from local
npm run library -- import ../library-pack --to firebase
npm run library -- check ../library-pack --in firebase
```

第三個指令會逐筆比對資料、逐檔比對內容，也會檢查劇本和故事用到的素材都在。看到「核對通過」才往下走；有問題時會列出是哪幾個。

中途斷線沒關係，同一個 `import` 再執行一次就會接著做。

### 四、切換

在伺服器的環境變數再加兩個，然後重新啟動：

```
LIBRARY_DB=firebase
LIBRARY_FILES=firebase
```

打開素材後台和一個故事，看圖片、音樂是不是正常。

### 想退回原本的地方

拿掉上面兩個設定再重新啟動，就回到搬家前的樣子，原本的資料沒有被動過。如果搬過去之後又新增了素材，先搬回來再切換：

```
npm run library -- export ../library-back --from firebase
npm run library -- import ../library-back --to local --replace
```

## 平常使用

- **新增、修改素材：** 照舊用鏡伴的素材後台。
- **App 更新後：** 執行 `npm run library -- sync`，把新的內建素材補上雲端。還沒補上之前由 App 自己提供，不會壞。
- **直接在 Firebase 網頁上改了資料：** 伺服器不會馬上知道，執行 `npm run library -- reload`。
- **備份：** `npm run library -- export` 產生的資料夾就是完整的備份。裡面沒有金鑰。

## 給工程師

- **資料：** 每張資料表是一個集合，文件編號就是素材編號，集合有 `scene_assets`、`scene_categories`、`scene_tags`、`scene_asset_tags`、`scene_files`、`music_assets`、`music_themes`、`music_files`、`builtin_files`。`library_meta/current` 是版本資料。`_n` 是加入的順序。
- **檔案：** 都在儲存桶的 `library/` 底下。`sf` 是場景圖與影片，`mf` 是音樂，`bi_` 是原本跟著 App 的素材。
- **讀取：** `server/library.js` 在記憶體放一份，每分鐘最多看一次版本，只重讀改過的文件。兩台伺服器同時改時，後寫的會被拒絕並重讀。
- **限制：** 一筆文件 1 MiB，一次請求 18 MiB，寫入筆數沒有上限（以前的 500 筆已在 2023-03-29 取消）。Firestore 不能存「陣列裡還有陣列」，這種欄位存成文字。伺服器不做條件查詢，不需要建立索引。
- **不需要安裝套件：** 用 Node 內建的功能直接呼叫官方的 REST 介面（`server/cloud/`）。
- **換成別家：** 在 `server/library.js` 的 `CLOUDS` 加一家，資料庫提供 `head`、`load`、`read`、`commit`，檔案提供 `put`、`get`、`remove`、`list`，其他都不用改。兩邊可以分開換，例如資料放 Firestore、檔案放別家。

**用官方的本機模擬器測試**（不會連到真的 Firebase，也不用帳號。需要 Java 21 以上）：

```
cd server/firebase
npx firebase-tools@15 emulators:exec --project demo-meeror --only firestore,storage "node --test ../../test/library-cloud.test.js"
```

平常的 `npm test` 用 `test/fake-firebase.js` 當替身，不需要模擬器；只有模擬器會執行安全規則。

官方文件：[Firestore 限制](https://firebase.google.com/docs/firestore/quotas)、[Firestore 地區](https://firebase.google.com/docs/firestore/locations)、[Cloud Storage 需要 Blaze](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)、[Firebase 價格](https://firebase.google.com/pricing)、[Cloud Storage 價格](https://cloud.google.com/storage/pricing)、[避免意外帳單](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills)
