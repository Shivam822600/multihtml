# Everyday Tools

This repository contains the static site and its Netlify configuration. Connect it with a blank base directory. Netlify reads the build command and publish directory from **netlify.toml**. The build uses Netlify's main site URL to generate SEO metadata and a sitemap.

For a manual deploy, run **node scripts/setup-seo.mjs** with your actual public HTTPS origin as its argument, then upload the contents of this directory.
