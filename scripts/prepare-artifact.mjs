// Makes the web export (dist/) work when served from a sub-path inside a
// sandboxed frame (e.g. a claude.ai artifact):
//  - script/asset URLs become relative, resolved against a <base> set at load
//  - the router starts at "/" whatever the hosting path is
//  - the service worker is left out (sandboxed frames refuse it)
//   EXPO_PUBLIC_APP_ENV=preview npx expo export --platform web && node scripts/prepare-artifact.mjs
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const indexPath = join(dist, 'index.html');
let html = readFileSync(indexPath, 'utf8');

const boot = `<script>(function(){try{var b=document.createElement('base');b.href=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,'');document.head.insertBefore(b,document.head.firstChild);if(location.pathname!=='/'){history.replaceState(null,'','/'+location.hash)}}catch(e){}})();</script>`;
const meta = `<meta name="claude:search" content="MycoForma is an educational mushroom identification key in Italian and English. You answer one question at a time about what you observe (gills, flesh, spore print, veils, shape) and it lists the compatible mycological groups, with a glossary and safety notes. Draft content for review, not for deciding edibility." />`;

html = html
  .replace('<head>', `<head>\n    ${boot}`)
  .replace('<title>MycoForma</title>', `<title>MycoForma</title>\n    ${meta}`)
  .replace('<html lang="en">', '<html lang="it">')
  .replace(/(src|href)="\/_expo\//g, '$1="./app-bundle/')
  .replace(/(src|href)="\/favicon/g, '$1="./favicon');
writeFileSync(indexPath, html);

// Hosts may reserve names starting with "_": move the bundle folder.
renameSync(join(dist, '_expo'), join(dist, 'app-bundle'));
const jsDir = join(dist, 'app-bundle', 'static', 'js', 'web');
for (const f of readdirSync(jsDir)) {
  const p = join(jsDir, f);
  const code = readFileSync(p, 'utf8').replaceAll('"/assets/', '"./assets/');
  writeFileSync(p, code);
}
for (const f of ['sw.js', 'metadata.json']) if (existsSync(join(dist, f))) rmSync(join(dist, f));
console.log('dist/ prepared for sub-path hosting');
