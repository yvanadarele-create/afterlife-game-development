// The web prototype loads several classic <script> files that share one global scope.
// A top-level let/const declared in two files breaks the second file at load time,
// which node --check on each file alone cannot see. This parses them together, in page order.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const dir = new URL('../apps/web-prototype/', import.meta.url);
const html = readFileSync(new URL('index.html', dir), 'utf8');
const files = [...html.matchAll(/<script src="((?!https?:)[^"]+)"><\/script>/g)].map(m => m[1]);
const src = files.map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n;\n');
try { new vm.Script(src, { filename: 'shared-scope.js' }); console.log(`Scripts OK: ${files.length} files parse together (${files.join(', ')})`); }
catch (e) { console.error(`Shared-scope error across ${files.join(', ')}: ${e.message}`); process.exit(1); }
