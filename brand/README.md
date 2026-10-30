# Whale Network Logo

原创极简鲸鱼标识：仅用直线描边，保留尾鳍、鲸身、胸鳍和短线眼睛。无渐变、无填充、无曲线。

- `Whale-Network-logo.svg`：深色线条，透明背景，用于浅色背景。
- `Whale-Network-logo-white.svg`：浅色线条，透明背景，用于深色背景。
- `Whale-Network-logo-preview.svg`：深浅色及品牌青色应用预览。

基础画布 48 × 48，线宽 2，等比缩放；界面推荐尺寸 28–40 px。四周至少保留约一条尾鳍宽度的空间。不要拉伸或为线条添加阴影。

主题的 `BrandLogo.vue` 使用同一 SVG 轮廓作为遮罩，直接继承文字颜色。网站图标按设备主题切换深浅线条。后台自定义 Logo 继续显示原图，加载失败时回退到默认鲸鱼。
