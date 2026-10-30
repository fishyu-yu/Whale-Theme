# Xboard 邮件 From 缺失补丁

适配核对版本：`v20261022-935522d`，默认 Docker 应用目录 `/www`。

此补丁处理 `An email must have a "From" or a "Sender" header.`，不修改人机验证、验证密钥、SMTP 密码、邮件模板或前端主题。

## 已确认与尚未确认

- 已核对该版本：人机验证失败会直接返回，不会创建 `SendEmailJob`；已经进入该任务并报 From 缺失的请求，已越过人机验证。
- 前端开关对比测试确认：Turnstile、reCAPTCHA v2/v3 均只增加对应令牌字段，API 地址、请求头及原有邮件参数一致。
- 后端 `MailService` 动态更新 `config('mail')` 后直接发送。Laravel 的 `MailManager` 会复用已经解析的 Mailer；仅更新配置不会同步改变该对象的全局发件人。这是代码层面确认的潜在失效路径。
- 尚未在生产容器复现开启/关闭人机验证的差异，不能认定人机验证开关造成了原邮件错误，也不能宣称已修复线上投递。
- 用户已确认：关闭的是 Turnstile 人机验证，恢复前也执行过队列重载/容器重启。因此这次恢复包含多个变量，不能据此判定 Turnstile 是原因。应在其他配置与进程状态不变时重新开启 Turnstile，并核对新请求和新邮件日志。

## 改动

在 `MailService::sendEmail()` 的发送阶段读取当前后台发件人配置，空值时记录明确错误，刷新默认 Mailer，并设置实际 Mailer 的全局 From。数据库自定义邮件和默认 Blade 邮件都经过这一步。

`xboard-935522d-mail-from.patch` 为可审阅的差异。`apply-mail-from-fix.php` 无额外依赖；默认仅检查兼容性与 PHP 语法。使用 `--apply` 时，先备份，再替换通过语法检查的文件。遇到不匹配的代码会停止。

## 在服务器应用

把 `apply-mail-from-fix.php` 上传到服务器任意目录，在该目录执行：

```bash
docker cp apply-mail-from-fix.php index-xboard-1:/tmp/apply-mail-from-fix.php
docker exec index-xboard-1 php /tmp/apply-mail-from-fix.php --check
```

检查结果为 `Compatible code and valid PHP syntax` 后应用：

```bash
docker exec index-xboard-1 php /tmp/apply-mail-from-fix.php --apply
docker exec -w /www index-xboard-1 php artisan horizon:terminate
```

官方 Docker 镜像由 Supervisor 重新拉起 Horizon。稍后确认：

```bash
docker exec -w /www index-xboard-1 php artisan horizon:status
```

显示运行后，使用测试账户重新申请新验证码，并核对收信结果和新生成的邮件日志。需要分别记录开启与关闭人机验证时同一次请求的接口响应、邮件日志 ID 和 `error`，才能判断是否还存在第二个问题。前端接口受理成功本身不代表队列投递成功。

脚本输出备份路径；回滚时将该备份恢复为 `MailService.php`，并重新加载 Horizon。容器内改动会在重建/升级镜像时丢失，长期修复应合入后端源码并构建镜像。

## 验证边界

本地已验证补丁在已核对源码上可应用并通过逆向检查，安装脚本的替换内容与补丁一致；三种令牌的实际请求序列化对比及其他前端自动测试共 26 项通过。当前工作区没有后端依赖、PHP 运行时或服务器连接，安装脚本执行、容器内 PHP 语法检查及实际邮件投递必须通过上述步骤验证。

参考：[Xboard 邮件入口](https://github.com/cedar2025/Xboard/blob/935522d/app/Http/Controllers/V1/Passport/CommController.php)、[邮件服务](https://github.com/cedar2025/Xboard/blob/935522d/app/Services/MailService.php)、[Laravel MailManager](https://github.com/laravel/framework/blob/12.x/src/Illuminate/Mail/MailManager.php)。
