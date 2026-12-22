import {baseline, baselineCommands, carPosition, compareScore, duration, incidents, simulate} from './simulation.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const timeline = $('#timeline');
timeline.max = duration;
const play = $('#play');
let time = 0;
let playing = false;
const runs = {baseline};
let run = baseline;
let incident = incidents.outage;
let replayRequest;
let lastEvent = -1;
const floorY = (floor) => 157 + floor * 115;
const rect = (x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};
const gradient = (x, y, x2, y2, stops) => {
  const paint = ctx.createLinearGradient(x, y, x2, y2);
  stops.forEach(([stop, color]) => paint.addColorStop(stop, color));
  return paint;
};
const noise = (n) => {
  const value = Math.sin(n * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

const backdrop = document.createElement('canvas');
backdrop.width = 900;
backdrop.height = 600;

function paintBuilding() {
  rect(0, 0, 900, 600, gradient(0, 0, 0, 560, [
    [0, '#07090c'], [.64, '#252a2d'], [1, '#090b0e'],
  ]));

  // Rooftops and chimneys sit behind the foreground building.
  for (let i = 0; i < 23; i++) {
    const x = i * 43 - 20;
    const y = 124 + noise(i+1) * 245;
    rect(x, y, 40 + noise(i+2) * 29, 500-y, i % 2 ? '#0e1216' : '#171b1d');
    rect(x+9, y-18, 10, 18, '#0f1316');
    for (let j = 0; j < 30; j++) {
      if (noise(i*31+j) > .82) {
        rect(x+8+j%3*12,y+15+Math.floor(j/3)*17,3,6,'#63513b');
      }
    }
  }
  rect(0, 490, 900, 110, gradient(0,490,0,600,[[0,'#232122'],[1,'#080a0d']]));
  for (let i = 0; i < 280; i++) {
    const x = noise(i+123)*900;
    const y = 502+noise(i+483)*94;
    const underLight = Math.abs(x-450) < 112 || Math.abs(x-765) < 65;
    rect(x,y,noise(i+84)*46,1,underLight && i%3 === 0 ? '#a25c3f55' : '#8e9a9b22');
  }
  rect(0, 517, 900, 2, '#53504a');
  rect(0, 519, 900, 5, '#110f10');

  rect(144, 111, 612, 391, '#0b0b0e');
  rect(158, 120, 584, 372, gradient(155,120,741,481,[[0,'#342421'],[.57,'#21191a'],[1,'#372825']]));
  for (let row = 0; row < 33; row++) {
    for (let column = 0; column < 21; column++) {
      const x = 159 + column*28 + (row%2 ? 13 : 0);
      if (x+25 < 742) rect(x,124+row*11,25,8,noise(row*21+column) > .55 ? '#a77a641c' : '#090a0d45');
    }
  }
  rect(144, 108, 612, 10, '#655247');
  rect(138, 118, 624, 10, '#131012');
  rect(152, 127, 596, 4, '#473630');
  rect(195, 83, 77, 25, '#20191a');
  rect(189, 78, 90, 7, '#3f302a');
  rect(638, 73, 23, 35, '#1a1618');
  rect(633, 70, 34, 5, '#342729');

  for (let floor = 0; floor < 3; floor++) {
    const y = floorY(floor);
    for (const x of [195,306,511,622]) {
      const lit = (floor+x)%4 !== 0;
      const halo = ctx.createRadialGradient(x+41,y+26,9,x+41,y+26,83);
      halo.addColorStop(0,lit ? '#dc77365c' : '#71848b1d');
      halo.addColorStop(1,'#0000');
      rect(x-43,y-58,170,168,halo);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x-6,y+66);
      ctx.lineTo(x-6,y+12);
      ctx.quadraticCurveTo(x-6,y-13,x+41,y-13);
      ctx.quadraticCurveTo(x+89,y-13,x+89,y+12);
      ctx.lineTo(x+89,y+66);
      ctx.closePath();
      ctx.clip();
      rect(x-6,y-13,95,80,'#110b0b');
      rect(x,y-7,83,71,gradient(x,y-7,x+75,y+65,lit
        ? [[0,'#fff0ac'],[.5,'#d58d4e'],[1,'#743226']]
        : [[0,'#334046'],[1,'#17181d']]));
      for (let fold=0; fold<5; fold++) {
        rect(x+fold*4,y-6,2,67,lit ? '#562d2a7c' : '#12161b95');
      }
      rect(x+53,y+45,22,19,lit ? '#572c29' : '#1a1f25');
      rect(x+40,y-8,4,75,'#2b1b1c');
      rect(x,y+35,83,3,'#372322');
      ctx.restore();
      rect(x-9,y+65,101,4,'#6b4f42');
      rect(x-6,y+69,95,5,'#100b0c');
    }
    rect(153,y+86,594,6,'#100d0f');
    rect(156,y+86,588,2,'#745c4b');
  }

  // Fire escape to the right, and a lit service shaft down the center.
  for (let floor=0; floor<3; floor++) {
    const y = floorY(floor);
    rect(614,y+73,129,5,'#110f11');
    rect(616,y+50,125,3,'#171316');
    for(let bar=0; bar<10; bar++) rect(618+bar*13,y+50,2,24,'#1c1517');
    if(floor<2) {
      ctx.beginPath();
      ctx.moveTo(729,y+75);
      ctx.lineTo(695,y+164);
      ctx.moveTo(738,y+75);
      ctx.lineTo(704,y+164);
      ctx.strokeStyle='#1b1416';
      ctx.lineWidth=3;
      ctx.stroke();
      for(let step=0; step<9; step++) rect(729-step*4,y+80+step*9,9,2,'#1b1416');
    }
  }
  rect(407,132,86,360,'#100e11');
  rect(408,133,5,358,'#634a3d');
  rect(487,133,5,358,'#593e32');
  for (let brace=0; brace<13; brace++) rect(416,138+brace*27,68,1,'#433135');
  rect(138,488,624,11,'#342625');
  rect(123,499,654,6,'#151014');

  const lamp = ctx.createRadialGradient(770,365,3,770,365,145);
  lamp.addColorStop(0,'#ffba605e');
  lamp.addColorStop(.35,'#d27b331f');
  lamp.addColorStop(1,'#f77b2200');
  rect(625,220,290,290,lamp);
  rect(790,366,4,144,'#08090c');
  rect(766,363,28,4,'#08090c');
  rect(763,362,13,3,'#ffcf8a');
  rect(764,365,11,2,'#d9965c');

  const shade = ctx.createRadialGradient(450,295,158,450,295,530);
  shade.addColorStop(0,'#0000');
  shade.addColorStop(1,'#050408b8');
  rect(0,0,900,600,shade);

  for (let i=0; i<6600; i++) {
    rect(noise(i+1000)*900,noise(i+7000)*600,1,1,i%3 ? '#efdcca13' : '#04030448');
  }
  backdrop.getContext('2d').drawImage(canvas,0,0);
}
function figure(x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x,y-17,5,0,Math.PI*2);
  ctx.fill();
  rect(x-5,y-11,10,13,color);
  rect(x-5,y+2,3,8,color);
  rect(x+2,y+2,3,8,color);
}
function draw(now) {
  ctx.drawImage(backdrop,0,0);
  const y = floorY(carPosition(run.elevator,time));
  rect(448,133,2,y-133,'#786255');
  rect(419,y,63,76,'#080c13');
  rect(423,y+4,55,67,gradient(423,y,478,y+75,[[0,'#e4aa82'],[.45,'#724031'],[1,'#352120']]));
  rect(426,y+8,49,4,'#fff0bb');
  rect(427,y+62,47,5,'#211316');
  const boarded = run.wait === null ? Infinity : incident.requestedAt + run.wait;
  if (time >= incident.requestedAt && time < boarded) figure(505,459,'#ebbc86');
  if (time >= boarded && time < (run.arrives ?? Infinity)) figure(451,y+51,'#182934');
  if (run.clear === null || time < run.clear) {
    rect(574,460,31,8,'#d3a469');
    rect(582,446,19,14,'#865e48');
  }
  if (!reducedMotion.matches) {
    ctx.beginPath();
    for (let i = 0; i < 268; i++) {
      const offset = now*(.16 + noise(i)*.24);
      const raindropX = (noise(i+492)*980 - offset*.27 % 980 + 980)%980;
      const raindropY = (noise(i+642)*640 + offset)%640;
      ctx.moveTo(raindropX,raindropY);
      ctx.lineTo(raindropX-7,raindropY+14+noise(i+12)*12);
    }
    ctx.strokeStyle='#d0d5d151';
    ctx.lineWidth = .85;
    ctx.stroke();
  }
}
function clock(seconds) {
  return '02:10:' + String(Math.floor(seconds)).padStart(2,'0');
}
function update() {
  timeline.value = time;
  $('#clock').textContent = time >= 60 ? '02:11:00' : clock(time);
  timeline.setAttribute('aria-valuetext', Math.floor(time) + ' seconds');
  $('#progress').textContent = String(Math.floor(time)).padStart(2,'0') + ' / 60s';
  const index = run.events.findLastIndex(([at]) => at <= time);
  if (lastEvent === index) return;
  lastEvent = index;
  for (const entry of $('#events').children) {
    entry.hidden = Number(entry.dataset.at) > time;
  }
}

function renderDispatchLog() {
  const entries = [...run.events].reverse().map(([at, message]) => {
    const entry = document.createElement('li');
    entry.dataset.at = at;
    const jump = document.createElement('button');
    jump.type = 'button';
    const stamp = document.createElement('time');
    stamp.textContent = '+' + String(at).padStart(2,'0') + 's';
    const text = document.createElement('span');
    text.textContent = message;
    jump.setAttribute('aria-label', 'Jump to ' + at + ' seconds. ' + message);
    jump.append(stamp, text);
    jump.addEventListener('click', () => {
      setPlaying(false);
      time = at;
      update();
      timeline.focus();
    });
    entry.append(jump);
    return entry;
  });
  $('#events').replaceChildren(...entries);
}

function setPlaying(value) {
  playing = value;
  play.textContent = value ? 'Ⅱ' : '▶';
  play.setAttribute('aria-label', value ? 'Pause replay' : 'Play replay');
}
function selectPolicy(policy) {
  run = runs[policy];
  for (const button of document.querySelectorAll('[data-policy]')) {
    button.setAttribute('aria-pressed', String(button.dataset.policy === policy));
  }
  $('#policy-text').textContent = policy === 'codex'
    ? 'Recorded Codex run. Scrub to see each tool call.'
    : 'Fixed dispatch schedule.';
  for (const [index, name] of ['baseline', 'codex'].entries()) {
    document.querySelectorAll('.score tr').forEach((row) => {
      row.cells[index+1].classList.toggle('selected', policy === name);
    });
  }
  renderDispatchLog();
  lastEvent = -1;
  update();
}
document.querySelectorAll('[data-policy]').forEach((button) => {
  button.addEventListener('click', () => selectPolicy(button.dataset.policy));
});
timeline.addEventListener('input', () => {
  time = Number(timeline.value);
  update();
});
play.addEventListener('click', () => {
  if (!playing && time >= duration) time = 0;
  setPlaying(!playing);
  update();
});
paintBuilding();
function showScores(policy) {
  for (const metric of ['clear', 'wait', 'arrives']) {
    const seconds = runs[policy]?.[metric];
    $('#' + policy + '-' + metric).textContent = seconds === undefined ? '—' : seconds === null ? 'Incomplete' : seconds + 's';
    $('#difference-' + metric).textContent = compareScore(runs.baseline[metric], runs.codex?.[metric]);
  }
}
async function selectIncident(name) {
  replayRequest?.abort();
  const request = new AbortController();
  replayRequest = request;
  incident = incidents[name];
  setPlaying(false);
  time = 0;
  runs.baseline = simulate(baselineCommands, incident);
  delete runs.codex;
  const codex = $('[data-policy="codex"]');
  codex.disabled = true;
  showScores('baseline');
  showScores('codex');
  selectPolicy('baseline');
  try {
    const response = await fetch(incident.trace, {signal: request.signal});
    if (!response.ok) throw new Error('Replay unavailable');
    const commands = await response.json();
    if (request.signal.aborted) return;
    runs.codex = simulate(commands, incident);
    showScores('codex');
    codex.disabled = false;
  } catch {
    if (!request.signal.aborted) $('#policy-text').textContent = 'Codex replay unavailable. Reload to retry.';
  }
}
$('#incident').addEventListener('change', (event) => selectIncident(event.target.value));
selectIncident($('#incident').value);
let previous;
function frame(now) {
  if (playing && previous !== undefined) {
    time = Math.min(duration, time + Math.min((now-previous)/1000,.1));
    update();
    if (time >= duration) setPlaying(false);
  }
  previous = now;
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
