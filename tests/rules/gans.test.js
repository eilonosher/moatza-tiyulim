'use strict';
const { describe, it, before, after, beforeEach } = require('node:test');
const h = require('./helpers');
const { db, ok, no, matrix, gan, KEYS } = h;

describe('councils/{cid}/gans/{gid}', () => {
  before(h.setup);
  after(h.teardown);
  beforeEach(h.seed);

  describe('read', () => {
    it('get gA: officer and members of gA only', () =>
      matrix(['officer1', 'mgrA', 'tchA', 'tchA2'], (d) => d.doc('councils/c1/gans/gA').get()));
    it('get gB: officer and members of gB only', () =>
      matrix(['officer1', 'mgrB', 'tchB'], (d) => d.doc('councils/c1/gans/gB').get()));
    it('list gans: officer only', () =>
      matrix(['officer1'], (d) => d.collection('councils/c1/gans').get()));
  });

  describe('write', () => {
    it('create: officer only', () =>
      matrix(['officer1'], (d) => d.doc('councils/c1/gans/gC').set(gan())));
    it('update: officer only', () =>
      matrix(['officer1'], (d) => d.doc('councils/c1/gans/gA').update({ active: false })));
    it('delete: officer only', () =>
      matrix(['officer1'], (d) => d.doc('councils/c1/gans/gA').delete()));
    it('officer cannot write gans of another council', () =>
      no(db('officer1').doc('councils/c2/gans/gY').set(gan())));
    it('field validation', async () => {
      const d = db('officer1');
      const bad = [
        { names: ['ילד'] }, { name: '' }, { name: 'n'.repeat(61) }, { mgr: 'm'.repeat(41) },
        { phone: '1'.repeat(21) }, { active: 'yes' }, { createdAt: -5 }, { createdAt: 1.5 },
      ];
      for (const x of bad) await no(d.doc('councils/c1/gans/gC').set(gan(x)));
      const { active, ...missing } = gan();
      await no(d.doc('councils/c1/gans/gC').set(missing));
      await no(d.doc('councils/c1/gans/gA').update({ extra: 1 }));
      await ok(d.doc('councils/c1/gans/gC').set(gan({ name: 'n'.repeat(60), mgr: '', phone: '' })));
    });
  });
});

describe('councils/{cid}/gans/{gid}/keys/k', () => {
  before(h.setup);
  after(h.teardown);
  beforeEach(h.seed);

  const good = { mk: 'M'.repeat(24), tk: 'T'.repeat(24) };

  it('read: officer only (members and strangers cannot read keys)', () =>
    matrix(['officer1'], (d) => d.doc('councils/c1/gans/gA/keys/k').get()));
  it('list keys: denied for non-officers', async () => {
    await no(db('mgrA').collection('councils/c1/gans/gA/keys').get());
    await no(db('officer2').collection('councils/c1/gans/gA/keys').get());
  });
  it('create: officer only', () =>
    matrix(['officer1'], (d) => d.doc('councils/c1/gans/gC/keys/k').set(good)));
  it('update (rotate): officer only', () =>
    matrix(['officer1'], (d) => d.doc('councils/c1/gans/gA/keys/k').set(good)));
  it('manager cannot replace keys to mint herself new ones', () =>
    no(db('mgrA').doc('councils/c1/gans/gA/keys/k').set(good)));
  it('delete: nobody', () => matrix([], (d) => d.doc('councils/c1/gans/gA/keys/k').delete()));
  it('only doc id "k" is allowed', () => no(db('officer1').doc('councils/c1/gans/gA/keys/k2').set(good)));
  it('validation: length >= 20, no extra fields, mk != tk', async () => {
    const d = db('officer1').doc('councils/c1/gans/gA/keys/k');
    await no(d.set({ mk: 'M'.repeat(19), tk: 'T'.repeat(24) }));
    await no(d.set({ mk: 'M'.repeat(24), tk: 'T'.repeat(19) }));
    await no(d.set({ ...good, x: 1 }));
    await no(d.set({ mk: good.mk }));
    await no(d.set({ mk: good.mk, tk: good.mk }));
    await no(d.set({ mk: 12345678901234567890, tk: good.tk }));
  });
  it('after rotation the old key no longer joins, the new one does', async () => {
    await ok(db('officer1').doc('councils/c1/gans/gA/keys/k').set(good));
    await no(db('stranger').doc('councils/c1/members/stranger').set({ role: 'manager', gan: 'gA', key: KEYS.gA.mk }));
    await ok(db('stranger').doc('councils/c1/members/stranger').set({ role: 'manager', gan: 'gA', key: good.mk }));
  });
});
