import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {baselineCommands, carPosition, incidents, simulate} from '../dist/simulation.js';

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
