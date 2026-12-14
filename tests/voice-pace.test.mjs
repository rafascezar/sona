import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeStates} from '../src/cloud.js';

test('measured voice pace survives a cross-device merge', () => {
  const local = {articles: [], queue: [], voicePace: {'google:Achird': 172}, updatedAt: 1};
  const remote = {articles: [], queue: [], voicePace: {'azure:Jenny': 148}, updatedAt: 2};
  const merged = mergeStates(local, remote);
  assert.deepEqual(merged.voicePace, {'azure:Jenny': 148, 'google:Achird': 172});
});
