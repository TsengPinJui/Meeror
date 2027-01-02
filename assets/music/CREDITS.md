# 背景音樂來源與授權

這 8 首是素材庫一開始的內容，一個主題（劇本類型）一首通用音樂。曲目、循環範圍與授權記錄在 `js/engine/music.js` 的 `SEED`，這張表要和它一致，`test/music.test.js` 會檢查。

| 檔案 | 主題 | 曲名 | 作者 | 來源 | 授權 |
|---|---|---|---|---|---|
| scifi.mp3 | 科幻 | Infinite Wonder | Kevin MacLeod | FreePD | CC0 1.0 |
| suspense.mp3 | 懸疑 | Mysterious Lights | Bryan Teoh | FreePD | CC0 1.0 |
| detective.mp3 | 推理 | Satin Danger | Kevin MacLeod | FreePD | CC0 1.0 |
| healing.mp3 | 療癒 | Kalimba Relaxation Music | Kevin MacLeod | FreePD | CC0 1.0 |
| fantasy.mp3 | 奇幻 | Painting Room | Kevin MacLeod | FreePD | CC0 1.0 |
| montagne.mp3 | 冒險 | La montagne | Komiku | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Its_time_for_adventure_/Komiku_-_Its_time_for_adventure_-_07_La_montagne/) | CC0 1.0 |
| youth.mp3 | 青春 | Lovely Piano Song | Rafael Krux | FreePD | CC0 1.0 |
| daily.mp3 | 日常 | Study and Relax | Kevin MacLeod | FreePD | CC0 1.0 |

CC0 1.0（公眾領域貢獻宣告）可以商用、可以修改，不需要標示作者。這裡仍保留作者與來源，方便日後查核。
授權條款：https://creativecommons.org/publicdomain/zero/1.0/

## 查核紀錄（2027-01-02）

- **La montagne**：在 Free Music Archive 的曲目頁看到「licensed under a CC0 1.0 Universal License」。
- **FreePD 的 7 首**：FreePD.com 已經關站，不能再到原本的頁面確認。現在的依據是兩份互相獨立的紀錄：檔案所在的 CC0 音樂備份 https://github.com/SoundSafari/CC0-1.0-Music （`freepd.com` 資料夾），以及 https://github.com/chillzhuang/Kinema/blob/main/music/ATTRIBUTION.md ，兩邊都把這 7 首列為 FreePD 的 CC0 音樂。Lovely Piano Song 的作者原本沒有標示，也是從後者補上的。
- **Kalimba Relaxation Music、Study and Relax**：另有一份第三方清單把作者自己網站上的版本歸在「需要標示作者」。FreePD 的版本是 CC0，但保留作者標示，兩種情況都合用。
- **冒險原本的 Nordic Wist（Kevin MacLeod）已經換掉**：聲音幾乎都是低頻長音、沒有明顯節拍，作者網站的版本也有人標成 CC BY 4.0，和 CC0 的紀錄對不上。

## 音檔的處理

剪成循環、統一響度（約 −23 LUFS）並轉成 112 kbps MP3，頭尾各多留半秒。循環點放在裡面，不受 MP3 編碼補白影響。La montagne 取原曲 1:10 起的 48 小節（88.6 秒），接縫前 0.2 秒做交叉淡化。

## 換曲

- **已經在用的素材庫**：打開素材後台的「音樂」分頁，上傳新音檔、填好來源與授權，再把它設成那個主題的通用音樂。不用改程式。
- **換掉內建的**：把新檔案放進這個資料夾（檔名不要和舊的相同），更新 `js/engine/music.js` 的 `SEED` 與這張表。管理者沒有改過的素材庫會自動跟著換。

只使用 CC0 或已取得商用授權的音樂，並且要在來源頁看到授權。
