const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } = require('node:fs');
const { join, resolve, relative } = require('node:path');
const { deflateRawSync } = require('node:zlib');
const { themeName, version, publicPath, archiveName } = require('../theme-release.cjs');
const root=resolve(__dirname,'..');
if (JSON.parse(readFileSync(join(root,'../package.json'),'utf8')).version !== version) throw new Error('Project and theme release versions must match');
const build=spawnSync(process.execPath,[join(root,'node_modules/@vue/cli-service/bin/vue-cli-service.js'),'build','--dest','.output/xboard'],{cwd:root,env:{...process.env,WHALE_XBOARD:'1',VUE_APP_CONFIGJS:'false',VUE_APP_DEBUGGING:'false'},stdio:'inherit'});
if(build.status!==0)process.exit(build.status||1);
const source=join(root,'.output/xboard'), release=resolve(root,'../release');
function verifyFiles(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    const file=join(dir,entry.name);
    if(entry.isDirectory())verifyFiles(file);
    else if(entry.name.endsWith('.js') && /whale-local-preview|example\.invalid\/subscribe|设备主题模拟|模拟浅色设备|模拟深色设备/.test(readFileSync(file,'utf8')))throw new Error('Development fixtures found in production assets');
  }
}
verifyFiles(source);
mkdirSync(release,{recursive:true});
const fields=[
  ['brand_name','品牌名称','Whale Network'],['logo_url','品牌 Logo URL（留空使用默认标识）',''],
  ['api_base','API 地址（同域保持默认）','/api/v1'],['currency_symbol','访客套餐价格币种符号','¥'],['dashboard_notice','仪表盘横幅标题','好的连接，让一切更简单。'],
  ['dashboard_notice_text','仪表盘横幅介绍','你的订阅、用量与账户信息，在这里一目了然。'],
  ['support_url','外部客服地址（留空使用工单）',''],['copyright','页脚版权（留空自动生成）',''],
];
const metadata={name:themeName,description:'Whale Network · 灰阶粒子首页、Vue 用户门户与实时面板套餐。',version,images:'',configs:fields.map(([field_name,label,default_value])=>({field_name,label,default_value,field_type:'input'}))};
metadata.configs.push({field_name:'appearance',label:'默认外观',field_type:'select',default_value:'dark',select_options:{system:'跟随系统',light:'浅色',dark:'深色'}});
const php=`@php\n  $displayBrand = trim((string) ($theme_config['brand_name'] ?? '')) ?: trim((string) ($title ?? 'Whale Network'));\n@endphp\n`;
const runtime=`<script>window.WHALE_THEME_CONFIG = @json($theme_config ?? []); window.WHALE_SITE = @json(['title' => $displayBrand, 'logo' => $logo ?? '', 'description' => $description ?? '']);
{
  let appearance = window.WHALE_THEME_CONFIG.appearance;
  try { appearance = localStorage.getItem('whale-appearance') || appearance; } catch {}
  if (appearance === 'light' || (appearance === 'system' && window.matchMedia?.('(prefers-color-scheme: light)').matches)) {
    document.documentElement.dataset.bootTheme = 'light';
  }
}
</script>`;
const index=readFileSync(join(source,'index.html'),'utf8');
for(const match of index.matchAll(/(?:src|href)="(\/theme\/[^"?#]+)"/g)) {
  if (!match[1].startsWith(publicPath)) throw new Error('Unexpected theme resource path: '+match[1]);
  readFileSync(join(source,decodeURIComponent(match[1].slice(publicPath.length))));
}
const bootStyles=`<style>
.whale-boot{position:fixed;inset:0;z-index:9999;display:grid;place-content:center;justify-items:center;padding:32px;text-align:center;background:var(--whale-boot-bg,#0a0a0a);color:var(--whale-boot-ink,#fafafa);font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,"PingFang SC","Microsoft YaHei",sans-serif}
.whale-boot-visual{position:relative;display:grid;place-items:center;width:104px;height:104px;margin-bottom:26px}
.whale-boot-halo{position:absolute;inset:14px;border-radius:28px;background:radial-gradient(circle at 50% 45%,#ffffff24,#ffffff00 70%);animation:whale-boot-breathe 3.6s ease-in-out infinite}
.whale-boot-ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.whale-boot-ring circle{fill:none}
.whale-boot-track{stroke:var(--whale-boot-line,#333333);stroke-width:1}
.whale-boot-arc{stroke:currentColor;stroke-width:1.2;stroke-linecap:round;stroke-dasharray:22 78;animation:whale-boot-spin 2.6s linear infinite}
.whale-boot-whale{position:relative;width:46px;height:46px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:square;stroke-linejoin:miter;animation:whale-boot-float 3.6s ease-in-out 1.6s infinite}
.whale-boot-whale path{stroke-dasharray:100;stroke-dashoffset:100;animation:whale-boot-draw 1.5s cubic-bezier(.6,.05,.3,1) forwards}
.whale-boot-whale path+path{animation-delay:.28s}
.whale-boot-brand{font-size:15px;font-weight:600;letter-spacing:.045em;opacity:0;animation:whale-boot-rise .8s ease .35s forwards}
.whale-boot-caption{display:inline-flex;align-items:center;gap:3px;margin-top:9px;color:var(--whale-boot-muted,#a3a3a3);font-size:11px;letter-spacing:.16em;opacity:0;animation:whale-boot-rise .8s ease .5s forwards}
.whale-boot-caption i{width:3px;height:3px;border-radius:50%;background:currentColor;animation:whale-boot-dot 1.2s ease-in-out infinite}
.whale-boot-caption i:nth-child(2){animation-delay:.15s}
.whale-boot-caption i:nth-child(3){animation-delay:.3s}
.whale-boot-bar{position:relative;display:block;width:104px;height:2px;margin-top:22px;overflow:hidden;border-radius:2px;background:var(--whale-boot-line,#333333);opacity:0;animation:whale-boot-rise .8s ease .65s forwards}
.whale-boot-bar i{position:absolute;top:0;left:0;width:36%;height:100%;border-radius:inherit;background:currentColor;animation:whale-boot-sweep 1.8s ease-in-out infinite}
@keyframes whale-boot-breathe{50%{opacity:.5;transform:scale(.92)}}
@keyframes whale-boot-spin{to{stroke-dashoffset:-100}}
@keyframes whale-boot-float{50%{transform:translateY(-4px)}}
@keyframes whale-boot-draw{to{stroke-dashoffset:0}}
@keyframes whale-boot-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes whale-boot-dot{0%,100%{opacity:.2}50%{opacity:1}}
@keyframes whale-boot-sweep{0%{transform:translateX(-110%)}100%{transform:translateX(300%)}}
html[data-boot-theme="light"] .whale-boot{--whale-boot-bg:#f5f5f5;--whale-boot-ink:#171717;--whale-boot-muted:#525252;--whale-boot-line:#ddd}
@media (prefers-reduced-motion:reduce){.whale-boot *{animation:none!important}.whale-boot-brand,.whale-boot-caption,.whale-boot-bar{opacity:1}.whale-boot-whale path{stroke-dashoffset:0}.whale-boot-bar i{width:100%;opacity:.35}}
</style>`;
const bootLoader=`<div id="app"><div class="whale-boot" role="status" aria-live="polite"><div class="whale-boot-visual" aria-hidden="true"><span class="whale-boot-halo"></span><svg class="whale-boot-ring" viewBox="0 0 96 96" fill="none"><circle class="whale-boot-track" cx="48" cy="48" r="45"/><circle class="whale-boot-arc" cx="48" cy="48" r="45" pathLength="100"/></svg><svg class="whale-boot-whale" viewBox="0 0 48 48" fill="none"><path pathLength="100" d="M5 9h6l4 4 4-4h6l-5 8v6h14l9 9v4l-7 7H20L10 33V17Z"/><path pathLength="100" d="m26 31-3 6 7-3M35 31h2"/></svg></div><strong class="whale-boot-brand">{{ $displayBrand }}</strong><span class="whale-boot-caption">正在加载<i></i><i></i><i></i></span><span class="whale-boot-bar" aria-hidden="true"><i></i></span></div></div>`;
const blade=php+index.replace(/<title>[\s\S]*?<\/title>/,'<title>{{ $displayBrand }}</title>').replace('href="./whale-logo.svg"','href="'+publicPath+'whale-logo.svg"').replace('</head>',bootStyles+runtime+'</head>').replace('<div id="app"></div>',bootLoader);
writeFileSync(join(source,'dashboard.blade.php'),blade);
writeFileSync(join(source,'config.json'),JSON.stringify(metadata,null,2));
const documents = {
  'README.WHALE.md': 'docs/INSTALL.md',
  'UPSTREAM.md': 'docs/UPSTREAM.md',
  'CHANGELOG.WHALE.md': 'CHANGELOG.md',
  'THIRD_PARTY_NOTICES.md': 'THIRD_PARTY_NOTICES.md',
};
for (const [name, file] of Object.entries(documents)) {
  copyFileSync(join(root, '..', file), join(source, name));
}
const files=[];
function walk(dir){for(const item of readdirSync(dir,{withFileTypes:true})){const file=join(dir,item.name);if(item.isDirectory())walk(file);else if(item.isFile()&&item.name!=='index.html')files.push(file);}}
walk(source);files.sort();
const crcTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
const crc32=b=>{let n=0xffffffff;for(const byte of b)n=crcTable[(n^byte)&255]^(n>>>8);return(n^0xffffffff)>>>0;};
const locals=[],central=[];let offset=0,centralSize=0;
for(const file of files){
  const filename=Buffer.from(themeName+'/'+relative(source,file).replaceAll('\\','/'));const raw=readFileSync(file),compressed=deflateRawSync(raw),crc=crc32(raw);
  const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(8,8);local.writeUInt16LE(0x21,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(filename.length,26);locals.push(local,filename,compressed);
  const record=Buffer.alloc(46);record.writeUInt32LE(0x02014b50);record.writeUInt16LE(20,4);record.writeUInt16LE(20,6);record.writeUInt16LE(0x800,8);record.writeUInt16LE(8,10);record.writeUInt16LE(0x21,14);record.writeUInt32LE(crc,16);record.writeUInt32LE(compressed.length,20);record.writeUInt32LE(raw.length,24);record.writeUInt16LE(filename.length,28);record.writeUInt32LE(offset,42);central.push(record,filename);centralSize+=record.length+filename.length;offset+=local.length+filename.length+compressed.length;
}
const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);
const target=join(release,archiveName);writeFileSync(target,Buffer.concat([...locals,...central,end]));console.log(`Xboard 主题安装包：${target}（${files.length} 个文件）`);
