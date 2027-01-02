/* =====================================================================
 * 鏡伴 Meeror｜擴充的遊玩背景（2027-01）
 * ---------------------------------------------------------------------
 * scenes.js 在建立素材庫時寫入；已經在用的資料庫下次開啟時補上，只補一次，管理者改過或刪掉的不會再加回來。
 * 瀏覽器、伺服器與素材後台共用。圖檔在 assets/scenes/，一律 900×1600 的 WebP；來源與授權另外列在 assets/scenes/CREDITS.md，兩邊要一致（test/backdrops.test.js 會檢查）。
 *
 * 每一列：[編號, 名稱, 大分類/子分類, 時段, 天氣, 氛圍, 主題, 檔名, 其他]
 *   編號用 BG 開頭，和後台上傳的 SC 編號分開，兩邊不會撞號
 *   by、at  攝影者與來源頁。有寫的是 Pexels 的實景素材，沒寫的是專案自己用 3D 建模算出來的圖
 *   video   另有同檔名的 .mp4：5 到 6 秒、沒有聲音、頭尾相接的循環。能動時蓋在圖上，不能動就看圖
 *   fx      這張圖適合的微粒（js/feel.js 的 K）。none 表示不要再加
 *   lights  畫面裡的燈火：[x%, y%, 半徑%, 顏色, 閃法, 最亮的程度]，由 js/scene-view.js 疊上
 *
 * 加一張：圖放進 assets/scenes/、這裡加一列、CREDITS.md 補一行。新的子分類寫在 SUBS。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).backdrops = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const AT = '2027-01-02T15:39:00.000Z';   // 查核授權的時間
  /* 原本的分類沒有的地點 */
  const SUBS = {
    nature: 'cherry_blossom:櫻花林 bamboo_forest:竹林 snow_forest:雪林 waterfall:瀑布 cloud_sea:雲海 open_sea:大海 undersea:海底 campsite:營地 wildfire:山林大火',
    city: 'skyline:城市夜景 ancient_street:古代街市 palace:宮殿樓閣 courtyard:庭院 amusement_park:遊樂園 cemetery:墓園 flooded_city:淹水的城市 burning_city:火災街區 wasteland:末日荒原',
    indoor: 'window_side:窗邊 train:列車車廂 aquarium:水族館 mansion:老宅 corridor:走廊 throne_room:宮殿大殿 abandoned_building:廢棄建築 prison:監獄 shelter:避難所',
    fantasy: 'outer_space:外太空 spaceship:太空船'
  };
  const LIST = [
    /* 科幻 */
    ['BG001', '霓虹未來城', 'fantasy/future_city', 'night', 'rain', 'tense mysterious epic', 'scifi thriller suspense', 'future_city', { fx: 'rain' }],
    ['BG002', '飛船駕駛艙', 'fantasy/spaceship', 'any', 'any', 'epic tense mysterious', 'scifi adventure', 'cockpit', { fx: 'none' }],
    ['BG003', '太空站通道', 'fantasy/space_station', 'any', 'any', 'tense mysterious lonely', 'scifi thriller suspense', 'space_station', { by: 'tunnel motions', at: 'https://www.pexels.com/video/futuristic-space-station-corridor-with-neon-lights-41747629/', video: 1 }],
    ['BG004', '行星軌道', 'fantasy/outer_space', 'any', 'any', 'epic lonely calm', 'scifi adventure', 'orbit', { fx: 'star' }],
    ['BG005', '異星荒原', 'fantasy/otherworld', 'night', 'clear', 'mysterious epic lonely', 'scifi adventure', 'alien', { fx: 'spore', lights: [[34.5,51.1,8.6,'#b080ff','breathe',0.5], [13.4,49.0,8.2,'#58a8ff','breathe',0.5], [97.6,44.7,8.1,'#b080ff','breathe',0.5], [93.0,48.0,7.8,'#3fe8d0','breathe',0.5], [44.6,52.8,7.0,'#b080ff','breathe',0.5], [85.6,48.7,7.0,'#3fe8d0','breathe',0.5], [25.2,49.2,6.4,'#3fe8d0','breathe',0.5]] }],
    ['BG006', '秘密實驗室', 'indoor/laboratory', 'any', 'any', 'tense eerie mysterious', 'scifi thriller suspense', 'laboratory', { fx: 'none', lights: [[49.8,27.0,30,'#e8fbff','faulty',0.3], [88.4,44.6,16.4,'#3fe8c0','breathe',0.4], [50.2,37.7,7.4,'#ff6a4a','blink',0.5]] }],
    ['BG007', '數據隧道', 'fantasy/virtual_world', 'any', 'any', 'mysterious tense', 'scifi thriller', 'data_tunnel', { by: 'Chandresh Uike', at: 'https://www.pexels.com/video/futuristic-tunnel-with-glowing-lights-34645629/', video: 1 }],
    /* 浪漫 */
    ['BG008', '櫻花林道', 'nature/cherry_blossom', 'day', 'clear', 'romantic joyful calm', 'romance other', 'cherry_blossom', { by: 'James Cheney', at: 'https://www.pexels.com/video/cherry-blossom-trees-7325428/', video: 1, fx: 'petal' }],
    ['BG009', '櫻花公園', 'city/park', 'dawn', 'clear', 'romantic warm calm', 'romance other', 'park', { fx: 'petal' }],
    ['BG010', '夜晚咖啡廳', 'indoor/cafe', 'night', 'any', 'romantic warm calm', 'romance suspense other', 'cafe', { by: 'Efnan Yılmaz', at: 'https://www.pexels.com/photo/empty-table-by-a-window-in-a-restaurant-16051801/' }],
    ['BG011', '下雨的窗邊', 'indoor/window_side', 'any', 'rain', 'lonely sad calm romantic', 'romance suspense other', 'rain_window', { by: 'emirkhan bal', at: 'https://www.pexels.com/video/rainy-night-window-with-bokeh-lights-31060088/', video: 1 }],
    ['BG012', '摩天輪夜景', 'city/amusement_park', 'night', 'clear', 'romantic joyful', 'romance other', 'amusement_park', { by: 'Travel with Saisamreet', at: 'https://www.pexels.com/video/vibrant-ferris-wheel-at-night-with-lights-35029815/', video: 1 }],
    ['BG013', '屋頂夜色', 'city/rooftop', 'dusk', 'clear', 'romantic calm lonely', 'romance suspense other', 'rooftop', { lights: [[79.3,30.4,4.9,'#ff4a3a','blink',0.8], [52.8,26.9,4.2,'#ff4a3a','blink',0.8], [85.3,29.9,4.0,'#ff4a3a','blink',0.8], [33.4,19.6,6.1,'#ffcf8a','breathe',0.45], [79.2,19.3,6.1,'#ffcf8a','breathe',0.45], [7.5,26.7,4.1,'#ffcf8a','breathe',0.45], [38.4,27.9,4.1,'#ffcf8a','breathe',0.45]] }],
    ['BG014', '城市夜景', 'city/skyline', 'night', 'clear', 'calm lonely epic', 'romance suspense scifi other', 'skyline', { by: 'Jaloliddin Mustafayev', at: 'https://www.pexels.com/video/vibrant-night-skyline-of-downtown-city-30747149/', video: 1 }],
    ['BG015', '晨霧湖畔', 'nature/lake', 'dawn', 'foggy', 'calm lonely romantic sad', 'romance suspense other', 'lake', { by: 'The Visionary Vows', at: 'https://www.pexels.com/photo/misty-sunrise-over-serene-lake-with-pier-33828126/' }],
    ['BG016', '傍晚月台', 'city/station', 'dusk', 'clear', 'lonely sad romantic', 'romance other', 'station', { lights: [[4.8,12.2,20.7,'#ffe2b4','breathe',0.2], [21.6,26.8,10.3,'#ffe2b4','breathe',0.2], [29.9,34.0,5.2,'#ffe2b4','breathe',0.2], [32.7,36.4,3.4,'#ffe2b4','breathe',0.2]] }],
    ['BG017', '列車窗外', 'indoor/train', 'day', 'cloudy', 'calm lonely sad', 'romance adventure other', 'train', { by: 'Nuray', at: 'https://www.pexels.com/video/scenic-train-journey-through-serene-countryside-31999348/', video: 1 }],
    ['BG018', '水母水族館', 'indoor/aquarium', 'any', 'any', 'romantic calm mysterious', 'romance other', 'aquarium', { by: 'Nidhi Shah', at: 'https://www.pexels.com/video/a-swarm-of-jellyfish-on-display-in-a-large-aquarium-3616330/', video: 1 }],
    ['BG019', '燈光花園', 'nature/garden', 'night', 'clear', 'romantic joyful mysterious', 'romance other', 'garden', { by: 'King Ho', at: 'https://www.pexels.com/photo/enchanting-garden-pathway-with-illuminated-arches-39864343/' }],
    ['BG020', '打烊前的餐廳', 'indoor/restaurant', 'night', 'any', 'calm lonely warm', 'romance suspense other', 'restaurant', { by: 'rao qingwei', at: 'https://www.pexels.com/photo/chairs-and-tables-in-empty-restaurant-in-evening-24706252/' }],
    ['BG021', '空的電影院', 'indoor/cinema', 'any', 'any', 'lonely calm mysterious', 'romance thriller suspense other', 'cinema', { by: 'Tima Miroshnichenko', at: 'https://www.pexels.com/photo/empty-red-seats-in-a-movie-theater-7991321/' }],
    ['BG022', '爐火邊', 'indoor/living_room', 'night', 'any', 'warm romantic calm', 'romance other', 'fireplace', { by: 'Merve Sezer', at: 'https://www.pexels.com/video/wood-burning-in-the-fireplace-6611724/', video: 1 }],
    ['BG023', '日落海灘', 'nature/beach', 'dusk', 'clear', 'romantic calm lonely', 'romance adventure other', 'beach_sunset', { by: 'eQzit', at: 'https://www.pexels.com/video/serene-sunset-waves-at-peaceful-beach-30271903/', video: 1 }],
    /* 懸疑 */
    ['BG024', '霧中山林', 'nature/forest', 'day', 'foggy', 'mysterious lonely eerie', 'suspense thriller ancient adventure', 'misty_forest', { by: 'Ünal Karabiber', at: 'https://www.pexels.com/video/a-foggy-forest-with-trees-and-fog-27977624/', video: 1 }],
    ['BG025', '老宅樓梯', 'indoor/mansion', 'any', 'any', 'eerie mysterious tense', 'suspense thriller', 'mansion', { by: 'Евгений Шухман', at: 'https://www.pexels.com/photo/inside-an-abandoned-mansion-10406206/' }],
    ['BG026', '深夜辦公室', 'indoor/office', 'night', 'any', 'tense lonely mysterious', 'suspense scifi other', 'office', { by: 'Stanislav Kondratiev', at: 'https://www.pexels.com/photo/desks-behind-office-windows-20540999/' }],
    ['BG027', '霧夜碼頭', 'city/harbor', 'night', 'foggy', 'mysterious lonely calm', 'suspense thriller adventure', 'harbor', { by: 'David Kanigan', at: 'https://www.pexels.com/photo/view-of-boats-moored-in-a-marina-covered-in-fog-in-the-evening-12281911/' }],
    ['BG028', '老圖書館', 'indoor/library', 'day', 'any', 'mysterious calm lonely', 'suspense other', 'library', { by: 'TNP', at: 'https://www.pexels.com/photo/moody-library-interior-with-shadows-in-oxford-30342669/' }],
    ['BG029', '飯店走廊', 'indoor/hotel', 'night', 'any', 'mysterious tense lonely', 'suspense thriller romance', 'hotel', { by: 'Quang Nguyen Vinh', at: 'https://www.pexels.com/photo/a-corridor-in-a-hotel-14036242/' }],
    ['BG030', '夜裡的博物館', 'indoor/museum', 'night', 'any', 'mysterious eerie tense', 'suspense thriller', 'museum', { by: 'Mahmoud Amer', at: 'https://www.pexels.com/photo/ancient-roman-statues-in-dimly-lit-museum-36089246/' }],
    ['BG031', '霧夜月台', 'city/station', 'night', 'foggy', 'mysterious lonely eerie', 'suspense thriller', 'station_fog', { by: 'Te Ta', at: 'https://www.pexels.com/photo/platform-at-a-train-station-at-night-in-foggy-weather-7515245/' }],
    ['BG032', '雨夜街頭', 'city/street', 'night', 'rain', 'lonely sad tense', 'suspense romance thriller', 'rain_street', { fx: 'rain', lights: [[84.3,22.7,13.5,'#ffd6a0','breathe',0.35], [25.3,29.4,9.1,'#ffd6a0','breathe',0.35], [6.2,35.8,7.4,'#4fd0ff','breathe',0.4], [91.3,35.0,7.3,'#ff6a4a','breathe',0.4], [7.5,28.5,7.1,'#ff4f8a','neon',0.4], [90.1,27.8,7.1,'#ffb040','neon',0.4], [68.2,32.1,7.3,'#ffd6a0','breathe',0.35]] }],
    /* 古風 */
    ['BG033', '古街燈火', 'city/ancient_street', 'night', 'clear', 'warm joyful mysterious', 'ancient romance', 'ancient_street', { lights: [[12.7,38.8,16.4,'#ff8a48','flame',0.5], [85.9,38.8,13.4,'#ff8a48','flame',0.5], [77.8,39.6,11.7,'#ff8a48','flame',0.5], [71.2,40.2,9.1,'#ff8a48','flame',0.5], [26.6,40.1,8.9,'#ff8a48','flame',0.5], [33.2,40.7,7.6,'#ff8a48','flame',0.5], [23.4,30.7,8.3,'#ff8a48','flame',0.4]] }],
    ['BG034', '宮殿黃昏', 'city/palace', 'dusk', 'clear', 'epic tense mysterious', 'ancient suspense', 'palace', { lights: [[6.1,58.9,9.3,'#ffb066','flame',0.5], [93.9,58.9,9.3,'#ffb066','flame',0.5]] }],
    ['BG035', '竹林小徑', 'nature/bamboo_forest', 'day', 'foggy', 'calm mysterious', 'ancient adventure', 'bamboo_forest', { lights: [[37.2,46.2,12.4,'#ffd79a','flame',0.4], [66.7,45.5,6.4,'#ffd79a','flame',0.4]] }],
    ['BG036', '月門庭院', 'city/courtyard', 'night', 'clear', 'romantic calm lonely', 'ancient romance', 'courtyard', { lights: [[92.9,33.6,16.9,'#ff8a48','flame',0.5]] }],
    ['BG037', '江上孤舟', 'nature/river', 'dusk', 'foggy', 'lonely calm sad', 'ancient romance', 'river', { lights: [[82.6,47.8,5.7,'#ff8a48','flame',0.5]] }],
    ['BG038', '古代客棧', 'indoor/tavern', 'night', 'any', 'warm joyful tense', 'ancient adventure', 'tavern', { lights: [[48.1,12.7,19.9,'#ff8a48','flame',0.5], [18.1,31.1,19.0,'#ff8a48','flame',0.5], [78.0,31.1,18.9,'#ff8a48','flame',0.5], [48.1,36.6,10.7,'#ff8a48','flame',0.5], [14.7,51.3,7.6,'#ffb050','flame',0.7], [81.0,49.9,6.5,'#ffb050','flame',0.7], [24.7,47.9,4.9,'#ffb050','flame',0.7]] }],
    ['BG039', '龍椅大殿', 'indoor/throne_room', 'any', 'any', 'epic tense dangerous', 'ancient', 'throne_room', { by: 'ravencrow BI', at: 'https://www.pexels.com/photo/imperial-throne-room-in-traditional-chinese-architecture-39458160/' }],
    ['BG040', '晨光樓閣', 'city/palace', 'dawn', 'clear', 'epic lonely calm', 'ancient romance', 'pagoda', { by: 'Andy Lee', at: 'https://www.pexels.com/photo/traditional-chinese-pagoda-at-sunset-30371594/' }],
    ['BG041', '紅燈籠老巷', 'city/ancient_street', 'day', 'cloudy', 'calm mysterious lonely', 'ancient romance suspense', 'lantern_alley', { by: 'Marstion', at: 'https://www.pexels.com/photo/red-lantern-alley-10875540/' }],
    /* 驚悚 */
    ['BG042', '深夜醫院', 'indoor/hospital', 'night', 'any', 'eerie tense lonely', 'thriller suspense disaster', 'hospital', { by: 'SN.CHE', at: 'https://www.pexels.com/video/dimly-lit-hospital-corridor-with-gurney-29241126/', video: 1 }],
    ['BG043', '荒廢長廊', 'indoor/abandoned_building', 'day', 'any', 'eerie dangerous tense', 'thriller disaster suspense', 'abandoned', { by: 'SN.CHE', at: 'https://www.pexels.com/video/abandoned-building-corridor-in-urban-decay-32583498/' }],
    ['BG044', '清晨墓園', 'city/cemetery', 'dawn', 'foggy', 'eerie sad lonely', 'thriller suspense', 'cemetery', { by: 'Matthias Groeneveld', at: 'https://www.pexels.com/video/video-of-a-foggy-graveyard-7029582/' }],
    ['BG045', '地下通道', 'indoor/basement', 'any', 'any', 'dangerous eerie tense', 'thriller suspense adventure disaster', 'basement', { by: 'jordan besson', at: 'https://www.pexels.com/photo/dimly-lit-underground-tunnel-corridor-29281154/' }],
    ['BG046', '舊監獄', 'indoor/prison', 'day', 'any', 'tense lonely dangerous', 'thriller suspense', 'prison', { by: 'Ravi Kant', at: 'https://www.pexels.com/video/historic-abandoned-prison-corridor-30308829/' }],
    ['BG047', '夜裡的走廊', 'indoor/corridor', 'night', 'any', 'eerie lonely mysterious', 'thriller suspense other', 'corridor', { by: 'Matthias Groeneveld', at: 'https://www.pexels.com/video/an-empty-corridor-with-flickering-lights-15365457/' }],
    ['BG048', '雪夜樹林', 'nature/snow_forest', 'night', 'snow', 'eerie lonely dangerous', 'thriller suspense adventure', 'snow_night', { by: 'liathyrax', at: 'https://www.pexels.com/video/serene-snowfall-in-a-winter-forest-night-scene-29868624/', video: 1 }],
    ['BG049', '暗下來的臥房', 'indoor/bedroom', 'night', 'any', 'lonely eerie calm sad', 'thriller suspense romance', 'bedroom', { by: 'Yosef Futsum', at: 'https://www.pexels.com/photo/a-photo-of-a-dark-bedroom-9911439/' }],
    /* 冒險 */
    ['BG050', '風沙沙漠', 'nature/desert', 'day', 'clear', 'lonely epic dangerous', 'adventure ancient disaster', 'desert', { by: 'Engin Akyurt', at: 'https://www.pexels.com/video/sand-dunes-in-the-desert-in-the-wind-26745835/', video: 1, fx: 'sand' }],
    ['BG051', '林間瀑布', 'nature/waterfall', 'day', 'any', 'calm epic mysterious', 'adventure ancient romance', 'waterfall', { by: 'Agung Pandit Wiguna', at: 'https://www.pexels.com/video/lush-jungle-waterfall-in-tropical-rainforest-33720041/', video: 1 }],
    ['BG052', '雲湧雪山', 'nature/snow_mountain', 'day', 'cloudy', 'epic lonely dangerous', 'adventure disaster', 'snow_mountain', { by: 'Lay-Z Owl', at: 'https://www.pexels.com/video/the-wind-blowing-hard-in-the-snow-capped-mountains-and-hills-2895749/', video: 1, fx: 'none' }],
    ['BG053', '熔岩火山', 'nature/volcano', 'night', 'any', 'dangerous epic tense', 'adventure disaster', 'volcano', { by: 'Gylfi Gylfason', at: 'https://www.pexels.com/video/dramatic-lava-flow-at-active-volcano-eruption-30401545/', video: 1, fx: 'ember' }],
    ['BG054', '洞穴暗湖', 'nature/cave', 'day', 'any', 'mysterious calm lonely', 'adventure suspense', 'cave', { by: 'Francesco Ungaro', at: 'https://www.pexels.com/photo/a-cave-with-a-small-pool-of-water-in-it-27970661/' }],
    ['BG055', '霧中城堡', 'city/castle', 'day', 'foggy', 'mysterious epic lonely', 'adventure thriller ancient suspense', 'castle', { by: 'Dorte Fjalland', at: 'https://www.pexels.com/photo/castle-on-hill-in-fog-21626664/' }],
    ['BG056', '怒海', 'nature/open_sea', 'day', 'storm', 'dangerous tense epic', 'adventure disaster thriller', 'stormy_sea', { by: 'Magda Ehlers', at: 'https://www.pexels.com/video/stormy-ocean-waves-crashing-on-rocks-37604242/', video: 1 }],
    ['BG057', '海底', 'nature/undersea', 'any', 'any', 'mysterious calm lonely', 'adventure scifi other', 'undersea', { by: 'Frank Litschel', at: 'https://www.pexels.com/video/underwater-light-reflections-and-ripples-32213508/', video: 1 }],
    ['BG058', '湖邊營火', 'nature/campsite', 'dusk', 'any', 'warm calm joyful', 'adventure romance other', 'campfire', { by: 'Tom Jurman', at: 'https://www.pexels.com/video/tranquil-campfire-in-forest-at-twilight-30082489/', video: 1, fx: 'ember' }],
    ['BG059', '海邊懸崖', 'nature/cliff', 'dusk', 'cloudy', 'epic lonely dangerous', 'adventure suspense romance thriller', 'cliff', { by: 'Francesco Ungaro', at: 'https://www.pexels.com/photo/dramatic-coastal-sunset-with-cliffs-and-ocean-35822467/' }],
    ['BG060', '夕陽公路', 'city/country_road', 'dusk', 'clear', 'lonely calm epic', 'adventure romance other', 'country_road', { by: 'Travis Rupert', at: 'https://www.pexels.com/photo/narrow-road-during-sunset-1032658/' }],
    ['BG061', '叢林遺跡', 'fantasy/mystic_ruins', 'day', 'clear', 'mysterious dangerous epic', 'adventure ancient', 'mystic_ruins', { by: 'Serg Alesenko', at: 'https://www.pexels.com/photo/ta-prohm-temple-angkor-wat-siem-reap-cambodia-15890926/' }],
    ['BG062', '山間雲海', 'nature/cloud_sea', 'dusk', 'cloudy', 'epic calm lonely', 'adventure ancient other', 'cloud_sea', { by: 'Marian Croitoru', at: 'https://www.pexels.com/video/sea-of-clouds-on-mountain-peaks-5721853/', video: 1 }],
    ['BG063', '雪林小路', 'nature/snow_forest', 'day', 'snow', 'lonely calm sad', 'adventure romance suspense', 'snow_forest', { by: 'Fehér Péter', at: 'https://www.pexels.com/video/snow-falling-in-slow-motion-in-a-winter-forest-10931440/', video: 1 }],
    ['BG064', '魔法森林', 'fantasy/magic_forest', 'night', 'any', 'mysterious calm epic', 'adventure ancient other', 'magic_forest', { fx: 'spore', lights: [[77.8,64.4,25.9,'#48f0d8','breathe',0.55], [21.0,45.6,18.3,'#48f0d8','breathe',0.55], [6.1,48.6,17.5,'#48f0d8','breathe',0.55], [35.5,46.9,15.0,'#48f0d8','breathe',0.55], [83.1,48.1,13.1,'#48f0d8','breathe',0.55], [10.7,52.4,13.0,'#8ad0ff','breathe',0.55], [43.2,53.2,9.3,'#8ad0ff','breathe',0.55]] }],
    ['BG065', '浮空仙島', 'fantasy/floating_island', 'day', 'clear', 'epic mysterious calm', 'ancient adventure', 'floating_island', { fx: 'petal' }],
    ['BG066', '星夜祭壇', 'fantasy/altar', 'night', 'clear', 'mysterious epic dangerous', 'adventure ancient thriller', 'altar', { fx: 'firefly', lights: [[50.0,40.1,30,'#9ad4ff','breathe',0.55]] }],
    /* 災難 */
    ['BG067', '廢棄都市', 'city/ruined_city', 'day', 'cloudy', 'lonely dangerous sad', 'disaster scifi adventure', 'ruined_city', { fx: 'ash' }],
    ['BG068', '淹水的城市', 'city/flooded_city', 'day', 'rain', 'dangerous sad lonely', 'disaster thriller', 'flooded_city', { fx: 'rain', lights: [[29.3,43.0,6.9,'#ff5a3a','blink',0.6]] }],
    ['BG069', '火災街區', 'city/burning_city', 'night', 'any', 'dangerous tense epic', 'disaster thriller', 'burning_city', { fx: 'ember', lights: [[88.2,24.8,18.2,'#ff8a3a','flame',0.55], [92.0,40.9,17.2,'#ff8a3a','flame',0.55], [68.0,51.6,14.5,'#ff8a3a','flame',0.55], [7.1,22.9,13.7,'#ff8a3a','flame',0.55], [22.3,32.5,13.5,'#ff8a3a','flame',0.55], [80.9,50.6,11.6,'#ff8a3a','flame',0.55], [73.8,49.9,11.1,'#ff8a3a','flame',0.55]] }],
    ['BG070', '末日公路', 'city/wasteland', 'dusk', 'clear', 'lonely dangerous sad', 'disaster adventure scifi', 'wasteland', { fx: 'ash' }],
    ['BG071', '避難所', 'indoor/shelter', 'any', 'any', 'tense sad warm', 'disaster thriller scifi', 'shelter', { fx: 'none', lights: [[40.5,52.2,12.1,'#ffb868','flame',0.7], [48.8,30.1,16.2,'#eaf4e0','faulty',0.5], [48.8,10.6,30,'#eaf4e0','breathe',0.15], [48.8,35.4,10.3,'#eaf4e0','breathe',0.15]] }],
    ['BG072', '山林大火', 'nature/wildfire', 'night', 'any', 'dangerous tense epic', 'disaster adventure', 'wildfire', { by: 'Arnav Kainthola', at: 'https://www.pexels.com/video/wildfire-in-a-forest-7533265/', video: 1, fx: 'ember' }],
    /* 其它 */
    ['BG073', '教室', 'indoor/classroom', 'day', 'any', 'calm lonely warm', 'other romance suspense', 'classroom', { by: 'Oliver Hung', at: 'https://www.pexels.com/photo/empty-classroom-with-sunlit-desks-30281236/' }],
    ['BG074', '山村石板路', 'city/village', 'day', 'cloudy', 'calm warm lonely', 'other ancient romance', 'village', { by: 'Evgeny Tchebotarev', at: 'https://www.pexels.com/photo/pathway-between-traditional-houses-2187662/' }],
    ['BG075', '老街夜色', 'city/shopping_street', 'night', 'clear', 'calm lonely mysterious', 'other suspense romance', 'old_town', { by: 'Talha Resitoglu', at: 'https://www.pexels.com/photo/serene-traditional-japanese-street-at-night-34385387/' }],
    ['BG076', '青草坡', 'nature/grassland', 'day', 'cloudy', 'calm lonely', 'other adventure romance', 'grassland', { by: 'Travelling Tourist', at: 'https://www.pexels.com/video/serene-rolling-hills-under-cloudy-skies-35445675/' }]
  ];
  /* 後來才加的主題：上面的圖也適合的列在這裡，不用一張一張改 */
  const ALSO = {
    heartwarming: 'BG008 BG009 BG010 BG012 BG017 BG019 BG020 BG022 BG028 BG058 BG073 BG074 BG076',
    period: 'BG016 BG021 BG022 BG025 BG028 BG031 BG041 BG060 BG073 BG074 BG075'
  };
  const also = Object.entries(ALSO).map(([key, ids]) => [key, ids.split(' ')]);
  const SELF = { source: '專案自製：由 Claude 撰寫的 Blender 建模程式算圖產生，沒有使用外部圖片、模型、圖庫或生圖工具', source_url: '', license: '專案自製，無第三方素材', scope: 'App 內的遊玩背景', holder: '鏡伴 Meeror 專案', note: '' };
  const PEXELS = (by, at) => ({ source: 'Pexels，作者 ' + by, source_url: at, license: 'Pexels License：可商用、可修改、不必標示作者；不能原樣轉賣，也不能拿去做圖庫', scope: 'App 內的遊玩背景，不開放使用者下載', holder: by, note: '已剪裁成直式、調色並剪短' });
  const ASSETS = LIST.map(([id, name, place, time_of_day, weather, mood, genre, file, o = {}]) => {
    const [category, subcategory] = place.split('/'), base = 'assets/scenes/' + file;
    return {
      scene_asset_id: id, name, category, subcategory, time_of_day, weather, mood: mood.split(' '), genre_tags: [...new Set(genre.split(' ').concat(also.filter(([, ids]) => ids.includes(id)).map(([key]) => key)))], visual_style: o.by ? 'photo' : 'realistic_illustration', aspect_ratio: '9:16', resolution: '900x1600',
      asset_uri: base + '.webp', video_uri: o.video ? base + '.mp4' : '', motion: { fx: o.fx || '', lights: o.lights || [] }, focus_x: 50, focus_y: 50, usage_rights: o.by ? PEXELS(o.by, o.at) : SELF
    };
  });
  const RIGHTS = { rights_status: 'confirmed', rights_confirmed_by: 'Claude Duet', rights_confirmed_at: AT, status: 'active' };
  return { SUBS, ASSETS, RIGHTS };
});
