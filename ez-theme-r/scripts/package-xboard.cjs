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
const metadata={name:themeName,description:'Whale Network · 深空蓝落地页、实时面板套餐与卡片式用户门户。',version,images:'',configs:fields.map(([field_name,label,default_value])=>({field_name,label,default_value,field_type:'input'}))};
metadata.configs.push({field_name:'appearance',label:'默认外观',field_type:'select',default_value:'system',select_options:{system:'跟随系统',light:'浅色',dark:'深色'}});
const php=`@php\n  $displayBrand = trim((string) ($theme_config['brand_name'] ?? '')) ?: trim((string) ($title ?? 'Whale Network'));\n@endphp\n`;
const runtime=`<script>window.WHALE_THEME_CONFIG = @json($theme_config ?? []); window.WHALE_SITE = @json(['title' => $displayBrand, 'logo' => $logo ?? '', 'description' => $description ?? '']);</script>`;
const index=readFileSync(join(source,'index.html'),'utf8');
for(const match of index.matchAll(/(?:src|href)="(\/theme\/[^"?#]+)"/g)) {
  if (!match[1].startsWith(publicPath)) throw new Error('Unexpected theme resource path: '+match[1]);
  readFileSync(join(source,decodeURIComponent(match[1].slice(publicPath.length))));
}
const blade=php+index.replace(/<title>[\s\S]*?<\/title>/,'<title>{{ $displayBrand }}</title>').replace('href="./whale-logo.svg"','href="'+publicPath+'whale-logo.svg"').replace('</head>',runtime+'</head>').replace('<div id="app"></div>','<div id="app"><div style="min-height:100svh;display:grid;place-items:center;color:#85888e;font:13px system-ui">正在加载 {{ $displayBrand }}…</div></div>');
writeFileSync(join(source,'dashboard.blade.php'),blade);
writeFileSync(join(source,'config.json'),JSON.stringify(metadata,null,2));
copyFileSync(join(root,'README.WHALE.md'),join(source,'README.WHALE.md'));
copyFileSync(join(root,'UPSTREAM.md'),join(source,'UPSTREAM.md'));
copyFileSync(join(root,'CHANGELOG.WHALE.md'),join(source,'CHANGELOG.WHALE.md'));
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
