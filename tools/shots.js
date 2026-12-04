// node tools/shots.js -> docs/shots/*.png (phone size, offline, ntfy mocked)
const path = require('path');
const { H, GANS, seed } = require('./demo');
const OUT = path.join(__dirname, '..', 'docs', 'shots');
(async () => {
  const srv = await H.startServer(), browser = await H.launch(), n = new H.FakeNtfy();
  const shot = async (p, name, full = false) => { await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.visibility = 'hidden'; document.activeElement?.blur(); }); await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, name + '.png'), fullPage: full }); console.log(name); };
  const o = await H.phone(browser, srv.base, n);
  await o.open(''); await shot(o, '01-welcome');
  await o.click('#asOfficer');
  await o.fill('#kName', 'מועצה אזורית עמק השלום'); await o.fill('#kWho', 'יוסי לוי'); await o.fill('#kPhone', '050-1234567');
  await o.fill('#kPin', '2468'); await o.fill('#kPin2', '2468');
  await o.evaluate(() => scrollTo(0, 0)); await shot(o, '02-officer-setup', true);
  const { council, gans } = await H.makeCouncil(o, { name: 'מועצה אזורית עמק השלום', gans: GANS });
  await o.evaluate(() => { ov = 'gans'; render('officer'); }); await shot(o, '03-gans');
  seed(n, gans);
  await o.evaluate(() => { ov = 'board'; render('officer'); }); await o.waitForSelector('.grow'); await shot(o, '04-council-board');
  await o.evaluate(() => { ov = 'late'; render('officer'); }); await shot(o, '05-late-board');
  await o.evaluate(id => { ov = 'gan:' + id; render('officer'); }, gans[0].id); await shot(o, '06-gan-board');
  await o.evaluate(() => { ov = 'alerts'; render('officer'); }); await shot(o, '07-officer-alerts');
  // manager of גן תאנה
  const m = await H.phone(browser, srv.base, n);
  await m.goto(gans[1].link + '&setup'); await m.waitForSelector('#app > *');
  await m.fill('#pin', gans[1].code); await m.click('#unlock'); await m.waitForSelector('#teachers');
  for (const t of ['שירה', 'מיכל', 'רותם']) { await m.fill('#teachers', t); await m.click('#tAdd'); }
  await shot(m, '08-manager-setup');
  await m.click('#save'); await m.waitForSelector('#lnk, #share, #copy');
  const tl = await m.evaluate(() => linkFor(teacherCfg(cfg)));
  await m.goto(gans[1].link + '&dash'); await m.waitForSelector('.db'); await shot(m, '09-manager-board');
  // teacher
  const t = await H.phone(browser, srv.base, n);
  await t.goto(tl); await t.waitForSelector('.name'); await shot(t, '10-teacher-pick');
  await t.locator('.name', { hasText: 'רותם' }).click(); await t.waitForSelector('#dest');
  await t.fill('#dest', 'גן החיות'); await t.fill('#kids', '14'); await t.fill('#staff', '3');
  await shot(t, '11-teacher-out');
  await t.click('#go'); await H.backFromChat(t); await t.waitForSelector('#back');
  await t.evaluate(() => { const x = LS.get('trip'); x.start -= 47 * 60000; LS.set('trip', x); }); await t.goto('about:blank');
  const t2 = await t.context().newPage(); await t2.goto(tl); await t2.waitForSelector('#back'); await t2.waitForTimeout(1200); await shot(t2, '12-teacher-trip');
  await t2.fill('#kidsBack', '14'); await t2.click('#back'); await H.backFromChat(t2); await shot(t2, '13-teacher-done');
  await browser.close(); srv.stop();
})().catch(e => { console.error(e); process.exit(1); });
