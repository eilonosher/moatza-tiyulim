'use strict';
const { describe, it, before, after, beforeEach } = require('node:test');
const h = require('./helpers');
const { db, ok, no, matrix, KEYS } = h;

const join = (who, data, cid = 'c1') => db(who).doc(`councils/${cid}/members/${who}`).set(data);

describe('councils/{cid}/members/{uid}', () => {
  before(h.setup);
  after(h.teardown);
  beforeEach(h.seed);

  describe('create (join with a key from a link)', () => {
    it('manager key -> role manager', () => ok(join('stranger', { role: 'manager', gan: 'gA', key: KEYS.gA.mk })));
    it('teacher key -> role teacher', () => ok(join('stranger', { role: 'teacher', gan: 'gA', key: KEYS.gA.tk })));
    it('manager key -> role teacher', () => ok(join('stranger', { role: 'teacher', gan: 'gA', key: KEYS.gA.mk })));
    it('teacher key cannot claim role manager', () =>
      no(join('stranger', { role: 'manager', gan: 'gA', key: KEYS.gA.tk })));
    it('key of another gan is rejected', async () => {
      await no(join('stranger', { role: 'manager', gan: 'gA', key: KEYS.gB.mk }));
      await no(join('stranger', { role: 'teacher', gan: 'gA', key: KEYS.gB.tk }));
    });
    it('key of a gan in another council is rejected', async () => {
      await no(join('stranger', { role: 'manager', gan: 'gX', key: KEYS.gX.mk }));
      await no(join('stranger', { role: 'manager', gan: 'gA', key: KEYS.gA.mk }, 'c2'));
    });
    it('wrong / forged keys are rejected', async () => {
      await no(join('stranger', { role: 'manager', gan: 'gA', key: 'x'.repeat(32) }));
      await no(join('stranger', { role: 'teacher', gan: 'gA', key: KEYS.gA.tk + 'x' }));
      await no(join('stranger', { role: 'teacher', gan: 'gA', key: '' }));
      await no(join('stranger', { role: 'teacher', gan: 'gA', key: null }));
    });
    it('unknown gan / bad gan id is rejected', async () => {
      await no(join('stranger', { role: 'teacher', gan: 'gZ', key: KEYS.gA.tk }));
      await no(join('stranger', { role: 'teacher', gan: 'gA/keys', key: KEYS.gA.tk }));
    });
    it('invalid roles and extra fields are rejected', async () => {
      await no(join('stranger', { role: 'officer', gan: 'gA', key: KEYS.gA.mk }));
      await no(join('stranger', { role: 'teacher', gan: 'gA', key: KEYS.gA.tk, names: ['x'] }));
      await no(join('stranger', { role: 'teacher', gan: 'gA' }));
    });
    it('doc id must be the caller uid', () =>
      no(db('stranger').doc('councils/c1/members/someoneElse').set({ role: 'teacher', gan: 'gA', key: KEYS.gA.tk })));
    it('unauthenticated cannot join', () =>
      no(db('unauth').doc('councils/c1/members/x').set({ role: 'teacher', gan: 'gA', key: KEYS.gA.tk })));
  });

  describe('update (immutable)', () => {
    it('teacher cannot upgrade herself to manager even with the manager key', () =>
      no(join('tchA', { role: 'manager', gan: 'gA', key: KEYS.gA.mk })));
    it('member cannot move to another gan', () =>
      no(db('mgrA').doc('councils/c1/members/mgrA').update({ gan: 'gB', key: KEYS.gB.mk })));
    it('nobody can update a member doc', () =>
      matrix([], (d) => d.doc('councils/c1/members/tchA').update({ role: 'teacher' })));
  });

  describe('read', () => {
    it('get: self or officer', () =>
      matrix(['officer1', 'tchA'], (d) => d.doc('councils/c1/members/tchA').get()));
    it('list: officer only', () =>
      matrix(['officer1'], (d) => d.collection('councils/c1/members').get()));
    it('non-officers cannot list members of their own gan', async () => {
      await no(db('mgrA').collection('councils/c1/members').where('gan', '==', 'gA').get());
      await no(db('tchA').collection('councils/c1/members').where('role', '==', 'manager').get());
    });
    it('officer of another council cannot list', () =>
      no(db('officer2').collection('councils/c1/members').get()));
  });

  describe('delete', () => {
    it('member may delete itself, officer may delete anyone', () =>
      matrix(['officer1', 'tchA'], (d) => d.doc('councils/c1/members/tchA').delete()));
    it('manager cannot remove a teacher', () => no(db('mgrA').doc('councils/c1/members/tchA').delete()));
  });
});
