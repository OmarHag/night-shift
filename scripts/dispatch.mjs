import { readFile, writeFile } from 'node:fs/promises';
import { incidents, simulate } from '../dist/simulation.js';

const [file, timestamp, action, incident = 'outage'] = process.argv.slice(2);
if (!file || !timestamp || !action) throw new Error('Usage: node scripts/dispatch.mjs TRACE SECONDS ACTION [INCIDENT]');
if (!Object.hasOwn(incidents, incident)) throw new Error('Unknown incident');
let commands;
try {
  commands = JSON.parse(await readFile(file, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  commands = [];
}
commands.push({ at: Number(timestamp), action });
const run = simulate(commands, incidents[incident]);
await writeFile(file, JSON.stringify(commands, null, 2) + '\n');
console.log(JSON.stringify(run.trace.at(-1), null, 2));
