// One-page Hebrew pitch for the council: node tools/pitch.js -> docs/pitch.html (self-contained) + docs/pitch.pdf
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const H = require('../tests/offline/helpers');
const SH = path.join(__dirname, '..', 'docs', 'shots'), TMP = path.join(__dirname, '..', 'node_modules', '.pitch');
fs.mkdirSync(TMP, { recursive: true });
const img = (f, w = 300) => {
  const out = path.join(TMP, f.replace('.png', `-${w}.jpg`));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(SH, f), '-vf', `scale=${w * 2}:-1`, '-q:v', '5', out]);
  return `data:image/jpeg;base64,${fs.readFileSync(out).toString('base64')}`;
};
const phone = (f, cap) => `<figure class="ph"><img src="${img(f)}" alt="${cap}"><figcaption>${cap}</figcaption></figure>`;

const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>יוצאים לטיול – מועצה · לקב"ט</title>
<style>
:root{--ink:#1c1b3a;--mut:#4b4a6b;--pri:#4c3bd9;--red:#be123c;--grn:#047857}
*{box-sizing:border-box}body{margin:0;font-family:'Rubik','Noto Sans Hebrew','Segoe UI',Arial,sans-serif;color:var(--ink);background:#f6f5ff;line-height:1.55}
.wrap{max-width:1000px;margin:0 auto;padding:0 24px}
header{background:linear-gradient(150deg,#1e1b4b,#3730a3 55%,#6d28d9);color:#fff;padding:54px 0 64px}
header .tag{display:inline-block;background:rgba(255,255,255,.14);padding:6px 14px;border-radius:99px;font-size:15px;font-weight:600}
h1{font-size:44px;line-height:1.15;margin:18px 0 12px}h1 em{font-style:normal;color:#fda4af}
header p{font-size:21px;max-width:640px;color:#e0e7ff;margin:0}
section{padding:46px 0}h2{font-size:31px;margin:0 0 8px}.lead{color:var(--mut);font-size:18px;margin:0 0 26px}
.worry{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
.worry div{background:#fff;border-radius:18px;padding:18px 20px;border-inline-start:6px solid var(--red);box-shadow:0 6px 18px rgba(28,27,58,.06);font-size:17.5px}
.worry b{display:block;font-size:19px;margin-bottom:2px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;counter-reset:s}
.step{background:#fff;border-radius:22px;padding:20px;box-shadow:0 10px 26px rgba(28,27,58,.07);text-align:center}
.step:before{counter-increment:s;content:counter(s);display:grid;place-items:center;width:42px;height:42px;margin:0 auto 8px;border-radius:50%;background:var(--pri);color:#fff;font-weight:800;font-size:21px}
.step h3{margin:0 0 4px;font-size:20px}.step p{margin:0 0 12px;color:var(--mut);font-size:16px}
.ph{margin:0}.ph img{width:100%;max-width:240px;border-radius:26px;border:7px solid #0b0b14;box-shadow:0 14px 30px rgba(28,27,58,.25);display:block;margin:0 auto}
.ph figcaption{font-size:15px;color:var(--mut);margin-top:10px;text-align:center;font-weight:600}
.gal{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.alerts{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.alerts div{background:#fff;border-radius:18px;padding:18px;box-shadow:0 6px 18px rgba(28,27,58,.06)}
.alerts b{display:block;font-size:18px}.alerts span{color:var(--mut);font-size:16px}
.alerts .t{font-size:14px;font-weight:700;color:var(--pri);text-transform:none;margin-bottom:4px}
.two{display:grid;grid-template-columns:1.25fr 1fr;gap:30px;align-items:center}
ul.ok{list-style:none;padding:0;margin:0}ul.ok li{padding:9px 34px 9px 0;position:relative;font-size:17.5px}
ul.ok li:before{content:"✓";position:absolute;right:0;top:7px;width:24px;height:24px;border-radius:50%;background:#d1fae5;color:var(--grn);display:grid;place-items:center;font-weight:800;font-size:14px}
.cost{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.cost div{background:#fff;border-radius:18px;padding:20px;text-align:center;box-shadow:0 6px 18px rgba(28,27,58,.06)}
.cost b{display:block;font-size:34px;color:var(--grn)}.cost span{color:var(--mut)}
.note{background:#fff7ed;border:1px solid #fed7aa;border-radius:16px;padding:14px 18px;color:#7c2d12;font-size:15.5px;margin-top:16px}
.cta{background:linear-gradient(150deg,#1e1b4b,#4c1d95);color:#fff;border-radius:28px;padding:34px;text-align:center}
.cta h2{color:#fff}.cta p{color:#ddd6fe;font-size:19px;margin:6px 0 0}
footer{text-align:center;color:var(--mut);font-size:14px;padding:26px 0 40px}
@media(max-width:760px){h1{font-size:32px}.worry,.steps,.alerts,.two,.cost{grid-template-columns:1fr}.gal{grid-template-columns:repeat(2,1fr)}}
@media print{body{background:#fff}section{padding:26px 0;break-inside:avoid}header{padding:34px 0 40px}.step,.ph,.alerts div,.worry div{break-inside:avoid}}
</style></head><body>
<header><div class="wrap"><span class="tag">לקב"ט המועצה</span>
<h1>כל קבוצה שיוצאת מגן – <em>ידועה</em>.<br>כל איחור – מתריע.</h1>
<p>מסך אחד שמראה לקב"ט את כל הגנים במועצה: מי בחוץ, כמה ילדים, מי מאחרת, ואיפה חזרו פחות ילדים. בלי הדרכה לצוות ובלי תחזוקה.</p></div></header>

<section><div class="wrap"><h2>מה מדיר שינה מעיני הקב"ט</h2><p class="lead">בוקר רגיל: עשרות גנים, כמה קבוצות בחוץ, ואין תמונה אחת שמראה את כולן.</p>
<div class="worry">
<div><b>קבוצה יצאה, ואף אחד לא יודע</b>טיול קצר לגינה ליד הגן לא מגיע לאף רשימה.</div>
<div><b>חזרו פחות ילדים</b>מגלים את זה מאוחר מדי, בטלפון, בשרשרת של הודעות.</div>
<div><b>איחור שאף אחד לא שם לב אליו</b>עברה חצי שעה משעת החזרה, ואף אחד לא התקשר.</div>
<div><b>אחרי אירוע: "מתי יצאו? כמה היו?"</b>אין תיעוד מסודר. כל אחד זוכר משהו אחר.</div>
</div></div></section>

<section style="background:#fff"><div class="wrap"><h2>איך זה עובד – 3 צעדים</h2><p class="lead">הקב"ט מקים פעם אחת. אחר כך הכול קורה לבד.</p>
<div class="steps">
<div class="step"><h3>הקב"ט מוסיף גנים</h3><p>שם הגן, המנהלת והטלפון. כל גן מקבל קישור משלו, שנשלח למנהלת בוואטסאפ.</p>${phone('03-gans.png', 'הוספת גנים, אחד אחד')}</div>
<div class="step"><h3>הגננת לוחצת "יוצאים"</h3><p>לאן, כמה ילדים, מתי חוזרים. בחזרה: "חזרנו לגן". כפתורים גדולים, בלי סיסמה.</p>${phone('11-teacher-out.png', 'המסך של הגננת')}</div>
<div class="step"><h3>הקב"ט רואה הכול</h3><p>לוח מועצה חי: גן עם איחור או חוסר בילדים קופץ ראשון ובאדום.</p>${phone('04-council-board.png', 'לוח המועצה')}</div>
</div></div></section>

<section><div class="wrap"><h2>מה הקב"ט רואה</h2><p class="lead">כמה לוחות פשוטים ובהירים. כל אחד עונה על שאלה אחת.</p>
<div class="gal">
${phone('04-council-board.png', 'כל הגנים במבט אחד')}
${phone('05-late-board.png', 'איחורים וחוסרים – מה דחוף')}
${phone('06-gan-board.png', 'לוח לפי גן + התקשרות')}
${phone('15-history.png', 'דוחות לפי חודש (Firebase)')}
</div></div></section>

<section style="background:#fff"><div class="wrap"><h2>התראות לטלפון, גם כשהאפליקציה סגורה</h2><p class="lead">דרך אפליקציית ntfy החינמית. הרשמה בלחיצה אחת.</p>
<div class="alerts">
<div><div class="t">בשעת החזרה</div><b>לגננת: "הגיע זמן החזרה"</b><span>תזכורת לסמן "חזרנו לגן".</span></div>
<div><div class="t">15 דקות אחרי</div><b>למנהלת ולקב"ט: "קבוצה עוד לא חזרה"</b><span>עם שם הגננת, היעד, מספר הילדים וכפתור לפתיחת הלוח.</span></div>
<div><div class="t">מיד</div><b>"חסרים ילדים"</b><span>כשחוזרים פחות ילדים משיצאו. התראה דחופה למנהלת ולקב"ט.</span></div>
</div><p class="lead" style="margin-top:16px">הקבוצה חזרה בזמן? ההתראה מתבטלת לבד, ואף אחד לא מוטרד סתם.</p></div></section>

<section><div class="wrap two"><div><h2>אפס הדרכה לצוות</h2><p class="lead">גננות לא צריכות עוד מערכת. הן צריכות שני כפתורים.</p>
<ul class="ok"><li>נפתח מקישור בוואטסאפ, בלי התקנה ובלי סיסמה</li><li>כפתורים גדולים, עברית, ניגודיות גבוהה</li><li>מתאים לקוראי מסך ולמקלדת (נבדק בכלי נגישות)</li><li>עובד גם כשהקליטה חלשה, ושולח כשהרשת חוזרת</li></ul></div>
${phone('12-teacher-trip.png', 'הגננת בטיול: כפתור אחד לחזרה')}</div></section>

<section style="background:#fff"><div class="wrap two"><div><h2>פרטיות</h2>
<ul class="ok"><li><b>אף פעם לא נשמרים שמות ילדים.</b> רק מספר ילדים, שם הגננת והיעד.</li><li>כל גן מקבל ערוץ אקראי משלו. רק מי שיש לו את הקישור רואה.</li><li>מנהלת רואה רק את הגן שלה. רק הקב"ט רואה את כל המועצה, עם קוד אישי.</li><li>בלי מסד נתונים: הכול נמחק אחרי 12 שעות. עם Firebase: הרשאות לפי תפקיד, ו-84 בדיקות אבטחה.</li></ul></div>
${phone('07-officer-alerts.png', 'הרשמה להתראות')}</div></section>

<section><div class="wrap"><h2>עלות ותחזוקה</h2><p class="lead">אתר פשוט. בלי שרת, בלי חוזה ובלי צוות תמיכה.</p>
<div class="cost"><div><b>0 ₪</b><span>במצב בלי מסד נתונים</span></div><div><b>0 ₪</b><span>במצב Firebase, בשכבה החינמית, עם היסטוריה ודוחות</span></div><div><b>2 דקות</b><span>להקמת מועצה, ועוד דקה לכל גן</span></div></div>
<div class="note"><b>חשוב לדעת:</b> שירות ההתראות החינמי מוגבל ל-250 הודעות ביום לכל רשת. כשהגננות שולחות מהטלפון שלהן (סלולרי) יש מרווח גדול. אם כל המועצה גולשת מאותה רשת WiFi, הקיבולת היא כ-30 טיולים ביום. למועצה גדולה: מנוי ntfy בתשלום או שרת של המועצה.</div>
</div></section>

<section><div class="wrap"><div class="cta"><h2>מתחילים בפיילוט: 3 גנים, שבועיים</h2><p>הקב"ט מקים את המועצה, שולח שלושה קישורים, ורואה את הלוח מתמלא.</p></div></div></section>
<footer>יוצאים לטיול – מועצה</footer>
</body></html>`;
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'pitch.html'), html);
(async () => {
  const b = await H.launch(), p = await b.newPage();
  await p.setContent(html, { waitUntil: 'load' });
  await p.pdf({ path: path.join(__dirname, '..', 'docs', 'pitch.pdf'), format: 'A4', printBackground: true, margin: { top: '0', bottom: '0', left: '0', right: '0' } });
  await p.setViewportSize({ width: 1100, height: 900 }); await p.screenshot({ path: path.join(TMP, 'pitch.png'), fullPage: true });
  await b.close(); console.log('docs/pitch.html', (html.length / 1024 | 0) + 'KB');
})();
