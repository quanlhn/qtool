// FR-06 native Chrome acceptance; test bridge exists only in browser-test builds.
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { startChrome } from './lib/chrome-cdp.mjs';

const origin = process.env['APP_URL'] ?? 'http://127.0.0.1:14201';
const manifest = JSON.parse(await readFile('test-fixtures/svg-library/manifest.json', 'utf8'));
const root = resolve('test-fixtures/svg-library');
const browser = await startChrome();
const { send, evaluate, waitFor, press } = browser;
const report = { scope: 'FR-01/FR-06 US1–US4', chrome: (await send('Browser.getVersion')).product, checks: [] };
const check = name => { report.checks.push(name); console.log('PASS: ' + name); };
const count = () => evaluate(`Number(document.querySelector('[data-item-count]')?.textContent)`);
async function picker(entries) {
  const { root: document } = await send('DOM.getDocument');
  const { nodeId } = await send('DOM.querySelector', { nodeId: document.nodeId, selector: 'input[type=file]' });
  await send('DOM.setFileInputFiles', { nodeId, files: entries.map(entry => resolve(root, entry.path)) });
}
async function drop(entries, driver = browser) {
  const payloads = await Promise.all(entries.map(async entry => ({ name: entry.name, content: (await readFile(resolve(root, entry.path))).toString('base64') })));
  await driver.evaluate(`(() => { const transfer = new DataTransfer(); for (const value of ${JSON.stringify(payloads)}) {
    transfer.items.add(new File([Uint8Array.from(atob(value.content), c => c.charCodeAt(0))], value.name, {type:'image/svg+xml'}));
  } document.querySelector('.drop-zone').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer})); })()`);
}
const batchDone = () => waitFor(`document.querySelector('progress') && document.querySelector('progress').value === document.querySelector('progress').max`, 120000);
try {
  await send('Page.navigate', { url: origin });
  await waitFor(`document.querySelector('#tool-search')`);
  assert.equal(browser.requests.some(url => /svg-library-page|svg-safety/.test(url)), false);
  for (const query of ['THU VIEN SVG', 'icon', 'BIEU TUONG']) {
    await evaluate(`document.querySelector('#tool-search').value=${JSON.stringify(query)}; document.querySelector('#tool-search').dispatchEvent(new Event('input',{bubbles:true}))`);
    await waitFor(`document.querySelector('main a[href="/tools/svg-library"]')`);
  }
  await evaluate(`document.querySelector('main a[href="/tools/svg-library"]').focus()`);
  await press('Enter','Enter',13);
  await waitFor(`document.querySelector('#svg-filter')`);
  check('US3: shared catalog searches Vietnamese names/keywords and opens public SVG route');
  await send('Page.navigate', { url: origin + '/tools/svg-library' });
  await waitFor(`document.querySelector('[data-item-count]')`);
  assert.equal(await evaluate(`typeof window.__svgTest`), 'object', 'Use the browser-test build');
  assert.equal(await count(), 0);
  await send('Page.setInterceptFileChooserDialog', { enabled: true });
  await evaluate(`document.querySelector('.drop-zone button').focus()`);
  for (const [key, code, vk] of [['Enter', 'Enter', 13], [' ', 'Space', 32]]) {
    const chooser = browser.once('Page.fileChooserOpened'); await press(key, code, vk); await chooser;
  }
  await picker(manifest.entries.filter(entry => entry.expected === 'saved' || entry.path === 'invalid/broken.svg'));
  await batchDone();
  if (await count() !== 500) console.log(await evaluate(`({summary:document.querySelector('[data-batch-summary]')?.textContent,firstFailure:document.querySelector('[data-status="failed"]')?.textContent})`));
  assert.equal(await count(), 500);
  assert.equal(await evaluate(`document.querySelectorAll('[data-status="saved"]').length`), 500);
  assert.equal(await evaluate(`document.querySelectorAll('[data-status="failed"]').length`), 1);
  assert.equal(await evaluate(`Array.from(document.querySelectorAll('article .name')).filter(node=>node.textContent.trim()==='arrow.svg').length`), 2);
  const firstIds = await evaluate(`Array.from(document.querySelectorAll('[data-item-id]'),node=>node.dataset.itemId)`);
  assert.equal(new Set(firstIds).size, 500);
  const hashes = (await evaluate(`window.__svgTest.originalHashes()`)).map(row => row.hash).sort();
  const expectedHashes = await Promise.all(manifest.entries.filter(entry => entry.expected === 'saved').map(async entry => createHash('sha256').update(await readFile(resolve(root, entry.path))).digest('hex')));
  assert.deepEqual(hashes, expectedHashes.sort());
  check('picker 500+1, distinct duplicate IDs and exact original bytes');
  const security = manifest.entries.filter(entry => entry.path.startsWith('security/'));
  const requestStart = browser.requests.length;
  await drop(security); await batchDone(); assert.equal(await count(), 500);
  assert.equal(await evaluate(`document.querySelectorAll('[data-status="failed"]').length`), security.length);
  assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('[data-error-code]'),node=>node.dataset.errorCode)`),security.map(entry=>entry.errorCode));
  assert.equal(await evaluate(`window.__svgExecuted === true`), false);
  assert.equal(browser.requests.slice(requestStart).filter(url => url.startsWith('blob:')).length, 0, 'Rejected SVG must not create a preview');
  assert.deepEqual(await evaluate(`window.__svgTest.counts()`), { collections: 1, itemMetadata: 500, thumbnails: 500, originals: 500 });
  check('security/unsupported corpus: no preview, write, execution or external request');
  for (const mode of ['quota', 'abort']) {
    await evaluate(`window.__svgTest.fault('${mode}')`); await picker([manifest.entries[0]]); await batchDone();
    assert.equal(await count(), 500);
    assert.equal(await evaluate(`document.querySelectorAll('[data-status="failed"]').length`), 1);
    assert.deepEqual(await evaluate(`window.__svgTest.counts()`), { collections: 1, itemMetadata: 500, thumbnails: 500, originals: 500 });
  }
  check('quota and native abort after add success leave no orphan records');
  await evaluate(`window.__svgTest.failReadOnReload()`); await send('Page.reload');
  await waitFor(`document.querySelector('app-error-message')`);
  assert.equal(await evaluate(`document.querySelector('input[type=file]') === null`), true);
  await evaluate(`document.querySelector('app-error-message button').click()`);
  await waitFor(`document.querySelector('[data-item-count]')?.textContent === '500'`);
  assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('[data-item-id]'),node=>node.dataset.itemId)`), firstIds);
  check('reload read error blocks writing; retry restores the same 500 IDs');
  await send('Page.reload');
  await waitFor(`document.querySelectorAll('article').length === 500 && document.querySelectorAll('article img').length > 0`);
  await waitFor(`Array.from(document.querySelectorAll('article img')).every(img=>img.complete&&img.naturalWidth===128)`);
  const restoreCounters = await evaluate(`window.__svgTest.counters()`);
  assert.equal(restoreCounters.reads.itemMetadata, 500); assert.equal(restoreCounters.reads.originals, 0);
  assert.ok(restoreCounters.reads.thumbnails > 0 && restoreCounters.reads.thumbnails < 60, 'Read only viewport/overscan PNGs');
  await evaluate(`window.__svgTest.reset(); document.querySelector('#svg-filter').focus()`);
  await send('Input.insertText', { text: 'ARROW' }); await waitFor(`document.querySelectorAll('article').length === 2`);
  assert.equal(await evaluate(`scrollY`), 0);
  assert.equal(await evaluate(`document.querySelectorAll('article .name').length`), 2);
  await evaluate(`document.querySelector('#svg-filter').value='['; document.querySelector('#svg-filter').dispatchEvent(new Event('input',{bubbles:true}))`);
  await waitFor(`document.querySelector('[data-filter-empty]')`);
  await evaluate(`document.querySelector('.filter button').click()`); await waitFor(`document.querySelectorAll('article').length === 500`);
  assert.equal(await evaluate(`window.__svgTest.counters().reads.originals`), 0);
  report.restoreCounters = restoreCounters; report.filterCounters = await evaluate(`window.__svgTest.counters()`);
  check('restore reads 500 metadata, viewport PNGs only, literal filter finds duplicate names, zero original reads');
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await picker([manifest.entries[0]]); await batchDone(); assert.equal(await count(), 501);
  await evaluate(`document.querySelector('#svg-filter').value='ARROW'; document.querySelector('#svg-filter').dispatchEvent(new Event('input',{bubbles:true}))`);
  await waitFor(`document.querySelectorAll('article').length===2`);
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  check('offline after route load: import, persistence and filter work; reconnect does not upload');
  await evaluate(`document.querySelector('.filter button').click()`);
  await mkdir('../.cache/svg-library', { recursive: true });
  for (const width of [1280, 360]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
    assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth`), 'No horizontal body overflow at ' + width);
    const picture = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile('../.cache/svg-library/import-' + width + '.png', Buffer.from(picture.data, 'base64'));
    if(width===360) {
      await evaluate(`document.querySelector('button[aria-controls="app-navigation"]').focus()`); await press('Enter','Enter',13);
      await waitFor(`document.querySelector('button[aria-controls="app-navigation"]').getAttribute('aria-expanded')==='false'`);
      assert.ok(await evaluate(`document.querySelector('main').getBoundingClientRect().width>280`));
      const compact=await send('Page.captureScreenshot',{format:'png'});
      await writeFile('../.cache/svg-library/import-360-compact.png',Buffer.from(compact.data,'base64'));
    }
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await picker(manifest.entries.filter(entry=>entry.expected==='saved'));
  await waitFor(`Number(document.querySelector('[data-item-count]')?.textContent)>505`);
  await send('Page.reload'); await waitFor(`document.querySelector('[data-item-count]')`);
  const interruptedCount = await count(); assert.ok(interruptedCount > 501 && interruptedCount < 1001);
  const interruptedStores = await evaluate(`window.__svgTest.counts()`);
  assert.equal(interruptedStores.itemMetadata, interruptedCount); assert.equal(interruptedStores.thumbnails, interruptedCount); assert.equal(interruptedStores.originals, interruptedCount);
  check('reload mid-batch restores exactly the committed complete records');
  await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: origin + '/tools/svg-library' });
  await waitFor(`Number(document.querySelector('[data-item-count]')?.textContent)===${interruptedCount}`);
  check('leaving and reopening the route restores the local collection');
  assert.deepEqual(browser.exceptions, []);
  assert.deepEqual(browser.requests.filter(url => /^https?:/.test(url) && new URL(url).origin !== new URL(origin).origin), []);
  // The page frame asks for the session (FR-01-A05); every other API call fails, as in the tools and utilities suites.
  assert.deepEqual(browser.requests.filter(url => /\/api\//.test(url) && !url.endsWith('/api/auth/me')), []);
  assert.equal(/arrow\.svg|icon-000\.svg|__svgExecuted|ARROW|<svg/.test(JSON.stringify(browser.logs)),false,'No filename, content or query in console');
  report.counters = await evaluate(`window.__svgTest.counters()`);
  const dropped = await startChrome();
  try {
    await dropped.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
      window.__activeUrls = new Set(); const create = URL.createObjectURL.bind(URL), revoke = URL.revokeObjectURL.bind(URL);
      URL.createObjectURL = blob => { const url = create(blob); window.__activeUrls.add(url); return url; };
      URL.revokeObjectURL = url => { window.__activeUrls.delete(url); revoke(url); };
    })()` });
    await dropped.send('Page.navigate',{url:origin+'/tools/svg-library'});
    await dropped.waitFor(`document.querySelector('[data-item-count]')?.textContent==='0'`);
    await drop(manifest.entries.filter(entry=>entry.expected==='saved'||entry.path==='invalid/broken.svg'),dropped);
    await dropped.waitFor(`document.querySelector('progress')?.value===501`,120000);
    assert.equal(await dropped.evaluate(`document.querySelector('[data-item-count]').textContent`),'500');
    assert.equal(await dropped.evaluate(`document.querySelectorAll('[data-status="failed"]').length`),1);
    check('a fresh profile imports 500+1 by drop through the same pipeline');
    const mutation = async expression => { await dropped.evaluate(expression); await dropped.waitFor(`!document.querySelector('#collection-name').disabled`); };
    const rename = name => mutation(`document.querySelector('#collection-name').value=${JSON.stringify(name)}; document.querySelector('#collection-name').dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('#collection-name').form.requestSubmit()`);
    await rename('   ');
    assert.equal(await dropped.evaluate(`document.querySelector('#collection-name').getAttribute('aria-invalid')`), 'true');
    await dropped.evaluate(`window.__svgTest.fault('abort')`); await rename('My icons');
    assert.equal(await dropped.evaluate(`document.querySelector('#collection-name').value`), 'My icons');
    assert.equal(await dropped.evaluate(`document.querySelector('app-error-message').textContent.includes('Không lưu')`), true);
    await mutation(`document.querySelector('app-error-message button').click()`);
    await dropped.send('Page.reload'); await dropped.waitFor(`document.querySelector('#collection-name')?.value==='My icons'`);
    await dropped.evaluate(`document.querySelector('#svg-filter').value='ARROW'; document.querySelector('#svg-filter').dispatchEvent(new Event('input',{bubbles:true}))`);
    await dropped.waitFor(`document.querySelectorAll('article').length===2`);
    const duplicateIds = await dropped.evaluate(`Array.from(document.querySelectorAll('article'),node=>node.dataset.itemId)`);
    const originalBefore = await dropped.evaluate(`window.__svgTest.originalHashes()`);
    const thumbnailBefore = await dropped.evaluate(`window.__svgTest.thumbnailHashes()`);
    await dropped.evaluate(`window.__svgTest.reset(); window.__svgTest.fault('abort')`);
    await mutation(`document.querySelector('article button[data-remove-id]').click()`);
    assert.equal(await dropped.evaluate(`document.querySelectorAll('article').length`), 2);
    await mutation(`document.querySelector('app-error-message button').click()`);
    await dropped.waitFor(`document.querySelectorAll('article').length===1`);
    assert.equal(await dropped.evaluate(`document.activeElement.dataset.removeId`), duplicateIds[1]);
    assert.equal(await dropped.evaluate(`window.__svgTest.counters().reads.originals`), 0);
    await dropped.send('Page.reload'); await dropped.waitFor(`document.querySelector('[data-item-count]')?.textContent==='499'`);
    const originalAfter = await dropped.evaluate(`window.__svgTest.originalHashes()`);
    assert.deepEqual(originalAfter, originalBefore.filter(row=>row.id!==duplicateIds[0]));
    assert.deepEqual(await dropped.evaluate(`window.__svgTest.thumbnailHashes()`), thumbnailBefore.filter(row=>row.id!==duplicateIds[0]));
    assert.deepEqual(await dropped.evaluate(`window.__svgTest.counts()`), {collections:1,itemMetadata:499,thumbnails:499,originals:499});
    for (const width of [1280,360]) {
      await dropped.send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false});
      assert.ok(await dropped.evaluate(`document.documentElement.scrollWidth<=innerWidth`));
      const image = await dropped.send('Page.captureScreenshot',{format:'png'});
      await writeFile('../.cache/svg-library/us4-'+width+'.png',Buffer.from(image.data,'base64'));
    }
    // Remove through the public controls; no direct store clear bypasses UI cleanup.
    for (let remaining=499;remaining>0;remaining--) {
      await mutation(`document.querySelector('article button[data-remove-id]').click()`);
    }
    await dropped.waitFor(`document.querySelector('[data-empty]') && window.__activeUrls.size===0`);
    assert.equal(await dropped.evaluate(`document.activeElement.hasAttribute('data-collection-region')`), true);
    const us4 = {status:'PASS_AUTOMATED', remaining:0, checks:['blank name','rename abort/retry/reload','remove abort/retry/focus','duplicate ID/bytes','499 after reload','cascade stores','360px','empty and URL cleanup']};
    await writeFile('../.cache/svg-library/us4-browser.json',JSON.stringify(us4,null,2));
    check('US4: rename/remove commit, native abort/retry, duplicate preservation, reload, focus, empty and URL cleanup');
    assert.deepEqual(dropped.exceptions,[]);
  } finally { await dropped.close(); }
  await evaluate(`new Promise((resolve,reject)=>{const request=indexedDB.open('personal-toolbox-svg-browser-test',2);
    request.onsuccess=()=>{request.result.close();resolve(true)};request.onerror=()=>reject(request.error);})`);
  await waitFor(`document.querySelector('app-error-message') && !document.querySelector('input[type=file]')`);
  const upgradedCount=await evaluate(`new Promise(resolve=>{const request=indexedDB.open('personal-toolbox-svg-browser-test',2);request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('itemMetadata'),count=tx.objectStore('itemMetadata').count();tx.oncomplete=()=>{db.close();resolve(count.result)};}})`);
  assert.equal(upgradedCount,interruptedCount);
  check('native versionchange closes connection, blocks writes and preserves stored items');
  await writeFile('../.cache/svg-library/browser.json', JSON.stringify(report, null, 2));
} finally { await browser.close(); }
