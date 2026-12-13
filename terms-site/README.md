# Whale Network 法律中心

Whale Network 的用户服务协议、隐私政策及公平使用原则独立静态站。线上由 Cloudflare Workers Static Assets 提供；这个静态站不随 Xboard 主题 ZIP 打包。

首页是一张独立落地页，三份正文均为可直达的静态 HTML。界面参考 [GuaraHooks](https://guarahooks.com/) 的首屏和文档导航，以及 [Magic UI](https://github.com/magicuidesign/magicui) 的网格和卡片设计；不引入 React、组件包或外部字体。

## 线上地址

| 内容 | 地址 |
| --- | --- |
| 法律中心 | <https://terms.shenzhenluluuniversity.tech/> |
| 用户服务协议 | <https://terms.shenzhenluluuniversity.tech/terms/> |
| 隐私政策 | <https://terms.shenzhenluluuniversity.tech/privacy/> |
| 公平使用原则 | <https://terms.shenzhenluluuniversity.tech/fair-use/> |
| 繁體中文 / English (UK) | 在三份文件路径前加 `/zh-hant` 或 `/en-gb`，保留章节锚点 |
| 面板兼容别名 | `/tos` → `/terms/`，`/privacy-policy` → `/privacy/` |

Cloudflare 项目名：`whale-terms`。自定义域名绑定在 `wrangler.jsonc` 的 `routes` 中，重新部署不会解绑。

## 目录

```text
terms-site/
├─ documents/               # 简体、英式英语原文（不含页面框架）
├─ LegalLayout.mjs          # 共用静态布局，从章节标题生成目录
├─ documents.mjs            # 元信息、地区文字转换、面板说明
├─ build.mjs                # 静态生成入口
├─ pdf.mjs                  # 本地 Chrome 生成 A4 文件
├─ public/                  # 只有这个目录会上传到 Cloudflare
│  ├─ index.html            # 法律中心首页
│  ├─ terms/index.html      # 用户服务协议
│  ├─ privacy/index.html    # 隐私政策
│  ├─ fair-use/index.html   # 公平使用原则
│  ├─ zh-hant/ · en-gb/     # 其他语言
│  ├─ pdf/                  # 每份文档各个语言的可下载版本
│  ├─ 404.html
│  ├─ assets/               # 样式、脚本、鲸鱼标识
│  ├─ _headers              # CSP、安全与缓存响应头
│  ├─ _redirects            # /tos 等兼容跳转
│  ├─ robots.txt
│  └─ sitemap.xml
├─ serve.mjs                # 本地预览服务器
├─ wrangler.jsonc           # Cloudflare 项目、域名与 404 配置
└─ package.json
```

## 本地预览

使用 Node 22+、Chrome 稳定版和中英文系统字体；非标准安装可设置 `CHROME_PATH` 指向 Chromium 可执行文件。Playwright 只在本机生成 PDF，拦截全部网络请求，不把文档发送到线上。

```bash
npm ci
npm run dev
```

打开 <http://127.0.0.1:5190>。`serve.mjs` 模拟目录索引、`/tos` 跳转、404 页面与主要安全响应头。用 `npm test` 检查静态入口、章节锚点、兼容别名和资源版本。

在页眉点击搜索或使用 `Ctrl+K`（macOS：`⌘K`）可查询当前语言下三份文档的标题、章节及正文。搜索只在浏览器内匹配关键词，首次打开时从同站读取文档，没有搜索 API。若 JavaScript 不可用，正文和原生章节目录仍可阅读。

## 部署

需要已登录具有该 Cloudflare 账号访问权的 wrangler：

```bash
npx wrangler login
npm run deploy
```

`npm run deploy` 使用已有的 `whale-terms` Worker 配置，上传 `public/` 并更新 `terms.shenzhenluluuniversity.tech`。Git 推送只更新源码；仓库的主题发布工作流不部署法律站，因此推送后要单独执行上述命令。

## 修改文档

正文分别位于：

- `documents/terms.html` — 用户服务协议，共 16 节
- `documents/privacy.html` — 隐私政策，共 13 节
- `documents/fair-use.html` — 公平使用原则，引用现有协议，不单设生效日期

`.en-GB.html` 文件是完整英式英语译文，繁体由 OpenCC 在构建时生成，保留运营主体名称和工单原始标题。`.product-note` 为独立面板说明，不占用原条款编号。`documents.mjs` 保存标题、导语、SEO 与日期，`LegalLayout.mjs` 复用首页的导航、页脚和搜索框。章节需保留 `section` 的原始 ID 和带 `.num` 的 `h2`。`npm run build` 生成三种语言共九个静态入口及 `public/pdf/` 文件，不要手改生成文件。预览启动、测试及 Wrangler 部署会自动构建；修改正文后重新构建并刷新预览。正文或链接获准变更后，复核 `site.test.mjs` 的原文摘要。

修改内容时一并更新：

1. 两份文档的顶部版本号与日期（`doc-meta`）及分享描述（`og:description`）。
2. 各页顶部版本条（`version-bar`）和首页「版本记录」。
3. `sitemap.xml` 的 `<lastmod>`。

`/assets/*` 使用 `immutable` 缓存。修改资源时同步更新 `LegalLayout.mjs`、首页、404 与测试中的对应版本参数。资源版本不改变协议或政策版本。

## 接入 Xboard

Xboard 的注册页、客户端「用户服务协议」入口读取后台的 `tos_url`，不要把它写死在主题或客户端里。部署后请在两个面板后台把服务条款地址改为：

```text
https://terms.shenzhenluluuniversity.tech/terms/
```

也可以填 `https://terms.shenzhenluluuniversity.tech/tos`，该路径会 301 到协议页。当前 `www.whalenet.asia` 的 `tos_url` 仍指向 `https://www.whalenet.asia/tos`，该地址返回 404，需要运营方在后台更新；本仓库无法修改面板设置。

## 安全与隐私

- `_headers` 设置 CSP、`nosniff`、Referrer-Policy、Permissions-Policy、HSTS、COOP/CORP。
- 页面不加载外部字体，不使用广告或跨站跟踪脚本。
- CSP 允许 Cloudflare 自动注入的 Web Analytics（无 Cookie 的聚合统计），隐私政策第 4、9 节已相应说明。
- `/assets/*` 使用一年 `immutable` 缓存，HTML 每次回源校验。

## 法律审阅提示

本文档根据现有 Xboard 站点、实名认证（Didit）、支付与客户端流程编写，发布前建议由熟悉运营主体注册地法律与目标用户所在地消费者保护规则的律师复核，重点关注：

- 运营主体注册地址、联系邮箱与争议管辖；
- 退款、拒付与未使用流量的处理；
- 实名认证与反洗钱记录的保存期限；
- 推广返佣、礼品卡与提现的规则；
- 目标市场对网络接入服务的准入与合规要求。

文档中的期限、责任上限与退款规则是可执行的运营政策，不只是免责声明；请确保实际流程与文字一致。
