// Silent guide video for the קב"ט: node tools/video.js -> docs/guide-video.mp4
// Playwright records the phone screen (offline, ntfy mocked); Hebrew captions and the phone frame are drawn by Chrome as PNGs and put together with ffmpeg.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { devices } = require('playwright-core');
const { H, GANS, seed } = require('./demo');
const OUT = path.join(__dirname, '..', 'docs'), TMP = path.join(__dirname, '..', 'node_modules', '.video');
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
const W = 1080, HH = 1920, SW = 700, SH = Math.round(700 * 664 / 390), SX = (W - SW) / 2, SY = 400;
const FONT = `font-family:'Rubik','Noto Sans Hebrew','Arial',sans-serif`;

(async () => {
  const srv = await H.startServer(), browser = await H.launch(), n = new H.FakeNtfy();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', locale: 'he-IL', timezoneId: 'Asia/Jerusalem', recordVideo: { dir: TMP, size: { width: 390, height: 664 } } });
  await ctx.route(/^https:\/\/ntfy\.sh\//, r => n.handle(r));
  await ctx.route(/gstatic\.com\/firebasejs\//, r => r.abort());
  const t0 = Date.now(), caps = [];
  const p = await ctx.newPage(); p.on('dialog', d => d.accept());
  const cap = (title, sub = '') => { if (caps.length) caps.at(-1).end = (Date.now() - t0) / 1000; caps.push({ title, sub, start: (Date.now() - t0) / 1000 }); };
  const wait = ms => p.waitForTimeout(ms);
  // a soft circle where the finger taps
  const tap = async sel => {
    const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); const b = await el.boundingBox();
    await p.evaluate(({ x, y }) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x - 28}px;top:${y - 28}px;width:56px;height:56px;border-radius:50%;background:rgba(99,102,241,.35);border:3px solid rgba(99,102,241,.8);z-index:99999;pointer-events:none;transition:transform .5s,opacity .5s`; document.body.appendChild(d); setTimeout(() => { d.style.transform = 'scale(1.6)'; d.style.opacity = '0'; }, 250); setTimeout(() => d.remove(), 900); }, { x: b.x + b.width / 2, y: b.y + b.height / 2 });
    await wait(450); await el.click(); await wait(500);
  };
  const type = async (sel, text) => { await p.locator(sel).click(); await p.locator(sel).pressSequentially(text, { delay: 55 }); await wait(200); };
  const scroll = async (y, ms = 1200) => { await p.evaluate(({ y, ms }) => new Promise(r => { const s = scrollY, t = performance.now(); const f = now => { const k = Math.min(1, (now - t) / ms); scrollTo(0, s + (y - s) * k * (2 - k)); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }), { y, ms }); await wait(300); };
  const glow = async (sel, ms = 1800) => { await p.locator(sel).first().evaluate((e, ms) => { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); e.animate([{ boxShadow: '0 0 0 0 rgba(99,102,241,.0)' }, { boxShadow: '0 0 0 8px rgba(99,102,241,.55)' }, { boxShadow: '0 0 0 0 rgba(99,102,241,.0)' }], { duration: 900, iterations: Math.ceil(ms / 900) }); }, ms); await wait(ms); };

  await p.goto(srv.base); await p.waitForSelector('#asOfficer');
  cap('יוצאים לטיול – מועצה', 'מדריך קצר לקב"ט'); await wait(2600);
  cap('1. מקימים את המועצה', 'פעם אחת, שתי דקות'); await tap('#asOfficer');
  await type('#kName', 'מועצה אזורית עמק השלום'); await type('#kWho', 'יוסי לוי'); await type('#kPhone', '050-1234567');
  await type('#kPin', '2468'); await type('#kPin2', '2468');
  cap('בוחרים איך לשמור', 'בלי מסד נתונים – או Firebase עם דוחות'); await glow('label.mode', 2400);
  await tap('#kCreate'); await p.waitForSelector('#gAdd');
  cap('2. מוסיפים גנים', 'שם הגן, המנהלת, ואיזה טלפון מקבל וואטסאפ'); await wait(800);
  await type('#gName', 'גן רימון'); await type('#gMgr', 'מנהלת רימון'); await glow('#gPhone', 1500); await tap('#gAdd'); await wait(600);
  for (const g of GANS.slice(1)) { await p.fill('#gName', g); await p.fill('#gMgr', 'מנהלת ' + g.split(' ').pop()); await p.click('#gAdd'); await wait(250); }
  await p.evaluate(() => { document.getElementById('toast').style.visibility = 'hidden'; });
  cap('3. שולחים לכל מנהלת את הקישור שלה', 'כפתור אחד – וואטסאפ עם הקישור והקוד'); await glow('.card.gan .send', 3200);
  await p.evaluate(() => { document.getElementById('toast').style.visibility = ''; });
  cap('המנהלת מוסיפה גננות ושולחת להן קישור', 'הגננות לא צריכות הדרכה'); await wait(2600);
  const gans = await p.evaluate(() => council.gans.map(g => ({ n: g.n, t: g.t })));
  seed(n, gans);
  await p.evaluate(() => { ov = 'board'; render('officer'); }); await p.waitForSelector('.grow');
  cap('4. לוח המועצה', 'כל הגנים במבט אחד'); await wait(2800);
  cap('גן עם קבוצה מאחרת – למעלה ובאדום', 'גם גן שחזרו ממנו פחות ילדים'); await scroll(330, 1500); await glow('.grow.lvl3', 2400);
  cap('לוח לפי גן', 'מי בחוץ, כמה ילדים, ומתי חוזרים'); await tap('.grow.lvl3'); await wait(1600); await scroll(500, 1600); await wait(800);
  cap('איחורים וחוסרים', 'מה דחוף עכשיו – עם כפתור התקשרות'); await p.evaluate(() => scrollTo(0, 0)); await tap('[data-tab=late]'); await wait(2600); await scroll(380, 1400); await wait(600);
  cap('5. התראות לטלפון', 'גם כשהאפליקציה סגורה'); await p.evaluate(() => scrollTo(0, 0)); await tap('[data-tab=alerts]'); await wait(2200); await scroll(420, 1500); await wait(900);
  cap('כך מגיעה התראת איחור', 'לגננת בשעת החזרה, למנהלת ולקב"ט אחרי זמן ההמתנה');
  await p.evaluate(() => { scrollTo(0, 0); const d = document.createElement('div'); d.id = 'fakeNote'; d.setAttribute('dir', 'rtl'); d.innerHTML = '<div style="display:flex;gap:10px;align-items:center"><span style="width:34px;height:34px;border-radius:9px;background:#317f6f;color:#fff;display:grid;place-items:center;font-weight:800">n</span><b style="font-size:15px">ntfy · עכשיו</b></div><div style="font-weight:800;margin-top:8px;font-size:16px">⚠️ גן רימון: קבוצה עוד לא חזרה</div><div style="margin-top:4px;font-size:14.5px;color:#334155">רותי (פארק הבנים), 18 ילדים. היו אמורים לחזור ב-14:17. כדאי להתקשר.</div>'; d.style.cssText = 'position:fixed;top:-160px;left:10px;right:10px;background:rgba(255,255,255,.97);border-radius:20px;padding:14px 16px;box-shadow:0 18px 40px rgba(15,23,42,.35);z-index:99999;transition:top .6s cubic-bezier(.2,.9,.3,1.2);font-family:inherit'; document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.top = '12px'; })); });
  await wait(3600);
  cap('לוחצים על ההתראה – ורואים מה קורה', 'הקבוצה חזרה? ההתראה מתבטלת לבד');
  await p.evaluate(() => document.getElementById('fakeNote').remove()); await tap('[data-tab=board]'); await wait(3200);
  cap('בלי הדרכה, בלי תחזוקה, בלי שמות ילדים', 'יוצאים לטיול – מועצה'); await wait(3200);
  caps.at(-1).end = (Date.now() - t0) / 1000;
  const vid = await p.video().path(), tEnd = Date.now(); await ctx.close();

  // captions, frame and background as PNGs
  const art = await browser.newPage({ viewport: { width: W, height: HH } });
  const png = async (html, file, w = W, h = HH) => { await art.setViewportSize({ width: w, height: h }); await art.setContent(`<html dir="rtl" lang="he"><body style="margin:0;background:transparent">${html}</body></html>`); await art.screenshot({ path: file, omitBackground: true }); };
  await png(`<div style="width:${W}px;height:${HH}px;background:linear-gradient(160deg,#1e1b4b,#3730a3 55%,#6d28d9)"><div style="position:absolute;bottom:70px;width:100%;text-align:center;color:#c7d2fe;${FONT};font-size:34px;font-weight:600">יוצאים לטיול – מועצה · מדריך לקב"ט</div></div>`, path.join(TMP, 'bg.png'));
  await png(`<div style="position:absolute;left:${SX - 22}px;top:${SY - 22}px;width:${SW}px;height:${SH}px;border:22px solid #0b0b14;border-radius:64px;box-shadow:0 30px 80px rgba(0,0,0,.45)"></div>`, path.join(TMP, 'frame.png'));
  for (const [i, c] of caps.entries()) await png(`<div style="width:${W}px;height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;${FONT};color:#fff;padding:0 60px;box-sizing:border-box"><div style="font-size:58px;font-weight:800;line-height:1.2">${c.title}</div>${c.sub ? `<div style="font-size:38px;margin-top:18px;color:#ddd6fe;font-weight:500">${c.sub}</div>` : ''}</div>`, path.join(TMP, `c${i}.png`), W, 360);
  await browser.close(); srv.stop();

  // the recorder shows each screen ~3 s after the script reaches it
  const LEAD = 3;
  const vlen = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vid]).toString().trim() || caps.at(-1).end;
  for (const c of caps) { c.start += LEAD; c.end += LEAD; }
  caps[0].start = 0; caps.at(-1).end = Math.min(vlen, (tEnd - t0) / 1000 + LEAD);
  const dur = caps.at(-1).end;
  const inputs = ['-loop', '1', '-t', String(dur), '-i', path.join(TMP, 'bg.png'), '-i', vid, '-loop', '1', '-t', String(dur), '-i', path.join(TMP, 'frame.png')];
  caps.forEach((_, i) => inputs.push('-loop', '1', '-t', String(dur), '-i', path.join(TMP, `c${i}.png`)));
  let f = `[1:v]scale=${SW}:${SH}:flags=lanczos,setpts=PTS-STARTPTS[s];[0:v][s]overlay=${SX}:${SY}[a];[a][2:v]overlay=0:0[b0]`;
  caps.forEach((c, i) => { f += `;[b${i}][${i + 3}:v]overlay=0:24:enable='gte(t,${c.start.toFixed(2)})*lt(t,${c.end.toFixed(2)})'[b${i + 1}]`; });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', f, '-map', `[b${caps.length}]`, '-t', String(dur), '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-preset', 'medium', '-movflags', '+faststart', '-an', path.join(OUT, 'guide-video.mp4')], { stdio: 'inherit' });
  console.log('docs/guide-video.mp4', dur.toFixed(1) + 's', caps.length, 'captions');
})().catch(e => { console.error(e); process.exit(1); });
