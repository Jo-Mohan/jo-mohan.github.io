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
    <button class="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">☰</button>
    <ul class="nav-links">${NAV.map(([href, label]) =>
      `<li><a href="${href}"${isCurrent(href) ? ' class="active" aria-current="page"' : ''}>${label}</a></li>`).join('')}
    </ul>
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
