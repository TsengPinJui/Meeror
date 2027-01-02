/* 測試專用的假模型：依提示詞的要求回傳固定內容，用來檢查引擎的邏輯。不會被 app 或伺服器載入。 */
const cn = (n, ch = '霧') => ch.repeat(n);
module.exports = function fake(over = {}) {
  const calls = [];
  const round = p => {
    const rules = [...p.matchAll(/^\[(\d+)\] /gm)].map(m => +m[1]), len = /合計 (\d+) 到 (\d+) 個/.exec(p), first = /第一人稱：/.test(p), ev = /程式擲出的意外事件：有/.test(p), mv = /角色主動行動 (\d+) 到 (\d+) 件/.exec(p), name = (/^「(.+?)」/m.exec(p) || [])[1], alive = name && !new RegExp(name + '：已').test(p);
    const talk = /對話式：/.test(p) && alive, n = Math.round((+len[1] + +len[2]) / 2), beats = [{ who: 'narrator', text: (first ? '我們' : '他們') + cn(talk ? n / 2 : n) }]; if (talk) beats.push({ who: name, text: cn(n / 2, '話') });
    const duo = /^兩位玩家在同一個世界/m.test(p), one = /只有(第[一二]位玩家)做選擇/.exec(p), side = (k, who) => ({ place: k + '區', beats: [{ who: 'narrator', text: (first ? '我' : '那人') + '在' + k + '區看見一扇門。' }].concat(talk ? [{ who: name, text: '小心' }] : []), facing: k + '區的門鎖著', choices: one && one[1] !== who ? [] : [k + '往左走', k + '往右走', k + '停下來聽'], safe: 3 });
    return { ...(duo ? { ...(/^"auto":/m.test(p) ? { auto: '跟在後面照看燈火' } : {}), sides: { a: side('東', '第一位玩家'), b: { ...side('西', '第二位玩家'), scene: null } } } : {}), rule_check: rules.map(r => ({ rule: r, ok: true })), beats, npc_moves: +mv[1] && alive ? [{ name, action: '主動靠近', motive: '目標' }] : [], new_characters: [], random_event: ev ? '遠方傳來爆炸聲' : '', events: [{ summary: '玩家往前走了一步', importance: 2, people: [] }],
      state: { place: '地鐵站', time: '夜晚', situation: '眼前有兩條路', facts: [{ key: '燈', value: '熄滅' }], characters: [], quests: [], endings: [] }, ending: { reached: false }, scene: { category: '城市', time_of_day: '夜晚', mood: '緊張' }, choices: ['往左走', '往右走', '停下來聽'], summary: /summary 要把/.test(p) ? '他們一路走到地鐵站。' : '' };
  };
  return { calls, set: o => { over = o; }, async ready() { return { ready: over.ready !== false, provider: '測試用' }; },
    async complete({ system, prompt: p }) {
      calls.push(p); if (over.fail) throw over.fail(); if (over.raw) return over.raw(p, calls.length); let v;
      if (/訪談一位創作者/.test(system)) v = over.turn ? over.turn(p) : { updates: [], guesses: [], reply: '好', question: null };
      else if (/故事主持人/.test(system)) { v = round(p); if (over.round) v = over.round(v, p) || v; }
      else if (/準備資料/.test(system)) v = { intro: '一段給玩家看的介紹文字，故事即將開始。', tone: '壓抑而溫柔的基調，慢慢推進。', agendas: [...p.matchAll(/角色「(.+?)」/g)].map(m => ({ name: m[1], agenda: '先觀察玩家' })), seeds: ['停電'], issues: [] };
      else if (/新角色/.test(p)) v = { character: { name: '林醫師', identity: '醫生', goal: '救人' }, reason: '適合' };
      else v = { items: [...p.matchAll(/^((?:basic|world|story|ai|interaction|characters)\.\S+?)（/gm)].map(m => m[1]).map(k => ({ path: k, reason: '一致', value: /keywords|rules|limits|stages|events/.test(k) ? ['一項內容'] : /endings/.test(k) ? [{ type: 'success', name: '黎明', condition: '找到出口' }] : /basic\.theme/.test(k) ? '科幻' : /basic\.tags/.test(k) ? ['宇宙', '科技'] : /ai\.pov/.test(k) ? 'first' : /ai\.style/.test(k) ? 'film' : /ai\.pace/.test(k) ? 'slow' : /ai\.detail/.test(k) ? 'rich' : /death|betrayal|leave/.test(k) ? 'yes' : '建議內容' })) };
      return '```json\n' + JSON.stringify(v) + '\n```';
    } };
};
