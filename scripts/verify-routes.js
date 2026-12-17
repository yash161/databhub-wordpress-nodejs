const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const expectSiteUrl = (process.env.EXPECT_SITE_URL || 'https://datahubusa.com').replace(/\/+$/, '');

const routes = [
  '/', '/our-mission', '/core-values', '/our-team', '/giving-back',
  '/riskgrc', '/security', '/analytics', '/cloud-adoption', '/data-management',
  '/problem-solving', '/application-development', '/ibm-i-as400', '/ibm-power',
  '/hybrid-cloud-with-red-hat', '/grc-consulting', '/operation-risk-managment',
  '/it-governance', '/internal-audit', '/financial-control-management',
  '/data-privacy', '/business-continuity-managment', '/regulatory-compliance-management',
  '/banking', '/healthcare-3', '/insurance', '/energy', '/manufacturing',
  '/tellcumacation', '/retail', '/financial-services',
  '/partners', '/ibm', '/cisco', '/red-hat', '/vm-ware', '/aws-2', '/google-2',
  '/contact-2', '/form', '/news-blog', '/client-login', '/landing-page',
  '/transformation-hub',
  '/compliance-deadlines-2027',
  '/grc-audit-preparation-checklist',
  '/hipaa-security-rule-checklist',
  '/ibm-i-7-4-end-of-support',
  '/regulations-for-2023',
  '/the-transformation-of-mainframes-ibm-z-today-and-the-future-with-red-hat-ansible',
  '/cloud-native-applications',
  '/llm-serving-on-cpu-only-kubernetes-with-llama-cpp-15x-faster-ttft',
  '/sitemap.xml', '/robots.txt', '/llms.txt', '/nonexistent-page-404'
];

const noindexRoutes = new Set([
  '/our-team', '/form', '/client-login', '/landing-page',
  '/ibm', '/cisco', '/red-hat', '/vm-ware', '/aws-2', '/google-2'
]);

function fetchUrl(urlStr) {
  return new Promise((resolve, reject) => {
    const client = urlStr.startsWith('https:') ? https : http;
    client.get(urlStr, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).on('error', reject);
  });
}

function validateHtmlRoute(routePath, res) {
  const issues = [];
  if (routePath === '/nonexistent-page-404') {
    if (res.status !== 404) issues.push(`expected 404, got ${res.status}`);
    if (!/noindex/i.test(res.body)) issues.push('404 page missing noindex');
    return issues;
  }
  if (res.status !== 200) {
    issues.push(`expected 200, got ${res.status}`);
    return issues;
  }

  const titleMatch = res.body.match(/<title>([\s\S]*?)<\/title>/);
  const title = titleMatch ? titleMatch[1].replace(/&amp;/g, '&').trim() : '';
  if (!title) issues.push('missing <title>');

  const canonicalMatch = res.body.match(/<link rel="canonical" href="([^"]+)"/);
  const canonical = canonicalMatch ? canonicalMatch[1] : '';
  const expectedCanonical = expectSiteUrl + routePath;
  if (canonical !== expectedCanonical) {
    issues.push(`canonical mismatch: got "${canonical}", expected "${expectedCanonical}"`);
  }

  const ogUrlMatch = res.body.match(/<meta property="og:url" content="([^"]+)"/);
  if (!ogUrlMatch || ogUrlMatch[1] !== expectedCanonical) {
    issues.push(`og:url mismatch: got "${ogUrlMatch ? ogUrlMatch[1] : ''}"`);
  }

  const robotsMatch = res.body.match(/<meta name="robots" content="([^"]+)"/);
  const robotsContent = robotsMatch ? robotsMatch[1] : '';
  if (noindexRoutes.has(routePath)) {
    if (!robotsContent.includes('noindex')) issues.push('expected noindex meta tag');
  } else {
    if (!robotsContent.includes('index') || robotsContent.includes('noindex')) {
      issues.push(`unexpected robots content: "${robotsContent}"`);
    }
    if (title.length < 30 || title.length > 60) {
      issues.push(`title length ${title.length} outside 30-60 (${title})`);
    }
    const descMatch = res.body.match(/<meta name="description" content="([^"]*)"/);
    const desc = descMatch ? descMatch[1].replace(/&amp;/g, '&').trim() : '';
    if (desc.length < 120 || desc.length > 160) {
      issues.push(`description length ${desc.length} outside 120-160`);
    }
  }

  const mainMatch = res.body.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  const mainHtml = mainMatch ? mainMatch[1] : res.body;
  const headings = [...mainHtml.matchAll(/<h([1-6])\b/g)].map(m => Number(m[1]));
  const h1Count = headings.filter(h => h === 1).length;
  if (h1Count !== 1) issues.push(`expected 1 H1 in <main>, found ${h1Count}`);
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] - headings[i - 1] > 1) {
      issues.push(`heading level skip h${headings[i - 1]}->h${headings[i]}`);
    }
  }

  if (/wp-content\/uploads/i.test(res.body)) {
    issues.push('contains legacy /wp-content/uploads/ URL');
  }

  // Verify local image/video/poster references exist on disk
  const assetRefs = [
    ...[...res.body.matchAll(/<(?:img|source)\b[^>]*\bsrc="(\/images\/[^"]+)"/g)].map(m => m[1]),
    ...[...res.body.matchAll(/<video\b[^>]*\bposter="(\/images\/[^"]+)"/g)].map(m => m[1]),
    ...[...res.body.matchAll(/url\('?(\/images\/[^')]+)'?\)/g)].map(m => m[1])
  ];
  const publicDir = path.join(__dirname, '..', 'public');
  [...new Set(assetRefs)].forEach(ref => {
    const cleanRef = ref.split('?')[0];
    if (!fs.existsSync(path.join(publicDir, cleanRef))) {
      issues.push(`missing asset on disk: ${cleanRef}`);
    }
  });

  const jsonLds = [...res.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (jsonLds.length < 2) issues.push(`expected >=2 JSON-LD blocks, got ${jsonLds.length}`);
  for (const m of jsonLds) {
    try {
      const parsed = JSON.parse(m[1]);
      if (parsed['@type'] === 'BreadcrumbList' && Array.isArray(parsed.itemListElement)) {
        parsed.itemListElement.forEach((item, idx) => {
          if (idx < parsed.itemListElement.length - 1 && !item.item) {
            issues.push(`BreadcrumbList position ${item.position} missing item URL`);
          }
        });
      }
    } catch (e) {
      issues.push(`invalid JSON-LD: ${e.message}`);
    }
  }

  return issues;
}

async function runAll() {
  const results = await Promise.all(routes.map(async (routePath) => {
    try {
      const res = await fetchUrl(`${baseUrl}${routePath}`);
      let issues = [];
      if (routePath === '/sitemap.xml') {
        if (res.status !== 200) issues.push(`status ${res.status}`);
        if (res.body.includes('www.datahubusa.com')) issues.push('sitemap still references www');
        if (!res.body.includes(`${expectSiteUrl}/`)) issues.push('sitemap missing apex loc');
      } else if (routePath === '/robots.txt') {
        if (res.status !== 200) issues.push(`status ${res.status}`);
        if (!res.body.includes(`Sitemap: ${expectSiteUrl}/sitemap.xml`)) issues.push('robots.txt missing canonical Sitemap');
      } else if (routePath === '/llms.txt') {
        if (res.status !== 200) issues.push(`status ${res.status}`);
        if (res.body.includes('www.datahubusa.com')) issues.push('llms.txt still references www');
      } else {
        issues = validateHtmlRoute(routePath, res);
      }
      return { path: routePath, status: res.status, ok: issues.length === 0, issues };
    } catch (err) {
      return { path: routePath, status: 'ERROR', ok: false, issues: [err.message] };
    }
  }));

  let passed = 0, failed = 0;
  console.log(`\n=== ROUTE & SEO VERIFICATION (${baseUrl}) ===`);
  results.sort((a, b) => a.path.localeCompare(b.path)).forEach(r => {
    if (r.ok) passed++;
    else failed++;
    const extra = r.issues.length ? ` -> ${r.issues.join('; ')}` : '';
    console.log(`  ${r.ok ? '✓' : '✗'} [${r.status}] ${r.path}${extra}`);
  });
  console.log(`\nTotal: ${routes.length} | Passed: ${passed} | Failed: ${failed}`);
  process.exit(failed > 0 ? 1 : 0);
}

runAll();
