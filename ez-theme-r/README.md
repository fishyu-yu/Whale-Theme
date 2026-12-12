# Whale Network Vue 应用

开发、测试与打包命令请在仓库根目录运行，见 [项目说明](../README.md)。[安装指南](../docs/INSTALL.md) 和 [验收清单](../docs/TESTING.md) 分别覆盖面板配置与示例数据测试。

- [src/main.js](src/main.js) 初始化主题。站点参数集中在 [src/config/whale.js](src/config/whale.js)。
- [src/views](src/views/) 按页面组织。首页的粒子、标题与线稿仅由首页加载。
- [src/components/common](src/components/common/) 提供导航、外观、语言、单选组和原生对话框。
- [src/assets/styles/whale.scss](src/assets/styles/whale.scss) 汇总共享样式。配色和布局变量位于 [共享控件样式](src/assets/styles/_controls.scss)。
- [theme-release.cjs](theme-release.cjs) 定义安装目录、公开路径和 ZIP 名称。GitHub Actions 使用 package-lock.json 安装依赖。

本项目基于 [EZ-THEME-R](https://github.com/codeman857/EZ-THEME-R)。上游说明保存在 [来源记录](../docs/UPSTREAM.md) 和 [原始 README](../docs/UPSTREAM-README.md)。
