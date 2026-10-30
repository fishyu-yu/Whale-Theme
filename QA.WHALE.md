# Whale Network 2.0 验证记录

日期：2026-10-25。二次开发工程位于 `ez-theme-r/`。

- `npm test`：2 个用量/金额测试通过，覆盖上传加下载、流量耗尽、零配额、异常数值和分转元。
- `npm run package:xboard`：成功；生产构建后自动确认入口引用的资源文件存在，并拒绝包含本地 fixture 的产物。
- `npm run build`：独立站点生产构建成功，输出 `ez-theme-r/dist/`。
- ZIP 读取验证：121 个文件，均位于 `MESL/`，包含 `config.json` 与 `dashboard.blade.php`。安装包约 3.2 MB。
- 浏览器：桌面 1280×900，三栏仪表盘、登录分栏、套餐卡片、文档列表；手机 390×844，单栏仪表盘、登录、注册和菜单。两种视口均无横向溢出。
- 交互：菜单导航、Escape 关闭、深浅色切换、订阅导入弹窗、客户端本地二维码生成已检查。最终仪表盘无浏览器 error 日志。
- 文档标题、选中筛选项文字、注册验证码按钮和登录「记住我」行在视觉检查后修正。

截图在 `.qa/elegant/whale-dashboard-desktop.png`、`.qa/elegant/whale-dashboard-mobile.png`、`.qa/elegant/whale-login-desktop.png`。

预览使用示例 API adapter，不向真实服务器发送操作请求。真实 Xboard 安装、邮件、人机验证、支付回调、续费和工单流程未连接站点验证。上游 Sass 构建接口有弃用提示，不影响本次构建。

## 2026-10-26 暗色控件修复

- P1：登录及服务条款复选框使用主题对比色绘制勾，统一居中定位，并补充键盘焦点提示。
- P2：在 body 上解析旧文字/边框变量，修复邮箱后缀选项在暗色下近乎不可见的问题；组合输入框统一圆角、底色和边框，移除内部重复边框；选中选项增加勾选提示。
- P3：主题色实底按钮的固定白字改为共用对比色，覆盖商店、订单、节点、工单、账户和相关弹窗的同类控件。商店「查看节点」「重置筛选」实测浅底深字，SVG 图标继承同一颜色。
- 现有 `npm test`：2/2 通过；`npm run build` 与 `npm run package` 成功。安装包包含 121 个文件，生成时验证静态资源存在且不包含本地预览 fixture。
- 浏览器验证：1440×1000 桌面、390×844 手机；暗色登录勾选及取消、邮箱后缀菜单选择/收起、商店重置和节点导航、浅色按钮对比度，均已检查。登录与注册无横向溢出。
- 新增仅开发预览参数 `?demo=1&controls=1`，提供邮箱后缀列表及空套餐场景。预览合并认证页和门户文案，不写入真实登录信息。
- 截图：`.qa/elegant/whale-login-dark-fixed.png`、`whale-register-dark-fixed.png`、`whale-shop-dark-fixed.png`，以及对应手机截图。
- 修复仅涉及样式与本地预览；验证未提交注册、邮件、支付或真实站点操作。

## 2026-10-26 恢复并统一落地页

- 默认 `#/` 恢复进入 `#/landing`。全新落地页复用现有品牌标识、青蓝纹理和主题变量，包含首屏、订阅/导入/用量功能预览、上手流程、FAQ、注册及登录入口。
- 删除旧页滚轮/触摸自动跳转登录的行为，页内浏览保持正常滚动。锚点定位与回到顶部适配工程的 body 滚动容器；品牌和认证页 Logo 可返回首页。
- 功能页签支持鼠标、上下/左右方向键、Home/End；原生 details 提供键盘可展开问答。独立键盘焦点样式保留在交互控件上。
- 调整全局链接基础样式的优先级，让按钮自身配色生效；主按钮及选中项的文字、箭头均使用主题对比色。
- 浏览器验证：1440×1000 桌面（深浅色）、390×844 手机及 320×812 窄屏；均无横向溢出。检查主要文字的实际前景/背景色，浅色最低 5.18:1，暗色最低 7.93:1（不含纹理插画上的文字）。记录见 `.qa/landing-contrast.json`。
- 已验证默认首页、注册/登录入口、认证页 Logo 返回、页签切换及键盘操作、FAQ 展开、页内导航、锚点直达和回到顶部；浏览器无 warn/error 日志。暗色登录勾选标记及邮箱后缀列表另作回归检查。
- `npm run package` 成功（包含现有 2 项测试及生产构建），安装包共 122 个文件。打包校验资源引用及生产资源中的本地 fixture 隔离。
- 截图：`.qa/elegant/whale-landing-light.png`、`whale-landing-dark.png`、`whale-landing-light-mobile.png`、`whale-landing-dark-mobile.png`，以及手机功能区与 FAQ 截图。

## 2026-10-26 跟随设备深浅色

- 新安装默认外观为 system；按访问者设备的 prefers-color-scheme 初始化，并监听 change 实时切换。旧版本的 theme 颜色缓存不再作为模式偏好。
- 将分散的组件主题状态收敛到一个控制器与 Vuex 状态；落地页、认证页和门户共用，切换页面不会互相覆盖。同步浏览器原生 color-scheme，保留集成读取的已解析颜色缓存。
- 外观入口提供「跟随系统 / 浅色 / 深色」。用户显式选择会记住，选择跟随系统即刻恢复设备偏好；支持标签页间偏好同步。
- 新菜单检查了深浅色前景/背景配对、图标继承颜色、选中勾、方向键/Home/Enter/Esc、点击外部关闭，以及 320px 窄屏边界。
- 新增 6 项主题行为测试，加现有 2 项共 8/8 通过：双向设备变化、旧缓存迁移、手动偏好与恢复自动、跨标签页同步、监听器清理、存储不可用与旧 MediaQueryList API。
- 浏览器在显式开发验证参数 ?demo=1&theme-test=1 下模拟设备媒体查询变化，已验证首页及登录页即时切换、手动覆盖及切回自动、跨页面状态。未修改用户操作系统外观。
- npm run package 成功；122 个文件，config.json 的 appearance 默认值验证为 system；生产资源不含主题模拟控件。
- 已有站点升级若保留了后台固定 light/dark 设置，应把后台「默认外观」改为「跟随系统」。
- 正常页面截图：.qa/elegant/whale-system-theme-menu.png。

## 2026-10-26 · Whale Network 2.1.0 与新 Logo

- 主题元数据、ZIP 根目录及运行时配置统一使用 Whale Network；资源路径为 `/theme/Whale%20Network/`。主工程及子工程的 package/lock 项目版本均为 2.1.0。
- 新增纯直线描边的鲸鱼 Logo：透明底、单色、无曲线。首页、认证页及用户中心共用 BrandLogo；默认轮廓继承文字颜色，自定义图片失败时回退；网站图标根据设备配色变化。
- 已验证四份 Logo 源文件的 path 完全一致，且仅含直线命令。品牌 SVG、深浅色导出与完整设计预览位于 `brand/`。
- 浏览器核对默认标识：手机登录 390×844 为 40px，首页和门户为 32px；浅色深线、暗色浅线。首页与登录无横向溢出，手机 Logo 返回首页正常。
- `npm run package` 成功，8/8 测试通过，生产构建完成。独立使用 .NET ZIP 读取验证：123 个文件、3,214,620 字节、主题名 Whale Network、版本 2.1.0、默认 appearance=system。
- 核对 Blade 入口的全部 3 个资源 URL 均可映射到 ZIP 内文件。生产文本资源不包含旧主题名称或开发预览/主题模拟内容，临时 Logo QA 页面未进入安装包。
- 安装包：`release/Whale-Network-Xboard-v2.1.0.zip`。SHA256：`172A5F071D7B0BB102CE4F7C815F2DF5E243718621465B6CC11FC27C195289B3`。
- 无模拟参数的首页验证：页面颜色与设备 prefers-color-scheme 一致，无横向溢出；最终浏览器无 warn/error 日志。
- 新增截图：`brand/Whale-Network-logo-preview.png`、`.qa/elegant/whale-logo-login-mobile-dark.png`、`.qa/elegant/whale-landing-logo-system.png`。
