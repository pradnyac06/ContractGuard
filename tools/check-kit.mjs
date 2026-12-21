import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const file = path => new URL('../'+path,import.meta.url);
const example = name => JSON.parse(readFileSync(file('examples/'+name+'.json'),'utf8'));
assert.ok(parseInt(process.versions.node) >= 22, 'Install Node.js 22.12+ or 24 LTS');
assert.ok(process.versions.node.split('.')[0] !== '22' || parseInt(process.versions.node.split('.')[1])>=12);
for(let i=1;i<=8;i++) {
  const prompt=execFileSync(process.execPath,[fileURLToPath(file('tools/prompt.mjs')),String(i)],{encoding:'utf8'});
  assert.ok(prompt.includes('Chunk '+i+' ') && prompt.includes('Working agreement'));
}
const v1=example('orders-v1'),safe=example('orders-compatible'),breaking=example('orders-breaking');
const response = spec=>spec.paths['/orders'].get.responses['200'].content['application/json'].schema;
const fixed=structuredClone(safe);
delete response(fixed).properties.totalAmount;
fixed.info.version=v1.info.version;
assert.deepEqual(fixed,v1);
assert.equal(response(breaking).properties.total,undefined);
assert.equal(response(breaking).properties.id.type,'integer');
assert.ok(breaking.paths['/orders'].post.requestBody.content['application/json'].schema.required.includes('warehouse'));
assert.equal(breaking.paths['/receipts'],undefined);
assert.deepEqual(breaking.paths['/catalog'],v1.paths['/catalog']);
assert.equal(example('consumers').length,3);
assert.equal(example('invalid-missing-paths').paths,undefined);
console.log('Kit OK | 8 prompts ready | 5 example files checked. No app tests run.');
