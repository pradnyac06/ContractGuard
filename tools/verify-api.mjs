// Black-box acceptance checks. Run on the local development database only.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const load = name => JSON.parse(readFileSync(new URL('../examples/'+name+'.json',import.meta.url),'utf8'));
const base = 'http://127.0.0.1:4000/api';
const call = async (method, path, expected, body) => {
  const response = await fetch(base+path, {
    method, redirect:'error', signal:AbortSignal.timeout(12000),
    headers:body ? {'Content-Type':'application/json'} : {},
    body:body ? JSON.stringify(body) : undefined
  });
  const raw=await response.text();
  assert.equal(response.status,expected,method+' '+path+' returned '+response.status+' '+raw.slice(0,180));
  const result=raw ? JSON.parse(raw) : null;
  if(expected>=400) assert.ok(result?.error?.message,'Expected readable error message');
  console.log('OK', method, path, expected);
  return result;
};
const id = obj => {
  assert.match(obj.id,/^[a-f0-9]{24}$/i);
  return obj.id;
};
let root;
try {
  const health=await call('GET','/health',200);
  assert.equal(health.database,'connected');
  const name='CG-check-'+randomUUID();
  const api=await call('POST','/apis',201,{name});
  assert.equal(api.name,name);
  root='/apis/'+id(api);
  const version = (file,status=201)=>call('POST',root+'/versions',status,{spec:load(file)});
  const v1=await version('orders-v1');
  const safe=await version('orders-compatible');
  const bad=await version('orders-breaking');
  await version('invalid-missing-paths',422);
  await version('orders-v1',409);
  assert.equal((await call('GET',root+'/versions',200)).length,3);
  const clients=[];
  for(const item of load('consumers')) clients.push(await call('POST',root+'/consumers',201,item));
  await call('POST',root+'/consumers',422,{name:'Unknown',operations:['GET /unknown']});
  const compare=(target,status=201)=>call('POST',root+'/reports',status,{baselineId:id(v1),candidateId:id(target)});
  await compare(v1,422);
  const block=await compare(bad);
  assert.equal(block.verdict,'BLOCK');
  assert.deepEqual(block.counts,{breaking:4,additive:1});
  assert.deepEqual(block.findings.map(x=>x.code).sort(),['OP_REMOVED','REQ_REQUIRED','RES_ADDED','RES_REMOVED','TYPE_CHANGED']);
  assert.deepEqual(block.impacted.map(x=>x.name).sort(),['Billing worker','Checkout']);
  assert.equal(block.registeredCount,3);
  const pass=await compare(safe);
  assert.equal(pass.verdict,'PASS');
  assert.deepEqual(pass.counts,{breaking:0,additive:1});
  assert.deepEqual(pass.impacted,[]);
  assert.equal((await call('GET',root+'/reports',200)).length,2);
  await call('DELETE',root+'/consumers/'+id(clients[0]),204);
  const saved=await call('GET',root+'/reports/'+id(block),200);
  assert.deepEqual(saved.impacted,block.impacted);
  const next=await compare(bad);
  assert.deepEqual(next.impacted.map(x=>x.name),['Checkout']);
  console.log('Both verdicts and snapshot history verified.');
} finally {
  if(root) await call('DELETE',root,204);
}
