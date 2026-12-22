# Night Shift

Night Shift is a browser replay for evaluating dispatch decisions in a simulated apartment building. The first incident starts with a stalled elevator, a delivery cart blocking the lobby, and a resident who needs step-free access.

Switch between a fixed baseline and a recorded Codex run at any point on the timeline. Both use the same simulator. Select any visible dispatch log entry to pause and jump to its timestamp. The dispatch log records when each tool was called, what it returned, and when the resulting events occurred.

| Elevator outage | Baseline | Recorded Codex run |
| --- | ---: | ---: |
| Lobby clears | 53 s | 22 s |
| Resident wait | 28 s | 16 s |
| Arrival time | 53 s | 41 s |

Choose **Extended reset** to replay a 25-second maintenance reset. The baseline fails to board the resident within the minute. The recorded Codex dispatch boards the resident after 35 seconds and reaches the third floor just at the replay cutoff.

Arrival time measures elapsed time from the start of the replay to reaching the resident’s destination. A resident can board and still have an incomplete arrival if the minute ends mid-trip.

## Run locally

From the repository root, run:

```sh
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). The replay runs entirely in the browser and requires no API key.

## Reproduce a dispatch

Use the command-line simulator to record actions into a separate trace. For example:

```sh
node scripts/dispatch.mjs /tmp/night-shift-example.json 14 inspect
node scripts/dispatch.mjs /tmp/night-shift-example.json 15 reset
```

The published trace lives in `dist/codex-run.json`. The simulator in `dist/simulation.js` calculates timing and scores for both policies. The current site plays that recorded trace on demand.

Use `slow_reset` as the optional fourth CLI argument when recording an extended reset trace. Run the scoring tests with `node --test scripts/scoring.test.mjs`.
