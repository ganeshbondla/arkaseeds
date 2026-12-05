# Arka Seeds website

Showcase website for **Arka Seeds** (Medchal, Telangana) – *“Agriculture will be shine” with Arka Seeds*.

- Public site in **English, Telugu and Hindi**, server-rendered for SEO, fast on low-end phones.
- Seed catalogue built from the brochure: improved paddy, hybrid paddy, hybrid maize, fodder jowar, sesamum.
- Each crop category has its own **specification template**, so new varieties (and new crops) are added from the admin panel with all details and photos.
- **Enquiries** are saved in the admin, emailed, and open **WhatsApp** with the visitor's details ready to send.
- **Prices** can be set per pack; showing them is a setting (off by default).
- Admin panel at `/admin`.

| Part | Tech |
| --- | --- |
| `client/` | React 19, React Router, Bootstrap 5 (Sass), Vite |
| `server/` | Node.js, Express 5, Prisma 7 (MariaDB adapter, no native engine), Nodemailer |
| `shared/` | Types, spec formatting and validation shared by both |
| Database | MySQL 8 / MariaDB 10.6+ |

## Run locally

Requires Node 22 and MySQL/MariaDB.

```bash
npm install
cp server/.env.example server/.env   # fill in DATABASE_URL, JWT_SECRET, ENCRYPTION_KEY, SEED_ADMIN_*
npm run db:migrate                    # create tables
npm run db:seed                       # brochure catalogue, images and first admin
npm run dev                           # API on :4000, site on http://localhost:5173
```

Admin: <http://localhost:5173/admin> with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API + Vite dev server with hot reload |
| `npm run typecheck` | TypeScript in all workspaces |
| `npm test` | Unit + API tests (needs a database whose name contains `test`, see `TEST_DATABASE_URL`) |
| `npm run db:migrate` | Create a migration after changing `server/prisma/schema.prisma` |
| `npm run db:seed` | Add brochure data (never overwrites admin edits; `-- --reset-catalog` rebuilds products) |
| `npm run package:cpanel` | Build everything into `release/` and `release.zip` for cPanel |

## Deploy

Shared cPanel hosting with Node.js: see **[docs/DEPLOY-CPANEL.md](docs/DEPLOY-CPANEL.md)**.
Every push builds `release.zip` in GitHub Actions (CI → artifacts).

## Docs

- [docs/DEPLOY-CPANEL.md](docs/DEPLOY-CPANEL.md) – hosting setup, environment variables, cron, updates, backups
- [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md) – how to manage products, enquiries, content and settings
- [docs/PLAN.md](docs/PLAN.md) – architecture, data model and open questions from the brochure
