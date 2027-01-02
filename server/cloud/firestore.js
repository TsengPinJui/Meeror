/* 素材庫的資料放在 Firestore。每張資料表是一個集合，文件編號就是素材編號，欄位和 server/store.js 相同，在 Firebase 的網頁上可以直接看懂。
 * 另外有一筆 library_meta/current：rev 是版本號，每次修改加一；log 記下最近幾次改了哪些文件，讓伺服器只重讀改過的；moving 表示正在搬家。
 * 換成別家資料庫時，提供同樣的 head、load、read、commit 即可（見 README 的「素材庫搬到雲端」）。 */
const google = require('./google.js');
const LOG = 40, TOUCH = 400, MAX = 9 * 1048576;   // 一次送出的上限留一半餘裕，官方是 18 MiB
const PACK = '__json';   // Firestore 不能存「陣列裡還有陣列」，這種欄位整個存成文字

const deep = v => Array.isArray(v) ? v.some(Array.isArray) || v.some(deep) : !!v && typeof v === 'object' && Object.values(v).some(deep);
function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null }; if (typeof v === 'boolean') return { booleanValue: v }; if (typeof v === 'number') return Number.isSafeInteger(v) ? { integerValue: String(v) } : { doubleValue: v }; if (typeof v === 'string') return { stringValue: v };
  if (deep(v)) return { mapValue: { fields: { [PACK]: { stringValue: JSON.stringify(v) } } } };
  return Array.isArray(v) ? { arrayValue: { values: v.map(toValue) } } : { mapValue: { fields: toFields(v) } };
}
const toFields = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, toValue(v)]));
function fromValue(v) {
  if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return Number(v.doubleValue); if ('stringValue' in v) return v.stringValue; if ('booleanValue' in v) return v.booleanValue; if ('timestampValue' in v) return v.timestampValue;
  if (v.arrayValue) return (v.arrayValue.values || []).map(fromValue); if (v.mapValue) { const o = fromFields(v.mapValue.fields); return PACK in o ? JSON.parse(o[PACK]) : o; } return null;
}
const fromFields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromValue(v)]));
/* 文件編號不能有斜線 */
const docId = id => String(id).replace(/[%/]/g, encodeURIComponent);

module.exports = function firestore(env, o = {}) {
  const project = env.FIREBASE_PROJECT_ID, emulator = env.FIRESTORE_EMULATOR_HOST; if (!project) throw new Error('請設定 FIREBASE_PROJECT_ID（Firebase 的專案編號）');
  const g = google(env, { ...o, emulator: !!emulator }), base = `projects/${project}/databases/(default)/documents`, host = (emulator ? 'http://' + emulator : 'https://firestore.googleapis.com') + '/v1/', META = base + '/library_meta/current';
  const post = async (path, d) => (await g.call('POST', host + base + path, { body: JSON.stringify(d) })).json(), name = (t, id) => `${base}/${t}/${docId(id)}`;
  const row = d => fromFields(d.fields), headOf = d => ({ ...row(d), time: d.updateTime });
  /* 版本資料。還沒有任何素材時是 null */
  async function head() { const r = await g.call('GET', host + META, { ok: [404] }), d = await r.json().catch(() => null); return r.status === 404 ? null : headOf(d); }
  return {
    name: 'Firestore（' + project + (emulator ? '，本機模擬器' : '') + '）', head,
    /* 整個集合 */
    async load(t) { const out = []; for (let page = ''; ;) { const r = await (await g.call('GET', `${host}${base}/${t}?pageSize=300${page && '&pageToken=' + encodeURIComponent(page)}`)).json(); (r.documents || []).forEach(d => out.push(row(d))); page = r.nextPageToken || ''; if (!page) return out; } },
    /* 指定的幾筆：[[表, 編號]]。回傳 [[表, 編號, 內容或 null]] */
    async read(list) {
      const out = new Map(list.map(([t, id]) => [name(t, id), [t, id, null]])), all = [...out.keys()];
      for (let i = 0; i < all.length; i += 300) (await post(':batchGet', { documents: all.slice(i, i + 300) })).forEach(r => { if (r.found && out.has(r.found.name)) out.get(r.found.name)[2] = row(r.found); }); return [...out.values()];
    },
    /* 一次寫入，全部成功或全部不寫。seen 是寫的人看到的版本，別人先改過就拒絕（回傳 null）。more 是這次要改的版本資料，reload 請每台伺服器整份重讀 */
    async commit(ops, seen, { reload, ...more } = {}) {
      const touched = ops.map(x => x.put ? x.put + '/' + x.row.id : x.del + '/' + x.id), rev = (seen ? seen.rev : 0) + 1, by = Math.random().toString(36).slice(2), log = (seen && seen.log || []).concat({ rev, docs: reload || touched.length > TOUCH ? null : touched }).slice(-LOG);
      for (let n = log.reduce((s, l) => s + (l.docs || []).length, 0); n > TOUCH * 2;) n -= (log.shift().docs || []).length;   // 版本資料也是一筆文件，不能無限變大
      const next = { moving: '', ...(seen && seen.moving ? { moving: seen.moving } : {}), ...more, rev, by, log }; delete next.time;
      const body = JSON.stringify({ writes: ops.map(x => x.put ? { update: { name: name(x.put, x.row.id), fields: toFields(x.row) } } : { delete: name(x.del, x.id) }).concat({ update: { name: META, fields: toFields(next) }, currentDocument: seen ? { updateTime: seen.time } : { exists: false } }) });
      if (Buffer.byteLength(body) > MAX) throw new Error('一次修改太多素材，請分批進行'); let r;
      try { r = await (await g.call('POST', host + base + ':commit', { body })).json(); }
      catch (e) { if (!['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND', 'ABORTED'].includes(e.code)) throw e; const now = await head(); return now && now.by === by ? now : null; }   // 送出後斷線再重試時，其實已經寫進去了
      return { ...next, time: r.writeResults[r.writeResults.length - 1].updateTime };
    }
  };
};
module.exports.toFields = toFields; module.exports.fromFields = fromFields;
