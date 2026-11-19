# Whale Network Xboard 主题 2.1.7

- 「近期登录设备」显示有效登录会话总数、登录时间、完整 IPv4/IPv6 地址和 App/Web 类型，不再只显示最近十条。会话总数不等同于物理设备或 VPN 在线数。
- 兼容旧接口；服务器没记录的历史 IP 或类型不会补推。完整功能需单独部署 [Xboard 登录设备补丁](https://github.com/fishyu-yu/Whale-Theme/tree/v2.1.7/backend-fixes/login-devices)，并使用新版 App 登录以识别原生 App。
- 支持手动刷新；退出登录时尝试撤销当前会话。未安装补丁或网络不可用时，仍可在本机退出。

## 安装

- `Whale-Network-Xboard-v2.1.7.zip`：上传到 Xboard 后台，切换并启用 **Whale-Network**，然后保存主题配置。详细流程见 `ez-theme-r/README.WHALE.md`。
- `Xboard-Login-Devices-v1.0.0.zip`：独立的后端源码补丁，含安装、回滚说明与集成测试。不要上传到主题管理页。
- `SHA256SUMS.txt`：两个 ZIP 的 SHA-256 校验值。

主题 ZIP 只包含静态资源及模板，不包含后端补丁。安装后请用测试账户各进行一次 Web 与新版 App 登录，核对列表和退出行为。
