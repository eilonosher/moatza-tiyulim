'use strict';
// Council layer, loaded before app.js: the officer (קב"ט) area, council dashboards,
// late alerts through ntfy scheduled messages, and the data layer (ntfy only, or Firebase).
const GRACE_DEF = 15;
const rnd = (n = 24) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const digits = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b % 10).join('');
const topicOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(v) ? v : '';
const strOk = (v, n) => typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '';
const keyOk = v => typeof v === 'string' && /^[a-z0-9]{20,64}$/.test(v) ? v : '';
const hexOk = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v) ? v : '';
const graceOk = v => { const g = Math.round(+v); return g >= 0 && g <= 240 ? g : GRACE_DEF; };
const FB_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId', 'messagingSenderId'];
function cleanFb(f) {
  if (!f || typeof f !== 'object') return null;
  const o = {};
  for (const k of FB_KEYS) if (typeof f[k] === 'string' && /^[\w.:-]{1,160}$/.test(f[k])) o[k] = f[k];
  return o.apiKey && o.projectId ? o : null;
}
// the web config as pasted from the Firebase console (a JS object, not always valid JSON)
function parseFbConfig(txt) {
  const o = {};
  for (const k of FB_KEYS) { const m = String(txt || '').match(new RegExp(k + '["\']?\\s*:\\s*["\']([^"\']+)["\']')); if (m) o[k] = m[1]; }
  return cleanFb(o);
}

// ---------- gan settings that come from the officer (kept inside the gan link) ----------
function ganExtra(c) {
  const x = { id: keyOk(c.id), mgr: strOk(c.mgr, 40), kn: strOk(c.kn, 60), mt: topicOk(c.mt), kt: topicOk(c.kt), gr: graceOk(c.gr), o: c.o ? 1 : 0, pm: c.pm ? 1 : 0 };
  const fb = cleanFb(c.fb);
  if (fb && keyOk(c.cid)) Object.assign(x, { m: 'fb', fb, cid: keyOk(c.cid), mk: keyOk(c.mk), tk: keyOk(c.tk) });
  return x;
}
// a fresh link from the officer must not wipe what the manager already set up (her teachers, her own code)
function mergeOfficer(cached, c) {
  if (!c.o || !cached || !cached.id || cached.id !== c.id) return c;
  return { ...c, teachers: cached.teachers.length ? cached.teachers : c.teachers, remind: cached.remind, ch: cached.ch, t: cached.t || c.t, ...(cached.pm ? { p: cached.p, pm: 1 } : {}) };
}
// teachers get the link without the manager key
const teacherCfg = c => { const { mk, ...rest } = c; return rest; };
// links inside alerts pass through the relay: no Firebase keys, the phone that opens them already has its own
const alertCfg = c => { const { mk, tk, ...rest } = c; return rest; };

// ---------- the officer's own settings: on this phone, and in his private backup link (#k=) ----------
function cleanCouncil(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const k = strOk(c.k, 60);
  if (!k || !hexOk(c.p) || !topicOk(c.kt)) return null;
  const gans = (Array.isArray(c.gans) ? c.gans : []).map(g => g && typeof g === 'object' && keyOk(g.id) && topicOk(g.t) && topicOk(g.mt)
    ? { id: g.id, n: strOk(g.n, 60) || 'גן', m: strOk(g.m, 40), ph: strOk(g.ph, 20), t: g.t, mt: g.mt, c: /^\d{4,8}$/.test(g.c || '') ? g.c : '', p: hexOk(g.p), mk: keyOk(g.mk), tk: keyOk(g.tk), u: +g.u || 0 } : null).filter(Boolean).slice(0, 300);
  const fb = cleanFb(c.fb);
  return { k, who: strOk(c.who, 40), phone: strOk(c.phone, 20), p: c.p, kt: c.kt, gr: graceOk(c.gr), mode: fb && keyOk(c.cid) ? 'fb' : 'ntfy', fb: fb && keyOk(c.cid) ? fb : null, cid: fb ? keyOk(c.cid) : '', ok: fb ? keyOk(c.ok) : '', gans, old: (Array.isArray(c.old) ? c.old : []).map(g => g && keyOk(g.id) ? { id: g.id, n: strOk(g.n, 60) || 'גן' } : null).filter(Boolean).slice(0, 300), u: +c.u || 0 };
}
const hashK = () => (hashParts().find(x => x.startsWith('k=')) || '').slice(2);
let council = null;
function readCouncil() {
  const cached = cleanCouncil(LS.get('council'));
  const raw = hashK();
  if (raw) {
    let c = null;
    try { c = cleanCouncil(b64d(raw)); } catch { /* bad link */ }
    if (c && (!cached || c.u >= cached.u)) { LS.set('council', c); return c; }
  }
  return cached;
}
const saveCouncil = c => { council = { ...c, u: Date.now() }; LS.set('council', council); };
const officerLink = () => location.origin + location.pathname + '#k=' + b64e(council);
const appBase = () => location.origin + location.pathname;
const officerOk = () => { try { if (sessionStorage.getItem('kadm') === council?.p) return true; } catch { /* blocked */ } return !!council && LS.get('kKey') === council.p; };
const officerArea = () => hashParts().some(x => x === 'officer' || x.startsWith('k=')) || (!hashCfg() && store.get('area') === 'k');

function ganCfgFor(g) {
  const c = { gan: g.n, mgr: g.m, phone: g.ph || council.phone, remind: 120, teachers: [], ch: '', t: g.t, mt: g.mt, kt: council.kt, kn: council.k, gr: council.gr, id: g.id, p: g.p, o: 1, u: g.u };
  if (council.mode === 'fb') Object.assign(c, { fb: council.fb, cid: council.cid, mk: g.mk, tk: g.tk });
  return c;
}
const ganLink = g => linkFor(ganCfgFor(g));
const managerMsg = g => `שלום ${g.m || ''},\nזה הקישור של ${g.n} לאפליקציית הדיווח על טיולים של ${council.k}:\n${ganLink(g)}\n\nקוד מנהלת: ${g.c}\n\nבקישור מוסיפים את שמות הגננות, ושולחים להן את הקישור שנוצר. זה הכל.`;

// ---------- late alerts that arrive even when the app is closed: ntfy scheduled messages ----------
// One queue item per (topic, sequence id). A new state for the same alert replaces the waiting one,
// but a send that may still be on its way is never repeated before RECHECK has passed, so two POSTs with the same id never race.
const ALERT_Q = 'alertq';
const ALERT_RECHECK = 15000;
const subLink = tp => 'ntfy://ntfy.sh/' + tp;
function alertPut(tp, sid, msg) {
  if (!topicOk(tp)) return;
  const q = LS.get(ALERT_Q) || [];
  const i = q.findIndex(x => x.tp === tp && x.sid === sid);
  const item = { ...(i >= 0 ? q[i] : { tp, sid }), op: 'put', msg, n: (i >= 0 ? q[i].n : 0) + 1, exp: Date.now() + 26 * 3600000 };
  if (i >= 0) q[i] = item; else q.push(item);
  LS.set(ALERT_Q, q.slice(-120)); alertFlush();
}
function alertDel(tp, sid) {
  if (!topicOk(tp)) return;
  const q = LS.get(ALERT_Q) || [];
  const i = q.findIndex(x => x.tp === tp && x.sid === sid);
  // never reached the server: nothing to cancel
  if (i >= 0 && !q[i].ever && !q[i].tried) { q.splice(i, 1); LS.set(ALERT_Q, q.length ? q : null); return; }
  const item = { ...(i >= 0 ? q[i] : { tp, sid }), op: 'del', msg: null, n: (i >= 0 ? q[i].n : 0) + 1, exp: Date.now() + 26 * 3600000 };
  if (i >= 0) q[i] = item; else q.push(item);
  LS.set(ALERT_Q, q.slice(-120)); alertFlush();
}
// all waiting alerts go out together (keepalive), so they still leave when the app opens WhatsApp right after
const keep = (u, o) => fetch(u, { ...o, keepalive: true }).catch(() => fetch(u, o));
function alertSend(item) {
  if (item.op === 'del') return keep(NTFY + item.tp + '/' + item.sid, { method: 'DELETE' }).then(r => r.ok || r.status === 404, () => false);
  const m = item.msg, body = { topic: item.tp, sequence_id: item.sid, title: m.title, message: m.message, click: m.click, priority: m.priority || 4, tags: m.tags || [] };
  if (m.at && m.at > Date.now() + 15000) body.delay = String(Math.round(m.at / 1000));
  return keep(NTFY, { method: 'POST', body: JSON.stringify(body) }).then(r => r.ok, () => false);
}
async function alertFlush() {
  if (alertFlush.busy) return;
  alertFlush.busy = true; clearTimeout(alertFlush.t);
  try {
    for (;;) {
      const q = (LS.get(ALERT_Q) || []).filter(x => x && x.exp > Date.now());
      LS.set(ALERT_Q, q.length ? q : null);
      if (!q.length) break;
      const ready = q.filter(x => !x.tried || Date.now() - x.tried >= ALERT_RECHECK);
      if (!ready.length) { alertFlush.t = setTimeout(alertFlush, Math.max(0, Math.min(...q.map(x => ALERT_RECHECK - (Date.now() - x.tried)))) + 200); break; }
      const same = (a, b) => a.tp === b.tp && a.sid === b.sid, now0 = Date.now();
      LS.set(ALERT_Q, q.map(x => ready.some(r => same(r, x)) ? { ...x, tried: now0 } : x));
      const ok = await Promise.all(ready.map(alertSend));
      // done, unless it changed while the request was out: then send the newer state now (the earlier request has finished)
      LS.set(ALERT_Q, (LS.get(ALERT_Q) || []).flatMap(x => {
        const i = ready.findIndex(r => same(r, x));
        if (i < 0 || !ok[i]) return [x];
        return x.n === ready[i].n ? [] : [{ ...x, tried: 0, ever: 1 }];
      }));
    }
  } finally { alertFlush.busy = false; }
}
window.addEventListener('online', alertFlush);

const sidOf = (id, who) => (id + '-' + who).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
// called for every trip report on the teacher's phone
function tripAlerts(ev) {
  if (!cfg) return;
  const grace = (cfg.gr ?? GRACE_DEF) * 60000, gan = cfg.gan || 'הגן', tt = topicOk(store.get('tt'));
  const ganUrl = linkFor(alertCfg(cfg)), dashUrl = linkFor(alertCfg(cfg)) + '&dash', offUrl = appBase() + '#officer';
  const targets = [
    tt && { tp: tt, who: 't', at: ev.r, click: ganUrl },
    cfg.mt && { tp: cfg.mt, who: 'm', at: ev.r + grace, click: dashUrl },
    cfg.kt && { tp: cfg.kt, who: 'k', at: ev.r + grace, click: offUrl },
  ].filter(Boolean);
  const where = ev.dest ? ` (${ev.dest})` : '';
  for (const x of targets) {
    const sid = sidOf(ev.id, x.who);
    if (ev.k === 'out') {
      const msg = x.who === 't'
        ? { title: '⏰ הגיע זמן החזרה', message: `חזרתם${where}? לסמן "חזרנו לגן" באפליקציה. אם יש עיכוב – לעדכן את המנהלת.`, priority: 4, tags: ['alarm_clock'] }
        : { title: `⚠️ ${gan}: קבוצה עוד לא חזרה`, message: `${ev.by}${where}, ${ev.kids ?? '?'} ילדים. היו אמורים לחזור ב-${hhmm(ev.r)}. כדאי להתקשר.`, priority: 5, tags: ['warning'] };
      alertPut(x.tp, sid, { ...msg, at: x.at, click: x.click });
    } else if (Date.now() >= x.at) {
      // already rang on the phones: replace it with the good news under the same id
      alertPut(x.tp, sid, { title: ev.k === 'back' ? `✅ ${gan}: הקבוצה חזרה` : `${gan}: הטיול בוטל`, message: `${ev.by}${where}`, priority: 3, tags: ['white_check_mark'], click: x.click });
    } else alertDel(x.tp, sid);
  }
  if (ev.k === 'back' && ev.kids != null && ev.back != null && ev.back < ev.kids)
    for (const x of targets.filter(x => x.who !== 't'))
      alertPut(x.tp, sidOf(ev.id, x.who + 'x'), { title: `🚨 ${gan}: חסרים ילדים`, message: `${ev.by}${where}: יצאו ${ev.kids}, חזרו ${ev.back}. להתקשר מיד.`, priority: 5, tags: ['rotating_light'], click: x.click });
}

// ---------- data layer: ntfy (last 12 hours) or Firebase (with history) ----------
const DATA = {
  poll: 30000,
  // topic -> raw ntfy lines, many gans in one request
  async ntfyLines(topics) {
    const out = new Map(topics.map(t => [t, []]));
    for (let i = 0; i < topics.length; i += 40) {
      const r = await fetch(NTFY + topics.slice(i, i + 40).join(',') + '/json?poll=1&since=' + KEEP_H + 'h', { cache: 'no-store' });
      if (r.status === 429) { DATA.poll = Math.min(DATA.poll * 2, 120000); throw 0; }
      if (!r.ok) throw 0;
      DATA.poll = 30000;
      for (const l of (await r.text()).split('\n')) { try { const m = JSON.parse(l); out.get(m.topic)?.push(l); } catch { /* skip */ } }
    }
    return out;
  },
  fb: null,
  async firebase(c) {
    if (!DATA.fb) DATA.fb = import('./fb.js').then(m => m.open(c.fb).then(() => m)).catch(e => { DATA.fb = null; throw e; });
    return DATA.fb;
  },
  // gan id -> board state, for gans [{id, t}] of the current council or gan
  async states(gans, c) {
    const res = new Map();
    if (c.m === 'fb' || c.mode === 'fb') {
      const fb = await DATA.firebase(c);
      await Promise.all(gans.map(async g => res.set(g.id, boardState((await fb.recentTrips(c, g.id, Date.now() - KEEP_H * 3600000)).map(fb.asLine)))));
      return res;
    }
    const lines = await DATA.ntfyLines(gans.map(g => g.t));
    for (const g of gans) res.set(g.id, boardState(lines.get(g.t) || []));
    return res;
  },
};
// on the teacher's phone, Firebase mode keeps a durable record of each report
const FBQ = 'fbq';
function fbReport(ev) {
  if (cfg?.m !== 'fb') return;
  LS.set(FBQ, [...(LS.get(FBQ) || []), { c: { fb: cfg.fb, cid: cfg.cid, id: cfg.id, mk: cfg.mk, tk: cfg.tk }, ev }].slice(-40));
  fbFlush();
}
async function fbFlush() {
  if (fbFlush.busy || !(LS.get(FBQ) || []).length) return;
  fbFlush.busy = true; clearTimeout(fbFlush.t);
  try {
    for (;;) {
      const q = LS.get(FBQ) || [];
      if (!q.length) break;
      const { c, ev } = q[0];
      try { const fb = await DATA.firebase(c); await fb.writeTrip(c, ev); } catch (e) {
        if (e?.code !== 'permission-denied') { fbFlush.t = setTimeout(fbFlush, 20000); break; }
      }
      LS.set(FBQ, (LS.get(FBQ) || []).slice(1));
    }
  } finally { fbFlush.busy = false; }
}
window.addEventListener('online', fbFlush);

// ---------- officer screens ----------
let ov = 'board';
const NTFY_ANDROID = 'https://play.google.com/store/apps/details?id=io.heckel.ntfy';
const NTFY_IOS = 'https://apps.apple.com/app/ntfy/id1625396347';
// how to get alerts on this phone: free ntfy app + one tap (Android) or the channel name (iPhone)
const subscribeCard = (tp, who) => `<section class="card sub" data-topic="${esc(tp)}">
  ${head(I.bell, 'התראות לטלפון, גם כשהאפליקציה סגורה', who, 'r')}
  <ol class="steps">
    <li>מתקינים את האפליקציה החינמית <b>ntfy</b>: <a href="${NTFY_ANDROID}" target="_blank" rel="noopener">אנדרואיד</a> · <a href="${NTFY_IOS}" target="_blank" rel="noopener">אייפון</a></li>
    <li><b>באנדרואיד:</b> לוחצים כאן פעם אחת: <a class="btn soft sm" href="${subLink(tp)}">${I.bell}הרשמה להתראות</a></li>
    <li><b>באייפון:</b> מעתיקים את שם הערוץ, ובאפליקציה לוחצים + ומדביקים: <button type="button" class="btn soft sm copyTopic">${I.copy}העתקת שם הערוץ</button></li>
  </ol>
  <p class="mono" dir="ltr">${esc(tp)}</p>
</section>`;
function bindSubscribe() { app.querySelectorAll('.copyTopic').forEach(b => b.onclick = () => copyText(b.closest('.sub').dataset.topic, 'שם הערוץ הועתק')); }
const tabs = () => [['board', 'לוח מועצה', I.radar], ['late', 'איחורים', I.alert], ['gans', 'גנים', I.home], ['alerts', 'התראות', I.bell],
  ...(council?.mode === 'fb' ? [['hist', 'דוחות', I.hist]] : [])];
const tabBar = () => `<nav class="tabs" aria-label="מסכי קב&quot;ט">${tabs().map(([k, t, i]) => `<button type="button" data-tab="${k}" ${ov === k || (k === 'board' && ov.startsWith('gan:')) ? 'aria-current="page" class="on"' : ''}>${i}<span>${t}</span></button>`).join('')}</nav>`;
const offHead = (title, sub) => `<header class="dbt off"><div><small>${esc(council?.k || 'המועצה')} · קב"ט</small><b>${title}</b></div>${sub || ''}</header>`;
function bindTabs() { app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { ov = b.dataset.tab; render('officer'); }); }

function officerScreen() {
  store.set('area', 'k');
  startLive.gen = (startLive.gen || 0) + 1; clearTimeout(render.poll); clearInterval(render.tick);
  if (hashK()) try { history.replaceState(null, '', location.pathname + '#officer'); } catch { /* ignore */ }
  if (!council) return newCouncilScreen();
  if (!officerOk()) return officerLock();
  if (ov.startsWith('gan:')) return ganBoardScreen(ov.slice(4));
  const fn = { board: councilBoard, late: lateBoard, gans: gansScreen, alerts: alertsScreen, hist: council.mode === 'fb' ? histScreen : null }[ov];
  if (fn) fn(); else { ov = 'board'; councilBoard(); }
}
function welcomeScreen() {
  app.innerHTML = `${hero({ kind: 'setup', sub: 'דיווח טיולים לכל גני המועצה', body: '<h1>ברוכים הבאים</h1><p>כל קבוצה שיוצאת מהגן – ידועה. כל איחור – מתריע.</p>' })}
  <div class="body">
    <button class="dashlink" id="asOfficer"><span class="chi r">${I.radar}</span><span><b>אני הקב"ט – הקמת המועצה</b><small>מוסיפים גנים ושולחים לכל מנהלת קישור</small></span><i>‹</i></button>
    <section class="card">${head(I.link, 'קיבלתי קישור', 'מנהלת או גננת? פותחים את הקישור שקיבלתן בוואטסאפ', 'g')}
      <div class="field"><label class="lbl" for="paste">הדבקת הקישור</label>${inp(I.link, '<input id="paste" dir="ltr" autocomplete="off" placeholder="https://...">')}</div>
      <button class="btn soft" id="pasteGo">${I.check}פתיחה</button></section>
  </div>`;
  $('#asOfficer').onclick = () => { store.set('area', 'k'); history.replaceState(null, '', location.pathname + '#officer'); render(); };
  $('#pasteGo').onclick = () => {
    const v = $('#paste').value.trim(), h = v.slice(v.indexOf('#'));
    if (!/#[ck]=/.test(h)) return toast('זה לא נראה כמו קישור של האפליקציה');
    location.hash = h;
  };
}
function newCouncilScreen() {
  app.innerHTML = `${hero({ kind: 'setup', sub: 'הקמת מועצה', body: '<h1>הקמת המועצה</h1><p>פעם אחת, שתי דקות. אחר כך מוסיפים גנים.</p>' })}
  <div class="body">
    <section class="card">${head(I.home, 'פרטי המועצה', '', 'v')}
      <div class="field"><label class="lbl" for="kName">שם המועצה</label>${inp(I.home, '<input id="kName" maxlength="60" placeholder="למשל: מועצה אזורית גליל">')}</div>
      <div class="field"><label class="lbl" for="kWho">השם שלך</label>${inp(I.users, '<input id="kWho" maxlength="40" placeholder="למשל: דני כהן, קב&quot;ט">')}</div>
      <div class="field"><label class="lbl" for="kPhone">הטלפון שלך (לוואטסאפ)</label>${inp(I.wa, '<input id="kPhone" type="tel" inputmode="tel" dir="ltr" placeholder="050-1234567">')}<small class="hint">גנים שלא תשנו להם – הדיווחים שלהם יגיעו למספר הזה</small></div>
    </section>
    <section class="card">${head(I.lock, 'קוד קב"ט', 'רק מי שיודע את הקוד רואה את לוח המועצה', 'r')}
      <div class="field"><label class="lbl" for="kPin">קוד (4–8 ספרות)</label>${inp(I.lock, '<input id="kPin" type="password" inputmode="numeric" maxlength="8" dir="ltr" autocomplete="new-password">')}</div>
      <div class="field"><label class="lbl" for="kPin2">שוב את אותו הקוד</label>${inp(I.lock, '<input id="kPin2" type="password" inputmode="numeric" maxlength="8" dir="ltr" autocomplete="new-password">')}</div>
      <div class="field"><label class="lbl" for="kGrace">התראה לי ולמנהלת אחרי איחור של</label>
        <select id="kGrace" class="sel">${[[10, '10 דקות'], [15, '15 דקות'], [20, '20 דקות'], [30, 'חצי שעה']].map(([v, t]) => `<option value="${v}" ${v === GRACE_DEF ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <small class="hint">הגננת מקבלת תזכורת בדיוק בשעת החזרה</small></div>
    </section>
    <section class="card">${head(I.hist, 'שמירת מידע', 'בוחרים פעם אחת', 'g')}
      <fieldset class="modes"><legend class="sr">איפה נשמר המידע</legend>
        <label class="mode"><input type="radio" name="mode" value="ntfy" checked><span><b>בלי מסד נתונים</b><small>רואים רק 12 שעות אחרונות. אין היסטוריה, אין מה לתחזק.</small></span></label>
        <label class="mode"><input type="radio" name="mode" value="fb"><span><b>Firebase – עם היסטוריה ודוחות</b><small>כל טיול נשמר: דוחות לפי גן ולפי חודש. דורש חשבון Firebase של המועצה.</small></span></label>
      </fieldset>
      <div class="field" id="fbBox" hidden><label class="lbl" for="fbCfg">הגדרות Firebase (מדביקים מהמסוף)</label><textarea id="fbCfg" dir="ltr" rows="5" placeholder="apiKey: &quot;...&quot;, projectId: &quot;...&quot;, ..."></textarea></div>
    </section>
    <button class="btn" id="kCreate">${I.check}הקמת המועצה</button>
    <div class="foot"><button class="link" id="kBack">חזרה</button></div>
  </div>`;
  app.querySelectorAll('[name=mode]').forEach(r => r.onchange = () => { $('#fbBox').hidden = $('[name=mode]:checked').value !== 'fb'; });
  $('#kBack').onclick = () => { store.del('area'); history.replaceState(null, '', location.pathname); render(); };
  $('#kCreate').onclick = async () => {
    const k = strOk($('#kName').value, 60), who = strOk($('#kWho').value, 40), ph = normPhone($('#kPhone').value), pin = $('#kPin').value.trim();
    if (!k) return toast('מה שם המועצה?');
    if (!phoneOk(ph)) return toast('מספר הטלפון לא נראה תקין');
    if (!/^\d{4,8}$/.test(pin)) return toast('הקוד: 4 עד 8 ספרות');
    if (pin !== $('#kPin2').value.trim()) return toast('הקודים לא זהים');
    const fbMode = $('[name=mode]:checked').value === 'fb', fb = fbMode ? parseFbConfig($('#fbCfg').value) : null;
    if (fbMode && !fb) return toast('חסרות הגדרות Firebase (apiKey ו-projectId)');
    let p; try { p = await pinHash(pin); } catch { return toast('הדפדפן הזה לא תומך בקוד'); }
    const c = { k, who, phone: $('#kPhone').value.trim(), p, kt: 'mzk' + rnd(), gr: +$('#kGrace').value, fb, cid: fb ? rnd(20) : '', ok: fb ? rnd(28) : '', gans: [] };
    if (fb) { try { await (await DATA.firebase(c)).createCouncil(c); } catch { return toast('לא הצלחתי להתחבר ל-Firebase. לבדוק את ההגדרות'); } }
    saveCouncil(cleanCouncil(c));
    try { sessionStorage.setItem('kadm', p); } catch { /* blocked */ } LS.set('kKey', p);
    ov = 'gans'; render('officer'); toast('המועצה הוקמה. עכשיו מוסיפים גנים');
  };
}
function officerLock() {
  app.innerHTML = `${hero({ kind: 'setup', sub: council.k, body: '<h1>כניסת קב"ט</h1><p>לוח המועצה פתוח רק עם קוד הקב"ט.</p>' })}
  <div class="body"><section class="card">${head(I.lock, 'קוד קב"ט', '', 'r')}
    <div class="field"><label class="lbl" for="kIn">הקוד</label>${inp(I.lock, '<input id="kIn" type="password" inputmode="numeric" maxlength="8" dir="ltr" autocomplete="off">')}</div></section>
    <button class="btn" id="kGo">${I.lock}כניסה</button></div>`;
  const go = async () => {
    let h = ''; try { h = await pinHash($('#kIn').value.trim()); } catch { /* unsupported */ }
    if (h !== council.p) { $('#kIn').value = ''; return toast('הקוד לא נכון'); }
    try { sessionStorage.setItem('kadm', h); } catch { /* blocked */ } LS.set('kKey', h); render('officer');
  };
  $('#kGo').onclick = go; $('#kIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
}

// live state of all gans, shared by the officer boards
const live = { st: null, err: false, last: 0 };
async function loadLive(after) {
  try { live.st = await DATA.states(council.gans, council); live.err = false; live.last = Date.now(); } catch { live.err = true; }
  after?.();
}
// a screen's live updates stop as soon as another screen (or the lock) is shown
function startLive(draw) {
  const gen = startLive.gen, mine = () => gen === startLive.gen && screen === 'officer' && officerOk();
  draw(); loadLive(() => mine() && redraw(draw));
  const loop = () => { render.poll = setTimeout(() => { if (!mine()) return; if (!document.hidden) loadLive(() => mine() && redraw(draw)); loop(); }, DATA.poll); };
  clearTimeout(render.poll); loop();
  render.tick = setInterval(() => { if (mine() && !document.hidden) redraw(draw); }, 30000);
}
const redraw = draw => { const y = scrollY; draw(); scrollTo(0, y); };
function ganStatus(g, now = Date.now()) {
  const s = live.st?.get(g.id) || { out: [], back: [] };
  const late = s.out.filter(t => t.r && now > t.r), missing = s.back.filter(t => t.kids != null && t.back != null && t.back < t.kids);
  return { g, s, late, missing, out: s.out, kids: s.out.reduce((a, t) => a + (t.kids || 0), 0), level: late.length || missing.length ? 3 : s.out.length ? 2 : 1 };
}
const liveChip = () => `<span class="live ${live.err ? 'off' : ''}"><i></i>${live.err ? 'אין חיבור' : 'מתעדכן לבד'}</span>`;
const updLine = () => `<p class="fine upd">${live.err ? 'אין חיבור. מנסה שוב' : live.last ? `עודכן ב-${hhmm(live.last)}` : 'טוען…'}</p>`;
const onlyNote = () => council.mode === 'fb' ? '' : `<div class="only">${I.hist}<span>מוצגות רק <b>${KEEP_H} השעות האחרונות</b>. אין היסטוריה.</span></div>`;
const callBtn = ph => phoneOk(normPhone(ph)) && normPhone(ph) !== normPhone(council?.phone) ? `<a class="btn soft sm call" href="tel:+${normPhone(ph)}">${I.wa}התקשרות</a>` : '';

function councilBoard() {
  const draw = () => {
    const now = Date.now(), rows = council.gans.map(g => ganStatus(g, now)).sort((a, b) => b.level - a.level || b.late.length - a.late.length || a.g.n.localeCompare(b.g.n, 'he'));
    const groups = rows.reduce((a, r) => a + r.out.length, 0), kids = rows.reduce((a, r) => a + r.kids, 0), bad = rows.filter(r => r.level === 3);
    const theme = !live.st ? 'wait' : bad.length ? 'red' : groups ? 'amber' : 'green';
    const title = !live.st ? 'טוען…' : bad.length ? `${bad.length === 1 ? 'גן אחד צריך' : bad.length + ' גנים צריכים'} תשומת לב` : groups ? `${groups === 1 ? 'קבוצה אחת' : groups + ' קבוצות'} בטיול` : 'כל הקבוצות בגנים';
    const chip = r => r.late.length ? `<em class="chip red">${I.alert}מאחרת ${dur(now - Math.min(...r.late.map(t => t.r)))}</em>` : r.missing.length ? `<em class="chip red">${I.alert}חסרים ילדים</em>`
      : r.out.length ? `<em class="chip amber">${I.bus}${r.out.length === 1 ? 'קבוצה בטיול' : r.out.length + ' קבוצות בטיול'}</em>` : `<em class="chip green">${I.check}בגן</em>`;
    app.innerHTML = `<div class="db">${offHead('לוח המועצה', liveChip())}
      <section class="bs ${theme}"><span class="bi2">${bad.length ? I.alert : groups ? I.bus : I.check}</span><h1>${title}</h1>
        <p>${!live.st ? '' : `${groups} קבוצות · ${kids} ילדים מחוץ לגנים · ${council.gans.length} גנים`}</p></section>
      <div class="kpis"><div><b>${groups}</b><span>קבוצות בחוץ</span></div><div><b>${kids}</b><span>ילדים בחוץ</span></div><div class="${bad.length ? 'red' : ''}"><b>${rows.reduce((a, r) => a + r.late.length, 0)}</b><span>איחורים</span></div></div>
      ${onlyNote()}
      ${council.gans.length ? `<section class="rows">${rows.map(r => `<button type="button" class="grow lvl${r.level}" data-gan="${esc(r.g.id)}"><span class="gn"><b>${esc(r.g.n)}</b><small>${esc(r.g.m || '')}${r.out.length ? ` · ${r.kids} ילדים בחוץ` : ''}</small></span>${chip(r)}<i aria-hidden="true">‹</i></button>`).join('')}</section>`
        : `<section class="card empty">${head(I.plus, 'עוד אין גנים', 'מוסיפים גנים בלשונית "גנים"', 'v')}<button class="btn soft" data-tab="gans">${I.plus}הוספת גן</button></section>`}
      ${updLine()}</div>${tabBar()}`;
    app.querySelectorAll('[data-gan]').forEach(b => b.onclick = () => { ov = 'gan:' + b.dataset.gan; render('officer'); });
    bindTabs();
  };
  startLive(draw);
}
function tripCard(t, now) {
  const isLate = t.r && now > t.r;
  return `<article class="gc ${isLate ? 'late' : ''}"><div class="gh">${avatar(t.by)}<div><b>${esc(t.by)}</b><span>${esc(t.dest)}</span></div><em>${t.kids ?? '?'} ילדים</em></div>
    <div class="gw">${isLate ? `${I.alert}<b>מאחרת ${dur(now - t.r)}</b><span>הייתה אמורה לחזור ב-${hhmm(t.r)}</span>` : `${I.clock}<span>יצאו ב-${hhmm(t.start || t.at)}</span>${t.r ? `<b>חוזרים ב-${hhmm(t.r)}</b>` : ''}`}</div></article>`;
}
function backRow(t) {
  const bad = t.kids != null && t.back != null && t.back !== t.kids;
  return `<div class="rr ${bad ? 'bad' : ''}"><span class="rk">${bad ? I.alert : I.check}</span><div><b>${esc(t.by)}</b><span>${bad ? `חזרו ${t.back} מתוך ${t.kids} ילדים` : `חזרו כל ${t.kids ?? ''} הילדים`}</span></div><time>${hhmm(t.at)}</time></div>`;
}
function ganBoardScreen(id) {
  const g = council.gans.find(x => x.id === id);
  if (!g) { ov = 'board'; return councilBoard(); }
  const draw = () => {
    const now = Date.now(), r = ganStatus(g, now);
    app.innerHTML = `<div class="db">${offHead(esc(g.n), liveChip())}
      <button class="link backl" id="toAll">› כל הגנים</button>
      <section class="card mini"><div class="gh"><div><b>${esc(g.m || 'מנהלת')}</b><span>מנהלת הגן</span></div>${callBtn(g.ph)}</div></section>
      ${r.late.length || r.missing.length ? `<section class="bs red"><span class="bi2">${I.alert}</span><h1>${r.late.length ? 'קבוצה מאחרת' : 'חסרים ילדים'}</h1><p>כדאי להתקשר למנהלת</p></section>` : ''}
      ${onlyNote()}
      ${r.out.length ? `<h2 class="dh2">בטיול עכשיו</h2>${r.out.map(t => tripCard(t, now)).join('')}` : `<p class="fine big">${live.st ? 'אין כרגע קבוצה מחוץ לגן' : 'טוען…'}</p>`}
      ${r.s.back.length ? `<h2 class="dh2">חזרו</h2><section class="rl">${r.s.back.map(backRow).join('')}</section>` : ''}
      ${updLine()}</div>${tabBar()}`;
    $('#toAll').onclick = () => { ov = 'board'; render('officer'); };
    bindTabs();
  };
  startLive(draw);
}
function lateBoard() {
  const draw = () => {
    const now = Date.now(), rows = council.gans.map(g => ganStatus(g, now));
    const late = rows.flatMap(r => r.late.map(t => ({ r, t }))).sort((a, b) => a.t.r - b.t.r), miss = rows.flatMap(r => r.missing.map(t => ({ r, t })));
    const item = (x, kind) => `<article class="gc late"><div class="gh"><div><b>${esc(x.r.g.n)}</b><span>${esc(x.t.by)} · ${esc(x.t.dest)}</span></div>${callBtn(x.r.g.ph)}</div>
      <div class="gw">${I.alert}${kind === 'late' ? `<b>מאחרת ${dur(now - x.t.r)}</b><span>${x.t.kids ?? '?'} ילדים · הייתה אמורה לחזור ב-${hhmm(x.t.r)}</span>` : `<b>חזרו ${x.t.back} מתוך ${x.t.kids}</b><span>דווח ב-${hhmm(x.t.at)}</span>`}</div></article>`;
    app.innerHTML = `<div class="db">${offHead('איחורים וחוסרים', liveChip())}
      <section class="bs ${!live.st ? 'wait' : late.length || miss.length ? 'red' : 'green'}"><span class="bi2">${late.length || miss.length ? I.alert : I.check}</span>
        <h1>${!live.st ? 'טוען…' : late.length || miss.length ? [late.length && (late.length === 1 ? 'קבוצה אחת מאחרת' : `${late.length} קבוצות מאחרות`), miss.length && (miss.length === 1 ? 'חוסר בילדים בקבוצה אחת' : `חוסר בילדים ב-${miss.length} קבוצות`)].filter(Boolean).join(' · ') : 'אין איחורים ואין חוסרים'}</h1><p>${late.length || miss.length ? 'הכי דחוף – למעלה' : 'כל הקבוצות שבחוץ עדיין בזמן'}</p></section>
      ${late.length ? `<h2 class="dh2">קבוצות מאחרות</h2>${late.map(x => item(x, 'late')).join('')}` : ''}
      ${miss.length ? `<h2 class="dh2">חזרו פחות ילדים</h2>${miss.map(x => item(x, 'miss')).join('')}` : ''}
      ${onlyNote()}${updLine()}</div>${tabBar()}`;
    bindTabs();
  };
  startLive(draw);
}
function gansScreen() {
  const list = council.gans.map(g => `<article class="card gan" data-id="${esc(g.id)}">
      <div class="gh">${avatar(g.n)}<div><b>${esc(g.n)}</b><span>${esc(g.m || '')} · וואטסאפ ל-<bdi dir="ltr">${esc(g.ph || council.phone)}</bdi></span></div></div>
      <p class="code">קוד מנהלת: <b dir="ltr">${esc(g.c)}</b></p>
      <div class="acts"><button type="button" class="btn wa sm send">${I.wa}שליחת הקישור למנהלת</button><button type="button" class="btn soft sm copyL">${I.copy}העתקה</button><button type="button" class="link del">הסרה</button></div>
    </article>`).join('');
  app.innerHTML = `<div class="db">${offHead('גנים', `<span class="cnt">${council.gans.length}</span>`)}
    <section class="card">${head(I.plus, 'הוספת גן', 'כל גן מקבל קישור משלו', 'v')}
      <div class="field"><label class="lbl" for="gName">שם הגן</label>${inp(I.home, '<input id="gName" maxlength="60" placeholder="למשל: גן רימון">')}</div>
      <div class="field"><label class="lbl" for="gMgr">שם המנהלת</label>${inp(I.users, '<input id="gMgr" maxlength="40" placeholder="למשל: מיכל">')}</div>
      <div class="field"><label class="lbl" for="gPhone">לאיזה טלפון יגיעו הודעות הוואטסאפ</label>${inp(I.wa, `<input id="gPhone" type="tel" inputmode="tel" dir="ltr" value="${esc(council.phone)}">`)}<small class="hint">ברירת מחדל: המספר שלך</small></div>
      <button class="btn" id="gAdd">${I.plus}הוספת הגן</button></section>
    ${list}
    <section class="card">${head(I.lock, 'גיבוי – הקישור הפרטי שלך', 'לפתיחת לוח המועצה בטלפון אחר. לא לשלוח לאף אחד', 'r')}<button class="btn soft sm" id="kCopy">${I.copy}העתקת הקישור הפרטי</button></section>
  </div>${tabBar()}`;
  $('#gAdd').onclick = async () => {
    const n = strOk($('#gName').value, 60), m = strOk($('#gMgr').value, 40), ph = $('#gPhone').value.trim();
    if (!n) return toast('מה שם הגן?');
    if (council.gans.some(g => g.n === n)) return toast('כבר יש גן בשם הזה');
    if (!phoneOk(normPhone(ph))) return toast('מספר הטלפון לא נראה תקין');
    const c = digits(6), g = { id: rnd(20), n, m, ph, t: 'mzg' + rnd(), mt: 'mzm' + rnd(), c, p: await pinHash(c), u: Date.now() };
    if (council.mode === 'fb') { Object.assign(g, { mk: rnd(24), tk: rnd(24) }); try { await (await DATA.firebase(council)).addGan(council, g); } catch { return toast('לא הצלחתי לשמור ב-Firebase. לנסות שוב'); } }
    saveCouncil({ ...council, gans: [...council.gans, g] }); render('officer'); toast(`${n} נוסף. עכשיו שולחים למנהלת את הקישור`);
  };
  app.querySelectorAll('.gan').forEach(el => {
    const g = council.gans.find(x => x.id === el.dataset.id);
    el.querySelector('.send').onclick = () => { location.href = 'https://wa.me/?text=' + encodeURIComponent(managerMsg(g)); };
    el.querySelector('.copyL').onclick = () => copyText(managerMsg(g), 'ההודעה למנהלת הועתקה');
    el.querySelector('.del').onclick = () => { if (confirm(`להסיר את ${g.n} מהלוח? הקישור של הגן ימשיך לעבוד אצלן, אבל לא תראו אותו כאן.`)) { saveCouncil({ ...council, gans: council.gans.filter(x => x.id !== g.id), old: council.mode === 'fb' ? [...(council.old || []).filter(x => x.id !== g.id), { id: g.id, n: g.n }] : council.old }); render('officer'); } };
  });
  $('#kCopy').onclick = () => copyText(officerLink(), 'הקישור הפרטי הועתק');
  bindTabs();
}
function alertsScreen() {
  app.innerHTML = `<div class="db">${offHead('התראות')}
    <section class="card">${head(I.alert, 'מתי מגיעה התראה?', '', 'r')}
      <ul class="facts"><li><b>בשעת החזרה</b> – תזכורת לגננת (אם הפעילה)</li><li><b>${council.gr} דקות אחרי</b> – למנהלת ולך, אם הקבוצה עדיין לא סומנה כחוזרת</li><li><b>מיד</b> – אם חזרו פחות ילדים משיצאו</li><li>חזרו בזמן? ההתראה מתבטלת לבד</li></ul></section>
    ${subscribeCard(council.kt, 'ערוץ הקב"ט – כל הגנים')}
    <button class="btn soft" id="testA">${I.bell}שליחת התראת ניסיון</button>
  </div>${tabBar()}`;
  $('#testA').onclick = () => { alertPut(council.kt, 'test-' + Date.now(), { title: 'בדיקה ✅', message: 'ההתראות מגיעות לטלפון הזה', priority: 3, click: appBase() + '#officer' }); toast('נשלחה התראת ניסיון'); };
  bindSubscribe(); bindTabs();
}

// ---------- Firebase mode: reports per gan and per month ----------
const monthKey = ms => { const t = new Date(ms); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); };
const monthName = m => new Date(m + '-01T12:00').toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
let histMonth = monthKey(Date.now());
function histScreen() {
  const months = [...Array(12)].map((_, i) => { const t = new Date(); t.setDate(1); t.setMonth(t.getMonth() - i); return monthKey(t); });
  let rows = null, err = false;
  const draw = () => {
    const all = rows ? rows.flatMap(r => r.trips.map(t => ({ ...t, gan: r.g.n }))) : [];
    const done = all.filter(t => t.status !== 'cancel'), late = done.filter(t => t.late), miss = done.filter(t => t.back != null && t.back < t.kids);
    const max = Math.max(1, ...(rows || []).map(r => r.trips.length));
    app.innerHTML = `<div class="db">${offHead('דוחות והיסטוריה')}
      <div class="field"><label class="lbl" for="hm">חודש</label><select id="hm" class="sel">${months.map(m => `<option value="${m}" ${m === histMonth ? 'selected' : ''}>${monthName(m)}</option>`).join('')}</select></div>
      ${err ? `<section class="gc late"><div class="gw">${I.alert}<b>לא הצלחתי לטעון</b><span>לבדוק חיבור לאינטרנט</span></div></section>` : ''}
      <div class="kpis"><div><b>${rows ? done.length : '…'}</b><span>טיולים</span></div><div class="${late.length ? 'amber' : ''}"><b>${rows ? late.length : '…'}</b><span>חזרו באיחור</span></div><div class="${miss.length ? 'red' : ''}"><b>${rows ? miss.length : '…'}</b><span>חוסר בילדים</span></div></div>
      <h2 class="dh2">טיולים לפי גן</h2>
      <section class="card bars">${(rows || []).map(r => { const lt = r.trips.filter(t => t.late).length; return `<div class="bar"><span class="bn">${esc(r.g.n)}</span><span class="bt"><i style="width:${Math.round(r.trips.length / max * 100)}%"></i></span><b>${r.trips.length}</b>${lt ? `<em class="chip amber">${lt} באיחור</em>` : ''}</div>`; }).join('') || '<p class="fine">טוען…</p>'}</section>
      <h2 class="dh2">יומן טיולים</h2>
      <section class="rl log">${all.sort((a, b) => b.start - a.start).slice(0, 200).map(t => `<div class="rr ${t.late || (t.back != null && t.back < t.kids) ? 'bad' : ''}"><span class="rk">${t.late ? I.clock : t.status === 'cancel' ? I.x : I.check}</span><div><b>${esc(t.gan)} · ${esc(t.by)}</b><span>${esc(t.dest)} · ${new Date(t.start).toLocaleDateString('he-IL')} ${hhmm(t.start)}–${t.status === 'out' ? 'בחוץ' : hhmm(t.at)} · ${t.kids} ילדים${t.back != null ? `, חזרו ${t.back}` : ''}${t.status === 'cancel' ? ' · בוטל' : ''}</span></div></div>`).join('') || (rows ? '<p class="fine">אין טיולים בחודש הזה</p>' : '')}</section>
      <button class="btn soft" id="csv">${I.copy}הורדת הדוח (Excel)</button>
    </div>${tabBar()}`;
    $('#hm').onchange = e => { histMonth = e.target.value; render('officer'); };
    $('#csv').onclick = () => {
      const q = v => '"' + String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"';
      const head = ['גן', 'גננת', 'יעד', 'יציאה', 'חזרה משוערת', 'חזרה', 'ילדים', 'חזרו', 'אנשי צוות', 'סטטוס', 'איחור'];
      const lines = all.map(t => [t.gan, t.by, t.dest, new Date(t.start).toLocaleString('he-IL'), new Date(t.r).toLocaleString('he-IL'), t.status === 'out' ? '' : new Date(t.at).toLocaleString('he-IL'), t.kids, t.back ?? '', t.staff, { out: 'בחוץ', back: 'חזרו', cancel: 'בוטל' }[t.status], t.late ? 'כן' : ''].map(q).join(','));
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [head.map(q).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = `tiyulim-${histMonth}.csv`; document.body.appendChild(a); a.click(); a.remove();
    };
    bindTabs();
  };
  draw();
  DATA.firebase(council).then(fb => Promise.all([...council.gans, ...(council.old || []).filter(o => !council.gans.some(g => g.id === o.id))].map(async g => ({ g, trips: await fb.monthTrips(council, g.id, histMonth) }))))
    .then(r => { rows = r.sort((a, b) => b.trips.length - a.trips.length); }, () => { err = true; rows = []; }).then(() => screen === 'officer' && ov === 'hist' && draw());
}

// ---------- accessibility pass over every screen: names for controls, decorative icons hidden ----------
function a11yFix(root = document) {
  root.querySelectorAll('svg:not([aria-hidden])').forEach(s => s.setAttribute('aria-hidden', 'true'));
  root.querySelectorAll('.field').forEach(f => {
    const l = f.querySelector(':scope > .lbl:not(label)'), c = f.querySelector('input:not([type=radio]),select,textarea');
    if (l && c?.id) { const n = document.createElement('label'); n.className = l.className; n.htmlFor = c.id; n.innerHTML = l.innerHTML; l.replaceWith(n); }
  });
  root.querySelectorAll('input:not([type=radio]):not([type=checkbox]),textarea,select').forEach(c => {
    if (!c.labels?.length && !c.getAttribute('aria-label') && c.placeholder) c.setAttribute('aria-label', c.placeholder);
  });
}
// called by app.js right before the first render
function councilBoot() {
  council = readCouncil();
  new MutationObserver(() => a11yFix(app)).observe(app, { childList: true, subtree: true });
  alertFlush(); fbFlush();
}
// on the teacher's home screen: an optional reminder to her own phone at return time
function teacherAlertCard() {
  const body = app.querySelector('.body');
  if (!body || !cfg?.mt) return;
  const tt = topicOk(store.get('tt'));
  const box = document.createElement('div');
  box.innerHTML = tt ? `<details class="card tdet"><summary>${I.bell}<b>תזכורת לטלפון שלי בשעת החזרה – פועלת</b></summary>${subscribeCard(tt, 'רק לטלפון שלך')}<button type="button" class="link" id="ttOff">כיבוי התזכורת</button></details>`
    : `<button type="button" class="dashlink" id="ttOn"><span class="chi r">${I.bell}</span><span><b>תזכורת לטלפון שלי בשעת החזרה</b><small>מגיעה גם כשהאפליקציה סגורה</small></span><i aria-hidden="true">‹</i></button>`;
  body.appendChild(box);
  if (tt) { bindSubscribe(); $('#ttOff').onclick = () => { store.del('tt'); render(); }; }
  else $('#ttOn').onclick = () => { store.set('tt', 'mzt' + rnd()); render(); setTimeout(() => app.querySelector('.tdet')?.setAttribute('open', ''), 0); };
}
