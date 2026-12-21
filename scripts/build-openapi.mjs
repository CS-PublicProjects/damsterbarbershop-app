import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parse } from 'yaml';

const { mergeOpenApi } = createRequire(import.meta.url)('./merge-openapi.cjs');

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const base = JSON.parse(read('openapi/api.openapi.json'));
const overlay = parse(read('openapi/app-contract.yaml'));

const { doc, shadowed } = mergeOpenApi(base, overlay);
writeFileSync(new URL('../openapi/openapi.merged.json', import.meta.url), `${JSON.stringify(doc, null, 2)}\n`);
console.log('shadowed:', JSON.stringify(shadowed));
