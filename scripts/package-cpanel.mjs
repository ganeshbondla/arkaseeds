// Builds everything and assembles release/ (and release.zip) to upload to cPanel.
//   npm run package:cpanel
import { execSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'release');
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit' });
const cp = (from, to, opts = {}) => fs.cp(path.join(root, from), path.join(out, to), { recursive: true, ...opts });

if (!process.argv.includes('--no-build')) {
  run('npm run build -w client');
  run('npm run build -w server');
}

await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });

// server bundle + Passenger entry
await cp('server/dist', 'dist', { filter: (f) => !f.endsWith('.cjs') });
for (const f of ['app.cjs', 'cli.cjs']) await fs.copyFile(path.join(root, 'server/dist', f), path.join(out, f));

// React build: assets served statically, index.html used as the SEO template
await cp('client/dist', 'public', { filter: (f) => path.basename(f) !== 'index.html' });
await fs.mkdir(path.join(out, 'template'));
await fs.copyFile(path.join(root, 'client/dist/index.html'), path.join(out, 'template/index.html'));

// database migrations + brochure images for the first-start seed
await cp('server/prisma/migrations', 'prisma/migrations');
await cp('server/prisma/seed/images', 'prisma/seed/images');
await fs.copyFile(path.join(root, 'server/.env.example'), path.join(out, '.env.example'));

const serverPkg = JSON.parse(await fs.readFile(path.join(root, 'server/package.json'), 'utf8'));
const rootPkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
await fs.writeFile(
  path.join(out, 'package.json'),
  JSON.stringify(
    {
      name: 'arkaseeds-site',
      version: rootPkg.version,
      private: true,
      description: 'Arka Seeds website (bundled). Startup file: app.cjs',
      main: 'app.cjs',
      engines: { node: '>=20.19' },
      scripts: {
        start: 'node app.cjs',
        migrate: 'node cli.cjs migrate',
        seed: 'node cli.cjs seed',
        'retry-emails': 'node cli.cjs retry-emails',
      },
      // Optional: faster, smaller images. The site works without it (images are then resized in the admin's browser).
      optionalDependencies: { sharp: serverPkg.optionalDependencies.sharp },
    },
    null,
    2,
  ) + '\n',
);
await fs.writeFile(
  path.join(out, 'DEPLOY.txt'),
  `Arka Seeds – release ${new Date().toISOString().slice(0, 10)}

Full guide: docs/DEPLOY-CPANEL.md in the source repository.

1. Upload and extract this folder as the Node.js app root (e.g. /home/USER/arkaseeds-app).
2. cPanel > Setup Node.js App: Node 20 or 22, startup file app.cjs, add environment variables (see .env.example).
3. Optional: "Run NPM Install" (installs sharp for better images; the site works without it).
4. Restart the app. The database tables and brochure products are created on first start.
`,
);

await fs.rm(path.join(root, 'release.zip'), { force: true });
const entries = (await fs.readdir(out)).map((n) => `"${n}"`);
const zipCommands =
  process.platform === 'win32'
    ? [`tar -a -c -f ../release.zip ${entries.join(' ')}`, `powershell -NoProfile -Command "Compress-Archive -Path ${entries.map((e) => e.replace(/"/g, "'")).join(',')} -DestinationPath ../release.zip -Force"`]
    : ['zip -qr ../release.zip .'];
let zipped = false;
for (const cmd of zipCommands) {
  try {
    execSync(cmd, { cwd: out, stdio: 'ignore' });
    zipped = true;
    break;
  } catch {
    /* try the next tool */
  }
}
console.log(zipped ? '\nCreated release/ and release.zip' : '\nCreated release/ (no zip tool found – right-click the release folder > Send to > Compressed (zipped) folder)');
