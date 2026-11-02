# Git 与发版约定

## 分支和提交

- `main` 保存可构建的版本。开发分支使用 `feat/简短名称`、`fix/简短名称` 或 `docs/简短名称`。
- 提交信息采用 `类型: 简短说明`，例如 `fix: 修复验证码弹窗关闭状态`。常用类型为 `feat`、`fix`、`docs`、`test`、`refactor`、`chore`。
- 提交源码、锁文件、测试及必要素材；不要提交 `node_modules/`、`dist/`、`.output/`、`release/`、`.qa/`、密钥或本地环境文件。`ez-theme-r/.env.production` 是不含密钥的构建配置，作为例外纳入版本控制。
- `ez-theme-r/` 已作为普通目录纳入本仓库。上游基线由 `ez-theme-r/UPSTREAM.md` 记录；更新上游时先记录新提交哈希和合并说明。

## 发版

1. 更新根目录与 `ez-theme-r/` 的 `package.json`、对应锁文件、`ez-theme-r/CHANGELOG.WHALE.md` 和 `RELEASE_NOTES.md`，保持版本一致。
2. 运行 `npm --prefix ez-theme-r ci --ignore-scripts` 和 `npm run release`，核对 `release/SHA256SUMS.txt`。
3. 提交并推送 `main`。为同一提交创建并推送 `v<版本号>` 标签，例如 `v2.1.6`。
4. GitHub Actions 在每次推送和手动运行时提供可下载的构建产物；版本标签会自动创建 GitHub Release，附上安装 ZIP 和 SHA-256 文件。

GitHub 仓库需要启用 Actions，且允许工作流使用 `GITHUB_TOKEN` 创建 Release。安装包内容由 `scripts/verify-package.mjs` 检查；实际 Xboard 站点仍需按主题说明完成集成验证。
