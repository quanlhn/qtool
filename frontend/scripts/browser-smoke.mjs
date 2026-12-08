// Exercise FR-01's bootstrap shell in a real installed Chrome, without browser downloads.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const origin = process.env['APP_URL'] ?? 'http://localhost:4200';
const chromePath = process.env['CHROME_PATH'] ?? (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
const profile = await mkdtemp(path.join(tmpdir(), 'toolbox-browser-'));
const chrome = spawn(chromePath, [
  '--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
let socket;
try {
  const browserUrl = await new Promise((resolve, reject) => {
    let output = '';
    const timeout = setTimeout(() => reject(new Error('Chrome did not start in 20s')), 20000);
    chrome.once('error', (error) => { clearTimeout(timeout); reject(error); });
    chrome.stderr.on('data', (chunk) => {
      output += chunk;
      const match = /DevTools listening on (ws:\/\/[^\s]+)/u.exec(output);
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
  });
  const endpoint = new URL(browserUrl);
  const target = await fetch(`http://${endpoint.host}/json/new?about:blank`, { method: 'PUT' })
    .then((response) => response.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  const exceptions = [];
  const requests = [];
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
    const request = pending.get(message.id);
    if (request) {
      pending.delete(message.id);
      clearTimeout(request.timeout);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 15000);
    pending.set(id, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = async (expression) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await evaluate(expression)) return;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Browser condition timed out: ${expression}; exceptions=${JSON.stringify(exceptions)}`);
  };
  const press = async (key, code, windowsVirtualKeyCode) => {
    const text = key === 'Enter' ? '\r' : key === ' ' ? ' ' : undefined;
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode, text, unmodifiedText: text });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode });
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: origin });
  await waitFor(`document.querySelector('h1')?.textContent === 'Personal Toolbox'`);
  assert.ok(await evaluate(`document.body.textContent.includes('Chưa có công cụ')`));
  await evaluate(`document.querySelector('.skip-link').focus()`);
  await press('Enter', 'Enter', 13);
  assert.equal(await evaluate(`document.activeElement.id`), 'main-content');
  await evaluate(`document.querySelector('.skip-link').focus()`);
  await press('Tab', 'Tab', 9);
  assert.equal(await evaluate(`document.activeElement.getAttribute('aria-controls')`), 'app-navigation');
  const expandedWidth = await evaluate(`document.querySelector('main').getBoundingClientRect().width`);
  await press('Enter', 'Enter', 13);
  await waitFor(`document.querySelector('button').getAttribute('aria-expanded') === 'false'`);
  await waitFor(`document.querySelector('main').getBoundingClientRect().width > ${expandedWidth}`);
  assert.equal(await evaluate(`document.querySelector('nav[aria-label="Điều hướng chính"] a').getAttribute('aria-label')`), 'Trang chủ');
  assert.notEqual(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`), 'none');
  await press(' ', 'Space', 32);
  await waitFor(`document.querySelector('button').getAttribute('aria-expanded') === 'true'`);
  await evaluate('document.fonts.ready');
  assert.equal(await evaluate(`document.fonts.check('14px Roboto')`), true);
  await mkdir('../.cache/browser-smoke', { recursive: true });
  let screenshot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile('../.cache/browser-smoke/desktop.png', Buffer.from(screenshot.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 1, mobile: false });
  assert.ok(await evaluate(`document.documentElement.scrollWidth <= window.innerWidth`), '360px must not overflow horizontally');
  screenshot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile('../.cache/browser-smoke/mobile.png', Buffer.from(screenshot.data, 'base64'));
  await send('Page.navigate', { url: `${origin}/missing` });
  await waitFor(`document.querySelector('h1')?.textContent === 'Không tìm thấy trang'`);
  await send('Page.reload');
  await waitFor(`document.querySelector('h1')?.textContent === 'Không tìm thấy trang'`);
  await evaluate(`document.querySelector('main a').focus()`);
  await press('Enter', 'Enter', 13);
  await waitFor(`document.querySelector('h1')?.textContent === 'Personal Toolbox'`);
  assert.equal(exceptions.length, 0, JSON.stringify(exceptions));
  const nonLocal = requests.filter((url) => /^https?:/u.test(url) && new URL(url).origin !== new URL(origin).origin);
  assert.deepEqual(nonLocal, [], 'Shell assets, including fonts, must stay on this origin');
  console.log('PASS: FR-01 shell, keyboard Enter/Space/Tab, visible focus, layout width, 360px, deep-link reload, local fonts, no runtime exceptions.');
  console.log('Screenshots: .cache/browser-smoke/{desktop,mobile}.png');
} finally {
  socket?.close();
  chrome.kill();
}
