// Offline test harness: static server + phone-sized Chrome, with ntfy.sh replaced by an in-memory fake.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright-core');

const ROOT = path.join(__dirname, '..', '..');
const CHROME = process.env.CHROME || ['/home/ubuntu/.local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => fs.existsSync(p));
const NTFY = 'https://ntfy.sh/';

async function startServer() {
  const port = 5100 + Math.floor(Math.random() * 3000);
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not yet */ } await new Promise(r => setTimeout(r, 100)); }
  return { base, stop: () => srv.kill() };
}

// in-memory ntfy: plain publishes, JSON publishes (scheduled alerts), DELETE, multi-topic polls
class FakeNtfy {
  constructor() { this.msgs = []; this.log = []; this.down = false; this.status = 0; this.hold = null; this.seq = 0; }
  topicMsgs(t) { return this.msgs.filter(m => m.topic === t); }
  alerts(filter = {}) { return this.log.filter(x => x.kind === 'json' && Object.entries(filter).every(([k, v]) => x.body[k] === v)); }
  dels() { return this.log.filter(x => x.kind === 'del'); }
  data(t) { return this.topicMsgs(t).map(m => JSON.parse(m.message)); }
  inject(topic, ev) { this.msgs.push({ id: 'i' + (++this.seq), time: Math.floor((ev.at || Date.now()) / 1000), event: 'message', topic, message: JSON.stringify(ev) }); }
  async handle(route) {
    const req = route.request(), url = new URL(req.url()), method = req.method();
    if (this.down) return route.abort('internetdisconnected');
    if (this.hold) await this.hold;
    if (this.status) return route.fulfill({ status: this.status, body: '{"code":42901,"error":"limit reached"}' });
    const parts = url.pathname.split('/').filter(Boolean);
    const cors = { 'access-control-allow-origin': '*' };
    if (method === 'OPTIONS') return route.fulfill({ status: 200, headers: { ...cors, 'access-control-allow-methods': 'GET, PUT, POST, PATCH, DELETE', 'access-control-allow-headers': '*' } });
    if (method === 'POST' && parts.length === 0) {
      const body = JSON.parse(req.postData());
      this.log.push({ kind: 'json', body, t: Date.now() });
      this.msgs.push({ id: 'j' + (++this.seq), time: Math.floor(Date.now() / 1000), event: 'message', topic: body.topic, message: body.message, title: body.title, sequence_id: body.sequence_id });
      return route.fulfill({ status: 200, headers: cors, body: '{}' });
    }
    if (method === 'POST' && parts.length === 1) {
      this.log.push({ kind: 'pub', topic: parts[0], body: req.postData(), t: Date.now() });
      this.msgs.push({ id: 'p' + (++this.seq), time: Math.floor(Date.now() / 1000), event: 'message', topic: parts[0], message: req.postData() });
      return route.fulfill({ status: 200, headers: cors, body: '{}' });
    }
    if (method === 'DELETE' && parts.length === 2) {
      this.log.push({ kind: 'del', topic: parts[0], sid: parts[1], t: Date.now() });
      return route.fulfill({ status: 200, headers: cors, body: '{}' });
    }
    if (method === 'GET' && parts[1] === 'json') {
      const topics = parts[0].split(',');
      this.log.push({ kind: 'poll', topics, t: Date.now() });
      const body = this.msgs.filter(m => topics.includes(m.topic)).map(m => JSON.stringify(m)).join('\n') + '\n';
      return route.fulfill({ status: 200, headers: cors, body });
    }
    return route.fulfill({ status: 404, headers: cors, body: '{}' });
  }
}

// sending WhatsApp leaves the app; come back like a teacher pressing "back"
async function backFromChat(p) {
  await p.waitForURL(u => !u.href.startsWith('http://127.0.0.1'));
  await p.goBack(); await p.waitForSelector('#app > *');
}

async function launch() { return chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] }); }

// a phone (iPhone 13 or Pixel 7) with its own storage; ntfy faked, WhatsApp/SMS navigations captured
async function phone(browser, base, ntfy, { device = 'iPhone 13', time, fb = false } = {}) {
  const ctx = await browser.newContext({ ...devices[device], serviceWorkers: 'block', locale: 'he-IL', timezoneId: 'Asia/Jerusalem' });
  await ctx.route(/^https:\/\/ntfy\.sh\//, r => ntfy.handle(r));
  const nav = [];
  await ctx.route(/wa\.me|whatsapp|^sms:|play\.google|apps\.apple/, r => { nav.push(r.request().url()); r.fulfill({ body: 'external', contentType: 'text/html' }); });
  // Firebase SDK served from node_modules (same version as the CDN), so even Firebase mode runs offline against the emulators
  await ctx.route(/gstatic\.com\/firebasejs\//, r => fb
    ? r.fulfill({ path: path.join(ROOT, 'node_modules', 'firebase', new URL(r.request().url()).pathname.split('/').pop()), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } })
    : r.abort());
  const p = await ctx.newPage();
  p.nav = nav; p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e)));
  p.on('dialog', d => d.accept());
  if (time) await p.clock.install({ time });
  p.open = async hash => { await p.goto(base + (hash || '')); await p.waitForSelector('#app > *'); };
  p.toast = async () => (await p.locator('#toast').textContent()).trim();
  return p;
}

// officer creates a council with gans; returns {council, gans:[{n, link, code}]}
async function makeCouncil(p, { name = 'מועצה אזורית בדיקה', gans = ['גן רימון', 'גן תאנה'], pin = '2468' } = {}) {
  await p.open('');
  if (await p.locator('#asOfficer').count()) await p.click('#asOfficer');
  await p.waitForSelector('#kName');
  await p.fill('#kName', name); await p.fill('#kWho', 'דני הקב"ט'); await p.fill('#kPhone', '050-1234567');
  await p.fill('#kPin', pin); await p.fill('#kPin2', pin);
  await p.click('#kCreate');
  await p.waitForSelector('#gAdd');
  for (const n of gans) {
    await p.fill('#gName', n); await p.fill('#gMgr', 'מנהלת ' + n.split(' ').pop());
    await p.click('#gAdd');
    await p.waitForFunction(n => [...document.querySelectorAll('.card.gan b')].some(b => b.textContent === n), n);
  }
  const council = await p.evaluate(() => JSON.parse(localStorage.getItem('council')));
  const out = await p.evaluate(() => council.gans.map(g => ({ n: g.n, id: g.id, code: g.c, link: ganLink(g), t: g.t, mt: g.mt, msg: managerMsg(g) })));
  return { council, gans: out };
}

// manager opens her gan link, enters her code, adds teachers and gets the teacher link
async function managerSetup(p, gan, teachers = ['רותי', 'שירה']) {
  await p.goto(gan.link + '&setup'); await p.waitForSelector('#app > *');
  if (await p.locator('#pin').count()) { await p.fill('#pin', gan.code); await p.click('#unlock'); }
  await p.waitForSelector('#teachers');
  for (const t of teachers) { await p.fill('#teachers', t); await p.click('#tAdd'); }
  await p.click('#save');
  await p.waitForSelector('#lnk, #share, #copy');
  return p.evaluate(() => linkFor(teacherCfg(cfg)));
}

async function teacherStart(p, link, { name = 'רותי', dest = 'הגינה', kids = 20, staff = 3 } = {}) {
  await p.goto('about:blank'); await p.goto(link); await p.waitForSelector('#app > *');
  if (await p.locator('#new').count()) await p.click('#new');
  if (await p.locator('.name').count()) await p.locator('.name', { hasText: name }).first().click();
  await p.waitForSelector('#dest');
  await p.fill('#dest', dest); await p.fill('#kids', String(kids)); await p.fill('#staff', String(staff));
  await p.click('#go');
  await backFromChat(p);
  await p.waitForSelector('#back');
}

module.exports = { startServer, FakeNtfy, launch, phone, makeCouncil, managerSetup, teacherStart, backFromChat, NTFY, ROOT };
