// Browser acceptance for feature 004 (FR-04, FR-05, FR-12–FR-16) against a served production build.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { startChrome } from "./lib/chrome-cdp.mjs";
import { OPEN_GROUPS, TOOL_COUNT } from "./lib/navigation.mjs";

const origin = process.env.APP_URL ?? "http://127.0.0.1:14200",
  out = resolve("../.cache/standalone-utilities");
await mkdir(resolve(out, "fixtures"), { recursive: true });
const browser = await startChrome(),
  { send, evaluate, waitFor, press, once } = browser;
const report = {
  chrome: (await send("Browser.getVersion")).product,
  origin,
  checks: [],
  timings: {},
  notes: [],
};
const check = (name) => {
  report.checks.push(name);
  console.log("PASS: " + name);
};
const q = JSON.stringify;
const nav = async (path, title) => {
  await send("Page.navigate", { url: origin + path });
  await waitFor(`document.querySelector('h1')?.textContent===${q(title)}`);
};
const input = async (selector, value) =>
  evaluate(
    `(()=>{const e=document.querySelector(${q(selector)});e.value=${q(value)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`,
  );
const text = async (selector) =>
  evaluate(`document.querySelector(${q(selector)})?.textContent.trim()??''`);
const mainButton = async (label) =>
  evaluate(
    `(()=>{const b=Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.trim()===${q(label)}||b.getAttribute('aria-label')===${q(label)});if(!b)throw Error('Missing button '+${q(label)});b.focus();b.click();})()`,
  );
// Real mouse click: clipboard writes need user activation, which element.click() from script does not give.
const mouseButton = async (label) => {
  const rect = await evaluate(
    `(()=>{const b=Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.trim()===${q(label)}||b.getAttribute('aria-label')===${q(label)});if(!b)throw Error('Missing button '+${q(label)});b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`,
  );
  for (const type of ["mousePressed", "mouseReleased"])
    await send("Input.dispatchMouseEvent", {
      type,
      button: "left",
      clickCount: 1,
      ...rect,
    });
};
const dialogButton = async (label) => {
  await waitFor(
    `Array.from(document.querySelectorAll('app-confirmation-dialog button')).some(b=>b.textContent.trim()===${q(label)})`,
  );
  await evaluate(
    `Array.from(document.querySelectorAll('app-confirmation-dialog button')).find(b=>b.textContent.trim()===${q(label)}).click()`,
  );
  await waitFor(`!document.querySelector('app-confirmation-dialog')`);
};
const picker = async (files) => {
  const { root } = await send("DOM.getDocument");
  const { nodeId } = await send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "main input[type=file]",
  });
  await send("DOM.setFileInputFiles", { nodeId, files });
};
const type = async (value) => {
  for (const ch of value) {
    await send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: ch,
      text: ch,
      unmodifiedText: ch,
    });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch });
  }
};
const textareas = async () =>
  evaluate(
    `Array.from(document.querySelectorAll('main app-copy-code textarea'),t=>t.value)`,
  );
const noOverflow = async () =>
  evaluate(
    `document.documentElement.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll('nb-layout .scrollable-container')).every(e=>e.scrollWidth<=e.clientWidth)`,
  );
const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");
const ROUTES = [
  ["/tools/stopwatch-alarm", "Bấm giờ và báo thức"],
  ["/tools/bmi", "BMI"],
  ["/tools/epoch", "Tra epoch"],
  ["/tools/image-base64", "Ảnh sang Base64"],
  ["/tools/address-generator", "Sinh địa chỉ mẫu"],
  ["/tools/calculator", "Máy tính"],
  ["/tools/date-calculator", "Tính ngày"],
];
// Values typed below; none of them may appear in a request URL or console log (FR-COM-04).
const SENTINELS = [
  "424242",
  "65.4242",
  "1700000000",
  "28/02/2024",
  "iVBORw0KGgo",
];
// Date.now() offset lets the alarm reach its time without waiting minutes; performance.now() (stopwatch) is untouched.
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `(()=>{const real=Date.now.bind(Date);window.__clockOffset=0;Date.now=()=>real()+window.__clockOffset;})()`,
});
const jumpToAlarm = async (extraMs) =>
  evaluate(
    `(()=>{const [h,m]=window.__alarmTime.split(':');const t=new Date(Date.now());t.setHours(+h,+m,0,0);if(t.getTime()<=Date.now())t.setDate(t.getDate()+1);window.__clockOffset+=t.getTime()+${extraMs}-Date.now();})()`,
  );
const armInTwoMinutes = async () => {
  const time = await evaluate(
    `(()=>{const d=new Date(Date.now()+120000);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');})()`,
  );
  await evaluate(`window.__alarmTime=${q(time)}`);
  await input("#alarm-time", time);
  await mainButton("Bật báo thức");
  await waitFor(`document.querySelector('[data-alarm-status="armed"]')`);
  assert.ok((await text('[data-alarm-status="armed"]')).includes("sẽ reo lúc"));
  return time;
};

try {
  await nav("/", "Personal Toolbox");
  assert.equal(
    await evaluate(
      `document.querySelectorAll('nav[aria-label="Điều hướng chính"] a').length`,
    ),
    TOOL_COUNT,
  );
  assert.equal(
    await evaluate(
      `document.querySelectorAll('nav[aria-label="Điều hướng chính"] button.unavailable-link').length`,
    ),
    0,
  );
  for (const compact of [false, true]) {
    if (compact)
      await evaluate(
        `document.querySelector('button[aria-controls="app-navigation"]').click()`,
      );
    for (const [path, title] of ROUTES) {
      await evaluate(OPEN_GROUPS);
      await evaluate(
        `document.querySelector('nav a[aria-label=${q(title)}]').focus()`,
      );
      await press("Enter", "Enter", 13);
      await waitFor(`document.querySelector('h1')?.textContent===${q(title)}`);
      assert.equal(await evaluate("location.pathname"), path);
      assert.equal(
        await evaluate(
          `document.querySelector('nav a[aria-label=${q(title)}]').getAttribute('aria-current')`,
        ),
        "page",
      );
    }
  }
  await evaluate(
    `document.querySelector('button[aria-controls="app-navigation"]').click()`,
  );
  for (const [path, title] of ROUTES) {
    await nav(path, title);
    await send("Page.reload");
    await waitFor(`document.querySelector('h1')?.textContent===${q(title)}`);
    await send("Emulation.setDeviceMetricsOverride", {
      width: 360,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    assert.ok(await noOverflow(), "360px overflow " + path);
    await send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
  }
  await nav("/", "Personal Toolbox");
  await input("#tool-search", "");
  await evaluate(`document.querySelector('#tool-search').focus()`);
  await input("#tool-search", "x-no-match");
  await waitFor(`document.querySelector('.search-results p')`);
  await evaluate(
    `document.querySelector('app-header-tool-search button').click()`,
  );
  await waitFor(
    `document.querySelectorAll('app-header-tool-search a').length===${TOOL_COUNT}`,
  );
  check(
    "FR-COM-07/SC-008: all links + 0 popup, 7 routes by keyboard (expanded/compact), reload, 360px, header search lists all",
  );

  // US1 — stopwatch + alarm
  await nav("/tools/stopwatch-alarm", "Bấm giờ và báo thức");
  await mainButton("Bắt đầu");
  await new Promise((r) => setTimeout(r, 1200));
  await mainButton("Tạm dừng");
  const paused = await text("[data-stopwatch-status]");
  await new Promise((r) => setTimeout(r, 600));
  assert.equal(await text("[data-stopwatch-status]"), paused);
  assert.match(paused, /^00:00:0[12]\.\d$/);
  await mainButton("Tiếp tục");
  await waitFor(
    `document.querySelector('[data-stopwatch-status]').dataset.status==='running'`,
  );
  await evaluate(`document.querySelector('nav a[aria-label="BMI"]').click()`);
  await dialogButton("Ở lại");
  assert.equal(await evaluate("location.pathname"), "/tools/stopwatch-alarm");
  assert.equal(
    await evaluate(
      `document.querySelector('[data-stopwatch-status]').dataset.status`,
    ),
    "running",
  );
  // beforeunload prompts need real user activation; a CDP key press provides it (element.click() via JS does not).
  await evaluate(`document.activeElement?.blur()`);
  await press("a", "KeyA", 65);
  const beforeUnload = once("Page.javascriptDialogOpening", 5000);
  void send("Page.reload").catch(() => undefined);
  const dialog = await beforeUnload.catch(() => null);
  if (dialog) {
    assert.equal(dialog.type, "beforeunload");
    await send("Page.handleJavaScriptDialog", { accept: false });
    assert.equal(
      await evaluate(
        `document.querySelector('[data-stopwatch-status]').dataset.status`,
      ),
      "running",
    );
    await mainButton("Tạm dừng");
    await mainButton("Đặt lại");
  } else {
    report.notes.push(
      "beforeunload prompt not raised by headless reload; reload warning left to manual check",
    );
    await waitFor(
      `document.querySelector('[data-stopwatch-status]')?.dataset.status==='idle'`,
    );
  }
  assert.equal(await text("[data-stopwatch-status]"), "00:00:00.0");
  check(
    "US1/AC1/AC2/AC7: start/pause/resume/reset, paused time frozen, leave guard keeps state" +
      (dialog ? ", reload warning" : ""),
  );

  assert.ok(
    (await text("main")).includes("chỉ hoạt động khi trang này còn mở"),
  );
  await armInTwoMinutes();
  await jumpToAlarm(500);
  const ringStart = Date.now();
  await waitFor(
    `document.querySelector('[data-alarm-status="ringing"]')`,
    3000,
  );
  report.timings.ringDetectMs = Date.now() - ringStart;
  assert.ok(report.timings.ringDetectMs <= 1000);
  assert.ok(
    (await text('[data-alarm-status="ringing"]')).includes("Báo thức đang reo"),
  );
  report.notes.push(
    "audio state while ringing (headless): " +
      (await evaluate(
        `document.querySelector('[data-audio-blocked]')?'blocked':'ready'`,
      )),
  );
  await mainButton("Dừng chuông");
  await waitFor(`document.querySelector('#alarm-time')`);
  await armInTwoMinutes();
  await mainButton("Tắt báo thức");
  await jumpToAlarm(500);
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(
    await evaluate(`!!document.querySelector('[data-alarm-status="ringing"]')`),
    false,
  );
  const time = await armInTwoMinutes();
  await jumpToAlarm(5 * 60_000);
  await waitFor(`document.querySelector('[data-alarm-status="missed"]')`, 3000);
  assert.ok(
    (await text('[data-alarm-status="missed"]')).includes(
      "Đã bỏ lỡ báo thức " + time,
    ),
  );
  await mainButton("Đóng");
  await waitFor(`document.querySelector('#alarm-time')`);
  check(
    "US1/AC3/AC4/AC6/SC-001: preview, ring <=1s after due time + stop, disarm prevents ring, >60s late = missed (simulated clock)",
  );

  const blocker = await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.AudioContext=class{state='suspended';resume(){return new Promise(()=>{});}close(){return Promise.resolve();}}`,
  });
  await nav("/tools/stopwatch-alarm", "Bấm giờ và báo thức");
  await mainButton("Thử âm thanh");
  await waitFor(`document.querySelector('[data-audio-blocked]')`, 3000);
  await armInTwoMinutes();
  await jumpToAlarm(500);
  await waitFor(
    `document.querySelector('[data-alarm-status="ringing"]')`,
    3000,
  );
  assert.ok(await evaluate(`!!document.querySelector('[data-audio-blocked]')`));
  await mainButton("Dừng chuông");
  await send("Page.removeScriptToEvaluateOnNewDocument", {
    identifier: blocker.identifier,
  });
  check(
    "US1/AC5: blocked audio (stubbed suspended AudioContext) shows the message and still rings visually",
  );

  // US2 — calculator, keyboard and on-screen buttons
  await nav("/tools/calculator", "Máy tính");
  const cases = [
    ["2+3*4", "14"],
    ["(2+3)*4", "20"],
    ["-2*-3", "6"],
    ["0.1+0.2", "0.3"],
    ["424242+1", "424243"],
  ];
  for (const [expr, expected] of cases) {
    await evaluate(`document.querySelector('#calc-expression').focus()`);
    await press("Escape", "Escape", 27);
    await type(expr);
    await press("Enter", "Enter", 13);
    await waitFor(
      `document.querySelector('[data-calc-result] output')?.textContent===${q(expected)}`,
      5000,
    );
    await mainButton("Xóa toàn bộ");
    const names = {
      "+": "Cộng",
      "-": "Trừ",
      "*": "Nhân",
      "/": "Chia",
      ".": "Dấu chấm thập phân",
    };
    for (const ch of expr) await mainButton(names[ch] ?? ch);
    await mainButton("Tính");
    await waitFor(
      `document.querySelector('#calc-expression').value===${q(expr)}&&document.querySelector('[data-calc-result] output')?.textContent===${q(expected)}`,
      5000,
    );
  }
  await evaluate(`document.querySelector('#calc-expression').focus()`);
  await press("Escape", "Escape", 27);
  await type("5/0");
  await press("Enter", "Enter", 13);
  await waitFor(
    `document.querySelector('[data-calc-error]')?.textContent.includes('chia cho 0')`,
    5000,
  );
  const divError = await text("[data-calc-error]");
  await press("Escape", "Escape", 27);
  await type("(2+3");
  await press("Enter", "Enter", 13);
  await waitFor(
    `document.querySelector('[data-calc-error]')?.textContent.includes('ngoặc')`,
    5000,
  );
  const parenError = await text("[data-calc-error]");
  assert.notEqual(divError, parenError);
  assert.equal(
    await evaluate(`document.querySelector('#calc-expression').value`),
    "(2+3",
  );
  assert.equal(
    await evaluate(`!!document.querySelector('[data-calc-result] output')`),
    false,
  );
  await press("Backspace", "Backspace", 8);
  await waitFor(
    `document.querySelector('#calc-expression').value==='(2+'`,
    5000,
  );
  check(
    "US2/SC-002: 4 SRS expressions equal by keyboard and buttons, distinct divide/paren errors, expression kept, Backspace/Escape",
  );

  // US3/US4/US7 — quick in-page sanity (engines are unit tested)
  await nav("/tools/epoch", "Tra epoch");
  await input("#epoch-value", "1700000000");
  await waitFor(`document.querySelector('[data-epoch-unit="seconds"]')`);
  assert.ok(
    (await text('[data-epoch-unit="seconds"]')).includes(
      "2023-11-14T22:13:20.000Z",
    ),
  );
  await input("#epoch-value", "1.5");
  await waitFor(`document.querySelector('#epoch-value-error')`);
  assert.equal(
    await evaluate(`document.querySelectorAll('[data-epoch-unit]').length`),
    0,
  );
  await nav("/tools/date-calculator", "Tính ngày");
  await input("#date-start", "28/02/2024");
  await input("#date-end", "01/03/2024");
  await waitFor(
    `document.querySelector('[data-date-result]').textContent.includes('2 ngày')`,
  );
  await input("#date-end", "31/04/2026");
  await waitFor(`document.querySelector('#date-end-error')`);
  assert.equal(await text("[data-date-result]"), "");
  await nav("/tools/bmi", "BMI");
  await input("#bmi-weight", "65");
  await input("#bmi-height", "170");
  await waitFor(
    `document.querySelector('[data-bmi-result]').textContent.includes('22,5')`,
  );
  await input("#bmi-height", "0");
  await waitFor(`document.querySelector('#bmi-height-error')`);
  assert.equal(await text("[data-bmi-result]"), "");
  await input("#bmi-weight", "65.4242");
  check(
    "US3/US4/US7: epoch ISO + field error, date difference + invalid date clears result, BMI 22,5 + height 0 error",
  );

  // US5 — image to Base64
  await send("Browser.grantPermissions", {
    origin,
    permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
  });
  await nav("/tools/image-base64", "Ảnh sang Base64");
  assert.ok((await text("main")).includes("Tối đa 5 MB"));
  const samples = await evaluate(
    `(()=>{const c=document.createElement('canvas');c.width=4;c.height=3;const x=c.getContext('2d');x.fillStyle='#c0ffee';x.fillRect(0,0,4,3);return {png:c.toDataURL('image/png'),jpeg:c.toDataURL('image/jpeg'),webp:c.toDataURL('image/webp')};})()`,
  );
  const fixture = {};
  for (const [kind, url] of Object.entries(samples)) {
    fixture[kind] = resolve(out, "fixtures", "sample." + kind);
    await writeFile(
      fixture[kind],
      Buffer.from(url.slice(url.indexOf(",") + 1), "base64"),
    );
  }
  fixture.fake = resolve(out, "fixtures", "fake.png");
  await writeFile(
    fixture.fake,
    Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00\x00;", "latin1"),
  );
  await picker([fixture.png]);
  await waitFor(
    `document.querySelector('[data-image-mime]')?.textContent==='image/png'`,
  );
  const [base64, dataUrl] = await textareas();
  assert.ok(dataUrl.startsWith("data:image/png;base64,"));
  assert.equal(
    sha(Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64")),
    sha(await readFile(fixture.png)),
  );
  assert.equal(dataUrl, "data:image/png;base64," + base64);
  await mouseButton("Sao chép Data URL");
  await waitFor(
    `Array.from(document.querySelectorAll('app-copy-code [role=status]')).some(s=>s.textContent.includes('Đã sao chép'))`,
  );
  assert.equal(await evaluate("navigator.clipboard.readText()"), dataUrl);
  await mouseButton("Sao chép Base64");
  await waitFor(
    `document.querySelector('app-copy-code [role=status]').textContent.includes('Đã sao chép')`,
  );
  assert.equal(await evaluate("navigator.clipboard.readText()"), base64);
  for (const kind of ["jpeg", "webp"]) {
    await picker([fixture[kind]]);
    await waitFor(
      `document.querySelector('[data-image-mime]')?.textContent==='image/${kind}'`,
    );
  }
  await picker([fixture.fake]);
  await waitFor(`document.querySelector('app-error-message')`);
  assert.equal(await text("[data-image-mime]"), "image/webp");
  await evaluate(
    `(()=>{const t=new DataTransfer();for(const n of ['a.png','b.png'])t.items.add(new File([new Uint8Array([137,80,78,71,13,10,26,10])],n,{type:'image/png'}));document.querySelector('.drop-zone').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:t}));})()`,
  );
  await waitFor(
    `document.querySelector('app-error-message')?.textContent.includes('một ảnh')`,
  );
  assert.equal(await text("[data-image-mime]"), "image/webp");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 360,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
  assert.ok(await noOverflow(), "image result overflow 360");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
  check(
    "US5/SC-005: PNG data URL SHA-256 equals file, separate copies, JPEG/WebP MIME, renamed GIF and 2-file drop rejected keeping result, 360px",
  );

  // US6 — address generator
  await nav("/tools/address-generator", "Sinh địa chỉ mẫu");
  for (const kind of ["mac", "ipv6"]) {
    await evaluate(
      `document.querySelector('input[name="address-kind"][value="${kind}"]').click()`,
    );
    await input("#address-count", "100");
    await mainButton("Sinh địa chỉ");
    await waitFor(
      `document.querySelector('[data-address-count]')?.textContent.trim().startsWith('100')&&document.querySelector('[data-address-count]').textContent.includes(${q(kind === "mac" ? "MAC" : "IPv6")})`,
    );
    const lines = (await textareas())[0].split("\n");
    assert.equal(lines.length, 100);
    assert.equal(new Set(lines).size, 100);
    for (const a of lines) {
      if (kind === "mac") {
        assert.match(a, /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/);
        assert.equal(parseInt(a.slice(0, 2), 16) & 3, 2);
      } else {
        assert.equal(new URL(`http://[${a}]/`).hostname, `[${a}]`);
        assert.ok(a.startsWith("2001:db8:"));
      }
    }
  }
  const batch = (await textareas())[0];
  await mouseButton("Sao chép Danh sách địa chỉ");
  await waitFor(
    `document.querySelector('app-copy-code [role=status]').textContent.includes('Đã sao chép')`,
  );
  // Windows' clipboard reports line breaks as CRLF; the page writes LF.
  assert.equal(
    (await evaluate("navigator.clipboard.readText()")).replace(/\r\n/g, "\n"),
    batch,
  );
  for (const bad of ["0", "2.5", "101"]) {
    await input("#address-count", bad);
    await mainButton("Sinh địa chỉ");
    await waitFor(`document.querySelector('#address-count-error')`);
    assert.equal((await textareas()).length, 0);
  }
  check(
    "US6/SC-006: 100 unique LAA unicast MAC and 100 RFC 5952 IPv6 in 2001:db8::/32, copy all, bad counts clear it",
  );

  assert.deepEqual(browser.exceptions, []);
  const external = browser.requests.filter(
    (u) => /^https?:/.test(u) && new URL(u).origin !== new URL(origin).origin,
  );
  assert.deepEqual(external, []);
  assert.deepEqual(
    browser.requests.filter(
      (u) => u.includes("/api/") && !u.endsWith("/api/auth/me"),
    ),
    [],
    "Local tools only check the session (FR-01-A05)",
  );
  // data: URLs (image preview) are read locally by the browser, not sent; only network schemes count.
  const network = browser.requests.filter((u) => /^(https?|wss?):/.test(u));
  const leaks = SENTINELS.filter(
    (s) =>
      network.some((u) => u.includes(s)) ||
      JSON.stringify(browser.logs).includes(s),
  );
  assert.deepEqual(leaks, []);
  check(
    "FR-COM-04/SC-008: no runtime exceptions, no external/API requests, no sentinel input in request URLs or console",
  );
  await writeFile(
    resolve(out, "utilities-browser.json"),
    JSON.stringify(report, null, 2),
  );
} catch (error) {
  console.log(
    "Failure diagnostics",
    await evaluate(
      `({path:location.pathname,title:document.querySelector('h1')?.textContent,dialog:document.querySelector('app-confirmation-dialog')?.textContent,calc:document.querySelector('#calc-expression')?.value,main:document.querySelector('main')?.textContent.slice(0,400)})`,
    ).catch(() => null),
  );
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
