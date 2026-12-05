// The whole council flow against a real ntfy server (self-hosted: RELAY=http://127.0.0.1:8591/ npm run test:relay).
// Same browser flows as the offline suite, but every ntfy request goes to the real server software.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('../offline/helpers');

const RELAY = (process.env.RELAY || 'http://127.0.0.1:8591/').replace(/\/?$/, '/');
const relay = { handle: async r => { try { await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(H.NTFY, RELAY) }) }); } catch { await r.abort('connectionrefused').catch(() => {}); } } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lines = async (tp, sched) => (await (await fetch(`${RELAY}${tp}/json?poll=1&since=12h${sched ? '&sched=1' : ''}`)).text()).split('\n').filter(Boolean).map(l => JSON.parse(l));
const msgs = async (tp, sched) => (await lines(tp, sched)).filter(m => m.event === 'message');
async function until(fn, what, ms = 30000) { const end = Date.now() + ms; while (Date.now() < end) { const v = await fn(); if (v) return v; await sleep(1000); } assert.fail('timed out: ' + what); }
const queueEmpty = p => p.waitForFunction(() => !localStorage.getItem('alertq'), null, { timeout: 40000 });

let srv, browser;
before(async () => { assert.ok((await fetch(RELAY + 'v1/health')).ok, 'relay is up'); srv = await H.startServer(); browser = await H.launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

async function world() {
  const o = await H.phone(browser, srv.base, relay);
  const { council, gans } = await H.makeCouncil(o, { gans: ['גן רימון'] });
  const m = await H.phone(browser, srv.base, relay);
  const tl = await H.managerSetup(m, gans[0]);
  return { o, m, tl, council, gan: gans[0] };
}

test('trip out → report on the server, late alerts scheduled (not delivered yet) for manager and officer, officer board shows the trip', async () => {
  const { o, m, tl, council, gan } = await world();
  const t = await H.phone(browser, srv.base, relay);
  await H.teacherStart(t, tl, { kids: 18, staff: 2, dest: 'יער' });
  await queueEmpty(t);
  const out = await until(async () => { const x = await msgs(gan.t); return x.length ? x : null; }, 'out report');
  assert.equal(out.length, 1); const ev = JSON.parse(out[0].message);
  assert.equal(ev.k, 'out'); assert.equal(ev.kids, 18);
  for (const tp of [gan.mt, council.kt]) {
    const s = await until(async () => { const x = await msgs(tp, true); return x.length ? x : null; }, 'scheduled alert on ' + tp);
    assert.equal(s.length, 1); assert.match(s[0].title, /גן רימון/);
    assert.equal(s[0].time, Math.round((ev.r + 15 * 60000) / 1000), 'rings 15 min after the return time');
    assert.equal((await msgs(tp)).length, 0, 'not delivered yet');
  }
  await o.evaluate(() => { ov = 'board'; render('officer'); });
  await o.waitForFunction(() => /קבוצה אחת בטיול/.test(document.querySelector('.bs h1')?.textContent || ''), null, { timeout: 60000 });
  await Promise.all([o, m, t].map(p => p.context().close()));
});

test('back with fewer children → late alerts deleted on the server, immediate alert delivered to manager and officer, late board red', async () => {
  const { o, m, tl, council, gan } = await world();
  const t = await H.phone(browser, srv.base, relay);
  await H.teacherStart(t, tl, { kids: 10 });
  await queueEmpty(t);
  await until(async () => (await msgs(gan.mt, true)).length && (await msgs(council.kt, true)).length, 'alerts scheduled');
  await t.fill('#kidsBack', '9'); await t.click('#back');
  await H.backFromChat(t); await queueEmpty(t);
  for (const tp of [gan.mt, council.kt]) {
    const now = await until(async () => { const x = (await msgs(tp)).filter(a => /חסרים ילדים/.test(a.title)); return x.length ? x : null; }, 'missing-child alert on ' + tp);
    assert.equal(now.length, 1); assert.match(now[0].message, /יצאו 10, חזרו 9/); assert.equal(now[0].priority, 5);
    await until(async () => (await msgs(tp, true)).every(a => /חסרים ילדים/.test(a.title)), 'late alert removed on ' + tp);
  }
  assert.equal(JSON.parse((await msgs(gan.t)).at(-1).message).k, 'back');
  await o.evaluate(() => { ov = 'late'; render('officer'); });
  await o.waitForFunction(() => /חוסר בילדים/.test(document.querySelector('.bs h1')?.textContent || ''), null, { timeout: 60000 });
  await Promise.all([o, m, t].map(p => p.context().close()));
});

test('back on time with all children → nothing left to ring, nothing delivered', async () => {
  const { o, m, tl, council, gan } = await world();
  const t = await H.phone(browser, srv.base, relay);
  await H.teacherStart(t, tl, { kids: 10 });
  await queueEmpty(t);
  await until(async () => (await msgs(gan.mt, true)).length && (await msgs(council.kt, true)).length, 'alerts scheduled');
  await t.fill('#kidsBack', '10'); await t.click('#back');
  await H.backFromChat(t); await queueEmpty(t);
  for (const tp of [gan.mt, council.kt]) {
    await until(async () => (await msgs(tp, true)).length === 0, 'nothing scheduled on ' + tp);
    assert.equal((await msgs(tp)).length, 0, 'nothing delivered on ' + tp);
  }
  await Promise.all([o, m, t].map(p => p.context().close()));
});

test('a scheduled alert really rings at its time (ntfy delivers it to subscribers)', async () => {
  const tp = 'mzrelay' + Date.now(), at = Math.round(Date.now() / 1000) + 12;
  assert.ok((await fetch(RELAY, { method: 'POST', body: JSON.stringify({ topic: tp, sequence_id: 's', title: 'x', message: 'y', delay: String(at) }) })).ok);
  assert.equal((await msgs(tp)).length, 0);
  await until(async () => (await msgs(tp)).length === 1, 'delivered at its time', 40000);
});
