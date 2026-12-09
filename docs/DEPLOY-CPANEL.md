# Deploying to shared cPanel hosting (Node.js)

The release is a self-contained bundle: no `npm install` and no Prisma CLI are needed on the server.
On start it creates/updates the database tables and, on an empty database, adds the brochure products.

## 0. What you need

- cPanel with **Setup Node.js App** (CloudLinux / Passenger) offering **Node 20 or 22**.
- A **MySQL/MariaDB** database.
- An email account on the domain (for enquiry emails), e.g. `info@arkaseeds.com`.

## 1. Build the release

On your computer (or download `release.zip` from GitHub → Actions → latest run → Artifacts):

```bash
npm install
npm run package:cpanel
```

This creates `release.zip` containing:

```
app.cjs            ← startup file for Passenger
cli.cjs            ← maintenance commands
dist/              ← bundled server
public/            ← website files (JS, CSS, fonts, icons)
template/          ← page template used for SEO rendering
prisma/            ← database migrations + brochure images
package.json       ← only lists the optional "sharp" image library
.env.example
```

## 2. Database

cPanel → **MySQL Databases**:

1. Create a database, e.g. `cpuser_arkaseeds`.
2. Create a user with a strong password, e.g. `cpuser_arka`.
3. Add the user to the database with **ALL PRIVILEGES**.

The connection string is `mysql://cpuser_arka:PASSWORD@localhost:3306/cpuser_arkaseeds`.
If the password contains special characters (`@ : / # ?` …), URL-encode them (e.g. `@` → `%40`).

## 3. Upload the files

cPanel → **File Manager**:

1. Create the app folder **outside `public_html`**, e.g. `/home/cpuser/arkaseeds-app`.
2. Upload `release.zip` there and **Extract**.
3. Create the uploads folder **outside the app folder**, e.g. `/home/cpuser/arkaseeds-data/uploads`
   (so updating the app never deletes uploaded photos).

## 4. Create the Node.js app

cPanel → **Setup Node.js App** → **Create Application**:

| Field | Value |
| --- | --- |
| Node.js version | 22 (or 20) |
| Application mode | Production |
| Application root | `arkaseeds-app` |
| Application URL | your domain (e.g. `arkaseeds.com`) |
| Application startup file | `app.cjs` |

Add these **Environment variables** (or put them in `arkaseeds-app/.env`, copied from `.env.example`):

| Name | Example / notes |
| --- | --- |
| `DATABASE_URL` | `mysql://cpuser_arka:PASSWORD@localhost:3306/cpuser_arkaseeds` |
| `JWT_SECRET` | 40+ random characters (keeps admins logged in securely) |
| `ENCRYPTION_KEY` | another 40+ random characters (encrypts the SMTP password) – **never change it later** |
| `PUBLIC_URL` | `https://www.arkaseeds.com` (no trailing slash; used for SEO links) |
| `UPLOADS_DIR` | `/home/cpuser/arkaseeds-data/uploads` |
| `CRON_TOKEN` | random string for the cron job below |
| `SEED_ADMIN_EMAIL` | your email – the first admin, created on first start |
| `SEED_ADMIN_PASSWORD` | at least 10 characters with letters and numbers (remove it after the first login) |
| `CREDIT_NAME` | *optional* – developer/agency name for the "Designed & developed by …" credit (empty = hidden) |
| `CREDIT_URL` | *optional* – link for the credit, e.g. `https://www.xyzcompany.com` |
| `CREDIT_TEXT` | *optional* – wording before the name, e.g. `Designed & maintained by` (default `Designed & developed by`) |
| `CREDIT_TEXT_TE` / `CREDIT_TEXT_HI` | *optional* – Telugu / Hindi wording for the credit |

Random strings: run `openssl rand -hex 32` in cPanel → Terminal, or use a password generator.

Optional: click **Run NPM Install**. This installs `sharp` for faster, smaller WebP images.
If it fails (some shared hosts block it) the site still works: images are then resized in the admin's browser.

Click **Restart**. Open `https://your-domain/api/v1/health` – it should show `"ok":true` and `"db":true`.
The first start takes a little longer because it imports the brochure catalogue and images.

## 5. HTTPS and the www address

- cPanel → **SSL/TLS Status** → run AutoSSL for the domain and `www`.
- Pick one address (e.g. `https://www.arkaseeds.com`) and use it in `PUBLIC_URL`.
  cPanel → **Domains** → turn on **Force HTTPS Redirect**.

## 6. Cron job (email retries)

cPanel → **Cron Jobs**, every 10 minutes:

```
*/10 * * * * curl -fsS "https://www.arkaseeds.com/api/v1/cron/tick?token=YOUR_CRON_TOKEN" >/dev/null 2>&1
```

It re-sends enquiry emails that failed (e.g. mail server busy) and keeps the app warm so the first visitor
after a quiet period doesn't wait for a cold start.

## 7. First login and settings

1. Go to `https://www.arkaseeds.com/admin` and sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
2. Admin → **Settings**:
   - **Contact & WhatsApp**: phone, WhatsApp number, address, map links.
   - **Enquiry emails**: who receives enquiries, and the SMTP details from cPanel → **Email Accounts → Connect Devices**
     (usually host `mail.arkaseeds.com`, port `465`, SSL on, username = full email address).
     Click **Send test email**.
   - **Prices**: off by default.
   - **SEO & analytics**: Google Search Console code and Google Analytics ID (optional).
3. Remove `SEED_ADMIN_PASSWORD` from the environment variables and restart.
4. In Google Search Console, add the site and submit `https://www.arkaseeds.com/sitemap.xml`.

## Updating to a new version

1. Build a new `release.zip` (or download it from GitHub Actions).
2. In the app folder delete `dist/`, `public/`, `template/`, `prisma/` (keep `.env`), upload and extract the new zip.
3. **Setup Node.js App → Restart**. New database migrations are applied automatically on start.

Uploaded photos are safe because they live in `UPLOADS_DIR`, outside the app folder.
If a release ships newer brochure bag photos, they replace the old ones on start, but only for products that still show
the original brochure photo (a photo you uploaded in the admin is never replaced).

## Maintenance commands

cPanel → **Terminal** (or SSH). First enter the app's environment – the exact command is shown at the top of
the Setup Node.js App page, e.g.:

```bash
source /home/cpuser/nodevenv/arkaseeds-app/22/bin/activate && cd /home/cpuser/arkaseeds-app
```

Then:

```bash
node cli.cjs migrate                                   # apply database migrations (also done on start)
node cli.cjs seed                                      # add missing brochure data (never overwrites edits)
node cli.cjs create-admin you@example.com 'Password123' "Your Name"
node cli.cjs reset-password you@example.com 'NewPassword123'
node cli.cjs retry-emails
```

## Backups

- **Database**: cPanel → Backup → download a MySQL database backup (or phpMyAdmin → Export) regularly.
- **Photos**: download the `UPLOADS_DIR` folder.

## Optional settings

| Name | Default | Meaning |
| --- | --- | --- |
| `AUTO_MIGRATE` | `1` | Apply migrations on start (`0` to do it manually with `node cli.cjs migrate`) |
| `AUTO_SEED` | `1` | Import the brochure catalogue when the database is empty |
| `TRUST_PROXY` | `1` | Number of proxies in front of the app (Passenger/Apache) – needed for correct visitor IPs and rate limits |
| `ENV_FILE` | `.env` in the app folder | Another location for the environment file |

## Troubleshooting

| Problem | Check |
| --- | --- |
| “Incomplete response” / 503 | Setup Node.js App → open the log file (stderr.log in the app folder). Usually a missing environment variable. |
| `"db": false` on `/api/v1/health` | `DATABASE_URL` user, password (URL-encoded) and database name; user added to the database. |
| Enquiry emails not arriving | Settings → Send test email; the error is shown. Check the spam folder and SPF/DKIM (cPanel → Email Deliverability). |
| Images upload but look large/slow | `"imageProcessing": "browser"` on `/health` means sharp isn't installed – fine, but **Run NPM Install** gives smaller WebP files. |
| Locked out of the admin | `node cli.cjs reset-password you@example.com 'NewPassword123'` |
