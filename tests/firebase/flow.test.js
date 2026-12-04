// Firebase mode end-to-end against the Auth + Firestore emulators (npm run test:fb). No real Firebase project.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('../offline/helpers');

const FB_CFG = 'const firebaseConfig = {\n  apiKey: "demo-api-key",\n  authDomain: "demo-moatza.firebaseapp.com",\n  projectId: "demo-moatza",\n  appId: "1:1:web:1"\n};';
let srv, browser;
before(async () => {
  srv = await H.startServer(); browser = await H.launch();
  await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-moatza/databases/(default)/documents', { method: 'DELETE' });
});
after(async () => { await browser?.close(); srv?.stop(); });
const fbPhone = (n, o = {}) => H.phone(browser, srv.base, n, { fb: true, ...o });
const adminDocs = async path => (await (await fetch(`http://127.0.0.1:8085/v1/projects/demo-moatza/databases/(default)/documents/${path}`, { headers: { Authorization: 'Bearer owner' } })).json()).documents || [];

async function fbCouncil(p, gans) {
  await p.open(''); await p.click('#asOfficer');
  await p.fill('#kName', 'מועצה עם היסטוריה'); await p.fill('#kWho', 'דני'); await p.fill('#kPhone', '0501234567');
  await p.fill('#kPin', '2468'); await p.fill('#kPin2', '2468');
  await p.check('[name=mode][value=fb]'); await p.fill('#fbCfg', FB_CFG);
  await p.click('#kCreate'); await p.waitForSelector('#gAdd', { timeout: 20000 });
  for (const n of gans) {
    await p.fill('#gName', n); await p.click('#gAdd');
    await p.waitForFunction(n => [...document.querySelectorAll('.card.gan b')].some(b => b.textContent === n), n, { timeout: 20000 });
  }
  return p.evaluate(() => ({ council, gans: council.gans.map(g => ({ ...g, link: ganLink(g), code: g.c })) }));
}

test('Firebase mode: council, gans, manager, teacher trips, boards and monthly report', async () => {
  const n = new H.FakeNtfy();
  const o = await fbPhone(n);
  const { council, gans } = await fbCouncil(o, ['גן רימון', 'גן תאנה']);
  assert.equal(council.mode, 'fb'); assert.match(council.cid, /^[a-z0-9]{20}$/); assert.ok(council.ok);
  // gan link carries the manager key; teacher link only the teacher key
  const m = await fbPhone(n);
  const tl = await H.managerSetup(m, gans[0]);
  assert.match(gans[0].link, /#c=/);
  const tc = await m.evaluate(() => teacherCfg(cfg));
  assert.equal(tc.m, 'fb'); assert.ok(tc.tk); assert.equal(tc.mk, undefined);
  // teacher: two trips, one back short of a child
  const t = await fbPhone(n);
  await H.teacherStart(t, tl, { kids: 12, dest: 'חורשה' });
  await t.fill('#kidsBack', '11'); await t.click('#back'); await H.backFromChat(t);
  await H.teacherStart(t, tl, { kids: 8, dest: '=ספרייה' });
  await t.waitForFunction(() => !(JSON.parse(localStorage.getItem('fbq')) || []).length, null, { timeout: 30000 });
  assert.equal(n.topicMsgs(gans[0].t).length, 0, 'Firebase mode does not use the ntfy data topic');
  assert.ok(n.alerts({ topic: council.kt }).length >= 1, 'late alerts still go through ntfy');
  const trips = await adminDocs(`councils/${council.cid}/gans/${gans[0].id}/trips`);
  assert.equal(trips.length, 2);
  for (const d of trips) assert.deepEqual(Object.keys(d.fields).sort(), ['at', 'back', 'by', 'dest', 'eta', 'kids', 'late', 'month', 'r', 'staff', 'start', 'status', 'uid']);
  // officer live board reads Firestore
  await o.evaluate(() => { ov = 'board'; render('officer'); });
  await o.waitForFunction(() => /חסרים ילדים/.test(document.querySelector('.rows')?.innerText || ''), null, { timeout: 20000 });
  assert.match(await o.locator('.grow').first().innerText(), /גן רימון/);
  assert.equal(await o.locator('.only').count(), 0, 'no "no history" note in Firebase mode');
  // monthly report
  await o.click('[data-tab=hist]');
  await o.waitForFunction(() => document.querySelector('.kpis b')?.textContent === '2', null, { timeout: 20000 });
  assert.equal(await o.locator('.kpis div').nth(2).locator('b').innerText(), '1', 'one trip with a missing child');
  assert.match(await o.locator('.bars').innerText(), /גן רימון/);
  assert.match(await o.locator('.log').innerText(), /חורשה|ספרייה/);
  const dl = o.waitForEvent('download'); await o.click('#csv');
  const csv = await (await dl).path(); const text = require('node:fs').readFileSync(csv, 'utf8'); assert.match(text, /גן רימון/); assert.match(text, /"'=ספרייה"/, 'formula-looking text is neutralised'); assert.doesNotMatch(text, /"=/);
  // manager board: only her gan, from Firestore
  await m.goto(gans[0].link + '&dash');
  await m.waitForFunction(() => /ספרייה/.test(document.querySelector('.db')?.innerText || ''), null, { timeout: 20000 });
  assert.match(await m.locator('.db').innerText(), /ההיסטוריה נשמרת אצל הקב"ט/);
  // the officer on another device (backup link) gets in with his key
  const backup = await o.evaluate(() => officerLink());
  const o2 = await fbPhone(n);
  await o2.goto(backup); await o2.fill('#kIn', '2468'); await o2.click('#kGo');
  await o2.waitForFunction(() => document.querySelectorAll('.grow').length === 2 && /8 ילדים בחוץ/.test(document.querySelector('.rows').innerText), null, { timeout: 20000 });
  assert.deepEqual([...o.errors, ...m.errors, ...t.errors, ...o2.errors], []);
  await Promise.all([o, m, t, o2].map(p => p.context().close()));
});

test('Firebase mode: a stranger with a forged gan link cannot read or write', async () => {
  const n = new H.FakeNtfy();
  const o = await fbPhone(n);
  const { gans } = await fbCouncil(o, ['גן זית']);
  const x = await fbPhone(n);
  await x.goto(srv.base); await x.waitForSelector('#app > *');
  const res = await x.evaluate(async ({ g, cid }) => {
    const fb = await import('./fb.js'); await fb.open({ apiKey: 'demo-api-key', projectId: 'demo-moatza' });
    const forged = { cid, id: g.id, tk: 'a'.repeat(24), fb: {} };
    const r = await fb.recentTrips(forged, g.id, 0).then(() => 'read', e => e.code);
    const w = await fb.writeTrip(forged, { k: 'out', id: 'forged1', by: 'x', dest: '', kids: 1, staff: 1, start: Date.now(), eta: null, r: Date.now() + 1e6, at: Date.now() }).then(() => 'wrote', e => e.code);
    return [r, w];
  }, { g: gans[0], cid: (await o.evaluate(() => council.cid)) });
  assert.deepEqual(res, ['permission-denied', 'permission-denied']);
  await Promise.all([o, x].map(p => p.context().close()));
});
