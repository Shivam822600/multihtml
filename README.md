# Everyday Tools

This repository contains the static site and its Netlify configuration. Connect it with a blank base directory. Netlify reads the build command and publish directory from **netlify.toml**. The build uses Netlify's main site URL to generate SEO metadata and a sitemap.

For a manual deploy, run **node scripts/setup-seo.mjs** with your actual public HTTPS origin as its argument, then upload the contents of this directory.

The root **ads.txt** contains the site's AdSense publisher entry. After deploying, confirm that `/ads.txt` serves this file, then use the Ads.txt snippet verification option in AdSense and request a site review. This file does not enable live ads; ad code and the applicable privacy and consent setup are still needed before serving ads.
