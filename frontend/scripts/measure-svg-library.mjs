// SC-003/SC-004: production timing only. Diagnostics are a separate browser-test run.
import assert from 'node:assert/strict';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { cpus, totalmem, platform, release } from 'node:os';
import { createHash } from 'node:crypto';
import { startChrome } from './lib/chrome-cdp.mjs';

const origin = process.env['APP_URL'] ?? 'http://127.0.0.1:14200';
const manifest = JSON.parse(await readFile('test-fixtures/svg-library/manifest.json', 'utf8'));
const browser = await startChrome();
const { send, evaluate, waitFor } = browser;
const viewportReady = `(() => {
  const input=document.querySelector('#svg-filter'); if(!input || input.disabled) return false;
  const cards=Array.from(document.querySelectorAll('article')).filter(card=>{const r=card.getBoundingClientRect();return r.top<innerHeight && r.bottom>0});
  return cards.length>0 && cards.every(card=>{const img=card.querySelector('img');return img && img.complete && img.naturalWidth===128});
})()`;
const samples = [];
try {
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.navigate', { url: origin + '/tools/svg-library' });
  await waitFor(`document.querySelector('input[type=file]')`);
  assert.equal(await evaluate(`typeof window.__svgTest`), 'undefined', 'Timing must use production');
  const { root } = await send('DOM.getDocument');
  const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' });
  await send('DOM.setFileInputFiles', { nodeId, files: manifest.entries.filter(entry=>entry.expected==='saved').map(entry=>resolve('test-fixtures/svg-library',entry.path)) });
  await waitFor(`document.querySelector('[data-item-count]')?.textContent==='500' && document.querySelector('progress')?.value===500`,120000);
  for (let index=0;index<5;index++) {
    await send('Page.reload', { ignoreCache: true });
    await waitFor(`document.querySelectorAll('article').length===500 && ${viewportReady}`);
    const open = await evaluate(`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      performance.mark('svg-grid-presented'); performance.measure('svg-open',{start:0,end:'svg-grid-presented'});
      resolve(performance.getEntriesByName('svg-open').at(-1).duration);
    })))`);
    await evaluate(`document.querySelector('#svg-filter').focus()`);
    // The last input event, rather than CDP command dispatch, starts the filter measurement.
    await send('Input.insertText', { text: 'ARROW' });
    await waitFor(`document.querySelectorAll('article').length===2 && ${viewportReady}`);
    const filter = await evaluate(`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      performance.mark('svg-filter-presented'); performance.measure('svg-filter',{start:'svg-filter-input',end:'svg-filter-presented'});
      resolve(performance.getEntriesByName('svg-filter').at(-1).duration);
    })))`);
    samples.push({ openMs: open, filterMs: filter });
  }
  const median = values => [...values].sort((a,b)=>a-b)[2];
  let physicalCores = null;
  if(platform()==='win32') physicalCores=Number(execFileSync('powershell.exe',['-NoProfile','-Command','(Get-CimInstance Win32_Processor | Measure-Object NumberOfCores -Sum).Sum'],{encoding:'utf8',windowsHide:true}).trim());
  const ramGiB = Math.round(totalmem()/1024**3);
  const qualified = physicalCores===4 && ramGiB===8;
  const buildFiles=(await readdir('dist/personal-toolbox/browser')).filter(name=>name.endsWith('.js')).sort();
  const hash=createHash('sha256'); for(const name of buildFiles) hash.update(await readFile(resolve('dist/personal-toolbox/browser',name)));
  const report={ scope:'SC-003/SC-004 FR-06-L07', environment:{ os:platform()+' '+release(),cpu:cpus()[0].model,physicalCores,ramGiB,
    chrome:(await send('Browser.getVersion')).product, viewport:'1280x800',cache:'disabled for all five reloads',network:'loopback; no throttling',buildSha256:hash.digest('hex') },
    corpus:{count:500,averageSizeBytes:manifest.averageSizeBytes,seed:manifest.seed},samples,
    medians:{openMs:median(samples.map(value=>value.openMs)),filterMs:median(samples.map(value=>value.filterMs))},
    qualified,status:qualified?'MEASURED':'REFERENCE_ONLY_WRONG_HARDWARE'};
  report.thresholdsMet=report.medians.openMs<=2000&&report.medians.filterMs<=200;
  if(qualified) report.status=report.thresholdsMet?'PASS':'FAIL';
  assert.deepEqual(browser.exceptions,[]);
  await mkdir('../.cache/svg-library',{recursive:true});
  await writeFile('../.cache/svg-library/performance.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
} finally { await browser.close(); }
