import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const project = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const theme = JSON.parse(await readFile(join(root, 'ez-theme-r', 'package.json'), 'utf8'));
assert.equal(project.version, theme.version, 'Project and theme versions differ');

const filename = `Whale-Network-Xboard-v${project.version}.zip`;
const archive = await readFile(join(root, 'release', filename));
const entries = new Map();
let offset = 0;
while (archive.readUInt32LE(offset) === 0x04034b50) {
  const flags = archive.readUInt16LE(offset + 6);
  const method = archive.readUInt16LE(offset + 8);
  const compressedSize = archive.readUInt32LE(offset + 18);
  const size = archive.readUInt32LE(offset + 22);
  const nameLength = archive.readUInt16LE(offset + 26);
  const extraLength = archive.readUInt16LE(offset + 28);
  assert.equal(flags & 0x8, 0, 'ZIP data descriptors are unsupported by this verifier');
  assert.equal(method, 8, 'ZIP entry must use DEFLATE');
  const name = archive.subarray(offset + 30, offset + 30 + nameLength).toString('utf8');
  assert.ok(name.startsWith('Whale-Network/') && !name.includes('..') && !name.includes('\\'), `Unsafe ZIP path: ${name}`);
  assert.ok(!entries.has(name), `Duplicate ZIP entry: ${name}`);
  const dataStart = offset + 30 + nameLength + extraLength;
  const dataEnd = dataStart + compressedSize;
  assert.ok(dataEnd <= archive.length, `Truncated ZIP entry: ${name}`);
  const data = inflateRawSync(archive.subarray(dataStart, dataEnd));
  assert.equal(data.length, size, `Unexpected ZIP entry size: ${name}`);
  entries.set(name, data);
  offset = dataEnd;
}
assert.equal(archive.readUInt32LE(offset), 0x02014b50, 'ZIP central directory is missing');
assert.ok(entries.size > 0, 'ZIP is empty');
for (const name of ['config.json', 'dashboard.blade.php', 'README.WHALE.md', 'licenses/liquid-glass.txt', 'licenses/liquid-glass-notices.md', 'licenses/react.txt', 'licenses/react-dom.txt', 'licenses/scheduler.txt', 'licenses/tabler-icons.txt']) {
  assert.ok(entries.has(`Whale-Network/${name}`), `ZIP is missing ${name}`);
}
const assets = [...entries].filter(([name]) => name.startsWith('Whale-Network/static/'));
assert.ok(assets.some(([name, data]) => name.endsWith('.js') && data.includes('data-lg-refract')), 'ZIP is missing the Liquid Glass refraction runtime');
assert.ok(assets.some(([name, data]) => name.endsWith('.css') && data.includes('.lg-card.lg-glass')), 'ZIP is missing the Liquid Glass component stylesheet');
const metadata = JSON.parse(entries.get('Whale-Network/config.json').toString('utf8'));
assert.equal(metadata.name, 'Whale-Network');
assert.equal(metadata.version, project.version);

const hash = createHash('sha256').update(archive).digest('hex');
await writeFile(join(root, 'release', 'SHA256SUMS.txt'), `${hash}  ${filename}\n`);
console.log(`安装包验证通过：${filename}（${entries.size} 个文件，SHA-256 ${hash}）`);
