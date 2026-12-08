import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../test-fixtures/svg-library');
const entries = [];
const wrap = (body) => '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">' + body + '</svg>';
async function fixture(relativePath, content, expected, errorCode) {
  const destination = resolve(root, relativePath);
  if (!destination.startsWith(root + '/'.replace('/', process.platform === 'win32' ? '\\' : '/'))) throw new Error('Fixture path escaped root');
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, content);
  entries.push({ path: relativePath, name: relativePath.split('/').at(-1), sizeBytes: Buffer.byteLength(content), expected, ...(errorCode ? { errorCode } : {}) });
}
for (let index = 0; index < 500; index++) {
  const color = '#' + ((index * 7919 + 0x224466) % 0xffffff).toString(16).padStart(6, '0');
  const body = index % 5 === 0
    ? '<defs><linearGradient id="paint"><stop offset="0" stop-color="' + color + '"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs><path fill="url(#paint)" d="M4 4H44V44H4Z"/>'
    : index % 7 === 0
      ? '<defs><path id="shape" d="M4 4H44V44H4Z"/></defs><use href="#shape" fill="' + color + '"/><path fill="#ffffff" d="M10 10H20V20H10Z"/>'
      : '<g transform="translate(2 2)"><path fill="' + color + '" d="M0 0H40V40H0Z"/><path fill="#ffffff" d="M10 10H20V20H10Z"/></g>';
  const svg = wrap(body);
  const padding = 10240 - Buffer.byteLength(svg) - 7;
  const padded = svg.replace('</svg>', '<!--' + 'x'.repeat(padding) + '--></svg>');
  const relativePath = index === 37 ? 'duplicate-a/arrow.svg' : index === 463 ? 'duplicate-b/arrow.svg' : 'valid/icon-' + String(index).padStart(3, '0') + '.svg';
  await fixture(relativePath, padded, 'saved');
}
await fixture('invalid/broken.svg', '<svg><path></svg>', 'failed', 'invalid-svg');
const cases = [
  ['script', wrap('<script>window.__svgExecuted=true</script>'), 'unsafe-svg'],
  ['event', wrap('<path onload="window.__svgExecuted=true" d="M0 0H1"/>'), 'unsafe-svg'],
  ['external-use', wrap('<use href="https://svg-safety.invalid/icon.svg#p"/>'), 'unsafe-svg'],
  ['css-external', wrap('<style>.x{fill:url(https://svg-safety.invalid/a)}</style><path class="x" d="M0 0H1"/>'), 'unsafe-svg'],
  ['css-escaped', wrap('<style>.x{fill:u\\72l(https://svg-safety.invalid/a)}</style>'), 'unsafe-svg'],
  ['doctype', '<!DOCTYPE svg [<!ENTITY x SYSTEM "https://svg-safety.invalid/a">]>' + wrap('<text>&x;</text>'), 'unsafe-svg'],
  ['foreign', wrap('<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>'), 'unsafe-svg'],
  ['xml-base', wrap('<g xml:base="https://svg-safety.invalid/"><use href="#a"/></g>'), 'unsafe-svg'],
  ['animation', wrap('<animate attributeName="fill" dur="1s"/>'), 'unsafe-svg'],
  ['css-transform', wrap('<path style="transform:translate(1px)" d="M0 0H10"/>'), 'unsupported-svg'],
  ['embedded-png', wrap('<image href="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII="/>'), 'unsupported-svg'],
  ['unsupported-with-script', wrap('<image href="data:image/png;base64,AA=="/><script>alert(1)</script>'), 'unsafe-svg'],
  ['css-variable', wrap('<path style="fill:var(--paint)" d="M0 0H1"/>'), 'unsupported-svg'],
  ['cycle', wrap('<defs><g id="a"><use href="#a"/></g></defs><use href="#a"/>'), 'unsafe-svg'],
];
for (const [name, content, error] of cases) await fixture('security/' + name + '.svg', content, 'failed', error);
await writeFile(resolve(root, 'manifest.json'), JSON.stringify({ seed: 7919, validCount: 500, averageSizeBytes: 10240, entries }, null, 2) + '\n');
console.log('Generated deterministic FR-06 fixtures: 500 valid (10240 bytes each), broken.svg and security/unsupported corpus.');
