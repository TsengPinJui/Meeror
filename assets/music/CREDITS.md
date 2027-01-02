# 背景音樂來源與授權

素材庫內建 57 首，每個主題各有一首通用音樂。作者可以替劇本選其中一首，沒有選就由程式依每一輪的場景、氛圍和情境挑。編號、標示、循環範圍與授權都記錄在 `js/engine/music.js` 的 `SEED`，這張表要和它一致，`test/music.test.js` 會檢查。完整的氛圍、地點、節奏、強度和樂器也在那裡。

**標示的依據**：分類標籤、情境和風格描述是依音檔分析（速度、強弱、亮度，以及辨識樂器與曲風的開源模型 musicnn）、曲名和專輯說明寫的，還沒有人逐首聽過。聽過後覺得不對，可以在素材後台直接改，改過的不會被更新蓋掉。

| 檔案 | 編號 | 曲名 | 作者 | 主題的通用音樂 | 分類標籤 | 情境 | 風格 | 來源 | 授權 |
|---|---|---|---|---|---|---|---|---|---|
| scifi.mp3 | MU001 | Infinite Wonder | Kevin MacLeod | 科幻 | 宇宙、科技 | 平常、獨處沉思、探索未知、眼前奇景 | 緩慢漂浮的長音，像在很大的空間裡 | FreePD | CC0 1.0 |
| suspense.mp3 | MU002 | Mysterious Lights | Bryan Teoh | 懸疑 | 推理、虛幻 | 平常、調查線索、危險逼近 | 低沉的合成器長音，安靜但放不下心 | FreePD | CC0 1.0 |
| detective.mp3 | MU003 | Satin Danger | Kevin MacLeod |  | 推理、職業、富二代 | 平常、調查線索、密謀算計 | 慢而冷的夜晚感，適合問話和跟線索 | FreePD | CC0 1.0 |
| healing.mp3 | MU004 | Kalimba Relaxation Music | Kevin MacLeod | 其它 | 療癒、清新、自然 | 平常、陪伴安慰、獨處沉思、劫後餘生 | 拇指琴一點一點敲，讓人放鬆 | FreePD | CC0 1.0 |
| fantasy.mp3 | MU005 | Painting Room | Kevin MacLeod |  | 魔幻、玄幻、虛幻、架空 | 平常、回憶往事、獨處沉思 | 慢板撥弦，像翻開一本舊故事書 | FreePD | CC0 1.0 |
| montagne.mp3 | MU006 | La montagne | Komiku | 冒險 | 異國、自然、生存 | 平常、旅途趕路、探索未知、準備與修煉 | 節拍輕快往前走，適合出發和趕路 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Its_time_for_adventure_/Komiku_-_Its_time_for_adventure_-_07_La_montagne/) | CC0 1.0 |
| youth.mp3 | MU007 | Lovely Piano Song | Rafael Krux |  | 青春、戀愛、清新、家族 | 平常、陪伴安慰、回憶往事、心動告白 | 乾淨的鋼琴獨奏，單純而溫柔 | FreePD | CC0 1.0 |
| daily.mp3 | MU008 | Study and Relax | Kevin MacLeod |  | 日常、溫馨、職業、鄉村 | 平常、陪伴安慰 | 吉他和鋼琴的慢板，平常日子的聲音 | FreePD | CC0 1.0 |
| romance.mp3 | MU009 | Romantic Inspiration | Rafael Krux | 浪漫 | 戀愛、溫馨、兩人 | 平常、陪伴安慰、心動告白 | 柔和鋪底加上規律的脈動，慢慢靠近的感覺 | FreePD | CC0 1.0 |
| ancient.mp3 | MU010 | Modern Asia | John Bartmann | 古風 | 穿越、宮鬥、帝王、武俠、修仙 | 平常、獨處沉思、旅途趕路 | 東方色彩的氛圍長音，沒有明顯節拍 | [Free Music Archive](https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection) | CC0 1.0 |
| thriller.mp3 | MU011 | Breathing Down My Neck | John Bartmann | 驚悚 | 靈異、怪物、生化 | 平常、危險逼近 | 尖細又不安的長音，像有人跟在後面 | [Free Music Archive](https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection) | CC0 1.0 |
| disaster.mp3 | MU012 | After the End | Rafael Krux | 災難 | 災難、生存、生化 | 平常、旅途趕路、準備與修煉 | 沉穩的鼓點一路推進，末日後還得往前走 | FreePD | CC0 1.0 |
| honor.mp3 | MU013 | Honor Bound | Bryan Teoh |  | 戰爭、武俠、帝王、政治 | 準備與修煉、對峙談判、戰鬥 | 鼓聲壓著陣腳，出征前的氣勢 | FreePD | CC0 1.0 |
| inspiration.mp3 | MU014 | Inspiration | Rafael Krux |  | 逆襲、成長、白手起家、重生 | 準備與修煉、勝利逆轉、劫後餘生 | 一層一層疊上去，越來越有希望 | FreePD | CC0 1.0 |
| bunny.mp3 | MU015 | My Giant Bunny Friend | Bryan Teoh |  | 可愛、動物、養成 | 平常、輕鬆打鬧 | 蹦蹦跳跳的節奏，逗趣又可愛 | FreePD | CC0 1.0 |
| arcade.mp3 | MU016 | Level 2 | HoliznaCC0 |  | 遊戲、賽博、科技 | 平常、輕鬆打鬧、調查線索 | 復古電玩的音色，像在闖關 | [Free Music Archive](https://freemusicarchive.org/music/holiznacc0/chiptunes) | CC0 1.0 |
| chase.mp3 | MU101 | Action Chasing | Komiku |  | 生存、生化、遊戲 | 追逐逃跑、危機爆發 | 急促的電子鼓點，一刻都不能停 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/The_Binge_Watchers__Score_1/Komiku_-_The_Binge_Watchers_-_Score_1_-_04_Action_Chasing) | CC0 1.0 |
| cyber.mp3 | MU102 | Shenzhen Nightlife | Kevin MacLeod |  | 賽博、科技、富二代 | 慶祝熱鬧、追逐逃跑 | 霓虹夜店般的電子舞曲 | FreePD | CC0 1.0 |
| dash.mp3 | MU103 | Run against the universe | Komiku |  | 宇宙、遊戲、可愛 | 輕鬆打鬧、追逐逃跑 | 明亮的電子節拍，邊跑邊笑的追逐 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_07_Run_against_the_universe) | CC0 1.0 |
| battle.mp3 | MU104 | Final Fight | Komiku |  | 逆襲、怪物、遊戲 | 追逐逃跑、戰鬥 | 快而用力的合成器，最後一戰 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/THE_GIRL_WITH_THE_BASEBALL_BAT/Komiku_-_THE_GIRL_WITH_THE_BASEBALL_BAT_-_08_Final_Fight) | CC0 1.0 |
| boss.mp3 | MU105 | Epic Boss Battle | Rafael Krux |  | 魔幻、玄幻、怪物、遊戲 | 戰鬥、危機爆發 | 厚重的電吉他和鼓，面對強敵 | FreePD | CC0 1.0 |
| warfare.mp3 | MU106 | Desert Conflict | Rafael Krux |  | 戰爭、武俠、異國、政治 | 對峙談判、戰鬥 | 異國撥弦配上密集的鼓，戰場的緊張 | FreePD | CC0 1.0 |
| standoff.mp3 | MU107 | Face to face tension | Komiku |  | 推理、職業、家族、政治 | 密謀算計、對峙談判 | 弦樂一下一下地點，兩邊都不肯先開口 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/THE_GIRL_WITH_THE_BASEBALL_BAT/Komiku_-_THE_GIRL_WITH_THE_BASEBALL_BAT_-_05_Face_to_face_tension) | CC0 1.0 |
| lurking.mp3 | MU108 | Lurking Deep | John Bartmann |  | 靈異、怪物、生化 | 調查線索、危險逼近 | 很低很暗的長音，有東西躲在下面 | [Free Music Archive](https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection) | CC0 1.0 |
| crumble.mp3 | MU109 | Big Crumble | Komiku |  | 災難、生存 | 危機爆發 | 低沉的轟鳴和鼓，腳下正在崩塌 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_65_Big_Crumble) | CC0 1.0 |
| army.mp3 | MU110 | Massive Army | John Bartmann |  | 戰爭、帝王、政治、怪物 | 準備與修煉、對峙談判、危機爆發 | 壓迫感很重的長音，大軍就在遠處 | [Free Music Archive](https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection) | CC0 1.0 |
| investigate.mp3 | MU111 | Action Investigation | Komiku |  | 推理、職業、科技 | 調查線索、密謀算計 | 低音和鼓點帶著走，一條一條查線索 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/The_Binge_Watchers__Score_1/Komiku_-_The_Binge_Watchers_-_Score_1_-_06_Action_Investigation) | CC0 1.0 |
| puzzle.mp3 | MU112 | Intensive puzzle resolution | Komiku |  | 推理、科技、遊戲 | 輕鬆打鬧、準備與修煉、調查線索 | 輕快的電子音，腦袋轉得很快 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_36_Intensive_puzzle_resolution) | CC0 1.0 |
| evilplan.mp3 | MU113 | The Evil Plan | Komiku |  | 宮鬥、財富、富二代、逆襲 | 密謀算計、對峙談判 | 慢而陰沉，桌面下正在布局 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/ULTRA_PERSON_VOL4/Komiku_-_ULTRA_PERSON_VOL4_-_06_The_Evil_Plan) | CC0 1.0 |
| reveal.mp3 | MU114 | Think About It | Bryan Teoh |  | 推理、穿越、虛幻、重生 | 回憶往事、獨處沉思、真相揭開 | 安靜的弦樂長音，真相慢慢浮上來 | FreePD | CC0 1.0 |
| dreaming.mp3 | MU115 | Dreaming of you | Komiku |  | 戀愛、兩人、青春、清新 | 陪伴安慰、心動告白 | 鋼琴和柔軟的鋪底，說出喜歡的時候 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Its_time_for_adventure__vol_2/Komiku_-_Its_time_for_adventure_vol_2_-_08_Dreaming_of_you) | CC0 1.0 |
| farewell.mp3 | MU116 | Go On Without Me | Bryan Teoh |  | 家族、戰爭、兩人 | 離別、失去悲傷、劫後餘生 | 綿長的弦樂，把人送到看不見為止 | FreePD | CC0 1.0 |
| solitude.mp3 | MU117 | Isolation Waltz | Bryan Teoh |  | 時代、重生、兩人 | 離別、失去悲傷、獨處沉思 | 小調的鋼琴圓舞曲，一個人的房間 | FreePD | CC0 1.0 |
| pond.mp3 | MU118 | Pond | Rafael Krux |  | 療癒、自然、清新、鄉村 | 陪伴安慰、回憶往事、獨處沉思 | 水面一樣平靜的鋼琴 | FreePD | CC0 1.0 |
| nostalgic.mp3 | MU119 | Nostalgic Piano | Rafael Krux | 年代 | 時代、家族、成長 | 平常、回憶往事、離別 | 緩慢懷舊的鋼琴，像在看老照片 | FreePD | CC0 1.0 |
| slice.mp3 | MU120 | Slice of Life | Bryan Teoh | 溫馨 | 溫馨、日常、家族、青春 | 平常、陪伴安慰、輕鬆打鬧 | 輕快一點的鋼琴，一起吃飯聊天的日子 | FreePD | CC0 1.0 |
| kids.mp3 | MU121 | The road we use to travel when we were kids | Komiku |  | 成長、青春、家族、鄉村、日常 | 陪伴安慰、回憶往事、旅途趕路 | 吉他帶著走，回到小時候走過的路 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Tale_on_the_Late/Komiku_-_Tale_on_the_Late_-_03_The_road_we_use_to_travel_when_we_were_kids) | CC0 1.0 |
| mischief.mp3 | MU122 | Managing Mischief | Bryan Teoh |  | 可愛、動物、日常、職業 | 輕鬆打鬧、密謀算計 | 躡手躡腳的吉他，準備搗蛋 | FreePD | CC0 1.0 |
| ragtime.mp3 | MU123 | Maple Leaf Rag | Kevin MacLeod |  | 時代、財富、富二代 | 輕鬆打鬧、慶祝熱鬧 | 老電影裡的散拍鋼琴，熱鬧又俏皮 | FreePD | CC0 1.0 |
| fair.mp3 | MU124 | The weekly fair | Komiku |  | 動物、可愛、異國、遊戲 | 輕鬆打鬧、慶祝熱鬧 | 輕巧的電子音，逛市集的開心 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_04_The_weekly_fair) | CC0 1.0 |
| jazz.mp3 | MU125 | Bass Meant Jazz | Kevin MacLeod |  | 財富、職業、推理 | 平常、調查線索、密謀算計 | 低音和鼓為主的慢爵士，煙霧裡談生意 | FreePD | CC0 1.0 |
| journey.mp3 | MU126 | Travelers Notebook | Rafael Krux |  | 異國、成長、穿越、自然 | 旅途趕路、眼前奇景、準備與修煉 | 慢慢展開的旋律，窗外的風景一直變 | FreePD | CC0 1.0 |
| meditating.mp3 | MU127 | Meditating Beat | Kevin MacLeod |  | 修仙、武俠、宗教、成長 | 準備與修煉、祈禱儀式 | 穩定的慢鼓，靜下心來練功 | FreePD | CC0 1.0 |
| ruins.mp3 | MU128 | The Ruins | Komiku |  | 魔幻、玄幻、虛幻、宇宙 | 探索未知、眼前奇景 | 反覆的鋼琴音型，走進沒人來過的遺跡 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Helice_Awesome_Dance_Adventure_/the-ruins) | CC0 1.0 |
| aquatic.mp3 | MU129 | Aquatic City Vanished | Bryan Teoh |  | 自然、魔幻、異國、架空 | 探索未知、眼前奇景 | 流動的吉他和鼓，沉在水底的城市 | FreePD | CC0 1.0 |
| landra.mp3 | MU130 | Landra’s Dream | Jason Shaw |  | 鄉村、戀愛、兩人、自然 | 陪伴安慰、回憶往事、心動告白 | 民謠吉他，傍晚的微風 | FreePD | CC0 1.0 |
| flutes.mp3 | MU131 | Auspicious Flutes | John Bartmann |  | 修仙、玄幻、帝王、宮鬥、自然 | 回憶往事、離別、眼前奇景、祈禱儀式 | 悠遠的笛聲飄在雲上 | [Free Music Archive](https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection) | CC0 1.0 |
| jade.mp3 | MU132 | Innocent Jade | John Bartmann |  | 宗教、靈異、玄幻、魔幻 | 失去悲傷、眼前奇景、祈禱儀式 | 遙遠的合唱，莊嚴又有點冷 | [Free Music Archive](https://freemusicarchive.org/music/John_Bartmann/100-ambient-atmospheric-soundtracks-straylight-drones-collection) | CC0 1.0 |
| junglemission.mp3 | MU133 | Jungle Mission | Rafael Krux |  | 生存、異國、自然 | 旅途趕路、探索未知、準備與修煉 | 密林裡的鼓和吉他，任務開始了 | FreePD | CC0 1.0 |
| hero.mp3 | MU134 | Heroic Adventure | Rafael Krux |  | 主角、魔幻、戰爭、逆襲、帝王 | 戰鬥、勝利逆轉 | 弦樂為主的大場面配樂，英雄站上高處 | FreePD | CC0 1.0 |
| victory.mp3 | MU135 | Victory | Komiku |  | 成長、主角、家族、白手起家 | 勝利逆轉、劫後餘生 | 贏了以後的安靜，坐下來喘口氣 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Its_time_for_adventure__vol_2/Komiku_-_Its_time_for_adventure_vol_2_-_15_Victory) | CC0 1.0 |
| hope.mp3 | MU136 | Ambiant Hope | Komiku |  | 療癒、重生、白手起家、生存 | 陪伴安慰、勝利逆轉、劫後餘生 | 明亮的鋼琴一直往上，天快亮了 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/The_Binge_Watchers__Score_1/Komiku_-_The_Binge_Watchers_-_Score_1_-_10_Ambiant_Hope) | CC0 1.0 |
| together.mp3 | MU137 | Together we are stronger | Komiku |  | 群像、家族、青春、養成 | 陪伴安慰、準備與修煉、勝利逆轉 | 大家一個一個加入，越走越堅定 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Poupis_incredible_adventures_/Komiku_-_Poupis_incredible_adventures__-_59_Together_we_are_stronger) | CC0 1.0 |
| resisting.mp3 | MU138 | A group of people resisting | Komiku |  | 群像、政治、賽博、戰爭 | 準備與修煉、密謀算計、對峙談判 | 冷冷的電子音，一群人準備反抗 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/ULTRA_PERSON_VOL1/Komiku_-_ULTRA_PERSON_VOL1_-_06_A_group_of_people_resisting) | CC0 1.0 |
| heroic.mp3 | MU139 | I need a heroïc figure | Komiku |  | 主角、成長、逆襲、重生 | 回憶往事、獨處沉思、準備與修煉 | 空曠的鋼琴獨奏，主角一個人做決定 | [Free Music Archive](https://freemusicarchive.org/music/Komiku/Its_time_for_adventure__vol_5/Komiku_-_Its_time_for_adventure_vol_5_-_04_I_need_a_heroc_figure_main_character_theme) | CC0 1.0 |
| lonely.mp3 | MU140 | Lonely Mountain | Rafael Krux |  | 自然、修仙、武俠、生存 | 離別、失去悲傷、旅途趕路 | 孤獨又遼闊的弦樂，翻過一座又一座山 | FreePD | CC0 1.0 |
| castle.mp3 | MU141 | Night in the Castle | Kevin MacLeod |  | 宮鬥、帝王、架空、魔幻 | 慶祝熱鬧、調查線索、密謀算計 | 西式宮廷感的弦樂和鋼琴，舞會裡暗藏心機 | FreePD | CC0 1.0 |

CC0 1.0（公眾領域貢獻宣告）可以商用、可以修改，不需要標示作者。這裡仍保留作者與來源，方便日後查核。
授權條款：https://creativecommons.org/publicdomain/zero/1.0/

## 查核紀錄（2027-01-02）

- **La montagne**：在 Free Music Archive 的曲目頁看到「licensed under a CC0 1.0 Universal License」。
- **FreePD 的 12 首**：FreePD.com 已經關站，不能再到原本的頁面確認。現在的依據是兩份互相獨立的紀錄：檔案所在的 CC0 音樂備份 https://github.com/SoundSafari/CC0-1.0-Music （`freepd.com` 資料夾），以及 https://github.com/chillzhuang/Kinema/blob/main/music/ATTRIBUTION.md ，兩邊都把這 12 首列為 FreePD 的 CC0 音樂。Lovely Piano Song 的作者原本沒有標示，也是從後者補上的。
- **Modern Asia、Breathing Down My Neck**：兩首都出自專輯「100 Ambient Atmospheric Soundtracks」，專輯頁寫「The songs in this album are licensed under: CC0 1.0 Universal」，並說明可以商用。Modern Asia 直接列在專輯頁的曲目裡；Breathing Down My Neck 依音檔裡的專輯資訊認定。
- **Level 2**：專輯「Chiptunes」的頁面標示 CC0 1.0 Universal，曲目裡有這一首。
- **Kalimba Relaxation Music、Study and Relax**：另有一份第三方清單把作者自己網站上的版本歸在「需要標示作者」。FreePD 的版本是 CC0，但保留作者標示，兩種情況都合用。
- **冒險原本的 Nordic Wist（Kevin MacLeod）已經換掉**：聲音幾乎都是低頻長音、沒有明顯節拍，作者網站的版本也有人標成 CC BY 4.0，和 CC0 的紀錄對不上。

## 查核紀錄（2027-01-03，MU101 到 MU141）

- **FreePD 的曲子**：只用同時出現在兩份紀錄裡的：SoundSafari 的 CC0 音樂備份，以及 Kinema 的 ATTRIBUTION.md（把它們列為 FreePD、Creative Commons 0，並抄錄網站原文「100% Free Music — Free for Commercial Use, Free Of Royalties, Free Of Attribution, Creative Commons 0」）。
- **Komiku 的曲子**：每一首都看過 Free Music Archive 的曲目頁，寫著「… by Komiku is licensed under a CC0 1.0 Universal License」。
- **John Bartmann 的曲子**：都在專輯「100 Ambient Atmospheric Soundtracks」的曲目裡，專輯頁標示 CC0 1.0 Universal 並說明可以商用。
- **排除的**：John Bartmann 的「Public Domain Soundtrack Music: Album One」和 Rafael Archangel 的「Library Music Vol.1」，網頁寫 CC0，但音檔裡的標籤寫 CC BY-NC-ND 4.0（不可商用、不可改作），兩邊對不上，所以一首都沒有用。

## 音檔的處理

剪成循環、統一響度（約 −23 到 −23.5 LUFS）並轉成 112 kbps MP3，頭尾各多留半秒。循環點放在裡面，不受 MP3 編碼補白影響。La montagne 取原曲 1:10 起的 48 小節（88.6 秒），接縫前 0.2 秒做交叉淡化。2027-01-02 新增的 8 首同樣截取中段：節奏明顯的對齊小節，交叉淡化 0.25 到 0.6 秒；Modern Asia 與 Breathing Down My Neck 是沒有明顯節拍的氛圍曲，交叉淡化 4 秒。

2027-01-03 新增的 41 首每首取 24 到 74 秒，用程式比對整首曲子，找前後聽起來最接近的兩個位置當循環，再做 0.2 到 4 秒的交叉淡化；響度同樣約 −23.3 LUFS，轉成平均 88 kbps 的 MP3，讓手機換歌時少用一點流量。

## 換曲

- **已經在用的素材庫**：打開素材後台的「音樂」分頁，上傳新音檔、填好來源與授權，再把它設成那個主題的通用音樂。不用改程式。
- **換掉內建的**：把新檔案放進這個資料夾（檔名只用小寫英文字母，不要和舊的相同），更新 `js/engine/music.js` 的 `SEED` 與這張表。編號不改、不重用。管理者沒有改過的素材庫會自動跟著換。

只使用 CC0 或已取得商用授權的音樂，並且要在來源頁看到授權。
