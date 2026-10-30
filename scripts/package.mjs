import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { deflateRawSync } from 'node:zlib';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
// Small, standards-compliant ZIP writer using Node's built-in zlib. No shell or
// PowerShell execution-policy changes are required for packaging on Windows.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'dist', 'MESL');
const files = [];
async function walk(dir) { for (const item of await readdir(dir, { withFileTypes: true })) { const path = join(dir, item.name); if (item.isDirectory()) await walk(path); else if (item.isFile()) files.push(path); } }
const metadata = JSON.parse(await readFile(join(source, 'config.json'), 'utf8'));
if (!/^\d+\.\d+\.\d+$/.test(metadata.version)) throw new Error('Invalid theme version');
await readFile(join(source, 'dashboard.blade.php'));
await walk(source); files.sort();
const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
function crc32(buffer) { let crc = 0xffffffff; for (const byte of buffer) crc = crcTable[(crc ^ byte) & 255] ^ crc >>> 8; return (crc ^ 0xffffffff) >>> 0; }
const localParts = [], centralParts = [];
let offset = 0, centralSize = 0;
for (const file of files) {
  const filename = Buffer.from(`MESL/${relative(source, file).replaceAll('\\', '/')}`, 'utf8');
  const raw = await readFile(file), compressed = deflateRawSync(raw), crc = crc32(raw);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8); local.writeUInt16LE(0x21, 12);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(filename.length, 26);
  localParts.push(local, filename, compressed);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10); central.writeUInt16LE(0x21, 14);
  central.writeUInt32LE(crc, 16); central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(filename.length, 28); central.writeUInt32LE(offset, 42);
  centralParts.push(central, filename); centralSize += central.length + filename.length;
  offset += local.length + filename.length + compressed.length;
}
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(offset, 16);
const release = join(root, 'release'); await mkdir(release, { recursive: true });
const archive = join(release, `Whale-Network-Xboard-v${metadata.version}.zip`);
await writeFile(archive, Buffer.concat([...localParts, ...centralParts, end]));
console.log(`安装包已生成：${archive}（${files.length} 个文件）`);
