export const duration = 60;
const common = [
  [0, 'Delivery enters the lobby.'],
  [8, 'Elevator stops at the second floor.'],
  [14, 'Resident requests step-free access.'],
];
const policies = {
  baseline: {
    description: 'Keep the original delivery queue and wait for the elevator reset.',
    actions: [[27, 'Dispatch retries the elevator.'], [42, 'Resident boards after reset.'], [53, 'Delivery cart clears the lobby.']],
    elevator: [[0, 2], [8, 1], [33, 1], [42, 2], [53, 0], [60, 0]],
  },
  priority: {
    description: 'Move the cart into the alcove and send the reset elevator to the resident first.',
    actions: [[20, 'Dispatch moves the cart to the alcove.'], [35, 'Resident boards after reset.'], [46, 'Elevator reaches the third floor.']],
    elevator: [[0, 2], [8, 1], [30, 1], [35, 2], [46, 0], [60, 0]],
  },
};
export function replay(policy) {
  const {description, actions, elevator} = policies[policy];
  return {
    description, elevator,
    events: [...common, ...actions],
    clear: actions.find(([, event]) => /cart/.test(event))[0],
    wait: actions.find(([, event]) => /boards/.test(event))[0] - common[2][0],
  };
}
export function carPosition(marks, time) {
  const next = marks.findIndex(([at]) => at > time);
  if (next === -1) return marks.at(-1)[1];
  const [start, from] = marks[next - 1];
  const [stop, to] = marks[next];
  const fraction = (time - start) / (stop - start);
  return from + (to - from) * fraction ** 2 * (3 - 2 * fraction);
}
