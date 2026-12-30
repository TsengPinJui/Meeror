/* =====================================================================
 * 鏡伴 Meeror｜畫面程式（Phase 1 前端原型）
 * 只透過 window.Api 取得資料，不直接讀取模擬資料。
 * ===================================================================== */
{
const API = window.Api;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOGO_MAIN = 'assets/logo_main_512.png', LOGO_FLAT = 'assets/logo_flat_192.png';

/* ---------- 圖示 ---------- */
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  clap: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 9l1.6-4.6L20.4 7 20 9M8.5 5.2l2 3.6M13.6 6l2 3.4"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  twin: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.8 3.5 2.8 3.5 5.7"/>',
  import: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L3.3 14a1.5 1.5 0 0 1 2.4-1.8L8 15"/>'
};
const ic = (n, cls) => `<svg ${cls ? `class="${cls}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
const PRIV = { public: { t: '公開', i: 'eye' }, twin: { t: '僅 Twin 可用', i: 'twin' }, private: { t: '完全私人', i: 'lock' } };
const pv = p => `<span class="pv ${p}">${ic(PRIV[p].i)}${PRIV[p].t}</span>`;

/* ---------- 頭像與人物插圖（不使用照片） ---------- */
function av(name, hue, size = 48, ai) {
  const h = hue || 220, ch = esc(String(name || '?').replace(/^你的 |^我的 /, '').slice(0, 1));
  const inner = ai ? `<g transform="translate(14 14) scale(.83)" fill="none" stroke="#fff" stroke-width="1.6">${IC.twin}</g>`
    : `<text x="24" y="31" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${ch}</text>`;
  return `<div class="av" style="width:${size}px;height:${size}px"><svg viewBox="0 0 48 48"><defs><linearGradient id="a${h}${ai ? 'x' : ''}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${ai ? '#2878F0' : `hsl(${h} 70% 62%)`}"/><stop offset="1" stop-color="${ai ? '#8B5CF6' : `hsl(${h + 40} 65% 45%)`}"/></linearGradient></defs><rect width="48" height="48" fill="url(#a${h}${ai ? 'x' : ''})"/>${inner}</svg></div>`;
}
function portrait(c) {
  const h = c.hue;
  return `<svg viewBox="0 0 400 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="pg${c.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 78%)"/><stop offset="1" stop-color="hsl(${h + 50} 60% 50%)"/></linearGradient></defs>
  <rect width="400" height="330" fill="url(#pg${c.id})"/><circle cx="320" cy="60" r="90" fill="#fff" opacity=".18"/><circle cx="60" cy="280" r="120" fill="#fff" opacity=".1"/>
  <g fill="hsl(${h} 45% 28%)" opacity=".85"><circle cx="200" cy="140" r="56"/><path d="M90 330c0-70 50-112 110-112s110 42 110 112z"/></g>
  <text x="200" y="160" text-anchor="middle" font-size="58" font-weight="900" fill="#fff" opacity=".9">${esc(c.name.slice(0, 1))}</text></svg>`;
}

/* ---------- 狀態 ---------- */
const S = { user: null, persona: null, ideal: null, twin: null, interests: null, scripts: [], chats: [], feed: [], notes: [], cont: [], match: null };
let V = { route: 'auth', authMode: 'login', ptab: 'overview', mtab: 'rec', seen: {}, stab: 'rec', ctab: 'all', htab: 's', q: '', searching: false,
  ob: { step: 0, choice: 'quick', parsed: null, parsing: false, picks: {}, custom: [] }, chat: null, room: null, sum: null, sheet: null, gen: null };
try { const u = JSON.parse(localStorage.getItem('meeror.ui')); if (u) ['ptab', 'mtab', 'stab', 'ctab'].forEach(k => { if (u[k]) V[k] = u[k]; }); } catch (e) {}
const saveUi = () => { try { localStorage.setItem('meeror.ui', JSON.stringify({ ptab: V.ptab, mtab: V.mtab, stab: V.stab, ctab: V.ctab })); } catch (e) {} };

let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
const field = id => (S.persona.fields.find(f => f.id === id) || {});
const scriptById = id => S.scripts.find(s => s.id === id) || {};
const coverUrl = s => s && s.coverAsset ? API.scenes.url(s.coverAsset) : '';
const img = (src, alt) => src ? `<img src="${esc(src)}" alt="${esc(alt || '')}" loading="lazy">` : '';

/* ---------- 版面 ---------- */
const DARK = { auth: 1, persona: 1, scripts: 1, room: 1, summary: 1 };
const NAV = [['home', '首頁', 'home'], ['persona', 'Persona', 'user'], ['match', '配對', 'heart'], ['scripts', '劇本', 'clap'], ['chat', '聊天', 'chat']];
let lastRoute = null;
function render() {
  const view = $('#view'), keep = lastRoute === V.route ? view.scrollTop : 0;
  $('#app').className = DARK[V.route] ? 'dark' : '';
  const fn = VIEWS[V.route] || VIEWS.home;
  view.innerHTML = fn();
  if (lastRoute !== V.route) { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); }
  view.scrollTop = keep; lastRoute = V.route;
  paintStage();
  const showNav = NAV.some(n => n[0] === V.route);
  const nav = $('#nav'); nav.hidden = !showNav;
  if (showNav) nav.innerHTML = NAV.map(([r, t, i]) => `<button data-a="go" data-v="${r}" class="${V.route === r ? 'on' : ''}" aria-label="${t}" ${V.route === r ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`).join('');
  renderSheet(); afterRender();
}
/* 劇本房間的背景放在捲動區外，捲動時背景固定不動；只有場景改變時才換圖 */
function paintStage() {
  const st = $('#stage'), R = V.route === 'room' ? V.room : null;
  if (!R) { if (st.dataset.k) { st.innerHTML = ''; st.dataset.k = ''; st.className = ''; } return; }
  const sc = R.scene, useImg = sc.url && !sc.failed, src = R.simFail ? 'data:image/png;base64,AAAA' : sc.url;
  const k = useImg ? src + '|' + sc.fx : 'neutral';
  if (st.dataset.k === k) return;
  st.dataset.k = k; st.className = 'on';
  st.innerHTML = useImg ? `<img data-bg src="${esc(src)}" alt="" style="filter:${sc.fx}">` : '<div class="neutral"></div>';
}
function afterRender() {
  document.querySelectorAll('img[data-bg]:not([data-l])').forEach(im => { im.dataset.l = 1; im.addEventListener('error', () => { if (V.room) { V.room.scene.failed = true; render(); } }, { once: true }); });
  const m = $('.msgs'); if (m) m.scrollTop = m.scrollHeight;
  if (V.route === 'persona' && V.ptab === 'ideal') paintDual();
}
function go(r) {
  if (V.route === 'room' && r !== 'room' && r !== 'summary') leaveRoom();
  if (V.route === 'chatroom' && r !== 'chatroom') closeChat();
  V.route = r; V.sheet = null; render();
  if (location.hash.slice(1) !== r && NAV.some(n => n[0] === r)) { try { history.replaceState(null, '', '#' + r); } catch (e) {} }
}

/* =====================================================================
 * 各頁面
 * ===================================================================== */
const VIEWS = {};

/* ---------- 註冊／登入 ---------- */
VIEWS.auth = () => {
  const su = V.authMode === 'signup';
  return `<div class="auth">
    <div class="logo"><img src="${LOGO_MAIN}" alt="鏡伴 Meeror 標誌"></div>
    <h1>鏡伴<span>Meeror</span></h1>
    <p class="tag">人格 × 互動 × 劇本<br>讓每一次相遇，都成為一段故事的開始</p>
    <form data-s="auth" class="stack" novalidate>
      ${su ? `<div><label class="f" for="au-name">暱稱</label><input class="inp" id="au-name" name="name" autocomplete="nickname" placeholder="大家怎麼稱呼你" required></div>` : ''}
      <div><label class="f" for="au-email">Email</label><input class="inp" id="au-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required></div>
      <div><label class="f" for="au-pw">密碼</label><input class="inp" id="au-pw" name="password" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="至少 8 個字元" required></div>
      <p class="note" id="au-err" role="alert"></p>
      <button class="btn block" type="submit">${su ? '建立帳號' : '登入'}</button>
    </form>
    <div class="switch">${su ? '已經有帳號了？' : '還沒有帳號？'}<button data-a="authmode">${su ? '登入' : '建立帳號'}</button></div>
    <button class="btn line block" data-a="guest">先以訪客身分逛逛</button>
    <p class="note" style="text-align:center;margin-top:16px;color:#8d97b3">原型階段：帳號與資料只存在這台裝置的瀏覽器，不會送出</p>
  </div>`;
};

/* ---------- Onboarding ---------- */
const OB_Q = [
  ['故事類型', ['奇幻', '科幻', '懸疑推理', '愛情', '青春校園', '恐怖驚悚', '歷史古風', '日常療癒', '喜劇']],
  ['平常喜歡的作品', ['戲劇', '電影', '小說', '遊戲', '動畫', '劇本殺']],
  ['遊玩方式', ['單人沉浸', '雙人共遊', '多人合作', '競爭對抗', '解謎推理', '角色扮演']],
  ['故事氛圍', ['溫馨', '神秘', '緊張刺激', '浪漫', '輕鬆搞笑', '深刻感人']],
  ['希望怎麼和別人一起體驗', ['和朋友', '和新認識的人', '和伴侶', '先一個人就好']]
];
const IMPORT_PROMPT = `請根據我們長期以來的對話，整理一份關於我的「人格摘要」，用繁體中文、條列式回答：
1. 我的基本背景（只寫我曾明確告訴你的）
2. 興趣與喜好
3. 溝通方式與性格特質
4. 價值觀與在意的事
5. 你推測但我沒有明確說過的部分（請標註為推測）
不要包含密碼、證件號碼、住址等敏感資訊。`;
VIEWS.onboard = () => {
  const o = V.ob, steps = `<div class="steps">${[0, 1, 2].map(i => `<i class="${i <= o.step ? 'on' : ''}"></i>`).join('')}</div>`;
  if (o.step === 0) {
    const opts = [['import', 'import', '匯入 Persona', '把你在 ChatGPT、Gemini、Claude 等工具累積的人格摘要帶過來'],
                  ['quick', 'bolt', '快速建立', '回答幾個問題，大約 1–3 分鐘'],
                  ['later', 'clock', '稍後再設定', '先逛逛，之後可以在 Persona 補上']];
    return `<div class="ob">${steps}<h2>先讓鏡伴認識你</h2><p class="mute">Persona 是你的數位人格，用來呈現自己、讓 Twin 回應、以及推薦適合的人與劇本。每一項都可以分別設定誰看得到。</p>
      <div class="stack" style="margin-top:18px">${opts.map(([k, i, t, d]) => `<button class="opt ${o.choice === k ? 'on' : ''}" data-a="obChoice" data-v="${k}" aria-pressed="${o.choice === k}"><span class="ic">${ic(i)}</span><span><b>${t}</b><span class="mute small">${d}</span></span></button>`).join('')}</div>
      <button class="btn block" style="margin-top:22px" data-a="obNext">下一步</button></div>`;
  }
  if (o.step === 1 && o.choice === 'import') {
    const p = o.parsed;
    const bucket = (k, t, on, hint) => `<div class="bucket"><h4>${t}</h4>${p[k].map((x, i) => `<label><input type="checkbox" data-c="obPick" data-v="${k}:${i}" ${on ? 'checked' : ''}> <span>${esc(x)}</span></label>`).join('')}${hint ? `<p class="note">${hint}</p>` : ''}</div>`;
    return `<div class="ob">${steps}<h2>匯入 Persona</h2>
      <p class="mute">1. 複製下面的提示詞，貼到你常用的 AI 工具。<br>2. 把它的回答貼回來，鏡伴會整理成可編輯的資料。</p>
      <div class="row between" style="margin:14px 0 8px"><b>提示詞</b><button class="btn sm ghost" data-a="copyPrompt">${ic('copy')}複製</button></div>
      <pre class="prompt">${esc(IMPORT_PROMPT)}</pre>
      <label class="f" for="ob-paste" style="margin-top:16px">貼上 AI 的回答</label>
      <textarea class="inp" id="ob-paste" placeholder="把整理好的人格摘要貼在這裡"></textarea>
      <p class="note" style="margin-top:6px">原始文字只用來解析，不會被長期保存；只保留你確認過的資料。</p>
      ${p ? `<h3 style="margin-top:18px">解析結果，請確認</h3>
        ${bucket('facts', '已知事實', true)}${bucket('confirmed', '你確認的推論', true)}${bucket('unconfirmed', '尚未確認的推論', false, '勾選才會加入 Persona')}
        <div class="bucket"><h4>未知</h4><p class="note">${p.unknown.map(esc).join('、')}：之後可以在詳細資料補上</p></div>
        <button class="btn block" style="margin-top:16px" data-a="obImportOk">確認加入 Persona</button>`
      : `<button class="btn block" style="margin-top:14px" data-a="obParse" ${o.parsing ? 'disabled' : ''}>${o.parsing ? '解析中…' : '解析'}</button>`}
      <button class="btn line block" style="margin-top:10px" data-a="obSkipPersona">跳過，稍後再匯入</button></div>`;
  }
  if (o.step === 1) {
    const f = id => esc(field(id).value || '');
    return `<div class="ob">${steps}<h2>快速建立</h2><p class="mute">都是自願填寫，之後可以修改，也能逐項設定公開範圍。</p>
      <form data-s="quick" class="stack" style="margin-top:16px">
        <div><label class="f" for="q-gender">性別</label><select class="inp" id="q-gender" name="gender">${field('gender').options.map(x => `<option ${x === field('gender').value ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="row"><div class="grow"><label class="f" for="q-age">年齡</label><input class="inp" id="q-age" name="age" inputmode="numeric" value="${f('age')}"></div>
          <div class="grow"><label class="f" for="q-city">居住地</label><input class="inp" id="q-city" name="city" value="${f('city')}"></div></div>
        <div><label class="f" for="q-int">興趣</label><input class="inp" id="q-int" name="interests" value="${f('interests')}"></div>
        <div><label class="f" for="q-mbti">MBTI（可留空）</label><input class="inp" id="q-mbti" name="mbti" value="${f('mbti')}"></div>
        <div><label class="f" for="q-extra">用一句話介紹自己</label><input class="inp" id="q-extra" name="extra" value="${f('extra')}"></div>
        <button class="btn block" type="submit">建立 Persona</button>
      </form></div>`;
  }
  return `<div class="ob">${steps}<h2>你喜歡什麼樣的故事？</h2><p class="mute">用來推薦第一批劇本與一起玩的人。可複選、自訂，或直接跳過，之後都能改。</p>
    ${OB_Q.map(([q, arr], gi) => `<div class="qgroup"><h3>${q}</h3><div class="chips">${arr.map(x => `<button class="chip ${o.picks[x] ? 'on' : ''}" data-a="obTag" data-v="${esc(x)}" aria-pressed="${!!o.picks[x]}">${esc(x)}</button>`).join('')}${gi === 0 ? o.custom.map(x => `<button class="chip on" data-a="obTag" data-v="${esc(x)}">${esc(x)}</button>`).join('') : ''}</div></div>`).join('')}
    <div class="qgroup"><h3>自訂</h3><form data-s="obCustom" class="row"><input class="inp grow" id="ob-custom" name="t" placeholder="例如：時間旅行、密室逃脫"><button class="btn sm" type="submit">加入</button></form></div>
    <button class="btn block" style="margin-top:22px" data-a="obDone">完成，開始探索</button>
    <button class="btn line block" style="margin-top:10px" data-a="obSkip">跳過</button></div>`;
};

/* ---------- 首頁 ---------- */
VIEWS.home = () => {
  const h = new Date().getHours(), hi = h < 11 ? '早安' : h < 18 ? '午安' : '晚安';
  const feat = S.scripts.find(s => s.featured) || S.scripts[0];
  const ms = (S.match && S.match.results) || [];
  const recS = S.scripts.slice(0, 3), recP = ms.slice(0, 3);
  const quick = [['persona', 'user', 'Persona', '你的人格'], ['ideal', 'heart', '理想型', '想認識的人'], ['match', 'users', '配對', '遇見對的人'], ['scripts', 'clap', '劇本', '一起體驗']];
  return `<div class="brand"><img src="${LOGO_FLAT}" alt=""><b>鏡伴 Meeror</b><button class="ibtn" data-a="sheet" data-v="notes" aria-label="通知">${ic('bell')}</button></div>
  <div class="hello"><h1>${hi}，${esc(S.user.name)}</h1><p class="mute">今天想探索新故事，或認識有趣的人？</p></div>
  <button class="hero" data-a="openScript" data-v="${feat.id}">${img(coverUrl(feat), '')}<span class="in"><span class="badge dark" style="align-self:flex-start">為你推薦｜劇本 × 對象 × 共同體驗</span><h2 style="margin-top:8px">${esc(feat.title)}</h2><span class="small" style="color:#cdd6ee">${esc(feat.genres.join('・'))}・${esc(feat.mode)}・約 ${feat.mins} 分鐘</span></span><span class="playc" aria-hidden="true">${ic('play')}</span></button>
  <div class="quick">${quick.map(([r, i, t, d]) => `<button data-a="${r === 'ideal' ? 'toIdeal' : 'go'}" data-v="${r}"><i class="q-${r}">${ic(i)}</i>${t}<small>${d}</small></button>`).join('')}</div>
  <div class="sec"><h2>今日推薦</h2></div>
  <div style="padding:0 18px"><div class="tabs" role="tablist"><button class="${V.htab === 's' ? 'on' : ''}" data-a="htab" data-v="s">劇本推薦</button><button class="${V.htab === 'p' ? 'on' : ''}" data-a="htab" data-v="p">對象推薦</button></div>
  <div class="stack" style="margin-top:12px">${V.htab === 's' ? recS.map(s => `<button class="sitem" data-a="openScript" data-v="${s.id}"><span class="th">${img(coverUrl(s), '')}</span><span class="grow"><b>${esc(s.title)}</b><span class="mute small">${esc(s.genres.join('・'))}・${esc(s.mode)}</span><br><span class="small" style="color:var(--blue);font-weight:700">符合你的興趣 ${s.match}%</span></span><span class="playc sm" aria-hidden="true">${ic('play')}</span></button>`).join('')
    : recP.length ? recP.map(c => `<button class="sitem" data-a="go" data-v="match">${av(c.name, c.hue, 64)}<span class="grow"><b>${esc(c.name)}・${c.age}</b><span class="mute small">${esc(c.city)}・${esc(c.common.join('、'))}</span><br><span class="small" style="color:var(--blue)">相容度 ${c.score}%</span></span>${ic('chev')}</button>`).join('') : `<p class="empty">目前沒有符合必要條件的人，可以到理想型放寬條件。</p>`}</div></div>
  <div class="sec"><h2>找人一起玩</h2><button data-a="go" data-v="match">更多</button></div>
  <div class="hscroll">${ms.slice(0, 5).map(c => `<div class="pcard">${av(c.name, c.hue, 64)}<b>${esc(c.name)}</b><p class="mute small">也喜歡${esc(c.genres[0])}劇本</p><button class="btn sm ghost" style="margin-top:8px;width:100%" data-a="inviteFrom" data-v="${esc(c.name)}|${c.hue}">邀請一起玩</button></div>`).join('') || '<p class="mute small">完成理想型後會推薦適合的玩伴</p>'}</div>
  ${S.cont.length ? `<div class="sec"><h2>繼續你們的故事</h2></div><div style="padding:0 18px" class="stack">${S.cont.map(c => { const s = scriptById(c.script); return `<button class="sitem" data-a="startRoom" data-v="${s.id}|player"><span class="th">${img(coverUrl(s), '')}</span><span class="grow"><b>${esc(s.title)}</b><span class="mute small">和${esc(c.with)}・第 ${c.progress} / ${c.total} 章</span><span class="prog"><i style="width:${c.progress / c.total * 100}%"></i></span></span>${ic('play')}</button>`; }).join('')}</div>` : ''}
  <div class="sec"><h2>你的動態</h2></div>
  <div style="padding:0 18px">${S.feed.map(f => `<button class="feed" data-a="feed" data-v="${f.action}|${f.script || ''}">${av(f.who, f.hue, 44, f.ai)}<span class="grow"><b>${esc(f.who)}</b> ${f.ai ? '<span class="badge ai">AI Twin</span>' : ''}<br><span class="small">${esc(f.text)}</span><br><span class="mute small">${esc(f.time)}</span></span>${ic('chev')}</button>`).join('')}
  <p class="note" style="margin-top:8px">動態只顯示你和對方都授權分享的內容。</p></div>
  ${mockLine()}`;
};
const mockLine = () => API.isMock ? '<p class="mockline">目前為原型，人物、劇本、配對結果皆為示範資料</p>' : '';

/* ---------- Persona ---------- */
const BODY_R = [[108, 70], [112, 84], [140, 92], [152, 104], [158, 150], [166, 212], [172, 252], [166, 262], [158, 256], [150, 214], [142, 160], [138, 170], [134, 212], [140, 250], [138, 320], [132, 398], [136, 412], [112, 412], [110, 330], [104, 266], [100, 262]];
const BODY_P = 'M' + [...BODY_R, ...BODY_R.slice(0, -1).reverse().map(([x, y]) => [200 - x, y])].map(p => p.join(' ')).join(' L') + 'Z';
function holoBody(g) {
  const c = g === '男' ? ['#7fb2ff', '#2878F0'] : g === '女' ? ['#c9b3ff', '#8B5CF6'] : ['#7fb2ff', '#8B5CF6'];
  let grid = '';
  for (let y = 22; y < 420; y += 11) grid += `<path d="M30 ${y} Q100 ${y + 5} 170 ${y}"/>`;
  for (let x = 66; x <= 134; x += 11) grid += `<path d="M${x} 10 V420"/>`;
  let dots = '', s = 3;
  for (let i = 0; i < 26; i++) { s = (s * 9301 + 49297) % 233280; const x = s % 200; s = (s * 9301 + 49297) % 233280; const y = s % 430; dots += `<circle class="tw" style="animation-delay:${(i % 7) * .35}s" cx="${x}" cy="${y}" r="${i % 3 ? 1.1 : 1.8}" fill="${c[0]}"/>`; }
  return `<svg viewBox="0 0 200 430" role="img" aria-label="全息人體示意，掃描動畫僅為視覺隱喻">
    <defs><linearGradient id="hb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>
    <clipPath id="hc"><path d="${BODY_P}"/><ellipse cx="100" cy="42" rx="20" ry="25"/></clipPath>
    <filter id="hg" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>
    <radialGradient id="hfloor"><stop offset="0" stop-color="${c[1]}" stop-opacity=".7"/><stop offset="1" stop-color="${c[1]}" stop-opacity="0"/></radialGradient></defs>
    <g fill="none" stroke="${c[1]}" opacity=".35"><ellipse cx="100" cy="215" rx="118" ry="210" stroke-width=".8" stroke-dasharray="2 6"/><ellipse cx="100" cy="230" rx="100" ry="26" stroke-width="1" transform="rotate(-12 100 230)"/></g>
    <ellipse cx="100" cy="418" rx="90" ry="16" fill="url(#hfloor)"/>
    <g filter="url(#hg)" opacity=".8"><path d="${BODY_P}" fill="none" stroke="${c[1]}" stroke-width="6"/><ellipse cx="100" cy="42" rx="20" ry="25" fill="none" stroke="${c[1]}" stroke-width="6"/></g>
    <g clip-path="url(#hc)"><rect width="200" height="430" fill="url(#hb)" opacity=".18"/><g stroke="${c[0]}" stroke-width=".6" opacity=".55" fill="none">${grid}</g></g>
    <path d="${BODY_P}" fill="none" stroke="url(#hb)" stroke-width="1.6"/><ellipse cx="100" cy="42" rx="20" ry="25" fill="none" stroke="url(#hb)" stroke-width="1.6"/>
    <path d="M100 70 V262" stroke="${c[0]}" stroke-width=".8" opacity=".6"/>
    <g fill="none" stroke="${c[0]}"><ellipse cx="100" cy="418" rx="70" ry="10" stroke-width="1.4" opacity=".8"/><ellipse cx="100" cy="418" rx="48" ry="6" stroke-width="1" opacity=".6"/></g>
    <g class="scan"><ellipse cx="100" cy="40" rx="86" ry="12" fill="none" stroke="${c[0]}" stroke-width="2" opacity=".9"/><rect x="14" y="38" width="172" height="4" fill="${c[0]}" opacity=".25"/></g>
    ${dots}</svg>`;
}
VIEWS.persona = () => {
  const tabs = [['overview', '概要'], ['detail', '詳細資料'], ['ideal', '理想型'], ['twin', 'Twin 設定']];
  const body = { overview: pOverview, detail: pDetail, ideal: pIdeal, twin: pTwin }[V.ptab]();
  return `<div class="persona"><div class="ptop"><h1>我的 Persona</h1><button class="ibtn" data-a="publicView" aria-label="以他人視角預覽">${ic('eye')}</button><button class="ibtn" data-a="sheet" data-v="settings" aria-label="設定">${ic('gear')}</button></div>
    <div class="ptabs"><div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${V.ptab === k}" class="${V.ptab === k ? 'on' : ''}" data-a="ptab" data-v="${k}">${t}</button>`).join('')}</div></div>
    ${body}<div style="height:24px"></div></div>`;
};
function infoCard(id) {
  const f = field(id); if (!f.id) return '';
  return `<button class="info" data-a="editField" data-v="${f.id}"><b>${esc(f.value || '—')}${f.unit && f.value ? `<small style="font-size:12px"> ${esc(f.unit)}</small>` : ''}</b><span>${esc(f.label)} ${ic(PRIV[f.priv].i)}</span></button>`;
}
function pOverview() {
  const p = S.persona, g = V.gen;
  const stages = ['初始化數位輪廓', '全身掃描', '人格解析', '人格建構', '生成完成'];
  const text = g ? g.text : p.desc;
  return `<div class="holo"><div class="side">${['age', 'height', 'city'].map(infoCard).join('')}</div>
    <div class="body">${holoBody(field('gender').value)}</div>
    <div class="side">${['gender', 'mbti', 'zodiac'].map(infoCard).join('')}</div></div>
    <p class="note" style="text-align:center;padding:0 24px">掃描畫面是人格建構的視覺示意，不使用相機，也不讀取任何身體或生物特徵</p>
    ${g ? `<div class="gen" aria-live="polite"><b>Persona 生成中</b><ol>${stages.map((t, i) => `<li class="${i < g.stage ? 'done' : i === g.stage ? 'now' : ''}"><i></i>${t}</li>`).join('')}</ol></div>` : ''}
    <div class="pdesc card"><div class="row between"><b style="font-size:18px">人格描述</b><span class="row" style="gap:4px">${pv(p.descPriv || 'public')}<button class="ibtn" data-a="editDesc" aria-label="編輯人格描述" ${g ? 'disabled' : ''}>${ic('edit')}</button></span></div>
      <p id="pdesc-t" class="${g && g.typing ? 'caret' : ''}" style="margin-top:6px">${esc(text)}</p>
      <button class="btn ghost sm" style="margin-top:12px" data-a="regen" ${g ? 'disabled' : ''}>${ic('twin')}依目前資料重新生成</button></div>
    <div class="pdesc card"><div class="row between"><b style="font-size:18px">核心特質</b><button class="ibtn" data-a="editTraits" aria-label="編輯核心特質">${ic('edit')}</button></div>
      <div class="tags" style="margin-top:8px">${p.traits.map(t => `<span>#${esc(t)}</span>`).join('')}</div></div>
    <div class="pdesc row" style="gap:10px"><button class="btn ghost grow" data-a="sheet" data-v="import">${ic('import')}匯入 Persona</button><button class="btn ghost grow" data-a="ptab" data-v="detail">完整資料</button></div>`;
}
function pDetail() {
  const groups = ['基本資料', '背景資料'];
  return `<div class="pad"><div class="card"><b>三層隱私權限</b><div class="legend" style="margin-top:8px">
      <div>${pv('public')}<span>其他使用者看得到，Twin 也能使用，但不會超出授權對外說</span></div>
      <div>${pv('twin')}<span>只有你的 Twin 知道，不會對外透露</span></div>
      <div>${pv('private')}<span>其他人和 Twin 都無法讀取</span></div></div>
      <p class="note" style="margin-top:8px">能讓 Twin 知道，不代表允許 Twin 說出去。權限變更後立即生效。</p></div>
    ${groups.map(g => `<div class="sec" style="margin:22px 0 4px"><h2>${g}</h2></div>${S.persona.fields.filter(f => f.group === g).map(f => `<button class="frow" data-a="editField" data-v="${f.id}"><span class="grow"><small>${esc(f.label)}</small><b>${esc(f.value || '未填寫')}${f.unit && f.value ? ' ' + esc(f.unit) : ''}</b></span>${pv(f.priv)}</button>`).join('')}`).join('')}
    <div class="stack" style="margin-top:18px"><button class="btn ghost block" data-a="publicView">${ic('eye')}以他人視角預覽公開 Persona</button><button class="btn ghost block" data-a="sheet" data-v="import">${ic('import')}匯入 Persona</button></div>
    <p class="note" style="margin-top:12px">身高、體型等資料都是自願填寫，可以留空或設為私人。</p></div>`;
}
function pIdeal() {
  const it = S.ideal.items, must = it.filter(i => i.tier === 'must'), nice = it.filter(i => i.tier === 'nice');
  const used = new Set(it.map(i => i.label));
  const ctl = i => {
    if (i.kind === 'select') return `<select class="inp" style="margin-top:8px" data-c="idealVal" data-v="${i.id}" aria-label="${esc(i.label)}">${i.options.map(o => `<option ${o === i.value ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
    if (i.kind === 'range') return `<div class="row between small mute" style="margin-top:6px"><span>年齡</span><b id="agev" style="color:var(--blue)">${i.value[0]} – ${i.value[1]} 歲</b></div>
      <div class="dual"><span class="track"></span><span class="fill" id="agefill"></span><input type="range" min="18" max="60" value="${i.value[0]}" data-i="age" data-v="0" aria-label="最小年齡"><input type="range" min="18" max="60" value="${i.value[1]}" data-i="age" data-v="1" aria-label="最大年齡"></div>`;
    if (i.kind === 'text') return `<input class="inp" style="margin-top:8px" value="${esc(i.value)}" data-c="idealVal" data-v="${i.id}" aria-label="${esc(i.label)}">`;
    return '';
  };
  return `<div class="ideal"><h3 style="font-size:22px">理想型設定</h3><p class="mute small">設定你想認識的對象。必要條件會直接篩選，加分條件只影響推薦順序。</p>
    <p class="small" style="margin-top:8px;color:var(--blue);font-weight:700" id="idealCount">${S.match ? `目前有 ${S.match.results.length} 位符合你的必要條件` : ''}</p>
    <h3>必要條件 Must-have</h3>
    ${must.map(i => `<div class="mitem"><div class="row between"><b>${esc(i.label)}</b><button class="mini ${i.pub ? 'on' : ''}" data-a="idealPub" data-v="${i.id}" aria-pressed="${i.pub}">${i.pub ? '公開' : '不公開'}</button></div>${ctl(i)}
      <div class="acts"><button class="mini" data-a="idealTier" data-v="${i.id}">改為加分條件</button>${i.kind === 'tag' ? `<button class="mini" data-a="idealDel" data-v="${i.id}">移除</button>` : ''}</div></div>`).join('') || '<p class="mute small">沒有必要條件，推薦範圍最廣。</p>'}
    <h3>加分條件 Nice-to-have</h3><p class="mute small" style="margin-bottom:8px">符合越多排越前面，不會直接排除。點星號調整重要程度。</p>
    <div class="nice">${nice.map(i => `<span class="n">${esc(i.label)}<button data-a="idealW" data-v="${i.id}" aria-label="重要程度 ${i.w}">${'★'.repeat(i.w)}</button><button data-a="idealTier" data-v="${i.id}" aria-label="改為必要條件">必要</button><button data-a="idealPub" data-v="${i.id}" aria-label="${i.pub ? '目前公開' : '目前不公開'}">${i.pub ? '公開' : '私'}</button><button data-a="idealDel" data-v="${i.id}" aria-label="移除">${'×'}</button></span>`).join('')}</div>
    <p class="small mute" style="margin:14px 0 6px">新增條件</p>
    <div class="chips">${S.ideal.suggestions.filter(x => !used.has(x)).map(x => `<button class="chip" data-a="idealAdd" data-v="${esc(x)}">${ic('plus')}${esc(x)}</button>`).join('')}</div>
    <form data-s="idealCustom" class="row" style="margin-top:10px"><input class="inp grow" id="ideal-custom" name="t" placeholder="自訂條件，例如：喜歡貓"><button class="btn sm" type="submit">新增</button></form>
    <h3>條件彈性</h3><input type="range" min="0" max="100" value="${S.ideal.strict}" data-c="strict" aria-label="條件嚴格程度"><div class="slider-l"><span>寬鬆，推薦更多人</span><span>嚴格，只看最符合的</span></div>
    <p class="note" style="margin-top:6px">寬鬆時，年齡範圍會自動放寬幾歲、居住地不再硬性篩選，避免篩選過度。</p>
    <button class="btn block" style="margin-top:16px" data-a="go" data-v="match">查看配對結果</button></div>`;
}
function paintDual() {
  const i = S.ideal.items.find(x => x.id === 'age'), fill = $('#agefill'); if (!i || !fill) return;
  const a = (i.value[0] - 18) / 42 * 100, b = (i.value[1] - 18) / 42 * 100;
  fill.style.left = a + '%'; fill.style.width = (b - a) + '%';
}
function pTwin() {
  const t = S.twin, sl = [['proactive', '主動程度', '只在被問時回應', '主動找話題'], ['share', '分享程度', '少說自己', '多分享（在授權內）'], ['humor', '幽默程度', '正經', '愛開玩笑'], ['emotion', '情感表達', '含蓄', '直接']];
  return `<div class="pad stack">
    <div class="card"><div class="row between"><span><b style="font-size:18px">我的 AI Twin</b><br><span class="small mute">${t.revoked ? '授權已撤銷' : t.paused ? '已暫停，不會和任何人互動' : '運作中，只使用你授權的資料'}</span></span>
      <button class="sw ${!t.paused && !t.revoked ? 'on' : ''}" role="switch" aria-checked="${!t.paused && !t.revoked}" aria-label="Twin 運作" data-a="twinToggle" data-v="paused"></button></div>
      <p class="note" style="margin-top:10px">Twin 與別人互動時，一定會標示 AI 身分，不會冒充你，也不會替你做任何承諾。遇到敏感話題或超出授權時，會停下來請你本人回覆。</p></div>
    <div class="card"><b>個性設定</b>${sl.map(([k, t2, l, r]) => `<div style="margin-top:14px"><div class="row between small"><span>${t2}</span><span class="mute">${t[k]}</span></div><input type="range" min="0" max="100" value="${t[k]}" data-c="twinVal" data-v="${k}" aria-label="${t2}"><div class="slider-l"><span>${l}</span><span>${r}</span></div></div>`).join('')}</div>
    <div class="card"><b>私人話題界線</b><p class="note">選中的話題，Twin 一律不談，會請對方直接問你。</p>
      <div class="chips" style="margin-top:10px">${t.allBoundaries.map(x => `<button class="chip ${t.boundaries.includes(x) ? 'on' : ''}" data-a="twinB" data-v="${esc(x)}" aria-pressed="${t.boundaries.includes(x)}">${esc(x)}</button>`).join('')}</div></div>
    <div class="card"><div class="row between"><span><b>允許離線自主互動</b><br><span class="small mute">你不在線上時，Twin 可在授權範圍內和其他 Twin 聊天</span></span><button class="sw ${t.offline ? 'on' : ''}" role="switch" aria-checked="${t.offline}" aria-label="允許離線自主互動" data-a="twinToggle" data-v="offline"></button></div>
      ${t.offline ? `<div class="row" style="margin-top:12px"><div class="grow"><label class="f" for="tw-c">每日次數上限</label><select class="inp" id="tw-c" data-c="twinVal" data-v="dailyCount">${[3, 5, 10, 20].map(n => `<option value="${n}" ${t.dailyCount == n ? 'selected' : ''}>${n} 次</option>`).join('')}</select></div>
        <div class="grow"><label class="f" for="tw-m">每日時間上限</label><select class="inp" id="tw-m" data-c="twinVal" data-v="dailyMinutes">${[15, 30, 60, 120].map(n => `<option value="${n}" ${t.dailyMinutes == n ? 'selected' : ''}>${n} 分鐘</option>`).join('')}</select></div></div>` : ''}</div>
    <div class="stack"><button class="btn ghost block" data-a="twinLog">${ic('clock')}查看 Twin 互動紀錄</button>
      <button class="btn ghost block" data-a="go" data-v="chat">${ic('chat')}和我的 Twin 聊聊</button>
      <button class="btn danger block" data-a="sheet" data-v="revoke">${t.revoked ? '重新授權 Twin' : '撤銷所有 Twin 授權'}</button></div></div>`;
}

/* ---------- 配對 ---------- */
const MTABS = [['rec', '為你推薦'], ['high', '高相容'], ['new', '新加入']];
function matchList() {
  const r = (S.match && S.match.results) || [];
  const l = V.mtab === 'high' ? r.filter(c => c.score >= 80) : V.mtab === 'new' ? r.filter(c => c.isNew) : r;
  return l.filter(c => !V.seen[c.id]);
}
VIEWS.match = () => {
  const l = matchList(), c = l[0], ex = S.match ? S.match.excludedCount : 0;
  return `<div class="top"><h1>配對・遇見</h1><button class="btn sm ghost" data-a="toIdeal">${ic('edit')}修改條件</button></div>
    <p class="mute" style="padding:0 18px">依人格、理想型與興趣，雙向推薦適合認識的人</p>
    <div style="padding:12px 18px 0"><div class="tabs" role="tablist">${MTABS.map(([k, t]) => `<button class="${V.mtab === k ? 'on' : ''}" data-a="mtab" data-v="${k}">${t}</button>`).join('')}</div></div>
    ${c ? `<article class="mcard"><div class="pic">${portrait(c)}<div class="ov"><h2>${esc(c.name)} <span style="font-weight:500;font-size:22px">${c.age}</span></h2><span>${esc(c.city)}・${esc(c.job)}・${esc(c.goal)}</span></div><div class="ring" aria-label="相容度 ${c.score}%"><span><small>相容度</small><b>${c.score}%</b></span></div></div>
      <div class="in"><h3>為什麼推薦</h3><ul class="reasons">${c.reasons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <h3>共同特質</h3><div class="chips">${[...c.common, ...c.hit.slice(0, 2)].map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <p style="margin-top:12px">${esc(c.bio)}</p>
      <p class="note" style="margin-top:10px">相容度依雙方條件與互動偏好估算，只是推薦參考，不代表心理測量或診斷結果。</p></div>
      <div class="acts3"><button data-a="mact" data-v="${c.id}|pass" aria-label="略過">${ic('close')}</button><button data-a="mact" data-v="${c.id}|save" aria-label="收藏">${ic('star')}</button><button class="like" data-a="mact" data-v="${c.id}|like" aria-label="想認識">${ic('heart')}</button></div></article>
      <p class="note" style="text-align:center;margin-top:6px">還有 ${l.length - 1} 位推薦</p>`
    : `<div class="empty"><b>這一頁的推薦都看完了</b><p class="small" style="margin:6px 0 14px">可以換個分類，或調整理想型條件看看更多人。</p><button class="btn ghost" data-a="mreset">重新瀏覽</button></div>`}
    ${ex ? `<p class="note" style="text-align:center;padding:8px 24px">另有 ${ex} 位因雙方必要條件不相容而未列出 <button style="color:var(--blue);min-height:44px" data-a="toIdeal">調整條件</button></p>` : ''}
    ${mockLine()}`;
};

/* ---------- 劇本庫 ---------- */
const STABS = [['rec', '為你推薦'], ['duo', '雙人共遊'], ['multi', '多人合作'], ['solo', '單人'], ['fav', '收藏']];
const STAGES = [['初次認識', '趣味情境、默契猜測，低社交壓力'], ['建立默契', '合作解謎、共同決策、分工挑戰'], ['深度理解', '價值觀情境、人生選擇、多結局'], ['共同創造', '共同創作、長期連載、專屬雙人世界']];
VIEWS.scripts = () => {
  const q = V.q.trim();
  let l = S.scripts.filter(s => V.stab === 'duo' ? s.mode === '雙人' : V.stab === 'multi' ? s.mode === '多人' : V.stab === 'solo' ? s.mode === '單人' : V.stab === 'fav' ? s.fav : true);
  if (V.stab === 'rec') l = l.slice().sort((a, b) => b.match - a.match);
  if (q) l = l.filter(s => (s.title + s.genres.join('') + s.desc).includes(q));
  return `<div class="lib"><div class="top"><h1>劇本庫</h1><button class="ibtn" data-a="searchToggle" aria-label="搜尋劇本">${ic('search')}</button></div>
    ${V.searching ? `<div style="padding:4px 18px 8px"><input class="inp" id="s-q" data-i="q" value="${esc(V.q)}" placeholder="搜尋劇本名稱或類型" aria-label="搜尋劇本"></div>` : ''}
    <div style="padding:6px 18px 12px"><div class="tabs" role="tablist">${STABS.map(([k, t]) => `<button class="${V.stab === k ? 'on' : ''}" data-a="stab" data-v="${k}">${t}</button>`).join('')}</div></div>
    ${l.length ? `<div class="hscroll">${l.map(s => `<div class="cover">${img(coverUrl(s), '')}<button class="fav" data-a="fav" data-v="${s.id}" aria-label="${s.fav ? '取消收藏' : '收藏'}" aria-pressed="${s.fav}" style="color:${s.fav ? '#ff6b8a' : '#fff'}">${ic('heart')}</button>
      <div class="in"><h2>${esc(s.title)}</h2><span class="small" style="color:#cdd6ee">${esc(s.genres.join('・'))}・${esc(s.mode)}${s.players ? ' ' + s.players + ' 人' : ''}・約 ${s.mins} 分鐘</span><p class="small" style="margin:6px 0 12px;color:#dfe5f5">${esc(s.desc)}</p>
      <div class="row"><button class="btn white sm" data-a="openScript" data-v="${s.id}">${ic('play')}開始體驗</button><button class="btn sm" style="background:rgba(255,255,255,.14)" data-a="fav" data-v="${s.id}">${s.fav ? '已收藏' : '＋ 收藏'}</button></div></div></div>`).join('')}</div>`
      : `<p class="empty" style="color:var(--dmute)">${V.stab === 'fav' ? '還沒有收藏的劇本' : '找不到符合的劇本'}</p>`}
    <div class="sec"><h2>依你的興趣推薦</h2></div>
    <div class="hscroll">${S.scripts.slice().sort((a, b) => b.match - a.match).map(s => `<button class="mini-cover" data-a="openScript" data-v="${s.id}"><div class="im">${img(coverUrl(s), '')}</div><b>${esc(s.title)}</b><small>${esc(s.genres.join('・'))}</small></button>`).join('')}</div>
    <div class="sec"><h2>依關係階段</h2></div>
    ${STAGES.map(([t, d]) => `<div class="stage"><b>${t}</b><p class="small mute">${d}</p><div class="chips" style="margin-top:8px">${S.scripts.filter(s => s.stage === t).map(s => `<button class="chip" data-a="openScript" data-v="${s.id}">${esc(s.title)}</button>`).join('') || '<span class="small mute">即將推出</span>'}</div></div>`).join('')}
    ${mockLine()}</div>`;
};

/* ---------- 劇本房間 ---------- */
VIEWS.room = () => {
  const R = V.room; if (!R) return '';
  const s = R.script, node = R.story.nodes[R.node] || {}, pub = R.type === 'public', spec = R.as === 'spectator';
  const sc = R.scene;
  const sceneLabel = sc.failed ? '背景載入失敗，已改用中性背景，劇情照常進行' : !sc.asset ? '場景：找不到合適素材，使用中性背景' : `場景 ${sc.asset.scene_asset_id}・${sc.asset.name}${sc.fallback === 'genre' ? '（同類預設背景）' : ''}`;
  const total = R.total || 0, counts = R.counts || [];
  const voteRows = (node.choices || []).map((c, i) => { const pct = total ? Math.round((counts[i] || 0) / total * 100) : 0; return { c, i, pct }; });
  const choosing = R.phase === 'choose' && !spec, waiting = R.phase === 'wait';
  return `<div class="room"><div class="fg"><div class="rtop"><button class="ibtn" data-a="leaveRoom" aria-label="離開房間">${ic('back')}</button>
     <div class="t"><b>${esc(s.title)}</b><span class="small" style="color:#c3cbe0">${pub ? '公開房間' : '私人房間'}・${spec ? '觀戰中' : '你是' + esc(R.role)}</span></div>
     ${pub ? `<span class="badge dark">${ic('eye')}${R.spectators} 人觀戰</span>` : ''}<button class="ibtn" data-a="sheet" data-v="roomMenu" aria-label="房間選單">${ic('more')}</button></div>
   <span class="scene-tag">${esc(sceneLabel)}</span>
   <div class="bgspace"></div>
   <div class="story" aria-live="polite">${R.log.map(l => `<div class="line ${l.cls}">${l.who ? `<span class="who">${esc(l.who)}</span>` : ''}${esc(l.t)}</div>`).join('')}</div>
   ${R.phase !== 'end' && node.choices ? `<div class="choices">${node.choices.map((c, i) => `<button class="choice ${R.pick === i ? 'on' : ''}" ${choosing ? `data-a="choose" data-v="${i}"` : 'disabled'}><span><em class="key">${'ABCD'[i]}</em>${esc(c.t)}</span></button>`).join('')}
      ${waiting ? `<p class="small" style="color:#c3cbe0;text-align:center">${R.players.length ? '等待其他玩家選擇…' : '等待' + esc(R.partner || '對方') + '選擇…'}</p>` : ''}
      ${spec && R.phase === 'choose' ? '<p class="small" style="color:#c3cbe0;text-align:center">玩家正在討論，你可以在下方投票</p>' : ''}</div>` : ''}
   ${pub && R.phase !== 'end' && node.choices ? `<div class="vote"><div class="row between"><b>觀戰投票</b><span class="small" style="color:#c3cbe0">共 ${total} 票</span></div>
      ${voteRows.map(v => spec ? `<button class="choice ${R.myVote === v.i ? 'on' : ''}" style="margin-top:8px;width:100%" data-a="vote" data-v="${v.i}" ${R.phase !== 'choose' ? 'disabled' : ''}><span class="bar" style="width:${v.pct}%"></span><span>${esc(v.c.t)}<span class="pct">${v.pct}%</span></span></button>`
        : `<div class="vrow"><div class="row between"><span>${esc(v.c.t)}</span><b>${v.pct}%</b></div><div class="b"><i style="width:${v.pct}%"></i></div></div>`).join('')}
      <p class="note" style="margin-top:8px;color:#a9b2c9">只顯示各選項比例與總票數，不顯示誰投了什麼。${spec ? '本回合截止前都可以改票。' : '玩家平票時，參考觀戰投票。'}</p></div>` : ''}
   ${pub && !R.hideComments && R.comments.length ? `<div class="comments" aria-label="觀戰留言">${R.comments.slice(-4).map(c => `<div><b style="color:#a9c4ff">${esc(c.by)}</b> ${esc(c.text)}</div>`).join('')}</div>` : ''}
   ${spec && R.left ? `<div class="vote" style="border-color:rgba(40,120,240,.5)"><b>${esc(R.left.name)}（${esc(R.left.role)}）已離開房間</b><p class="small" style="color:#c3cbe0;margin:4px 0 10px">${R.takeover === 'queued' ? '已送出接替申請，目前排第 1 位，等待房主同意…' : '這個角色開放接替，你可以申請加入成為玩家。'}</p>
      <button class="btn block" data-a="takeover" ${R.takeover ? 'disabled' : ''}>${ic('hand')}${R.takeover === 'queued' ? '等待審核中' : '申請接替角色'}</button></div>` : ''}
   <div class="rfoot">${R.phase === 'end' ? `<button class="btn block" data-a="toSummary">查看結算與共同回憶</button>` : `<p class="note" style="text-align:center;color:#8f99b2">劇本房間不使用 AI Twin，所有選擇都來自真人</p>`}</div>
   </div></div>`;
};

/* ---------- 結算頁 ---------- */
VIEWS.summary = () => {
  const R = V.sum; if (!R) return '';
  const same = R.picks.filter(p => p.others.length && p.others.every(o => o.idx === p.me)).length;
  const duo = R.picks.some(p => p.others.length);
  return `<div class="lib"><div class="rtop" style="padding:10px 8px 0"><button class="ibtn" data-a="go" data-v="scripts" aria-label="返回劇本庫">${ic('back')}</button><b class="grow">${esc(R.script.title)}・結算</b></div>
  <div class="sum"><span class="badge dark">結局</span><h1 style="margin-top:8px">${esc(R.end)}</h1>
   ${duo ? `<p style="margin-top:10px;color:#c3cbe0">這次共做了 ${R.picks.length} 個決定，其中 <b style="color:#fff">${same}</b> 次意見一致。</p>` : ''}
   <div class="sec" style="margin:22px 0 6px"><h2>你們的選擇</h2></div>
   ${R.picks.map((p, i) => `<div style="margin-top:12px"><p class="small" style="color:#9ba4ba">第 ${i + 1} 個決定</p><div class="cmp">
      <div class="${p.others.length && p.others.every(o => o.idx === p.me) ? 'same' : ''}"><span class="small" style="color:#a9c4ff">你</span><br>${esc(p.texts[p.me])}</div>
      ${p.others.slice(0, 1).map(o => `<div class="${o.idx === p.me ? 'same' : ''}"><span class="small" style="color:#c4a8ff">${esc(o.name)}</span><br>${esc(p.texts[o.idx])}</div>`).join('') || '<div><span class="small mute">單人遊玩</span></div>'}</div>
      ${p.rule ? `<p class="note" style="margin-top:4px">${esc(p.rule)}</p>` : ''}</div>`).join('')}
   <div class="sec" style="margin:24px 0 8px"><h2>可以聊聊的問題</h2></div>
   <div class="stack">${(R.story.questions || []).map(q => `<div class="card">${esc(q)}</div>`).join('')}</div>
   <div class="stack" style="margin-top:22px"><button class="btn block" data-a="saveMemory">${ic('star')}收藏這段共同經歷</button>
     ${R.partner ? `<button class="btn ghost block" data-a="inviteFrom" data-v="${esc(R.partner)}|210|chat">${ic('chat')}和${esc(R.partner)}繼續聊</button>` : ''}
     <button class="btn ghost block" data-a="go" data-v="scripts">再玩一本推薦劇本</button></div>
   <p class="note" style="margin-top:14px">遊玩紀錄預設不公開。中途離開不會被當成不喜歡，也可以在 Persona 設定關閉依劇本行為的個人化推薦。</p></div></div>`;
};

/* ---------- 聊天 ---------- */
const CTABS = [['all', '全部'], ['human', '真人對話'], ['twin', 'Twin'], ['group', '群組']];
const isTwin = c => c.type === 'twin-self' || c.type === 'twin-pair';
function chatBadge(c) {
  if (isTwin(c)) return '<span class="badge ai">AI Twin</span>';
  if (c.type === 'group') return `<span class="badge">群組・${c.members} 人</span>`;
  return '<span class="badge ok">真人</span>';
}
VIEWS.chat = () => {
  const l = S.chats.filter(c => V.ctab === 'all' || (V.ctab === 'twin' ? isTwin(c) : c.type === V.ctab));
  return `<div class="top"><h1>聊天</h1><button class="ibtn" data-a="sheet" data-v="newChat" aria-label="分享劇本邀請">${ic('plus')}</button></div>
   <div style="padding:6px 18px 8px"><div class="tabs" role="tablist">${CTABS.map(([k, t]) => `<button class="${V.ctab === k ? 'on' : ''}" data-a="ctab" data-v="${k}">${t}</button>`).join('')}</div></div>
   ${V.ctab === 'twin' ? '<p class="note" style="padding:0 18px 6px">這裡的對話由 AI Twin 進行，雙方都知道對象是 AI。你可以隨時旁觀、補充或接管。</p>' : ''}
   ${l.map(c => `<button class="citem" data-a="openChat" data-v="${c.id}">${av(c.name, c.hue, 52, isTwin(c))}<span class="grow"><b>${esc(c.name)} ${chatBadge(c)}</b><p>${esc(c.preview)}</p></span><span style="text-align:right;flex:none"><span class="small mute">${esc(c.time)}</span><br>${c.unread ? `<span class="dot" style="display:inline-grid;margin-top:4px">${c.unread}</span>` : ''}</span></button>`).join('') || '<p class="empty">這個分類還沒有對話</p>'}
   ${mockLine()}`;
};
const MODES = [['watch', '旁觀'], ['assist', '協作補充'], ['takeover', '真人接管'], ['paused', '暫停 Twin']];
VIEWS.chatroom = () => {
  const C = V.chat; if (!C) return '';
  const c = C.meta, pair = c.type === 'twin-pair', self = c.type === 'twin-self';
  const ph = pair ? { watch: '切換到「協作補充」或「真人接管」才能輸入', assist: '補充給你的 Twin（對方看不到這段）', takeover: '以本人身分傳訊息', paused: 'Twin 已暫停' }[c.mode] : self ? '告訴你的 Twin 一些事' : '輸入訊息';
  const canType = !pair || c.mode === 'assist' || c.mode === 'takeover';
  const bub = m => {
    if (m.kind === 'invite') { const s = scriptById(m.script); return `<div class="inv ${m.me ? 'me' : ''}"><div class="im">${img(coverUrl(s), '')}</div><div class="in">${m.from ? `<span class="small" style="color:#a9c4ff">${esc(m.from)} 分享了劇本</span><br>` : ''}<b>${esc(s.title)}</b><p class="small" style="color:#c3cbe0">${esc((s.genres || []).join('・'))}・${esc(s.mode)}・${m.room === 'public' ? '公開房間，可觀戰' : '私人房間'}</p><button class="btn sm block" style="margin-top:10px" data-a="startRoom" data-v="${s.id}|player">${ic('play')}進入劇本房間</button></div></div>`; }
    if (pair) {
      if (m.who === 'system') return `<div class="bub sys">${esc(m.t)}</div>`;
      if (m.who === 'note') return `<div class="bub note"><span class="from" style="color:#7a5200">你給 Twin 的補充（對方看不到）</span>${esc(m.t)}<small>${esc(m.time)}</small></div>`;
      if (m.who === 'me') return `<div class="bub me"><span class="from" style="color:#dfe9ff">你本人</span>${esc(m.t)}<small>${esc(m.time)}</small></div>`;
      if (m.who === 'partner-human') return `<div class="bub"><span class="from">${esc(c.partner)}本人</span>${esc(m.t)}<small>${esc(m.time)}</small></div>`;
      const mine = m.who === 'mine';
      return `<div class="bub twin" style="${mine ? 'align-self:flex-end' : ''}"><span class="from" style="color:#6b46d6">${mine ? '你的 Twin' : esc(c.partner) + '的 Twin'} <span class="badge ai" style="font-size:10px">AI</span></span>${esc(m.t)}<small>${esc(m.time)}</small></div>`;
    }
    if (self && !m.me) return `<div class="bub twin"><span class="from" style="color:#6b46d6">我的 Twin <span class="badge ai" style="font-size:10px">AI</span></span>${esc(m.t)}<small>${esc(m.time)}</small></div>`;
    return `<div class="bub ${m.me ? 'me' : ''}">${m.from && !m.me ? `<span class="from">${esc(m.from)}</span>` : ''}${esc(m.t)}<small>${esc(m.time)}</small></div>`;
  };
  return `<div class="croom"><div class="chead"><button class="ibtn" data-a="go" data-v="chat" aria-label="返回聊天列表">${ic('back')}</button>${av(c.name, c.hue, 40, isTwin(c))}
    <div class="grow"><b>${esc(c.name)} ${chatBadge(c)}</b><span class="small mute">${pair ? 'AI Twin 自主對話' : self ? '只有你看得到' : c.type === 'group' ? c.members + ' 位成員' : '真人對話'}</span></div>
    ${c.type === 'human' ? `<button class="ibtn" data-a="userSafety" aria-label="檢舉或封鎖使用者">${ic('more')}</button>` : ''}
    <button class="ibtn" data-a="sheet" data-v="shareScript" aria-label="分享劇本">${ic('clap')}</button></div>
   ${pair ? `<div class="banner">${ic('twin')}<span>以下是雙方 AI Twin 的對話，雙方都知道對象是 AI。Twin 不代表本人做任何承諾；遇到敏感或私人話題會停下來請本人處理。</span></div>
     <div class="modebar" role="tablist" aria-label="Twin 模式">${MODES.map(([k, t]) => `<button class="${c.mode === k ? 'on' : ''}" data-a="twinMode" data-v="${k}" aria-pressed="${c.mode === k}">${t}</button>`).join('')}</div>
     ${c.mode === 'takeover' ? '<div class="banner" style="background:#e9f2ff;color:#1f4fa3">你已接管對話，Twin 暫停回覆。對方會看到現在是你本人。</div>' : ''}
     ${c.mode === 'paused' ? '<div class="banner" style="background:#f1f3f7;color:#55627a">Twin 已暫停，這段對話不會再自動進行。</div>' : ''}` : ''}
   ${self ? '<div class="banner">' + ic('twin') + '<span>這是你和自己 AI Twin 的對話。Twin 只會使用你授權的資料，你也可以在 Persona 的 Twin 設定調整。</span></div>' : ''}
   <div class="msgs">${C.msgs.map(bub).join('')}${C.typing ? '<span class="typing">對方正在輸入…</span>' : ''}</div>
   <form class="composer" data-s="send"><button type="button" class="ibtn" data-a="sheet" data-v="shareScript" aria-label="分享劇本邀請">${ic('plus')}</button><input class="inp grow" id="msg-in" name="t" autocomplete="off" placeholder="${ph}" ${canType ? '' : 'disabled'} aria-label="訊息"><button class="ibtn" type="submit" style="color:var(--blue)" aria-label="送出" ${canType ? '' : 'disabled'}>${ic('send')}</button></form></div>`;
};

/* =====================================================================
 * 底部抽屜
 * ===================================================================== */
function renderSheet() {
  const el = $('#sheet'), s = V.sheet;
  if (!s) { el.className = ''; el.innerHTML = ''; el.dataset.k = ''; return; }
  const dk = (DARK[V.route] || s.k === 'script') && s.k !== 'import';
  const body = (SHEETS[s.k] || (() => ''))(s);
  const p = el.querySelector('.panel');
  if (p && el.dataset.k === s.k) { if (p.dataset.h !== body) { const st = p.scrollTop; p.innerHTML = '<div class="grab"></div>' + body; p.dataset.h = body; p.className = 'panel ' + (dk ? 'dk' : ''); p.style.animation = 'none'; p.scrollTop = st; } return; }
  el.className = 'open'; el.dataset.k = s.k;
  el.innerHTML = `<div class="scrim" data-a="closeSheet"></div><div class="panel ${dk ? 'dk' : ''}" role="dialog" aria-modal="true"><div class="grab"></div>${body}</div>`;
  el.querySelector('.panel').dataset.h = body;
}
const SHEETS = {
  notes: () => `<h3>通知</h3>${S.notes.map(n => `<div class="feed">${av('通', 220, 40, n.ai)}<span class="grow">${esc(n.t)}<br><span class="small mute">${esc(n.time)}</span></span></div>`).join('')}<p class="note" style="margin-top:10px">鏡伴不會用倒數或連續登入催促你回覆。</p>`,
  editField: s => {
    const f = field(s.id);
    return `<h3>編輯${esc(f.label)}</h3><form data-s="field" data-v="${f.id}" class="stack">
      ${f.type === 'select' ? `<select class="inp" id="ef-val" name="value">${f.options.map(o => `<option ${o === f.value ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input class="inp" id="ef-val" name="value" value="${esc(f.value)}" placeholder="可以留空">`}
      <div><label class="f">誰可以看到</label><div class="seg" role="radiogroup">${Object.keys(PRIV).map(k => `<button type="button" class="${(s.priv || f.priv) === k ? 'on' : ''}" data-a="setPriv" data-v="${k}" role="radio" aria-checked="${(s.priv || f.priv) === k}">${PRIV[k].t}</button>`).join('')}</div></div>
      ${f.id === 'gender' ? '<p class="note">全息人體的顏色會跟著改變（男性偏藍、女性偏紫），App 主題不會變。</p>' : ''}
      <button class="btn block" type="submit">儲存</button></form>`;
  },
  editDesc: () => `<h3>人格描述</h3><form data-s="desc" class="stack"><textarea class="inp" id="ed-desc" name="desc" style="min-height:160px">${esc(S.persona.desc)}</textarea>
      <div><label class="f">誰可以看到</label><div class="seg">${Object.keys(PRIV).map(k => `<button type="button" class="${(V.sheet.priv || S.persona.descPriv) === k ? 'on' : ''}" data-a="setPriv" data-v="${k}">${PRIV[k].t}</button>`).join('')}</div></div>
      <button class="btn block" type="submit">儲存</button></form>`,
  editTraits: () => `<h3>核心特質</h3><form data-s="traits" class="stack"><label class="f" for="ed-tr">用頓號或逗號分開</label><input class="inp" id="ed-tr" name="t" value="${esc(S.persona.traits.join('、'))}"><button class="btn block" type="submit">儲存</button></form>`,
  publicView: s => `<h3>別人看到的你</h3><p class="note">這是後端依權限過濾後回傳的公開 Persona。「僅 Twin 可用」和「完全私人」的欄位不會出現。</p>
      ${s.data ? `<div class="stack" style="margin-top:12px">${s.data.fields.map(f => `<div class="row between" style="border-bottom:1px solid rgba(128,140,170,.25);padding:8px 0"><span class="mute">${esc(f.label)}</span><b>${esc(f.value)}${f.unit ? ' ' + esc(f.unit) : ''}</b></div>`).join('')}
        ${s.data.desc ? `<p style="margin-top:8px">${esc(s.data.desc)}</p>` : '<p class="note">人格描述未公開</p>'}</div>` : '<p class="note">載入中…</p>'}`,
  import: s => {
    const p = s.parsed;
    return `<h3>匯入 Persona</h3><p class="mute small">複製提示詞到你常用的 AI 工具，再把回答貼回來。</p>
      <div class="row between" style="margin:12px 0 8px"><b>提示詞</b><button class="btn sm ghost" data-a="copyPrompt">${ic('copy')}複製</button></div><pre class="prompt">${esc(IMPORT_PROMPT)}</pre>
      <label class="f" for="im-paste" style="margin-top:12px">貼上回答</label><textarea class="inp" id="im-paste"></textarea>
      <p class="note">原始文字只用來解析，不會被保存。</p>
      ${p ? ['facts', 'confirmed', 'unconfirmed'].map((k, i) => `<div class="bucket"><h4>${['已知事實', '你確認的推論', '尚未確認的推論'][i]}</h4>${p[k].map((x, j) => `<label><input type="checkbox" data-c="obPick" data-v="${k}:${j}" ${i < 2 ? 'checked' : ''}> <span>${esc(x)}</span></label>`).join('')}</div>`).join('') + `<button class="btn block" style="margin-top:12px" data-a="importOk">確認加入</button>`
        : `<button class="btn block" style="margin-top:12px" data-a="importParse" ${s.parsing ? 'disabled' : ''}>${s.parsing ? '解析中…' : '解析'}</button>`}`;
  },
  settings: () => `<h3>設定與資料</h3>
      <div class="row between" style="padding:10px 0"><span><b>依劇本行為個人化推薦</b><br><span class="small mute">用點擊、收藏、選擇等行為調整推薦</span></span><button class="sw ${S.twin.scriptPersonal !== false ? 'on' : ''}" role="switch" aria-checked="${S.twin.scriptPersonal !== false}" aria-label="依劇本行為個人化推薦" data-a="scriptPersonal"></button></div>
      <div class="stack" style="margin-top:8px"><button class="btn ghost block" data-a="exportData">${ic('import')}匯出我的人格資料</button>
      <button class="btn ghost block" data-a="sheet" data-v="safety">封鎖、檢舉與安全</button>
      <button class="btn ghost block" data-a="sheet" data-v="delMem">刪除 AI 記憶</button>
      <button class="btn danger block" data-a="sheet" data-v="delAll">刪除我的所有資料</button>
      <button class="btn line block" data-a="logout">登出</button></div>`,
  exportData: s => `<h3>匯出人格資料</h3><p class="note">以下是你的 Persona、理想型與 Twin 設定。可以複製保存。</p><div class="row" style="margin:10px 0"><button class="btn sm ghost" data-a="copyExport">${ic('copy')}複製</button></div><pre class="prompt" style="max-height:280px;overflow:auto;font-size:12px">${esc(s.json || '')}</pre>`,
  safety: () => `<h3>封鎖、檢舉與安全</h3><div class="stack small"><p>在真人聊天室中可封鎖或檢舉對方。封鎖後，對方會從你的推薦與聊天列表中隱藏。</p><button class="btn ghost block" data-a="blockedList">${ic('lock')}管理已封鎖的使用者</button><p class="note">原型只會在本機記錄封鎖與檢舉，不會通知審核團隊，也不會阻止伺服器端聯絡。正式流程需由後端與營運審核系統接手。</p></div>`,
  userSafety: s => `<h3>${esc(s.name)}・安全選項</h3><p class="small mute">對話中的真人使用者</p><div class="stack" style="margin-top:12px"><button class="btn ghost block" data-a="reportUser">${ic('bell')}檢舉使用者</button>${s.blocked ? `<button class="btn line block" data-a="unblockUser" data-v="${esc(s.userId)}">解除封鎖</button>` : `<button class="btn danger block" data-a="blockAsk">${ic('lock')}封鎖使用者</button>`}</div><p class="note" style="margin-top:10px">這是前端原型操作，紀錄只存在本機。</p>`,
  blockConfirm: s => `<h3>封鎖${esc(s.name)}？</h3><p class="small">封鎖後，對方會從你的聊天列表與配對推薦中隱藏。原型不會通知對方；正式版本需由後端執行封鎖規則。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="blockUser">確認封鎖</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  report: s => `<h3>檢舉${esc(s.name)}</h3><p class="small mute">請選擇最符合的原因。不要在補充欄位填入密碼或其他敏感資料。</p><form data-s="report" class="stack" style="margin-top:12px"><label class="f" for="report-reason">檢舉原因</label><select class="inp" id="report-reason" name="reason" required><option value="">請選擇</option><option>騷擾或霸凌</option><option>不當或暴力內容</option><option>疑似未成年人</option><option>冒充他人或 AI 身分不明</option><option>詐騙或索取個資</option><option>其他</option></select><label class="f" for="report-details">補充說明（選填）</label><textarea class="inp" id="report-details" name="details" maxlength="1000" placeholder="描述發生的事情，最多 1000 字"></textarea><button class="btn block" type="submit">送出檢舉</button><p class="note">原型會把紀錄保存在本機，不會送到審核團隊。</p></form>`,
  blockedList: s => `<h3>已封鎖的使用者</h3>${s.items && s.items.length ? `<div class="stack" style="margin-top:12px">${s.items.map(x => `<div class="row between"><span>${esc(x.name)}</span><button class="mini" data-a="unblockUser" data-v="${esc(x.userId)}">解除封鎖</button></div>`).join('')}</div>` : '<p class="note" style="margin-top:12px">目前沒有封鎖任何人。</p>'}<p class="note" style="margin-top:12px">封鎖清單只存在這台裝置，不會同步到其他裝置。</p>`,
  delMem: () => `<h3>刪除 AI 記憶？</h3><p class="small">Twin 會忘記從對話中學到的內容，你在 Persona 確認過的資料會保留。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="delMem">刪除 AI 記憶</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  delAll: () => `<h3>刪除所有資料？</h3><p class="small">Persona、理想型、Twin 設定與聊天紀錄都會刪除，無法復原。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="delAll">確定刪除</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  revoke: () => S.twin.revoked ? `<h3>重新授權 Twin？</h3><p class="small">Twin 會依照目前的權限設定恢復運作。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="revoke">重新授權</button><button class="btn line block" data-a="closeSheet">取消</button></div>`
    : `<h3>撤銷所有 Twin 授權？</h3><p class="small">Twin 會立刻停止所有對話，也無法再讀取你的 Persona。之後可以重新授權。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="revoke">撤銷授權</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  twinLog: s => `<h3>Twin 互動紀錄</h3>${(s.log || []).map(l => `<div class="card" style="margin-top:10px;box-shadow:none;border:1px solid rgba(128,140,170,.3)"><span class="small mute">${esc(l.time)}・和${esc(l.with)}</span><p style="margin-top:4px">${esc(l.summary)}</p></div>`).join('')}<p class="note" style="margin-top:10px">可以在聊天的 Twin 分類旁觀、補充或接管任何一段對話。</p>`,
  script: s => {
    const sc = scriptById(s.id), dark = 'style="background:rgba(255,255,255,.1);color:#fff"';
    return `<div style="border-radius:16px;overflow:hidden;aspect-ratio:16/9;margin-bottom:12px">${img(coverUrl(sc), '')}</div>
      <h3 style="font-size:26px;margin-bottom:4px">${esc(sc.title)}</h3><p class="small" style="color:#c3cbe0">${esc(sc.genres.join('・'))}・${esc(sc.mode)}${sc.players ? ' ' + sc.players + ' 人' : ''}・約 ${sc.mins} 分鐘・${esc(sc.stage)}</p>
      <p style="margin:10px 0">${esc(sc.desc)}</p>
      <p class="small" style="color:#c3cbe0">${sc.room === 'public' ? '公開房間：其他人可以觀戰與投票' : '私人房間：不開放觀戰'}・劇本房間不使用 AI Twin</p>
      <div class="stack" style="margin-top:14px">
       ${sc.mode === '多人' ? `<button class="btn block" data-a="startRoom" data-v="${sc.id}|player">${ic('play')}加入房間成為玩家</button><button class="btn block" ${dark} data-a="startRoom" data-v="${sc.id}|spectator">${ic('eye')}觀戰</button>`
         : sc.mode === '單人' ? `<button class="btn block" data-a="startRoom" data-v="${sc.id}|player">${ic('play')}開始單人體驗</button>`
         : `<button class="btn block" data-a="startRoom" data-v="${sc.id}|player">${ic('play')}和思妤一起體驗</button><button class="btn block" ${dark} data-a="sheet" data-v="shareScript" data-x="${sc.id}">${ic('send')}邀請其他人</button>`}
       <button class="btn block" ${dark} data-a="fav" data-v="${sc.id}">${sc.fav ? '已收藏' : '＋ 收藏'}</button></div>`;
  },
  shareScript: s => {
    const ppl = S.chats.filter(c => c.type === 'human' || c.type === 'group');
    if (!s.script) return `<h3>分享哪一本劇本？</h3><div class="stack">${S.scripts.map(sc => `<button class="sitem" style="box-shadow:none;border:1px solid rgba(128,140,170,.25);background:transparent;color:inherit" data-a="pickShare" data-v="${sc.id}"><span class="th" style="width:56px;height:56px">${img(coverUrl(sc), '')}</span><span class="grow"><b>${esc(sc.title)}</b><span class="small mute">${esc(sc.mode)}</span></span></button>`).join('')}</div>`;
    return `<h3>邀請誰一起玩《${esc(scriptById(s.script).title)}》？</h3>${V.route === 'chatroom' ? `<button class="btn block" data-a="shareTo" data-v="${V.chat.meta.id}">傳到這個聊天室</button>` : `<div class="stack">${ppl.map(c => `<button class="citem" style="padding:8px 0" data-a="shareTo" data-v="${c.id}">${av(c.name, c.hue, 44)}<span class="grow"><b>${esc(c.name)} ${chatBadge(c)}</b></span>${ic('send')}</button>`).join('')}</div>`}`;
  },
  newChat: () => SHEETS.shareScript({}),
  roomMenu: () => {
    const R = V.room, pub = R.type === 'public';
    return `<h3>房間</h3><p class="small" style="color:#c3cbe0">${pub ? '公開房間：開放觀戰、投票與留言' : '私人房間：只有受邀玩家，不開放觀戰'}。劇本房間不使用 AI Twin。</p>
      ${pub ? `<div class="row between" style="padding:12px 0"><span>遮蔽觀戰留言</span><button class="sw ${R.hideComments ? 'on' : ''}" role="switch" aria-checked="${R.hideComments}" aria-label="遮蔽觀戰留言" data-a="hideComments"></button></div>` : ''}
      <div class="row between" style="padding:12px 0"><span>模擬背景圖片載入失敗<br><span class="small" style="color:#9ba4ba">測試用：劇情與選項仍可正常操作</span></span><button class="sw ${R.simFail ? 'on' : ''}" role="switch" aria-checked="${R.simFail}" aria-label="模擬背景圖片載入失敗" data-a="simFail"></button></div>
      <b style="display:block;margin-top:8px">場景需求與檢索結果</b><p class="note">劇本 AI 輸出的結構化需求，經場景檢索後選出的素材。同房玩家看到相同素材。</p>
      <pre class="prompt" style="font-size:12px;margin-top:8px">${esc(JSON.stringify({ need: R.story.nodes[R.node].scene, result: R.scene.asset ? { scene_asset_id: R.scene.asset.scene_asset_id, source: R.scene.source, fallback: R.scene.fallback, asset_uri: R.scene.asset.asset_uri, usage_rights: R.scene.asset.usage_rights } : { fallback: 'neutral' } }, null, 2))}</pre>
      <button class="btn danger block" style="margin-top:14px" data-a="leaveRoom">離開房間</button>`;
  }
};

/* =====================================================================
 * 動作
 * ===================================================================== */
const A = {};
A.go = r => go(r);
A.closeSheet = () => { V.sheet = null; renderSheet(); };
A.sheet = (k, el) => {
  if (k === 'shareScript') { V.sheet = { k, script: (el && el.dataset.x) || (V.chat ? null : null) }; return renderSheet(); }
  V.sheet = { k }; renderSheet();
};
A.authmode = () => { V.authMode = V.authMode === 'login' ? 'signup' : 'login'; render(); };
A.guest = async () => { const r = await API.auth.signup({ name: '訪客', email: 'guest@local' }); S.user = r.user; await loadAll(); V.ob.step = 0; go('onboard'); };
A.htab = v => { V.htab = v; render(); };
A.toIdeal = () => { V.ptab = 'ideal'; saveUi(); go('persona'); };
A.ptab = v => { V.ptab = v; saveUi(); render(); };
A.mtab = v => { V.mtab = v; saveUi(); render(); };
A.stab = v => { V.stab = v; saveUi(); render(); };
A.ctab = v => { V.ctab = v; saveUi(); render(); };
A.searchToggle = () => { V.searching = !V.searching; if (!V.searching) V.q = ''; render(); const i = $('#s-q'); if (i) i.focus(); };
A.feed = v => { const [a, s] = v.split('|'); if (a === 'invite') A.startRoom(s + '|player'); else if (a === 'twinlog') A.twinLog(); else go('scripts'); };

/* Onboarding */
A.obChoice = v => { V.ob.choice = v; render(); };
A.obNext = () => { if (V.ob.choice === 'later') { V.ob.step = 2; } else V.ob.step = 1; render(); };
A.obSkipPersona = () => { V.ob.step = 2; render(); };
A.copyPrompt = () => copy(IMPORT_PROMPT);
A.obParse = async () => {
  const t = ($('#ob-paste') || {}).value || '';
  if (!t.trim()) return toast('先把 AI 的回答貼上來');
  V.ob.parsing = true; render(); V.ob.parsed = await API.persona.importParse(t); V.ob.parsing = false;
  V.ob.sel = { facts: V.ob.parsed.facts.map(() => true), confirmed: V.ob.parsed.confirmed.map(() => true), unconfirmed: V.ob.parsed.unconfirmed.map(() => false) };
  render();
};
async function mergeImport(parsed, sel) {
  const keep = ['facts', 'confirmed', 'unconfirmed'].flatMap(k => parsed[k].filter((x, i) => sel[k][i]));
  const f = field('extra'); f.value = [f.value, ...keep].filter(Boolean).join('；');
  S.persona = await API.persona.save(S.persona);
  return keep.length;
}
A.obImportOk = async () => { const n = await mergeImport(V.ob.parsed, V.ob.sel); toast('已加入 ' + n + ' 項資料'); V.ob.step = 2; render(); };
A.obTag = v => { V.ob.picks[v] = !V.ob.picks[v]; if (!V.ob.picks[v]) V.ob.custom = V.ob.custom.filter(x => x !== v); render(); };
A.obDone = async () => { await API.interests.save({ picks: Object.keys(V.ob.picks).filter(k => V.ob.picks[k]) }); toast('已依你的喜好整理推薦'); go('home'); };
A.obSkip = async () => { await API.interests.save({ picks: [], skipped: true }); go('home'); };

/* Persona */
A.editField = id => { V.sheet = { k: 'editField', id }; renderSheet(); };
A.setPriv = v => { V.sheet.priv = v; renderSheet(); };
A.editDesc = () => { V.sheet = { k: 'editDesc' }; renderSheet(); };
A.editTraits = () => { V.sheet = { k: 'editTraits' }; renderSheet(); };
A.publicView = async () => { V.sheet = { k: 'publicView' }; renderSheet(); const d = await API.persona.publicView(); if (V.sheet && V.sheet.k === 'publicView') { V.sheet.data = d; renderSheet(); } };
A.regen = async () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  V.gen = { stage: 0, text: '', typing: false }; render();
  const res = API.persona.generate();
  for (let i = 1; i <= 4; i++) { await sleep(reduce ? 50 : 650); V.gen.stage = i; render(); }
  const { desc } = await res; V.gen.typing = true; render();
  for (let i = 0; i <= desc.length; i += reduce ? desc.length : 2) { V.gen.text = desc.slice(0, i); const t = $('#pdesc-t'); if (t) t.textContent = V.gen.text; await sleep(28); }
  V.gen.text = desc; V.gen.stage = 5; render(); await sleep(400);
  S.persona.desc = desc; S.persona = await API.persona.save(S.persona); V.gen = null; render(); toast('Persona 已更新');
};
A.importParse = async () => {
  const t = ($('#im-paste') || {}).value || '';
  if (!t.trim()) return toast('先把 AI 的回答貼上來');
  V.sheet.parsing = true; renderSheet(); V.sheet.parsed = await API.persona.importParse(t);
  V.ob.sel = { facts: V.sheet.parsed.facts.map(() => true), confirmed: V.sheet.parsed.confirmed.map(() => true), unconfirmed: V.sheet.parsed.unconfirmed.map(() => false) };
  renderSheet();
};
A.importOk = async () => { const n = await mergeImport(V.sheet.parsed, V.ob.sel); V.sheet = null; render(); toast('已加入 ' + n + ' 項資料到「性格補充」'); };

/* 理想型 */
const idealItem = id => S.ideal.items.find(i => i.id === id);
let idealT;
async function saveIdeal(rr = true) {
  clearTimeout(idealT);
  idealT = setTimeout(async () => { await API.ideal.save(S.ideal); S.match = await API.match.list(); V.seen = {}; const c = $('#idealCount'); if (c) c.textContent = `目前有 ${S.match.results.length} 位符合你的必要條件`; }, 250);
  if (rr) render();
}
A.idealTier = id => { const i = idealItem(id); i.tier = i.tier === 'must' ? 'nice' : 'must'; if (i.tier === 'nice' && i.kind !== 'tag') i.kind = 'tag'; saveIdeal(); toast(i.tier === 'must' ? '已改為必要條件，不符合的人不會出現在推薦' : '已改為加分條件'); };
A.idealPub = id => { const i = idealItem(id); i.pub = !i.pub; saveIdeal(); };
A.idealW = id => { const i = idealItem(id); i.w = i.w % 3 + 1; saveIdeal(); };
A.idealDel = id => { S.ideal.items = S.ideal.items.filter(i => i.id !== id); saveIdeal(); };
A.idealAdd = v => { S.ideal.items.push({ id: 'n' + Date.now(), label: v, value: '', tier: 'nice', w: 2, pub: true, kind: 'tag' }); saveIdeal(); };

/* Twin */
A.twinToggle = k => { if (k === 'paused') { if (S.twin.revoked) return A.sheet('revoke'); S.twin.paused = !S.twin.paused; } else S.twin[k] = !S.twin[k]; API.twin.save(S.twin); render(); };
A.twinB = v => { const b = S.twin.boundaries; S.twin.boundaries = b.includes(v) ? b.filter(x => x !== v) : [...b, v]; API.twin.save(S.twin); render(); };
A.twinLog = async () => { V.sheet = { k: 'twinLog', log: await API.twin.log() }; renderSheet(); };
A.revoke = async () => { S.twin.revoked = !S.twin.revoked; if (S.twin.revoked) S.twin.paused = true; else S.twin.paused = false; await API.twin.save(S.twin); V.sheet = null; render(); toast(S.twin.revoked ? '已撤銷，Twin 立即停止運作' : '已重新授權'); };
A.scriptPersonal = () => { S.twin.scriptPersonal = S.twin.scriptPersonal === false; API.twin.save(S.twin); renderSheet(); };
A.exportData = async () => { const d = await API.persona.exportData(); V.sheet = { k: 'exportData', json: JSON.stringify(d, null, 2) }; renderSheet(); };
A.copyExport = () => copy(V.sheet.json);
A.delMem = async () => { await API.persona.deleteMemory(); V.sheet = null; renderSheet(); toast('AI 記憶已刪除'); };
A.delAll = async () => { await API.persona.deleteAll(); await API.auth.logout(); S.user = null; V.sheet = null; go('auth'); toast('資料已刪除'); };
A.logout = async () => { await API.auth.logout(); S.user = null; V.sheet = null; go('auth'); };
A.userSafety = async () => {
  if (!V.chat || V.chat.meta.type !== 'human') return;
  const c = V.chat.meta, userId = c.userId || c.id, blocked = (await API.safety.listBlocked()).some(x => x.userId === userId);
  V.sheet = { k: 'userSafety', userId, name: c.name, blocked };
  renderSheet();
};
A.reportUser = () => { if (!V.sheet) return; V.sheet = { k: 'report', userId: V.sheet.userId, name: V.sheet.name }; renderSheet(); };
A.blockAsk = () => { if (!V.sheet) return; V.sheet = { k: 'blockConfirm', userId: V.sheet.userId, name: V.sheet.name }; renderSheet(); };
A.blockUser = async () => {
  if (!V.sheet || !V.sheet.userId) return;
  const target = V.sheet;
  await API.safety.block(target.userId);
  S.chats = await API.chat.list(); S.match = await API.match.list();
  V.sheet = null;
  if (V.route === 'chatroom') go('chat'); else render();
  toast(`已在本機封鎖${target.name}`);
};
A.blockedList = async () => { V.sheet = { k: 'blockedList', items: await API.safety.listBlocked() }; renderSheet(); };
A.unblockUser = async id => {
  await API.safety.unblock(id);
  const items = await API.safety.listBlocked();
  S.chats = await API.chat.list(); S.match = await API.match.list();
  V.sheet = { k: 'blockedList', items }; renderSheet();
  toast('已解除封鎖');
};

/* 配對 */
A.mact = async v => {
  const [id, act] = v.split('|'), c = S.match.results.find(x => x.id === id);
  const r = await API.match.act(id, act);
  V.seen[id] = act; render();
  if (act === 'save') toast('已收藏' + c.name);
  if (act === 'like') {
    if (r.mutual) { V.sheet = { k: 'mutual', c }; renderSheet(); }
    else toast('已送出。對方也想認識你時，會在聊天通知你');
  }
};
SHEETS.mutual = s => `<div style="text-align:center">${av(s.c.name, s.c.hue, 80)}<h3 style="margin-top:12px">你和${esc(s.c.name)}互相想認識</h3><p class="mute small">可以先聊聊，或用一本輕鬆的劇本開場，沒有壓力。</p></div>
  <div class="stack" style="margin-top:16px"><button class="btn block" data-a="inviteFrom" data-v="${esc(s.c.name)}|${s.c.hue}|chat">${ic('chat')}開始聊天</button><button class="btn ghost block" data-a="inviteFrom" data-v="${esc(s.c.name)}|${s.c.hue}">${ic('clap')}邀請一起玩劇本</button></div>`;
A.mreset = () => { V.seen = {}; render(); };

/* 劇本 */
A.openScript = id => { V.sheet = { k: 'script', id }; renderSheet(); };
A.fav = async id => { const s = scriptById(id); s.fav = !s.fav; await API.scripts.fav(id, s.fav); toast(s.fav ? '已收藏《' + s.title + '》' : '已取消收藏'); render(); };
A.pickShare = id => { V.sheet = { k: 'shareScript', script: id }; renderSheet(); };
A.shareTo = async chatId => {
  const sid = V.sheet.script, sc = scriptById(sid);
  await API.chat.send(chatId, { kind: 'invite', script: sid, room: sc.room });
  V.sheet = null; S.chats = await API.chat.list();
  await openChat(chatId); toast('已送出劇本邀請');
};
A.inviteFrom = async v => {
  const [name, hue, mode] = v.split('|');
  const id = await API.chat.openWith(name, +hue); S.chats = await API.chat.list();
  V.sheet = null;
  await openChat(id);
  if (mode !== 'chat') { V.sheet = { k: 'shareScript' }; renderSheet(); }
};

/* 劇本房間 */
A.startRoom = async v => {
  const [id, as] = v.split('|'), sc = scriptById(id);
  V.sheet = null; if (V.route === 'chatroom') closeChat(); if (V.room) leaveRoom();
  const [story, room] = await Promise.all([API.scripts.story(id), API.rooms.join(id, as)]);
  V.room = { id: room.id, script: sc, story, as: room.as, type: room.type, spectators: room.spectators, players: room.players || [],
    role: as === 'spectator' ? '' : (story.roles || {}).me || '玩家', partner: story.partner, log: [], picks: [], phase: 'choose', pick: null,
    counts: [], total: 0, myVote: null, comments: [], hideComments: false, simFail: false, left: null, takeover: null, scene: { url: '', asset: null, fallback: 'neutral', fx: '' } };
  if (story.trial) V.room.log.push({ cls: 'sys', t: '這本目前是試玩版，完整劇情之後由劇本引擎提供。' });
  if (room.type === 'private') V.room.log.push({ cls: 'sys', t: '私人房間・只有受邀玩家' + (story.partner ? '：你和' + story.partner : '') });
  V.room.unsub = API.realtime.subscribe('room:' + room.id, onRoomEvent);
  V.route = 'room'; lastRoute = null;
  await enterNode(story.start);
};
const FX = { '浪漫': 'saturate(1.1)', '緊張': 'contrast(1.1) brightness(.85)', '神秘': 'brightness(.85) saturate(.8)', '溫馨': 'saturate(1.05) brightness(1.05)', '危險': 'contrast(1.15) brightness(.8)' };
async function enterNode(nid) {
  const R = V.room; if (!R) return;
  const node = R.story.nodes[nid]; R.node = nid; R.pick = null; R.myVote = null; R.counts = []; R.total = 0;
  const res = await API.scenes.resolve(node.scene);
  if (!V.room) return;
  R.scene = { asset: res.asset, fallback: res.fallback, source: res.source, url: API.scenes.url(res.asset), failed: false, fx: FX[node.scene.mood] || 'none' };
  const who = w => w === 'host' ? ['host', '主持人'] : w === 'partner' ? ['', R.partner + '・' + ((R.story.roles || {}).partner || '')] : w.startsWith('p:') ? ['', w.slice(2) + '・' + ((R.players.find(p => p.name === w.slice(2)) || {}).role || '玩家')] : ['', ''];
  node.lines.forEach(l => { const [cls, n] = who(l.who); R.log.push({ cls, who: n, t: l.t }); });
  if (node.end) { R.phase = 'end'; R.endTitle = node.end; R.log.push({ cls: 'sys', t: '結局：' + node.end }); }
  else { R.phase = 'choose'; API.rooms.sync(R.id, nid, node.choices.length); }
  render();
}
A.choose = async v => {
  const R = V.room, i = +v, node = R.story.nodes[R.node]; if (R.phase !== 'choose') return;
  R.pick = i; R.phase = 'wait'; render();
  const res = await API.rooms.choose(R.id, R.node, i, node.choices.length);
  if (!V.room || V.room !== R) return;
  R.log.push({ cls: 'me', who: '你・' + R.role, t: node.choices[i].t });
  res.others.forEach(o => R.log.push({ cls: '', who: o.name + '・' + o.role, t: node.choices[o.idx].t }));
  R.log.push({ cls: 'sys', t: res.rule + '：' + node.choices[res.decided].t });
  R.picks.push({ me: i, others: res.others, decided: res.decided, rule: res.rule, texts: node.choices.map(c => c.t) });
  render(); await sleep(900);
  if (V.room === R) enterNode(node.choices[res.decided].next);
};
A.vote = v => { const R = V.room; R.myVote = +v; API.rooms.vote(R.id, R.node, +v); render(); };
function onRoomEvent(e) {
  const R = V.room; if (!R) return;
  if (e.type === 'tally' && e.nodeId === R.node) { R.counts = e.counts; R.total = e.total; }
  else if (e.type === 'comment') { R.comments.push(e); R.comments = R.comments.slice(-20); if (R.hideComments) return; }
  else if (e.type === 'player-left') { R.left = e; R.log.push({ cls: 'sys', t: e.name + '（' + e.role + '）已離開房間，角色開放接替。' }); }
  else if (e.type === 'decided' && e.nodeId === R.node && R.as === 'spectator') {
    const node = R.story.nodes[R.node]; R.log.push({ cls: 'sys', t: e.rule + '：' + node.choices[e.decided].t });
    R.picks.push({ me: e.decided, others: [], decided: e.decided, rule: '觀戰紀錄', texts: node.choices.map(c => c.t) });
    R.phase = 'wait'; setTimeout(() => { if (V.room === R) enterNode(node.choices[e.decided].next); }, 900);
  }
  else if (e.type === 'takeover' && e.status === 'approved') {
    API.rooms.becomePlayer(R.id, e.role); R.as = 'player'; R.role = e.role; R.takeover = null; R.left = null;
    R.players = R.players.filter(p => p.role !== e.role); R.log.push({ cls: 'sys', t: '房主同意了，你已接替「' + e.role + '」，從下一個選擇開始參與。' }); toast('接替成功');
  }
  if (V.route === 'room' && !(V.sheet && V.sheet.k === 'roomMenu')) render();
}
A.takeover = async () => { const R = V.room; const r = await API.rooms.requestTakeover(R.id, R.left.role); R.takeover = r.status; render(); };
A.hideComments = () => { V.room.hideComments = !V.room.hideComments; renderSheet(); };
A.simFail = () => { V.room.simFail = !V.room.simFail; V.room.scene.failed = false; V.sheet = null; render(); };
function leaveRoom() { const R = V.room; if (!R) return; if (R.unsub) R.unsub(); API.rooms.leave(R.id); V.room = null; }
A.leaveRoom = () => { V.sheet = null; go('scripts'); };
A.toSummary = () => {
  const R = V.room; V.sum = { script: R.script, story: R.story, picks: R.picks, end: R.endTitle, partner: R.partner, roomId: R.id };
  leaveRoom(); V.route = 'summary'; render();
};
A.saveMemory = async () => { await API.rooms.saveMemory(V.sum.roomId, { script: V.sum.script.id, end: V.sum.end }); toast('已收藏到共同回憶'); };

/* 聊天 */
async function openChat(id) {
  closeChat();
  const meta = S.chats.find(c => c.id === id); if (!meta) return;
  V.chat = { meta, msgs: await API.chat.messages(id), typing: false };
  V.chat.unsub = API.realtime.subscribe('chat:' + id, e => {
    if (!V.chat || V.chat.meta.id !== id) return;
    if (e.type === 'typing') V.chat.typing = true;
    if (e.type === 'message') { V.chat.typing = false; V.chat.msgs.push(e.msg); }
    if (V.route === 'chatroom') render();
  });
  API.chat.read(id); meta.unread = 0;
  if (meta.type === 'twin-pair' && meta.mode === 'watch') API.chat.twinMode(id, 'watch');
  V.route = 'chatroom'; render();
  const inp = $('#msg-in'); if (inp && !inp.disabled && matchMedia('(min-width:700px)').matches) inp.focus();
}
function closeChat() { if (V.chat && V.chat.unsub) V.chat.unsub(); V.chat = null; }
A.openChat = id => openChat(id);
A.twinMode = async m => { const c = V.chat.meta; c.mode = m; await API.chat.twinMode(c.id, m); render(); toast({ watch: '旁觀中，Twin 繼續對話', assist: '你的補充只會給自己的 Twin', takeover: '已接管，Twin 暫停', paused: 'Twin 已暫停' }[m]); };

/* ---------- 工具 ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
function copy(t) {
  try { navigator.clipboard.writeText(t).then(() => toast('已複製'), () => toast('無法自動複製，請長按文字手動複製')); }
  catch (e) { toast('無法自動複製，請長按文字手動複製'); }
}

/* ---------- 表單送出 ---------- */
const F = {};
F.auth = async (form) => {
  const d = Object.fromEntries(new FormData(form)), err = $('#au-err');
  if (!/^\S+@\S+\.\S+$/.test(d.email || '')) { err.textContent = '請輸入有效的 Email'; return; }
  if ((d.password || '').length < 8) { err.textContent = '密碼至少需要 8 個字元'; return; }
  if (V.authMode === 'signup' && !(d.name || '').trim()) { err.textContent = '請輸入暱稱'; return; }
  const r = V.authMode === 'signup' ? await API.auth.signup({ name: d.name.trim(), email: d.email, password: d.password }) : await API.auth.login({ email: d.email, password: d.password });
  S.user = r.user; await loadAll();
  if (V.authMode === 'signup') { V.ob.step = 0; go('onboard'); } else go('home');
};
F.quick = async (form) => {
  const d = Object.fromEntries(new FormData(form));
  Object.keys(d).forEach(k => { const f = field(k); if (f.id) f.value = String(d[k]).trim(); });
  S.persona = await API.persona.save(S.persona);
  const g = await API.persona.generate(); S.persona.desc = g.desc; S.persona = await API.persona.save(S.persona);
  S.match = await API.match.list(); toast('Persona 已建立，可以隨時修改'); V.ob.step = 2; render();
};
F.obCustom = form => { const v = form.elements.namedItem('t').value.trim(); if (!v) return; V.ob.picks[v] = true; if (!V.ob.custom.includes(v)) V.ob.custom.push(v); render(); };
F.field = async (form) => {
  const f = field(form.dataset.v); f.value = form.querySelector('#ef-val').value.trim(); if (V.sheet.priv) f.priv = V.sheet.priv;
  S.persona = await API.persona.save(S.persona); S.match = await API.match.list(); V.sheet = null; render(); toast('已儲存，權限立即生效');
};
F.desc = async (form) => { S.persona.desc = form.elements.namedItem('desc').value.trim(); if (V.sheet.priv) S.persona.descPriv = V.sheet.priv; S.persona = await API.persona.save(S.persona); V.sheet = null; render(); };
F.traits = async (form) => { S.persona.traits = form.elements.namedItem('t').value.split(/[、,，\s#]+/).map(x => x.trim()).filter(Boolean).slice(0, 12); S.persona = await API.persona.save(S.persona); V.sheet = null; render(); };
F.report = async form => {
  const reason = form.elements.namedItem('reason').value, details = form.elements.namedItem('details').value.trim();
  if (!reason || !V.sheet || !V.sheet.userId) return;
  const result = await API.safety.report(V.sheet.userId, reason, details);
  V.sheet = null; renderSheet();
  toast(API.isMock ? `檢舉已存於本機（${result.receipt}）` : '檢舉已送出');
};
F.idealCustom = form => { const v = form.elements.namedItem('t').value.trim(); if (v) A.idealAdd(v); };
F.send = async (form) => {
  const t = form.elements.namedItem('t').value.trim(); if (!t || !V.chat) return;
  const m = await API.chat.send(V.chat.meta.id, { t });
  if (m) V.chat.msgs.push(m); form.elements.namedItem('t').value = ''; render();
  const inp = $('#msg-in'); if (inp) inp.focus();
};

/* ---------- 輸入與變更 ---------- */
const I = {
  q: el => { V.q = el.value; const pos = el.selectionStart; render(); const n = $('#s-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } },
  age: el => {
    const i = idealItem('age'), k = +el.dataset.v; let v = +el.value;
    if (k === 0) v = Math.min(v, i.value[1] - 1); else v = Math.max(v, i.value[0] + 1);
    i.value[k] = v; el.value = v; $('#agev').textContent = `${i.value[0]} – ${i.value[1]} 歲`; paintDual(); saveIdeal(false);
  }
};
const CH = {
  idealVal: el => { const i = idealItem(el.dataset.v); i.value = el.value; saveIdeal(false); },
  strict: el => { S.ideal.strict = +el.value; saveIdeal(false); },
  twinVal: el => { const k = el.dataset.v; S.twin[k] = +el.value; API.twin.save(S.twin); render(); },
  obPick: el => { const [k, i] = el.dataset.v.split(':'); V.ob.sel[k][+i] = el.checked; }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const f = A[el.dataset.a]; if (!f) return;
  e.preventDefault(); Promise.resolve(f(el.dataset.v, el)).catch(er => { console.error(er); toast('發生錯誤，請再試一次'); });
});
document.addEventListener('submit', e => {
  const f = F[e.target.dataset.s]; if (!f) return;
  e.preventDefault(); Promise.resolve(f(e.target)).catch(er => { console.error(er); toast('發生錯誤，請再試一次'); });
});
document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el && I[el.dataset.i]) I[el.dataset.i](el); });
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && CH[el.dataset.c]) CH[el.dataset.c](el); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && V.sheet) A.closeSheet(); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (S.user && NAV.some(n => n[0] === h) && h !== V.route) go(h); });

/* ---------- 啟動 ---------- */
async function loadAll() {
  const [persona, ideal, twin, interests, scripts, chats, feed, notes, cont, match] = await Promise.all([
    API.persona.get(), API.ideal.get(), API.twin.get(), API.interests.get(), API.scripts.list(), API.chat.list(), API.home.feed(), API.home.notifications(), API.home.continueStories(), API.match.list()]);
  Object.assign(S, { persona, ideal, twin, interests, scripts, chats, feed, notes, cont, match });
}
async function start() {
  try {
    S.user = await API.auth.me();
    if (S.user) {
      await loadAll();
      const h = location.hash.slice(1);
      V.route = S.user.isNew && !S.interests ? 'onboard' : NAV.some(n => n[0] === h) ? h : 'home';
    } else V.route = 'auth';
  } catch (e) { console.error(e); V.route = 'auth'; }
  render();
}
start();
}
