// Browser acceptance for feature 007 (FR-18–FR-29, FR-01-N08/N09) against a served production build.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { startChrome } from "./lib/chrome-cdp.mjs";
import { OPEN_GROUPS } from "./lib/navigation.mjs";

const origin = process.env.APP_URL ?? "http://127.0.0.1:14200",
  out = resolve("../.cache/office-tools");
await mkdir(out, { recursive: true });
const browser = await startChrome(),
  { send, evaluate, waitFor, press } = browser;
const q = JSON.stringify;
const check = (name) => console.log("PASS: " + name);
const nav = async (path, title) => {
  await send("Page.navigate", { url: origin + path });
  await waitFor(`document.querySelector('h1')?.textContent===${q(title)}`);
};
const input = (selector, value) =>
  evaluate(
    `(()=>{const e=document.querySelector(${q(selector)});e.value=${q(value)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`,
  );
const button = (label) =>
  evaluate(
    `(()=>{const b=Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.trim()===${q(label)});if(!b)throw Error('Missing button '+${q(label)});b.click();})()`,
  );
const shows = (text) =>
  waitFor(
    `document.querySelector('main').innerText.includes(${q(text)})||Array.from(document.querySelectorAll('main textarea'),t=>t.value).some(v=>v.includes(${q(text)}))`,
    8000,
  );
const width = (value) =>
  send("Emulation.setDeviceMetricsOverride", {
    width: value,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
const noOverflow = () =>
  evaluate(
    `document.documentElement.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll('nb-layout .scrollable-container')).every(e=>e.scrollWidth<=e.clientWidth)`,
  );
// Typed below; must never appear in a request URL or the console (constitution: local tools stay local).
const SENTINEL = "bimat4242";
const b64url = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const TOOLS = [
  [
    "json-formatter",
    "JSON",
    async () => {
      await input(
        "#json-input",
        `{"b":1,"a":"<img src=x onerror=alert(1)>${SENTINEL}"}`,
      );
      await button("Định dạng");
      await shows(`"a": "<img src=x`);
    },
  ],
  [
    "jwt-decoder",
    "Giải mã JWT",
    async () => {
      await input(
        "#jwt-input",
        `${b64url({ alg: "HS256" })}.${b64url({ sub: SENTINEL, exp: 1700000000 })}.c2ln`,
      );
      await shows(`"sub": "${SENTINEL}"`);
    },
  ],
  [
    "text-encoder",
    "Mã hóa văn bản",
    async () => {
      await input("#encoder-text", "Tiếng Việt " + SENTINEL);
    },
  ],
  [
    "text-diff",
    "So sánh văn bản",
    async () => {
      await input("#diff-left", "a\n" + SENTINEL);
      await input("#diff-right", "a\nb");
      await button("So sánh");
      await waitFor(
        `document.querySelector('[data-diff-summary]')?.textContent.trim()`,
      );
    },
  ],
  [
    "cron-explainer",
    "Giải thích cron",
    async () => {
      await input("#cron-text", "0 7 * * 1-5");
      await shows("Thứ Hai đến Thứ Sáu");
    },
  ],
  ["color-tools", "Màu sắc", () => shows("5,47:1")],
  [
    "css-gradient-shadow",
    "Gradient và bóng đổ",
    () => shows("linear-gradient("),
  ],
  ["image-compressor", "Nén và đổi cỡ ảnh", () => shows("Kéo thả ảnh")],
  [
    "text-cleaner",
    "Xử lý văn bản",
    async () => {
      await input("#cleaner-text", "Đường  Nguyễn " + SENTINEL);
      await button("Bỏ dấu tiếng Việt");
      await shows("Duong  Nguyen " + SENTINEL);
    },
  ],
  [
    "money-to-words",
    "Đọc số tiền thành chữ",
    async () => {
      await input("#money-amount", "1.250.000");
      await shows("Một triệu hai trăm năm mươi nghìn đồng");
    },
  ],
  [
    "qr-code",
    "Mã QR",
    async () => {
      await input("#qr-text", SENTINEL);
      await waitFor(
        `document.querySelector('svg.code path')?.getAttribute('d').length>500`,
      );
      await evaluate(
        `document.querySelector('input[name="qr-kind"][value="transfer"]').click()`,
      );
      await waitFor(`document.querySelector('#qr-bank')`);
      await evaluate(
        `(()=>{const e=document.querySelector('#qr-bank');e.value='970416';e.dispatchEvent(new Event('change',{bubbles:true}));})()`,
      );
      await input("#qr-account", "257678859");
      await shows("đối chiếu tên người nhận");
      await evaluate(`document.querySelector('main details').open=true`);
      await shows("53037045802VN6304AE9F");
    },
  ],
  [
    "lunar-calendar",
    "Lịch âm dương",
    async () => {
      await input("#lunar-solar", "17/02/2026");
      await button("Đổi sang âm");
      await shows("Ngày 1 tháng 1 năm Bính Ngọ");
      await evaluate(
        `document.querySelector('.day[aria-pressed="true"]').focus()`,
      );
      await press("ArrowDown", "ArrowDown", 40);
      await waitFor(
        `document.activeElement?.getAttribute('aria-label')?.includes('24/02/2026')`,
      );
      await input("#lunar-lunar", "1/1/2030");
      await button("Đổi sang dương");
      await shows("02/02/2030");
    },
  ],
  [
    "csv-json",
    "CSV và JSON",
    async () => {
      await input("#csv-input", `Tên;Mã\n"<b>An; ${SENTINEL}</b>";007`);
      await button("Chuyển");
      await shows(`"Mã": "007"`);
      assert.equal(
        await evaluate(`document.querySelectorAll('main td b').length`),
        0,
      );
    },
  ],
  [
    "working-days",
    "Ngày làm việc",
    async () => {
      await input("#workdays-start", "28/12/2026");
      await input("#workdays-end", "03/01/2027");
      await input("#workdays-holidays", "01/01 " + SENTINEL);
      await shows("4 ngày làm việc");
    },
  ],
];

try {
  for (const [id, title, run] of TOOLS) {
    await width(1280);
    await nav("/tools/" + id, title);
    assert.equal(
      await evaluate(
        `document.querySelector('nav a[aria-current="page"]')?.getAttribute('aria-label')`,
      ),
      title,
    );
    await run();
    assert.ok(await noOverflow(), "1280px overflow " + id);
    await width(360);
    assert.ok(await noOverflow(), "360px overflow " + id);
    assert.equal(
      await evaluate(
        `Array.from(document.querySelectorAll('main input:not([type=file]),main textarea')).filter(e=>!e.labels?.length&&!e.getAttribute('aria-label')).length`,
      ),
      0,
      "Unlabelled field in " + id,
    );
    check(`/tools/${id}: direct URL, example result, labels, 1280 and 360px`);
  }

  await width(1280);
  await nav("/tools/date-calculator", "Tính ngày");
  await input("#date-start", "28/02/2024");
  await input("#date-end", "01/03/2024");
  await waitFor(
    `document.querySelector('[data-date-result]').textContent.trim()==='2 ngày'`,
  );
  check(
    "FR-16: the date picker page renders and computes (shared/dmy-datepicker.module.ts)",
  );

  await nav("/", "Personal Toolbox");
  const toggle = `document.querySelector('[aria-controls="navigation-development"]')`;
  for (const key of [
    ["Enter", "Enter", 13],
    [" ", "Space", 32],
  ]) {
    const before = await evaluate(`${toggle}.getAttribute('aria-expanded')`);
    await evaluate(`${toggle}.focus()`);
    await press(...key);
    await waitFor(`${toggle}.getAttribute('aria-expanded')!==${q(before)}`);
  }
  // Folded by default on the home page: open it, close it, and the closed state is remembered.
  assert.equal(
    await evaluate(`${toggle}.getAttribute('aria-expanded')`),
    "false",
  );
  await evaluate(`${toggle}.click()`);
  await waitFor(`${toggle}.getAttribute('aria-expanded')==='true'`);
  await evaluate(`${toggle}.click()`);
  await waitFor(`${toggle}.getAttribute('aria-expanded')==='false'`);
  await send("Page.reload");
  await waitFor(`${toggle}?.getAttribute('aria-expanded')==='false'`);
  assert.equal(
    await evaluate(
      `document.querySelector('nav a[aria-label="JSON"]').offsetParent`,
    ),
    null,
  );
  await nav("/tools/regex-tester", "Regex tester");
  await waitFor(`${toggle}.getAttribute('aria-expanded')==='true'`);
  await waitFor(
    `(()=>{const r=document.querySelector('nav a[aria-current="page"]').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()`,
  );
  check(
    "FR-01-N08: groups fold by Enter/Space/click, survive reload, reopen and scroll to the open tool",
  );

  await width(360);
  await nav("/", "Personal Toolbox");
  const menu = `document.querySelector('button[aria-controls="app-navigation"]')`;
  const drawer = `document.querySelector('#app-navigation')`;
  assert.equal(
    await evaluate(`${menu}.getAttribute('aria-expanded')`),
    "false",
  );
  assert.ok(
    await evaluate(
      `${drawer}.getBoundingClientRect().right<=0||${drawer}.offsetWidth===0`,
    ),
    "closed drawer",
  );
  await evaluate(`${menu}.focus()`);
  await press("Enter", "Enter", 13);
  await waitFor(
    `${menu}.getAttribute('aria-expanded')==='true'&&${drawer}.contains(document.activeElement)`,
  );
  assert.ok(
    await evaluate(`document.querySelector('main').inert`),
    "page behind the drawer is out of reach",
  );
  assert.ok(await noOverflow(), "360px overflow with the menu open");
  await press("Escape", "Escape", 27);
  await waitFor(
    `${menu}.getAttribute('aria-expanded')==='false'&&document.activeElement===${menu}`,
  );
  await evaluate(`${menu}.click()`);
  await waitFor(`document.querySelector('.navigation-backdrop')`);
  await evaluate(`document.querySelector('.navigation-backdrop').click()`);
  await waitFor(`${menu}.getAttribute('aria-expanded')==='false'`);
  await evaluate(`${menu}.click()`);
  await waitFor(`${menu}.getAttribute('aria-expanded')==='true'`);
  await evaluate(OPEN_GROUPS);
  await evaluate(
    `document.querySelector('nav a[aria-label="Ngày làm việc"]').focus()`,
  );
  await press("Enter", "Enter", 13);
  await waitFor(`document.querySelector('h1')?.textContent==='Ngày làm việc'`);
  await waitFor(`${menu}.getAttribute('aria-expanded')==='false'`);
  assert.equal(
    await evaluate(
      `Array.from(document.querySelectorAll('.navigation-link')).filter(e=>!e.getAttribute('aria-label')||!e.title).length`,
    ),
    0,
  );
  check(
    "FR-01-N09: drawer on a 360px screen opens, closes by Escape and outside click, keyboard opens a tool",
  );

  // Large results: the page answers quickly, says that the box is a preview, and copy still gives everything.
  await width(1280);
  await nav("/tools/csv-json", "CSV và JSON");
  await waitFor(`document.querySelector('main textarea')`);
  const rows = 45_000,
    elapsed = await evaluate(
      `(async()=>{
        navigator.clipboard.writeText=t=>(window.__copied=t,Promise.resolve());
        const e=document.querySelector('main textarea'),t0=performance.now();
        e.value='ma,ten,gia\\n'+Array.from({length:${rows}},(_,i)=>i+',Sản phẩm '+i+',1000').join('\\n');
        e.dispatchEvent(new Event('input',{bubbles:true}));
        await new Promise(r=>setTimeout(r));
        Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.trim().startsWith('Chuyển')).click();
        while(!document.querySelector('app-copy-code textarea'))await new Promise(r=>setTimeout(r,20));
        await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));
        return performance.now()-t0;
      })()`,
    );
  assert.ok(elapsed < 5_000, "1 MB CSV took " + Math.round(elapsed) + " ms");
  assert.match(
    await evaluate(`document.querySelector('.truncated').innerText`),
    /Bản xem trước/,
  );
  await evaluate(
    `document.querySelector('app-copy-code button.pt-icon-button').click()`,
  );
  await waitFor(`window.__copied`);
  assert.equal(await evaluate(`JSON.parse(window.__copied).length`), rows);
  check(
    `FR-28: 1 MB CSV shows a labelled preview in ${Math.round(elapsed)} ms, copy gives all ${rows} rows`,
  );

  assert.deepEqual(browser.exceptions, []);
  const network = browser.requests.filter((u) => /^(https?|wss?):/.test(u));
  assert.deepEqual(
    network.filter((u) => new URL(u).origin !== new URL(origin).origin),
    [],
  );
  assert.deepEqual(
    network.filter((u) => u.includes("/api/") && !u.endsWith("/api/auth/me")),
    [],
  );
  assert.equal(
    network.some((u) => u.includes(SENTINEL)),
    false,
  );
  assert.equal(JSON.stringify(browser.logs).includes(SENTINEL), false);
  check(
    "No exceptions, external or API requests; typed content not in URLs or console",
  );
} catch (error) {
  const shot = await send("Page.captureScreenshot", { format: "png" }).catch(
    () => null,
  );
  if (shot)
    await writeFile(
      resolve(out, "failure.png"),
      Buffer.from(shot.data, "base64"),
    );
  throw error;
} finally {
  await browser.close();
}
