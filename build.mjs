// node build.mjs : 本番用。招待トークンを作り(初回のみ)、ルールとFirebase部品を組み立てる
import { build } from 'esbuild'; import { createHash, randomBytes } from 'node:crypto'; import fs from 'node:fs';
const f = 'invites.json';
if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify([1, 2, 3].map(() => randomBytes(18).toString('base64url'))));
let r = fs.readFileSync('firestore.rules.tmpl', 'utf8');
JSON.parse(fs.readFileSync(f)).forEach((t, i) => (r = r.replace(`@H${i + 1}@`, createHash('sha256').update(t).digest('hex'))));
fs.writeFileSync('firestore.rules', r);
await build({ entryPoints: ['src/store-firebase.js'], bundle: true, format: 'esm', minify: true, outfile: 'public/store-firebase.js' });
await build({ entryPoints: ['src/result.mjs'], bundle: true, platform: 'node', format: 'esm', outfile: 'dist/result.mjs', banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" } });
