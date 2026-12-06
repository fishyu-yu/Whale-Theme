/* Apply an explicit preference before the stylesheet paints. */
try {
  const appearance = localStorage.getItem("wn-legal-theme");
  if (appearance === "light" || appearance === "dark") {
    document.documentElement.dataset.theme = appearance;
  }
} catch {
  // The CSS follows the device preference when storage is unavailable.
}
