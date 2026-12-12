export const APPEARANCE_KEY = 'whale-appearance';
export const SYSTEM_THEME_QUERY = '(prefers-color-scheme: dark)';
const modes = new Set(['system','light','dark']);

// Own the browser preference and palette once; every view reads the same state.
export function createThemeController({config, window:win, document:doc, storage, onChange=()=>{}}) {
  const media = win.matchMedia?.(SYSTEM_THEME_QUERY);
  const fallback = modes.has(config.defaultAppearance) ? config.defaultAppearance : 'system';
  function readAppearance() {
    try {
      const saved = storage.getItem(APPEARANCE_KEY);
      if (modes.has(saved)) return saved;
    } catch { /* Device appearance still works when storage is unavailable. */ }
    return fallback;
  }
  let appearance = readAppearance(), active = false;
  const resolve = () => appearance === 'system' ? (media?.matches ? 'dark' : 'light') : appearance;
  let theme = resolve();
  const getSnapshot = () => ({appearance,theme});
  function apply() {
    theme = resolve();
    const palette = config[theme];
    doc.body.classList.toggle('dark-theme',theme === 'dark');
    doc.documentElement.style.setProperty('color-scheme',theme);
    doc.documentElement.setAttribute('data-theme', theme); // Liquid Glass follows the resolved preference.
    const variables = {
      '--theme-color':palette.primaryColor,'--theme-color-rgb':palette.primaryColorRgb,
      '--theme-hover-color':palette.primaryColorHover,'--primary-color-hover':palette.primaryColorHover,
      '--background-color':palette.backgroundColor,'--card-background':palette.cardBackground,
      '--text-color':palette.textColor,'--secondary-text-color':palette.secondaryTextColor,
      '--border-color':palette.borderColor,'--shadow-color':palette.shadowColor,
    };
    for (const [name,value] of Object.entries(variables)) doc.body.style.setProperty(name,value);
    // Existing integrations read the resolved color here; this is not a preference.
    try { storage.setItem('theme',theme); } catch { /* Keep the live state in memory. */ }
    try { win.$chatwoot?.setColorScheme?.(theme); } catch { /* A widget must not block the page theme. */ }
    onChange(getSnapshot());
  }
  function setAppearance(value) {
    if (!modes.has(value)) return;
    appearance = value;
    try { storage.setItem(APPEARANCE_KEY,value); } catch { /* Keep the live state in memory. */ }
    apply();
  }
  function systemChanged() { if (appearance === 'system') apply(); }
  function storageChanged(event) {
    if (event.key === APPEARANCE_KEY || event.key === null) {
      appearance = readAppearance();
      apply();
    }
  }
  function start() {
    if (active) return;
    active = true;
    appearance = readAppearance();
    if (media?.addEventListener) media.addEventListener('change',systemChanged);
    else media?.addListener?.(systemChanged);
    win.addEventListener('storage',storageChanged);
    apply();
  }
  function stop() {
    if (!active) return;
    active = false;
    if (media?.removeEventListener) media.removeEventListener('change',systemChanged);
    else media?.removeListener?.(systemChanged);
    win.removeEventListener('storage',storageChanged);
  }
  return {getSnapshot,start,stop,setAppearance,toggleTheme:()=>setAppearance(theme === 'dark' ? 'light' : 'dark')};
}
