// Against the real ntfy.sh (npm run test:live). Frugal: ~12 requests and 4 messages in total, on fresh random topics.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const N = 'https://ntfy.sh/';
const topic = () => 'mzlive' + crypto.randomBytes(12).toString('hex');
const ORIGIN = 'https://eilonosher.github.io';
const once = async (tp, extra) => (await (await fetch(`${N}${tp}/json?poll=1&since=1h${extra}`)).text()).split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(m => m.event === 'message');
// ntfy.sh writes its message cache in batches: a message shows up on a poll ~1-2 s after the publish
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function poll(tp, extra = '', ok = r => r.length > 0) {
  let r = [];
  for (let i = 0; i < 4; i++) { await sleep(1500); r = await once(tp, extra); if (ok(r)) break; }
  return r;
}

test('a report posted from the browser origin comes back on the board poll, CORS allowed', async () => {
  const tp = topic(), ev = { v: 1, k: 'out', id: 'live-1', by: 'בדיקה', dest: 'גינה', kids: 3, staff: 1, start: Date.now(), r: Date.now() + 3600e3, at: Date.now() };
  const pre = await fetch(N + tp, { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST' } });
  assert.ok(pre.ok); assert.match(pre.headers.get('access-control-allow-origin') || '', /\*|eilonosher/);
  const r = await fetch(N + tp, { method: 'POST', headers: { Origin: ORIGIN }, body: JSON.stringify(ev) });
  assert.equal(r.status, 200);
  const got = await poll(tp);
  assert.equal(got.length, 1); assert.deepEqual(JSON.parse(got[0].message), ev);
});

test('scheduled late alert: JSON publish with delay + sequence_id, replace, then cancel with DELETE', async () => {
  const tp = topic(), sid = 'trip-live-m', at = Math.round(Date.now() / 1000) + 3600;
  const put = (title) => fetch(N, { method: 'POST', headers: { Origin: ORIGIN }, body: JSON.stringify({ topic: tp, sequence_id: sid, title, message: 'בדיקה', click: ORIGIN, priority: 5, delay: String(at) }) });
  const a = await put('⚠️ קבוצה עוד לא חזרה'); assert.equal(a.status, 200);
  const am = await a.json(); assert.equal(am.sequence_id, sid); assert.equal(am.time, at);
  let s = await poll(tp, '&sched=1');
  assert.equal(s.length, 1); assert.equal(s[0].title, '⚠️ קבוצה עוד לא חזרה');
  // not yet delivered: a normal poll does not see it
  assert.equal((await once(tp, '')).length, 0);
  // same sequence_id after the first finished: replaces it
  assert.equal((await put('⚠️ עדכון')).status, 200);
  s = await poll(tp, '&sched=1', r => r.at(-1)?.title === '⚠️ עדכון');
  assert.equal(s.at(-1).title, '⚠️ עדכון'); assert.ok(s.every(m => m.sequence_id === sid));
  // group back: cancel
  const del = await fetch(`${N}${tp}/${sid}`, { method: 'DELETE', headers: { Origin: ORIGIN } });
  assert.equal(del.status, 200);
  const left = (await poll(tp, '&sched=1', r => !r.some(m => !m.deleted))).filter(m => !m.deleted);
  assert.equal(left.length, 0, 'nothing is left to ring');
});
