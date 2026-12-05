'use strict';
// Shared fixtures for the Firestore rules tests (run inside the emulator via `npm run test:rules`).
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { setLogLevel } = require('firebase/firestore');

setLogLevel('error');

const PROJECT = 'demo-moatza';
const NOW = Date.UTC(2026, 11, 4, 9, 0, 0);
const MONTH = '2026-12';

const OKEY = 'okey1-' + 'o'.repeat(26);
const OKEY2 = 'okey2-' + 'p'.repeat(26);
const KEYS = {
  gA: { mk: 'mkA-' + 'a'.repeat(28), tk: 'tkA-' + 'a'.repeat(28) },
  gB: { mk: 'mkB-' + 'b'.repeat(28), tk: 'tkB-' + 'b'.repeat(28) },
  gX: { mk: 'mkX-' + 'x'.repeat(28), tk: 'tkX-' + 'x'.repeat(28) },
};

// Everyone a test may act as. `unauth` = not signed in; `stranger` = signed in, no member doc.
const USERS = ['officer1', 'mgrA', 'tchA', 'tchA2', 'mgrB', 'tchB', 'stranger', 'unauth', 'officer2'];

function council(officer, extra = {}) {
  return { name: 'מועצה אזורית', officer, phone: '0501234567', grace: 15, createdAt: NOW, ...extra };
}
function gan(extra = {}) {
  return { name: 'גן חצב', mgr: 'רונית', phone: '0521111111', createdAt: NOW, active: true, ...extra };
}
function trip(uid, extra = {}) {
  return {
    by: 'הגננת', dest: 'פארק', kids: 25, staff: 3, start: NOW, eta: NOW + 3600000,
    r: NOW + 3600000, status: 'out', back: null, at: NOW, month: MONTH, uid, late: false, ...extra,
  };
}

let env;
async function setup() {
  env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: {
      rules: fs.readFileSync(path.join(__dirname, '..', '..', 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8085,
    },
  });
  return env;
}
async function teardown() { if (env) await env.cleanup(); }

// Two councils: c1 (officer1) with gans gA, gB; c2 (officer2) with gan gX.
async function seed() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const w = (p, d) => db.doc(p).set(d);
    await w('councils/c1', council('officer1'));
    await w('councils/c2', council('officer2', { name: 'מועצה אחרת' }));
    for (const [cid, gid] of [['c1', 'gA'], ['c1', 'gB'], ['c2', 'gX']]) {
      await w(`councils/${cid}/gans/${gid}`, gan({ name: 'גן ' + gid }));
      await w(`councils/${cid}/gans/${gid}/keys/k`, KEYS[gid]);
    }
    await w('councils/c1/okeys/k', { ok: OKEY });
    await w('councils/c2/okeys/k', { ok: OKEY2 });
    await w('councils/c1/members/mgrA', { role: 'manager', gan: 'gA', key: KEYS.gA.mk });
    await w('councils/c1/members/tchA', { role: 'teacher', gan: 'gA', key: KEYS.gA.tk });
    await w('councils/c1/members/tchA2', { role: 'teacher', gan: 'gA', key: KEYS.gA.tk });
    await w('councils/c1/members/mgrB', { role: 'manager', gan: 'gB', key: KEYS.gB.mk });
    await w('councils/c1/members/tchB', { role: 'teacher', gan: 'gB', key: KEYS.gB.tk });
    await w('councils/c1/gans/gA/trips/t1', trip('tchA'));
    await w('councils/c1/gans/gA/trips/t2', trip('mgrA', { by: 'המנהלת' }));
    await w('councils/c1/gans/gA/trips/tBack', trip('tchA', { status: 'back', back: 25, at: NOW + 3000000 }));
    await w('councils/c1/gans/gA/trips/tCancel', trip('tchA', { status: 'cancel', at: NOW + 60000 }));
    await w('councils/c1/gans/gA/trips/tOld', trip('tchA', { month: '2026-11', start: NOW - 40 * 864e5 }));
    await w('councils/c1/gans/gB/trips/tb1', trip('tchB'));
    await w('councils/c2/gans/gX/trips/tx1', trip('someone'));
  });
}

function db(who) {
  return who === 'unauth' ? env.unauthenticatedContext().firestore() : env.authenticatedContext(who).firestore();
}

// Assert `fn(db(who))` succeeds for every user in `allowed` and fails for every other user in USERS.
// Reseeds before each attempt so writes by one user never affect the next.
async function matrix(allowed, fn, users = USERS) {
  for (const who of users) {
    await seed();
    const ok = allowed.includes(who);
    try {
      await (ok ? assertSucceeds : assertFails)(fn(db(who), who));
    } catch (e) {
      e.message = `[as ${who}, expected ${ok ? 'ALLOW' : 'DENY'}] ${e.message}`;
      throw e;
    }
  }
}

const ok = (p) => assertSucceeds(p);
const no = (p) => assertFails(p);

module.exports = { setup, teardown, seed, db, matrix, ok, no, council, gan, trip, KEYS, OKEY, OKEY2, USERS, NOW, MONTH };
