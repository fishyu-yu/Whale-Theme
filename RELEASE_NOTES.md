# Whale Network Xboard 2.4.0

## 登录会话管理

在「账户设置 → 近期登录设备」中，可以单独退出指定的面板登录会话。操作前会显示确认信息，操作后重新读取列表核对结果。

- 官方原版 Xboard 未标记当前会话时，主题会提示所选会话可能是本机，不开放批量退出。
- 当服务端能唯一识别当前登录时，主题会保护当前会话，并提供「退出其他会话」。
- 退出面板登录不会断开已导入订阅的客户端。

## 可选的活跃 IP 展示

启用兼容 [WhaleDevices v1 接口](https://github.com/fishyu-yu/Whale-Theme/blob/v2.4.0/docs/WHALE-DEVICES.md) 的独立插件且节点支持上报后，仪表盘显示近 5 分钟活跃 IP 数。进入账户设置可查看来源 IP、节点和最后上报时间。IP 数不等于物理设备台数。未安装插件时隐藏此功能。

## 安装与升级

1. 备份当前主题配置，下载 `Whale-Network-Xboard-v2.4.0.zip`，用 `SHA256SUMS.txt` 校验。
2. 仅将主题 ZIP 上传至 Xboard 主题管理，启用 **Whale-Network**，刷新静态资源缓存。原有外观偏好继续生效。

**附件说明：** `Xboard-Login-Devices-v1.0.0.zip` 是旧版可选后端源码补丁，不是 WhaleDevices 插件，不要上传到主题或插件管理页。使用原版面板的单条退出功能不需要此补丁。本次 Release 不包含独立插件。
