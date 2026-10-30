import { createServer } from 'node:http';
import { context } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configPage } from './preview-config.mjs';
import { loadingMarkup } from '../src/loading.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, '.qa', 'preview');
await mkdir(output, { recursive: true });
const buildContext = await context({ absWorkingDir: root, entryPoints: { app: 'preview/entry.mjs', config: 'preview/config-entry.mjs' }, bundle: true, outdir: output, format: 'esm', target: 'es2022', sourcemap: true, logLevel: 'warning' });
await buildContext.watch();
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Whale Network · Xboard 主题预览</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/app.css"></head><body><div id="app">${loadingMarkup({ full: true, brand: 'Whale Network' })}</div><div id="toast" role="status" aria-live="polite"></div><div id="modal-root"></div><script type="module" src="/app.js"></script></body></html>`;
const routes = { '/app.js': join(output, 'app.js'), '/app.js.map': join(output, 'app.js.map'), '/config.js': join(output, 'config.js'), '/app.css': join(root, 'src', 'styles.css'), '/favicon.svg': join(root, 'theme', 'assets', 'favicon.svg') };
const server = createServer(async (req, res) => {
  try { const path = new URL(req.url, 'http://localhost').pathname; res.setHeader('Cache-Control', 'no-store');
    if (path === '/' || path === '/index.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(html); }
    if (path === '/loading.html') { const dark = new URL(req.url, 'http://localhost').searchParams.get('theme') === 'dark'; res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(html.replace('<html lang="zh-CN">', `<html lang="zh-CN" data-theme="${dark ? 'dark' : 'light'}">`).replace('<script type="module" src="/app.js"></script>', '')); }
    if (path === '/config.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(configPage()); }
    if (!routes[path]) { res.writeHead(404); return res.end('Not Found'); }
    const body = path === '/app.css' ? (await Promise.all(['styles.css', 'design.css', 'landing.css', 'loading.css'].map(file => readFile(join(root, 'src', file), 'utf8')))).join('\n') : await readFile(routes[path]); res.setHeader('Content-Type', { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.map': 'application/json' }[extname(path)]); res.end(body);
  } catch { res.writeHead(500); res.end('Preview failed'); }
});
const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}\n本地预览使用示例数据；主题后台配置预览：http://127.0.0.1:${port}/config.html`));
async function stop() { server.close(); await buildContext.dispose(); process.exit(0); }
process.on('SIGINT', stop); process.on('SIGTERM', stop);
