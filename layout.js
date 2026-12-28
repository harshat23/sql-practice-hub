// The frame around every page: head, menu, footer and ad places.
const { highlight, esc } = require('../js/highlight.js');

// Small text format used in the data files: `code`, **bold**, *italic*.
const md = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
const plain = s => s.replace(/[`*]/g, '');
const codeBlock = sql => `<pre class="code" tabindex="0"><code>${highlight(sql)}</code></pre>`;
const embed = (id, data) => `<script type="application/json"${id ? ` id="${id}"` : ''}>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const MENU = [
  ['index.html', 'Home'], ['learn.html', 'Learn SQL'], ['practice.html', 'Practice'], ['challenges.html', 'Challenges'],
  ['interview.html', 'Interview Questions'], ['about.html', 'About']
];
const TOOLS = [['playground.html', 'Playground'], ['quiz.html', 'Quiz'], ['dashboard.html', 'My progress']];

const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="6" fill="#ffb84d"/><path d="M7 9h18M7 16h7M7 23h7" stroke="#1b1405" stroke-width="3.2" stroke-linecap="round"/><path d="M18 14.5v9l7-4.5z" fill="#1b1405"/></svg>';

function createLayout(config) {
  const site = config.siteUrl ? config.siteUrl.replace(/\/?$/, '/') : '';
  const client = config.adsenseClient;

  // Without an ad slot number, only the comment and an empty box are written. An empty box takes no space.
  function adSpace(name) {
    const slot = client && config.adSlots[name];
    const unit = slot
      ? `<p class="ad-label">Advertisement</p><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(client)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle = window.adsbygoogle || []).push({});</script>`
      : '';
    return `
<!-- AD SPACE: ${name}. After AdSense approval, put the ad slot number in site.config.json and build again,
     or paste the responsive ad unit code inside this box. See README.md, "Add Google AdSense". -->
<div class="ad-space" data-ad-space="${name}">${unit}</div>`;
  }

  // page: { path, title, desc, body, scripts, data, section, type, noindex }
  function render(page) {
    const base = '../'.repeat(page.path.split('/').length - 1);
    const url = site + (page.path === 'index.html' ? '' : page.path);
    const link = ([href, text]) => `<li><a href="${base}${href}"${(page.section || page.path) === href ? ' aria-current="page"' : ''}>${text}</a></li>`;
    const crumbs = page.crumbs ? `<nav class="crumbs" aria-label="Breadcrumb"><ol>${page.crumbs.map(([h, t]) => `<li>${h ? `<a href="${base}${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}</li>`).join('')}</ol></nav>` : '';
    const data = (page.data || []).slice();
    if (site && page.crumbs) {
      data.push({ '@type': 'BreadcrumbList', itemListElement: page.crumbs.map(([h, t], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: h ? site + (h === 'index.html' ? '' : h) : url })) });
    }
    return `<!DOCTYPE html>
<html lang="en" data-theme="dark" data-base="${base}">
<head>
<meta charset="utf-8">
${page.headFirst || ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.desc)}">
${page.noindex ? '<meta name="robots" content="noindex">' : ''}
${site && !page.noindex ? `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">\n<meta property="og:image" content="${esc(site)}assets/social-card.png">\n<meta name="twitter:card" content="summary_large_image">` : ''}
<meta property="og:site_name" content="SQL Practice Hub">
<meta property="og:type" content="${page.type || 'website'}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.desc)}">
<meta name="theme-color" content="#0f1a22">
<link rel="icon" href="${base}assets/logo.svg" type="image/svg+xml">
<link rel="preload" href="${base}assets/fonts/ibm-plex-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}css/style.css">
<link rel="stylesheet" href="${base}css/responsive.css">
<script>try{var t=localStorage.getItem('sql-practice-hub:theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
<!-- ADSENSE CODE: the AdSense script belongs here, on every page. Set "adsenseClient" in site.config.json and build again. -->
${client ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(client)}" crossorigin="anonymous"></script>` : ''}
${data.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap">
<a class="logo" href="${base}index.html">${LOGO}SQL Practice Hub</a>
<nav id="menu" aria-label="Main"><ul>${MENU.map(link).join('')}</ul><ul>${TOOLS.map(link).join('')}</ul></nav>
<button id="theme" type="button" aria-label="Switch to light mode"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button>
<button id="menu-button" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
</div></header>
<main id="main" tabindex="-1">
${page.wide ? page.body : `<div class="wrap page">${crumbs}${page.body}</div>`}
</main>
<footer class="site-foot"><div class="wrap">
<div class="foot">
<div><a class="logo" href="${base}index.html">${LOGO}SQL Practice Hub</a><p class="muted" style="margin-top:14px">Free SQL lessons and practice that run in your browser. No account is needed.</p></div>
<nav aria-labelledby="f1"><h2 id="f1">Learn</h2><ul>${[['learn.html', 'SQL lessons'], ['playground.html', 'Playground'], ['interview.html', 'Interview questions']].map(link).join('')}</ul></nav>
<nav aria-labelledby="f2"><h2 id="f2">Practise</h2><ul>${[['practice.html', 'Practice questions'], ['challenges.html', 'Challenges'], ['quiz.html', 'Quiz'], ['dashboard.html', 'My progress']].map(link).join('')}</ul></nav>
<nav aria-labelledby="f3"><h2 id="f3">Site</h2><ul>${[['about.html', 'About us'], ['contact.html', 'Contact us'], ['privacy-policy.html', 'Privacy policy'], ['terms.html', 'Terms and conditions'], ['disclaimer.html', 'Disclaimer']].map(link).join('')}</ul></nav>
</div>
<div class="foot-end"><p>Questions or a mistake to report? <a href="${base}contact.html">Contact us</a>.</p></div>
</div></footer>
${(page.embeds || []).join('\n')}
${['main', ...(page.scripts || [])].map(s => `<script src="${base}js/${s}.js"></script>`).join('\n')}
</body>
</html>
`;
  }
  return { render, adSpace, site };
}

module.exports = { createLayout, md, plain, codeBlock, embed, esc, highlight };
