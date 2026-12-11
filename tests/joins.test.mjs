import test from 'node:test';
import assert from 'node:assert/strict';
import {repairJoins,sentences} from '../src/core.js';

test('glued paragraph joins are split back into separate sentences', () => {
  const t = repairJoins('the terms of the international order.Many observers agreed. Others did not.');
  assert.equal(t, 'the terms of the international order.\n\nMany observers agreed. Others did not.');
  assert.equal(sentences(t).length, 3);
});

test('abbreviations and normal spacing are left alone', () => {
  const t = 'Dr. Smith met Mr. Jones in the U.S. on Nov. 3. It went well.';
  assert.equal(repairJoins(t), t);
});
