// Run before the page is painted so a saved theme survives navigation.
const root = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');
let dark = false;
try {
  dark = localStorage.getItem('theme') === 'dark';
} catch {
  // Storage may be disabled. The switch still works for this page.
}

function applyTheme() {
  root.dataset.theme = dark ? 'dark' : 'light';
  themeColor.content = dark ? '#131417' : '#fafaf8';
}

applyTheme();
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.theme');
  toggle.hidden = false;
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.addEventListener('click', () => {
    dark = !dark;
    applyTheme();
    toggle.setAttribute('aria-pressed', String(dark));
    try {
      localStorage.setItem('theme', root.dataset.theme);
    } catch {
      // The preference only lasts for this page.
    }
  });
});
