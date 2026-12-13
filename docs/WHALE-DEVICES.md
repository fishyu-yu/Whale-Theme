# WhaleDevices · Xboard 插件开发与验收清单（接口 v1）

目标：不改官方 Xboard 核心，让登录用户查看自己的节点活跃 IP，并让主题能保护当前登录会话。插件只读，安装和卸载都不要求登录设备补丁。参考 [Xboard 935522d](https://github.com/cedar2025/Xboard/tree/935522d28bbeb666824facd8bdd674db8ab37df1)。这是主题与插件的接口约定，不表示线上节点已启用上报。

## 必做清单

- [ ] 用官方插件机制监听 `user.subscribe.response`。仅处理已登录用户的 `GET /api/v1/user/getSubscribe`，且查询参数 `whale_devices` 为 `summary` 或 `detail`。只增加 `data.whale_devices`，保留所有原字段和其他插件的结果。无参数、未知值、插件禁用时不注入。
- [ ] `summary` 用于仪表盘，只返回版本、统计时间、窗口和去重数量，不带 IP、节点或会话 ID。`detail` 用于账户设置，额外提供 `current_session_id` 和 IP 明细。沿用面板授权，不新增管理密钥、公开路由或写操作。
- [ ] 只从本次请求已认证的用户取身份，核对当前个人访问令牌确属本人。`current_session_id` 为与 `getActiveSession` 的 `id` 对应的正整数字符串；无法确认时返回 `null`。不得按时间、IP、UA 或列表顺序猜测，也不返回令牌、散列或订阅密钥作为标记。
- [ ] 读取 [DeviceStateService](https://github.com/cedar2025/Xboard/blob/935522d28bbeb666824facd8bdd674db8ab37df1/app/Services/DeviceStateService.php) 使用的当前用户状态。只查本人，忽略客户端指定的用户或节点，不全库扫描。按字段时间过滤最近 300 秒；规范化 IPv4/IPv6、去端口、跨节点按 IP 去重，取最新一次上报，节点名去重。不要把数据库中可能过期的 `online_count` 当作实时结果。
- [ ] 明细按 `last_seen_at` 降序，最多 100 行；`count` 为全部去重 IP 数。`nodes` 只含该用户可见的节点显示名，不返回服务器地址、内部 ID 或密钥。`location` 可选，默认省略或 `null`，不将 IP 发往外部服务。
- [ ] 防止跨账号缓存和长驻进程串号，详情响应应为私有且不存储；日志不记录授权头、订阅内容或完整 IP 清单。读取异常不得导致订阅接口失败，不要为展示另建长期 IP 历史库。
- [ ] 交付可安装的插件包、支持的 Xboard 版本、安装/启用/停用/卸载说明、节点上报前提、测试结果和未验证事项。

## 固定响应格式

仅展示新增字段。所有时间戳均为 Unix **秒**，数字不是字符串。`updated_at` 是服务器生成快照的时间；`last_seen_at` 是节点最近上报的时间，不是连接建立时间。

`GET /api/v1/user/getSubscribe?whale_devices=summary`

```json
{
  "data": {
    "whale_devices": {
      "version": 1,
      "online": { "window_seconds": 300, "updated_at": 1795168800, "count": 2 }
    }
  }
}
```

`GET /api/v1/user/getSubscribe?whale_devices=detail`

```json
{
  "data": {
    "whale_devices": {
      "version": 1,
      "current_session_id": "42",
      "online": {
        "window_seconds": 300,
        "updated_at": 1795168800,
        "count": 2,
        "items": [
          { "ip": "203.0.113.8", "nodes": ["香港 01", "日本 02"], "last_seen_at": 1795168790, "location": null },
          { "ip": "2001:db8::12", "nodes": [], "last_seen_at": 1795168700 }
        ]
      }
    }
  }
}
```

- 可用但窗口内没有记录：`count: 0`，详情 `items: []`。这只能说明没有收到有效上报，不能证明所有客户端已断开。
- 数据源不可用：`online: null`，仍尽可能返回当前会话 ID。不能把读取失败当作零。反之，当前会话未知时仍可展示 IP。
- 无扩展或版本未知：主题隐藏在线功能，保留原有套餐限制和登录列表。未标注当前会话时，不提供批量退出。

## 谁负责退出登录

主题使用原版 `GET /api/v1/user/getActiveSession` 和 `POST /api/v1/user/removeActiveSession`（`session_id` 为明确的本人会话 ID）。插件不删除会话、不重置订阅、不封禁 IP。登录会话与节点 IP 没有一一对应关系；退出登录不会断开已有代理连接，删除 Redis 记录也不会踢出客户端。共享网络、双栈和切换网络都会造成 IP 数与设备台数不同。

## 联调验收

- [ ] 原版未安装、插件启用、禁用和卸载四种状态下，原始订阅、套餐与登录流程正常；不携带参数时无扩展字段。
- [ ] 同账号两个浏览器登录，各自得到自己的会话 ID；另一账号或伪造 `user_id` 不得读取任何其他账号数据；未认证请求被原面板拒绝。
- [ ] 用测试数据验证同 IP 多节点、IPv6、过期/边界记录、节点改名或下架、空结果、超过 100 个 IP、Redis 不可用；摘要与详情在同一快照计数一致。
- [ ] 真实测试节点启用 HTTP `alive` 或 WebSocket `report.devices` 后，使用测试账号连接与断开，核对 IP、可见节点和上报时间，等待上报窗口结束后复查。明确记录没有上报能力的节点版本。
- [ ] 主题测试：仅退出已确认的目标，刷新列表核验结果，当前会话受保护；不把 IP 明细标为具体物理设备，不出现“断开节点”操作。
