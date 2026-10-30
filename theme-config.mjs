const input = (field_name, label, default_value = '', placeholder = '') => ({ field_name, label, field_type: 'input', default_value, placeholder });
const area = (field_name, label, default_value = '', placeholder = '') => ({ ...input(field_name, label, default_value, placeholder), field_type: 'textarea' });
const select = (field_name, label, default_value, select_options) => ({ field_name, label, field_type: 'select', default_value, select_options });
export const themeConfig = {
  name: 'MESL', description: 'Whale Network · 岩蓝与雾白配色，含旋转地球与流动连接动画、可配置落地页、按需弹出验证和订阅购买流程。适配 Xboard v20261022-935522d。', version: '1.0.6', images: '',
  configs: [
    input('brand_name', '品牌名称（留空读取站点名称）', 'Whale Network'),
    input('logo_url', '品牌 Logo URL（留空读取站点 Logo）', '', 'https://example.com/logo.svg'),
    select('appearance', '默认外观', 'light', { light: '浅色', dark: '深色', system: '跟随系统' }),
    select('accent', '主题色', 'blue', { blue: '岩蓝', slate: '石墨灰', forest: '松针绿' }),
    input('auth_title', '登录侧栏标题', '全球网络，重新定义'),
    area('auth_description', '登录侧栏介绍', '企业级全球网络服务，为远程办公、高清影音与游戏娱乐带来稳定、低延迟的连接体验。'),
    area('auth_features', '登录侧栏特点（每行一条）', '全平台客户端支持，轻松连接\n全球多地区接入，按需选择节点\n在线工单支持，问题及时响应'),
    input('email_suffixes', '注册邮箱快捷后缀（逗号分隔）', 'gmail.com,outlook.com,qq.com,163.com', '有后台邮箱白名单时自动优先使用白名单；登录不受此限制'),
    input('terms_url', '服务条款 URL（留空读取 Xboard 设置）'),
    input('support_url', '联系客服 URL（选填）'),
    input('copyright', '页脚版权文案（留空自动生成）'),
    select('landing_enabled', '启用落地页', '1', { '1': '开启：首页显示落地页', '0': '关闭：首页显示登录' }),
    select('landing_motion', '落地页观赏动画', 'standard', { standard: '标准：旋转地球、流动连接与环境动画', subtle: '轻柔：较慢的动画节奏', off: '关闭：保留静态画面' }),
    input('landing_eyebrow', '落地页顶部短句', '为每一次连接，做好准备'),
    input('landing_title', '落地页主标题（用 | 换行）', '连接世界，|从容一点。'),
    area('landing_description', '落地页介绍', '从日常浏览到远程协作，让稳定、流畅的网络成为理所当然。简单设置，即刻出发。'),
    input('landing_primary_text', '落地页主按钮', '开始使用'),
    input('landing_secondary_text', '落地页次按钮', '查看套餐'),
    input('landing_notice', '落地页公告（留空隐藏）', '一处订阅，连接你的所有设备。'),
    area('landing_features', '落地页服务特点（JSON 数组）', JSON.stringify([
      { title: '稳定，始终在线', text: '精心优化的网络线路，让日常浏览和远程协作保持流畅。', icon: 'activity' },
      { title: '简单，恰到好处', text: '选择套餐、导入订阅、开启连接。把时间留给更重要的事。', icon: 'command' },
      { title: '多端，随时随地', text: '兼容主流平台与订阅客户端，在熟悉的设备上继续你的工作。', icon: 'devices' }
    ], null, 2)),
    select('landing_show_plans', '落地页展示套餐（自动读取后台）', '1', { '1': '展示', '0': '隐藏' }),
    input('landing_plans_title', '落地页套餐区标题', '合适的选择，就够了。'),
    input('landing_recommended_plan', '推荐套餐 ID（选填）'),
    area('landing_faq', '落地页常见问题（JSON 数组）', JSON.stringify([
      { question: '如何开始使用？', answer: '创建账号后，选择合适的套餐。在用户中心复制订阅地址，导入支持的客户端即可使用。' },
      { question: '支持哪些设备？', answer: '支持 Windows、macOS、iOS、Android 等平台上的兼容客户端，具体操作请查看用户中心的使用文档。' },
      { question: '套餐流量何时重置？', answer: '以所购套餐的规则为准。你可以在用户中心查看当前流量用量、到期时间及流量重置时间。' },
      { question: '遇到问题怎么办？', answer: '登录用户中心提交工单，并描述设备、客户端和问题现象，我们会通过工单回复。' }
    ], null, 2)),
    input('landing_footer_note', '落地页底部短句', '好的连接，让一切更简单。'),
    input('currency_symbol', '公开套餐货币符号（用户中心优先读取后台币种）', '¥'),
    input('api_base', 'API 地址（同域部署保持默认）', '/api/v1', '跨域部署填写 https://面板域名/api/v1；面板需允许该前端域名 CORS'),
    area('client_links', '客户端下载链接（JSON 数组，选填）', '[]', '[{"name":"Windows 客户端","url":"https://example.com/download"}]')
  ]
};
export const defaults = Object.fromEntries(themeConfig.configs.map(c => [c.field_name, c.default_value]));
