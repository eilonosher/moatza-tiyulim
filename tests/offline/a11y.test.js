// Accessibility: axe on every screen (no serious/critical issues), labels, focus, reduced motion, decorative icons hidden
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { AxeBuilder } = require('@axe-core/playwright');
const H = require('./helpers');

let srv, browser;
before(async () => { srv = await H.startServer(); browser = await H.launch(); });
after(async () => { await browser?.close(); srv?.stop(); });

const issues = [];
async function axe(p, name) {
  await p.waitForTimeout(400);
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const bad = r.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  issues.push(...bad.map(v => `${name}: ${v.id} – ${v.nodes.slice(0, 3).map(n => n.target.join(' ') + ' ' + (n.any[0]?.message || '').slice(0, 90)).join(' | ')}`));
  // every visible form control has a label
  const unlabeled = await p.evaluate(() => [...document.querySelectorAll('input:not([type=hidden]), select, textarea')]
    .filter(e => e.offsetParent && !e.labels?.length && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map(e => e.id || e.outerHTML.slice(0, 60)));
  if (unlabeled.length) issues.push(name + ': inputs without label ' + unlabeled);
  const loudSvg = await p.evaluate(() => [...document.querySelectorAll('svg')].filter(s => s.getAttribute('aria-hidden') !== 'true' && !s.getAttribute('role')).length);
  if (loudSvg) issues.push(name + ': ' + loudSvg + ' icons not aria-hidden');
}

test('every screen passes axe (officer, manager, teacher)', async () => {
  const n = new H.FakeNtfy(), o = await H.phone(browser, srv.base, n);
  await o.open(''); await axe(o, 'welcome');
  await o.click('#asOfficer'); await axe(o, 'council setup');
  const { gans } = await H.makeCouncil(o, { gans: ['גן רימון', 'גן תאנה'] });
  n.inject(gans[0].t, { v: 1, k: 'out', id: 'late1', by: 'רותי', dest: 'יער', kids: 12, staff: 2, start: Date.now() - 7200000, eta: null, r: Date.now() - 1800000, at: Date.now() - 7200000 });
  await axe(o, 'gans');
  for (const tab of ['board', 'late', 'alerts']) { await o.click(`[data-tab=${tab}]`); await axe(o, tab); }
  await o.click('[data-tab=board]'); await o.locator('.grow').first().click(); await o.waitForSelector('#toAll'); await axe(o, 'gan board');
  await o.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('kKey'); render('officer'); }); await axe(o, 'officer lock');
  const m = await H.phone(browser, srv.base, n);
  await m.goto(gans[0].link + '&setup'); await m.waitForSelector('#pin'); await axe(m, 'manager lock');
  const tl = await H.managerSetup(m, gans[0]); await axe(m, 'manager setup done');
  await m.goto(gans[0].link + '&dash'); await m.waitForSelector('.db'); await axe(m, 'manager board');
  const t = await H.phone(browser, srv.base, n);
  await t.goto(tl); await t.waitForSelector('.name'); await axe(t, 'teacher pick');
  await t.locator('.name').first().click(); await t.waitForSelector('#go'); await axe(t, 'teacher home');
  await H.teacherStart(t, tl); await axe(t, 'trip');
  await t.fill('#kidsBack', '20'); await t.click('#back'); await H.backFromChat(t); await axe(t, 'done');
  await Promise.all([o, m, t].map(p => p.context().close()));
  assert.deepEqual(issues, []);
});

test('keyboard focus is visible and motion respects reduced-motion', async () => {
  const n = new H.FakeNtfy(), p = await H.phone(browser, srv.base, n);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.open(''); await p.click('#asOfficer');
  await p.focus('#kName');
  const ol = await p.evaluate(() => getComputedStyle(document.activeElement.closest('.inp') || document.activeElement).outlineStyle + '|' + getComputedStyle(document.activeElement).outlineStyle);
  assert.ok(/solid|auto/.test(ol), 'focus outline: ' + ol);
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'kWho');
  const anim = await p.evaluate(() => [...document.querySelectorAll('*')].map(e => parseFloat(getComputedStyle(e).animationDuration) || 0).filter(d => d > 0.02).length);
  assert.equal(anim, 0, 'no animations with reduced motion');
  assert.equal(await p.evaluate(() => document.documentElement.dir + document.documentElement.lang), 'rtlhe');
  await p.context().close();
});
