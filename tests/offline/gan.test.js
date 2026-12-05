// Gan manager + teacher flows, and the late alerts they schedule (ntfy mocked, iPhone 13)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');

let srv, browser;
before(async () => { srv = await H.startServer(); browser = await H.launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

const MIN = 60000;
// a fresh council with one gan, its manager set up, and the teacher link
async function world(n, opts = {}) {
  const o = await H.phone(browser, srv.base, n);
  const { council, gans } = await H.makeCouncil(o, { gans: ['גן רימון'] });
  const m = await H.phone(browser, srv.base, n);
  const tl = await H.managerSetup(m, gans[0], opts.teachers);
  return { o, m, tl, council, gan: gans[0] };
}
const queueEmpty = p => p.waitForFunction(() => !localStorage.getItem('alertq'), null, { timeout: 40000 });
const close = (...ps) => Promise.all(ps.map(p => p.context().close()));

// the same topic + sequence_id sent twice (resend after the WhatsApp handoff) is one alert on ntfy
const uniq = a => [...new Map(a.map(x => [x.body.topic + '/' + x.body.sequence_id, x])).values()];

test('gan link: manager needs her code; officer details prefilled; teacher link has no manager key', async () => {
  const n = new H.FakeNtfy();
  const o = await H.phone(browser, srv.base, n);
  const { gans } = await H.makeCouncil(o, { gans: ['גן רימון'] });
  const m = await H.phone(browser, srv.base, n);
  await m.goto(gans[0].link + '&setup'); await m.waitForSelector('#pin');
  await m.fill('#pin', '000000'); await m.click('#unlock');
  assert.match(await m.toast(), /לא נכון/);
  await m.fill('#pin', '2468'); await m.click('#unlock');
  assert.match(await m.toast(), /לא נכון/, 'the officer code does not open a gan');
  await m.fill('#pin', gans[0].code); await m.click('#unlock');
  await m.waitForSelector('#teachers');
  assert.equal(await m.inputValue('#gan'), 'גן רימון');
  await m.fill('#teachers', 'רותי'); await m.click('#tAdd');
  await m.click('#save'); await m.waitForSelector('#lnk, #share, #copy');
  const tc = await m.evaluate(() => teacherCfg(cfg));
  assert.equal(tc.p !== undefined, true);
  assert.equal(tc.mk, undefined);
  assert.equal(tc.kp, undefined, 'officer code hash never leaves his phone');
  assert.deepEqual(tc.teachers, ['רותי']);
  assert.ok(tc.mt && tc.kt && tc.t === gans[0].t);
  assert.deepEqual([...o.errors, ...m.errors], []);
  await close(o, m);
});

test('a new link from the officer keeps the teachers the manager added', async () => {
  const n = new H.FakeNtfy(), { o, m, gan } = await world(n);
  await m.goto(gan.link); await m.waitForSelector('#app > *');
  assert.deepEqual(await m.evaluate(() => cfg.teachers), ['רותי', 'שירה']);
  await close(o, m);
});

test('trip out: one report on the gan topic; late alerts scheduled for manager and officer after the grace period', async () => {
  const n = new H.FakeNtfy(), { o, m, tl, council, gan } = await world(n);
  const t = await H.phone(browser, srv.base, n);
  await H.teacherStart(t, tl, { kids: 18, staff: 2, dest: 'יער' });
  await queueEmpty(t);
  const data = n.data(gan.t);
  assert.equal(data.length, 1);
  assert.equal(data[0].k, 'out'); assert.equal(data[0].kids, 18); assert.equal(data[0].by, 'רותי');
  assert.deepEqual(Object.keys(data[0]).sort(), ['at', 'by', 'dest', 'eta', 'id', 'k', 'kids', 'r', 'staff', 'start', 'v'].sort(), 'only counts, never children names');
  const mA = uniq(n.alerts({ topic: gan.mt })), kA = uniq(n.alerts({ topic: council.kt }));
  assert.equal(mA.length, 1); assert.equal(kA.length, 1);
  for (const a of [mA[0], kA[0]]) {
    assert.deepEqual(Object.keys(a.body).sort(), ['click', 'delay', 'message', 'priority', 'sequence_id', 'tags', 'title', 'topic']);
    assert.equal(+a.body.delay, Math.round((data[0].r + 15 * MIN) / 1000));
    assert.match(a.body.title, /גן רימון/); assert.match(a.body.message, /18 ילדים/);
    assert.match(a.body.sequence_id, /^[A-Za-z0-9_-]+$/);
  }
  assert.notEqual(mA[0].body.sequence_id, kA[0].body.sequence_id);
  assert.match(mA[0].body.click, /#c=.*&dash$/);
  const opened = JSON.parse(Buffer.from(mA[0].body.click.split('#c=')[1].split('&')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  assert.equal(opened.id, gan.id); assert.ok(!('mk' in opened), 'no manager key in the alert'); assert.match(kA[0].body.click, /#officer$/);
  assert.equal(uniq(n.alerts()).length, 2, 'no teacher alert unless she turned it on');
  await close(o, m, t);
});

test('teacher reminder: turned on once, rings at the return time on her own topic', async () => {
  const n = new H.FakeNtfy(), { o, m, tl } = await world(n);
  const t = await H.phone(browser, srv.base, n, { device: 'Pixel 7' });
  await t.goto(tl); await t.waitForSelector('.name'); await t.locator('.name').first().click();
  await t.click('#ttOn'); await t.waitForSelector('.tdet[open]');
  const tt = await t.evaluate(() => store.get('tt'));
  assert.equal(await t.locator(`a[href="ntfy://ntfy.sh/${tt}"]`).count(), 1);
  await H.teacherStart(t, tl);
  await queueEmpty(t);
  const a = n.alerts({ topic: tt });
  assert.equal(a.length, 1);
  const r = n.data(n.msgs.find(x => x.event === 'message' && !x.sequence_id).topic)[0].r;
  assert.equal(+a[0].body.delay, Math.round(r / 1000));
  await close(o, m, t);
});

test('back on time with all children: alerts are cancelled with DELETE, nothing rings', async () => {
  const n = new H.FakeNtfy(), { o, m, tl, council, gan } = await world(n);
  const t = await H.phone(browser, srv.base, n);
  await H.teacherStart(t, tl, { kids: 10 });
  await queueEmpty(t);
  const sids = n.alerts().map(a => a.body.sequence_id);
  await t.fill('#kidsBack', '10'); await t.click('#back');
  await H.backFromChat(t); await queueEmpty(t);
  const dels = [...new Map(n.dels().map(d => [d.topic + '/' + d.sid, d])).values()];
  assert.deepEqual(dels.map(d => d.sid).sort(), [...new Set(sids)].sort());
  assert.deepEqual(dels.map(d => d.topic).sort(), [gan.mt, council.kt].sort());
  assert.equal(uniq(n.alerts()).length, 2, 'no new alert');
  assert.equal(n.data(gan.t).at(-1).k, 'back');
  await close(o, m, t);
});

test('fewer children came back: immediate alert to manager and officer', async () => {
  const n = new H.FakeNtfy(), { o, m, tl, council, gan } = await world(n);
  const t = await H.phone(browser, srv.base, n);
  await H.teacherStart(t, tl, { kids: 10 });
  await queueEmpty(t);
  await t.fill('#kidsBack', '9'); await t.click('#back');
  await H.backFromChat(t); await queueEmpty(t);
  const miss = n.alerts().filter(a => /חסרים ילדים/.test(a.body.title));
  // the page leaves for WhatsApp right away, so a request whose answer it never saw is sent again on return (same sequence_id: replaces, never doubles)
  assert.deepEqual([...new Set(miss.map(a => a.body.topic))].sort(), [gan.mt, council.kt].sort());
  assert.ok(miss.length <= 4);
  assert.equal(new Set(miss.map(a => a.body.sequence_id)).size, 2);
  for (const a of miss) { assert.equal(a.body.delay, undefined); assert.match(a.body.message, /יצאו 10, חזרו 9/); assert.equal(a.body.priority, 5); }
  assert.equal(new Set(n.dels().map(x => x.topic + '/' + x.sid)).size, 2, 'the late alerts are still cancelled');
  assert.ok(n.dels().length <= 4);
  // the officer sees it on the council board and the late board
  await o.evaluate(() => { ov = 'late'; render('officer'); });
  await o.waitForFunction(() => /חוסר בילדים/.test(document.querySelector('.bs h1')?.textContent || ''));
  assert.match(await o.locator('.db').innerText(), /חזרו 9 מתוך 10/);
  await close(o, m, t);
});

test('trip cancelled: alerts cancelled', async () => {
  const n = new H.FakeNtfy(), { o, m, tl } = await world(n);
  const t = await H.phone(browser, srv.base, n);
  await H.teacherStart(t, tl);
  await queueEmpty(t);
  await t.click('#cancel'); await t.waitForSelector('#go');
  await queueEmpty(t);
  assert.equal(n.dels().length, 2);
  await close(o, m, t);
});

test('back after the alert already rang: same sequence_id is replaced with "back", not deleted', async () => {
  const n = new H.FakeNtfy(), { o, m, tl, gan } = await world(n);
  const t = await H.phone(browser, srv.base, n, { time: Date.now() });
  await H.teacherStart(t, tl, { kids: 7 });
  await queueEmpty(t);
  const first = n.alerts({ topic: gan.mt })[0].body;
  await t.clock.fastForward('02:30:00');
  await t.fill('#kidsBack', '7'); await t.click('#back');
  await H.backFromChat(t); await queueEmpty(t);
  const last = n.alerts({ topic: gan.mt }).at(-1).body;
  assert.equal(last.sequence_id, first.sequence_id);
  assert.match(last.title, /חזרה/); assert.equal(last.delay, undefined);
  assert.equal(n.dels().length, 0);
  await close(o, m, t);
});

test('no race: while an alert POST is still in flight the cancel waits for it, then goes out once', async () => {
  const n = new H.FakeNtfy(), { o, m, tl } = await world(n);
  const t = await H.phone(browser, srv.base, n);
  let release; n.hold = new Promise(r => { release = r; });
  // the data report and the alerts are held by the relay
  await t.goto(tl); await t.waitForSelector('.name'); await t.locator('.name').first().click();
  await t.fill('#dest', 'פארק'); await t.fill('#kids', '5'); await t.fill('#staff', '1');
  await t.click('#go'); await H.backFromChat(t);
  await t.waitForTimeout(500);
  await t.click('#cancel'); await t.waitForSelector('#go');
  await t.waitForTimeout(1000);
  assert.equal(n.dels().length, 0, 'no DELETE while the POST may still be on its way');
  n.hold = null; release();
  await queueEmpty(t);
  const sids = [...new Set(n.alerts().map(a => a.body.sequence_id))];
  const dels = n.dels();
  assert.equal(dels.length, sids.length);
  for (const d of dels) {
    const posts = n.log.filter(x => x.kind === 'json' && x.body.sequence_id === d.sid);
    assert.ok(posts.every(p => p.t <= d.t), 'DELETE strictly after its POST finished');
  }
  await close(o, m, t);
});

test('offline teacher: alerts wait in the queue and go out when back online', async () => {
  const n = new H.FakeNtfy(), { o, m, tl } = await world(n);
  const t = await H.phone(browser, srv.base, n, { time: Date.now() });
  n.down = true;
  await H.teacherStart(t, tl);
  await t.waitForTimeout(500);
  assert.equal(n.alerts().length, 0);
  assert.equal((await t.evaluate(() => JSON.parse(localStorage.getItem('alertq')))).length, 2);
  n.down = false;
  await t.clock.fastForward('00:00:20');
  await queueEmpty(t);
  assert.equal(n.alerts().length, 2);
  await close(o, m, t);
});

test('manager board shows only her gan, the 12-hour note and her alert channel', async () => {
  const n = new H.FakeNtfy();
  const o = await H.phone(browser, srv.base, n);
  const { gans } = await H.makeCouncil(o, { gans: ['גן רימון', 'גן תאנה'] });
  n.inject(gans[1].t, { v: 1, k: 'out', id: 'other1', by: 'זרה', dest: 'ים', kids: 30, staff: 4, start: Date.now(), eta: null, r: Date.now() + 3600000, at: Date.now() });
  const m = await H.phone(browser, srv.base, n);
  const tl = await H.managerSetup(m, gans[0]);
  const t = await H.phone(browser, srv.base, n);
  await H.teacherStart(t, tl, { dest: 'ספרייה' });
  await m.goto(gans[0].link + '&dash'); await m.waitForSelector('.db');
  await m.waitForFunction(() => /ספרייה/.test(document.querySelector('.db').innerText));
  const txt = await m.locator('.db').innerText();
  assert.doesNotMatch(txt, /(^|\s)זרה(\s|$)|30 ילדים/);
  assert.match(txt, /12 השעות האחרונות/);
  assert.equal(await m.locator(`.sub[data-topic="${gans[0].mt}"]`).count(), 1);
  assert.deepEqual([...o.errors, ...m.errors, ...t.errors], []);
  await close(o, m, t);
});
