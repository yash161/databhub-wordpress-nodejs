const express = require('express');
const router = express.Router();
const seoData = require('../data/seo.json');
const blogPosts = require('../data/blog-posts.json');

// Common/legacy URLs people (and old WordPress links) use -> real pages
const legacyRedirects = {
  '/contact': '/contact-2',
  '/contact-us': '/contact-2',
  '/blog': '/news-blog',
  '/news': '/news-blog',
  '/healthcare': '/healthcare-3',
  '/about': '/our-mission',
  '/about-us': '/our-mission'
};

// 301 trailing-slash URLs (old WordPress format) and legacy slugs to one canonical URL
router.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  let target = req.path;
  if (target.length > 1 && target.endsWith('/')) target = target.replace(/\/+$/, '');
  if (legacyRedirects[target.toLowerCase()]) target = legacyRedirects[target.toLowerCase()];
  if (target === req.path) return next();
  const query = req.originalUrl.slice(req.path.length);
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
  res.redirect(301, (target || '/') + query);
});

function canonicalSiteUrl() {
  return (process.env.SITE_URL || 'https://datahubusa.com')
    .replace('://www.datahubusa.com', '://datahubusa.com')
    .replace(/\/+$/, '');
}

// robots.txt
router.get('/robots.txt', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000');
  res.type('text/plain');
  const siteUrl = res.locals.siteUrl || canonicalSiteUrl();
  res.send(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /debug-env

User-agent: Googlebot
Allow: /
Disallow: /api/

User-agent: Bingbot
Allow: /
Disallow: /api/

User-agent: Applebot
Allow: /
Disallow: /api/

User-agent: OAI-SearchBot
Allow: /
Disallow: /api/

User-agent: ChatGPT-User
Allow: /
Disallow: /api/

User-agent: Claude-SearchBot
Allow: /
Disallow: /api/

User-agent: Claude-User
Allow: /
Disallow: /api/

User-agent: PerplexityBot
Allow: /
Disallow: /api/

Sitemap: ${siteUrl}/sitemap.xml
`);
});

// sitemap.xml (indexable pages only)
router.get('/sitemap.xml', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000');
  const siteUrl = res.locals.siteUrl || canonicalSiteUrl();
  const postDates = {};
  blogPosts.forEach(post => { postDates['/' + post.slug] = String(post.date).split(' ')[0]; });

  const urls = Object.keys(seoData)
    .filter(path => !seoData[path].noindex)
    .map(path => {
      const modDate = seoData[path].lastmod || postDates[path];
      const lastmod = modDate ? `\n    <lastmod>${modDate}</lastmod>` : '';
      return `  <url>
    <loc>${siteUrl}${path}</loc>${lastmod}
  </url>`;
    });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  res.type('application/xml');
  res.send(xml);
});

module.exports = router;
