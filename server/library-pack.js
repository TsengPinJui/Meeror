/* =====================================================================
 * 鏡伴 Meeror｜素材庫搬家：匯出成一個資料夾、匯入到別的地方、核對有沒有漏
 * ---------------------------------------------------------------------
 *   npm run library -- export <資料夾> [--from local|firebase]
 *   npm run library -- import <資料夾> [--to local|firebase] [--replace]
 *   npm run library -- check  <資料夾> [--in local|firebase]
 *   npm run library -- sync    App 更新後，把新增或換過的內建素材補上去
 *   npm run library -- reload  直接在 Firebase 網頁上改過資料後，請伺服器重讀
 * 沒有寫 --from、--to、--in 時，照伺服器現在的設定（LIBRARY_DB、LIBRARY_FILES）。完整步驟在 server/firebase/README.md。
 *
 * 素材包是一般的資料夾：manifest.json（清單與每個檔案的 SHA-256）、tables/（每張表一個檔案，一行一筆）、files/（圖片、影片、音樂）。
 * 素材編號不變，所以劇本和故事裡記的編號（SC001、MU001）搬家後照樣找得到。素材包裡沒有金鑰、劇本、故事、聊天，也沒有作者上傳的封面。
 * ===================================================================== */
const fs = require('node:fs/promises'), { existsSync } = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const LIB = require('./library.js'), openStore = require('./store.js'), openFiles = require('./files.js'), SCENES = require('../js/engine/scenes.js'), MUSIC = require('../js/engine/music.js'), { md5 } = require('./cloud/storage.js');
const ROOT = path.join(__dirname, '..'), FORMAT = 'meeror-library', VERSION = 1, sha = b => createHash('sha256').update(b).digest('hex'), stop = m => { throw Object.assign(new Error(m), { plain: true }); };
const each = async (l, fn, n = 6) => { let i = 0; await Promise.all(Array.from({ length: Math.min(n, l.length) }, async () => { while (i < l.length) await fn(l[i++]); })); };
const keyOf = uri => uri.startsWith('file:') ? uri.slice(5) : LIB.builtinKey(uri), kindOf = k => /\.mp3$/.test(k) ? '音樂' : /\.(mp4|webm)$/.test(k) ? '影片' : '圖片';

/* 打開一個放素材庫的地方。at 是 local、firebase，或不寫（照設定） */
function place(env, at, o = {}) {
  const e = at ? { ...env, LIBRARY_DB: at, LIBRARY_FILES: at } : env, store = LIB.open(o.local || openStore(e.DB_FILE || 'meeror.db'), e, o), files = openFiles(e, store, o), scenes = SCENES.create({ store, files }), music = MUSIC.create({ scenes });
  return { store, files, name: `${store.library ? store.library.name : 'SQLite（' + (e.DB_FILE || 'meeror.db') + '）'}＋${files.bucket ? files.bucket.name : '資料夾（' + (e.SCENE_DIR || 'scene-files') + '）'}`, ready: () => music.core.init() };   // ready：補上內建的素材，並把舊資料轉成現在的格式
}
const readAll = async store => Object.fromEntries(await Promise.all(LIB.NAMES.map(async t => [t, await store.find(t, {})])));
/* 這份資料用到的全部檔案：檔名 → { uri, must }。已刪除的素材如果沒有任何故事用過，檔案本來就刪掉了，不算漏 */
function filesOf(rows) {
  const out = new Map(), add = (key, uri, must) => out.set(key, { uri, must: must || (out.get(key) || {}).must || false });
  LIB.NAMES.forEach(t => rows[t].forEach(r => { if (/_files$/.test(t) && t !== 'builtin_files') add(r.id, 'file:' + r.id, true); LIB.urisOf(r).forEach(uri => { const k = keyOf(uri); if (k) add(k, uri, r.status !== 'deleted'); else if (!/^https?:/.test(uri)) stop(`${r.id} 的檔案路徑看不懂：${uri}`); }); })); return out;
}
/* 從一個地方讀出一個檔案。內建素材還沒搬過時，從程式的 assets/ 讀 */
async function readFile(p, key, uri, moved) { if (uri.startsWith('file:') || moved) { const f = await p.files.get(key); return f && f.bytes; } return fs.readFile(path.join(ROOT, uri)).catch(e => { if (e.code === 'ENOENT') return null; throw e; }); }

async function pack(p, dir, log = () => {}) {
  if (existsSync(dir) && (await fs.readdir(dir)).length) stop('這個資料夾已經有東西了，請換一個新的資料夾：' + dir); await p.ready();
  const rows = await readAll(p.store), at = new Date().toISOString(), moved = new Map(rows.builtin_files.map(r => [r.id, r])), list = [], missing = [], known = new Map([...rows.scene_files, ...rows.music_files, ...rows.builtin_files].map(r => [r.id, r.hash])); await fs.mkdir(path.join(dir, 'tables'), { recursive: true }); await fs.mkdir(path.join(dir, 'files'));
  await each([...filesOf(rows)], async ([key, { uri, must }]) => {
    const b = await readFile(p, key, uri, moved.has(key)); if (!b) { if (must) missing.push(key); return; } const hash = sha(b); if (known.get(key) && known.get(key) !== hash) { missing.push(key + '（內容和登記的不同）'); return; }
    await fs.writeFile(path.join(dir, 'files', key), b); list.push({ key, bytes: b.length, sha256: hash }); if (!uri.startsWith('file:') && !moved.has(key)) moved.set(key, { id: key, uri, mime: LIB.TYPES[key.split('.').pop()], bytes: b.length, hash, created_at: at });
  });
  rows.builtin_files = [...moved.values()].sort((a, b) => a.id < b.id ? -1 : 1); list.sort((a, b) => a.key < b.key ? -1 : 1); missing.sort();
  for (const t of LIB.NAMES) await fs.writeFile(path.join(dir, 'tables', t + '.jsonl'), rows[t].map(r => JSON.stringify(r) + '\n').join(''));
  const m = { format: FORMAT, version: VERSION, made_at: at, from: p.name, tables: Object.fromEntries(LIB.NAMES.map(t => [t, rows[t].length])), files: list, missing };
  await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify(m, null, 1)); log(`從 ${p.name} 匯出到 ${dir}`); summary(rows, list).forEach(l => log(l)); return m;   // manifest 最後才寫，沒有它就是還沒匯出完
}
function summary(rows, list) {
  const live = rows.scene_assets.filter(a => a.status !== 'deleted'), tunes = rows.music_assets.filter(a => a.status !== 'deleted'), all = live.concat(tunes), n = k => list.filter(f => kindOf(f.key) === k), mb = l => (l.reduce((s, f) => s + f.bytes, 0) / 1048576).toFixed(1) + ' MB';
  return [`  場景 ${live.length} 個、音樂 ${tunes.length} 首（啟用 ${all.filter(a => a.status === 'active').length}，授權已確認 ${all.filter(a => a.rights_status === 'confirmed').length}）`, `  分類 ${rows.scene_categories.length} 個、標籤 ${rows.scene_tags.length} 個、有通用音樂的主題 ${rows.music_themes.length} 個`, `  檔案：${['圖片', '影片', '音樂'].map(k => `${k} ${n(k).length} 個（${mb(n(k))}）`).join('、')}`];
}

/* 讀素材包，先確認它自己是完整的 */
async function load(dir) {
  const m = JSON.parse(await fs.readFile(path.join(dir, 'manifest.json'), 'utf8').catch(() => stop('找不到素材包，或匯出沒有完成：' + dir))); if (m.format !== FORMAT || m.version !== VERSION) stop('這個素材包的版本不能用，請用現在的程式重新匯出'); const rows = {};
  for (const t of LIB.NAMES) { rows[t] = (await fs.readFile(path.join(dir, 'tables', t + '.jsonl'), 'utf8').catch(() => stop('素材包少了 ' + t))).split('\n').filter(Boolean).map(l => LIB.tidy(t, JSON.parse(l))); if (rows[t].length !== m.tables[t]) stop(`素材包的 ${t} 筆數不對`); }
  const read = async key => fs.readFile(path.join(dir, 'files', path.basename(key))), sums = new Map(); await each(m.files, async f => { const b = await read(f.key).catch(() => stop('素材包少了檔案 ' + f.key)); if (sha(b) !== f.sha256) stop('素材包的檔案壞了：' + f.key); sums.set(f.key, { bytes: b.length, md5: md5(b) }); });
  return { m, rows, read, sums };
}
/* 兩邊的資料差在哪裡 */
function diff(want, have) { const d = { lost: [], more: [], changed: [] }; LIB.NAMES.forEach(t => { const h = new Map(have[t].map(r => [r.id, r])), w = new Set(want[t].map(r => r.id)); want[t].forEach(r => { if (!h.has(r.id)) d.lost.push(t + '/' + r.id); else if (!LIB.equal(t, r, h.get(r.id))) d.changed.push(t + '/' + r.id); }); h.forEach((r, id) => { if (!w.has(id)) d.more.push(t + '/' + id); }); }); return d; }
/* 目的地現在有的檔案：檔名 → { bytes, md5 }。直接看雲端，不看伺服器的暫存 */
const shelf = async (p, keys) => { if (p.files.bucket) return p.files.bucket.list(); const out = new Map(); await each(keys, async k => { const b = await p.files.near(k); if (b) out.set(k, { bytes: b.length, md5: md5(b) }); }); return out; };
const sameFile = (a, b) => !!a && !!b && a.bytes === b.bytes && a.md5 === b.md5;

async function unpack(p, dir, { replace = false, log = () => {} } = {}) {
  const k = await load(dir), head = p.store.library && await p.store.library.head(), half = !!(head && head.moving), empty = !!p.store.library && !head, have = half || empty ? null : await readAll(p.store), d = have && diff(k.rows, have), filled = have && LIB.NAMES.some(t => have[t].length); log(`從 ${dir} 匯入到 ${p.name}`);
  if (filled && !replace && (d.lost.length || d.more.length || d.changed.length)) stop(`那裡已經有素材庫了，而且內容不同（素材包多 ${d.lost.length} 筆、那裡多 ${d.more.length} 筆、不一樣的 ${d.changed.length} 筆）。\n確定要用素材包蓋掉那裡的資料，再加上 --replace 執行一次。`);
  const there = await shelf(p, [...k.sums.keys()]), todo = k.m.files.filter(f => !sameFile(k.sums.get(f.key), there.get(f.key))); let n = 0;
  await each(todo, async f => { await p.files.put(f.key, await k.read(f.key)); if (++n % 20 === 0) log(`  已上傳 ${n} / ${todo.length} 個檔案`); });   // 檔案先到齊，才寫資料
  const gone = p.store.library ? null : LIB.NAMES.flatMap(t => { const keep = new Set(k.rows[t].map(r => r.id)); return have[t].filter(r => !keep.has(r.id)).map(r => ({ del: t, id: r.id })); });
  if (p.store.library) await p.store.library.replace(k.rows); else await p.store.batch(gone.concat(LIB.NAMES.flatMap(t => k.rows[t].map(row => ({ put: t, row })))));
  log(`  檔案：上傳 ${todo.length} 個，${k.m.files.length - todo.length} 個本來就有`); log(`  資料：${LIB.NAMES.reduce((s, t) => s + k.rows[t].length, 0)} 筆`); return { uploaded: todo.length, skipped: k.m.files.length - todo.length };
}

/* 劇本和故事記著的素材編號。這些資料不搬，所以從伺服器的資料庫讀 */
async function references(store) {
  const out = new Map(), add = (id, what) => { if (/^(SC|BG|MU)\d+$/.test(id || '')) out.set(id, (out.get(id) || new Set()).add(what)); };
  (await store.find('scripts', {})).forEach(s => { add(s.cover, '劇本封面'); add(s.music, '劇本音樂'); add(s.backdrop, '劇本背景'); }); (await store.find('story_records', {})).forEach(s => add(s.cover, '保存的故事')); (await store.find('scene_sessions', {})).forEach(s => add(s.asset_id, '進行中的故事')); (await store.find('music_sessions', {})).forEach(s => add(s.asset_id, '進行中的故事')); (await store.find('scene_usage_logs', {})).forEach(s => add(s.asset_id, '玩過的故事')); return out;
}
/* 逐筆、逐檔核對。回傳問題清單，空的就是完全一致 */
async function check(p, dir, log = () => {}) {
  const k = await load(dir), have = await readAll(p.store), there = await shelf(p, [...k.sums.keys()]), bad = [], own = new Set();
  /* 檔案放在這台伺服器時，內建素材可以照舊由 App 提供，不用另外登記 */
  if (!p.files.bucket) for (const b of k.rows.builtin_files.filter(b => !have.builtin_files.some(x => x.id === b.id))) { const f = await readFile(p, b.id, b.uri, false); if (f && sha(f) === b.hash) { own.add(b.id); there.set(b.id, k.sums.get(b.id)); } }
  const d = diff({ ...k.rows, builtin_files: k.rows.builtin_files.filter(b => !own.has(b.id)) }, have), say = (l, what) => { if (l.length) bad.push(`${what} ${l.length} 個：${l.slice(0, 8).join('、')}${l.length > 8 ? '……' : ''}`); };
  say(d.lost, '少了資料'); say(d.changed, '資料不一樣'); say(d.more, '多出來的資料'); say([...k.sums].filter(([key]) => !there.has(key)).map(([key]) => key), '少了檔案'); say([...k.sums].filter(([key, s]) => there.has(key) && !sameFile(s, there.get(key))).map(([key]) => key), '檔案內容不一樣'); say(k.m.missing, '匯出時就缺的檔案');
  const refs = await references(p.store), ids = new Set(have.scene_assets.concat(have.music_assets).map(a => a.id)); say([...refs].filter(([id]) => !ids.has(id)).map(([id, w]) => `${id}（${[...w].join('、')}）`), '劇本或故事用到，但素材庫沒有');
  log(`核對 ${p.name}`); summary(have, k.m.files).forEach(l => log(l)); if (own.size) log(`  其中 ${own.size} 個內建素材由 App 提供`); log(`  劇本與故事用到的素材：${refs.size} 個`); log(bad.length ? '核對沒有通過：\n' + bad.map(x => '  ✗ ' + x).join('\n') : '核對通過：資料、檔案和素材包完全一致，沒有漏。'); return bad;
}
/* App 更新後多出來的、或換過內容的內建素材 */
async function sync(p, log = () => {}) {
  await p.ready(); const rows = await readAll(p.store), have = new Map(rows.builtin_files.map(r => [r.id, r])), ops = []; await each([...filesOf(rows)].filter(([, f]) => !f.uri.startsWith('file:')), async ([key, { uri, must }]) => { const b = await readFile(p, key, uri, false); if (!b) { if (must && !have.has(key)) log('  找不到內建素材 ' + uri); return; } const hash = sha(b); if ((have.get(key) || {}).hash === hash) return; await p.files.put(key, b); ops.push({ put: 'builtin_files', row: { id: key, uri, mime: LIB.TYPES[key.split('.').pop()], bytes: b.length, hash, created_at: new Date().toISOString() } }); });
  if (ops.length) await p.store.batch(ops); log(ops.length ? `補上 ${ops.length} 個內建素材` : '內建素材都是最新的'); return ops.length;
}

async function main(args, env, log = console.log) {
  const flag = n => { const i = args.findIndex(a => a === '--' + n); return i < 0 ? '' : args[i + 1] || ''; }, [what, dir] = args.filter((a, i) => !a.startsWith('--') && !/^--(from|to|in)$/.test(args[i - 1] || '')), at = flag('from') || flag('to') || flag('in'); if (!['export', 'import', 'check', 'sync', 'reload'].includes(what) || (['export', 'import', 'check'].includes(what) && !dir)) stop('用法：\n  npm run library -- export <資料夾> [--from local|firebase]\n  npm run library -- import <資料夾> [--to local|firebase] [--replace]\n  npm run library -- check  <資料夾> [--in local|firebase]\n  npm run library -- sync\n  npm run library -- reload');
  if (at && at !== 'local' && !Object.hasOwn(LIB.CLOUDS, at)) stop(`沒有「${at}」這個地方，只能是 local 或 ${Object.keys(LIB.CLOUDS).join('、')}`);
  const db = env.DB_FILE || 'meeror.db'; if (!existsSync(db)) log(`注意：找不到資料庫 ${path.resolve(db)}。如果伺服器已經用過，請先設定 DB_FILE；還沒用過就沒關係，會使用內建的素材。`); const p = place(env, at);
  try {
    if (what === 'export') return (await pack(p, dir, log)).missing.length ? (log('有檔案缺少或損壞，詳見 manifest.json 的 missing。'), 1) : 0; if (what === 'import') { await unpack(p, dir, { replace: args.includes('--replace'), log }); log('匯入完成，請接著執行 check 核對。'); return 0; }
    if (what === 'check') return (await check(p, dir, log)).length ? 1 : 0; if (what === 'sync') { await sync(p, log); return 0; } if (!p.store.library) stop('素材庫的資料不在雲端，不需要重讀'); await p.store.library.reload(); log('已通知伺服器重讀，一分鐘內生效。'); return 0;
  } finally { p.store.close(); }
}
module.exports = { place, pack, unpack, check, sync, load, main };
if (require.main === module) main(process.argv.slice(2), process.env).then(c => { process.exitCode = c; }, e => { console.error(e.plain || e.user ? e.why || e.message : e); process.exitCode = 1; });
