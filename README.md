# Softshelf

Business software marketplace built with static HTML/CSS/JS, Vercel Serverless Functions, and Neon Postgres.

## Structure
```
softshelf/
├─ api/
│  ├─ _db.js          Shared PostgreSQL pool
│  ├─ health.js       GET /api/health
│  ├─ auth.mjs        Seller registration, login, logout, session
│  ├─ listings.mjs    Browse, search, create, edit, and delete listings
│  ├─ inquiries.mjs   Buyer inquiries and seller inbox
│  ├─ admin.mjs       Admin moderation queue
│  ├─ software.mjs    SSR listing detail pages (/software/:slug)
│  └─ sitemap.mjs     Dynamic /sitemap.xml
├─ lib/               Shared DB, auth, and slug helpers
├─ db/                SQL schemas (schema.sql, stage1.sql, stage2.sql, stage3.sql)
├─ public/            Static frontend (HTML, CSS, JS, favicon, robots.txt)
├─ vercel.json        Clean URLs, rewrites, security & cache headers
└─ package.json
```
