export const duration = 60;
const requestedAt = 14;
const actions = {
  reset: 'Reset elevator',
  move_cart: 'Move cart to alcove',
  call_elevator: 'Call elevator for resident',
};
const common = [
  [0, 'Delivery enters the lobby.'],
  [8, 'Elevator stops at the second floor.'],
  [requestedAt, 'Resident requests step-free access to the third floor.'],
];

export function simulate(commands) {
  let resetAt = null;
  let clear = null;
  let calledAt = null;
  let last = requestedAt;
  const events = [...common];
  const trace = [];
  for (const {at, action} of commands) {
    if (!Number.isInteger(at) || at < last || at > duration) throw new Error('Invalid dispatch time');
    last = at;
    const state = {
      cart: clear === null || clear > at ? 'blocking lobby' : 'in alcove',
      elevator: resetAt === null ? 'stalled' : resetAt > at ? 'resetting' : 'operational',
      callQueued: calledAt !== null,
      resident: 'lobby to third floor',
    };
    let result;
    switch (action) {
      case 'inspect':
        result = 'Cart: ' + state.cart + '. Elevator: ' + state.elevator + '.';
        break;
      case 'reset':
        if (resetAt !== null) throw new Error('Reset already requested');
        resetAt = at + 6;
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
        result = 'Call queued. Elevator moves after reset.';
        break;
      default:
        throw new Error('Unknown dispatch action');
    }
    const label = actions[action] ?? 'Inspect building';
    trace.push({at, action, result, state});
    events.push([at, label + '. ' + result]);
  }
  const pickupStarts = resetAt === null || calledAt === null ? Infinity : Math.max(resetAt, calledAt);
  const boards = pickupStarts + 9;
  const arrives = boards + 11;
  const elevator = [[0, 2], [8, 1]];
  if (Number.isFinite(boards)) elevator.push([pickupStarts, 1], [boards, 2], [arrives, 0]);
  if (resetAt !== null && resetAt <= duration) events.push([resetAt, 'Elevator reset complete.']);
  if (clear !== null && clear <= duration) events.push([clear, 'Cart clears the lobby.']);
  if (boards <= duration) events.push([boards, 'Resident boards.']);
  if (arrives <= duration) events.push([arrives, 'Resident reaches the third floor.']);
  return {
    events: events.sort(([a], [b]) => a-b).filter(([at]) => at <= duration),
    elevator, trace,
    clear: clear !== null && clear <= duration ? clear : null,
    wait: boards <= duration ? boards - requestedAt : null,
    arrives: arrives <= duration ? arrives : null,
  };
}

export const baseline = simulate([
  {at: 27, action: 'reset'},
  {at: 33, action: 'call_elevator'},
  {at: 47, action: 'move_cart'},
]);

export function carPosition(marks, time) {
  const next = marks.findIndex(([at]) => at > time);
  if (next === -1) return marks.at(-1)[1];
  const [start, from] = marks[next - 1];
  const [stop, to] = marks[next];
  const fraction = (time - start) / (stop - start);
  return from + (to - from) * fraction ** 2 * (3 - 2 * fraction);
}
