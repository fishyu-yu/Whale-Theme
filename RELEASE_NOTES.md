# Whale Network Xboard 主题 2.1.6

本版本提供深空蓝落地页、公开套餐展示、卡片式用户门户及跟随系统的深浅色外观。登录、注册、找回密码沿用 Xboard 接口；启用人机验证时，受保护操作在弹窗中完成 Turnstile 或 reCAPTCHA 验证。2.1.6 修复 `/#/order/<订单号>` 订单详情链接落到 404 的问题，并保留启动加载页的鲸鱼绘制、呼吸光晕与流动进度条动画。

## 下载文件

- `Whale-Network-Xboard-v2.1.6.zip`：直接上传到 Xboard 后台的主题安装包。
- `SHA256SUMS.txt`：安装包的 SHA-256 校验值。

## 安装

在 Xboard 后台上传 ZIP，切换并启用 **Whale-Network**，然后保存主题配置。首次从旧版 **Whale Network** 切换时，先备份旧配置，再在新主题中重新填写需要保留的字段。详细说明见仓库的 `ez-theme-r/README.WHALE.md`。

安装包已包含构建后的静态资源，服务器无需安装 Node.js。本地通过 26 项自动测试并完成 ZIP 结构校验；实际站点的邮件、人机验证、支付回调、订阅和工单流程仍需使用测试账户核对。`backend-fixes/mail-from/` 中的后端补丁是独立材料，不在主题安装包内。
