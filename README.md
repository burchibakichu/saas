# Northwind website

Full-stack starter: static SEO-first frontend, Node/Express API, PostgreSQL, nginx, Docker.

## Structure
```
northwind/
├─ server/
│  ├─ index.js        Express app: security headers, gzip, rate limits, caching, graceful shutdown
│  ├─ db.js           PostgreSQL connection pool
│  ├─ seo.js          robots.txt and sitemap.xml
│  └─ routes/api.js   /api/health, /api/waitlist, /api/contact
├─ public/            Everything served to visitors
│  ├─ index.html      Home (JSON-LD: Organization, SoftwareApplication, FAQPage)
│  ├─ pricing.html    Pricing (semantic comparison table)
│  ├─ 404.html
│  ├─ css/styles.css
│  └─ js/main.js      Form handling
├─ db/schema.sql      Tables: leads, contacts
├─ nginx/nginx.conf   Load balancer, response cache, gzip
├─ Dockerfile
├─ docker-compose.yml nginx -> 2 app replicas -> Postgres
├─ .env.example
└─ package.json
```

## Run
```
cp .env.example .env
docker compose up --build            # http://localhost
docker compose up --scale app=4      # more replicas
```
Without Docker: run Postgres, apply `db/schema.sql`, set `DATABASE_URL`, then `npm install && npm start`.

## Before launch
1. Replace `https://www.example.com` in the HTML files and `SITE_URL` in `.env`.
2. Change the Postgres password in `docker-compose.yml` and `.env`.
3. Add `public/og-image.png` (1200x630) and `public/logo.png`.
4. Add HTTPS (Caddy, Cloudflare or certbot in front of nginx).
5. Submit `/sitemap.xml` in Google Search Console.

## Scaling notes
- App servers are stateless: add replicas freely.
- Put a CDN (Cloudflare, Fastly) in front; static assets already send cache headers.
- For many app replicas, move the rate limiter to Redis (`rate-limit-redis`) and use PgBouncer or a managed Postgres.

## SEO built in
One h1 per page, descriptive titles under 60 characters, meta descriptions under 160, canonical URLs, Open Graph tags, JSON-LD, sitemap, robots.txt, semantic headings and landmarks, fast static pages, mobile-friendly layout.
