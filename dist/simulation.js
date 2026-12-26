export const duration = 60;
export const incidents = {
  outage: {requestedAt: 14, resetDelay: 6, trace: 'codex-run.json'},
  slow_reset: {requestedAt: 14, resetDelay: 25, trace: 'codex-slow-reset.json'},
};
const actions = {
  reset: 'Reset elevator',
  move_cart: 'Move cart to alcove',
  call_elevator: 'Call elevator for resident',
};
const opening = [
  [0, 'Delivery enters the lobby.'],
  [8, 'Elevator stops at the second floor.'],
];

export function simulate(commands, incident = incidents.outage) {
  const {requestedAt, resetDelay} = incident;
  let resetAt = null;
  let clear = null;
  let calledAt = null;
  let pickupStarts = Infinity;
  let boards = Infinity;
  let arrives = Infinity;
  let last = requestedAt;
  const events = [...opening, [requestedAt, 'Resident requests step-free access to the third floor.']];
  if (resetDelay > 6) events.push([requestedAt, 'Maintenance reports an extended reset cycle.']);
  const trace = [];
  const dispatchEvents = [];
  for (const {at, action} of commands) {
    if (!Number.isInteger(at) || at < last || at > duration) throw new Error('Invalid dispatch time');
    last = at;
    const state = {
      cart: clear === null || clear > at ? 'blocking lobby' : 'in alcove',
      elevator: resetAt === null ? 'stalled' : resetAt > at ? 'resetting' : 'operational',
      callQueued: calledAt !== null && at < boards,
      resident: at < boards ? 'waiting in lobby' : at < arrives ? 'in elevator' : 'on third floor',
    };
    let result;
    switch (action) {
      case 'inspect':
        result = 'Cart: ' + state.cart + '. Elevator: ' + state.elevator + '. Resident: ' + state.resident + '.';
        break;
      case 'reset':
        if (resetAt !== null) throw new Error('Reset already requested');
        resetAt = at + resetDelay;
        result = 'Reset completes at +' + resetAt + 's.';
        break;
      case 'move_cart':
        if (clear !== null) throw new Error('Cart move already requested');
        clear = at + 6;
        result = 'Cart clears the lobby at +' + clear + 's.';
        break;
      case 'call_elevator':
        if (calledAt !== null) throw new Error('Elevator call already queued');
        calledAt = at;
        result = state.elevator === 'operational'
          ? 'Elevator heads to the lobby now.'
          : 'Call queued. Elevator moves after reset.';
        break;
      default:
        throw new Error('Unknown dispatch action');
    }
    if (resetAt !== null && calledAt !== null && !Number.isFinite(pickupStarts)) {
      pickupStarts = Math.max(resetAt, calledAt);
      boards = pickupStarts + 9;
      arrives = boards + 11;
    }
    const label = actions[action] ?? 'Inspect building';
    trace.push({at, action, result, state});
    dispatchEvents.push([at, label + '. ' + result]);
  }
  const elevator = [[0, 2], [8, 1]];
  if (Number.isFinite(boards)) elevator.push([pickupStarts, 1], [boards, 2], [arrives, 0]);
  if (resetAt !== null && resetAt <= duration) events.push([resetAt, 'Elevator reset complete.']);
  if (clear !== null && clear <= duration) events.push([clear, 'Cart clears the lobby.']);
  if (boards <= duration) events.push([boards, 'Resident boards.']);
  if (arrives <= duration) events.push([arrives, 'Resident reaches the third floor.']);
  // Stable sorting puts completed work before commands observing it at the same second.
  events.push(...dispatchEvents);
  if (arrives > duration) {
    let reason = 'Resident is still in transit.';
    if (calledAt === null) reason = 'Dispatch did not call the elevator for the resident.';
    else if (resetAt === null) reason = 'Dispatch did not request an elevator reset.';
    else if (resetAt > duration) reason = 'The elevator is still resetting.';
    else if (boards > duration) reason = 'The elevator has not reached the lobby.';
    events.push([duration, reason]);
  }
  if (clear === null || clear > duration) {
    events.push([duration, 'Delivery cart still blocks the lobby.']);
  }
  return {
    events: events.sort(([a], [b]) => a-b).filter(([at]) => at <= duration),
    elevator, trace,
    clear: clear !== null && clear <= duration ? clear : null,
    wait: boards <= duration ? boards - requestedAt : null,
    arrives: arrives <= duration ? arrives : null,
  };
}

export const baselineCommands = [
  {at: 27, action: 'reset'},
  {at: 33, action: 'call_elevator'},
  {at: 47, action: 'move_cart'},
];

export const baseline = simulate(baselineCommands);

export function carPosition(marks, time) {
  const next = marks.findIndex(([at]) => at > time);
  if (next === -1) return marks.at(-1)[1];
  const [start, from] = marks[next - 1];
  const [stop, to] = marks[next];
  const fraction = (time - start) / (stop - start);
  return from + (to - from) * fraction ** 2 * (3 - 2 * fraction);
}


export function compareScore(baselineSeconds, codexSeconds) {
  if (baselineSeconds === undefined || codexSeconds === undefined) return '—';
  if (baselineSeconds === codexSeconds) return baselineSeconds === null ? 'Both incomplete' : 'Tie';
  if (baselineSeconds === null) return 'Codex only';
  if (codexSeconds === null) return 'Baseline only';
  const delta = codexSeconds - baselineSeconds;
  return delta < 0 ? Math.abs(delta) + 's faster' : delta + 's slower';
}
