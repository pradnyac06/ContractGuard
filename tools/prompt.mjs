// On macOS, pipe the output to pbcopy. No credentials or network calls needed.
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../prompts/', import.meta.url);
const num = process.argv[2];
if (!/^[1-8]$/.test(num || '')) {
  console.error('Usage: node tools/prompt.mjs 1   (select 1 through 8)');
  process.exit(1);
}
const name = readdirSync(dir).find(file => file.startsWith('0'+num+'-'));
const read = file => readFileSync(new URL(file,dir),'utf8').trim();
console.log([read('RULES.md'),read(name)].join('\n\n'));
