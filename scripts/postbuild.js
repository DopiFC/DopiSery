import fs from 'fs';
import path from 'path';

const distDir = path.resolve('dist');
const docsDir = path.resolve('docs');
const indexPath = path.join(distDir, 'index.html');

// Clean routes matching src/routes/routes.ts
const ROUTE_SLUGS = [
  'pdftoword',
  'wordtopdf',
  'protectpdf',
  'mergepdf',
  'splitpdf',
  'compresspdf',
  'organizepdf',
  'watermark',
  'pagenumber',
  'imagetopdf',
  'extracttext',
  'wordcounter',
  'qrcode',
  'mergeexcel',
  'finance',
  'finance/loan-calculator',
  'finance/investment-calculator',
  'library',
  'guide',
  'terms',
];

if (fs.existsSync(indexPath)) {
  // 1. Create dist/404.html so any arbitrary URL or subpath fallback loads the SPA
  fs.copyFileSync(indexPath, path.join(distDir, '404.html'));
  console.log('✓ Created dist/404.html for GitHub Pages SPA fallback');

  // 2. Create static HTML copies for every clean route (including nested /finance/* routes -> HTTP 200)
  for (const slug of ROUTE_SLUGS) {
    // <slug>.html serves clean URL /DopiSery/<slug> with HTTP 200 and no trailing slash redirect on GitHub Pages
    const directHtmlPath = path.join(distDir, `${slug}.html`);
    fs.mkdirSync(path.dirname(directHtmlPath), { recursive: true });
    fs.copyFileSync(indexPath, directHtmlPath);

    // <slug>/index.html handles direct trailing-slash requests /DopiSery/<slug>/ with HTTP 200
    const subDir = path.join(distDir, slug);
    fs.mkdirSync(subDir, { recursive: true });
    fs.copyFileSync(indexPath, path.join(subDir, 'index.html'));
  }
  console.log(`✓ Created HTTP 200 route HTML pages for ${ROUTE_SLUGS.length} clean routes`);
}

// 3. Ensure .nojekyll in root, dist, and docs
fs.writeFileSync('.nojekyll', '# Disable Jekyll\n', 'utf8');
if (fs.existsSync(distDir)) {
  fs.writeFileSync(path.join(distDir, '.nojekyll'), '# Disable Jekyll\n', 'utf8');
}

// 4. Sync dist to docs folder so users can choose "Deploy from branch -> /docs"
if (fs.existsSync(distDir)) {
  fs.rmSync(docsDir, { recursive: true, force: true });
  fs.cpSync(distDir, docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, '.nojekyll'), '# Disable Jekyll\n', 'utf8');
  console.log('✓ Synced dist/ to docs/ for direct branch /docs deployment');
}
