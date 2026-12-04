'use strict';
// The officer opens the council on another device (new phone / iPhone home-screen app = new anonymous uid)
// by joining with the officer key from his private link.
const { describe, it, before, after, beforeEach } = require('node:test');
const h = require('./helpers');
const { db, ok, no, matrix, OKEY, OKEY2, KEYS } = h;

describe('councils/{cid}/okeys/k + officers/{uid}', () => {
  before(h.setup);
  after(h.teardown);
  beforeEach(h.seed);

  it('officer key: only the officer reads it', () =>
    matrix(['officer1'], (d) => d.doc('councils/c1/okeys/k').get()));
  it('officer key: only the officer writes it, exactly {ok}', async () => {
    await matrix(['officer1'], (d) => d.doc('councils/c1/okeys/k').set({ ok: 'n'.repeat(30) }));
    await no(db('officer1').doc('councils/c1/okeys/k').set({ ok: 'short' }));
    await no(db('officer1').doc('councils/c1/okeys/k').set({ ok: 'n'.repeat(30), x: 1 }));
    await no(db('officer1').doc('councils/c1/okeys/other').set({ ok: 'n'.repeat(30) }));
    await no(db('officer1').doc('councils/c1/okeys/k').delete());
  });
  it('a new device joins with the right key and becomes officer', async () => {
    await no(db('phone2').doc('councils/c1').get());
    await ok(db('phone2').doc('councils/c1/officers/phone2').set({ key: OKEY }));
    await ok(db('phone2').doc('councils/c1').get());
    await ok(db('phone2').doc('councils/c1/gans/gA/trips/t1').get());
    await ok(db('phone2').collection('councils/c1/gans/gA/trips').where('month', '==', h.MONTH).get());
    await ok(db('phone2').doc('councils/c1/gans/gNew').set(h.gan()));
    await ok(db('phone2').doc('councils/c1/gans/gNew/keys/k').set({ mk: 'm'.repeat(24), tk: 't'.repeat(24) }));
    await ok(db('phone2').doc('councils/c1').update({ grace: 20 }));
    await no(db('phone2').doc('councils/c1').update({ officer: 'phone2' }));
    // still no access to another council
    await no(db('phone2').doc('councils/c2').get());
    await no(db('phone2').doc('councils/c2/gans/gX/trips/tx1').get());
  });
  it('wrong, foreign or gan keys are refused', async () => {
    for (const key of [OKEY2, KEYS.gA.mk, KEYS.gA.tk, 'x'.repeat(40), OKEY + 'x'])
      await no(db('phone2').doc('councils/c1/officers/phone2').set({ key }));
    await no(db('phone2').doc('councils/c2/officers/phone2').set({ key: OKEY }));
  });
  it('cannot join on behalf of someone else, or with extra fields', async () => {
    await no(db('phone2').doc('councils/c1/officers/mgrA').set({ key: OKEY }));
    await no(db('phone2').doc('councils/c1/officers/phone2').set({ key: OKEY, role: 'boss' }));
    await no(db('unauth').doc('councils/c1/officers/unauth').set({ key: OKEY }));
  });
  it('managers and teachers cannot become officer even if they guess the path', async () => {
    await no(db('mgrA').doc('councils/c1/okeys/k').get());
    await no(db('mgrA').doc('councils/c1/officers/mgrA').set({ key: KEYS.gA.mk }));
    await no(db('tchA').collection('councils/c1/officers').get());
  });
  it('officer devices list: officer only; delete: officer only; immutable', async () => {
    await ok(db('phone2').doc('councils/c1/officers/phone2').set({ key: OKEY }));
    await ok(db('officer1').collection('councils/c1/officers').get());
    await no(db('stranger').collection('councils/c1/officers').get());
    await no(db('phone2').doc('councils/c1/officers/phone2').update({ key: OKEY }));
    await no(db('stranger').doc('councils/c1/officers/phone2').delete());
    await ok(db('officer1').doc('councils/c1/officers/phone2').delete());
    await no(db('phone2').doc('councils/c1').get());
  });
});
