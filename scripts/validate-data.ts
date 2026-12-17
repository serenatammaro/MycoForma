/// <reference types="node" />
/**
 * Checks the structure and integrity of every identification key.
 *
 *   npm run validate-data
 *
 * - data/demo, data/draft: structural checks (errors fail, warnings are listed).
 * - data/validated: structural checks + production gate (status, review record,
 *   reuse rights, no pending transcription).
 * - data/glossary.json: references from keys must resolve.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { validateKey } from '../engine/validateKey';
import type { Glossary, IdentificationKey } from '../types/key';

const root = join(__dirname, '..', 'data');
const glossary = JSON.parse(readFileSync(join(root, 'glossary.json'), 'utf8')) as Glossary;

let failed = false;
const glossaryIds = new Set<string>();
for (const e of glossary.entries) {
  if (glossaryIds.has(e.id)) {
    console.error(`✖ glossary: duplicate id "${e.id}"`);
    failed = true;
  }
  glossaryIds.add(e.id);
}
for (const e of glossary.entries) {
  for (const r of e.related ?? []) {
    if (!glossaryIds.has(r)) {
      console.error(`✖ glossary: "${e.id}" relates to missing "${r}"`);
      failed = true;
    }
  }
}

for (const folder of ['demo', 'draft', 'validated']) {
  const dir = join(root, folder);
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    if (!('nodes' in data)) continue; // auxiliary files (e.g. untranscribed characteristics)
    const key = data as IdentificationKey;
    const production = folder === 'validated';
    const report = validateKey(key, { glossary, production });
    const label = `${folder}/${file} (${key.id}@${key.version}, ${key.status})`;
    if (report.ok) console.log(`✔ ${label}`);
    else {
      failed = true;
      console.error(`✖ ${label}`);
    }
    for (const e of report.errors) console.error(`   error   ${e.code}: ${e.message}`);
    for (const w of report.warnings) console.warn(`   warning ${w.code}: ${w.message}`);
  }
}

if (failed) {
  console.error('\nData validation FAILED');
  process.exit(1);
}
console.log('\nData validation passed');
