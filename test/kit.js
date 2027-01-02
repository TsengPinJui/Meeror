/* 測試共用：服務層加假模型與真正的 SQLite，以及一部可以馬上開始玩的劇本。不會被 app 或伺服器載入 */
const Service = require('../js/engine/service.js'), fake = require('./fake-model.js'), openStore = require('../server/store.js');
console.warn = () => {};
const mk = (over, o = {}) => { const model = fake(over), store = openStore(':memory:'), sv = Service.create({ store, model, random: o.random || (() => .5), options: { online: true } }); return { model, store, sv, u: sv.forUser('u1'), v: sv.forUser('u2') }; };
async function script(u, o = {}) {
  const s = await u.create({}), set = (m, d) => u.patch(s.id, m, d); await set('basic', { title: '霧城', theme: '懸疑', look: 'case', tags: ['推理'], summary: '簡介', ...o.basic }); await set('world', { background: '永夜的城市', rules: ['不能發出聲音', '沒有魔法'] });
  await set('story', { opening: '在地鐵站醒來', player_a: '記者', player_b: '警察', goal: '離開城市', stages: ['找到燈', '找到出口'], endings: [{ type: 'success', name: '黎明', condition: '找到出口' }], ...o.story }); await set('interaction', { mode: 'solo', ...o.interaction });
  await u.addCharacter(s.id, { name: '老周', personality: '多疑', goal: '找女兒' }); return (await u.generate(s.id)).id;
}
module.exports = { mk, script };
