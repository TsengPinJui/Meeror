/* 換日：全 app 以同一個時區的 00:00 為準，和裝置設定的時區無關 */
const test = require('node:test'), assert = require('node:assert/strict'), DAY = require('../js/engine/day.js'), R = require('../js/engine/social.js');
const at = iso => Date.parse(iso + '+08:00'), T = ['setTimeout', 'Date'];
test('00:00 前後是不同天；日期加減與當天起點，含有日光節約的時區', () => {
  assert.equal(DAY.dayOf(at('2026-12-31T23:59:59')), '2026-12-31'); assert.equal(DAY.dayOf(at('2027-01-01T00:00:00')), '2027-01-01'); assert.equal(DAY.parts(at('2027-01-01T00:05:00')).h, 0);
  assert.equal(DAY.shift('2026-12-31', 1), '2027-01-01'); assert.equal(DAY.shift('2028-03-01', -1), '2028-02-29'); assert.equal(DAY.startOf('2027-01-01'), at('2027-01-01T00:00:00'));
  for (const d of ['2027-03-14', '2027-03-15', '2027-11-07', '2027-11-08']) { const t = DAY.startOf(d, 'America/New_York'); assert.equal(DAY.dayOf(t, 'America/New_York'), d); assert.equal(DAY.dayOf(t - 1, 'America/New_York'), DAY.shift(d, -1)); }
});
test('watch：到 00:00 才通知一次，回傳 false 會再試，停止後不再通知', async t => {
  t.mock.timers.enable({ apis: T, now: at('2026-12-31T23:59:50') }); const got = [], flush = () => new Promise(r => setImmediate(r)); let ok = false; const w = DAY.watch((day, was) => { got.push([day, was]); return ok; }), run = async ms => { t.mock.timers.tick(ms); await flush(); };
  await run(9900); assert.equal(got.length, 0); await run(200); assert.deepEqual(got, [['2027-01-01', '2026-12-31']]); await run(3000); assert.equal(got.length, 2); ok = true; await run(3000); assert.equal(got.length, 3); for (let i = 0; i < 5; i++) await run(3e4); assert.equal(got.length, 3);
  t.mock.timers.setTime(at('2027-01-03T08:00:00')); await w.check(); assert.deepEqual(got[3], ['2027-01-03', '2027-01-01']); w.stop(); t.mock.timers.setTime(at('2027-01-05T08:00:00')); await w.check(); assert.equal(got.length, 4);
});
test('聊天時間的「今天、昨天」跟著同一個換日', t => {
  t.mock.timers.enable({ apis: ['Date'], now: at('2027-01-01T00:30:00') }); const iso = s => new Date(at(s)).toISOString();
  assert.equal(R.clockOf(iso('2027-01-01T00:10:00')), '0:10'); assert.equal(R.clockOf(iso('2026-12-31T23:50:00')), '12/31 23:50'); assert.equal(R.ago(iso('2026-12-31T20:00:00')), '昨天'); assert.equal(R.ago(iso('2026-12-30T20:00:00')), '12/30'); assert.equal(R.ago(iso('2025-12-30T20:00:00')), '2025/12/30');
});
