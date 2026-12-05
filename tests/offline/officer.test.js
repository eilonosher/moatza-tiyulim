// קב"ט flows: council setup, gans, links, council / gan / late boards (ntfy mocked, iPhone 13)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./helpers');

let srv, browser;
before(async () => { srv = await H.startServer(); browser = await H.launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

const HOUR = 3600000;
const ev = (o = {}) => { const now = Date.now(); return { v: 1, k: 'out', id: 'trip' + Math.random().toString(36).slice(2, 10), by: 'רותי', dest: 'הגינה', kids: 20, staff: 3, start: now - HOUR, eta: null, r: now + HOUR, at: now - HOUR, ...o }; };

test('welcome screen offers officer setup and link paste; bad pasted link is refused', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  await p.open('');
  assert.equal(await p.evaluate(() => document.body.dataset.screen), 'welcome');
  assert.match(await p.locator('#asOfficer').innerText(), /אני הקב"ט/);
  await p.fill('#paste', 'https://example.com/nothing'); await p.click('#pasteGo');
  assert.match(await p.toast(), /לא נראה כמו קישור/);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('council setup validates every field', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  await p.open(''); await p.click('#asOfficer');
  const tryCreate = async () => { await p.click('#kCreate'); return p.toast(); };
  assert.match(await tryCreate(), /שם המועצה/);
  await p.fill('#kName', '   '); assert.match(await tryCreate(), /שם המועצה/);
  await p.fill('#kName', 'מועצה'); await p.fill('#kPhone', '12');
  assert.match(await tryCreate(), /טלפון/);
  await p.fill('#kPhone', '0501234567'); await p.fill('#kPin', '12');
  assert.match(await tryCreate(), /4 עד 8/);
  await p.fill('#kPin', '1234'); await p.fill('#kPin2', '1235');
  assert.match(await tryCreate(), /לא זהים/);
  await p.check('[name=mode][value=fb]');
  assert.equal(await p.locator('#fbBox').isVisible(), true);
  await p.fill('#kPin2', '1234'); await p.fill('#fbCfg', 'not a config');
  assert.match(await tryCreate(), /Firebase/);
  await p.check('[name=mode][value=ntfy]');
  assert.equal(await p.locator('#fbBox').isVisible(), false);
  assert.equal(await p.evaluate(() => localStorage.getItem('council')), null, 'nothing saved before a valid form');
  await p.context().close();
});

test('officer creates council, adds gans with own topics/codes, default phone is his', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  const { council, gans } = await H.makeCouncil(p, { gans: ['גן רימון', 'גן תאנה', 'גן זית'] });
  assert.equal(council.gans.length, 3);
  assert.equal(new Set(gans.map(g => g.t)).size, 3, 'each gan has its own data topic');
  assert.equal(new Set(gans.map(g => g.mt)).size, 3, 'each gan has its own manager alert topic');
  for (const g of gans) {
    assert.match(g.t, /^mzg[a-z0-9]{24}$/); assert.match(g.code, /^\d{6}$/);
    assert.ok(g.msg.includes(g.link) && g.msg.includes(g.code), 'manager message has link and code');
  }
  assert.ok(council.gans.every(g => g.ph === '050-1234567'), 'default phone = officer phone');
  assert.notEqual(council.p, '2468', 'officer code is stored hashed');
  // duplicates and bad phones are refused
  await p.fill('#gName', 'גן רימון'); await p.fill('#gMgr', 'x'); await p.click('#gAdd');
  assert.match(await p.toast(), /כבר יש גן/);
  await p.fill('#gName', 'גן חדש'); await p.fill('#gPhone', 'abc'); await p.click('#gAdd');
  assert.match(await p.toast(), /טלפון/);
  await p.fill('#gName', ''); await p.click('#gAdd');
  assert.match(await p.toast(), /שם הגן/);
  // WhatsApp send opens wa.me with the manager message
  await p.locator('.card.gan').first().locator('.send').click();
  await p.waitForURL(/wa\.me/);
  assert.ok(decodeURIComponent(p.url()).includes(gans[0].link));
  await p.goBack(); await p.waitForSelector('#app > *');
  // removal
  await p.evaluate(() => { ov = 'gans'; render('officer'); });
  await p.locator('.card.gan', { hasText: 'גן זית' }).locator('.del').click();
  assert.equal(await p.locator('.card.gan').count(), 2);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('officer area is locked by code on a new session; wrong code refused; backup link restores council on another phone', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  await H.makeCouncil(p, { gans: ['גן רימון'] });
  const backup = await p.evaluate(() => officerLink());
  await p.context().close();
  const q = await H.phone(browser, srv.base, n);
  await q.goto(backup); await q.waitForSelector('#kIn');
  assert.ok(!(await q.url()).includes('#k='), 'private link is removed from the address bar');
  await q.fill('#kIn', '1111'); await q.click('#kGo');
  assert.match(await q.toast(), /לא נכון/);
  await q.fill('#kIn', '2468'); await q.press('#kIn', 'Enter');
  await q.waitForSelector('.grow');
  assert.match(await q.locator('.grow').innerText(), /גן רימון/);
  await q.context().close();
});

test('council board: totals, one row per gan, late gan first and red, missing children red, 12h note', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  const { gans } = await H.makeCouncil(p, { gans: ['גן א', 'גן ב', 'גן ג', 'גן ד'] });
  const [a, b, c, d] = gans;
  n.inject(a.t, ev({ kids: 12 }));                                   // out, on time
  n.inject(c.t, ev({ kids: 9, by: 'שירה', r: Date.now() - 25 * 60000 })); // late
  const m = ev({ kids: 15 }); n.inject(d.t, m); n.inject(d.t, { ...m, k: 'back', back: 14, at: Date.now() }); // missing child
  // גן ג has its own reports phone; the others send to the officer's own number
  await p.evaluate(() => { saveCouncil({ ...council, gans: council.gans.map(g => g.n === 'גן ג' ? { ...g, ph: '052-7654321' } : g) }); ov = 'board'; render('officer'); });
  await p.waitForFunction(() => document.querySelectorAll('.grow').length === 4 && !document.querySelector('.bs.wait'));
  const rows = await p.locator('.grow').evaluateAll(els => els.map(e => ({ n: e.querySelector('b').textContent, cls: e.className, t: e.innerText })));
  assert.equal(rows[0].n, 'גן ג'); assert.match(rows[0].cls, /lvl3/); assert.match(rows[0].t, /מאחרת/);
  assert.equal(rows[1].n, 'גן ד'); assert.match(rows[1].t, /חסרים ילדים/);
  assert.equal(rows[2].n, 'גן א'); assert.match(rows[2].cls, /lvl2/);
  assert.equal(rows[3].n, 'גן ב'); assert.match(rows[3].t, /בגן/);
  assert.equal(await p.locator('.kpis div').nth(0).locator('b').innerText(), '2');
  assert.equal(await p.locator('.kpis div').nth(1).locator('b').innerText(), '21');
  assert.equal(await p.locator('.kpis div').nth(2).locator('b').innerText(), '1');
  assert.match(await p.locator('.bs h1').innerText(), /2 גנים צריכים תשומת לב/);
  assert.match(await p.locator('.only').innerText(), /12 השעות האחרונות/);
  const bg = await p.locator('.grow.lvl3').first().evaluate(e => getComputedStyle(e).backgroundColor);
  assert.equal(bg, 'rgb(254, 226, 226)', 'late row is red');
  // all gans fetched in ONE request (ntfy request budget)
  const polls = n.log.filter(x => x.kind === 'poll');
  assert.ok(polls.length >= 1 && polls.every(x => x.topics.length === 4));
  // per-gan board shows only that gan
  await p.locator('.grow', { hasText: 'גן ג' }).click();
  await p.waitForSelector('#toAll');
  assert.match(await p.locator('.db').innerText(), /שירה/);
  assert.match(await p.locator('.bs.red').innerText(), /קבוצה מאחרת/);
  assert.equal(await p.locator('a.call[href="tel:+972527654321"]').count(), 1, 'call the manager');
  await p.evaluate(id => { ov = 'gan:' + id; render('officer'); }, b.id); await p.waitForSelector('#toAll');
  assert.equal(await p.locator('a.call').count(), 0, 'no button that dials the officer himself');
  await p.click('#toAll'); await p.waitForSelector('.grow');
  // late / missing board
  await p.click('[data-tab=late]');
  await p.waitForFunction(() => /מאחרת/.test(document.querySelector('.bs h1')?.textContent || ''));
  assert.match(await p.locator('.bs h1').innerText(), /^קבוצה אחת מאחרת · חוסר בילדים בקבוצה אחת$/);
  assert.match(await p.locator('.db').innerText(), /חזרו 14 מתוך 15/);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('council board: all calm, empty council, relay down, rate limited', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  await H.makeCouncil(p, { gans: [] });
  await p.evaluate(() => { ov = 'board'; render('officer'); });
  await p.waitForSelector('.card.empty');
  await p.click('.card.empty [data-tab=gans]'); await p.waitForSelector('#gAdd');
  await p.fill('#gName', 'גן שקט'); await p.click('#gAdd');
  await p.click('[data-tab=board]');
  await p.waitForFunction(() => document.querySelector('.bs')?.classList.contains('green'));
  assert.match(await p.locator('.bs h1').innerText(), /כל הקבוצות בגנים/);
  n.down = true;
  await p.evaluate(() => { ov = 'board'; render('officer'); });
  await p.waitForFunction(() => /אין חיבור/.test(document.querySelector('.live')?.textContent || ''));
  n.down = false; n.status = 429;
  await p.evaluate(() => { render('officer'); });
  await p.waitForFunction(() => DATA.poll > 30000);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('hostile data from the relay is escaped and foreign topics ignored', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  const { gans } = await H.makeCouncil(p, { gans: ['<img src=x onerror=window.pwn=1>'] });
  n.inject(gans[0].t, ev({ by: '<script>window.pwn=2</script>', dest: '<b onmouseover=x>' }));
  n.msgs.push({ id: 'bad', time: 1, event: 'message', topic: gans[0].t, message: '{not json' });
  n.msgs.push({ id: 'bad2', time: 1, event: 'message', topic: gans[0].t, message: JSON.stringify({ v: 1, k: 'out', id: 'x', kids: 'lots', r: 'soon' }) });
  await p.evaluate(() => { ov = 'board'; render('officer'); });
  await p.waitForSelector('.grow');
  await p.locator('.grow').click(); await p.waitForSelector('.gc');
  assert.equal(await p.evaluate(() => window.pwn), undefined);
  assert.equal(await p.locator('.db script, .db img[src=x]').count(), 0);
  assert.match(await p.locator('.db').innerText(), /<script>/);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('alerts screen: ntfy subscribe link for Android, channel name for iPhone, test alert', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n, { device: 'Pixel 7' });
  const { council } = await H.makeCouncil(p, { gans: ['גן א'] });
  await p.click('[data-tab=alerts]'); await p.waitForSelector('#testA');
  assert.equal(await p.locator(`a[href="ntfy://ntfy.sh/${council.kt}"]`).count(), 1);
  assert.ok((await p.locator('.sub').innerText()).includes(council.kt));
  await p.click('#testA');
  await p.waitForFunction(() => !localStorage.getItem('alertq'));
  const a = n.alerts({ topic: council.kt });
  assert.equal(a.length, 1); assert.equal(a[0].body.delay, undefined, 'test alert is immediate');
  await p.context().close();
});
