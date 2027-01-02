/* SQLite 儲存。資料表由 js/engine/schema.js（劇本）與 js/engine/social.js（個人簡介、聊天、紀錄）展開，每個模組一張表、每個欄位一欄。
 * 之後要換成 PostgreSQL 之類的資料庫，只要提供同樣的 get、find、batch。素材庫的表可以單獨放雲端，見 library.js。 */
const { DatabaseSync } = require('node:sqlite');
const SCHEMA = require('../js/engine/schema.js'), SOCIAL = require('../js/engine/social.js'), STORIES = require('../js/engine/stories.js'), SCENES = require('../js/engine/scenes.js'), MUSIC = require('../js/engine/music.js'), COVERS = require('../js/engine/covers.js'), TRACKS = require('../js/engine/tracks.js'), NOTES = require('../js/engine/notes.js'), MATES = require('../js/engine/mates.js'), SERIES = require('../js/engine/series.js'), TASTE = require('../js/engine/taste.js'), LIB = require('./library.js');
const TABLES = { ...SCHEMA.TABLES, ...SOCIAL.TABLES, ...STORIES.TABLES, ...SCENES.TABLES, ...MUSIC.TABLES, ...COVERS.TABLES, ...TRACKS.TABLES, ...NOTES.TABLES, ...MATES.TABLES, ...SERIES.TABLES, ...TASTE.TABLES, builtin_files: LIB.TABLES.builtin_files, scene_admins: { cols: ['code_hash', 'created_at'], json: [] } };

/* 依現有欄位自動補上新欄位，不會刪除資料 */
const INDEX = { ...COVERS.INDEX, scripts: ['owner_id'], script_characters: ['script_id'], script_suggestions: ['script_id'], script_confirmations: ['script_id'], interview_messages: ['session_id'], stories: ['script_id', 'join_code', 'room_id'], story_players: ['story_id', 'user_id'], story_rounds: ['story_id'], event_log: ['story_id'], decision_log: ['story_id'], ...SOCIAL.INDEX, ...STORIES.INDEX, ...SCENES.INDEX, ...MUSIC.INDEX, ...TRACKS.INDEX, ...NOTES.INDEX, ...MATES.INDEX, ...SERIES.INDEX };
const q = n => '"' + n + '"';

module.exports = function open(file) {
  const db = new DatabaseSync(file); db.exec('PRAGMA journal_mode = WAL'); db.exec('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL)');
  Object.entries(TABLES).forEach(([t, d]) => {
    db.exec(`CREATE TABLE IF NOT EXISTS ${q(t)} (id TEXT PRIMARY KEY, ${d.cols.map(q).join(', ')})`);
    const have = db.prepare(`PRAGMA table_info(${q(t)})`).all().map(c => c.name); d.cols.filter(c => !have.includes(c)).forEach(c => db.exec(`ALTER TABLE ${q(t)} ADD COLUMN ${q(c)}`));
    (INDEX[t] || []).forEach(c => db.exec(`CREATE INDEX IF NOT EXISTS ${q(t + '_' + c)} ON ${q(t)} (${q(c)})`));
  });
  const col = (t, c) => { if (c !== 'id' && !TABLES[t].cols.includes(c)) throw new Error(`沒有欄位 ${t}.${c}`); return q(c); };
  const out = (t, r) => { if (!r) return null; const o = { ...r }; TABLES[t].json.forEach(k => { if (o[k] != null) o[k] = JSON.parse(o[k]); }); return o; };
  const val = (t, k, v) => v === undefined ? null : TABLES[t].json.includes(k) ? (v == null ? null : JSON.stringify(v)) : typeof v === 'boolean' ? +v : v;
  function put(t, row) {
    const cols = ['id'].concat(TABLES[t].cols); Object.keys(row).forEach(k => col(t, k));
    db.prepare(`INSERT INTO ${q(t)} (${cols.map(q).join(',')}) VALUES (${cols.map(() => '?').join(',')}) ON CONFLICT(id) DO UPDATE SET ${cols.slice(1).map(c => `${q(c)}=excluded.${q(c)}`).join(',')}`).run(...cols.map(c => val(t, c, row[c])));
  }
  return {
    async get(t, id) { return out(t, db.prepare(`SELECT * FROM ${q(t)} WHERE id = ?`).get(String(id))); },
    async find(t, where) { const k = Object.keys(where); return db.prepare(`SELECT * FROM ${q(t)}${k.length ? ' WHERE ' + k.map(x => col(t, x) + ' = ?').join(' AND ') : ''}`).all(...k.map(x => where[x])).map(r => out(t, r)); },
    async batch(ops) { db.exec('BEGIN IMMEDIATE'); try { ops.forEach(o => o.put ? put(o.put, o.row) : db.prepare(`DELETE FROM ${q(o.del)} WHERE id = ?`).run(o.id)); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } },
    /* 刪除某個時間以前的資料，回傳刪了幾筆 */
    async removeBefore(t, c, time) { return Number(db.prepare(`DELETE FROM ${q(t)} WHERE ${col(t, c)} < ?`).run(time).changes); },
    /* 某個時間欄位已經到期的資料 */
    async due(t, c, time) { return db.prepare(`SELECT * FROM ${q(t)} WHERE ${col(t, c)} <= ?`).all(time).map(r => out(t, r)); },
    users: { all: () => db.prepare('SELECT id FROM users').all().map(r => r.id), has: id => !!db.prepare('SELECT 1 FROM users WHERE id = ?').get(String(id)), since: id => (db.prepare('SELECT created_at FROM users WHERE id = ?').get(String(id)) || {}).created_at || '', byHash: h => db.prepare('SELECT id FROM users WHERE token_hash = ?').get(h), add: (id, h) => db.prepare('INSERT INTO users VALUES (?,?,?)').run(id, h, new Date().toISOString()) },
    close: () => db.close()
  };
};
