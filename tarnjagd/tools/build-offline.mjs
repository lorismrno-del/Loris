// Baut eine Offline-Version (nur gegen COM, ohne Server) nach dist/ – z. B. fürs Handy.
//   npm run build:offline
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const three = path.join(root, 'node_modules/three');
await build({
  entryPoints: [path.join(root, 'public/js/main.js')],
  bundle: true, minify: true, format: 'esm', target: 'es2020',
  outfile: path.join(out, 'game.js'),
  alias: { three: path.join(three, 'build/three.module.js') },
  plugins: [{
    name: 'three-addons',
    setup(b) {
      b.onResolve({ filter: /^three\/addons\// }, a => ({ path: path.join(three, 'examples/jsm', a.path.slice('three/addons/'.length)) }));
    },
  }],
  logLevel: 'info',
});

let html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
html = html.replace(/\s*<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(/\s*<script src="socket\.io\/socket\.io\.js"><\/script>/, '')
  .replace('<script type="module" src="js/main.js"></script>', '<script type="module" src="game.js"></script>');
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.copyFileSync(path.join(root, 'public/style.css'), path.join(out, 'style.css'));
console.log('Fertig: dist/index.html (Offline-Version gegen COM)');
