// Shared header + footer. Add a page to the site by adding it to NAV.
const NAV = [['/', 'Home'], ['/work/', 'Work'], ['/blog/', 'Blog'], ['/life/', 'Life']];
const SOCIAL = [
  ['https://www.linkedin.com/in/jotishwar-mohan', 'LinkedIn', 'linkedin'],
  ['https://github.com/Jo-Mohan', 'GitHub', 'github'],
  ['mailto:jomohan1155@gmail.com', 'Email', 'gmail'],
  ['/assets/Jo_Mohan_Resume.pdf', 'Resume', 'adobeacrobatreader'],
];

const path = location.pathname.replace(/index\.html$/, '');
const isCurrent = (href) => (href === '/' ? path === '/' : path.startsWith(href));

document.querySelector('.site-header').innerHTML = `
  <nav class="navbar" aria-label="Main navigation">
    <a class="logo" href="/">Jo&nbsp;Mohan</a>
    <div class="navbar-end">
      <button class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">☰</button>
      <ul class="nav-links">${NAV.map(([href, label]) =>
        `<li><a href="${href}"${isCurrent(href) ? ' class="active" aria-current="page"' : ''}>${label}</a></li>`).join('')}
      </ul>
      <button class="theme-toggle" type="button" aria-label="Dark mode">
        <svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/></svg>
        <svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
    </div>
  </nav>`;

document.querySelector('.site-footer').innerHTML = `
  <nav class="social" aria-label="Social links">${SOCIAL.map(([href, label, icon]) =>
    `<a href="${href}"${href.startsWith('mailto') ? '' : ' target="_blank" rel="noopener noreferrer"'} aria-label="${label}">
      <img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/${icon}.svg" alt="" width="24" height="24">
    </a>`).join('')}
  </nav>`;

const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});

// Light or dark. A saved choice wins on every page; with none saved, the site follows the system setting.
// The snippet in each page's head applies it before anything paints; canvases redraw on 'themechange'.
const root = document.documentElement;
const themeToggle = document.querySelector('.theme-toggle');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const systemTheme = () => (systemDark.matches ? 'dark' : 'light');
const savedTheme = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };
const saveTheme = (theme) => {
  try {
    // Picking the same theme as the system means "follow the system" again.
    if (!theme || theme === systemTheme()) localStorage.removeItem('theme');
    else localStorage.setItem('theme', theme);
  } catch (e) {}
};
const applyTheme = (theme) => {
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  if (root.dataset.theme === theme) return;
  root.dataset.theme = theme;
  document.dispatchEvent(new Event('themechange'));
};
const syncTheme = () => applyTheme(savedTheme() || systemTheme());

syncTheme();
themeToggle.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  saveTheme(next);
  applyTheme(next);
});
// The system setting changed: follow it, and drop any older choice.
systemDark.addEventListener('change', () => { saveTheme(null); syncTheme(); });
// Another tab changed the theme.
addEventListener('storage', (e) => { if (e.key === 'theme' || e.key === null) syncTheme(); });
// Coming back with the back button restores the old page as it was; catch it up.
addEventListener('pageshow', (e) => { if (e.persisted) syncTheme(); });

// Colors for canvases, from the CSS variables of the current theme.
const themeColor = (name) => getComputedStyle(root).getPropertyValue(name).trim();
const themeList = (name) => themeColor(name).split(/\s+/);
