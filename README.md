# Whale Network · Xboard 主题

**2.4.0 源码** · Vue 3 · [安装与配置](docs/INSTALL.md) · [设备插件接口](docs/WHALE-DEVICES.md) · [页面验收](docs/TESTING.md) · [更新记录](CHANGELOG.md)

访客可以浏览实时套餐、注册和登录。登录后可在仪表盘查看用量、导入订阅，并进入续费、订单、文档和工单页面。默认采用深色灰阶外观，支持浅色、跟随系统和减少动态效果。

## 安装主题

从 [GitHub Releases](https://github.com/fishyu-yu/Whale-Theme/releases) 选择已发布版本，下载 `Whale-Network-Xboard-v*.zip`。如需使用当前源码，请按下文在本地打包。

1. 备份站点配置和原主题安装包。
2. 在 Xboard 主题管理上传主题 ZIP，切换并启用 **Whale-Network**。
3. 保存品牌、API、外观和币种配置，刷新静态资源缓存。部署服务器无需安装 Node.js。

## 在本地运行

使用 Node.js 24 和 npm。在仓库根目录执行以下命令。

```powershell
npm --prefix ez-theme-r ci --ignore-scripts
npm run dev
```

打开 [示例首页](http://127.0.0.1:4181/?demo=1#/landing)、[仪表盘](http://127.0.0.1:4181/?demo=1#/dashboard) 或 [套餐商店](http://127.0.0.1:4181/?demo=1#/shop)。开发环境中 `?demo=1` 启用模拟数据，去掉后会请求配置的 Xboard API。

| 根目录命令 | 输出或用途 |
| --- | --- |
| `npm test` | 运行主题自动化测试 |
| `npm run build` | 在 `ez-theme-r/dist/` 生成独立站点 |
| `npm run release` | 测试、构建并检查 Xboard 安装包，在 `release/` 生成 ZIP 和 SHA256SUMS.txt |
| `npm run verify:package` | 重新检查本地同版本 ZIP 并生成校验文件 |

## 项目导航

| 位置 | 用途 |
| --- | --- |
| [ez-theme-r/src](ez-theme-r/src/) | Vue 应用唯一源码目录。页面在 `views/`，通用交互在 `components/common/` |
| [首页](ez-theme-r/src/views/landing/) | `ImmersiveLandingPage.vue` 组织内容，`landing.css` 管理布局，逐字标题和粒子独立实现 |
| [共享样式](ez-theme-r/src/assets/styles/whale.scss) | `_controls.scss` 定义主题变量、按钮、开关和输入框，`_motion.scss` 管理交互过渡，其余分文件处理导航、认证、仪表盘和业务页面 |
| [站点配置](ez-theme-r/src/config/whale.js) | 品牌、默认外观、Xboard 接口和功能开关 |
| [主题测试](ez-theme-r/tests/) | 验证码、套餐、用量、外观和会话测试 |
| [打包脚本](ez-theme-r/scripts/package-xboard.cjs) · [校验脚本](scripts/verify-package.mjs) | 生成模板、元数据和 ZIP，校验路径、版本、许可与资源 |
| [docs](docs/) | 安装、验收与上游来源 |
| [brand](brand/) · [terms-site](terms-site/) · [backend-fixes](backend-fixes/) | 品牌素材、独立法律站、可选后端维护文件，单独管理 |

旧版 1.x 源码可从 Git 历史查阅。提交与发布流程见 [贡献指南](CONTRIBUTING.md)。原创代码遵循 [MIT](LICENSE)，另见 [上游记录](docs/UPSTREAM.md) 和 [第三方声明](THIRD_PARTY_NOTICES.md)。
