// Firebase mode (optional): durable history in the council's own Firebase project. Loaded only when the council chose it.
const B = 'https://www.gstatic.com/firebasejs/10.12.2/';
let fs, au, auth, db;
export async function open(conf) {
  if (db) return;
  [au, fs] = await Promise.all([import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
  const { initializeApp } = await import(B + 'firebase-app.js');
  const a = initializeApp(conf, 'moatza');
  auth = au.getAuth(a); db = fs.getFirestore(a);
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    au.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    fs.connectFirestoreEmulator(db, '127.0.0.1', 8085);
  }
  await auth.authStateReady();
  if (!auth.currentUser) await au.signInAnonymously(auth);
}
const uid = () => auth.currentUser.uid;
const d = (...p) => fs.doc(db, 'councils', ...p);
export const month = ms => { const t = new Date(ms); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); };
export async function createCouncil(c) {
  await fs.setDoc(d(c.cid), { name: c.k, officer: uid(), phone: String(c.phone).slice(0, 20), grace: c.gr, createdAt: Date.now() });
  await fs.setDoc(d(c.cid, 'okeys', 'k'), { ok: c.ok });
  joined.set(c.cid + uid(), Promise.resolve());
}
// the officer on another device (new phone, or the iPhone home-screen app with its own storage) joins with his key
// join once per council and device; parallel callers share the same join (a second create would be refused)
const joined = new Map();
function once(c, fn) {
  const k = c.cid + uid() + (c.id || '');
  if (!joined.has(k)) joined.set(k, fn().catch(e => { joined.delete(k); throw e; }));
  return joined.get(k);
}
function ensureOfficer(c) {
  return once(c, async () => {
    const own = await fs.getDoc(d(c.cid)).then(() => true, () => false);
    if (!own) await fs.setDoc(d(c.cid, 'officers', uid()), { key: c.ok });
  });
}
function ensureMember(c) {
  if (!c.id) return ensureOfficer(c);
  return once(c, async () => {
    const ref = d(c.cid, 'members', uid());
    const cur = await fs.getDoc(ref).catch(() => null);
    const want = c.mk ? { role: 'manager', gan: c.id, key: c.mk } : { role: 'teacher', gan: c.id, key: c.tk };
    const has = cur?.exists() && cur.data();
    if (has && has.gan === want.gan && has.role === want.role && has.key === want.key) return;
    if (has) await fs.deleteDoc(ref);
    await fs.setDoc(ref, want);
  });
}
export async function addGan(c, g) {
  await ensureOfficer(c);
  const b = fs.writeBatch(db);
  b.set(d(c.cid, 'gans', g.id), { name: g.n, mgr: g.m, phone: String(g.ph).slice(0, 20), createdAt: Date.now(), active: true });
  b.set(d(c.cid, 'gans', g.id, 'keys', 'k'), { mk: g.mk, tk: g.tk });
  await b.commit();
}
const n = v => Number.isFinite(+v) ? Math.max(0, Math.round(+v)) : 0;
export async function writeTrip(c, ev) {
  await ensureMember(c);
  const ref = d(c.cid, 'gans', c.id, 'trips', ev.id);
  if (ev.k === 'out') await fs.setDoc(ref, { by: String(ev.by).slice(0, 40) || 'גננת', dest: String(ev.dest || '').slice(0, 60), kids: Math.min(n(ev.kids), 500), staff: Math.min(n(ev.staff), 100), start: ev.start, eta: ev.eta || null, r: ev.r, status: 'out', back: null, at: ev.at, month: month(ev.start), uid: uid(), late: false });
  else if (ev.k === 'back') await fs.updateDoc(ref, { status: 'back', back: Math.min(n(ev.back), 500), at: ev.at, late: ev.at > ev.r });
  else await fs.updateDoc(ref, { status: 'cancel', at: ev.at });
}
const list = async q => (await fs.getDocs(q)).docs.map(x => ({ id: x.id, ...x.data() }));
export async function recentTrips(c, gid, since) {
  await ensureMember(c);
  const col = fs.collection(db, 'councils', c.cid, 'gans', gid, 'trips');
  const [a, b] = await Promise.all([list(fs.query(col, fs.where('start', '>=', since))), list(fs.query(col, fs.where('status', '==', 'out')))]);
  return [...new Map([...a, ...b].map(t => [t.id, t])).values()];
}
export async function monthTrips(c, gid, m) {
  await ensureMember(c);
  return list(fs.query(fs.collection(db, 'councils', c.cid, 'gans', gid, 'trips'), fs.where('month', '==', m)));
}
export const asLine = t => JSON.stringify({ event: 'message', time: Math.floor(t.at / 1000), message: JSON.stringify({ v: 1, k: t.status, id: t.id, by: t.by, dest: t.dest, kids: t.kids, staff: t.staff, start: t.start, eta: t.eta, r: t.r, at: t.at, back: t.back }) });
