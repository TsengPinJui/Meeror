/* =====================================================================
 * 鏡伴 Meeror｜AI 敘事設定 → 生成參數
 * ---------------------------------------------------------------------
 * 把 ScriptAIConfig 換成兩種東西，每一輪都重新讀取：
 *   1. 數值與規則（字數範圍、角色主動行動的上下限、隨機事件機率…），
 *      由程式擲骰與檢查，不只依賴提示詞。
 *   2. 給模型的寫作指示。
 * 機率與字數是暫定值，都集中在這個檔案，方便調整。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).params = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const LENGTH = { short: [80, 200], standard: [200, 420], long: [420, 800] };
  const PACE = { fast: { events: [1, 3], t: '節奏快速：這一輪就要出現明確的進展或轉折，可以直接跳過移動、等待等過程。' }, balanced: { events: [1, 2], t: '節奏平衡：推進一個主要進展，同時留一點鋪陳。' }, slow: { events: [0, 1], t: '節奏慢速：停留在當下的場景，著重氣氛、對話與心理，不要急著推進重大事件。' } };
  const DETAIL = { plain: '描寫簡潔：只寫必要的動作與資訊，少用形容詞和比喻。', normal: '描寫程度一般：每個場景用一兩個具體細節帶出畫面。', rich: '描寫細膩：寫出聲音、氣味、光線、觸感與角色細微的反應。' };
  const STYLE = { novel: { t: '小說式：以敘述段落為主，對話穿插在敘述之中。', talk: [0, 0.6] }, dialogue: { t: '對話式：以角色對話推動劇情，敘述只作簡短的銜接，至少一半的段落要是角色說話。', talk: [0.4, 1] }, film: { t: '電影式：用現在進行的畫面、鏡頭轉換與聲音來寫，段落短，不寫角色內心的說明。', talk: [0, 0.7] } };
  const FREEDOM = {
    strict: '嚴格依照劇本：依序走向創作者列出的階段目標與重要事件，不新增重要角色、地點或支線。玩家偏離時，用合理的情境把故事帶回來。',
    moderate: '適度自由：以創作者的主線為骨幹，可以加入符合世界觀的小事件與次要角色。',
    high: '高度自由：讓玩家的選擇決定走向，重要事件可以改變順序、改變形式或不發生，但世界規則、角色設定與核心衝突不能改變。' };
  const AUTONOMY = { low: { moves: [0, 0], t: '角色自主性低：角色只回應玩家與眼前的狀況，不主動採取會改變局勢的行動。' }, mid: { moves: [0, 2], t: '角色自主性中：角色在情境適合時，會依自己的目標主動做一件事。' }, high: { moves: [1, 3], t: '角色自主性高：這一輪至少要有一位在場或有動機的角色，依自己的性格與目標主動行動，可以和玩家的期望不同。' } };
  const RANDOM = { low: { event: 0.08, swing: 10 }, mid: { event: 0.25, swing: 25 }, high: { event: 0.5, swing: 45 } };

  function build(ai, ctx) {
    const duo = ctx && ctx.duo, len = LENGTH[ai.length] || LENGTH.standard, st = STYLE[ai.style] || STYLE.novel, pace = PACE[ai.pace] || PACE.balanced, auto = AUTONOMY[ai.autonomy] || AUTONOMY.mid, rnd = RANDOM[ai.randomness] || RANDOM.mid;
    const pov = ai.pov === 'first' ? duo ? '第一人稱：共同的段落以「我們」敘述兩人一起的經歷；寫給某一位玩家的段落以「我」敘述，「我」就是那位玩家扮演的角色，另一位玩家用角色名稱或身分稱呼。不要用「你」。' : '第一人稱：旁白以「我」敘述，「我」就是玩家扮演的角色。不要用「你」或「他」稱呼玩家。'
      : '第三人稱：旁白以角色的名稱、身分或「他們」稱呼玩家扮演的角色，不要用「我」或「你」敘述。';
    const max = duo ? Math.round(len[1] * 1.25) : len[1];   // 雙人要寫兩邊，總篇幅只多一點，等待時間才不會跟著加倍（暫定）
    return {
      setting: { pov: ai.pov, style: ai.style, length: ai.length, pace: ai.pace, detail: ai.detail, freedom: ai.freedom, autonomy: ai.autonomy, randomness: ai.randomness },
      chars: { min: len[0], max }, talk: { min: st.talk[0], max: st.talk[1] }, events: { min: pace.events[0], max: pace.events[1] },
      npc_moves: { min: auto.moves[0], max: auto.moves[1] }, random_event_chance: rnd.event, outcome_swing: rnd.swing,
      directives: [pov, st.t, `文字篇幅：所有段落合計 ${len[0]} 到 ${max} 個中文字${duo ? '，包含共同的段落和兩位玩家各自的段落，兩人各自的份量相近' : ''}。`, pace.t, DETAIL[ai.detail] || DETAIL.normal, FREEDOM[ai.freedom] || FREEDOM.moderate, auto.t]
    };
  }
  /* 每輪由程式擲骰，模型只能照結果寫。score 越高，玩家這次的行動越順利；幅度由隨機性決定 */
  function roll(p, random) {
    const r = random || Math.random, score = Math.round(50 + (r() * 2 - 1) * p.outcome_swing);
    return { event: r() < p.random_event_chance, score, luck: score >= 70 ? '特別順利' : score >= 58 ? '比預期順利' : score > 42 ? '依照行動本身合理的結果' : score > 30 ? '出現一點阻礙或代價' : '遇到明顯的阻礙或意外代價' };
  }
  return { build, roll, LENGTH, RANDOM };
});
