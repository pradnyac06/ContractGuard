import assert from 'node:assert/strict';
import test from 'node:test';
import { computeConsumerImpact } from './impact.js';

const breaking = (operation) => ({ severity: 'breaking', operation });
const additive = (operation) => ({ severity: 'additive', operation });

test('only consumers declaring a breaking operation are returned', () => {
  const result = computeConsumerImpact(
    [breaking('GET /orders'), additive('POST /orders')],
    [
      { id: 'a', name: 'Affected', operations: ['GET /orders'] },
      { id: 'b', name: 'Unaffected', operations: ['POST /orders'] },
    ],
  );

  assert.deepEqual(result, [
    { id: 'a', name: 'Affected', operations: ['GET /orders'] },
  ]);
});

test('deduplicates consumer IDs and preserves all distinct affected operations', () => {
  const result = computeConsumerImpact(
    [breaking('GET /orders'), breaking('GET /receipts')],
    [
      { id: 'same', name: 'Billing worker', operations: ['GET /orders', 'GET /receipts'] },
      { id: 'same', name: 'Billing worker', operations: ['GET /orders'] },
    ],
  );

  assert.deepEqual(result, [
    {
      id: 'same',
      name: 'Billing worker',
      operations: ['GET /orders', 'GET /receipts'],
    },
  ]);
});

test('returns no impacted consumers when registry is empty', () => {
  assert.deepEqual(
    computeConsumerImpact([breaking('GET /orders')], []),
    [],
  );
});
