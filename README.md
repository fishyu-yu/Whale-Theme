# Whale Network · Xboard 主题

当前源码版本 **2.2.1**。主题用 [`@zakisheriff/liquid-glass`](https://github.com/zakisheriff/Liquid-Glass) 重构首页、认证和用户门户。Vue 负责路由、表单和 Xboard 集成，统一的 React 渲染层提供玻璃卡片、控件、移动底栏和抽屉。可安装版本基于 [EZ-THEME-R](https://github.com/codeman857/EZ-THEME-R) 二次开发，源码在 [`ez-theme-r/`](ez-theme-r/)。上游基线和具体改动分别见 [`UPSTREAM.md`](ez-theme-r/UPSTREAM.md) 与 [`CHANGELOG.WHALE.md`](ez-theme-r/CHANGELOG.WHALE.md)。

## 下载与安装

在仓库的 [Releases](https://github.com/fishyu-yu/Whale-Theme/releases) 页面下载已发布的 `Whale-Network-Xboard-v*.zip`。如需安装当前源码版本，可运行 `npm run release` 构建，`SHA256SUMS.txt` 可用于核对文件。ZIP 已包含构建后的资源，Xboard 服务器无需安装 Node.js。

在 Xboard 后台上传 ZIP，切换并启用 **Whale-Network** 主题，然后保存主题配置。首次从旧版 **Whale Network** 切换时，先备份原配置，再在新主题中重新填写。具体配置及页面说明见 [`ez-theme-r/README.WHALE.md`](ez-theme-r/README.WHALE.md)。生产站点的邮件、人机验证、支付回调与订阅等流程需使用测试账户核对。

## 本地开发与构建

需要 Node.js 24 和 npm。首次运行：

```powershell
npm --prefix ez-theme-r ci --ignore-scripts
npm run dev
```

打开 <http://127.0.0.1:4181/?demo=1#/> 查看本地示例。测试和构建：

```powershell
npm test
npm run build
npm run release
```

`build` 在 `ez-theme-r/dist/` 生成独立站点；`release` 运行测试、构建 Xboard 安装包，并校验 ZIP 内容及生成 SHA-256 校验文件。产物位于 `release/`。依赖、临时验证文件及构建结果由 Git 忽略，GitHub Actions 从已提交的源码重新生成下载文件。

## 项目内容

| 路径 | 用途 |
| --- | --- |
| `ez-theme-r/` | 当前 Vue 主题源码、测试、Xboard 打包脚本及上游说明 |
| `brand/` | 原创鲸鱼 Logo 源文件与使用说明 |
| `backend-fixes/login-devices/` | [登录 IP 与 App/Web 类型记录补丁](backend-fixes/login-devices/README.md)，需单独部署，不包含在主题 ZIP 内 |
| `backend-fixes/mail-from/` | 独立的 Xboard 邮件 From 问题补丁和检查脚本；不包含在主题 ZIP 内 |
| 根目录 `src/`、`theme/`、`tests/`、`scripts/build.mjs` | 1.x 主题的历史源码，说明见 [`README.LEGACY.md`](README.LEGACY.md)；不参与当前发布 |

Git 分支、提交和发版约定见 [`CONTRIBUTING.md`](CONTRIBUTING.md)。根目录 MIT 许可适用于本项目原创部分；`ez-theme-r/` 保留上游作者说明与许可声明，详见上游记录。浏览器依赖声明见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
