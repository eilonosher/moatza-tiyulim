'use strict';
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const I = {
  bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 18v3M16 18v3"/><circle cx="8" cy="14.5" r=".6" fill="currentColor"/><circle cx="16" cy="14.5" r=".6" fill="currentColor"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  kid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="3"/><path d="M8 21v-5l-2-3 3-3h6l3 3-2 3v5"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a5.5 5.5 0 013.5 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.3 2.2 2.2 0 00.2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16l-4-4 4-4M3 12h14M17 8l4 4-4 4"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3"/></svg>',
  radar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0118 0"/><path d="M7 12a5 5 0 0110 0"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 12l5-6"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>',
  hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 103-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/></svg>',
};
const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6', '#ef4444', '#14b8a6'];
const color = s => COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

// ---------- config lives in the link (no server) ----------
const b64e = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));

// ---------- local state (falls back to memory when storage is blocked or full) ----------
const mem = {};
const store = {
  get(k) { try { const v = localStorage.getItem(k); if (v != null) return v; } catch { /* blocked */ } return k in mem ? mem[k] : null; },
  set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch { /* blocked or full */ } },
  del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch { /* blocked */ } },
};
const LS = { get: k => { try { return JSON.parse(store.get(k)); } catch { return null; } }, set: (k, v) => v == null ? store.del(k) : store.set(k, JSON.stringify(v)) };

const NAME_MAX = 30;
const cleanName = n => typeof n === 'string' ? [...n.replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('') : '';
function cleanConfig(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const gan = typeof c.gan === 'string' ? c.gan.trim() : '';
  const teachers = [...new Set((Array.isArray(c.teachers) ? c.teachers : []).map(cleanName).filter(Boolean))];
  if (!gan && !teachers.length) return null;
  const remind = Math.round(+c.remind);
  return { ...ganExtra(c), gan, phone: typeof c.phone === 'string' || typeof c.phone === 'number' ? String(c.phone).trim() : '', remind: remind >= 5 && remind <= 1440 ? remind : 120, teachers, ch: c.ch === 'sms' ? 'sms' : '', t: typeof c.t === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(c.t) ? c.t : '', u: +c.u || 0, p: typeof c.p === 'string' && /^[0-9a-f]{64}$/.test(c.p) ? c.p : '' };
}

// ---------- manager code: only its hash is kept (in the app for the default code, in the link once she changes it) ----------
const DEFAULT_PIN = '5110ee6cfd462304d1fc06b60f4080f23e5831ef28de5218d0ab292a36838655';
async function pinHash(code) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('gan-trips:' + code));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const session = { get: () => { try { return sessionStorage.getItem('adm') === '1'; } catch { return !!session.m; } }, set() { session.m = 1; try { sessionStorage.setItem('adm', '1'); } catch { /* blocked */ } } };
const hashParts = () => location.hash.replace(/^#/, '').split(/[&#]/);
const hashCfg = () => (hashParts().find(x => x.startsWith('c=')) || '').slice(2);
const wantsSetup = () => hashParts().includes('setup');
const wantsDash = () => hashParts().includes('dash');
let badLink = false;
function readConfig(sync) {
  const cached = cleanConfig(LS.get('cfg'));
  const raw = hashCfg();
  badLink = false;
  if (raw) {
    let c = null;
    try { c = cleanConfig(b64d(raw)); } catch { /* bad link */ }
    if (!c) badLink = true;
    // another tab saved a different gan: keep this tab's gan without writing, so two tabs don't fight
    else if (sync && cached && c.id !== cached.id) return c;
    // an older link (e.g. the one an installed app was saved with) must not replace newer settings
    else if (!cached || c.u >= cached.u || (c.id && c.id !== cached.id)) {
      c = mergeOfficer(cached, c);
      // a link from an alert carries no Firebase keys: keep the ones this phone already has for the same gan and project
      if (cached && c.id === cached.id && c.cid === cached.cid && JSON.stringify(c.fb) === JSON.stringify(cached.fb)) c = { ...c, mk: c.mk || cached.mk, tk: c.tk || cached.tk };
      // an alert link opened on a phone that never had this gan's keys cannot report or read trips: don't save it as setup
      if (c.m === 'fb' && !c.tk && !c.mk) { badLink = true; return cached; }
      LS.set('cfg', c); return c;
    }
  }
  return cached;
}
let cfg = readConfig();
const linkFor = c => location.origin + location.pathname + '#c=' + b64e(c);
function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('9720')) d = '972' + d.slice(4);
  if (d.startsWith('0')) d = '972' + d.slice(1);
  else if (/^5\d{8}$/.test(d)) d = '972' + d;
  return d;
}
const phoneOk = d => d.length >= 11 && d.length <= 15 && (!d.startsWith('972') || d.length === 11 || d.length === 12);

const extras = () => (LS.get('extraTeachers') || []).map(cleanName).filter(Boolean);
const teachers = () => [...new Set([...(cfg?.teachers || []), ...extras()])];
const me = () => store.get('me');
const setMe = n => n ? store.set('me', n) : store.del('me');
function getTrip() {
  const t = LS.get('trip');
  if (!t || typeof t !== 'object' || !(+t.start > 0)) return null;
  return { start: +t.start, dest: String(t.dest ?? ''), kids: Math.max(0, Math.round(+t.kids) || 0), staff: Math.max(0, Math.round(+t.staff) || 0), eta: +t.eta > 0 ? +t.eta : null, by: typeof t.by === 'string' && t.by ? t.by : me() || '' };
}
const sameDay = (a, b = Date.now()) => new Date(a).toDateString() === new Date(b).toDateString();
const hhmm = d => new Date(d).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false });
const when = (d, ref) => sameDay(d, ref) ? hhmm(d) : new Date(d).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) + ' ' + hhmm(d);
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)); const h = Math.floor(m / 60); return h ? `${h} שע' ${m % 60} דק'` : `${m} דק'`; };
const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':'); };

function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2600); }
function sendWhatsApp(text) {
  const phone = normPhone(cfg?.phone);
  if (cfg?.ch === 'sms') { location.href = 'sms:' + (phoneOk(phone) ? '+' + phone : '') + '?&body=' + encodeURIComponent(text.replace(/\*/g, '')); return; }
  location.href = (phoneOk(phone) ? `https://wa.me/${phone}` : 'https://wa.me/') + '?text=' + encodeURIComponent(text);
}
function copyText(text, okMsg) {
  const fallback = () => {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* unsupported */ }
    ta.remove(); toast(ok ? okMsg : 'לא הצלחתי להעתיק');
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast(okMsg), fallback); else fallback();
}
// ---------- manager board: each report also goes to a free public relay (ntfy.sh), on a secret channel in the link; it keeps 12 hours ----------
const NTFY = 'https://ntfy.sh/';
const KEEP_H = 12;
const newTopic = () => 'gan' + [...crypto.getRandomValues(new Uint8Array(24))].map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const tripId = t => String(t.start) + '-' + [...String(t.by || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
function report(k, t, extra = {}) {
  const cur = cfg;
  if (t.c?.t && t.c.t !== cfg?.t) cfg = t.c;
  try { reportTo(k, t, extra); } finally { cfg = cur; }
}
function reportTo(k, t, extra) {
  if (!cfg?.t) return;
  const ev = { v: 1, k, id: tripId(t), by: t.by || me() || '', dest: t.dest, kids: t.kids, staff: t.staff, start: t.start, eta: t.eta || null, r: remindAt(t), at: Date.now(), ...extra };
  if (cfg.m !== 'fb') { LS.set('outbox', [...(LS.get('outbox') || []), { tp: cfg.t, g: cfg.gan, ev }].slice(-30)); flush(); }
  tripAlerts(ev); fbReport(ev);
}
const RECHECK = 15000;
async function flush() {
  if (flush.busy) return;
  flush.busy = true;
  clearTimeout(flush.t);
  try {
    for (;;) {
      const q = (LS.get('outbox') || []).filter(x => x?.ev && Date.now() - x.ev.at < KEEP_H * 3600000);
      LS.set('outbox', q.length ? q : null);
      if (!q.length) break;
      // a send still on its way (the page left for WhatsApp a moment ago) may not be on the server yet: give it a moment, send the others meanwhile
      const ready = x => !x.tried || Date.now() - x.tried >= RECHECK;
      const item = q.find(ready);
      if (!item) { flush.t = setTimeout(flush, Math.max(...q.map(x => RECHECK - (Date.now() - x.tried))) + 200); break; }
      const { tp, ev, tried } = item;
      const same = x => x?.ev?.id === ev.id && x.ev.k === ev.k && x.ev.at === ev.at;
      if (tried) {
        const seen = await fetch(NTFY + tp + '/json?poll=1&since=' + KEEP_H + 'h', { cache: 'no-store' }).then(r => r.ok ? r.text() : null, () => null);
        if (seen == null) { flush.t = setTimeout(flush, RECHECK); break; }
        if (seen.split('\n').some(l => { try { const e = JSON.parse(JSON.parse(l).message); return e.id === ev.id && e.k === ev.k && e.at === ev.at; } catch { return false; } })) {
          LS.set('outbox', (LS.get('outbox') || []).filter(x => !same(x))); continue;
        }
      }
      LS.set('outbox', (LS.get('outbox') || []).map(x => same(x) ? { ...x, tried: Date.now() } : x));
      const ok = await fetch(NTFY + tp, { method: 'POST', body: JSON.stringify(ev), keepalive: true }).then(r => r.ok, () => false);
      if (!ok) { flush.t = setTimeout(flush, RECHECK + 200); break; }
      LS.set('outbox', (LS.get('outbox') || []).filter(x => !same(x)));
    }
  } finally { flush.busy = false; }
}
window.addEventListener('online', flush);

const remindAt = t => t.eta || t.start + (cfg?.remind || 120) * 60000;
function icsFile(t) {
  const f = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const at = Math.max(remindAt(t), Date.now() + 2 * 60000), url = linkFor(cfg);
  const e = v => String(v).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const fold = l => { const out = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); };
  const txt = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//gan-trips//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:trip-${t.start}@gan-trips`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(at)}`, `DTEND:${f(at + 15 * 60000)}`,
    `SUMMARY:${e('לעדכן חזרה מהטיול – ' + t.dest)}`, `DESCRIPTION:${e('חזרתם? לסמן "חזרנו לגן" באפליקציה: ' + url)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e('לעדכן חזרה מהטיול – ' + t.dest)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar;charset=utf-8' }));
  a.download = 'tizkoret-tiyul.ics';
  document.body.appendChild(a); a.click(); a.remove();
}
let notifTimer;
function scheduleNotif(t) {
  clearTimeout(notifTimer);
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const ms = remindAt(t) - Date.now();
  if (ms <= 0 || ms > 2 ** 31 - 1) return;
  notifTimer = setTimeout(() => {
    if (!LS.get('trip')) return;
    const body = `חזרתם מ${t.dest}? לסמן "חזרנו לגן" ולשלוח הודעה`;
    const plain = () => { try { new Notification('תזכורת: לעדכן חזרה מהטיול', { body }); } catch { /* not allowed here */ } };
    if (navigator.serviceWorker?.controller) navigator.serviceWorker.ready.then(r => r.showNotification('תזכורת: לעדכן חזרה מהטיול', { body, icon: 'icon-192.png', tag: 'trip', requireInteraction: true })).catch(plain);
    else plain();
  }, ms);
}
const outMsg = t => `🚌 *יציאה לטיול*\nגן: ${cfg.gan}\nגננת: ${t.by || me()}\nיעד: ${t.dest}\nילדים: ${t.kids}\nאנשי צוות: ${t.staff}\nשעת יציאה: ${when(t.start)}` + (t.eta ? `\nחזרה משוערת: ${when(t.eta, t.start)}` : '');

I.x = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
I.home = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/></svg>';
I.link = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1"/></svg>';

const initial = s => esc([...String(s)][0] || '?');
const avatar = (n, cls = '') => `<span class="av ${cls}" style="--c:${color(n)}">${initial(n)}</span>`;

function scene(kind) {
  const bus = `<g class="bus"><g transform="translate(0 -4)">
      <rect x="0" y="0" width="64" height="30" rx="8" fill="#ffd166"/><rect x="0" y="20" width="64" height="5" fill="#f4a93b"/>
      <rect x="6" y="5" width="12" height="10" rx="2.5" fill="#cfe9ff"/><rect x="21" y="5" width="12" height="10" rx="2.5" fill="#cfe9ff"/><rect x="36" y="5" width="12" height="10" rx="2.5" fill="#cfe9ff"/>
      <rect x="51" y="5" width="9" height="15" rx="2.5" fill="#cfe9ff"/><circle cx="15" cy="31" r="5.5" fill="#2b2d52"/><circle cx="49" cy="31" r="5.5" fill="#2b2d52"/>
      <circle cx="15" cy="31" r="2" fill="#fff"/><circle cx="49" cy="31" r="2" fill="#fff"/></g></g>`;
  const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-2" y="0" width="4" height="12" rx="2" fill="rgba(255,255,255,.55)"/><circle cx="0" cy="-4" r="10" fill="rgba(255,255,255,.45)"/></g>`;
  return `<svg class="scene" viewBox="0 0 400 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle class="sun" cx="70" cy="34" r="17" fill="#ffe29a"/><circle cx="70" cy="34" r="28" fill="#ffe29a" opacity=".25"/>
    <g class="cloud c1" fill="#fff" opacity=".7"><ellipse cx="300" cy="30" rx="22" ry="8"/><ellipse cx="288" cy="25" rx="11" ry="9"/><ellipse cx="306" cy="23" rx="9" ry="7"/></g>
    <g class="cloud c2" fill="#fff" opacity=".45"><ellipse cx="170" cy="18" rx="16" ry="6"/><ellipse cx="162" cy="14" rx="8" ry="7"/></g>
    <path d="M0 86 Q90 54 190 78 T400 66 V130 H0Z" fill="rgba(255,255,255,.16)"/>
    ${tree(118, 64, .9)}${tree(342, 56, 1.1)}${tree(360, 62, .7)}
    <path d="M0 104 Q120 82 230 100 T400 94 V130 H0Z" fill="rgba(255,255,255,.26)"/>
    ${kind === 'trip' ? '<path d="M-10 97 H410" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-dasharray="10 12" stroke-linecap="round"/>' : ''}
    ${kind === 'trip' || kind === 'home' ? `<g transform="translate(${kind === 'home' ? 230 : 0} ${kind === 'trip' ? 62 : 58})">${bus}</g>` : ''}
  </svg>`;
}

const hero = ({ theme = 'sky', kind = 'home', sub, user, body = '' }) => `
  <header class="hero ${theme}" id="hero">
    <div class="bar">
      <div class="logo">${I.bus}</div>
      <div class="bt"><b>${esc((screen === 'officer' ? council?.k : cfg?.gan) || 'יוצאים לטיול')}</b><span>${esc(sub || 'דיווח יציאה וחזרה מטיול')}</span></div>
      ${user ? avatar(user, 'sm') : ''}
    </div>
    <div class="htext">${body}</div>
    ${scene(kind)}
  </header>`;

const stepper = (id, val, label, step = 1) => `
  <div class="field"><div class="lbl">${label}</div>
    <div class="stepper"><button type="button" class="pl" data-step="${id}" data-d="${step}" aria-label="הוספה">${I.plus}</button><input id="${id}" type="number" inputmode="numeric" min="0" value="${esc(val)}" placeholder="0"><button type="button" data-step="${id}" data-d="-${step}" aria-label="הפחתה">−</button></div></div>`;
function bindSteppers() {
  app.querySelectorAll('[data-step]').forEach(b => b.onclick = () => {
    const i = $('#' + b.dataset.step); i.value = Math.max(0, (+i.value || 0) + +b.dataset.d);
    i.parentElement.classList.remove('bump'); void i.offsetWidth; i.parentElement.classList.add('bump');
  });
}
const head = (icon, title, sub, tone = 'v') => `<div class="ch"><span class="chi ${tone}">${icon}</span><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div></div>`;
const inp = (icon, html) => `<label class="inp"><span class="ii">${icon}</span>${html}</label>`;

// ---------- screens ----------
let screen = null;
function route() {
  if (officerArea()) return 'officer';
  if (!cfg && !wantsSetup()) return 'welcome';
  if (wantsSetup() || !cfg) return 'setup';
  if (wantsDash()) return 'dash';
  if (getTrip()) return 'trip';
  if (!me() || !teachers().includes(me())) return 'pick';
  const d = LS.get('lastDone');
  return LS.get('showDone') && d && sameDay(d.at) ? 'done' : 'home';
}
// keep the settings in the address, so "add to home screen" (iOS keeps its own storage) and reloads always carry them
function keepLink() {
  if (!cfg || wantsSetup() || hashCfg() === b64e(cfg)) return;
  try { history.replaceState(null, '', location.pathname + location.search + '#c=' + b64e(cfg) + (wantsDash() ? '&dash' : '')); } catch { /* ignore */ }
}
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function iosManifest() {
  // iOS gives the home-screen app separate storage, so its start address must include the settings link
  const l = document.querySelector('link[rel=manifest]');
  if (!isIOS || !l || !cfg) return;
  const abs = u => new URL(u, location.href).href;
  const m = { name: cfg.gan || 'יוצאים לטיול', short_name: 'טיול', lang: 'he', dir: 'rtl', start_url: linkFor(cfg), scope: abs('./'), display: 'standalone', background_color: '#f5f6fb', theme_color: '#4f46e5',
    icons: [{ src: abs('icon-192.png'), sizes: '192x192', type: 'image/png' }, { src: abs('icon-512.png'), sizes: '512x512', type: 'image/png' }] };
  l.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(m));
}
function render(force) {
  clearInterval(render.tick); clearInterval(render.poll);
  document.querySelector('.sheet')?.remove();
  screen = force || route();
  if (!['setup', 'officer', 'welcome'].includes(screen)) keepLink();
  iosManifest();
  document.body.dataset.screen = screen;
  ({ officer: officerScreen, welcome: welcomeScreen, setup: setupScreen, pick: pickScreen, home: homeScreen, trip: tripScreen, done: doneScreen, dash: dashScreen })[screen]();
  if (screen === 'home') teacherAlertCard();
  window.scrollTo(0, 0);
}

const REMIND = [[60, 'שעה'], [90, 'שעה וחצי'], [120, 'שעתיים'], [180, '3 שעות'], [240, '4 שעות']];
const dashOk = () => session.get() || LS.get('dashKey') === (cfg?.p || DEFAULT_PIN);
function lockScreen(pasteCard, target = 'setup') {
  app.innerHTML = `
    ${hero({ kind: 'setup', sub: target === 'dash' ? 'לוח מנהלת' : 'הגדרות המעון', body: `<h1>כניסת מנהלת</h1><p>${target === 'dash' ? 'הלוח' : 'ההגדרות'} פתוחים רק למי שיש לה את קוד המנהלת.</p>` })}
    <div class="body">
      ${!cfg || badLink ? pasteCard : ''}
      <section class="card">
        ${head(I.lock, 'קוד מנהלת', 'מקלידים את הקוד ולוחצים כניסה', 'v')}
        ${inp(I.lock, '<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" dir="ltr" placeholder="••••••">')}
      </section>
      <button class="btn" id="unlock">${I.lock}${target === 'dash' ? 'כניסה ללוח' : 'כניסה להגדרות'}</button>
      ${cfg ? `<div class="foot"><button class="link" id="back">חזרה לאפליקציה</button></div>` : ''}
    </div>`;
  const go = async () => {
    const v = $('#pin').value.trim();
    if (!v) return toast('מה הקוד?');
    let h = ''; try { h = await pinHash(v); } catch { return toast('הדפדפן הזה לא תומך בבדיקת הקוד'); }
    if (h !== (cfg?.p || DEFAULT_PIN)) { $('#pin').value = ''; return toast('הקוד לא נכון'); }
    session.set(); LS.set('dashKey', h); render(target);
  };
  $('#unlock').onclick = go;
  $('#pin').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  if (cfg) $('#back').onclick = () => { history.replaceState(null, '', location.pathname + '#c=' + b64e(cfg)); render(); };
}
function setupScreen() {
  const c = cfg || { gan: '', phone: '', teachers: [], remind: 120, p: '', ch: '' };
  let ch = c.ch || '';
  let list = [...new Set([...c.teachers, ...extras()])], remind = c.remind || 120;
  const pasteCard = `<section class="card">
        ${head(I.link, badLink ? 'הקישור שנפתח לא שלם' : 'גננת? יש לך קישור מהמנהלת', badLink ? 'כנראה חסר בו חלק. אפשר להדביק כאן את הקישור המלא, או לבקש מהמנהלת לשלוח שוב' : 'פותחים אותו, או מדביקים אותו כאן', 'g')}
        <div class="addrow">${inp(I.link, '<input id="paste" dir="ltr" inputmode="url" autocomplete="off" placeholder="https://...">')}<button type="button" class="sq" id="pasteOk" aria-label="פתיחה">${I.check}</button></div>
      </section>`;
  if (!session.get()) return lockScreen(pasteCard);
  app.innerHTML = `
    ${hero({ kind: 'setup', sub: 'הגדרות המעון', body: `<h1>${cfg ? 'עריכת הגדרות' : 'ברוכים הבאים'}</h1><p>ממלאים פעם אחת ושולחים לגננות קישור. בלי הרשמה.</p>` })}
    <div class="body">
      ${!cfg || badLink ? pasteCard : ''}
      ${cfg ? `<button class="dashlink" id="toDash"><span class="chi g">${I.radar}</span><span><b>לוח מנהלת: מי בטיול עכשיו</b><small>רואים מי בחוץ, בזמן אמת</small></span><i>‹</i></button>` : ''}
      <section class="card">
        ${head(I.home, 'פרטי הגן', 'השם יופיע בכל הודעה')}
        ${inp(I.bus, `<input id="gan" maxlength="60" value="${esc(c.gan)}" placeholder="למשל: מעון החצב">`)}
      </section>
      <section class="card">
        ${head(I.users, 'הגננות', 'גננת חדשה יכולה גם להוסיף את עצמה', 'p')}
        <div class="chips" id="chips"></div>
        <div class="addrow">${inp(I.plus, `<input id="teachers" placeholder="שם של גננת">`)}<button type="button" class="sq" id="tAdd" aria-label="הוספה">${I.plus}</button></div>
      </section>
      <section class="card">
        ${head(I.wa, 'מספר קב"ט המועצה', 'לכאן יגיעו הודעות היציאה והחזרה. אם משאירים ריק, הגננת בוחרת למי לשלוח', 'g')}
        <div class="seg" id="chSeg" style="margin-bottom:12px"><button type="button" data-ch="">וואטסאפ</button><button type="button" data-ch="sms">הודעה רגילה (SMS)</button></div>
        ${inp(I.wa, `<input id="phone" inputmode="tel" dir="ltr" value="${esc(c.phone)}" placeholder="050-1234567">`)}
      </section>
      <section class="card">
        ${head(I.bell, 'תזכורת לגננת', 'אחרי כמה זמן להזכיר לסמן "חזרנו"', 'o')}
        <div class="seg" id="seg">${REMIND.map(([m, t]) => `<button type="button" data-r="${m}">${t}</button>`).join('')}</div>
        <input id="remind" type="hidden" value="${remind}">
        <div class="hint">אם הגננת רושמת שעת חזרה משוערת, התזכורת תגיע בשעה הזו.</div>
      </section>
      <section class="card">
        ${head(I.lock, 'קוד מנהלת', 'לא חובה: קוד חדש במקום הנוכחי, 4 עד 12 ספרות', 'v')}
        ${inp(I.lock, '<input id="newPin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12" dir="ltr" placeholder="קוד חדש">')}
      </section>
      <button class="btn" id="save">${I.link}יצירת קישור לגננות</button>
      <div id="out"></div>
      ${cfg ? `<div class="foot"><button class="link" id="back">חזרה לאפליקציה</button></div>` : ''}
      ${cfg && !badLink && standalone() ? pasteCard : ''}
    </div>`;
  const drawChips = () => {
    $('#chips').innerHTML = list.length ? list.map((n, i) => `<span class="chipx" style="--c:${color(n)}">${avatar(n, 'xs')}${esc(n)}<button type="button" data-rm="${i}" aria-label="הסרה">${I.x}</button></span>`).join('') : '<span class="empty">עוד לא נוספו גננות</span>';
    app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const n = list.splice(+b.dataset.rm, 1)[0]; drawChips(); if (saveList()) toast(`${n} נמחקה מהרשימה`); });
  };
  const saveList = () => {
    if (!cfg) return false;
    cfg = { ...cfg, teachers: [...list], t: cfg.t || newTopic(), u: Date.now() };
    LS.set('cfg', cfg); LS.set('extraTeachers', []);
    return true;
  };
  const addNames = (text = $('#teachers').value) => {
    const v = text.split(/[\r\n,;]/).map(cleanName).filter(Boolean);
    v.forEach(n => { if (!list.includes(n)) list.push(n); });
    $('#teachers').value = ''; drawChips(); if (v.length) saveList(); return v.length;
  };
  const drawSeg = () => app.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('on', +b.dataset.r === remind));
  drawChips(); drawSeg();
  $('#tAdd').onclick = () => { addNames(); $('#teachers').focus(); };
  $('#teachers').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addNames(); } };
  // a pasted list (one name per line) must not be glued together: an input drops the line breaks
  $('#teachers').onpaste = e => {
    const t = e.clipboardData?.getData('text');
    if (t && /[\r\n,;]/.test(t)) { e.preventDefault(); addNames($('#teachers').value + ',' + t); } else setTimeout(addNames);
  };
  const drawCh = () => app.querySelectorAll('[data-ch]').forEach(b => b.classList.toggle('on', b.dataset.ch === ch));
  app.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { ch = b.dataset.ch; drawCh(); });
  drawCh();
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { remind = +b.dataset.r; $('#remind').value = remind; drawSeg(); });
  if (cfg) $('#back').onclick = () => { history.replaceState(null, '', location.pathname + '#c=' + b64e(cfg)); render(); };
  if (cfg) $('#toDash').onclick = () => openDash();
  if ($('#paste')) {
    const go = () => {
      const v = $('#paste').value.trim(), m = v.match(/[#&]c=([A-Za-z0-9_-]+)/);
      let c = null; try { c = m && cleanConfig(b64d(m[1])); } catch { /* bad */ }
      if (!c) return toast('זה לא הקישור של האפליקציה, או שחסר בו חלק');
      cfg = c; LS.set('cfg', c); badLink = false;
      history.replaceState(null, '', location.pathname + '#c=' + b64e(c)); render();
    };
    $('#pasteOk').onclick = go;
    $('#paste').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
  }
  $('#save').onclick = async () => {
    addNames();
    const np = $('#newPin').value.trim();
    if (np && !/^\d{4,12}$/.test(np)) return toast('הקוד צריך להיות 4 עד 12 ספרות');
    const nc = { ...ganExtra(c), o: 0, gan: $('#gan').value.trim(), phone: $('#phone').value.trim(), remind, teachers: [...list], ch, t: c.t || newTopic(), u: Date.now(), p: c.p || '' };
    if (!nc.gan) return toast('חסר שם המעון');
    if (nc.phone && !phoneOk(normPhone(nc.phone))) return toast('מספר הטלפון לא תקין');
    if (np) { try { nc.p = await pinHash(np); nc.pm = 1; } catch { return toast('הדפדפן הזה לא תומך בשינוי הקוד'); } $('#newPin').value = ''; toast('הקוד החדש נשמר'); }
    cfg = nc; badLink = false; LS.set('cfg', nc); LS.set('extraTeachers', []);
    const link = linkFor(teacherCfg(nc));
    $('#out').innerHTML = `
      <section class="card ready">
        <div class="ok-ic">${I.check}</div>
        <h3>הקישור מוכן</h3>
        <p class="hint">שולחים אותו לגננות, למשל בקבוצת הצוות. כל אחת פותחת, בוחרת את השם שלה ומוסיפה למסך הבית.</p>
        <div class="share" id="lnk">${esc(link)}</div>
        <div class="btns"><button class="btn wa" id="share">${I.wa}שליחה בוואטסאפ</button><button class="btn soft" id="copy">${I.copy}העתקה</button></div>
      </section>
      <section class="card">
        ${head(I.radar, 'לוח המנהלת', 'קישור אישי שלך. פותחים אותו ומוסיפים למסך הבית. לא שולחים לגננות', 'g')}
        <div class="btns"><button class="btn soft" id="dashOpen">${I.radar}פתיחת הלוח</button><button class="btn soft" id="dashCopy">${I.copy}העתקה</button></div>
      </section>
      <div class="foot"><button class="link" id="open">פתיחת האפליקציה במכשיר הזה</button></div>`;
    $('#dashOpen').onclick = () => openDash();
    $('#dashCopy').onclick = () => copyText(linkFor(nc) + '&dash', 'הקישור ללוח הועתק');
    $('#share').onclick = () => location.href = 'https://wa.me/?text=' + encodeURIComponent(`אפליקציית דיווח טיולים של ${nc.gan}.\nפותחים את הקישור, בוחרים את השם שלך ומוסיפים למסך הבית:\n${link}`);
    $('#copy').onclick = () => copyText(link, 'הקישור הועתק');
    $('#open').onclick = () => { history.replaceState(null, '', location.pathname + '#c=' + b64e(nc)); render(); };
    $('#out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}

function pickScreen() {
  app.innerHTML = `
    ${hero({ kind: 'pick', body: `<h1>מי את?</h1><p>בוחרים פעם אחת, והאפליקציה זוכרת</p>` })}
    <div class="body">
      <div class="names">
        ${teachers().map((t, i) => `<button class="name" data-i="${i}" style="--c:${color(t)};animation-delay:${60 + i * 50}ms">${avatar(t, 'lg')}<b>${esc(t)}</b>${extras().includes(t) && !(cfg?.teachers || []).includes(t) ? `<span class="del" data-del="${i}" role="button" aria-label="מחיקה">${I.x}</span>` : ''}</button>`).join('')}
        <button class="name add" id="add" style="animation-delay:${60 + teachers().length * 50}ms"><span class="av lg">${I.plus}</span><b>אני חדשה</b></button>
      </div>
      <div class="foot"><button class="link" id="admin">${I.gear}ניהול (למנהלת)</button><button class="link" id="dash">${I.radar}לוח מנהלת: מי בטיול</button></div>
    </div>`;
  $('#dash').onclick = () => openDash();
  app.querySelectorAll('[data-del]').forEach(x => x.onclick = e => {
    e.stopPropagation();
    const n = teachers()[+x.dataset.del];
    if (!confirm(`למחוק את ${n} מהרשימה?`)) return;
    LS.set('extraTeachers', extras().filter(t => t !== n));
    render();
  });
  app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { setMe(teachers()[+b.dataset.i]); render(); });
  $('#add').onclick = () => {
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.innerHTML = `<div class="card"><div class="grab"></div>
      ${head(I.plus, 'הוספת השם שלך', 'השם יישמר בטלפון הזה', 'p')}
      ${inp(I.users, `<input id="newName" maxlength="${NAME_MAX}" placeholder="השם שלך" autocomplete="given-name">`)}
      <button class="btn" id="addOk">${I.check}הוספה</button>
      <div class="center"><button class="link" id="addNo">ביטול</button></div></div>`;
    document.body.appendChild(sheet);
    $('#newName').focus();
    const close = () => { sheet.classList.add('out'); setTimeout(() => sheet.remove(), 200); };
    sheet.onclick = e => { if (e.target === sheet) close(); };
    $('#addNo').onclick = close;
    const ok = () => {
      if (!sheet.isConnected) return;
      const n = cleanName($('#newName').value);
      if (!n) return toast('מה השם שלך?');
      if (!teachers().includes(n)) LS.set('extraTeachers', [...extras(), n]);
      setMe(n); sheet.remove(); render();
    };
    $('#addOk').onclick = ok;
    $('#newName').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
  };
  $('#admin').onclick = () => render('setup');
}

function homeScreen() {
  const last = LS.get('last') || {};
  const h = new Date().getHours();
  const greet = h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : 'ערב טוב';
  app.innerHTML = `
    ${hero({ kind: 'home', user: me(), body: `<p class="pre">${greet},</p><h1>${esc(me())}</h1><p>יוצאים לטיול? ממלאים פרטים ולוחצים על הכפתור</p>` })}
    <div class="body">
      <section class="card">
        <div class="field"><div class="lbl">לאן יוצאים?</div>${inp(I.pin, `<input id="dest" placeholder="למשל: הגינה הציבורית" value="${esc(last.dest || '')}">`)}</div>
        <div class="grid2">
          ${stepper('kids', last.kids || '', `<span class="tag p">${I.kid}</span>ילדים`)}
          ${stepper('staff', last.staff || '', `<span class="tag v">${I.users}</span>אנשי צוות`)}
        </div>
        <div class="field"><div class="lbl">שעת חזרה משוערת <small>לא חובה</small></div>${inp(I.clock, '<input id="eta" type="text" inputmode="numeric" maxlength="5" dir="ltr" autocomplete="off" placeholder="15:30">')}</div>
      </section>
      <div class="foot"><button class="link" id="switch">${I.swap}לא ${esc(me())}? החלפת גננת</button></div>
    </div>
    <div class="dock"><button class="btn big go" id="go"><span class="bi">${I.bus}</span>יוצאים לטיול</button></div>`;
  bindSteppers();
  $('#switch').onclick = () => { setMe(null); render(); };
  $('#eta').oninput = e => {
    let v = e.target.value.replace(/[^\d:]/g, '');
    if (!v.includes(':') && v.length > 2) v = v.length === 3 && +v[0] > 2 ? v[0] + ':' + v.slice(1) : v.slice(0, 2) + ':' + v.slice(2, 4);
    e.target.value = v.slice(0, 5);
  };
  $('#go').onclick = () => {
    if (getTrip()) return render();
    const kids = count($('#kids').value), staff = count($('#staff').value), dest = $('#dest').value.replace(/\s+/g, ' ').trim(), etaV = $('#eta').value;
    if (!dest) return toast('לאן יוצאים?');
    if (!(kids > 0)) return toast(kids === 0 ? 'כמה ילדים יוצאים?' : 'מספר הילדים צריך להיות מספר שלם');
    if (kids > MAX_COUNT) return toast('מספר הילדים גדול מדי');
    if (!(staff > 0)) return toast(staff === 0 ? 'כמה אנשי צוות?' : 'מספר אנשי הצוות צריך להיות מספר שלם');
    if (staff > MAX_COUNT) return toast('מספר אנשי הצוות גדול מדי');
    let eta = null;
    if (etaV.trim()) {
      const m = etaV.trim().match(/^([01]?\d|2[0-3]):?([0-5]\d)$/);
      if (!m) return toast('שעת החזרה צריכה להיות כמו 15:30');
      const [, hh, mm] = m; const d = new Date(); d.setHours(+hh, +mm, 0, 0);
      if (isNaN(d)) return toast('שעת החזרה לא תקינה');
      // an earlier hour is tomorrow only when it is late in the day (a trip that crosses midnight); otherwise it is a typo
      if (d <= Date.now()) { if (Date.now() - d < 12 * 3600000) return toast('שעת החזרה כבר עברה. לתקן או להשאיר ריק'); d.setDate(d.getDate() + 1); }
      eta = d.getTime();
    }
    const t = { start: Date.now(), dest, kids, staff, eta, by: me(), c: cfg };
    LS.set('last', { dest, kids, staff });
    LS.set('trip', t);
    LS.set('showDone', null);
    report('out', t);
    render();
    sendWhatsApp(outMsg(t));
  };
}

const MAX_COUNT = 300;
// '' -> 0, anything that is not a whole number -> NaN
const count = v => { v = String(v).trim(); return v === '' ? 0 : /^\d+$/.test(v) ? +v : NaN; };

const RING = 2 * Math.PI * 84;
function tripScreen() {
  const t = getTrip();
  app.innerHTML = `
    ${hero({ theme: 'sun', kind: 'trip', user: t.by, body: `
      <span class="pill"><span class="dot"></span>בטיול עכשיו</span>
      <h1 class="dest">${esc(t.dest)}</h1>
      <div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="84" class="tr"/><circle cx="100" cy="100" r="84" class="pr" id="prog" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg>
        <div class="rc"><span>זמן בטיול</span><div class="timer" id="timer">${clock(Date.now() - t.start)}</div><span>תזכורת ב-${when(remindAt(t))}</span></div></div>
      <div class="stats">
        <div class="stat"><b>${t.kids}</b><span>ילדים</span></div>
        <div class="stat"><b>${t.staff}</b><span>צוות</span></div>
        <div class="stat"><b>${when(t.start)}</b><span>יציאה</span></div>
      </div>
      <div id="late"></div>` })}
    <div class="body">
      <section class="card remind">
        ${head(I.bell, `תזכורת לעדכן חזרה: ${when(remindAt(t))}`, 'כדי שהתזכורת תקפוץ גם כשהאפליקציה סגורה, מוסיפים אותה ליומן', 'o')}
        <button class="btn soft" id="cal">${I.cal}הוספת תזכורת ליומן</button>
      </section>
      <section class="card">${stepper('kidsBack', t.kids, `<span class="tag g">${I.kid}</span>כמה ילדים חזרו?`)}</section>
      <div class="foot">
        <button class="link" id="resend">${I.wa}שליחה חוזרת של הודעת היציאה</button>
        <button class="link" id="copyMsg">${I.copy}העתקת הודעת היציאה</button>
        <button class="link" id="cancel">ביטול הטיול בלי לשלוח הודעה</button>
      </div>
    </div>
    <div class="dock"><button class="btn big ok" id="back"><span class="bi">${I.check}</span>חזרנו לגן</button></div>`;
  bindSteppers();
  const tick = () => {
    const now = Date.now();
    $('#timer').textContent = clock(now - t.start);
    const frac = Math.min(1, (now - t.start) / Math.max(1, remindAt(t) - t.start));
    $('#prog').style.strokeDashoffset = RING * (1 - frac);
    const late = now > remindAt(t);
    $('#hero').classList.toggle('late', late);
    $('#late').innerHTML = late ? `<div class="warn">${I.alert}<span>${t.eta ? 'עברה שעת החזרה המשוערת' : 'הגיע הזמן לעדכן על חזרה'}. חזרתם? לסמן למטה</span></div>` : '';
  };
  tick(); render.tick = setInterval(tick, 1000);
  scheduleNotif(t);
  $('#cal').onclick = () => {
    icsFile(t); toast('פותחים את הקובץ ומאשרים הוספה ליומן');
    if ('Notification' in window && Notification.permission === 'default') Promise.resolve(Notification.requestPermission()).then(() => scheduleNotif(t)).catch(() => {});
  };
  $('#back').onclick = () => {
    if (!getTrip() || getTrip().start !== t.start) return render();
    const v = $('#kidsBack').value, back = count(v);
    if (String(v).trim() === '') return toast('כמה ילדים חזרו?');
    if (isNaN(back)) return toast('מספר הילדים צריך להיות מספר שלם');
    if (back > MAX_COUNT) return toast('מספר הילדים גדול מדי');
    const now = Date.now();
    const warn = back !== t.kids ? `\n⚠️ *שימו לב: יצאו ${t.kids} ילדים וחזרו ${back}*` : '';
    const msg = `✅ *חזרנו מהטיול*\nגן: ${(t.c || cfg).gan}\nגננת: ${me() || t.by}\nיעד: ${t.dest}\nילדים שחזרו: ${back} מתוך ${t.kids}\nשעת חזרה: ${when(now, t.start)} (משך הטיול: ${dur(now - t.start)})` + warn;
    LS.set('trip', null);
    LS.set('lastDone', { dest: t.dest, back, kids: t.kids, at: now, took: now - t.start, msg });
    LS.set('showDone', true);
    report('back', t, { back });
    render();
    sendWhatsApp(msg);
  };
  $('#resend').onclick = () => sendWhatsApp(outMsg(t));
  $('#copyMsg').onclick = () => copyText(outMsg(t).replace(/\*/g, ''), 'ההודעה הועתקה. אפשר להדביק אותה בכל אפליקציה');
  $('#cancel').onclick = () => { if (confirm('לבטל את הטיול בלי לשלוח הודעה?')) { report('cancel', t); LS.set('trip', null); render('home'); } };
}

function doneScreen() {
  const d = LS.get('lastDone') || {};
  const miss = d.kids != null && d.back !== d.kids;
  const conf = Array.from({ length: 22 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 0.12}s;--h:${['#ffd166', '#fff', '#ff6b9d', '#7c6cff', '#5eead4'][i % 5]};--r:${(i * 29) % 360}deg"></i>`).join('');
  app.innerHTML = `
    ${hero({ theme: miss ? 'red' : 'mint', kind: 'done', user: me(), body: `
      ${miss ? '' : `<div class="confetti">${conf}</div>`}
      <div class="big-ic">${miss ? I.alert : I.check}</div>
      <h1>${miss ? 'חזרתם – שימו לב' : 'חזרתם בשלום'}</h1>
      <p>${miss ? `יצאו ${d.kids} ילדים וחזרו ${d.back}` : (cfg?.ch === 'sms' ? 'הודעת החזרה נפתחה בהודעות' : 'הודעת החזרה נפתחה בוואטסאפ')}</p>` })}
    <div class="body">
      <section class="card sum">
        <div><span>יעד</span><b>${esc(d.dest || '')}</b></div>
        <div><span>ילדים</span><b>${d.back ?? ''}${d.kids != null ? ` / ${d.kids}` : ''}</b></div>
        <div><span>משך</span><b>${d.took ? dur(d.took) : ''}</b></div>
      </section>
      ${d.msg ? `<section class="card">${head(I.wa, 'ההודעה שנשלחה', 'אם לא נשלחה, אפשר לשלוח שוב', 'g')}<div class="msg">${esc(d.msg).replace(/\*/g, '')}</div></section>` : ''}
      <div class="foot"><button class="link" id="resend">${I.wa}שליחה חוזרת של הודעת החזרה</button>${d.msg ? `<button class="link" id="copyMsg">${I.copy}העתקת ההודעה</button>` : ''}</div>
    </div>
    <div class="dock"><button class="btn big go" id="new"><span class="bi">${I.bus}</span>טיול חדש</button></div>`;
  $('#new').onclick = () => { LS.set('showDone', null); render(); };
  $('#resend').onclick = () => d.msg && sendWhatsApp(d.msg);
  if (d.msg) $('#copyMsg').onclick = () => copyText(d.msg.replace(/\*/g, ''), 'ההודעה הועתקה. אפשר להדביק אותה בכל אפליקציה');
}

function openDash() {
  history.replaceState(null, '', location.pathname + '#c=' + b64e(cfg) + '&dash');
  render();
}
const ago = ms => { const m = Math.max(0, Math.floor(ms / 60000)); const h = Math.floor(m / 60); return h ? `${h}:${String(m % 60).padStart(2, '0')} שע'` : `${m} דק'`; };
const num = v => Number.isFinite(+v) && +v >= 0 && +v <= 10000 ? Math.round(+v) : null;
const tsOk = v => Number.isFinite(+v) && +v > 1.6e12 && +v < 4e12 ? +v : null;
function boardState(lines) {
  const trips = new Map();
  for (const l of lines) {
    let m, e;
    try { m = JSON.parse(l); if (m.event !== 'message') continue; e = JSON.parse(m.message); } catch { continue; }
    if (!e || e.v !== 1 || typeof e.id !== 'string' || !['out', 'back', 'cancel'].includes(e.k)) continue;
    const ev = { k: e.k, id: e.id.slice(0, 40), by: cleanName(e.by) || 'גננת', dest: String(e.dest || '').slice(0, 80), kids: num(e.kids), staff: num(e.staff), back: num(e.back),
      start: tsOk(e.start), eta: tsOk(e.eta), r: tsOk(e.r), at: tsOk(e.at) || m.time * 1000 };
    const cur = trips.get(ev.id);
    if (!cur || (ev.k !== 'out' && cur.k === 'out') || (ev.k === cur.k && ev.at > cur.at)) trips.set(ev.id, { ...cur, ...ev, start: ev.start || cur?.start });
  }
  const all = [...trips.values()];
  return {
    out: all.filter(t => t.k === 'out').sort((a, b) => (a.start || 0) - (b.start || 0)),
    back: all.filter(t => t.k === 'back').sort((a, b) => b.at - a.at),
  };
}
function dashScreen() {
  if (!dashOk()) return lockScreen('', 'dash');
  let st = null, err = false, last = 0;
  const draw = () => {
    const now = Date.now();
    const out = st?.out || [], back = st?.back || [];
    const late = out.filter(t => t.r && now > t.r);
    const theme = !st ? 'wait' : late.length ? 'red' : out.length ? 'amber' : 'green';
    const title = !st ? 'טוען…' : late.length ? (late.length === 1 ? `${esc(late[0].by)} עוד לא חזרה` : `${late.length} קבוצות עוד לא חזרו`)
      : !out.length ? 'כל הקבוצות בגן' : out.length === 1 ? 'קבוצה אחת בטיול' : `${out.length} קבוצות בטיול`;
    const sub = !st ? '' : late.length ? 'עבר הזמן שבו הן היו אמורות לחזור. כדאי להתקשר' : out.length ? `${out.reduce((a, t) => a + (t.kids || 0), 0)} ילדים מחוץ לגן` : 'אין כרגע אף קבוצה מחוץ לגן';
    const card = t => {
      const isLate = t.r && now > t.r;
      return `<article class="gc ${isLate ? 'late' : ''}">
        <div class="gh">${avatar(t.by)}<div><b>${esc(t.by)}</b><span>${esc(t.dest)}</span></div><em>${t.kids ?? '?'} ילדים</em></div>
        <div class="gw">${isLate ? `${I.alert}<b>מאחרת ${dur(now - t.r)}</b><span>הייתה אמורה לחזור ב-${hhmm(t.r)}</span>`
          : `${I.clock}<span>יצאו ב-${hhmm(t.start || t.at)}</span>${t.r ? `<b>חוזרים ב-${hhmm(t.r)}</b>` : ''}`}</div>
      </article>`;
    };
    const row = t => {
      const bad = t.kids != null && t.back != null && t.back !== t.kids;
      return `<div class="rr ${bad ? 'bad' : ''}"><span class="rk">${bad ? I.alert : I.check}</span><div><b>${esc(t.by)}</b><span>${bad ? `חזרו ${t.back} מתוך ${t.kids} ילדים` : `חזרו כל ${t.kids ?? ''} הילדים`}</span></div><time>${hhmm(t.at)}</time></div>`;
    };
    app.innerHTML = `<div class="db">
      <header class="dbt"><div><small>לוח מנהלת</small><b>${esc(cfg.gan || 'המעון')}</b></div>
        <span class="live ${err ? 'off' : ''}"><i></i>${err ? 'אין חיבור' : 'מתעדכן לבד'}</span>
        <button class="dbr" id="refresh" aria-label="רענון">${I.refresh}</button></header>
      ${!cfg.t ? `<section class="gc late"><div class="gw">${I.alert}<b>הלוח עוד לא מחובר</b><span>בהגדרות לוחצים "יצירת קישור לגננות" ושולחים לגננות את הקישור החדש</span></div><button class="btn soft" id="toSetup">${I.gear}להגדרות</button></section>` : ''}
      <section class="bs ${theme}"><span class="bi2">${late.length ? I.alert : out.length ? I.bus : I.check}</span><h1>${title}</h1><p>${sub}</p></section>
      ${cfg.m === 'fb' ? `<div class="only">${I.hist}<span>מוצגות כאן ${KEEP_H} השעות האחרונות. ההיסטוריה נשמרת אצל הקב"ט.</span></div>` : `<div class="only">${I.hist}<span>מוצגות רק <b>${KEEP_H} השעות האחרונות</b>. אין היסטוריה.</span></div>`}
      ${out.length ? `<h2 class="dh2">בטיול עכשיו</h2>${out.map(card).join('')}` : ''}
      ${back.length ? `<h2 class="dh2">חזרו</h2><section class="rl">${back.map(row).join('')}</section>` : ''}
      <p class="fine">${cfg.m === 'fb' ? `הלוח מציג ${KEEP_H} שעות אחורה. כל הטיולים נשמרים, והקב"ט רואה דוחות לפי חודש.` : `כל דיווח נמחק לבד אחרי ${KEEP_H} שעות. קבוצה שיצאה לפני יותר מ-${KEEP_H} שעות לא תופיע כאן, ואז בודקים בהודעות.`}</p>
      ${cfg.mt ? subscribeCard(cfg.mt, 'ערוץ המנהלת – רק הגן שלך') : ''}
      <footer class="dbf"><span id="upd"></span><button class="link" id="leave">חזרה לאפליקציה</button></footer>
    </div>`;
    $('#refresh').onclick = () => { $('#refresh').classList.add('go'); load(); };
    $('#leave').onclick = () => { history.replaceState(null, '', location.pathname + '#c=' + b64e(cfg)); render(); };
    if ($('#toSetup')) $('#toSetup').onclick = () => render('setup');
    bindSubscribe();
    upd();
  };
  const upd = () => { const u = $('#upd'); if (u) u.textContent = err ? 'אין חיבור. מנסה שוב' : last ? `עודכן ב-${hhmm(last)}` : ''; };
  async function load() {
    if (!cfg.t) { st = { out: [], back: [] }; return draw(); }
    try {
      st = (await DATA.states([{ id: cfg.id || 'g', t: cfg.t }], cfg)).get(cfg.id || 'g'); err = false; last = Date.now();
    } catch { err = true; }
    if (screen === 'dash') { const y = scrollY; draw(); scrollTo(0, y); }
  }
  draw(); load();
  render.poll = setInterval(() => { if (!document.hidden) load(); }, 30000);
  render.tick = setInterval(() => { if (!document.hidden) draw(); }, 60000);
  dashScreen.load = load;
}

window.addEventListener('hashchange', () => { cfg = readConfig(); council = readCouncil(); if (badLink && cfg) toast('הקישור לא שלם. נשארות ההגדרות הקודמות'); render(); });
// another tab, or coming back from WhatsApp / the background: show what is really saved now
const resync = () => { if (screen === 'setup' && !wantsSetup() && cfg) return; if (screen === 'officer') { council = readCouncil(); return; } const c = readConfig(true); if (c) cfg = c; if (route() !== screen) render(); };
window.addEventListener('storage', e => { if (!e.key || ['trip', 'me', 'cfg', 'showDone', 'extraTeachers', 'council'].includes(e.key)) resync(); });
window.addEventListener('pageshow', e => { if (e.persisted) resync(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { resync(); flush(); if (screen === 'dash') dashScreen.load?.(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (badLink && cfg) setTimeout(() => toast('הקישור לא שלם. נשארות ההגדרות הקודמות'), 300);
councilBoot();
render();
flush();
