// Feature 005 end-to-end: needs `mvnw spring-boot:test-run` (backend) and `API_ORIGIN=http://localhost:8080 npm run serve:dist`.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { startChrome } from "./lib/chrome-cdp.mjs";

const origin = process.env.APP_URL ?? "http://127.0.0.1:14200",
  out = resolve("../.cache/accounts-sync");
await mkdir(out + "/svg", { recursive: true });
const report = { origin, checks: [], started: new Date().toISOString() };
const check = (name) => {
  report.checks.push(name);
  console.log("PASS: " + name);
};
const username = "e2e" + Date.now().toString(36),
  password = "mat-khau-e2e";

function helpers(browser) {
  const { send, evaluate, waitFor } = browser;
  const go = async (path, h1) => {
    await send("Page.navigate", { url: origin + path });
    if (h1)
      await waitFor(
        `document.querySelector('h1')?.textContent.trim()===${JSON.stringify(h1)}`,
      );
  };
  const type = (selector, value) =>
    evaluate(
      `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('missing '+${JSON.stringify(selector)});e.focus();e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`,
    );
  const button = (text) =>
    evaluate(
      `(()=>{const b=Array.from(document.querySelectorAll('main button,main a')).find(b=>b.textContent.trim()===${JSON.stringify(text)});if(!b)throw Error('missing button '+${JSON.stringify(text)});b.focus();b.click();})()`,
    );
  const text = () => evaluate(`document.body.innerText`);
  const narrow = async () => {
    await send("Emulation.setDeviceMetricsOverride", {
      width: 360,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const ok = await evaluate(
      `document.documentElement.scrollWidth<=innerWidth`,
    );
    if (!ok)
      console.log(
        "Wider than 360px:",
        await evaluate(
          `Array.from(document.querySelectorAll('main *')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(e=>e.tagName+'#'+e.id+'.'+e.className+':'+Math.round(e.getBoundingClientRect().right)).join(' | ')`,
        ),
      );
    await send("Emulation.clearDeviceMetricsOverride");
    return ok;
  };
  const login = async () => {
    await go("/login?returnUrl=%2Ftools%2Fsvg-library", "Đăng nhập");
    await type("#auth-username", username.toUpperCase());
    await type("#auth-password", password);
    await button("Đăng nhập");
    await waitFor(
      `document.querySelector('[data-username]')?.textContent===${JSON.stringify(username)}`,
    );
  };
  /** Same as button(), inside the open dialog. */
  const dialogButton = (text) =>
    evaluate(
      `(()=>{const b=Array.from(document.querySelectorAll('[role=dialog] button')).find(b=>b.textContent.trim()===${JSON.stringify(text)});if(!b)throw Error('missing dialog button '+${JSON.stringify(text)});b.focus();b.click();})()`,
    );
  return { go, type, button, dialogButton, text, narrow, login };
}

const svgs = Array.from({ length: 20 }, (_, i) => ({
  name: `icon-${i}.svg`,
  body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="${i + 1}" height="5" fill="#${(i * 12345).toString(16).padStart(6, "0").slice(0, 6)}"/></svg>`,
}));
for (const svg of svgs)
  await writeFile(resolve(out, "svg", svg.name), svg.body);

// FR-01-A07 (optional): NO_API_URL points at `npm run serve:dist` without API_ORIGIN, so /api answers 503.
if (process.env.NO_API_URL) {
  const offline = await startChrome();
  try {
    await offline.send("Page.navigate", {
      url: process.env.NO_API_URL + "/tools/bmi",
    });
    await offline.waitFor(
      `document.querySelector('app-header-account [role=alert]')?.textContent.includes('Mất kết nối')&&document.querySelector('h1')?.textContent.trim()==='BMI'`,
    );
    await offline.send("Page.navigate", {
      url: process.env.NO_API_URL + "/tools/notes",
    });
    await offline.waitFor(
      `location.pathname==='/login'&&document.querySelector('main [role=alert] button')`,
    );
    assert.deepEqual(offline.exceptions, []);
    check(
      "US1/AC7: API down → public page works, header and login show connection error with retry, private page hidden",
    );
  } finally {
    await offline.close();
  }
}

const first = await startChrome(),
  a = helpers(first);
let second;
try {
  const { send, evaluate, waitFor } = first;
  // US1 — FR-01-A04 return URL, A01/A02 register, A08 header, A05 restore without localStorage.
  await a.go("/tools/notes", "Đăng nhập");
  assert.equal(
    await evaluate("location.pathname+location.search"),
    "/login?returnUrl=%2Ftools%2Fnotes",
  );
  await a.button("Đăng ký");
  await waitFor(`document.querySelector('h1')?.textContent.trim()==='Đăng ký'`);
  await a.button("Đăng ký");
  await waitFor(
    `document.querySelector('#auth-username-error')?.textContent.includes('Nhập username')`,
  );
  assert.equal(
    await evaluate(
      `document.querySelector('#auth-username').getAttribute('aria-describedby')`,
    ),
    "auth-username-error",
  );
  await a.type("#auth-username", username);
  await a.type("#auth-password", password);
  await a.button("Đăng ký");
  await waitFor(
    `location.pathname==='/tools/notes'&&document.querySelector('h1')?.textContent.trim()==='Ghi chú'`,
  );
  assert.equal(
    await evaluate(`document.querySelector('[data-username]').textContent`),
    username,
  );
  assert.equal(
    await evaluate(`document.cookie.includes('PT_SESSION')`),
    false,
    "session cookie is HttpOnly",
  );
  await evaluate("localStorage.clear()");
  await send("Page.reload");
  await waitFor(
    `document.querySelector('[data-username]')?.textContent===${JSON.stringify(username)}&&document.querySelector('[data-empty]')`,
  );
  check(
    "US1/AC1/AC3/AC4: register via returnUrl, HttpOnly session, restored after clearing localStorage",
  );

  // US2 — FR-03-G01–G04.
  // The list button opens a dialog; the page /tools/notes/new stays for direct links.
  await a.button("Ghi chú mới");
  await waitFor(
    `document.querySelector('[role=dialog] h2')?.textContent.trim()==='Ghi chú mới'`,
  );
  await a.dialogButton("Lưu");
  await waitFor(`document.querySelector('[role=dialog] #note-title-error')`);
  await a.type("#note-title", "Mua sữa");
  await a.dialogButton("Lưu");
  await waitFor(
    `!document.querySelector('[role=dialog]')&&document.querySelector('.note-card .note-title')?.textContent.trim()==='Mua sữa'`,
  );
  await a.go("/tools/notes/new", "Ghi chú mới");
  await a.button("Lưu");
  await waitFor(`document.querySelector('#note-title-error')`);
  await a.type("#note-title", "Họp nhóm đầu tuần");
  await a.type("#note-content", "Chuẩn bị slide");
  await a.button("Lưu");
  await waitFor(
    `/^\\/tools\\/notes\\/[0-9a-f-]{36}$/.test(location.pathname)&&document.body.innerText.includes('Đã lưu')`,
  );
  const noteId = await evaluate('location.pathname.split("/").pop()');
  await a.go("/tools/notes", "Ghi chú");
  await waitFor(`document.querySelectorAll('.note-card').length===2`);
  await a.type("#note-search", "HOP NHOM");
  await waitFor(
    `document.querySelectorAll('.note-card').length===1&&document.querySelector('.note-card .note-title').textContent.trim()==='Họp nhóm đầu tuần'`,
  );
  await a.type("#note-search", "khong-co-gi");
  await waitFor(`document.querySelector('[data-filter-empty]')`);
  check(
    "US2/AC1/AC2: create with field error, list, accent-insensitive search, filtered empty state",
  );
  await a.go("/tools/notes/" + noteId, "Sửa ghi chú");
  await waitFor(
    `document.querySelector('#note-content')?.value==='Chuẩn bị slide'`,
  );
  // "Tab 1" saves first, through the same API and cookies.
  await evaluate(
    `fetch('/api/notes/${noteId}',{method:'PUT',headers:{'Content-Type':'application/json','X-XSRF-TOKEN':document.cookie.match(/XSRF-TOKEN=([^;]+)/)[1]},body:JSON.stringify({title:'Họp nhóm đầu tuần',content:'Bản tab 1',version:0})}).then(r=>r.status)`,
  ).then((s) => assert.equal(s, 200));
  await a.type("#note-content", "Bản tab 2");
  await a.button("Lưu");
  await waitFor(
    `document.querySelector('.conflict pre')?.textContent==='Bản tab 1'`,
  );
  assert.equal(
    await evaluate(`document.querySelector('#note-content').value`),
    "Bản tab 2",
  );
  await a.button("Ghi đè bằng bản nháp");
  await waitFor(
    `!document.querySelector('.conflict')&&document.body.innerText.includes('Đã lưu')`,
  );
  assert.equal(
    await evaluate(
      `fetch('/api/notes/${noteId}').then(r=>r.json()).then(n=>n.content+'/'+n.version)`,
    ),
    "Bản tab 2/2",
  );
  check(
    "US2/AC3: stale save shows server copy, keeps draft, deliberate overwrite",
  );
  for (const path of ["/tools/notes", "/tools/notes/" + noteId]) {
    await a.go(path);
    await waitFor(`document.querySelector('h1')`);
    assert.ok(await a.narrow(), path + " fits 360px");
  }

  // US3 — FR-02-R01, R02, R07 (job 5 s in this run + 30 s polling).
  await a.go("/tools/reminders", "Nhắc nhở");
  await waitFor(`document.querySelector('[data-empty]')`);
  assert.equal(
    await evaluate(`document.querySelector('#reminder-zone').value`),
    await evaluate("Intl.DateTimeFormat().resolvedOptions().timeZone"),
  );
  const due = await evaluate(
    `(()=>{const d=new Date(Date.now()+60000);d.setSeconds(0,0);d.setMinutes(d.getMinutes()+1);const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());})()`,
  );
  await a.type("#reminder-title", "Gọi điện");
  await a.type("#reminder-due", "01/01/2000 09:00");
  await a.button("Tạo nhắc nhở");
  await waitFor(
    `document.querySelector('#reminder-due-error')?.textContent.includes('tương lai')`,
  );
  // The field takes DD/MM/YYYY HH:mm (Nebular date-time picker); `due` stays YYYY-MM-DDTHH:mm for timing.
  const [ymd, hm] = due.split("T"),
    [yy, mm, dd] = ymd.split("-");
  await a.type("#reminder-due", `${dd}/${mm}/${yy} ${hm}`);
  await a.button("Tạo nhắc nhở");
  await waitFor(
    `document.querySelector('.reminder[data-status="PENDING"]')?.innerText.includes('Đang chờ')`,
  );
  assert.ok(await a.narrow(), "reminders fit 360px");
  const reminderId = await evaluate(
    `document.querySelector('.reminder').id.replace('reminder-','')`,
  );
  const start = Date.now();
  await waitFor(
    `document.querySelector('[data-unread]')?.textContent.includes('1 chưa đọc')`,
    200000,
  );
  const lateSeconds = Math.round(
    (Date.now() -
      Date.parse(
        await evaluate(`new Date(${JSON.stringify(due)}).toISOString()`),
      )) /
      1000,
  );
  report.reminderDelaySeconds = lateSeconds;
  assert.ok(lateSeconds <= 60, "notification within 60 s, got " + lateSeconds);
  await evaluate(
    `document.querySelector('app-notification-bell button').click()`,
  );
  // The first link of the panel is the settings link; notifications are the list items.
  await waitFor(`document.querySelector('#notification-panel li a')`);
  await evaluate(`document.querySelector('#notification-panel li a').click()`);
  await waitFor(
    `location.pathname==='/tools/reminders/${reminderId}'&&document.activeElement?.id==='reminder-${reminderId}'`,
  );
  await waitFor(
    `!document.querySelector('[data-unread]').textContent.includes('chưa đọc')`,
  );
  assert.equal(
    await evaluate(
      `fetch('/api/notifications').then(r=>r.json()).then(i=>i.items.length+'/'+i.unreadCount)`,
    ),
    "1/0",
  );
  check(
    `US3/AC1/AC2/AC6: validation, device zone default, in-web notification after ${lateSeconds}s (waited ${Math.round((Date.now() - start) / 1000)}s), open → reminder, read`,
  );

  // FR-02-R05: editing opens the picker on the reminder's own month and time, in Vietnamese; Escape closes it.
  const future = await evaluate(
    `fetch('/api/reminders',{method:'POST',headers:{'Content-Type':'application/json','X-XSRF-TOKEN':document.cookie.match(/XSRF-TOKEN=([^;]+)/)[1]},body:JSON.stringify({title:'Khám răng',content:'',localDueAt:'2031-03-05T23:40',timeZone:'Asia/Ho_Chi_Minh'})}).then(r=>r.json()).then(r=>r.id)`,
  );
  await a.go("/tools/reminders", "Nhắc nhở");
  await waitFor(`document.querySelector('#reminder-${future}')`);
  for (const width of [1280, 360]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await evaluate(
      `Array.from(document.querySelectorAll('#reminder-${future} button')).find(b=>b.textContent.trim()==='Sửa').click()`,
    );
    await waitFor(
      `document.querySelector('#reminder-due').value==='05/03/2031 23:40'`,
    );
    // A real click: focus() from a script sends no focus event while this tab is in the background.
    const [x, y] = await evaluate(
      `(()=>{const e=document.querySelector('#reminder-due');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left+40,r.top+r.height/2]})()`,
    );
    for (const type of ["mousePressed", "mouseReleased"])
      await send("Input.dispatchMouseEvent", {
        type,
        x,
        y,
        button: "left",
        clickCount: 1,
      });
    await waitFor(`document.querySelector('nb-calendar-with-time')`);
    await new Promise((done) => setTimeout(done, 400));
    const shot = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(
      resolve(out, `picker-${width}.png`),
      Buffer.from(shot.data, "base64"),
    );
    assert.match(
      await evaluate(
        `document.querySelector('nb-calendar-with-time').innerText`,
      ),
      /Tháng 3 2031/,
    );
    if (width === 1280) {
      // At 360 px Nebular's picker is still wider than the screen: open bug in specs/007 validation.md.
      assert.deepEqual(
        await evaluate(
          `(()=>{const r=document.querySelector('nb-calendar-with-time').getBoundingClientRect();return [r.left>=0,r.right<=innerWidth]})()`,
        ),
        [true, true],
        "picker inside the screen",
      );
      await evaluate(
        `Array.from(document.querySelectorAll('nb-calendar-with-time nb-calendar-day-cell')).find(c=>c.textContent.trim()==='20').click()`,
      );
      await evaluate(
        `Array.from(document.querySelectorAll('nb-calendar-with-time button')).find(b=>b.textContent.trim()==='Chọn').click()`,
      );
      await waitFor(
        `document.querySelector('#reminder-due').value==='20/03/2031 23:40'`,
      );
    } else {
      await first.press("Escape", "Escape", 27);
      await waitFor(`!document.querySelector('nb-calendar-with-time')`);
    }
    await a.button("Hủy sửa");
  }
  await send("Emulation.clearDeviceMetricsOverride");
  check(
    "US3: editing keeps the month and time in the picker, inside the screen at 1280 px, Escape closes it",
  );

  // US4 — FR-06-S01–S05 from device 1.
  await a.go("/tools/svg-library", "Thư viện SVG");
  await waitFor(`document.querySelector('[data-empty]')`);
  const { root } = await send("DOM.getDocument");
  const { nodeId } = await send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "main input[type=file]",
  });
  await send("DOM.setFileInputFiles", {
    nodeId,
    files: svgs.map((s) => resolve(out, "svg", s.name)),
  });
  await waitFor(
    `document.querySelector('[data-item-count]')?.textContent==='20'`,
    60000,
  );
  await a.button("Lưu vào tài khoản");
  await waitFor(
    `document.querySelector('[data-sync-status]')?.textContent.includes('Đã lưu 20 mục')`,
    60000,
  );
  await waitFor(
    `document.querySelectorAll('[data-account-collections] a').length===1`,
  );
  const accountPath = await evaluate(
    `document.querySelector('[data-account-collections] a').getAttribute('href')`,
  );
  check(
    "US4/AC2: 20 local items saved to the account with progress and confirmation",
  );

  // Device 2 = separate Chrome profile.
  second = await startChrome();
  const b = helpers(second);
  await b.login();
  // The local library of this device must really have been opened (and be empty) before it is checked below.
  await second.waitFor(`document.querySelector('main [data-empty]')`);
  await b.go(accountPath);
  await second.waitFor(
    `document.querySelector('[data-filter-count]')?.textContent.trim()==='20 / 20 icon'`,
  );
  await second.waitFor(
    `document.querySelectorAll('.card img').length===20`,
    60000,
  );
  await b.type("#account-svg-filter", "icon-1");
  await second.waitFor(
    `document.querySelector('[data-filter-count]').textContent.trim()==='11 / 20 icon'`,
  );
  const items = await second.evaluate(
    `fetch(location.pathname.replace('/tools/svg-library/account/','/api/svg-collections/')+'/items').then(r=>r.json())`,
  );
  const collection = accountPath.split("/").pop();
  for (const svg of svgs) {
    const item = items.find((i) => i.name === svg.name);
    const remote = await second.evaluate(
      `fetch('/api/svg-collections/${collection}/items/${item.id}/content').then(r=>r.arrayBuffer()).then(b=>crypto.subtle.digest('SHA-256',b)).then(d=>Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join(''))`,
    );
    assert.equal(
      remote,
      createHash("sha256").update(svg.body).digest("hex"),
      svg.name,
    );
  }
  assert.ok(await b.narrow(), "account collection fits 360px");
  check(
    "US4/AC4: second profile sees name, 20 items, safe previews, filter, original bytes (SHA-256)",
  );

  // US1/AC6 + US4/AC6 — logout on the shared device.
  await second.evaluate(
    `document.querySelector('app-header-account [aria-controls="account-menu"]').click()`,
  );
  await second.waitFor(`document.querySelector('#account-menu')`);
  await second.evaluate(
    `Array.from(document.querySelectorAll('#account-menu button')).find(b=>b.textContent.trim()==='Đăng xuất').click()`,
  );
  await second.waitFor(
    `location.pathname==='/'&&!document.querySelector('[data-username]')&&document.querySelector('app-header-account a[href^="/login"]')`,
  );
  await second.send("Runtime.evaluate", { expression: "history.back()" });
  await second.waitFor(`location.pathname==='/login'`);
  assert.equal((await b.text()).includes("icon-1"), false);
  assert.equal(
    await second.evaluate(`fetch('/api/svg-collections').then(r=>r.status)`),
    401,
  );
  // Device 2 only has its own (empty) local library; the synced collection never went into browser storage.
  assert.equal(
    await second.evaluate(
      `indexedDB.databases().then(d=>d.map(x=>x.name).join(','))`,
    ),
    "personal-toolbox-svg",
  );
  assert.equal(
    await second.evaluate(
      `new Promise((ok,no)=>{const r=indexedDB.open('personal-toolbox-svg');r.onerror=no;r.onsuccess=()=>{const q=r.result.transaction('itemMetadata').objectStore('itemMetadata').count();q.onsuccess=()=>{r.result.close();ok(q.result);};};})`,
    ),
    0,
    "account items never stored locally",
  );
  assert.equal(
    await second.evaluate(
      `Object.keys(localStorage).filter(k=>!k.startsWith('pt-svg-link:')&&/svg|note|remind/i.test(k)).length`,
    ),
    0,
  );
  check(
    "US1/AC6, US4/AC6: logout ends the session; back shows login, no account data in page or IndexedDB",
  );

  assert.deepEqual(first.exceptions, []);
  assert.deepEqual(second.exceptions, []);
  report.finished = new Date().toISOString();
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2));
  console.log("Report: .cache/accounts-sync/report.json");
} finally {
  await first.close();
  await second?.close();
}
