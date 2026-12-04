'use strict';
const { describe, it, before, after, beforeEach } = require('node:test');
const h = require('./helpers');
const { db, ok, no, matrix, trip, NOW, MONTH } = h;

const T1 = 'councils/c1/gans/gA/trips/t1'; // out, by tchA
const back = { status: 'back', back: 25, at: NOW + 3000000 };

describe('councils/{cid}/gans/{gid}/trips/{tid}', () => {
  before(h.setup);
  after(h.teardown);
  beforeEach(h.seed);

  describe('create', () => {
    it('members of gA (manager/teacher) may create in gA; nobody else', () =>
      matrix(['mgrA', 'tchA', 'tchA2'], (d, who) => d.doc('councils/c1/gans/gA/trips/new1').set(trip(who))));
    it('members of gB may create in gB only', () =>
      matrix(['mgrB', 'tchB'], (d, who) => d.doc('councils/c1/gans/gB/trips/new1').set(trip(who))));
    it('uid must be the caller', () => no(db('tchA').doc('councils/c1/gans/gA/trips/n').set(trip('tchA2'))));
    it('must start as out with back null', async () => {
      const d = db('tchA');
      await no(d.doc('councils/c1/gans/gA/trips/n').set(trip('tchA', { status: 'back', back: 25 })));
      await no(d.doc('councils/c1/gans/gA/trips/n').set(trip('tchA', { status: 'cancel' })));
      await no(d.doc('councils/c1/gans/gA/trips/n').set(trip('tchA', { back: 3 })));
    });
    it('field validation', async () => {
      const d = db('tchA');
      const bad = [
        { names: ['דני', 'רוני'] }, { by: '' }, { by: 'b'.repeat(41) }, { by: 7 }, { dest: 'd'.repeat(61) },
        { kids: -1 }, { kids: 501 }, { kids: 2.5 }, { kids: '25' }, { staff: -1 }, { staff: 101 },
        { start: 'now' }, { start: 1e15 }, { start: -1 }, { eta: 'soon' }, { r: null }, { at: 1.5 },
        { status: 'lost' }, { month: '26-12' }, { month: '2026-1' }, { month: '2026-12-01' }, { month: 202612 },
        { late: 'no' }, { uid: 5 },
      ];
      for (const x of bad) {
        try { await no(d.doc('councils/c1/gans/gA/trips/n').set(trip('tchA', x))); } catch (e) {
          e.message = `${JSON.stringify(x)}: ${e.message}`; throw e;
        }
      }
      const { late, ...missing } = trip('tchA');
      await no(d.doc('councils/c1/gans/gA/trips/n').set(missing));
      await ok(d.doc('councils/c1/gans/gA/trips/n').set(trip('tchA', {
        eta: null, dest: '', by: 'b'.repeat(40), kids: 500, staff: 100,
      })));
    });
  });

  describe('update', () => {
    it('out->out edit: creator or manager of the gan only', () =>
      matrix(['tchA', 'mgrA'], (d) => d.doc(T1).update({ eta: NOW + 7200000, r: NOW + 7200000, kids: 24, at: NOW + 1 })));
    it('out->back: creator or manager of the gan only', () =>
      matrix(['tchA', 'mgrA'], (d) => d.doc(T1).update(back)));
    it('out->cancel: creator or manager', () =>
      matrix(['tchA', 'mgrA'], (d) => d.doc(T1).update({ status: 'cancel', at: NOW + 1 })));
    it('teacher cannot update a trip she did not create (trip by the manager)', () =>
      no(db('tchA').doc('councils/c1/gans/gA/trips/t2').update({ kids: 1 })));
    it('manager of gA may update a trip of a teacher of gA', () =>
      ok(db('mgrA').doc(T1).update({ late: true, at: NOW + 5 })));
    it('uid / start / month / by are immutable', async () => {
      const d = db('tchA');
      await no(d.doc(T1).update({ uid: 'tchA2' }));
      await no(d.doc(T1).update({ start: NOW + 1 }));
      await no(d.doc(T1).update({ month: '2026-11' }));
      await no(d.doc(T1).update({ by: 'מישהי אחרת' }));
      await no(db('mgrA').doc(T1).update({ by: 'מישהי אחרת' }));
    });
    it('validation on update (extra field, ranges)', async () => {
      const d = db('tchA');
      await no(d.doc(T1).update({ names: ['ילד'] }));
      await no(d.doc(T1).update({ kids: 501 }));
      await no(d.doc(T1).update({ staff: -3 }));
      await no(d.doc(T1).update({ dest: 'd'.repeat(61) }));
      await no(d.doc(T1).update({ eta: 'x' }));
      await no(d.doc(T1).update({ status: 'lost' }));
    });
    it('bad transitions from out', async () => {
      const d = db('tchA');
      await no(d.doc(T1).update({ status: 'back' }));                         // back count missing
      await no(d.doc(T1).update({ back: 25 }));                               // out with back set
      await no(d.doc(T1).update({ status: 'back', back: 501 }));
      await no(d.doc(T1).update({ status: 'back', back: 25, kids: 30 }));     // can't rewrite kids when closing
      await no(d.doc(T1).update({ status: 'cancel', back: 3 }));
    });
    it('back is final except late/at', async () => {
      const p = 'councils/c1/gans/gA/trips/tBack';
      const d = db('tchA');
      await no(d.doc(p).update({ status: 'out', back: null }));
      await no(d.doc(p).update({ status: 'cancel' }));
      await no(d.doc(p).update({ back: 20 }));
      await no(d.doc(p).update({ kids: 1 }));
      await ok(d.doc(p).update({ late: true, at: NOW + 4000000 }));
      await ok(db('mgrA').doc(p).update({ late: false }));
    });
    it('cancel is final except late/at', async () => {
      const p = 'councils/c1/gans/gA/trips/tCancel';
      const d = db('tchA');
      await no(d.doc(p).update({ status: 'out' }));
      await no(d.doc(p).update({ status: 'back', back: 25 }));
      await no(d.doc(p).update({ dest: 'x' }));
      await ok(d.doc(p).update({ late: true, at: NOW + 4000000 }));
    });
    it('creator removed from the gan can no longer update', async () => {
      await ok(db('officer1').doc('councils/c1/members/tchA').delete());
      await no(db('tchA').doc(T1).update(back));
    });
    it('gB trip cannot be updated by gA people', () =>
      matrix(['tchB', 'mgrB'], (d) => d.doc('councils/c1/gans/gB/trips/tb1').update({ late: true })));
  });

  describe('read', () => {
    it('get: officer and members of that gan only', () =>
      matrix(['officer1', 'mgrA', 'tchA', 'tchA2'], (d) => d.doc(T1).get()));
    it('get gB trip: officer and members of gB only', () =>
      matrix(['officer1', 'mgrB', 'tchB'], (d) => d.doc('councils/c1/gans/gB/trips/tb1').get()));
    it('manager of gA lists gA trips by month', async () => {
      const s = await ok(db('mgrA').collection('councils/c1/gans/gA/trips').where('month', '==', MONTH).get());
      if (s.size !== 4) throw new Error('expected 4 trips in month, got ' + s.size);
    });
    it('teacher of gA lists gA trips by start >=', async () => {
      const s = await ok(db('tchA').collection('councils/c1/gans/gA/trips').where('start', '>=', NOW - 864e5).get());
      if (s.size !== 4) throw new Error('expected 4 recent trips, got ' + s.size);
    });
    it('list gA trips: officer and gA members only', () =>
      matrix(['officer1', 'mgrA', 'tchA', 'tchA2'], (d) => d.collection('councils/c1/gans/gA/trips').where('month', '==', MONTH).get()));
    it('teacher/manager of gA listing gB trips is denied', async () => {
      await no(db('tchA').collection('councils/c1/gans/gB/trips').where('month', '==', MONTH).get());
      await no(db('mgrA').collection('councils/c1/gans/gB/trips').get());
    });
    it('officer lists any gan of his council, not of another council', async () => {
      await ok(db('officer1').collection('councils/c1/gans/gB/trips').where('start', '>=', 0).get());
      await no(db('officer1').collection('councils/c2/gans/gX/trips').get());
      await no(db('officer2').collection('councils/c1/gans/gA/trips').get());
    });
    it('collection-group queries are denied', async () => {
      await no(db('tchA').collectionGroup('trips').get());
      await no(db('officer1').collectionGroup('trips').get());
    });
  });

  describe('delete', () => {
    it('officer only', () => matrix(['officer1'], (d) => d.doc(T1).delete()));
  });
});
