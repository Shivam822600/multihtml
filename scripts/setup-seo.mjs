import { readFile, readdir, stat, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const previewImage = '/assets/social-preview.jpg';
const oldTags = /\n?[ \t]*<(?:link rel="canonical"|meta property="og:(?:url|image(?::[a-z_]+)?)")[^>]*>/gi;

function httpsOrigin(input) {
  const message = 'Supply the public HTTPS origin as an argument or run the build on Netlify.';
  let url;
  try {
    url = new URL(input);
  } catch {
    throw Error(message);
  }
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw Error(message);
  }
  return url.origin;
}

function escapeMarkup(value) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

async function build() {
  const origin = httpsOrigin(process.argv[2] ?? process.env.URL);
  const imageFile = await stat(new URL(previewImage.slice(1), root));
  if (!imageFile.isFile()) throw Error('Missing social preview image.');
  const image = escapeMarkup(new URL(previewImage, origin).href);
  const paths = [
    ...await readdir(root),
    ...(await readdir(new URL('tools/', root))).map(name => 'tools/' + name),
  ].filter(name => name.endsWith('.html')).sort();

  const robotsFile = new URL('robots.txt', root);
  const robots = (await readFile(robotsFile, 'utf8')).replace(/^Sitemap:.*(?:\r?\n|$)/gim, '').trimEnd();
  const pages = [];
  for (const path of paths) {
    const file = new URL(path, root);
    const html = await readFile(file, 'utf8');
    if (/<meta name="robots" content="[^"]*\bnoindex\b/i.test(html)) continue;
    if (!/<\/head>/i.test(html)) throw Error('Missing head in ' + path);
    const canonical = escapeMarkup(new URL(path === 'index.html' ? '/' : '/' + path, origin).href);
    const tags = [
      '<link rel="canonical" href="' + canonical + '">',
      '<meta property="og:url" content="' + canonical + '">',
      '<meta property="og:image" content="' + image + '">',
      '<meta property="og:image:type" content="image/jpeg">',
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      '<meta property="og:image:alt" content="Everyday Tools homepage with a search box and tool categories">',
    ];
    pages.push({
      canonical,
      file,
      html: html.replace(oldTags, '').replace(/[ \t\r\n]*<\/head>/i, '\n' + tags.join('\n') + '\n</head>'),
    });
  }

  const entries = pages.map(({ canonical }) => '  <url><loc>' + canonical + '</loc></url>');
  const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>', ''].join('\n');
  await Promise.all(pages.map(({ file, html }) => writeFile(file, html)));
  await writeFile(new URL('sitemap.xml', root), sitemap);
  await writeFile(robotsFile, robots + '\nSitemap: ' + origin + '/sitemap.xml\n');
  console.log('Generated metadata and sitemap for ' + pages.length + ' indexable pages.');
}

try {
  await build();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
