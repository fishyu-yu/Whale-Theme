# Xboard 登录设备后端补丁 v1.0.0

适用基线：[cedar2025/Xboard `935522d28bbeb666824facd8bdd674db8ab37df1`](https://github.com/cedar2025/Xboard/commit/935522d28bbeb666824facd8bdd674db8ab37df1)。这是 **Xboard 后端源码补丁**，不适用于主题/App 目录。其他提交、发行镜像或定制分支必须单独核对，不要强制套用。

## 接口约定

- 密码登录、注册后登录及快速/邮件登录链接的 `verify` 兑换在签发 Sanctum token 时记录信息。只生成链接、重定向或正常读取 API 不写入登录 IP/UA。现有 bearer 格式、权限、单 token 一年有效期及认证中间件不变。
- `GET /api/v1/user/getActiveSession` 沿用 Xboard 的成功响应封装，`data` 是当前账号的数组。每项只有 `id`, `ip`, `ua`, `client_type`, `created_at`, `login_at`, `expires_at`, `is_current`。日期是 UTC ISO 8601。会话过期时间取个人 token 与 `sanctum.expiration` 中较早的有效期限；已过期行不会返回。旧 token 保留已有的 `created_at`，其 `ip`、`ua`、`login_at` 不补填，类型显示为 `unknown`。只有请求实际使用的个人访问 token 标为 `is_current: true`。
- `POST /api/v1/user/removeActiveSession` 支持 JSON `{"session_id":"current"}` 或 `{"session_id":123}`（正整数或十进制整数字符串）。`current` 撤销认证请求实际使用的个人 token，无此类 token 时返回 403。指定别人的 ID 或不存在的 ID 与旧接口一致：成功返回但不删除任何记录；非法 ID 返回 422。
- IP 取经 Laravel `TrustProxies` 处理后的 `Request::ip()`，无有效 IPv4/IPv6 则为空。UA 最多保留 512 字节，拒绝无效 UTF-8 和控制字节（允许 HTTP 水平制表符）。`WhaleNetworkApp/1.0 (android)` 等原生标记优先；正常浏览器 UA 判为 `web`；旧 App 的固定 Chrome/Android UA 没有匹配的浏览器 `Sec-Fetch-Mode` 和 `Sec-Fetch-Site` 时保持 `unknown`。这些是可伪装的显示线索，**不用于权限控制**。列表代表账号尚未过期的登录凭据，不是物理设备清单、在线状态或当前网络位置。

## 安装（先在隔离环境验证）

在干净的官方 Xboard 源码工作树根目录操作。若 `HEAD` 与补丁基线不一致，或 `git apply --check` 失败，停止并核对版本。先备份目标数据库和应用镜像/源码，确认现有迁移已完成，并将新代码与未迁移的数据库隔离（维护窗口、暂停或摘除相关 web 实例）。

```bash
patch=/absolute/path/xboard-935522d-login-devices-v1.0.0.patch
migration=database/migrations/2026_11_20_000001_add_login_metadata_to_personal_access_tokens.php
git rev-parse HEAD
git apply --check "$patch"
git apply "$patch"
php artisan migrate --path="$migration" --force
php artisan migrate:status --path="$migration"
```

确认迁移已执行，再切换/重载 web 进程（Octane 可使用 `php artisan octane:reload`；容器按下一节处理）。用测试账号分别登录网页和 App，核对 IP 和类型；确认两枚 token 中只有当前请求 token 被标记为当前；用其中一枚请求撤销 `current` 后，确认另一枚仍有效。不要将 Authorization 或 IP/UA 数据公开到日志或截图。

### Docker、镜像重建及代理

- 官方 Docker 应用目录是 `/www`，源码由 Dockerfile 从上游克隆；仅修改宿主机源码再直接使用官方镜像构建流程，补丁不会自动进入镜像。应将补丁纳入自建镜像的源码构建步骤（固定上述提交，在 clone/submodule 后、装载应用前应用补丁），或使用受控的源码挂载方案。`docker exec` 修改运行中容器不会随镜像替换保留。多实例使用同一补丁，且数据库迁移成功后才将新实例接入流量；不要依赖容器启动或健康检查来代替迁移确认。
- 补丁不修改 `TrustProxies`、Caddy 或负载均衡配置。部署前用真实的代理链核对：只有实际受信的代理可以转发客户端地址，入口应去掉外部传入的转发头并按配置重建；禁止绕过入口直连内部应用端口。否则可能记录代理 IP 或不可信的转发值。确认数据库字符集能存储 Unicode（官方 MySQL 配置为 `utf8mb4`）。
- 记录的 IP/UA 随 token 行保存；撤销会删除相应行，过期行仅从接口过滤，不会被此补丁自动清理。部署方应沿用自己的保留和清理策略。

## 回滚

先摘除或停掉所有运行补丁的实例。**常规回滚只还原代码**，保留三个 nullable 列，这不会删除或重建 token 表。源码方式先 `git apply --reverse --check "$patch"`，通过后 `git apply --reverse "$patch"`；Docker 方式应切回已核对的旧镜像。旧版接口未限定输出字段，所以保留列时旧版仍可能返回本人行上的 `login_*` 字段；如果要求停止返回这些字段，保持摘流直到完成下面的列回滚。

如确实需要删除采集数据，先备份数据库，并从已打补丁的源码/镜像保存该迁移**原文件名**的副本到应用可读的绝对路径。确认没有任何实例再运行补丁代码、没有更新依赖这些列，核对 `migrations` 表中该迁移的批号。先预览，再执行，只针对该文件（`$db_batch` 替换为已核对批号，`$saved_migration` 为副本的绝对路径）：

```bash
php artisan migrate:rollback --realpath --path="$saved_migration" --batch="$db_batch" --force --pretend
php artisan migrate:rollback --realpath --path="$saved_migration" --batch="$db_batch" --force
```

预览应只移除 `login_ip`、`login_ua`、`login_client_type`。不要使用无 `--path` 的整批回滚、`migrate:reset` 或 `migrate:fresh`。列回滚会永久丢失这些登录元数据，不应删除 token 行；核对后再恢复旧版流量。

## 本地验证

使用独立的官方基线副本完成 `git apply --check`、应用、`git apply --reverse --check` 和反向应用。PHP 8.3.36 通过补丁内五个 PHP 文件和测试脚本语法检查。项目锁定的 Laravel 12.54.1、Sanctum 4.2.0、真实 Xboard 路由/校验/服务以及 SQLite 内存库运行六组测试（测试使用最小框架启动环境，不启动整个 Xboard）：

```bash
php /absolute/path/test-login-devices.php /absolute/path/patched-xboard
```

要求已开启 `pdo_sqlite` 并安装 Xboard 锁定的 Composer 依赖；也可将隔离依赖的 `vendor/autoload.php` 路径作为第二个参数传入。测试覆盖代理信任、UA、三种签发路径、旧数据、当前 token 身份、响应字段和所有者隔离、两类有效期、撤销及数据库迁移回滚。没有运行 Docker、MySQL/MariaDB 或线上流量；镜像替换、实际代理、数据库 DDL 和长驻进程重载仍应在部署环境验证。
