/* 從其他 AI 匯入 Persona：提示詞和欄位一致、讀得懂不同 AI 的回答、敏感內容不進來、每一項都落在對的地方 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const R = require('../js/engine/social.js'), TH = require('../js/engine/themes.js'), I = require('../js/engine/import.js'), PA = require('../js/engine/persona-ai.js'), openStore = require('../server/store.js'), Social = require('../server/social.js');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const me = (vals = {}) => R.cleanPersona({ fields: Object.entries(vals).map(([id, value]) => ({ id, value, priv: R.PERSONA_FIELDS.find(f => f.id === id).priv })) });
const flat = (r, b) => Object.fromEntries(r[b].map(x => [x.label || x.id, x.value])), all = r => I.BUCKETS.flatMap(b => r[b]), val = (p, id) => p.fields.find(f => f.id === id).value;

/* ---------- 提示詞 ---------- */
test('提示詞：選項和 Persona 欄位、故事類型一致，保留不要寫敏感資料的要求，不限定哪一家 AI', () => {
  R.PERSONA_FIELDS.filter(f => f.group === '相處風格').forEach(f => assert.ok(I.PROMPT.includes(`${f.label}（${f.options.filter(Boolean).join('／')}）`), f.label));
  assert.match(read('js/app.js'), /\['喜歡的主題', TH\.LIKE_THEMES\],\s+\['喜歡的標籤', TH\.HOT\]/); assert.deepEqual(I.STORY, TH.LIKE_THEMES.concat(TH.HOT));
  ['密碼', '證件號碼', '地址', '電話', '帳號', '公司名稱', '收入', '健康', '政治與宗教', '感情經歷', '家人'].forEach(w => assert.match(I.PROMPT.split('只寫我本人的事')[1], new RegExp(w))); I.HEADS.forEach(h => assert.ok(I.PROMPT.includes(h)));
  assert.doesNotMatch(I.PROMPT, /GPT|Gemini|Claude|Muse|鏡伴|Meeror/i); assert.doesNotMatch(I.PROMPT, /身高|體重|身材/); assert.ok(I.PROMPT.length < 900);
});
test('畫面上提到其他 AI 都用同一句，不再有只列某幾家的寫法', () => {
  assert.equal(I.AIS, 'GPT、Gemini、Claude、Muse 等 AI'); const files = ['js/app.js', 'js/tour.js', 'js/import-view.js', 'js/hint-view.js', 'js/records.js', 'js/studio.js', 'js/mock/data.js', 'index.html'];
  files.forEach(f => assert.doesNotMatch(read(f).replace(/window\.claude|claude\.\w+|Claude Code/gi, ''), /ChatGPT|Gemini/, f)); ['js/app.js', 'js/tour.js', 'js/import-view.js', 'js/hint-view.js'].forEach(f => assert.match(read(f), /\.AIS\}/, f));
});

/* ---------- 讀得懂不同 AI 的回答 ---------- */
const NEW = `【我說過或確認過的】
- 性別：女
- 年齡：31
- 居住地：台南市
- 學經歷：大學，設計相關，平面設計師
- 興趣：攝影、老電影、手沖咖啡
- 價值觀：重視誠實與守時

【你推測的】
- 外向程度：內向
- 幽默感：喜歡幽默
- 說話習慣：常用短句，偶爾講冷笑話
- 相處期待：希望對方直接說想法，不要猜
- 喜歡的故事類型：懸疑、奇幻、推理

【不清楚的】
- 星座
- MBTI
- 生活習慣`;
function same(r, name) {
  assert.deepEqual(flat(r, 'facts'), { 性別: '女', 年齡: '31', 居住地: '台南市', 學經歷: '大學，設計相關，平面設計師', 興趣: '攝影、老電影、手沖咖啡', 價值觀: '重視誠實與守時' }, name);
  assert.deepEqual(flat(r, 'unconfirmed'), { 外向程度: '內向', 幽默感: '喜歡幽默', 說話習慣: '常用短句，偶爾講冷笑話', 相處期待: '希望對方直接說想法，不要猜', 喜歡的故事類型: '懸疑、魔幻、推理' }, name); assert.deepEqual(r.unknown, ['星座', 'MBTI', '生活習慣'], name); assert.equal(r.dropped, 0);
}
const lines = NEW.split('\n').filter(Boolean), item = l => /^- (.+?)：(.+)$/.exec(l);
const SHAPES = {
  照格式: NEW,
  '粗體、標題和前後客套話': `當然！以下是我整理的資料：\n\n### **【我說過或確認過的】**\n${NEW.split('\n').slice(1).map(l => item(l) ? `- **${item(l)[1]}**：${item(l)[2]}` : /^【/.test(l) ? `\n---\n\n### ${l}` : l).join('\n')}\n\n如果有需要補充的地方，請告訴我！`,
  '星號條列、半形冒號': NEW.replace(/^- /gm, '* ').replace(/：/g, ': '),
  '編號、一二三標題': lines.map((l, i) => /^【/.test(l) ? `${{ 我: '一', 你: '二', 不: '三' }[l[1]]}、${l.slice(1, -1)}` : `${i}. ${l.slice(2)}`).join('\n'),
  '程式碼區塊、Windows 換行': '```markdown\n' + NEW.replace(/\n/g, '\r\n') + '\r\n```',
  '不清楚的寫成一行': NEW.replace(/- 星座\n- MBTI\n- 生活習慣/, '星座、MBTI、生活習慣'),
  '標題後面帶說明': NEW.replace('【我說過或確認過的】', '【我說過或確認過的】我明確告訴過你的，或你問過、我也同意的').replace('【你推測的】', '**你推測的**：'),
  '項目名稱帶著選項': NEW.replace('外向程度：', '外向程度（外向／內外向平衡／內向）：').replace('喜歡的故事類型：', `喜歡的故事類型（可以選幾個：${I.STORY.join('、')}）：`),
  '帶引用標記': NEW.replace('手沖咖啡', '手沖咖啡【12†source】').replace('守時', '守時 [3]'),
  '提示詞和回答一起貼上': I.PROMPT + '\n\n' + NEW
};
Object.entries(SHAPES).forEach(([name, text]) => test('新提示詞的回答：' + name, () => same(I.parse(text), name)));
test('表格和 JSON 也讀得懂，依據欄寫推測的不會變成說過的', () => {
  const t = I.parse('| 項目 | 內容 | 依據 |\n|---|---|---|\n| 性別 | 男 | 說過 |\n| MBTI | INTP | 說過 |\n| 外向程度 | 內外向平衡 | 推測 |\n| 星座 | 未提及 | 不清楚 |'); assert.deepEqual([flat(t, 'facts'), flat(t, 'unconfirmed'), t.unknown], [{ 性別: '男', MBTI: 'INTP' }, { 外向程度: '內外向平衡' }, ['星座']]);
  const j = I.parse('```json\n' + JSON.stringify({ 我說過或確認過的: { 性別: '男', 年齡: 26, 興趣: ['登山', '咖啡'] }, 你推測的: [{ 項目: '外向程度', 內容: '內向' }], 不清楚的: ['星座'] }) + '\n```'); assert.deepEqual([flat(j, 'facts'), flat(j, 'unconfirmed'), j.unknown], [{ 性別: '男', 年齡: '26', 興趣: '登山、咖啡' }, { 外向程度: '內向' }, ['星座']]);
});
test('簡體中文和英文的項目名稱', () => {
  const s = I.parse('一、我说过或确认过的\n1. 性别：男\n2. 年龄：28\n3. 情绪表达：内敛\n二、你推测的\n1. 生活态度：积极上进\n2. 幽默感：喜欢幽默'); assert.deepEqual([flat(s, 'facts'), flat(s, 'unconfirmed')], [{ 性別: '男', 年齡: '28', 情緒表達: '內斂' }, { 生活態度: '積極上進', 幽默感: '喜歡幽默' }]);
  const e = I.parse('**Things you told me**\n- Gender: Male\n- Age: 30\n- Location: Taipei, Taiwan\n- Interests: hiking, board games\n\n**Things I inferred**\n- MBTI: INFJ'); assert.deepEqual([flat(e, 'facts'), flat(e, 'unconfirmed')], [{ 性別: '男', 年齡: '30', 居住地: '台北市', 興趣: 'hiking、board games' }, { MBTI: 'INFJ' }]);
});
test('巢狀條列：下一層的內容歸到上一層的項目', () => {
  const r = I.parse('【我說過或確認過的】\n- 興趣：\n  - 爬山\n  - 看電影\n- 價值觀：\n  - 誠實\n  - 準時\n【你推測的】\n- 溝通方式：委婉體貼'); assert.equal(flat(r, 'facts').興趣, '爬山、看電影'); assert.deepEqual(r.facts.filter(x => x.label === '價值觀').map(x => x.value), ['誠實', '準時']); assert.equal(flat(r, 'unconfirmed').溝通方式, '委婉體貼');
});
test('舊提示詞的回答仍然讀得懂：前四段算說過的，第五段是推測', () => {
  const r = I.parse('# 人格摘要\n\n1. 我的基本背景（只寫我曾明確告訴你的）\n- 住在台北，26 歲\n- 從事軟體開發工作\n- 身高：178 公分\n\n2. 興趣與喜好\n- 登山\n- 科幻小說\n\n3. 溝通方式與性格特質\n- 做決定前會先想清楚\n\n4. 價值觀與在意的事\n- 重視誠實\n\n5. 你推測但我沒有明確說過的部分（推測）\n- 可能偏內向\n- 似乎喜歡有計畫的旅行');
  assert.deepEqual(flat(r, 'facts'), { 年齡: '26', 居住地: '台北市', 背景: '從事軟體開發工作', 身高: '178', 興趣: '登山、科幻小說', 性格: '做決定前會先想清楚', 價值觀: '重視誠實' }); assert.deepEqual(r.unconfirmed.map(x => x.value), ['可能偏內向', '似乎喜歡有計畫的旅行']);
});
test('舊提示詞、用「你」寫成短文：改成本人的角度，推測的句子不會混進說過的', () => {
  const r = I.parse('**1. 基本背景**\n你是一位住在台中的工程師，正在開發一款 App。\n\n**2. 興趣與喜好**\n你喜歡登山、科幻和桌遊。\n\n**3. 溝通方式與性格特質**\n你很重視細節。\n\n**5. 推測（未明確說過）**\n你可能是 INTJ。你或許喜歡獨處。');
  assert.deepEqual(flat(r, 'facts'), { 居住地: '台中市', 背景: '工程師，正在開發一款 App', 興趣: '登山、科幻、桌遊', 性格: '很重視細節' }); assert.deepEqual(r.unconfirmed.map(x => x.value), ['INTJ', '或許喜歡獨處']); assert.ok(!all(r).some(x => /你/.test(x.value)));
});
test('沒有分段的回答一律當成推測，逐項標明說過的才算說過', () => {
  const r = I.parse('根據我們的對話，你是一位 28 歲的設計師，住在台南。你說話溫和，遇到衝突會先想一下再回。'); assert.equal(r.facts.length, 0); assert.ok(r.unconfirmed.length >= 3);
  const t = I.parse('- 性別：男（你說過）\n- 外向程度：內向（推測）\n- 星座：射手座'); assert.deepEqual([flat(t, 'facts'), flat(t, 'unconfirmed')], [{ 性別: '男' }, { 外向程度: '內向', 星座: '射手座' }]);
  assert.deepEqual(flat(I.parse('【我說過或確認過的】\n- 價值觀：可能很重視家庭時間\n- 性別：男'), 'unconfirmed'), { 價值觀: '可能很重視家庭時間' });
});
test('對不到選項時不替本人決定：照抄選項清單、同時兩個、前面有不', () => {
  const r = I.parse('【我說過或確認過的】\n- 性別：女\n- 情緒表達：內斂／適中／外顯\n- 幽默感：不太幽默\n- 外向程度：看場合，熟的人面前很外向，陌生人面前內向\n- 年齡：25 到 30 歲\n- 社交需求：未知'); assert.deepEqual(r.facts.filter(x => x.id !== 'extra').map(x => x.label), ['性別']);
  assert.deepEqual(r.unknown, ['情緒表達', '年齡', '社交需求']); assert.deepEqual(r.facts.filter(x => x.id === 'extra').map(x => x.label), ['幽默感', '外向程度']);
});
test('居住地只留縣市，不收完整地址', () => {
  const city = t => flat(I.parse('【我說過或確認過的】\n- 居住地：' + t), 'facts').居住地; assert.equal(city('新北市板橋區文化路一段 100 號'), '新北市'); assert.equal(city('臺中'), '台中市'); assert.equal(city('Kaohsiung'), '高雄市'); assert.equal(city('新竹縣竹北'), '新竹縣'); assert.equal(city('目前住在東京'), '東京');
});
test('貼錯東西會說明原因：空白、只有提示詞、AI 說沒有記憶、看不懂、太長', () => {
  const no = (t, re) => assert.throws(() => I.parse(t), e => e.user === true && re.test(e.message)); no('  ', /先把/); no(I.PROMPT, /是提示詞/); no('抱歉，我沒有關於你的長期記憶，無法整理這份資料。', /沒有關於你的記憶/); no('哈哈', /讀不出/); no('性別：男\n'.repeat(5000), /太長/); no('【不清楚的】\n性別、年齡', /沒有可以加入/); [null, undefined, 5, {}].forEach(x => { try { I.parse(x); } catch (e) { assert.equal(e.user, true); } });
});

/* ---------- 敏感內容 ---------- */
test('密碼、證件、電話、信箱、地址一律不進來；收入、健康、家人這類保留但要本人自己勾', () => {
  const r = I.parse('【我說過或確認過的】\n- 性別：男\n- 電話：0912-345-678\n- 信箱：a@example.com\n- 密碼：hunter2\n- 備忘：身分證 A123456789\n- 住處：台北市大安區和平東路二段 50 號 3 樓\n- 說話習慣：不喜歡講電話，喜歡文字訊息\n- 收入：月薪 6 萬\n- 生活習慣：最近固定看醫生\n- 價值觀：常陪父母吃飯');
  assert.ok(!/0912|example|hunter2|A1234|和平東路/.test(JSON.stringify(r))); assert.ok(r.dropped >= 4); assert.equal(flat(r, 'facts').說話習慣, '不喜歡講電話，喜歡文字訊息'); assert.deepEqual(r.facts.filter(x => x.soft).map(x => x.label), ['收入', '生活習慣', '價值觀']);
  const v = I.review(r, me(), []); assert.deepEqual(v.facts.filter((x, i) => !v.sel.facts[i]).map(x => x.label), ['收入', '生活習慣', '價值觀']);
});

/* ---------- 確認與寫入 ---------- */
test('預設勾選：說過的勾、推測的不勾、會取代原本內容的不勾，已經有的不再列出', () => {
  const v = I.review(I.parse(NEW), me({ gender: '男', city: '台南', interests: '攝影、登山' }), ['奇幻']); assert.equal(v.had, 1); assert.ok(!all(v).some(x => x.id === 'city')); const g = v.facts.findIndex(x => x.id === 'gender'); assert.equal(v.facts[g].now, '男'); assert.equal(v.sel.facts[g], false);
  assert.deepEqual(v.facts.filter((x, i) => v.sel.facts[i]).map(x => x.id), ['age', 'edu', 'interests', 'extra']); assert.ok(v.sel.unconfirmed.every(x => !x)); assert.equal(I.chosen(v).length, 4);
  const again = I.review(I.parse(NEW), I.apply(me(), all(I.parse(NEW)), []).persona, I.STORY); assert.equal(all(again).length, 0); assert.equal(again.had, 11);
});
test('只寫入勾選的項目，各自放到對的欄位；沒勾的推測不會進 Persona，原本的權限不變', () => {
  const was = me({ interests: '登山', extra: '慢熟，但熟了很能聊。' }); was.fields.find(f => f.id === 'interests').priv = 'private'; const v = I.review(I.parse(NEW), was, ['科幻']); v.sel.unconfirmed = v.unconfirmed.map(x => ['extraversion', 'story'].includes(x.id) || x.label === '說話習慣');
  const out = I.apply(was, I.chosen(v), ['科幻']), p = out.persona; assert.deepEqual(['gender', 'age', 'city', 'interests', 'extraversion', 'humor', 'zodiac'].map(id => val(p, id)), ['女', '31', '台南市', '登山、攝影、老電影、手沖咖啡', '內向', '', '']);
  assert.equal(val(p, 'extra'), '慢熟，但熟了很能聊；價值觀：重視誠實與守時；說話習慣：常用短句，偶爾講冷笑話'); assert.deepEqual(out.picks, ['科幻', '懸疑', '魔幻', '推理']); assert.equal(p.fields.find(f => f.id === 'interests').priv, 'private'); assert.equal(val(was, 'gender'), ''); assert.doesNotThrow(() => R.cleanPersona(p));
  const more = I.apply(p, [{ id: 'extra', label: '價值觀', value: '在意隱私' }], []).persona; assert.match(val(more, 'extra'), /價值觀：重視誠實與守時、在意隱私；說話習慣/);
});
test('放不下的項目會回報，不會悄悄截掉', () => {
  const was = me({ extra: '字'.repeat(480) }), out = I.apply(was, [{ id: 'extra', label: '價值觀', value: '很長的內容'.repeat(6) }, { id: 'extra', label: '', value: '短句' }], []); assert.deepEqual(out.left.map(x => x.label), ['價值觀']); assert.match(val(out.persona, 'extra'), /；短句$/); assert.ok(val(out.persona, 'extra').length <= I.LIMIT.extra); assert.equal(val(R.cleanPersona(out.persona), 'extra'), val(out.persona, 'extra'));
});
test('匯入的相處風格和興趣真的用得到：Twin 讀得到，魔法棒找得到依據', async () => {
  const p = I.apply(me(), all(I.parse(NEW)), []).persona, v = R.twinView(p, R.AUTH0, []); assert.ok(v.know.some(x => x.id === 'humor') && v.know.some(x => x.id === 'extra' && /相處期待/.test(x.value))); assert.ok(v.say.some(x => x.id === 'interests')); assert.equal(I.styleCount(p), 2); assert.equal(I.styleCount(null), 0);
  const schema = { conditions: [{ condition_id: 'humor', condition_type: 'choice', label: '幽默感', options: ['喜歡幽默', '偏好認真', '都可以'], any: '都可以' }] }, ideal = { conditions: [{ condition_id: 'humor', preference_level: 'no_preference', selected_value: '' }] }, ai = { model: { ready: async () => ({ ready: false }) } };
  assert.equal((await PA.composeIdeal(ai, { schema, ideal, persona: p, auth: R.AUTH0 })).items[0].value, '喜歡幽默'); await assert.rejects(PA.composeIdeal(ai, { schema, ideal, persona: me(), auth: R.AUTH0 }), e => e.message === PA.NO_BASIS);
});

/* ---------- 伺服器與模擬後端 ---------- */
test('伺服器：解析只回傳項目，不存任何東西；勾選後存進去的內容不外流', async () => {
  const store = openStore(':memory:'); store.users.add('a', 'h'); const { api } = Social.create({ store, model: { ready: async () => ({ ready: false }) } }); assert.ok(Social.ROUTES.some(r => r.join() === 'POST,/persona/import/parse,importParse'));
  const r = await api.importParse('a', { text: NEW }); same(r, '伺服器'); assert.equal((await store.find('persona_fields', { user_id: 'a' })).length, 0); await assert.rejects(api.importParse('a', {}), /先把/);
  const v = I.review(r, await api.persona('a'), []); await api.savePersona('a', I.apply(await api.persona('a'), I.chosen(v), []).persona); assert.equal(val(await api.persona('a'), 'age'), '31'); assert.ok(!/誠實/.test(JSON.stringify([await api.personaPublic('a'), await api.profileOf('a', 'a')])));
});
test('模擬後端和伺服器讀出來的結果相同，貼上的原文不會留在裝置上', async () => {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: (f, ms) => { const t = setTimeout(f, Math.min(ms, 5)); t.unref && ms > 500 && !/importParse/.test(f) ? 0 : 0; return t; }, clearTimeout, setInterval: () => 0, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const c = vm.createContext(win); [...read('index.html').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(read(m[1]), c, { filename: m[1] }));
  await win.Api.auth.signup({ name: '阿曾', email: 'a@example.com' }); const r = JSON.parse(JSON.stringify(await win.Api.persona.importParse(NEW + '\n- 暗號：只出現在原文裡的字'))); assert.deepEqual(flat(r, 'facts'), flat(I.parse(NEW), 'facts')); assert.ok(!/只出現在原文|平面設計師/.test(JSON.stringify(ls)));
});
