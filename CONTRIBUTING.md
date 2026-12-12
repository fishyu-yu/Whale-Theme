# 开发与发布

在最新 `main` 上建立开发分支。根目录负责转发命令和验证安装包，应用代码、依赖和测试都放在 `ez-theme-r/`。从 [上游](docs/UPSTREAM.md) 同步时记录提交和手动合并内容。

## 改动检查

- 初次安装运行 `npm --prefix ez-theme-r ci --ignore-scripts`。修改页面后运行 `npm test`，再按 [验收清单](docs/TESTING.md) 检查交互。
- 保留源码、锁文件、所需素材和许可。依赖、构建产物、临时测试文件和密钥不进入提交。仓库中的 `ez-theme-r/.env.production` 只保留公开构建参数。
- 修改文档路径时同步检查 `ez-theme-r/scripts/package-xboard.cjs` 与 `scripts/verify-package.mjs`。发布包沿用 README.WHALE.md、CHANGELOG.WHALE.md 和 UPSTREAM.md 文件名。

## 主题发版

1. 同步根目录和 `ez-theme-r/` 的 package.json 与对应锁文件版本。更新 [变更记录](CHANGELOG.md) 与 [发布说明](RELEASE_NOTES.md)。
2. 在仓库根目录运行 `npm run release`。核对 ZIP、版本、默认外观和 SHA-256。
3. 提交 PR，在检查通过后合并。核对合并提交的构建结果，为该提交推送与包版本一致的 `v<版本号>` 标签。
4. [GitHub Actions](.github/workflows/release.yml) 在 PR、主分支推送和手动运行时构建，在版本标签推送时创建正式 Release。下载发布附件，对照随附的 SHA256SUMS.txt 核验。可选后端补丁单独打包。

发布到 GitHub 后，实际站点安装和生产验收仍需单独完成。
