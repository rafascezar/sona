import test from 'node:test';
import assert from 'node:assert/strict';
import {publicationGroups, writerGroups, quickListens, withoutRepeats} from '../src/core.js';

test('later shelves drop cards already shown, and vanish below three', () => {
  const g = (name, ids) => ({name, items: ids.map(id => ({id}))});
  const out = withoutRepeats([g('Compact', ['1', '2', '3', '4', '5']), g('Atlantic', ['6', '7', '8', '9']), g('Wired', ['6', '7', '10'])], ['1', '2', '3']);
  assert.deepEqual(out.map(x => [x.name, x.items.map(i => i.id)]), [['Atlantic', ['6', '7', '8', '9']]]);
});

const a = (id, o = {}) => ({id, title: id, text: 'x', added: Number(id.replace(/\D/g, '')) || 0, ...o});

test('publication shelves need three unfinished articles and skip the playing one', () => {
  const list = [
    a('a1', {source: 'Compact'}), a('a2', {source: 'compact '}), a('a3', {source: 'Compact'}), a('a4', {source: 'Compact', finished: true}),
    a('b5', {source: 'Atlantic'}), a('b6', {source: 'Atlantic'}), a('b7', {source: 'Atlantic'}),
  ];
  const groups = publicationGroups(list, 'a3');
  assert.deepEqual(groups.map(g => [g.name, g.count]), [['Atlantic', 3]]);
  const both = publicationGroups(list, null);
  assert.deepEqual(both.map(g => g.name), ['Atlantic', 'Compact']);
  assert.deepEqual(both[1].items.map(x => x.id), ['a3', 'a2', 'a1']);
});

test('writers shelf needs at least two writers with two or more articles', () => {
  const one = [a('1', {author: 'Ann'}), a('2', {author: 'ann'}), a('3', {author: 'Bo'})];
  assert.deepEqual(writerGroups(one), []);
  const two = [...one, a('4', {author: 'Bo'})];
  const groups = writerGroups(two);
  assert.deepEqual(groups.map(g => [g.name, g.count]), [['Bo', 2], ['Ann', 2]]);
  assert.equal(groups[0].latest.id, '4');
});

test('quick listens are unstarted, short, shortest first, and need three', () => {
  const mins = {q1: 2, q2: 1, q3: 4, q4: 9, q5: 3, q6: 1};
  const list = [a('q1'), a('q2'), a('q3'), a('q4'), a('q5', {position: 4}), a('q6', {finished: true})];
  const quick = quickListens(list, null, x => mins[x.id]);
  assert.deepEqual(quick.map(x => x.id), ['q2', 'q1', 'q3']);
  assert.deepEqual(quickListens(list, 'q2', x => mins[x.id]), []);
});
