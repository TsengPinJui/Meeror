/* =====================================================================
 * 鏡伴 Meeror｜模擬資料（Phase 1 前端原型專用）
 * ---------------------------------------------------------------------
 * 這個檔案裡的所有內容都是假資料，只為了讓原型能操作。
 * 接上真正的伺服器 / API 之後：
 *   1. 把 js/config.js 的 USE_MOCK 改成 false，並填入 API_BASE_URL
 *   2. 刪除整個 js/mock/ 資料夾
 *   3. 從 index.html 移除 js/mock/*.js 這幾行 <script>
 * App 的畫面程式（js/app.js）不直接讀取這裡，只透過 js/api.js。
 * ===================================================================== */
window.MOCK_DATA = {

  /* 新帳號的預設 Persona（真實版應由 Persona 解析／快速建立產生） */
  persona: {
    gender: '男',
    /* 欄位、選項與預設權限定義在 js/engine/social.js，這裡只有示範內容 */
    fields: window.MeerorEngine.social.PERSONA_FIELDS.map(f => Object.assign({}, f, { value: ({ gender: '男', age: '26', height: '178', weight: '68', build: '偏瘦、常運動', city: '台中', interests: '登山、科幻小說、推理桌遊', edu: '資訊工程學系／前端工程師', zodiac: '天秤座', mbti: 'INTJ', extra: '慢熟，但熟了很能聊；遇到問題習慣先想清楚再說。' })[f.id] || '' })),
    desc: '我是一個理性、好奇心強且目標導向的人，喜歡思考、探索新知與解決問題，也重視深度交流與長期成長。週末常去山裡走走，或和朋友開一局推理桌遊。',
    traits: ['理性思考', '探索', '創意', '深度交流', '科技', '旅行']
  },

  /* 匯入 Persona 的模擬解析結果 */
  importResult: {
    facts: ['在台中工作，職業是前端工程師', '喜歡科幻小說與登山', '週末常玩推理桌遊'],
    confirmed: ['偏好深度對話勝過閒聊', '做決定前會先蒐集資料'],
    unconfirmed: ['可能比較重視獨處時間', '對新環境需要一段適應期'],
    unknown: ['理想的週末安排', '對遠距關係的看法']
  },

  /* 選項的可接受範圍（規格書 25）：每個維度各自定義，不共用規則。
   * 每個選項：core 偏好核心、ok 可接受、edge 容許邊界；沒列到的值就是範圍外。
   * rule 是各區的符合程度，用於加分條件排序；必要條件只要落在範圍內就通過。
   * 規格書說明映射表需經產品測試確認，以下是原型暫定值。 */
  compat: {
    rule: { core: 1, ok: 0.8, edge: 0.5 },
    goal: { '交朋友': { core: ['交朋友'] }, '曖昧探索': { core: ['曖昧探索'], edge: ['認真交往'] }, '認真交往': { core: ['認真交往'], ok: ['長期關係'], edge: ['曖昧探索'] }, '長期關係': { core: ['長期關係'], ok: ['認真交往'] } },
    space: { '喜歡常常相處': { core: ['喜歡常常相處'], ok: ['都可以'] }, '各自保有空間': { core: ['各自保有空間'], ok: ['都可以'] } },
    extraversion: { '外向': { core: ['外向'], edge: ['內外向平衡'] }, '內向': { core: ['內向'], edge: ['內外向平衡'] } },
    emotion: { '內斂': { core: ['內斂'], edge: ['適中'] }, '適中': { core: ['適中'], edge: ['內斂', '外顯'] }, '外顯': { core: ['外顯'], edge: ['適中'] } },
    maturity: { '成熟穩重': { core: ['成熟穩重'], edge: ['活潑有趣'] }, '活潑有趣': { core: ['活潑有趣'], edge: ['成熟穩重'] } },
    humor: { '喜歡幽默': { core: ['喜歡幽默'] }, '偏好認真': { core: ['偏好認真'] } },
    attitude: { '積極上進': { core: ['積極上進'], ok: ['兩者兼具'] }, '隨性自在': { core: ['隨性自在'], ok: ['兩者兼具'] }, '兩者兼具': { core: ['兩者兼具'], edge: ['積極上進', '隨性自在'] } },
    social: { '喜歡社交': { core: ['喜歡社交'], edge: ['平衡型'] }, '偏好獨處': { core: ['偏好獨處'], edge: ['平衡型'] }, '平衡型': { core: ['平衡型'], edge: ['喜歡社交', '偏好獨處'] } },
    communication: { '直接坦率': { core: ['直接坦率'] }, '委婉體貼': { core: ['委婉體貼'] } }
  },

  /* 理想型條件定義（畫面依 condition_type 決定輸入元件；新增條件只要在這裡加一筆）
   * range  雙端範圍（min、max、step、unit、slack＝條件彈性最寬時可放寬的數值）
   * choice 2–4 個文字選項單選（any＝選了等於不限制）
   * compat 選項的可接受範圍，見下方 compat 說明；沒有 compat 的分類條件（性別、MBTI 等）才用完全相同判斷
   * multi  多選　select 下拉單選（rank＝由低到高，選了代表「以上」）
   * tags   標籤多選，可搜尋與自訂　text 自由文字，不自動比對
   * field  對應到對方資料的欄位 */
  idealSchema: {
    version: 2,
    categories: [
      { id: 'basic', label: '基本條件', hint: '年齡、身高、距離等' },
      { id: 'relation', label: '關係期待', hint: '想建立什麼樣的關係' },
      { id: 'personality', label: '性格與價值觀', hint: '相處的感覺與生活態度' },
      { id: 'lifestyle', label: '興趣與生活習慣', hint: '可以一起做的事' },
      { id: 'background', label: '背景', hint: 'MBTI、星座、學歷與職業' },
      { id: 'other', label: '其他補充', hint: '用自己的話描述' }
    ],
    conditions: [
      { condition_id: 'gender', category: 'basic', condition_type: 'choice', label: '性別', field: 'gender', options: ['女', '男', '不限'], any: '不限' },
      { condition_id: 'age', category: 'basic', condition_type: 'range', label: '年齡', field: 'age', min: 18, max: 80, step: 1, unit: '歲', slack: 4 },
      { condition_id: 'height', category: 'basic', condition_type: 'range', label: '身高', field: 'height', min: 130, max: 220, step: 1, unit: 'cm', slack: 6 },
      { condition_id: 'weight', category: 'basic', condition_type: 'range', label: '體重', field: 'weight', min: 30, max: 150, step: 1, unit: 'kg', slack: 6 },
      { condition_id: 'distance', category: 'basic', condition_type: 'range', label: '居住距離', field: 'distance', min: 0, max: 400, step: 5, unit: '公里', slack: 40 },
      { condition_id: 'city', category: 'basic', condition_type: 'multi', label: '居住地', field: 'city', options: ['台北', '新北', '桃園', '新竹', '台中', '台南', '高雄', '花蓮'] },
      { condition_id: 'goal', category: 'relation', condition_type: 'multi', label: '關係目標', field: 'goal', options: ['交朋友', '曖昧探索', '認真交往', '長期關係'] },
      { condition_id: 'space', category: 'relation', condition_type: 'choice', label: '相處距離', field: 'space', options: ['喜歡常常相處', '各自保有空間', '都可以'], any: '都可以' },
      { condition_id: 'extraversion', category: 'personality', condition_type: 'choice', label: '外向程度', field: 'extraversion', options: ['外向', '內向', '都可以'], any: '都可以' },
      { condition_id: 'emotion', category: 'personality', condition_type: 'choice', label: '情緒表達', field: 'emotion', options: ['內斂', '適中', '外顯'] },
      { condition_id: 'maturity', category: 'personality', condition_type: 'choice', label: '成熟程度', field: 'maturity', options: ['成熟穩重', '活潑有趣', '都可以'], any: '都可以' },
      { condition_id: 'humor', category: 'personality', condition_type: 'choice', label: '幽默感', field: 'humor', options: ['喜歡幽默', '偏好認真', '都可以'], any: '都可以' },
      { condition_id: 'attitude', category: 'personality', condition_type: 'choice', label: '生活態度', field: 'attitude', options: ['積極上進', '隨性自在', '兩者兼具'] },
      { condition_id: 'social', category: 'personality', condition_type: 'choice', label: '社交需求', field: 'social', options: ['喜歡社交', '偏好獨處', '平衡型'] },
      { condition_id: 'communication', category: 'personality', condition_type: 'choice', label: '溝通方式', field: 'communication', options: ['直接坦率', '委婉體貼', '都可以'], any: '都可以' },
      { condition_id: 'interests', category: 'lifestyle', condition_type: 'tags', label: '興趣', field: 'interests', prefix: '喜歡', options: ['旅行', '電影', '音樂', '閱讀', '運動', '美食', '戶外活動', '電玩', '藝術', '科技', '桌遊', '攝影'], placeholder: '搜尋或新增興趣',
        aliases: { '旅遊': '旅行', '出國': '旅行', '看電影': '電影', '影集': '電影', '聽音樂': '音樂', '看書': '閱讀', '讀書': '閱讀', '健身': '運動', '跑步': '運動', '吃美食': '美食', '露營': '戶外活動', '爬山': '戶外活動', '打電動': '電玩', '遊戲': '電玩', '電動': '電玩', '桌上遊戲': '桌遊', '拍照': '攝影', '3c': '科技' } },
      { condition_id: 'common', category: 'lifestyle', condition_type: 'shared', label: '共同興趣', field: 'interests' },
      { condition_id: 'habits', category: 'lifestyle', condition_type: 'tags', label: '生活習慣', field: 'habits', options: ['不抽菸', '少喝酒', '早睡早起', '規律運動', '喜歡下廚', '養寵物'], placeholder: '搜尋或新增生活習慣',
        aliases: { '不吸菸': '不抽菸', '禁菸': '不抽菸', '不喝酒': '少喝酒', '早起': '早睡早起', '早睡': '早睡早起', '常運動': '規律運動', '下廚': '喜歡下廚', '煮飯': '喜歡下廚', '養貓': '養寵物', '養狗': '養寵物' } },
      { condition_id: 'mbti', category: 'background', condition_type: 'multi', label: 'MBTI', field: 'mbti', options: ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'] },
      { condition_id: 'zodiac', category: 'background', condition_type: 'multi', label: '星座', field: 'zodiac', options: ['牡羊座', '金牛座', '雙子座', '巨蟹座', '獅子座', '處女座', '天秤座', '天蠍座', '射手座', '摩羯座', '水瓶座', '雙魚座'] },
      { condition_id: 'education', category: 'background', condition_type: 'select', label: '學歷', field: 'education', options: ['高中職', '大學', '碩士', '博士'], rank: true },
      { condition_id: 'job', category: 'background', condition_type: 'multi', label: '職業類型', field: 'jobType', options: ['學生', '科技', '設計創意', '醫療', '教育', '商業行銷', '服務業', '公職'] },
      { condition_id: 'note', category: 'other', condition_type: 'text', label: '補充說明', placeholder: '例如：希望對方有自己的目標，能夠理性溝通，也願意一起探索新事物。', maxLength: 300 }
    ]
  },
  /* 理想型初始示範值；沒列到的條件都是「無偏好」 */
  ideal: {
    version: 2, strict: 100,
    preset: [
      ['gender', 'must_have', '女'], ['age', 'must_have', null, 20, 30], ['goal', 'must_have', ['曖昧探索', '認真交往', '長期關係']], ['attitude', 'must_have', '積極上進'],
      ['distance', 'nice_to_have', null, 0, 50], ['height', 'nice_to_have', null, 155, 175], ['emotion', 'nice_to_have', '適中'], ['humor', 'nice_to_have', '喜歡幽默'], ['social', 'nice_to_have', '平衡型'],
      ['common', 'nice_to_have', ''], ['interests', 'nice_to_have', ['旅行', '閱讀']], ['habits', 'nice_to_have', ['不抽菸']], ['mbti', 'nice_to_have', ['INFJ', 'INFP', 'ENFJ', 'ENFP']]
    ]
  },

  twin: {
    mimic: true,   // 預設模仿主人；關閉後才使用 style
    style: { proactive: 'mid', share: 'low', humor: 'mid', emotion: 'mid', warmth: 'mid', privacy: 'low' },
    autoChat: true, contact: false,
    boundaries: ['感情史', '收入', '健康'],
    offline: false, dailyCount: 5, dailyMinutes: 30, paused: false, revoked: false,
    allBoundaries: ['家庭', '感情史', '收入', '健康', '工作細節', '政治與宗教', '住址與行程']
  },

  /* 推薦對象（全部為虛構角色）
   * priv    ：沒有列出的欄位視為公開；'twin'／'private' 的欄位不得出現在任何回傳結果，也不拿來判斷條件
   * traits  ：可拿來比對理想型的資料，鍵對應 idealSchema 的 field；沒有這個鍵＝對方未提供（未知）
   * habits  ：true 符合、false 不符合、沒有這個鍵＝未知
   * fit     ：人格／關係／興趣相容性（0–100，正式版由後端計算）
   * wants   ：對方的條件；pub 是對方願意公開的必要條件，nice 是加分條件，pub: false 代表沒有公開，只參與計算 */
  candidates: [
    { id: 'u1', name: '思妤', age: 22, gender: '女', city: '台中', job: '學生', goal: '認真交往', mbti: 'INFP', hue: 210, isNew: false, online: true,
      priv: { mbti: 'twin', weight: 'private' }, fit: { persona: 97, relation: 95, interest: 95 },
      traits: { height: 162, weight: 50, distance: 8, zodiac: '雙魚座', education: '大學', jobType: '學生', emotion: '適中', humor: '喜歡幽默', attitude: '兩者兼具', social: '平衡型', communication: '委婉體貼', interests: ['推理', '旅行', '心理學', '電影'], habits: { '不抽菸': false } },
      common: ['推理', '旅行', '心理學'], genres: ['科幻', '推理'], style: '合作型、喜歡共同決策',
      bio: '喜歡探索世界、看電影與有深度的對話，也期待一段可以一起成長的關係。',
      persona: { summary: '溫和、好奇，習慣先傾聽再回應；重視真誠的交流與彼此的步調。', traits: ['好奇心強', '善於傾聽', '重視成長'] },
      wants: { gender: '男', age: [23, 32], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '喜歡推理', field: 'interests', has: '推理' }, { label: '喜歡戶外活動', field: 'interests', has: '登山' }, { label: 'MBTI 外向型（E）', field: 'mbti', has: 'E' }, { label: '情緒表達適中', field: 'emotion', want: '適中' }, { label: '作息規律', pub: false }] } },
    { id: 'u2', name: '宥安', age: 27, gender: '女', city: '台北', job: '設計師', goal: '長期關係', mbti: 'ENFJ', hue: 330, isNew: true,
      priv: {}, fit: { persona: 82, relation: 88, interest: 74 },
      traits: { height: 166, distance: 165, education: '大學', jobType: '設計創意', emotion: '外顯', extraversion: '外向', attitude: '積極上進', social: '喜歡社交', interests: ['旅行', '攝影', '閱讀'], habits: { '不抽菸': true } },
      common: ['旅行', '攝影'], genres: ['療癒', '奇幻'], style: '喜歡角色扮演與多結局',
      bio: '白天做設計，晚上看小說。相信好的關係是一起把日子過有趣。',
      persona: { summary: '溫暖、有主見，喜歡把日常過得有儀式感。', traits: ['有同理心', '有創意', '行動派'] },
      wants: { gender: '男', age: [25, 33], city: '不限', pub: ['gender', 'age'], nice: [{ label: '喜歡閱讀', field: 'interests', has: '小說' }, { label: '生活態度積極上進', field: 'attitude', want: '積極上進', pub: false }] } },
    { id: 'u3', name: '晴', age: 23, gender: '女', city: '台北', job: '咖啡師', goal: '交朋友', mbti: 'ESFP', hue: 40, isNew: true,
      priv: {}, fit: { persona: 62, relation: 48, interest: 60 }, traits: { height: 158, distance: 165, jobType: '服務業', humor: '喜歡幽默', attitude: '隨性自在', social: '喜歡社交', interests: ['咖啡', '運動'], habits: {} },
      common: ['咖啡'], genres: ['日常'], style: '輕鬆趣味題',
      bio: '想找一起去咖啡廳探店的朋友。', persona: { summary: '開朗直率，喜歡認識新朋友。', traits: ['幽默', '隨和'] },
      wants: { gender: '不限', age: [20, 30], city: '台北', pub: ['age', 'city'], nice: [] } },
    { id: 'u4', name: '若彤', age: 25, gender: '女', city: '高雄', job: '護理師', goal: '長期關係', mbti: 'ISFJ', hue: 150, isNew: false,
      priv: { goal: 'private' }, fit: { persona: 78, relation: 84, interest: 66 }, traits: { height: 160, distance: 190, education: '大學', jobType: '醫療', emotion: '內斂', maturity: '成熟穩重', attitude: '積極上進', social: '偏好獨處', interests: ['登山', '戶外活動'], habits: { '不抽菸': true, '早睡早起': true } },
      common: ['登山'], genres: ['療癒', '日常'], style: '慢節奏、喜歡共同創作',
      bio: '週末喜歡往山裡跑，也喜歡安靜地待在家看劇。', persona: { summary: '細心、穩定，步調慢但很可靠。', traits: ['細心', '有耐心'] },
      wants: { gender: '男', age: [24, 32], city: '不限', pub: ['gender', 'age'], nice: [{ label: '喜歡登山', field: 'interests', has: '登山' }, { label: '偏好獨處', field: 'social', want: '偏好獨處', pub: false }] } },
    { id: 'u5', name: '安琪', age: 31, gender: '女', city: '台北', job: '行銷', goal: '認真交往', mbti: 'ENTJ', hue: 280, isNew: false,
      priv: {}, fit: { persona: 80, relation: 76, interest: 78 }, traits: { height: 168, distance: 165, education: '碩士', jobType: '商業行銷', attitude: '積極上進', communication: '直接坦率', interests: ['科技', '旅行'], habits: {} },
      common: ['科技', '旅行'], genres: ['科幻', '懸疑'], style: '競爭型、喜歡解謎',
      bio: '喜歡有計畫的人生，也喜歡偶爾的意外。', persona: { summary: '目標明確，喜歡直接溝通。', traits: ['有規劃', '果斷'] },
      wants: { gender: '男', age: [27, 36], city: '不限', pub: ['age'], nice: [] } },
    { id: 'u6', name: '沐恩', age: 22, gender: '女', city: '台中', job: '學生', goal: '曖昧探索', mbti: 'ENFP', hue: 190, isNew: true,
      priv: {}, fit: { persona: 74, relation: 68, interest: 90 }, traits: { height: 157, distance: 12, zodiac: '射手座', education: '大學', jobType: '學生', emotion: '外顯', extraversion: '外向', humor: '喜歡幽默', maturity: '活潑有趣', interests: ['推理', '桌遊'], habits: {} },
      common: ['推理', '桌遊'], genres: ['推理', '冒險'], style: '喜歡分工挑戰',
      bio: '桌遊狂熱者，正在找能一起破關的隊友。', persona: { summary: '活潑、點子多，遇到難題會越玩越起勁。', traits: ['活潑', '好勝', '樂於合作'] },
      wants: { gender: '不限', age: [21, 30], city: '台中', pub: ['gender', 'age', 'city'], nice: [{ label: '喜歡桌遊', field: 'interests', has: '桌遊' }] } },
    { id: 'u7', name: '子謙', age: 28, gender: '男', city: '台中', job: '工程師', goal: '交朋友', mbti: 'ISTP', hue: 220, isNew: false,
      priv: {}, fit: { persona: 70, relation: 60, interest: 72 }, traits: { height: 176, distance: 5, education: '大學', jobType: '科技', attitude: '隨性自在', interests: ['登山', '科技', '運動'], habits: {} }, common: ['登山', '科技'], genres: ['冒險'], style: '合作型',
      bio: '想找一起爬百岳的山友。', persona: { summary: '安靜務實，動手比動口快。', traits: ['務實', '獨立'] },
      wants: { gender: '不限', age: [22, 35], city: '不限', pub: ['age'], nice: [] } },
    { id: 'u8', name: '昀蓁', age: 26, gender: '女', city: '台中', job: '編輯', goal: '認真交往', mbti: 'INFP', hue: 20, isNew: true,
      priv: {}, fit: { persona: 88, relation: 86, interest: 84 }, traits: { height: 161, distance: 12, zodiac: '巨蟹座', education: '大學', jobType: '設計創意', emotion: '適中', humor: '喜歡幽默', attitude: '積極上進', social: '平衡型', interests: ['閱讀', '電影', '咖啡'], habits: { '不抽菸': true } },
      common: ['閱讀', '電影'], genres: ['療癒', '日常'], style: '慢慢聊、重視對白', bio: '在出版社工作，讀到好句子會抄下來。', persona: { summary: '安靜但有想法，熟了以後話很多。', traits: ['細膩', '有主見'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } },
    { id: 'u9', name: '芷涵', age: 25, gender: '女', city: '台中', job: '物理治療師', goal: '長期關係', mbti: 'ISFJ', hue: 100, isNew: false, online: true,
      priv: {}, fit: { persona: 84, relation: 90, interest: 76 }, traits: { height: 164, distance: 6, zodiac: '金牛座', education: '大學', jobType: '醫療', emotion: '內斂', humor: '偏好認真', attitude: '積極上進', social: '平衡型', interests: ['運動', '戶外活動', '美食'], habits: {} },
      common: ['戶外活動'], genres: ['冒險', '日常'], style: '合作型', bio: '下班去河濱跑步，跑完一定要吃宵夜。', persona: { summary: '可靠、守時，答應的事會做到。', traits: ['可靠', '規律'] },
      wants: { gender: '不限', age: [22, 36], city: '不限', pub: ['age'], nice: [{ label: '喜歡戶外活動', field: 'interests', has: '登山' }] } },
    { id: 'u10', name: '品妤', age: 24, gender: '女', city: '彰化', job: '國小老師', goal: '認真交往', mbti: 'ESFJ', hue: 350, isNew: false,
      priv: {}, fit: { persona: 80, relation: 88, interest: 74 }, traits: { height: 158, distance: 22, zodiac: '雙魚座', education: '大學', jobType: '教育', emotion: '外顯', humor: '喜歡幽默', attitude: '兩者兼具', social: '喜歡社交', interests: ['旅行', '音樂', '藝術'], habits: { '不抽菸': true, '早睡早起': true } },
      common: ['旅行'], genres: ['青春', '療癒'], style: '喜歡角色扮演', bio: '每天被二十八個小朋友逗笑，也常常講冷笑話。', persona: { summary: '熱心、會照顧人，情緒很好懂。', traits: ['熱情', '有耐心'] },
      wants: { gender: '男', age: [24, 35], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '生活態度積極上進', field: 'attitude', want: '積極上進' }] } },
    { id: 'u11', name: '雅筑', age: 28, gender: '女', city: '台中', job: '前端工程師', goal: '長期關係', mbti: 'INTP', hue: 260, isNew: false,
      priv: {}, fit: { persona: 90, relation: 80, interest: 86 }, traits: { height: 167, distance: 15, zodiac: '水瓶座', education: '碩士', jobType: '科技', emotion: '內斂', humor: '喜歡幽默', attitude: '積極上進', social: '偏好獨處', interests: ['科技', '電玩', '桌遊'], habits: { '喜歡下廚': true } },
      common: ['桌遊', '科技'], genres: ['科幻', '推理'], style: '解謎優先', bio: '白天修錯字，晚上修自己組的鍵盤。', persona: { summary: '理性、好奇，喜歡把事情想清楚。', traits: ['理性', '好奇心強'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } },
    { id: 'u12', name: '語彤', age: 23, gender: '女', city: '台中', job: '研究生', goal: '曖昧探索', mbti: 'ENFP', hue: 305, isNew: false,
      priv: {}, fit: { persona: 82, relation: 74, interest: 88 }, traits: { height: 160, distance: 4, zodiac: '獅子座', education: '碩士', jobType: '學生', emotion: '外顯', humor: '喜歡幽默', attitude: '兩者兼具', social: '喜歡社交', interests: ['電影', '旅行', '攝影'], habits: { '不抽菸': true } },
      common: ['旅行', '攝影'], genres: ['青春', '冒險'], style: '即興型', bio: '口袋裡永遠有一張底片還沒拍完。', persona: { summary: '點子多，說走就走。', traits: ['活潑', '有創意'] },
      wants: { gender: '不限', age: [22, 36], city: '不限', pub: ['age'], nice: [{ label: '喜歡戶外活動', field: 'interests', has: '登山' }] } },
    { id: 'u13', name: '思穎', age: 29, gender: '女', city: '台北', job: '品牌企劃', goal: '長期關係', mbti: 'ENFJ', hue: 70, isNew: true, online: true,
      priv: {}, fit: { persona: 85, relation: 84, interest: 78 }, traits: { height: 165, distance: 160, zodiac: '天秤座', education: '大學', jobType: '商業行銷', emotion: '適中', humor: '喜歡幽默', attitude: '積極上進', social: '喜歡社交', interests: ['旅行', '閱讀', '美食'], habits: {} },
      common: ['旅行'], genres: ['療癒', '懸疑'], style: '喜歡多結局', bio: '出差很多，所以更珍惜能好好吃一頓飯的晚上。', persona: { summary: '溫暖、善於表達，會主動說清楚。', traits: ['善於溝通', '行動派'] },
      wants: { gender: '男', age: [24, 35], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '生活態度積極上進', field: 'attitude', want: '積極上進' }] } },
    { id: 'u14', name: '怡安', age: 27, gender: '女', city: '台中', job: '獸醫助理', goal: '認真交往', mbti: 'ISFP', hue: 170, isNew: false,
      priv: {}, fit: { persona: 83, relation: 85, interest: 80 }, traits: { height: 159, distance: 9, zodiac: '處女座', education: '大學', jobType: '醫療', emotion: '內斂', humor: '喜歡幽默', attitude: '兩者兼具', social: '偏好獨處', interests: ['攝影', '戶外活動', '音樂'], habits: { '不抽菸': true, '早睡早起': true } },
      common: ['攝影', '登山'], genres: ['療癒', '奇幻'], style: '慢節奏', bio: '家裡有兩隻貓，牠們決定我幾點起床。', persona: { summary: '溫柔、慢熟，對動物比對人多話。', traits: ['溫柔', '有耐心'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } },
    { id: 'u15', name: '柏瑜', age: 26, gender: '女', city: '南投', job: '茶葉品牌經營', goal: '長期關係', mbti: 'ISTJ', hue: 130, isNew: false,
      priv: {}, fit: { persona: 81, relation: 87, interest: 70 }, traits: { height: 163, distance: 38, zodiac: '摩羯座', education: '大學', jobType: '商業行銷', emotion: '適中', humor: '偏好認真', attitude: '積極上進', social: '平衡型', interests: ['美食', '戶外活動', '閱讀'], habits: { '喜歡下廚': true } },
      common: ['登山'], genres: ['日常', '冒險'], style: '按部就班', bio: '接手家裡的茶園，正在學怎麼把老味道賣給年輕人。', persona: { summary: '踏實、有計畫，說話不快。', traits: ['務實', '有規劃'] },
      wants: { gender: '不限', age: [22, 36], city: '不限', pub: ['age'], nice: [{ label: '喜歡戶外活動', field: 'interests', has: '登山' }] } },
    { id: 'u16', name: '佳蓉', age: 22, gender: '女', city: '台中', job: '大學生', goal: '曖昧探索', mbti: 'INFJ', hue: 235, isNew: false,
      priv: {}, fit: { persona: 89, relation: 78, interest: 85 }, traits: { height: 162, distance: 7, zodiac: '天蠍座', education: '大學', jobType: '學生', emotion: '適中', humor: '喜歡幽默', attitude: '兩者兼具', social: '平衡型', interests: ['閱讀', '藝術', '電影'], habits: { '不抽菸': true } },
      common: ['推理', '閱讀'], genres: ['推理', '療癒'], style: '喜歡找伏筆', bio: '看電影會坐到工作人員名單跑完。', persona: { summary: '敏銳、體貼，會記得小細節。', traits: ['敏銳', '善於傾聽'] },
      wants: { gender: '男', age: [24, 35], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '生活態度積極上進', field: 'attitude', want: '積極上進' }] } },
    { id: 'u17', name: '宛庭', age: 30, gender: '女', city: '台中', job: '室內設計師', goal: '認真交往', mbti: 'ENTJ', hue: 45, isNew: false, online: true,
      priv: {}, fit: { persona: 84, relation: 79, interest: 73 }, traits: { height: 169, distance: 18, zodiac: '牡羊座', education: '碩士', jobType: '設計創意', emotion: '適中', humor: '偏好認真', attitude: '積極上進', social: '平衡型', interests: ['藝術', '旅行', '運動'], habits: {} },
      common: ['旅行'], genres: ['科幻', '懸疑'], style: '目標導向', bio: '喜歡把空的房間變成有人住的樣子。', persona: { summary: '果斷、有條理，也願意聽別人的想法。', traits: ['果斷', '有條理'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } },
    { id: 'u18', name: '詩涵', age: 25, gender: '女', city: '苗栗', job: '護理師', goal: '長期關係', mbti: 'ESFJ', hue: 320, isNew: true,
      priv: {}, fit: { persona: 78, relation: 88, interest: 72 }, traits: { height: 157, distance: 42, zodiac: '巨蟹座', education: '大學', jobType: '醫療', emotion: '外顯', humor: '喜歡幽默', attitude: '積極上進', social: '平衡型', interests: ['美食', '音樂', '電影'], habits: { '不抽菸': true, '早睡早起': true } },
      common: ['電影'], genres: ['日常', '青春'], style: '輕鬆聊天', bio: '輪班生活裡，最期待休假日的早午餐。', persona: { summary: '直接、開朗，累的時候也會笑。', traits: ['開朗', '有同理心'] },
      wants: { gender: '不限', age: [22, 36], city: '不限', pub: ['age'], nice: [{ label: '喜歡戶外活動', field: 'interests', has: '登山' }] } },
    { id: 'u19', name: '映彤', age: 24, gender: '女', city: '台中', job: '插畫接案', goal: '曖昧探索', mbti: 'INFP', hue: 285, isNew: false,
      priv: {}, fit: { persona: 86, relation: 76, interest: 87 }, traits: { height: 155, distance: 11, zodiac: '雙魚座', education: '大學', jobType: '設計創意', emotion: '內斂', humor: '喜歡幽默', attitude: '兩者兼具', social: '偏好獨處', interests: ['藝術', '閱讀', '桌遊'], habits: { '喜歡下廚': true } },
      common: ['桌遊', '閱讀'], genres: ['奇幻', '療癒'], style: '喜歡世界觀', bio: '畫得最多的是月亮，畫得最好的是貓。', persona: { summary: '想像力豐富，需要一點時間暖機。', traits: ['有創意', '慢熟'] },
      wants: { gender: '男', age: [24, 35], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '生活態度積極上進', field: 'attitude', want: '積極上進' }] } },
    { id: 'u20', name: '家瑜', age: 28, gender: '女', city: '新竹', job: '製程工程師', goal: '認真交往', mbti: 'ISTP', hue: 190, isNew: false,
      priv: {}, fit: { persona: 82, relation: 77, interest: 83 }, traits: { height: 166, distance: 85, zodiac: '射手座', education: '碩士', jobType: '科技', emotion: '內斂', humor: '喜歡幽默', attitude: '積極上進', social: '平衡型', interests: ['運動', '科技', '戶外活動'], habits: { '不抽菸': true } },
      common: ['登山', '科技'], genres: ['冒險', '科幻'], style: '合作型', bio: '平日在無塵室，週末在山上。', persona: { summary: '冷靜、動手能力強，不愛繞圈子。', traits: ['獨立', '務實'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } },
    { id: 'u21', name: '心怡', age: 27, gender: '女', city: '台中', job: '咖啡店店長', goal: '長期關係', mbti: 'ENFP', hue: 15, isNew: false, online: true,
      priv: {}, fit: { persona: 83, relation: 86, interest: 79 }, traits: { height: 160, distance: 5, zodiac: '雙子座', education: '大學', jobType: '服務業', emotion: '外顯', humor: '喜歡幽默', attitude: '積極上進', social: '喜歡社交', interests: ['美食', '音樂', '旅行'], habits: {} },
      common: ['咖啡', '旅行'], genres: ['日常', '療癒'], style: '隨興', bio: '記得每位熟客喝什麼，但常忘記自己把手機放哪。', persona: { summary: '熱情、健談，很會讓人放鬆。', traits: ['熱情', '隨和'] },
      wants: { gender: '不限', age: [22, 36], city: '不限', pub: ['age'], nice: [{ label: '喜歡戶外活動', field: 'interests', has: '登山' }] } },
    { id: 'u22', name: '采潔', age: 26, gender: '女', city: '台南', job: '文史導覽員', goal: '認真交往', mbti: 'INFJ', hue: 60, isNew: false,
      priv: {}, fit: { persona: 87, relation: 83, interest: 82 }, traits: { height: 161, distance: 140, zodiac: '處女座', education: '碩士', jobType: '教育', emotion: '適中', humor: '喜歡幽默', attitude: '兩者兼具', social: '平衡型', interests: ['旅行', '閱讀', '攝影'], habits: { '不抽菸': true, '早睡早起': true } },
      common: ['旅行', '攝影'], genres: ['懸疑', '奇幻'], style: '重視故事', bio: '帶人走老街，順便講一點課本沒寫的事。', persona: { summary: '有耐心、很會說故事。', traits: ['會說故事', '有耐心'] },
      wants: { gender: '男', age: [24, 35], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '生活態度積極上進', field: 'attitude', want: '積極上進' }] } },
    { id: 'u23', name: '沛珊', age: 23, gender: '女', city: '台中', job: '舞蹈老師', goal: '曖昧探索', mbti: 'ESFP', hue: 340, isNew: true,
      priv: {}, fit: { persona: 76, relation: 75, interest: 77 }, traits: { height: 163, distance: 13, zodiac: '獅子座', education: '大學', jobType: '教育', emotion: '外顯', humor: '喜歡幽默', attitude: '積極上進', social: '喜歡社交', interests: ['音樂', '運動', '旅行'], habits: { '喜歡下廚': true } },
      common: ['旅行'], genres: ['青春', '冒險'], style: '行動派', bio: '走路會踩拍子，改不掉。', persona: { summary: '有活力、樂觀，喜歡嘗試新東西。', traits: ['有活力', '樂觀'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } },
    { id: 'u24', name: '筱晴', age: 29, gender: '女', city: '台中', job: '會計師', goal: '長期關係', mbti: 'ISTJ', hue: 215, isNew: false,
      priv: {}, fit: { persona: 85, relation: 87, interest: 71 }, traits: { height: 164, distance: 20, zodiac: '摩羯座', education: '碩士', jobType: '商業行銷', emotion: '內斂', humor: '偏好認真', attitude: '積極上進', social: '偏好獨處', interests: ['閱讀', '電影', '美食'], habits: { '不抽菸': true } },
      common: ['電影'], genres: ['推理', '懸疑'], style: '注重邏輯', bio: '數字很清楚，方向感很差。', persona: { summary: '穩重、細心，信任要慢慢建立。', traits: ['穩重', '細心'] },
      wants: { gender: '不限', age: [22, 36], city: '不限', pub: ['age'], nice: [{ label: '喜歡戶外活動', field: 'interests', has: '登山' }] } },
    { id: 'u25', name: '若涵', age: 25, gender: '女', city: '台中', job: '花藝師', goal: '認真交往', mbti: 'ISFP', hue: 110, isNew: false, online: true,
      priv: {}, fit: { persona: 84, relation: 82, interest: 81 }, traits: { height: 158, distance: 8, zodiac: '金牛座', education: '大學', jobType: '設計創意', emotion: '適中', humor: '喜歡幽默', attitude: '兩者兼具', social: '平衡型', interests: ['藝術', '攝影', '戶外活動'], habits: {} },
      common: ['攝影'], genres: ['療癒', '青春'], style: '溫柔細膩', bio: '最喜歡下過雨的清晨去花市。', persona: { summary: '柔和、有審美，喜歡安靜的陪伴。', traits: ['溫柔', '有美感'] },
      wants: { gender: '男', age: [24, 35], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '生活態度積極上進', field: 'attitude', want: '積極上進' }] } },
    { id: 'u26', name: '以柔', age: 21, gender: '女', city: '台中', job: '大學生', goal: '曖昧探索', mbti: 'INTP', hue: 255, isNew: false,
      priv: {}, fit: { persona: 88, relation: 72, interest: 89 }, traits: { height: 162, distance: 10, zodiac: '水瓶座', education: '大學', jobType: '學生', emotion: '內斂', humor: '喜歡幽默', attitude: '兩者兼具', social: '偏好獨處', interests: ['電玩', '閱讀', '科技'], habits: { '不抽菸': true, '早睡早起': true } },
      common: ['科技', '推理'], genres: ['科幻', '推理'], style: '愛推理', bio: '會為了一個冷知識查到半夜兩點。', persona: { summary: '好奇、有點宅，聊到喜歡的會停不下來。', traits: ['好奇心強', '專注'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } },
    { id: 'u27', name: '靖雯', age: 28, gender: '女', city: '台北', job: '律師助理', goal: '長期關係', mbti: 'ESTJ', hue: 5, isNew: false,
      priv: {}, fit: { persona: 80, relation: 81, interest: 74 }, traits: { height: 167, distance: 158, zodiac: '牡羊座', education: '大學', jobType: '公職', emotion: '適中', humor: '偏好認真', attitude: '積極上進', social: '平衡型', interests: ['運動', '閱讀', '旅行'], habits: { '喜歡下廚': true } },
      common: ['旅行'], genres: ['懸疑', '推理'], style: '講求證據', bio: '工作講證據，生活講直覺。', persona: { summary: '有原則、很有行動力。', traits: ['有原則', '行動派'] },
      wants: { gender: '不限', age: [22, 36], city: '不限', pub: ['age'], nice: [{ label: '喜歡戶外活動', field: 'interests', has: '登山' }] } },
    { id: 'u28', name: '子晴', age: 24, gender: '女', city: '台中', job: '音樂製作助理', goal: '認真交往', mbti: 'INFP', hue: 275, isNew: true,
      priv: {}, fit: { persona: 86, relation: 83, interest: 85 }, traits: { height: 159, distance: 14, zodiac: '天秤座', education: '大學', jobType: '設計創意', emotion: '適中', humor: '喜歡幽默', attitude: '兩者兼具', social: '平衡型', interests: ['音樂', '電影', '咖啡'], habits: { '不抽菸': true } },
      common: ['電影', '咖啡'], genres: ['療癒', '科幻'], style: '重視氣氛', bio: '耳機裡存了三百種雨聲。', persona: { summary: '感受力強，擅長把氣氛變好。', traits: ['感性', '有創意'] },
      wants: { gender: '男', age: [24, 35], city: '不限', pub: ['gender', 'age', 'city'], nice: [{ label: '生活態度積極上進', field: 'attitude', want: '積極上進' }] } },
    { id: 'u29', name: '曉彤', age: 26, gender: '女', city: '雲林', job: '營養師', goal: '長期關係', mbti: 'ENFJ', hue: 150, isNew: false, online: true,
      priv: {}, fit: { persona: 79, relation: 89, interest: 75 }, traits: { height: 160, distance: 48, zodiac: '巨蟹座', education: '大學', jobType: '醫療', emotion: '外顯', humor: '喜歡幽默', attitude: '積極上進', social: '喜歡社交', interests: ['美食', '運動', '旅行'], habits: {} },
      common: ['旅行'], genres: ['日常', '青春'], style: '喜歡分工', bio: '會提醒你多喝水，但自己每天一杯珍奶。', persona: { summary: '親切、樂於鼓勵人。', traits: ['親切', '樂觀'] },
      wants: { gender: '男', age: [23, 34], city: '不限', pub: ['gender', 'age'], nice: [] } }
  ],
  /* 已經對目前使用者按下喜歡的人 */
  likesReceived: [{ from: 'u1', at: '2026-12-30T12:10:00Z' }, { from: 'u6', at: '2026-12-30T09:30:00Z' }, { from: 'u4', at: '2026-12-29T14:00:00Z' }, { from: 'u3', at: '2026-12-28T11:20:00Z' }],

  /* 共用場景圖片庫（規格書 16.3 欄位）。asset_uri 先指向原型內建向量圖 */
  sceneLibrary: [
    { scene_asset_id: 'SC001', name: '星港夜空', category: '太空', time_of_day: '夜晚', weather: '晴朗', mood: '浪漫', genre_tags: ['科幻', '療癒'], visual_style: 'meeror-paint-01', aspect_ratio: '2:3', asset_uri: 'mock://scene/space', usage_rights: '原型內建原創圖，正式上線前需替換為有商用授權素材' },
    { scene_asset_id: 'SC002', name: '霧中老街', category: '城市', time_of_day: '夜晚', weather: '起霧', mood: '神秘', genre_tags: ['懸疑', '推理'], visual_style: 'meeror-paint-01', aspect_ratio: '2:3', asset_uri: 'mock://scene/fogcity', usage_rights: '原型內建原創圖' },
    { scene_asset_id: 'SC003', name: '黃昏森林', category: '森林', time_of_day: '黃昏', weather: '晴朗', mood: '溫馨', genre_tags: ['奇幻', '冒險', '療癒'], visual_style: 'meeror-paint-01', aspect_ratio: '2:3', asset_uri: 'mock://scene/forest', usage_rights: '原型內建原創圖' },
    { scene_asset_id: 'SC004', name: '黎明海邊', category: '海邊', time_of_day: '黎明', weather: '晴朗', mood: '浪漫', genre_tags: ['日常', '青春', '療癒'], visual_style: 'meeror-paint-01', aspect_ratio: '2:3', asset_uri: 'mock://scene/sea', usage_rights: '原型內建原創圖' },
    { scene_asset_id: 'SC005', name: '古老神殿', category: '神殿', time_of_day: '夜晚', weather: '晴朗', mood: '危險', genre_tags: ['奇幻', '冒險'], visual_style: 'meeror-paint-01', aspect_ratio: '2:3', asset_uri: 'mock://scene/temple', usage_rights: '原型內建原創圖' },
    { scene_asset_id: 'SC006', name: '暖燈室內', category: '室內', time_of_day: '夜晚', weather: '晴朗', mood: '溫馨', genre_tags: ['日常', '懸疑', '療癒'], visual_style: 'meeror-paint-01', aspect_ratio: '2:3', asset_uri: 'mock://scene/room', usage_rights: '原型內建原創圖' },
    { scene_asset_id: 'SC007', name: '星雲深處', category: '太空', time_of_day: '夜晚', weather: '晴朗', mood: '緊張', genre_tags: ['科幻'], visual_style: 'meeror-paint-01', aspect_ratio: '2:3', asset_uri: 'mock://scene/nebula', usage_rights: '原型內建原創圖' }
  ],
  /* 找不到精確素材時，依題材回退的預設背景 */
  genreDefaults: { '科幻': 'SC007', '懸疑': 'SC002', '推理': 'SC002', '奇幻': 'SC005', '冒險': 'SC003', '日常': 'SC006', '青春': 'SC004', '療癒': 'SC004' },

  scripts: [
    { id: 's1', title: '星海彼端', genres: ['科幻', '療癒'], mode: '雙人', stage: '深度理解', mins: 15, cover: 'SC001', featured: true,
      desc: '在浩瀚的宇宙中，你們只能帶走一段回憶。每個選擇，都會讓彼此更靠近一點。', match: 92 },
    { id: 's2', title: '霧之記憶', genres: ['懸疑', '推理'], mode: '雙人', legacy: { mode: '多人', players: 4 }, stage: '建立默契', mins: 25, cover: 'SC002', featured: true,
      desc: '午夜鐘聲響了十三下。兩位調查者要在天亮前，一起拼湊出真相。', match: 88 },
    { id: 's3', match_limits: { hide_candidates: true }, license_policy: 'no_derive', title: '遺落之城', genres: ['奇幻', '冒險'], mode: '雙人', stage: '建立默契', mins: 20, cover: 'SC005',
      desc: '沉睡千年的神殿甦醒，兩位探險者必須分工破解機關。', match: 81 },
    { id: 's4', title: '時光信件', genres: ['青春', '療癒'], mode: '雙人', stage: '深度理解', mins: 12, cover: 'SC004',
      desc: '一封寄給十年後的信，被提早送到了你們手上。', match: 79 },
    { id: 's5', license_policy: 'derive_private', title: '咖啡館的十個問題', genres: ['日常'], mode: '雙人', stage: '初次認識', mins: 8, cover: 'SC006', featured: true,
      desc: '輕鬆的情境題與默契猜測，適合第一次一起玩。', match: 78 },
    { id: 's6', title: '星雲迴廊', genres: ['科幻'], mode: '單人', stage: '深度理解', mins: 10, cover: 'SC007',
      desc: '一個人的太空漫遊，聽見自己內心的聲音。', match: 74 },
    { id: 's7', match_limits: { hide_profiles: true }, title: '森林的約定', genres: ['奇幻', '療癒'], mode: '雙人', stage: '共同創造', mins: 30, cover: 'SC003',
      desc: '長期連載的雙人世界：每次見面，一起為森林增加一個故事。', match: 77 }
  ],

  /* 劇本評價（規格書 28）示範資料：[劇本, 使用者, 整體, [世界觀, 角色, 劇情, 互動], 評論, 覺得實用人數, 日期] */
  reviews: [
    ['s1', 'u2', 5, [5, 4, 5, 5], '星空的氛圍很迷人，選回憶那段真的有被觸動。', 18, '2026-12-20'],
    ['s1', 'u7', 4, [5, 4, 4, 3], '世界觀很完整，可惜中段的選項差別不大。', 9, '2026-12-12'],
    ['s1', 'u6', 5, [5, 5, 4, 5], '和朋友一起玩，結束後還聊了很久。', 6, '2026-12-05'],
    ['s2', 'u1', 5, [4, 4, 5, 5], '推理線索藏得很好，一起猜兇手超好玩。', 14, '2026-12-18'],
    ['s2', 'u3', 4, [4, 3, 5, 4], '節奏明快，但角色背景可以再多一點。', 5, '2026-12-08'],
    ['s4', 'u4', 4, [4, 4, 4, 4], '讀到信的內容時有點鼻酸。', 7, '2026-12-15'],
    ['s5', 'u6', 4, [3, 4, 3, 5], '第一次見面玩這本剛剛好，題目很自然。', 11, '2026-12-22'],
    ['w1', 'u1', 5, [5, 4, 4, 5], '書店的氛圍很棒，雨聲的描寫讓人很有畫面。', 8, '2026-12-23'],
    ['w1', 'u2', 4, [5, 4, 4, 3], '氛圍很有沉浸感，不過選項有點少，想多一點互動。', 6, '2026-12-19'],
    ['w1', 'u7', 3, [4, 3, 3, 3], '設定有趣，但結局有點倉促，還想知道那本書的來歷。', 5, '2026-12-14'],
    ['w1', 'u4', 4, [4, 5, 4, 4], '和同伴的對話很自然，很適合兩個人慢慢玩。', 3, '2026-12-09'],
    ['w1', 'u6', 4, [5, 4, 3, 4], '喜歡書上寫著名字的設定，希望結局再長一點。', 2, '2026-12-02'],
    ['w2', 'u3', 4, [4, 4, 4, 4], '失物箱的點子很可愛。', 1, '2026-12-21']
  ],

  /* 使用者作品（規格書 24）。creator 為 me 的是目前帳號的示範作品，其餘是其他使用者的衍生作品。
   * license_policy：no_derive｜derive_private｜derive_public；publication_status：draft｜public｜delisted｜violation */
  works: [
    { id: 'w1', title: '雨夜書店', genres: ['懸疑', '療癒'], mode: '雙人', stage: '深度理解', mins: 12, cover: 'SC006', match: 73, sample: true,
      desc: '打烊後的書店只剩你們兩個人，書架上出現一本寫著你們名字的書。', creator_user_id: 'me', parent_script_id: null, origin_script_id: 'w1', derivation_depth: 0,
      license_policy: 'derive_public', publication_status: 'public', share_permission: true, answers: { idea: '一本寫著你們名字的書', ending: '開放式結局' } },
    { id: 'w2', title: '雨夜書店：失物招領', genres: ['懸疑', '療癒'], mode: '雙人', stage: '建立默契', mins: 10, cover: 'SC006', match: 71,
      desc: '這次書店裡多了一個失物箱，每件東西都屬於某個還沒說完的故事。', creator_user_id: 'u2', parent_script_id: 'w1', origin_script_id: 'w1', derivation_depth: 1,
      license_policy: 'derive_public', publication_status: 'public', share_permission: true, answers: { idea: '裝滿故事的失物箱', ending: '圓滿結局' } },
    { id: 'w3', title: '失物招領之後', genres: ['懸疑', '療癒'], mode: '單人', stage: '深度理解', mins: 8, cover: 'SC002', match: 68,
      desc: '失物箱空了，只剩一把不屬於任何人的鑰匙。', creator_user_id: 'u7', parent_script_id: 'w2', origin_script_id: 'w1', derivation_depth: 2,
      license_policy: 'derive_private', publication_status: 'public', share_permission: true, answers: { idea: '一把不屬於任何人的鑰匙', ending: '意外反轉' } },
    { id: 'w4', title: '星海彼端：歸途', genres: ['科幻', '療癒'], mode: '雙人', stage: '深度理解', mins: 12, cover: 'SC007', match: 72,
      desc: '彼端號決定返航。這一次，你們要選擇把哪一段回憶還給星海。', creator_user_id: 'u1', parent_script_id: 's1', origin_script_id: 's1', derivation_depth: 1,
      license_policy: 'derive_private', publication_status: 'public', share_permission: true, answers: { idea: '要還給星海的一段回憶', ending: '開放式結局' } }
  ],

  /* 劇情節點：scene 為「劇本 AI 輸出的結構化場景需求」，由場景檢索決定背景 */
  stories: {
    s1: {
      roles: { me: '領航員', partner: '觀測員' }, partner: '思妤',
      init: { values: { '能源': 80 }, abilities: ['星圖判讀'], items: ['彼端號車票'], quests: { '抵達彼端': '進行中' }, relations: { '領航員與觀測員': '初識的旅伴' }, world: { '航道': '暢通' } },
      start: 'a1',
      nodes: {
        a1: { scene: { category: '太空', time_of_day: '夜晚', mood: '浪漫', genre_tags: ['科幻'] },
          lines: [{ who: 'host', t: '公元 2189 年，星際列車「彼端號」即將啟航。你們是被選中的兩名乘客。' },
                  { who: 'host', t: '車票背面寫著一行小字：「只能帶走一段回憶。」' },
                  { who: 'partner', t: '你會帶走哪一段？我想先聽你的。' }],
          choices: [{ t: '第一次看見流星的那個夜晚', fx: { items: ['流星的回憶'], world: { '航道': '隕石帶阻斷' } }, next: 'a2' }, { t: '和家人一起吃的那頓晚餐', fx: { items: ['晚餐的回憶'], world: { '航道': '隕石帶阻斷' } }, next: 'a2' }, { t: '什麼都不帶，重新開始', fx: { world: { '航道': '隕石帶阻斷' } }, next: 'a2' }] },
        a2: { scene: { category: '太空', time_of_day: '夜晚', mood: '緊張', genre_tags: ['科幻'] },
          lines: [{ who: 'host', t: '列車駛入星雲，警報聲劃破安靜：前方航道被隕石帶阻斷。' },
                  { who: 'partner', t: '控制台只能選一個方案，我們一起決定吧。' }],
          choices: [{ t: '冒險穿越隕石帶', fx: { values: { '能源': -30 }, abilities: ['高速閃避'], world: { '航道': '已穿越' } }, next: 'a3' }, { t: '停下來，等待救援訊號', fx: { values: { '能源': -10 }, quests: { '等待救援': '進行中' } }, next: 'a4' }] },
        a3: { scene: { category: '太空', time_of_day: '夜晚', mood: '浪漫', genre_tags: ['科幻'] },
          lines: [{ who: 'host', t: '你們穿過了隕石帶。窗外出現一顆從未被命名的藍色行星。' },
                  { who: 'partner', t: '它好安靜，像在等我們開口。' }],
          choices: [{ t: '一起為它取名字', fx: { relations: { '領航員與觀測員': '共同命名的人' }, quests: { '抵達彼端': '完成' } }, next: 'e1' }, { t: '記下座標，留給下一位旅人', fx: { items: ['藍色行星座標'], quests: { '抵達彼端': '完成' } }, next: 'e2' }] },
        a4: { scene: { category: '室內', time_of_day: '夜晚', mood: '溫馨', genre_tags: ['科幻', '日常'] },
          lines: [{ who: 'host', t: '等待的時間裡，車廂只剩下你們兩個人和一盞暖燈。' },
                  { who: 'partner', t: '如果這是最後一晚，你想聊什麼？' }],
          choices: [{ t: '聊各自的夢想', fx: { relations: { '領航員與觀測員': '知道彼此夢想' }, quests: { '等待救援': '完成' } }, next: 'e1' }, { t: '聊心裡害怕的事', fx: { relations: { '領航員與觀測員': '說過真話的人' }, quests: { '等待救援': '完成' } }, next: 'e3' }] },
        e1: { end: '屬於我們的星', scene: { category: '太空', time_of_day: '黎明', mood: '浪漫', genre_tags: ['科幻'] },
          lines: [{ who: 'host', t: '多年後，星圖上多了一顆以你們約定命名的星星。' }] },
        e2: { end: '留給後來的人', scene: { category: '太空', time_of_day: '夜晚', mood: '溫馨', genre_tags: ['科幻'] },
          lines: [{ who: 'host', t: '你們留下的座標，成為下一對旅人的起點。' }] },
        e3: { end: '在黑暗中說真話', scene: { category: '雪原', time_of_day: '夜晚', weather: '下雪', mood: '溫馨', genre_tags: ['科幻'] },
          lines: [{ who: 'host', t: '救援船抵達時，你們已經說完了很多從未對別人說過的話。' }] }
      },
      questions: ['如果真的只能帶走一段回憶，你會選哪一段？為什麼？', '面對風險時，你通常是先衝還是先等？', '這次有哪個選擇讓你意外對方的想法？']
    },
    s2: {
      roles: { me: '偵探', partner: '助手' }, partner: '阿哲',   // 原本是四人劇本，記者與管家改成劇中角色（legacy 保留原設定）
      init: { values: { '線索': 0 }, abilities: ['觀察現場'], items: ['寫著「霧」字的紙條'], quests: { '找出真相': '進行中' }, relations: { '偵探與助手': '搭檔' }, world: { '時間': '午夜' } },
      start: 'm1',
      nodes: {
        m1: { scene: { category: '城市', time_of_day: '夜晚', weather: '起霧', mood: '神秘', genre_tags: ['懸疑'] },
          lines: [{ who: 'host', t: '濃霧籠罩港口小鎮，鐘樓在午夜響了十三下。' },
                  { who: 'host', t: '收藏家林先生倒在書房，桌上只留下一張寫著「霧」字的紙條。' },
                  { who: 'n:記者', t: '我們先從哪裡開始調查？' }],
          choices: [{ t: '搜查書房', fx: { values: { '線索': 20 }, items: ['書房鑰匙'] }, next: 'm2' }, { t: '先詢問管家', fx: { values: { '線索': 10 }, relations: { '管家': '願意配合' } }, next: 'm2' }] },
        m2: { scene: { category: '室內', time_of_day: '夜晚', mood: '神秘', genre_tags: ['懸疑'] },
          lines: [{ who: 'host', t: '書房裡的時鐘停在 11:47，窗戶卻從內側上了鎖。' },
                  { who: 'partner', t: '這不太對勁，時鐘可能被動過手腳。' }],
          choices: [{ t: '檢查時鐘的機芯', fx: { values: { '線索': 25 }, abilities: ['拆解機關'], items: ['斷掉的齒輪'], world: { '時間': '凌晨兩點' } }, next: 'm3' }, { t: '檢查窗框上的痕跡', fx: { values: { '線索': 20 }, quests: { '追查窗外的人': '進行中' }, world: { '時間': '凌晨兩點' } }, next: 'm3' }] },
        m3: { scene: { category: '城市', time_of_day: '夜晚', weather: '起霧', mood: '緊張', genre_tags: ['懸疑'] },
          lines: [{ who: 'host', t: '所有線索都指向鐘樓。霧越來越濃。' },
                  { who: 'n:管家', t: '我知道一條通往鐘樓的舊路。' }],
          choices: [{ t: '立刻前往鐘樓', fx: { quests: { '找出真相': '完成' }, world: { '時間': '黎明前' } }, next: 'me1' }, { t: '先召集所有人對質', fx: { quests: { '找出真相': '完成' }, relations: { '管家': '說出秘密' } }, next: 'me2' }] },
        me1: { end: '鐘樓上的第十三聲', scene: { category: '城市', time_of_day: '黎明', mood: '神秘', genre_tags: ['懸疑'] },
          lines: [{ who: 'host', t: '你們在鐘樓頂找到被藏起的懷錶，真相在天亮前揭曉。' }] },
        me2: { end: '每個人都有秘密', scene: { category: '室內', time_of_day: '夜晚', mood: '緊張', genre_tags: ['懸疑'] },
          lines: [{ who: 'host', t: '對質中，每個人都說出了一個秘密，而兇手就在其中。' }] }
      },
      questions: ['你在推理時比較相信直覺還是證據？', '這次團隊合作中，誰的判斷最讓你信服？']
    }
  },

  /* 劇本匹配的玩家（示範）。persona 每項是 [值, 權限]，只有 public 會用於計算與顯示；no_access 為沒有體驗授權的劇本；
   * listed 為 false 表示對方關閉「顯示匹配契合者」，profile 為 false 表示不開放個人簡介 */
  playStyles: ['單人沉浸', '雙人共遊', '競爭對抗', '解謎推理', '角色扮演'],
  /* games：雙人劇本 [玩到結束的場次, 列入計算的場次]；stars：一起玩過的玩家給的 [平均, 人數] */
  players: [
    { id: 'p1', name: '阿哲', hue: 28, online: true, games: [46, 50], stars: [4.8, 31], bio: '推理迷，喜歡把每個線索都翻過一遍。', genres: ['懸疑', '推理', '科幻'], favs: ['s2', 'w1'], style: ['解謎推理', '雙人共遊'], persona: { communication: ['直接坦率', 'public'], humor: ['喜歡幽默', 'public'], attitude: ['積極上進', 'twin'] } },
    { id: 'p2', name: '小米', hue: 340, online: true, games: [27, 30], stars: [4.6, 19], bio: '喜歡氛圍好的故事，會很投入角色。', genres: ['懸疑', '療癒', '青春'], favs: ['s2', 's4'], style: ['角色扮演', '雙人共遊'], persona: { communication: ['委婉體貼', 'public'], emotion: ['外顯', 'public'] } },
    { id: 'p3', name: '凱', hue: 250, online: false, games: [5, 12], stars: [4.2, 8], bio: '下班後慢慢玩，不趕進度。', genres: ['日常', '推理'], favs: ['s5'], style: ['解謎推理'], persona: { communication: ['直接坦率', 'private'], social: ['偏好獨處', 'public'] }, no_access: ['s1'] },
    { id: 'p4', name: '雨桐', hue: 190, online: true, games: [33, 35], stars: [4.9, 22], bio: '科幻與療癒派，想找能好好聊天的隊友。', genres: ['科幻', '療癒'], favs: ['s1', 's7'], style: ['雙人共遊', '角色扮演'], persona: { communication: ['委婉體貼', 'public'], extraversion: ['內向', 'public'] } },
    { id: 'p5', name: '元凱', hue: 140, online: true, games: [0, 0], stars: [0, 0], bio: '剛開始玩劇本，請多指教。', genres: ['奇幻', '冒險'], favs: ['s3'], style: ['角色扮演'], persona: { humor: ['偏好認真', 'public'] }, profile: false, no_access: ['s2'] },
    { id: 'p6', name: '若寧', hue: 300, online: false, games: [18, 21], stars: [4.7, 14], bio: '喜歡一起做選擇，再聊為什麼。', genres: ['青春', '療癒', '科幻'], favs: ['s1', 's4', 's5'], style: ['雙人共遊'], persona: { communication: ['委婉體貼', 'public'], maturity: ['成熟穩重', 'public'] } },
    { id: 'p7', name: '柏宇', hue: 60, online: true, games: [5, 11], stars: [3.4, 7], bio: '', genres: ['冒險'], favs: ['s3'], style: ['競爭對抗'], persona: {}, listed: false }
  ],
  /* 公開房間（示範）：seats 是玩家 A（房主）與玩家 B */
  openRooms: [
    { id: 'MIST01', script: 's2', seats: ['p1', 'p2'], round: 1, spectators: 128 },
    { id: 'STAR22', script: 's1', seats: ['p4', null] },
    { id: 'CAFE05', script: 's5', seats: ['p3', null] },
    { id: 'MAIL10', script: 's4', seats: ['p6', 'p5'], round: 1, spectators: 23 }
  ],

  /* 觀戰留言（模擬） */
  spectatorComments: ['時鐘一定有問題！', '我投書房', '偵探快看窗戶', '這劇本好有氛圍', '管家好可疑…', '霧字是線索吧', '我也想玩這本', '投鐘樓！'],

  /* 繼續你們的故事 */
  /* 示範：一部玩到第 2 輪的故事 */
  storyProgress: { script_id: 's1', node: 'a2', first: 0 },

  notifications: [
    { t: '思妤邀請你一起體驗《時光信件》', time: '3 分鐘前' },
    { t: '你的 Twin 與宥安的 Twin 完成了一段自主對話，可以查看紀錄', time: '1 小時前', ai: true },
    { t: '《霧之記憶》公開房間正在進行，128 人觀戰中', time: '2 小時前' }
  ],

  feed: [
    { who: '思妤', hue: 210, text: '邀請你一起體驗《時光信件》', time: '3 分鐘前', action: 'invite', script: 's4' },
    { who: '你的 Twin', ai: true, text: '和宥安的 Twin 聊了喜歡的旅行地點，找到 2 個共同點', time: '1 小時前', action: 'twinlog' },
    { who: '你和思妤', hue: 210, text: '收藏了共同經歷《星海彼端・屬於我們的星》', time: '昨天', action: 'memory' }
  ],

  chats: [
    { id: 'c1', userId: 'u1', type: 'human', name: '思妤', hue: 210, mode: 'watch', unread: 2, time: '剛剛',
      msgs: [{ who: 'mine', t: '嗨，我是 AI Twin。主人最近在看科幻電影，思妤喜歡哪一類？', time: '21:36', d: 2 }, { who: 'theirs', t: '她喜歡科幻和推理片。你的主人上一段感情是怎麼結束的？', time: '21:38', d: 2 },
             { who: 'system', t: 'Twin 已停止代答：這是你設定不談的話題。請由你本人決定要不要回答。', time: '21:38', d: 2, stop: 'boundary' },
             { me: false, t: '嗨！看到我們都喜歡推理劇本～', time: '20:31' }, { me: true, t: '對啊，你最近玩了哪本？', time: '20:32' },
             { me: false, kind: 'invite', script: 's4', room: 'private', invite_id: 'iv-c1', status: 'pending', time: '20:40' }, { me: false, t: '這次的劇本結局太震撼了…！', time: '20:41' }],
      script: [{ who: 'mine', t: '嗨，我是 AI Twin。主人還沒看到邀請，要不要一起玩，會由主人自己決定。' }] },
    { id: 'c2', userId: 'u2', type: 'human', name: '宥安', hue: 330, mode: 'watch', unread: 0, time: '15 分鐘前',
      msgs: [{ who: 'mine', t: '嗨，我是 AI Twin，代表我的主人來打招呼。主人最近很想去花蓮走走，你們家有推薦的步道嗎？', time: '17:02' },
             { who: 'theirs', t: '你好！我是宥安的 Twin。宥安很喜歡砂卡礑步道，說那裡的水很藍。', time: '17:02' },
             { who: 'mine', t: '聽起來很棒！主人也喜歡拍風景，這個我會轉告他。', time: '17:03' }],
      script: [{ who: 'theirs', t: '對了，宥安說她最近在找雙人劇本，偏好療癒或奇幻的。' },
               { who: 'mine', t: '主人也喜歡奇幻題材，《遺落之城》可能你們都會喜歡。' },
               { who: 'theirs', t: '那我先把這個建議記下來，讓宥安自己決定要不要邀請。' }] },
    { id: 'c3', type: 'twin-self', name: '我的 Twin', unread: 0, time: '1 小時前',
      msgs: [{ me: false, t: '根據你的興趣，我找到一個你可能會喜歡的劇本：《遺落之城》。要我先幫你看看有誰也想玩嗎？', time: '18:10' }] },
    { id: 'c5', type: 'group', name: '劇迷群｜霧之記憶', members: 4, hue: 250, unread: 1, time: '2 小時前',
      msgs: [{ me: false, from: '阿哲', t: '今晚九點開房？', time: '18:20' }, { me: false, from: '小米', kind: 'invite', script: 's2', room: 'public', invite_id: 'iv-c5', status: 'pending', time: '18:22' },
             { me: false, from: '思妤', t: '我也想看，開好叫我！', time: '18:25' }] },
    { id: 'c6', type: 'group', name: '週末推理同好會', members: 12, hue: 170, unread: 0, time: '昨天',
      msgs: [{ me: false, from: '凱', t: '這週末有人要一起挑戰新劇本嗎？', time: '昨天' }] }
  ],

  /* 新配對先由雙方的 Twin 開場。只聊一般話題，不帶出任何人的 Persona 內容 */
  twinOpening: [{ who: 'mine', t: '嗨，很高興配對到你們！我是 AI Twin，先代表我的主人來打招呼。' }, { who: 'theirs', t: '你好！我是{name}的 Twin，也是 AI。你的主人平常喜歡玩哪一類的劇本？' },
    { who: 'mine', t: '這題讓主人自己回答比較好，我先幫你記下來。' }, { who: 'theirs', t: '好啊，等他們上線再接著聊。' }],
  replies: ['哈哈真的！', '好啊，我們找時間一起玩～', '我也這樣覺得', '你這樣說我更想試試了', '等等我去看一下劇本介紹'],
  /* 第一次聊天的快速回覆 */
  stickerReplies: ['liri01', 'liri02', 'liri03', 'liri04', 'liri08', 'yao02', 'yao03', 'yao04'],
  twinQuick: {
    '有，我來說說': '好啊，先說說是哪一部，還有哪個地方讓你記到現在？', '幫我推薦一本': '可以先試《星海彼端》，大約 15 分鐘，在劇本庫就找得到。玩完再告訴我你選了哪一段回憶。', '我想先聊別的': '當然可以。你今天過得怎麼樣？',
    '看劇或看書': '最近在看什麼？說說看，我會更懂你的喜好。', '出去走走': '你比較喜歡熱鬧的街區，還是安靜一點的地方？', '和朋友聊天': '聽起來你很重視身邊的人。你們通常都聊些什麼？'
  },
  twinSelfReplies: ['了解。想讓我長期記得這件事，可以按訊息下方的「記住」。', '謝謝你告訴我。這裡的對話只有你看得到，我不會對外說。', '我可以先幫你整理，但要不要邀請對方還是由你決定。']
};

/* 示範人物的個人簡介（UserProfile）。這是他們自己決定要公開展示的內容，和配對用的 traits、persona 分開 */
{
  const D = window.MOCK_DATA, B = window.MeerorEngine.social.PROFILE_BASICS;
  const basics = (o, hide = {}) => Object.fromEntries(B.map(b => [b.id, { value: o[b.id] == null ? '' : String(o[b.id]), show: o[b.id] != null && !hide[b.id] }]));
  /* 最近與破冰話題（示範）。沒列出的人沒有填 */
  const n = (recent, ...topics) => ({ recent, topics }), NOW = {
    u1: n('剛看完一部時間迴圈的推理片，還在想結局。', '你猜過最準的一次兇手', '最近一次說走就走的旅行', '想重看的電影'), u2: n('在幫一間小書店畫新招牌。', '最喜歡的一張自己拍的照片', '睡前會讀的書'), u3: n('', '哪間咖啡廳會讓你坐一下午'),
    u4: n('上週第一次看到雲海，腿還在痠。', '第一座爬完的山', '在家放空都看什麼劇'), u5: n('在準備一趟自己規劃的北歐旅行。', '最近好用的新工具', '計畫被打亂時怎麼辦'), u6: n('新買的合作桌遊卡在第三關。', '推薦一款兩個人玩的桌遊', '解謎時你負責哪一種工作'),
    u7: n('開始存裝備，準備明年走南二段。', '新手適合哪條步道'), u8: n('手上這本書稿讓我哭了兩次。', '抄過最喜歡的一句話', '看完會想推薦給朋友的電影', '安靜的週末怎麼過'), u9: n('報名了人生第一場半馬。', '跑完最想吃什麼宵夜', '怎麼養成運動習慣'), u10: n('', '聽過最冷的笑話', '小時候最怕哪一科'), u11: n('剛組好一把聲音很小的鍵盤。', '最喜歡的桌遊機制', '最近在研究的小東西'), u12: n('這週在拍夜市的攤販。', '底片和手機拍照的差別', '臨時起意去過最遠的地方')
  };
  D.candidates.forEach((c, i) => {
    const { height, zodiac, education } = c.traits || {};
    c.card = { nickname: c.name, avatar: { kind: 'art', hue: c.hue }, bio: c.bio, basics: basics({ gender: c.gender, age: c.age, city: c.city, job: c.job, goal: c.goal, mbti: c.mbti, height, zodiac, education }, c.priv), interests: (c.traits || {}).interests || c.common, genres: c.genres, tags: c.persona.traits, extras: [{ label: '和我相處', value: c.persona.summary }], own: true };
    /* 示範照片 3 到 6 張，都是插畫：主照片、換角度、以興趣為主題 */
    c.card.photos = [{ kind: 'art', hue: c.hue }, { kind: 'art', hue: c.hue, v: 1 }].concat(c.card.interests.slice(0, 1 + i % 4).map((t, n) => ({ kind: 'art', hue: (c.hue + 50 * (n + 1)) % 360, t })));
    /* 對方設為公開的理想型。沒有公開的條件不放進來 */
    const w = c.wants, say = { gender: ['性別', w.gender], age: ['年齡', `${w.age[0]}–${w.age[1]} 歲`], city: ['居住地', w.city] };
    let k0 = 0; w.nice.forEach(n => { n.id = n.pub === false ? 'closed' : 'w' + k0++; });
    c.card.ideal = w.pub.map(k => ({ id: k, label: say[k][0], value: say[k][1], level: 'must' })).concat(w.nice.filter(n => n.pub !== false).map(n => ({ id: n.id, label: (D.idealSchema.conditions.find(d => d.field === n.field && n.field) || { label: '生活習慣' }).label, value: n.label, level: 'nice' })));
    Object.assign(c.card, NOW[c.id]); delete c.persona; delete c.bio;
  });
  const about = { p1: ['推理', '細心'], p2: ['入戲', '感性'], p3: ['步調慢'], p4: ['慢熟', '好聊'], p6: ['愛討論', '穩重'] };
  D.players.forEach(p => { p.card = { nickname: p.name, avatar: { kind: 'art', hue: p.hue }, bio: p.bio, basics: basics({}), interests: [], genres: p.genres, tags: about[p.id] || [], extras: [], own: true }; });
}
