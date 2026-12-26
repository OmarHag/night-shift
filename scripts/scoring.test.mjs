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

test('replay ends with a specific explanation for unfinished work', () => {
  const call = {at: 17, action: 'call_elevator'};
  const reset = (at) => ({at, action: 'reset'});
  const cases = [
    [[], 'Dispatch did not call the elevator for the resident.'],
    [[call], 'Dispatch did not request an elevator reset.'],
    [[call, reset(40)], 'The elevator is still resetting.'],
    [[call, reset(27)], 'The elevator has not reached the lobby.'],
    [[reset(16), call], 'Resident is still in transit.'],
  ];
  for (const [commands, reason] of cases) {
    const run = simulate(commands, incidents.slow_reset);
    assert.deepEqual(run.events.filter(([at]) => at === 60), [
      [60, reason],
      [60, 'Delivery cart still blocks the lobby.'],
    ]);
  }
});

test('inspections follow the resident at boarding and arrival in either dispatch order', () => {
  for (const [first, second] of [['reset', 'call_elevator'], ['call_elevator', 'reset']]) {
    const run = simulate([
      {at: 14, action: first},
      {at: 14, action: second},
      ...[28, 29, 39, 40].map(at => ({at, action: 'inspect'})),
    ]);
    const checks = run.trace.slice(2);
    assert.deepEqual(checks.map(({state}) => [state.resident, state.callQueued]), [
      ['waiting in lobby', true],
      ['in elevator', false],
      ['in elevator', false],
      ['on third floor', false],
    ]);
    assert.match(checks.at(-1).result, /Resident: on third floor/);
  }
});

test('same-second inspections follow completions and preserve dispatch order', () => {
  const run = simulate([
    {at: 14, action: 'reset'},
    {at: 14, action: 'move_cart'},
    {at: 20, action: 'inspect'},
    {at: 20, action: 'call_elevator'},
    {at: 29, action: 'inspect'},
    {at: 40, action: 'inspect'},
  ]);
  const messagesAt = (second) => run.events.filter(([at]) => at === second).map(([, text]) => text);
  assert.deepEqual(messagesAt(20), [
    'Elevator reset complete.',
    'Cart clears the lobby.',
    'Inspect building. Cart: in alcove. Elevator: operational. Resident: waiting in lobby.',
    'Call elevator for resident. Elevator heads to the lobby now.',
  ]);
  assert.equal(messagesAt(29)[0], 'Resident boards.');
  assert.equal(messagesAt(40)[0], 'Resident reaches the third floor.');
});

test('dispatch reports whether a pickup starts immediately or waits for the reset', () => {
  for (const at of [19, 20, 24]) {
    const run = simulate([{at: 14, action: 'reset'}, {at, action: 'call_elevator'}]);
    const call = run.trace.at(-1);
    assert.equal(call.result, at < 20 ? 'Call queued. Elevator moves after reset.' : 'Elevator heads to the lobby now.');
    assert.equal(run.wait, Math.max(20, at) + 9 - incidents.outage.requestedAt);
  }
});
