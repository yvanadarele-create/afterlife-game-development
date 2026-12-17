import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');
export function loadContent() {
  const out = {};
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) out[f.replace('.json', '')] = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  return out;
}
