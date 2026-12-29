// Drive the blocks page and the editor in headless Chrome and write f0000.png, f0001.png, ...
// Run it through scripts/screencast.sh, which starts the emulator and serve.py.
// No packages needed: Node's own WebSocket talks to Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const out = process.argv[2];
if (!out) throw new Error('usage: screencast.mjs <frames-dir>');
const BASE = 'http://127.0.0.1:8081/';
const CHROME = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FRAME_MS = 200;

// Chrome's own folder: nothing from the command line goes into Chrome's arguments.
const profile = mkdtempSync(join(tmpdir(), 'awtrix-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const exited = new Promise(done => chrome.on('exit', done));

let socket, next = 0;
const waiting = new Map();
const send = (method, params = {}) => new Promise((done, fail) => {
  waiting.set(++next, { done, fail });
  socket.send(JSON.stringify({ id: next, method, params }));
});

async function connect() {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  const port = readFileSync(portFile, 'utf8').split('\n')[0];
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  socket.onmessage = event => {
    const message = JSON.parse(event.data), request = waiting.get(message.id);
    if (!request) return;
    waiting.delete(message.id);
    if (message.error) request.fail(new Error(message.error.message));
    else request.done(message.result);
  };
}

async function run(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}

let frames = 0, mouse = { x: 550, y: 400 }, text = '', lift = 14;

// The caption and the pointer are drawn by the recording only. A popover stays above open dialogs.
const overlay = () => run(`(() => {
  let o = document.getElementById('cast');
  if (!o) {
    o = Object.assign(document.createElement('div'), { id: 'cast', popover: 'manual' });
    o.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;margin:0;border:0;padding:0;background:none;pointer-events:none;overflow:hidden';
    o.innerHTML = '<div style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:#222;color:#fff;padding:9px 18px;border-radius:20px;font:600 17px system-ui;white-space:nowrap"></div>' +
      '<svg width="20" height="26" style="position:absolute" viewBox="0 0 20 26"><path d="M2 2v19l5-4 3 7 4-2-3-6h7z" fill="#fff" stroke="#000" stroke-width="1.5"/></svg>';
    document.documentElement.append(o);
  }
  if (o.matches(':popover-open')) o.hidePopover();
  o.showPopover();
  o.firstChild.style.bottom = '${lift}px';
  o.firstChild.textContent = ${JSON.stringify(text)};
  o.lastChild.style.left = '${mouse.x}px';
  o.lastChild.style.top = '${mouse.y}px';
})()`);
// bottom: distance from the lower edge, to keep the caption off what it talks about.
const caption = (value, bottom = 14) => { text = value; lift = bottom; };

async function frame() {
  await overlay();
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, `f${String(frames++).padStart(4, '0')}.png`), Buffer.from(data, 'base64'));
}
async function hold(seconds) {
  for (let i = Math.round(seconds * 1000 / FRAME_MS); i > 0; i--) {
    const started = Date.now();
    await frame();
    await sleep(Math.max(0, FRAME_MS - (Date.now() - started)));
  }
}

const pointer = (type, extra = {}) => send('Input.dispatchMouseEvent', { type, x: mouse.x, y: mouse.y, ...extra });
async function glide(to, pressed = false) {
  const from = mouse;
  for (let i = 1; i <= 6; i++) {
    mouse = { x: Math.round(from.x + (to.x - from.x) * i / 6), y: Math.round(from.y + (to.y - from.y) * i / 6) };
    await pointer('mouseMoved', pressed ? { button: 'left', buttons: 1 } : {});
    await frame();
  }
}
const press = () => pointer('mousePressed', { button: 'left', buttons: 1, clickCount: 1 });
const release = () => pointer('mouseReleased', { button: 'left', clickCount: 1 });
const middle = selector => run(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`);
async function click(selector) {
  await glide(await middle(selector));
  await press();
  await release();
  await frame();
}
// The middle of pixel (x, y) on the 32x8 panel.
const pixel = (x, y) => run(`(() => { const c = document.getElementById('panel'), r = c.getBoundingClientRect();
  return { x: Math.round(r.x + (${x} + 0.5) * r.width / 32), y: Math.round(r.y + (${y} + 0.5) * r.height / 8) }; })()`);
async function drag(from, to) {
  await glide(await pixel(...from));
  await press();
  await glide(await pixel(...to), true);
  await release();
}
// Native menus and colour pickers are outside the page, so set the value and tell the page.
const choose = (selector, value) => run(`(() => { const e = document.querySelector(${JSON.stringify(selector)});
  e.value = ${JSON.stringify(value)};
  for (const type of ['input', 'change']) e.dispatchEvent(new Event(type, { bubbles: true })); })()`);

async function open(page) {
  await send('Page.navigate', { url: BASE + page });
  for (let i = 0; i < 100; i++) {
    await sleep(100);
    if (await run(`document.readyState === 'complete' && location.pathname === '/${page}'`)) break;
  }
  await sleep(1200);
}

// An 8x8 heart drawn here, so the tour shows nobody else's icon.
const HEART = `(async () => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ff2050';
  ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...'].forEach((row, y) =>
    [...row].forEach((c, x) => c === '#' && ctx.fillRect(x, y, 1, 1)));
  await Gallery.install(await new Promise(done => canvas.toBlob(done, 'image/png')), 'heart');
})()`;

try {
  await connect();
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['*awtrix.de*', '*lametric.com*'] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 820, deviceScaleFactor: 1, mobile: false });

  await open('blocks.html');
  caption('Snap blocks together: the clock script is written for you');
  await hold(3);
  caption('Drag things where you want them on the panel');
  await drag([10, 3], [15, 3]);
  await hold(1.5);

  caption('Add an icon');
  await run(HEART);
  await click('#gallery-open');
  await run(`document.querySelector('#gallery [data-source="mine"]').click()`);
  await sleep(500);
  await hold(1.2);
  await click('#gallery .ggrid button[title="heart"]');
  await sleep(600);
  await hold(2);

  caption('Put data on the panel: web, MQTT, sensors or time');
  await run(`workspace.clear(); load({ blocks: { languageVersion: 0, blocks: [{ type: 'on_draw', x: 20, y: 20 }] } })`);
  await hold(0.6);
  await click('#place-open');
  await hold(0.8);
  await choose('#p-kind', 'sensor');
  await choose('#p-after', '°');
  await hold(1.2);
  await click('#place button.primary');
  await sleep(400);
  caption('Demo data tries it with made-up values');
  await hold(4);
  caption('See the Berry script, then save or copy it', 240);
  await click('summary');
  await run(`document.getElementById('code').scrollIntoView({ block: 'end' })`);
  await hold(3);

  await open('editor.html');
  caption('Or use the editor: click on the panel and type');
  await hold(1.2);
  await glide(await pixel(2, 1));
  await press();
  await release();
  for (const letter of 'HELLO') {
    await send('Input.insertText', { text: letter });
    await hold(0.4);
  }
  caption('Pick a colour, then drag the text');
  await glide(await middle('#color'));
  await choose('#color', '#ffa000');
  await hold(1.2);
  await drag([5, 3], [10, 3]);
  await hold(1.5);
  caption('The script follows along, and you can edit it too');
  await choose('#code', await run(`document.getElementById('code').value.replace('"HELLO"', '"HI YOU"')`));
  await hold(3);
  console.log(`${frames} frames, ${(frames * FRAME_MS / 1000).toFixed(0)} s`);
} finally {
  socket?.close();
  chrome.kill();
  await exited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
