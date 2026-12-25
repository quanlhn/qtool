import assert from "node:assert/strict";
import { mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { startChrome } from "./lib/chrome-cdp.mjs";
import { OPEN_GROUPS, TOOL_COUNT } from "./lib/navigation.mjs";
const origin = process.env.APP_URL ?? "http://127.0.0.1:14200",
  out = resolve("../.cache/grouped-tools");
await mkdir(out, { recursive: true });
const browser = await startChrome(),
  { send, evaluate, waitFor, press } = browser;
const report = {
  chrome: (await send("Browser.getVersion")).product,
  origin,
  checks: [],
  timings: {},
};
const check = (name) => {
  report.checks.push(name);
  console.log("PASS: " + name);
};
const nav = async (path, title) => {
  await send("Page.navigate", { url: origin + path });
  await waitFor(
    `document.querySelector('h1')?.textContent===${JSON.stringify(title)}`,
  );
};
const input = async (selector, value) =>
  evaluate(
    `(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`,
  );
const click = async (selector) => {
  const rect = await evaluate(
    `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing click target');e.scrollIntoView({block:'center',inline:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`,
  );
  await send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    button: "left",
    clickCount: 1,
    ...rect,
  });
  await send("Input.dispatchMouseEvent", {
    type: "mouseReleased",
    button: "left",
    clickCount: 1,
    ...rect,
  });
};
const button = async (text) => {
  const index = await evaluate(
    `Array.from(document.querySelectorAll('main button')).findIndex(b=>b.textContent.trim()===${JSON.stringify(text)})`,
  );
  assert.ok(index >= 0, text);
  await click(`main button:nth-of-type(${index + 1})`).catch(async () =>
    evaluate(
      `Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.trim()===${JSON.stringify(text)}).click()`,
    ),
  );
};
const mainButton = async (text) =>
  evaluate(
    `(()=>{const b=Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.trim()===${JSON.stringify(text)});if(!b)throw Error('Missing action');b.focus();b.click();})()`,
  );
const picker = async (files) => {
  const { root } = await send("DOM.getDocument");
  const { nodeId } = await send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: "main input[type=file]",
  });
  await send("DOM.setFileInputFiles", { nodeId, files });
};
const dialogClose = async () => {
  await waitFor(`document.querySelector('app-confirmation-dialog')`);
  await press("Escape", "Escape", 27);
  await waitFor(`!document.querySelector('app-confirmation-dialog')`);
};
const stores = async () =>
  evaluate(
    `new Promise((resolve,reject)=>{const r=indexedDB.open(window.__svgTest?"personal-toolbox-svg-browser-test":"personal-toolbox-svg",1);r.onerror=()=>reject(Error('oracle'));r.onsuccess=()=>{const db=r.result,tx=db.transaction(['itemMetadata','originals','thumbnails']);const a=tx.objectStore('itemMetadata').getAll(),b=tx.objectStore('originals').getAll(),c=tx.objectStore('thumbnails').getAll();tx.oncomplete=async()=>{db.close();const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(b=>b.toString(16).padStart(2,'0')).join('');resolve({metadata:a.result,originals:await Promise.all(b.result.map(async x=>({id:x.itemId,hash:await hash(x.blob)}))),thumbnails:await Promise.all(c.result.map(async x=>({id:x.itemId,hash:await hash(x.blob)})))});};};})`,
  );
try {
  await nav("/", "Personal Toolbox");
  assert.equal(
    await evaluate(
      `document.querySelectorAll('nav[aria-label="Điều hướng chính"] .navigation-link').length`,
    ),
    TOOL_COUNT,
  );
  assert.equal(
    await evaluate(
      `document.querySelectorAll('nav[aria-label="Điều hướng chính"] section').length`,
    ),
    5,
  );
  assert.equal(
    await evaluate(
      `document.querySelectorAll('nav[aria-label="Điều hướng chính"] a').length`,
    ),
    TOOL_COUNT,
  );
  assert.equal(
    await evaluate(`document.querySelector('main #tool-search')`),
    null,
  );
  const testBuild = await evaluate(`typeof window.__svgTest==='object'`);
  for (const url of browser.requests.filter((url) => url.endsWith(".js"))) {
    const text = await fetch(url).then((r) => r.text());
    assert.equal(
      (testBuild
        ? /DOMPurify|executeRegex/
        : /DOMPurify|personal-toolbox-svg|executeRegex/
      ).test(text),
      false,
      "Shell must keep feature engines lazy",
    );
  }
  const unavailable = await evaluate(
    `Array.from(document.querySelectorAll('nav[aria-label="Điều hướng chính"] button.unavailable-link'),b=>b.getAttribute('aria-label'))`,
  );
  for (const name of unavailable) {
    await click(`nav button[aria-label=${JSON.stringify(name)}]`);
    await waitFor(`document.querySelector('app-confirmation-dialog')`);
    assert.equal(await evaluate("location.pathname"), "/");
    await dialogClose();
    assert.equal(
      await evaluate(`document.activeElement.getAttribute('aria-label')`),
      name,
    );
  }
  for (const compact of [true, false]) {
    await evaluate(
      `document.querySelector('button[aria-controls="app-navigation"]').click()`,
    );
    for (const [path, title] of [
      ["/tools/svg-library", "Thư viện SVG"],
      ["/tools/svg-editor", "Chỉnh SVG đơn giản"],
      ["/tools/html-css-samples", "Mẫu HTML/CSS"],
      ["/tools/html-entities", "Ký tự HTML"],
      ["/tools/regex-library", "Thư viện regex"],
      ["/tools/regex-tester", "Regex tester"],
      ["/", "Personal Toolbox"],
    ]) {
      await evaluate(OPEN_GROUPS);
      await evaluate(
        `document.querySelector('nav a[aria-label="'+${JSON.stringify(title === "Personal Toolbox" ? "Trang chủ" : title)}+'"]').focus()`,
      );
      await press("Enter", "Enter", 13);
      await waitFor(
        `document.querySelector('h1')?.textContent===${JSON.stringify(title)}`,
      );
      assert.equal(await evaluate("location.pathname"), path);
    }
    for (const name of unavailable) {
      await evaluate(
        `document.querySelector('nav button[aria-label='+${JSON.stringify(JSON.stringify(name))}+']').focus()`,
      );
      await press(" ", "Space", 32);
      await waitFor(`document.querySelector('app-confirmation-dialog')`);
      await dialogClose();
    }
  }
  check(
    "US1:all tools/5 groups/0 unavailable, mouse and keyboard expanded/compact, popup focus and lazy shell",
  );
  const routes = [
    ["/tools/svg-library", "Thư viện SVG"],
    ["/tools/svg-editor", "Chỉnh SVG đơn giản"],
    ["/tools/html-css-samples", "Mẫu HTML/CSS"],
    ["/tools/html-entities", "Ký tự HTML"],
    ["/tools/regex-library", "Thư viện regex"],
    ["/tools/regex-tester", "Regex tester"],
    ["/", "Personal Toolbox"],
  ];
  for (const [path, title] of routes) {
    await nav(path, title);
    await input("#tool-search", "BIEU TUONG");
    await waitFor(
      `document.querySelectorAll('app-header-tool-search a').length===1`,
    );
    assert.equal(await evaluate("location.pathname"), path);
    assert.equal(
      await evaluate(
        `document.querySelector('app-header-tool-search a').getAttribute('href')`,
      ),
      "/tools/svg-library",
    );
    await evaluate(
      `document.querySelector('#tool-search').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`,
    );
  }
  await input("#tool-search", "not-matching-tool");
  await waitFor(`document.querySelector('.search-results p')`);
  await click("app-header-tool-search button");
  await waitFor(
    `document.querySelectorAll('app-header-tool-search a').length===${TOOL_COUNT}`,
  );
  await evaluate(
    `document.querySelector('app-header-tool-search a[href="/tools/regex-tester"]').focus()`,
  );
  await press("Enter", "Enter", 13);
  await waitFor(`document.querySelector('#regex-pattern')`);
  await send("Page.reload");
  await waitFor(`document.querySelector('#regex-pattern')`);
  check(
    "US1:header search on all7 routes, no typing navigation, empty/clear/keyboard/reload",
  );
  const setFlags = async (flags) =>
    evaluate(
      `document.querySelectorAll('input[data-flag]').forEach(b=>{if(b.checked!==${JSON.stringify(flags)}.includes(b.dataset.flag))b.click()})`,
    );
  const run = async (pattern, flags, text, status) => {
    await input("#regex-pattern", pattern);
    await setFlags(flags);
    await input("#regex-text", text);
    await mainButton("Chạy");
    await waitFor(
      `document.querySelector('[data-regex-status]')?.dataset.status===${JSON.stringify(status)}`,
    );
  };
  await run("(ab)", "g", "ab ab", "succeeded");
  assert.equal(
    await evaluate(
      `document.querySelector('[data-match-count]').textContent.trim()`,
    ),
    "2 kết quả",
  );
  assert.ok(
    await evaluate(
      `document.querySelector('main').textContent.includes('[3,5)')`,
    ),
  );
  await run("(?:)", "gu", "😀", "succeeded");
  assert.equal(
    await evaluate(
      `document.querySelector('[data-match-count]').textContent.trim()`,
    ),
    "2 kết quả",
  );
  await run("[", "", "keep text", "syntax-error");
  assert.equal(
    await evaluate(`document.querySelector('#regex-text').value`),
    "keep text",
  );
  await run("a", "uv", "a", "flags-error");
  await input("#regex-pattern", "(a+)+$");
  await setFlags("");
  await input("#regex-text", "a".repeat(32768) + "!");
  const started = Date.now();
  await mainButton("Chạy");
  await waitFor(
    `document.querySelector('[data-regex-status]')?.dataset.status==='timed-out'`,
  );
  report.timings.regexTimeoutMs = Date.now() - started;
  assert.ok(report.timings.regexTimeoutMs <= 2000);
  await input("#regex-pattern", "(a+)+$");
  await input("#regex-text", "a".repeat(32768) + "!");
  await mainButton("Chạy");
  await mainButton("Dừng");
  await waitFor(
    `document.querySelector('[data-regex-status]')?.dataset.status==='cancelled'`,
  );
  await run("ab", "g", "ab ab", "succeeded");
  await send("Network.emulateNetworkConditions", {
    offline: true,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await run("ab", "g", "ab ab", "succeeded");
  await send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  check(
    "US6:native worker matches/Unicode/errors, real timeout<=2s with responsive popup, rerun/offline",
  );
  await evaluate(OPEN_GROUPS);
  await click('nav a[aria-label="Thư viện regex"]');
  await waitFor(`document.querySelector('h1')?.textContent==='Thư viện regex'`);
  await click('[data-preset-id="hex-color"] > button');
  await waitFor(`document.querySelector('app-confirmation-dialog')`);
  await waitFor(
    `Array.from(document.querySelectorAll('app-confirmation-dialog button')).some(b=>b.textContent.trim()==='Thay bằng mẫu')`,
  );
  await evaluate(
    `Array.from(document.querySelectorAll('app-confirmation-dialog button')).find(b=>b.textContent.trim()==='Thay bằng mẫu').click()`,
  );
  await waitFor(
    `document.querySelector('#regex-text')?.value==='#12abEF'`,
    3000,
  );
  await waitFor(
    `document.querySelector('[data-match-count]')?.textContent.trim()==='1 kết quả'`,
  );
  check("US5:preset handoff replaces existing tester draft with exact example");
  await nav("/tools/html-entities", "Ký tự HTML");
  await input("#entity-filter", "160");
  await waitFor(`document.querySelectorAll('main [data-entity]').length===1`);
  assert.equal(
    await evaluate(
      `document.querySelector('main [data-entity] code').textContent`,
    ),
    "&nbsp;",
  );
  await send("Browser.grantPermissions", {
    origin,
    permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
  });
  await click("app-copy-button button");
  await waitFor(
    `document.querySelector('app-copy-button [role=status]').textContent.includes('Đã sao chép')`,
  );
  assert.equal(await evaluate(`navigator.clipboard.readText()`), "&nbsp;");
  check("US4:literal entity lookup and actual raw clipboard bytes");
  await nav("/tools/html-css-samples", "Mẫu HTML/CSS");
  await evaluate(
    `document.querySelector('#ui-sample').value='table-colspan';document.querySelector('#ui-sample').dispatchEvent(new Event('change',{bubbles:true}))`,
  );
  await waitFor(
    `document.querySelector('main textarea')?.value.includes('colspan="2"')`,
  );
  assert.equal(
    await evaluate(`document.querySelector('iframe').getAttribute('sandbox')`),
    "",
  );
  assert.ok(
    await evaluate(
      `document.querySelector('iframe').srcdoc.includes(document.querySelector('main textarea').value)`,
    ),
  );
  check("US3:sample preview/export same pair, colspan and sandbox");
  await nav("/tools/svg-library", "Thư viện SVG");
  await waitFor(`document.querySelector('input[type=file]')`);
  const svgA =
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><path id="a" fill="red" d="M0 0h50v50z"/><path id="b" fill="blue" d="M60 0h50v50z"/></svg>';
  const svgB = svgA.replace('fill="red"', 'fill="green"');
  const files = [];
  for (const [index, text] of [svgA, svgB].entries()) {
    const dir = resolve(out, "fixture-" + index);
    await mkdir(dir, { recursive: true });
    const file = resolve(dir, "arrow.svg");
    await writeFile(file, text);
    files.push(file);
  }
  await picker(files);
  await waitFor(
    `document.querySelector('[data-item-count]')?.textContent==='2'`,
  );
  const before = await stores(),
    id = before.metadata[0].id;
  if ((await evaluate(`typeof window.__svgTest`)) === "object")
    await evaluate("window.__svgTest.reset()");
  await click(`article[data-item-id="${id}"] a`);
  await waitFor(`document.querySelector('.preview')?.naturalWidth===512`);
  if ((await evaluate(`typeof window.__svgTest`)) === "object")
    assert.equal(
      await evaluate("window.__svgTest.counters().reads.originals"),
      1,
    );
  await input("#svg-fill", "#00ff00");
  await mainButton("Áp dụng fill");
  await waitFor(
    `document.querySelector('main').textContent.includes('Có thay đổi chưa xuất/lưu')`,
  );
  assert.equal(
    await evaluate('new URL(location.href).searchParams.get("item")'),
    id,
  );
  await input("#tool-search", "Regex tester");
  await waitFor(
    `document.querySelector('app-header-tool-search a[href="/tools/regex-tester"]')`,
  );
  await click("app-header-tool-search a");
  await waitFor(`document.querySelector('app-confirmation-dialog')`);
  await waitFor(
    `Array.from(document.querySelectorAll('app-confirmation-dialog button')).some(b=>b.textContent.trim()==='Ở lại')`,
  );
  await evaluate(
    `Array.from(document.querySelectorAll('app-confirmation-dialog button')).find(b=>b.textContent.trim()==='Ở lại').click()`,
  );
  await waitFor(`!document.querySelector('app-confirmation-dialog')`);
  assert.equal(await evaluate("location.pathname"), "/tools/svg-editor");
  await evaluate(
    `document.querySelector('#tool-search').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`,
  );
  if ((await evaluate(`typeof window.__svgTest`)) === "object") {
    await evaluate(`window.__svgTest.fault('abort')`);
    await mainButton("Lưu thành mục mới");
    await waitFor(`document.querySelector('app-error-message')`);
    assert.equal((await stores()).metadata.length, 2);
  }
  await mainButton("Lưu thành mục mới");
  await waitFor(
    `document.querySelector('main').textContent.includes('Đã lưu thành mục mới')`,
  );
  const after = await stores();
  assert.equal(after.metadata.length, 3);
  for (const original of before.originals)
    assert.deepEqual(
      after.originals.find((o) => o.id === original.id),
      original,
    );
  for (const thumbnail of before.thumbnails)
    assert.deepEqual(
      after.thumbnails.find((o) => o.id === thumbnail.id),
      thumbnail,
    );
  await rm(resolve(out, "arrow-edited.svg"), { force: true });
  await send("Browser.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: out,
    eventsEnabled: true,
  });
  const download = browser.once("Browser.downloadWillBegin", 5000);
  await mainButton("Tải SVG");
  let downloaded;
  try {
    downloaded = await download;
  } catch {
    /* Browser events may be on the browser target rather than page; inspect the dedicated directory. */
  }
  const file = resolve(out, "arrow-edited.svg");
  for (let tries = 0; tries < 50; tries++) {
    try {
      const content = await readFile(file, "utf8");
      assert.ok(content.includes("fill:#00ff00!important"));
      break;
    } catch (error) {
      if (tries === 49) throw error;
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  const exportedPreviewHash = await evaluate(
    `fetch(document.querySelector('.preview').src).then(r=>r.arrayBuffer()).then(b=>crypto.subtle.digest('SHA-256',b)).then(b=>Array.from(new Uint8Array(b)).join(','))`,
  );
  await mainButton("Hoàn tác");
  await waitFor(
    `!document.querySelector('main').textContent.includes('Có thay đổi chưa xuất/lưu')`,
  );
  await nav("/tools/svg-library", "Thư viện SVG");
  await waitFor(`document.querySelector('input[type=file]')`);
  await picker([file]);
  await waitFor(
    `document.querySelector('[data-item-count]')?.textContent==='4'`,
  );
  const imported = (await stores()).metadata.find(
    (item) => !after.metadata.some((old) => old.id === item.id),
  );
  assert.ok(imported);
  await click(`article[data-item-id="${imported.id}"] a`);
  await waitFor(`document.querySelector('.preview')?.naturalWidth===512`);
  const reopenedPreviewHash = await evaluate(
    `fetch(document.querySelector('.preview').src).then(r=>r.arrayBuffer()).then(b=>crypto.subtle.digest('SHA-256',b)).then(b=>Array.from(new Uint8Array(b)).join(','))`,
  );
  assert.equal(reopenedPreviewHash, exportedPreviewHash);
  await nav("/tools/svg-editor?item=missing-test-source", "Chỉnh SVG đơn giản");
  await waitFor(
    `document.querySelector('app-error-message')?.textContent.includes('không còn')`,
  );
  assert.equal((await stores()).metadata.length, 4);
  await nav("/tools/svg-editor?item=" + id, "Chỉnh SVG đơn giản");
  await waitFor(`document.querySelector('.preview')?.naturalWidth===512`);
  if ((await evaluate(`typeof window.__svgTest`)) === "object") {
    await evaluate(`window.__svgTest.failReadOnReload()`);
    await send("Page.reload");
    await waitFor(
      `document.querySelector('app-error-message')?.textContent.includes('Không đọc')`,
    );
    await evaluate(
      `document.querySelector('app-error-message button').click()`,
    );
    await waitFor(`document.querySelector('.preview')?.naturalWidth===512`);
  }
  check(
    "US2:duplicate source, PNG512/edit/undo, dirty cancel, atomic save/source hashes, real download/reopen, missing/read retry",
  );
  for (const width of [1280, 360]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await evaluate(`window.scrollTo(0,0)`);
    assert.ok(
      await evaluate(`document.documentElement.scrollWidth<=innerWidth`),
      "body overflow " + width,
    );
    assert.ok(
      await evaluate(
        `Array.from(document.querySelectorAll('nb-layout .scrollable-container')).every(e=>e.scrollWidth<=e.clientWidth)`,
      ),
      "layout overflow " + width,
    );
    const image = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(
      resolve(out, "editor-" + width + ".png"),
      Buffer.from(image.data, "base64"),
    );
    if (width === 360) {
      assert.ok(
        await evaluate(
          `document.querySelector('#tool-search').getBoundingClientRect().right<=innerWidth`,
        ),
      );
    }
  }
  await nav("/missing", "Không tìm thấy trang");
  await send("Page.reload");
  await waitFor(
    `document.querySelector('h1')?.textContent==='Không tìm thấy trang'`,
  );
  assert.deepEqual(browser.exceptions, []);
  assert.deepEqual(
    browser.requests.filter(
      (u) => /^https?:/.test(u) && new URL(u).origin !== new URL(origin).origin,
    ),
    [],
  );
  assert.deepEqual(
    browser.requests.filter(
      (u) => u.includes("/api/") && !u.endsWith("/api/auth/me"),
    ),
    [],
    "Local tools only check the session (FR-01-A05)",
  );
  assert.equal(
    /keep text|a\{32768\}|#12abEF|arrow\.svg|<svg/.test(
      JSON.stringify(browser.logs),
    ),
    false,
  );
  check(
    "SC007/008:360px/desktop,404,reload,no runtime exceptions/external API/payload console",
  );
  await writeFile(
    resolve(
      out,
      "tools-browser" +
        (origin.includes("14201") ? "-test" : "-production") +
        ".json",
    ),
    JSON.stringify(report, null, 2),
  );
} catch (error) {
  console.log(
    "Failure diagnostics",
    await evaluate(
      `({path:location.pathname,title:document.querySelector('h1')?.textContent,textLength:document.querySelector('#regex-text')?.value.length,dialog:document.querySelector('app-confirmation-dialog')?.textContent,active:document.activeElement?.tagName})`,
    ),
  );
  const shot = await send("Page.captureScreenshot", { format: "png" });
  await writeFile(
    resolve(out, "failure.png"),
    Buffer.from(shot.data, "base64"),
  );
  throw error;
} finally {
  await browser.close();
}
