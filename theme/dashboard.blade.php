@php
  $displayBrand = trim((string) ($theme_config['brand_name'] ?? ''));
  if ($displayBrand === '') $displayBrand = trim((string) ($title ?? ''));
  if ($displayBrand === '' || strcasecmp($displayBrand, 'MESL') === 0) $displayBrand = 'Whale Network';
@endphp
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="{{ $description }}">
  <meta name="color-scheme" content="light dark">
  <title>{{ $displayBrand }}</title>
  <link rel="icon" type="image/svg+xml" href="/theme/{{ $theme }}/assets/favicon.svg">
  <link rel="stylesheet" href="/theme/{{ $theme }}/assets/app.css?v=1.0.6">
</head>
<body>
  <div id="app"><!-- MESL_BOOT_LOADER --></div>
  <div id="toast" role="status" aria-live="polite"></div>
  <div id="modal-root"></div>
  <script>
    window.MESL_CONFIG = @json($theme_config ?? []);
    window.MESL_SITE = @json(['title' => $displayBrand, 'logo' => $logo ?? '', 'description' => $description ?? '']);
  </script>
  <script type="module" src="/theme/{{ $theme }}/assets/app.js?v=1.0.6"></script>
  <noscript>请启用 JavaScript 以使用本站。</noscript>
</body>
</html>
