import {carPosition, duration, replay} from './simulation.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const timeline = $('#timeline');
timeline.max = duration;
const play = $('#play');
let time = 0;
let playing = false;
let run = replay('baseline');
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
  rect(0, 0, 900, 600, gradient(0, 0, 0, 600, [[0,'#121a2a'],[.65,'#334253'],[1,'#171f2a']]));
  for (let i = 0; i < 23; i++) {
    const x = i * 42;
    const y = 170 + noise(i+1) * 215;
    rect(x, y, 38 + noise(i+2) * 29, 500-y, i % 2 ? '#202c3a' : '#283748');
    for (let j = 0; j < 14; j++) {
      if (noise(i*30+j) > .65) rect(x+8+j%3*9,y+15+Math.floor(j/3)*15,3,5,'#727266');
    }
  }
  rect(0, 488, 900,112, '#141e28');
  for (let i = 0; i < 180; i++) {
    const x = noise(i+123)*900;
    const y = 492+noise(i+483)*108;
    rect(x,y,noise(i+84)*45,1, i%4 ? '#283543' : '#645043');
  }
  rect(146, 110, 608, 396, '#111720');
  rect(158, 119, 584, 372, '#303847');
  rect(143, 105, 614, 12, '#697482');
  rect(138, 117, 624, 9, '#141923');
  rect(195, 77, 100, 27, '#222c3b');
  rect(187, 73, 117, 7, '#4c596b');
  for (let floor = 0; floor < 3; floor++) {
    const y = floorY(floor);
    rect(173,y-17,554,103,gradient(0,y-17,0,y+86,[[0,'#252d3b'],[1,'#403b40']]));
    for (const x of [195,306,511,622]) {
      const lit = (floor + x) % 4 !== 0;
      const glow = ctx.createRadialGradient(x+40,y+35,6,x+40,y+35,73);
      glow.addColorStop(0,lit ? '#eca55380' : '#7293b344');
      glow.addColorStop(1,'#0000');
      rect(x-30,y-35,140,140,glow);
      rect(x-4,y-4,91,74,'#151a24');
      rect(x,y,83,65,gradient(x,y,x+83,y+65,lit ? [[0,'#fcd996'],[1,'#ab633b']] : [[0,'#4e6b7d'],[1,'#253342']]));
      rect(x+5,y+6,14,55,lit ? '#713d446f' : '#1a2b3bbb');
      rect(x+55,y+43,22,18,lit ? '#673f3b' : '#263648');
      rect(x+40,y,3,65,'#332a30');
      rect(x,y+40,83,2,'#332a3090');
      rect(x-8,y+65,99,5,'#737488');
    }
    rect(155,y+86,588,8,'#141a24');
    rect(155,y+86,588,2,'#656879');
  }
  rect(407,132,86,359,'#171e2a');
  rect(413,133,3,357,'#566679');
  rect(484,133,3,357,'#566679');
  rect(138,488,624,13,'#494b54');
  rect(121,501,658,7,'#232b36');
  rect(0,531,900,3,'#41505d');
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
  rect(448,133,2,y-133,'#738093');
  rect(419,y,63,76,'#080c13');
  rect(423,y+4,55,67,gradient(423,y,478,y+75,[[0,'#a0c5ca'],[.45,'#345966'],[1,'#25333c']]));
  rect(426,y+8,49,4,'#c4fcf6');
  rect(427,y+62,47,5,'#151c27');
  const waiting = time >= 14 && time < 14+run.wait;
  if (waiting) figure(505,459,'#ebbc86');
  if (time >= 14+run.wait && time < 53) figure(451,y+51,'#182934');
  if (time < run.clear) {
    rect(574,460,31,8,'#d3a469');
    rect(582,446,19,14,'#865e48');
  }
  if (!reducedMotion.matches) {
    ctx.beginPath();
    for (let i = 0; i < 160; i++) {
      const offset = now*(.16 + noise(i)*.24);
      const raindropX = (noise(i+492)*980 - offset*.27 % 980 + 980)%980;
      const raindropY = (noise(i+642)*640 + offset)%640;
      ctx.moveTo(raindropX,raindropY);
      ctx.lineTo(raindropX-4,raindropY+14);
    }
    ctx.strokeStyle='#b6d8ed3d';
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
  $('#events').replaceChildren(...run.events.slice(0,index+1).reverse().map(([at, message]) => {
    const entry = document.createElement('li');
    const stamp = document.createElement('time');
    stamp.textContent = '+' + String(at).padStart(2,'0') + 's';
    const text = document.createElement('span');
    text.textContent = message;
    entry.append(stamp,text);
    return entry;
  }));
}
function setPlaying(value) {
  playing = value;
  play.textContent = value ? 'Ⅱ' : '▶';
  play.setAttribute('aria-label', value ? 'Pause replay' : 'Play replay');
}
function selectPolicy(policy) {
  run = replay(policy);
  for (const button of document.querySelectorAll('[data-policy]')) {
    button.setAttribute('aria-pressed', String(button.dataset.policy === policy));
  }
  $('#policy-text').textContent = run.description;
  $('#clear').textContent = run.clear + 's';
  $('#wait').textContent = run.wait + 's';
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
selectPolicy('baseline');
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
