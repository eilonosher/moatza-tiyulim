// Firebase-mode screenshots (history & reports) against the emulators:
// firebase emulators:exec --only auth,firestore --project demo-moatza "node tools/shots-fb.js"
const path = require('path');
const { H, GANS } = require('./demo');
const OUT = path.join(__dirname, '..', 'docs', 'shots');
const FS = 'http://127.0.0.1:8085/v1/projects/demo-moatza/databases/(default)/documents';
const val = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v };
async function put(docPath, obj) {
  const r = await fetch(`${FS}/${docPath}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, val(v)])) }) });
  if (!r.ok) throw new Error(await r.text());
}
(async () => {
  const srv = await H.startServer(), browser = await H.launch(), n = new H.FakeNtfy();
  const o = await H.phone(browser, srv.base, n, { fb: true });
  await o.open(''); await o.click('#asOfficer');
  await o.fill('#kName', 'מועצה אזורית עמק השלום'); await o.fill('#kWho', 'יוסי לוי'); await o.fill('#kPhone', '050-1234567');
  await o.fill('#kPin', '2468'); await o.fill('#kPin2', '2468');
  await o.check('[name=mode][value=fb]'); await o.fill('#fbCfg', 'const firebaseConfig = {apiKey: "demo-api-key", projectId: "demo-moatza"};');
  await o.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); });
  await o.screenshot({ path: path.join(OUT, '14-setup-firebase.png'), fullPage: true });
  await o.click('#kCreate'); await o.waitForSelector('#gAdd', { timeout: 20000 });
  for (const g of GANS) { await o.fill('#gName', g); await o.click('#gAdd'); await o.waitForFunction(g => [...document.querySelectorAll('.card.gan b')].some(b => b.textContent === g), g, { timeout: 20000 }); }
  const c = await o.evaluate(() => council);
  const now = new Date(), y = now.getFullYear(), mo = now.getMonth(), month = `${y}-${String(mo + 1).padStart(2, '0')}`;
  const who = ['רותי', 'שירה', 'מיכל', 'נועה', 'דנה', 'אורית'], where = ['פארק הבנים', 'הספרייה', 'גינת הירק', 'חורשת האלונים', 'בית הכנסת', 'הדואר', 'גן החיות'];
  let k = 0;
  for (const [gi, g] of c.gans.entries()) {
    const count = [9, 7, 6, 5, 4, 2][gi];
    for (let i = 0; i < count; i++) {
      k++;
      const day = Math.max(1, Math.min(now.getDate(), 1 + ((i * 3 + gi) % 27)));
      const start = new Date(y, mo, day, 9 + (i % 3), 15).getTime(), r = start + 2 * 3600e3;
      const late = (gi === 0 && i % 4 === 1) || (gi === 2 && i === 3), short = gi === 2 && i === 2;
      const kids = 12 + ((i * 5 + gi) % 12);
      await put(`councils/${c.cid}/gans/${g.id}/trips/h${k}`, { by: who[(gi + i) % 6], dest: where[(gi * 2 + i) % 7], kids, staff: 3, start, eta: null, r, status: 'back', back: short ? kids - 1 : kids, at: r + (late ? 35 * 60000 : -10 * 60000), month, uid: 'seed', late });
    }
  }
  await o.evaluate(() => { ov = 'hist'; render('officer'); });
  await o.waitForFunction(() => /\d/.test(document.querySelector('.kpis b')?.textContent || '') && document.querySelector('.kpis b').textContent !== '…', null, { timeout: 20000 });
  await o.evaluate(() => { document.getElementById('toast').style.visibility = 'hidden'; }); await o.waitForTimeout(600);
  await o.screenshot({ path: path.join(OUT, '15-history.png') });
  console.log('ok', o.errors);
  await browser.close(); srv.stop();
})().catch(e => { console.error(e); process.exit(1); });
