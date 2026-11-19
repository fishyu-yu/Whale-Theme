# Whale Network 2.1.7 · EZ-THEME-R 二次开发

以 [codeman857/EZ-THEME-R](https://github.com/codeman857/EZ-THEME-R) 的 Vue 3 工程为基底，参考 [Elegant Theme 官方展示](https://docs.elegant.wiki/zh-CN) 的白色留白、黑色胶囊按钮、顶部菜单、青蓝纹理横幅和账户卡片布局。纹理和品牌标识为本项目生成的 SVG；未复制 Elegant 的图片和代码。

二次开发源码在 `ez-theme-r/`，仓库根目录提供统一的开发、测试与打包命令。新增仪表盘位于 `src/views/dashboard/DashboardPortal.vue`，保留原项目 API、认证、路由、套餐购买、订单、文档和工单模块。统一样式位于 `src/assets/styles/whale.scss`，品牌与 Xboard 默认配置位于 `src/config/whale.js`。

## 本地开发

需要 Node.js 24。使用 npm，原 yarn 锁文件保留为 `yarn.lock.upstream`。

```powershell
cd ez-theme-r
npm ci --ignore-scripts
npm run serve -- --host 127.0.0.1 --port 4181
```

打开 `http://127.0.0.1:4181/?demo=1#/dashboard` 查看示例仪表盘。也可以访问 `#/login`、`#/register`、`#/shop` 和 `#/docs`。必须保留 URL 中的 `?demo=1` 才启用本地示例。示例请求不会发送给真实服务器，未知操作显示提示；示例模块不进入生产构建。不带 `?demo=1` 的开发页面会访问同域 `/api/v1`。

```powershell
npm test
npm run build
npm run package:xboard
```

`build` 生成独立站点 `dist/`；`package:xboard` 重新构建 Xboard 资源并生成父目录 `release/Whale-Network-Xboard-v2.1.7.zip`。主题安装目录及发布路径由 `theme-release.cjs` 统一声明，版本号读取 `package.json`；打包前校验父工程版本一致。

## 安装到 Xboard

1. 保留当前主题配置，上传 `Whale-Network-Xboard-v2.1.7.zip`。
2. 在 Xboard 后台主题设置中**切换并启用 Whale-Network**。上传文件本身不会把静态资源复制到公开目录，切换主题才会执行这一步。旧版 **Whale Network** 与新版是不同主题，首次切换时重新填写需要保留的配置。
3. 设置品牌、Logo、默认外观和横幅文案。若面板不是人民币币种，还需设置「访客套餐价格币种符号」；登录后落地页会优先读取面板币种。同域 API 保持 `/api/v1`；外部客服地址留空时使用工单。
4. 保存后刷新页面；有 CDN 时刷新主题资源缓存。

默认外观为「跟随系统」，根据访问者设备的深浅色偏好初始化，并在设备设置变化时自动同步。页面右上角提供「跟随系统 / 浅色 / 深色」选项；手动选择会记住，切回跟随系统后继续自动同步。旧版本留下的颜色缓存不会锁定新模式。升级已有站点时，如果后台仍保存着固定的「浅色」或「深色」，将「默认外观」改为「跟随系统」即可更新站点默认值。

安装包包含 `Whale-Network/config.json`、`Whale-Network/dashboard.blade.php`、`Whale-Network/static/`。资源 URL 使用 `/theme/Whale-Network/`，没有空格或编码差异。页面展示品牌仍为 Whale Network。已构建资源无需服务器安装 Node。Hash 路由不需要额外重写规则。默认使用 Xboard 请求格式，关闭上游示例中间件；Xboard 登录状态检查使用 `/user/info`。

相较父目录原来的 1.x 主题，本版本迁移到 EZ 的 Vue 工程及认证/业务组件。首页为深空蓝产品展示落地页（`#/landing`），默认入口 `#/` 自动进入首页。套餐区从 Xboard 的 `/api/v1/guest/plan/fetch` 读取公开在售方案，访客无需登录即可看到价格、流量与设备数；购买仍进入原有注册、登录与套餐流程。接口不可用或无公开套餐时显示相应提示。旧配置中未在本版列出的字段不会参与页面渲染。

本地 UI 与构建验证不代表真实站点已经验证。安装后需用测试账户核对实际邮件、人机验证配置、支付方式与回调、订阅续费和工单流程。上游的支付方式和验证码适配以实际后端返回为准。

人机验证按 Xboard 返回的 `is_captcha`、`captcha_type` 及对应站点密钥自动选择 Turnstile 或 reCAPTCHA v2/v3。点击「发送验证码」或提交有效注册表单后弹窗验证，通过后自动继续；取消时不提交，加载失败、超时或过期时可在弹窗内重试。旧版 V2board 的 `is_recaptcha` 和前端 `CAPTCHA_CONFIG.captchaType` 配置仍兼容。注册页不再常驻验证组件。

## 近期登录设备

在「账户设置 → 近期登录设备」查看完整登录 IP、登录时间、App/Web 类型和有效会话数，可手动刷新。会话数不是 VPN 在线数或物理设备数：同一台设备的多个浏览器或多次登录可以产生多条会话。安装包不包含后端代码；完整功能需要管理员在每个相关 Xboard 面板部署 `backend-fixes/login-devices/` 的补丁。旧记录没有保存的 IP 或类型不会补推；请在补丁部署后用网页和新版 App 分别重新登录验证。退出登录时，若服务器离线或没有部署补丁，本机仍会退出，服务端会话可能保留到过期。

## 视觉与组件

- 默认品牌标识为纯直线鲸鱼轮廓，无填充、无曲线。页面中的标识继承文字颜色，随深浅色切换；自定义 Logo 加载失败时回退到默认标识。网站图标按设备主题切换线条颜色。
- 落地页包含深空蓝主视觉、控制台示意界面、连接体验、面板在售套餐、三步上手、常见问题和注册/登录入口；滚动浏览不会自动跳转登录。`?demo=1` 下的套餐是本地示例，生产环境不会打包示例数据。
- 登录、注册及找回密码的品牌入口支持返回首页；手机端通过表单上方 Logo 返回。
- 桌面端三栏仪表盘，移动端单栏；菜单内提供所有主要业务入口。
- 登录、注册、找回密码使用青蓝纹理分栏和胶囊控件；移动端聚焦表单。
- 套餐筛选、周期标签、购买按钮和文档搜索使用统一的细边框、圆角与字重。
- 深浅色外观、键盘焦点、原生 dialog 的 Escape 关闭与焦点恢复。
- 订阅二维码本地生成；公告 HTML 经过 DOMPurify 清理。

新增门户主要文案为简体中文，原业务页面继续保留上游的多语言能力。
