// Bundles the server into dist/ for shared hosting: no node_modules needed except optional sharp.
import { build } from 'esbuild';
import fs from 'node:fs/promises';

await fs.rm('dist', { recursive: true, force: true });
await build({
  entryPoints: { server: 'src/boot.ts', cli: 'src/cli.ts' },
  outdir: 'dist',
  bundle: true,
  splitting: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  outExtension: { '.js': '.mjs' },
  chunkNames: 'chunks/[name]-[hash]',
  sourcemap: 'linked',
  sourcesContent: false,
  minify: true,
  keepNames: true,
  legalComments: 'none',
  // sharp has native binaries: installed separately (optional). Everything else is bundled.
  external: ['sharp'],
  banner: {
    js: [
      "import { createRequire as __cr } from 'node:module';",
      "import { fileURLToPath as __fu } from 'node:url';",
      "import { dirname as __dn } from 'node:path';",
      'const require = __cr(import.meta.url);',
      'const __filename = __fu(import.meta.url);',
      'const __dirname = __dn(__filename);',
    ].join('\n'),
  },
  logLevel: 'info',
});

await fs.writeFile(
  'dist/cli.cjs',
  `// Maintenance commands: node cli.cjs migrate | seed | create-admin <email> <password> | reset-password <email> <password>\n'use strict';\nglobal.__ARKA_NO_AUTOSTART = true;\nrequire('./app.cjs')('cli.mjs');\n`,
);
await fs.writeFile(
  'dist/app.cjs',
  `// Entry for cPanel "Setup Node.js App" (Passenger) – set the startup file to app.cjs\n` + (await fs.readFile('app.cjs.txt', 'utf8')),
);
