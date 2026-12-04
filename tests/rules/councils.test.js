'use strict';
const { describe, it, before, after, beforeEach } = require('node:test');
const h = require('./helpers');
const { db, ok, no, council, matrix } = h;

describe('councils/{cid}', () => {
  before(h.setup);
  after(h.teardown);
  beforeEach(h.seed);

  describe('read', () => {
    it('get: only the officer of that council', () =>
      matrix(['officer1'], (d) => d.doc('councils/c1').get()));
    it('officer can query own councils by officer uid', () =>
      ok(db('officer1').collection('councils').where('officer', '==', 'officer1').get()));
    it('listing all councils is denied (even for an officer)', async () => {
      await no(db('officer1').collection('councils').get());
      await no(db('stranger').collection('councils').get());
    });
    it("querying someone else's councils is denied", () =>
      no(db('officer2').collection('councils').where('officer', '==', 'officer1').get()));
    it('get of a missing council is denied', () => no(db('officer1').doc('councils/nope').get()));
  });

  describe('create', () => {
    it('any signed-in user may create a council naming himself officer', () =>
      matrix(['officer1', 'mgrA', 'tchA', 'tchA2', 'mgrB', 'tchB', 'stranger', 'officer2'],
        (d, who) => d.doc('councils/cNew').set(council(who))));
    it('cannot name another user as officer', () =>
      no(db('stranger').doc('councils/cNew').set(council('officer1'))));
    it('cannot overwrite (take over) an existing council', () =>
      no(db('stranger').doc('councils/c1').set(council('stranger'))));
    it('field validation', async () => {
      const s = db('stranger');
      const bad = [
        { names: ['x'] }, { name: '' }, { name: 'n'.repeat(61) }, { phone: '1'.repeat(21) },
        { grace: -1 }, { grace: 241 }, { grace: 1.5 }, { grace: '15' }, { createdAt: 'now' },
        { createdAt: 1e16 }, { name: 5 },
      ];
      for (const x of bad) await no(s.doc('councils/cNew').set(council('stranger', x)));
      const { phone, ...missing } = council('stranger');
      await no(s.doc('councils/cNew').set(missing));
      await ok(s.doc('councils/cNew').set(council('stranger', { name: 'n'.repeat(60), phone: '', grace: 240 })));
    });
    it('invalid council id is denied', () => no(db('stranger').doc('councils/a b').set(council('stranger'))));
  });

  describe('update', () => {
    it('only the officer may update', () =>
      matrix(['officer1'], (d) => d.doc('councils/c1').update({ name: 'שם חדש', grace: 30 })));
    it('officer field is immutable', () =>
      no(db('officer1').doc('councils/c1').update({ officer: 'officer2' })));
    it('field validation on update', async () => {
      const d = db('officer1');
      await no(d.doc('councils/c1').update({ names: ['a'] }));
      await no(d.doc('councils/c1').update({ grace: 241 }));
      await no(d.doc('councils/c1').update({ name: 'n'.repeat(61) }));
      await ok(d.doc('councils/c1').update({ grace: 0 }));
    });
  });

  describe('delete', () => {
    it('nobody may delete a council', () => matrix([], (d) => d.doc('councils/c1').delete()));
  });
});
