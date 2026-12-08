import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export async function startChrome(options = {}) {
  const ownedProfile = !options.profile;
  const profile = options.profile ?? await mkdtemp(path.join(tmpdir(), 'toolbox-chrome-'));
  const executable = process.env['CHROME_PATH'] ?? (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
  const chrome = spawn(executable, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let socket;
  try {
    const browserUrl = await new Promise((resolve, reject) => {
      let output = '';
      const timer = setTimeout(() => reject(new Error('Chrome startup timeout')), 20000);
      chrome.once('error', error => { clearTimeout(timer); reject(error); });
      chrome.stderr.on('data', chunk => {
        output += chunk;
        const match = /DevTools listening on (ws:\/\/[^\s]+)/u.exec(output);
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
    });
    const host = new URL(browserUrl).host;
    const target = await fetch('http://' + host + '/json/new?about:blank', { method: 'PUT' }).then(r => r.json());
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    let sequence = 0;
    const pending = new Map();
    const listeners = new Map();
    const exceptions = [], requests = [], logs = [];
    socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data);
      if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
      if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
      if (message.method === 'Network.webSocketCreated') requests.push(message.params.url);
      if (message.method === 'Runtime.consoleAPICalled') logs.push(message.params);
      for (const listener of listeners.get(message.method) ?? []) listener(message.params);
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id); clearTimeout(request.timer);
      if (message.error) request.reject(new Error(message.error.message)); else request.resolve(message.result);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, 30000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async expression => {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      return result.result.value;
    };
    const waitFor = async (expression, timeout = 30000) => {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        if (await evaluate(expression)) return;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      throw new Error('Browser condition timeout: ' + expression + '; exceptions=' + JSON.stringify(exceptions));
    };
    const press = async (key, code, windowsVirtualKeyCode) => {
      const text = key === 'Enter' ? '\r' : key === ' ' ? ' ' : undefined;
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode, text, unmodifiedText: text });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode });
    };
    const once = (method, timeout = 5000) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => { listeners.get(method)?.delete(listener); reject(new Error('Event timeout: ' + method)); }, timeout);
      const listener = value => { clearTimeout(timer); listeners.get(method).delete(listener); resolve(value); };
      if (!listeners.has(method)) listeners.set(method, new Set());
      listeners.get(method).add(listener);
    });
    const close = async () => {
      socket.close();
      if (chrome.exitCode === null) {
        const exit = new Promise(resolve => chrome.once('exit', resolve));
        chrome.kill(); await exit;
      }
      if (ownedProfile && path.resolve(profile).startsWith(path.join(path.resolve(tmpdir()), 'toolbox-chrome-'))) {
        await rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 }).catch(() => {});
      }
    };
    await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    return { send, evaluate, waitFor, press, once, close, profile, exceptions, requests, logs };
  } catch (error) { socket?.close(); chrome.kill(); throw error; }
}
