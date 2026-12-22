import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {baselineCommands, carPosition, compareScore, incidents, simulate} from '../dist/simulation.js';

const cases = [
  ['outage', {baseline: [53, 28, 53], codex: [22, 16, 41]}],
  ['slow_reset', {baseline: [53, null, null], codex: [22, 35, 60]}],
];
for (const [name, scores] of cases) {
  test(name + ' scores both dispatchers from the same incident', async () => {
    const incident = incidents[name];
    const file = new URL('../dist/' + incident.trace, import.meta.url);
    const commands = JSON.parse(await readFile(file, 'utf8'));
    for (const [policy, input] of [['baseline', baselineCommands], ['codex', commands]]) {
      const run = simulate(input, incident);
      assert.deepEqual([run.clear, run.wait, run.arrives], scores[policy]);
      for (const [at, floor] of run.elevator) assert.equal(carPosition(run.elevator, at), floor);
      assert.ok(run.events.every(([at]) => at <= 60));
    }
  });
}


test('score comparison handles faster, slower, tied, and incomplete runs', () => {
  assert.equal(compareScore(53, 22), '31s faster');
  assert.equal(compareScore(20, 22), '2s slower');
  assert.equal(compareScore(20, 20), 'Tie');
  assert.equal(compareScore(null, 35), 'Codex only');
  assert.equal(compareScore(20, null), 'Baseline only');
  assert.equal(compareScore(null, null), 'Both incomplete');
  assert.equal(compareScore(null, undefined), '—');
});

test('boarding before the cutoff does not count as completing the trip', () => {
  const run = simulate([
    {at: 16, action: 'reset'},
    {at: 17, action: 'call_elevator'},
  ], incidents.slow_reset);
  assert.equal(run.wait, 36);
  assert.equal(run.arrives, null);
  assert.ok(run.events.some(([at, event]) => at === 50 && event === 'Resident boards.'));
  assert.ok(run.events.every(([, event]) => event !== 'Resident reaches the third floor.'));
  assert.equal(compareScore(run.arrives, 60), 'Codex only');
});
