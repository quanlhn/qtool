import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { startChrome } from './lib/chrome-cdp.mjs';
const origin=process.env.APP_URL??'http://localhost:4200';
const browser=await startChrome(),{send,evaluate,waitFor,press}=browser;
try{
 await send('Page.navigate',{url:origin});await waitFor(`document.querySelector('h1')?.textContent==='Personal Toolbox'`);
 assert.equal(await evaluate(`document.querySelectorAll('nav[aria-label="Điều hướng chính"] a,nav[aria-label="Điều hướng chính"] button').length`),17);
 assert.equal(await evaluate(`document.querySelector('main #tool-search')`),null);
 for(const q of ['THU VIEN SVG','icon','BIEU TUONG']){await evaluate(`document.querySelector('#tool-search').value=${JSON.stringify(q)};document.querySelector('#tool-search').dispatchEvent(new Event('input',{bubbles:true}))`);await waitFor(`document.querySelectorAll('app-header-tool-search a').length===1`);}
 await evaluate(`document.querySelector('app-header-tool-search a').focus()`);await press('Enter','Enter',13);await waitFor(`document.querySelector('#svg-filter')`);
 await send('Page.reload');await waitFor(`document.querySelector('#svg-filter')`);assert.equal(await evaluate(`document.querySelector('nav a[aria-label="Thư viện SVG"]').getAttribute('aria-current')`),'page');
 await evaluate(`document.querySelector('nav button[aria-label^="Thông tin hàng ngày"]').focus()`);await press('Enter','Enter',13);await waitFor(`document.querySelector('app-confirmation-dialog')`);await press('Escape','Escape',27);await waitFor(`!document.querySelector('app-confirmation-dialog')`);assert.ok(await evaluate(`document.activeElement.getAttribute('aria-label').startsWith('Thông tin hàng ngày')`));
 await evaluate(`document.querySelector('button[aria-controls="app-navigation"]').focus()`);await press(' ','Space',32);await waitFor(`document.querySelector('button[aria-controls="app-navigation"]').getAttribute('aria-expanded')==='false'`);assert.notEqual(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`),'none');
 await evaluate(`document.querySelector('.skip-link').focus()`);await press('Enter','Enter',13);assert.equal(await evaluate(`document.activeElement.id`),'main-content');
 await evaluate('document.fonts.ready');assert.equal(await evaluate(`document.fonts.check('14px Roboto')`),true);
 await mkdir('../.cache/browser-smoke',{recursive:true});
 for(const width of [1280,360]){await send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false});assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth`));const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile('../.cache/browser-smoke/'+(width===360?'mobile':'desktop')+'.png',Buffer.from(shot.data,'base64'));}
 await send('Page.navigate',{url:origin+'/missing'});await waitFor(`document.querySelector('h1')?.textContent==='Không tìm thấy trang'`);await send('Page.reload');await waitFor(`document.querySelector('h1')?.textContent==='Không tìm thấy trang'`);
 assert.deepEqual(browser.exceptions,[]);assert.deepEqual(browser.requests.filter(u=>/^https?:/.test(u)&&new URL(u).origin!==new URL(origin).origin),[]);
 console.log('PASS: FR-01 grouped sidebar/header search, Enter/Space/Escape/focus, 360px, reload/404 and local assets.');
}finally{await browser.close();}
