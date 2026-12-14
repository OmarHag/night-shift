import { readFile, writeFile } from 'node:fs/promises';
import { simulate } from '../dist/simulation.js';

const [file, timestamp, action] = process.argv.slice(2);
if (!file || !timestamp || !action) throw new Error('Usage: node scripts/dispatch.mjs TRACE SECONDS ACTION');
let commands;
try {
  commands = JSON.parse(await readFile(file, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  commands = [];
}
commands.push({ at: Number(timestamp), action });
const run = simulate(commands);
await writeFile(file, JSON.stringify(commands, null, 2) + '\n');
console.log(JSON.stringify(run.trace.at(-1), null, 2));
