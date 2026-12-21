import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { compareContracts } from './compatibility.js';
import { OpenApiValidationError } from './openapi.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

async function fixture(name) {
  return JSON.parse(await readFile(path.join(root, 'examples', name), 'utf8'));
}

function response(properties = {}, required = []) {
  return {
    responses: {
      200: {
        content: {
          'application/json': {
            schema: { type: 'object', properties, required },
          },
        },
      },
    },
  };
}

function requestBody(properties = {}, required = [], requiredBody = false) {
  return {
    requestBody: {
      required: requiredBody,
      content: {
        'application/json': {
          schema: { type: 'object', properties, required },
        },
      },
    },
  };
}

function spec(version = '1.0.0', operation = null) {
  return {
    openapi: '3.0.3',
    info: { version },
    paths: {
      '/items': {
        get: operation ?? response({ id: { type: 'string' } }, ['id']),
      },
    },
  };
}

function operationWithRequestBody(properties, required, requiredBody) {
  return { ...response(), ...requestBody(properties, required, requiredBody) };
}

test('table-driven policy codes cover operations and response fields', () => {
  const cases = [
    {
      name: 'removed operation',
      baseline: spec('1', response()),
      candidate: spec('2', null),
      candidatePaths: { '/other': spec('2').paths['/items'] },
      code: 'OP_REMOVED',
      severity: 'breaking',
    },
    {
      name: 'added operation',
      baseline: spec('1'),
      candidate: spec('2'),
      baselinePaths: { '/other': spec('1').paths['/items'] },
      code: 'OP_ADDED',
      severity: 'additive',
    },
    {
      name: 'response field removed',
      baseline: spec('1', response({ id: { type: 'string' } }, ['id'])),
      candidate: spec('2', response({}, [])),
      code: 'RES_REMOVED',
      severity: 'breaking',
    },
    {
      name: 'response field added',
      baseline: spec('1', response({}, [])),
      candidate: spec('2', response({ id: { type: 'string' } }, [])),
      code: 'RES_ADDED',
      severity: 'additive',
    },
    {
      name: 'response field becomes optional',
      baseline: spec('1', response({ id: { type: 'string' } }, ['id'])),
      candidate: spec('2', response({ id: { type: 'string' } }, [])),
      code: 'RES_OPTIONAL',
      severity: 'breaking',
    },
    {
      name: 'response field becomes required',
      baseline: spec('1', response({ id: { type: 'string' } }, [])),
      candidate: spec('2', response({ id: { type: 'string' } }, ['id'])),
      code: 'RES_REQUIRED',
      severity: 'additive',
    },
  ];

  for (const entry of cases) {
    let baseline = entry.baseline;
    let candidate = entry.candidate;
    if (Object.hasOwn(entry, 'baselinePaths')) {
      baseline = { ...baseline, paths: entry.baselinePaths };
    }
    if (Object.hasOwn(entry, 'candidatePaths')) {
      candidate = { ...candidate, paths: entry.candidatePaths };
    }

    const result = compareContracts(baseline, candidate);
    assert.ok(result.findings.some((item) => item.code === entry.code), entry.name);
    assert.equal(
      result.findings.find((item) => item.code === entry.code).severity,
      entry.severity,
      entry.name,
    );
  }

  assert.equal(compareContracts(
    spec('1', response({ id: { type: 'string' } }, ['id'])),
    spec('2', response({ id: { type: 'integer' } }, [])),
  ).findings.filter((item) => item.code === 'TYPE_CHANGED').length, 1);
});

test('table-driven policy codes cover request fields and whole request bodies', () => {
  const cases = [
    {
      baselineOperation: operationWithRequestBody({ id: { type: 'string' } }, ['id'], true),
      candidateOperation: response(),
      code: 'BODY_REMOVED',
    },
    {
      baselineOperation: response(),
      candidateOperation: operationWithRequestBody({ id: { type: 'string' } }, [], true),
      code: 'BODY_REQUIRED',
    },
    {
      baselineOperation: response(),
      candidateOperation: operationWithRequestBody({ id: { type: 'string' } }, [], false),
      code: 'BODY_OPTIONAL',
    },
    {
      baselineOperation: operationWithRequestBody({ id: { type: 'string' } }, [], false),
      candidateOperation: operationWithRequestBody({ id: { type: 'string' } }, [], true),
      code: 'REQ_REQUIRED',
    },
  ];

  for (const entry of cases) {
    const result = compareContracts(
      spec('1', entry.baselineOperation),
      spec('2', entry.candidateOperation),
    );
    assert.ok(result.findings.some((item) => item.code === entry.code), entry.code);
  }

  const optionalToRequired = compareContracts(
    spec('1', { ...response(), ...requestBody({ id: { type: 'string' } }, [], false) }),
    spec('2', { ...response(), ...requestBody({ id: { type: 'string' } }, ['id'], true) }),
  );
  assert.ok(optionalToRequired.findings.some((item) => item.code === 'REQ_REQUIRED'));
  assert.equal(optionalToRequired.findings.filter((item) => item.code === 'REQ_REQUIRED').length, 2);

  const requiredToOptional = compareContracts(
    spec('1', { ...response(), ...requestBody({ id: { type: 'string' } }, ['id'], true) }),
    spec('2', { ...response(), ...requestBody({ id: { type: 'string' } }, [], false) }),
  );
  assert.ok(requiredToOptional.findings.some((item) => item.code === 'REQ_OPTIONAL'));

  const requestAdded = compareContracts(
    spec('1', response()),
    spec('2', operationWithRequestBody({ id: { type: 'string' } }, ['id'], true)),
  );
  assert.ok(requestAdded.findings.some((item) => item.code === 'BODY_REQUIRED'));
  assert.equal(requestAdded.findings.some((item) => item.code === 'REQ_REQUIRED'), false);

  const fieldAdded = compareContracts(
    spec('1', { ...response(), ...requestBody({ id: { type: 'string' } }, [], true) }),
    spec('2', { ...response(), ...requestBody({ id: { type: 'string' }, extra: { type: 'integer' } }, ['extra'], true) }),
  );
  assert.ok(fieldAdded.findings.some((item) => item.code === 'REQ_REQUIRED'));

  const fieldOptionalAdded = compareContracts(
    spec('1', { ...response(), ...requestBody({ id: { type: 'string' } }, [], false) }),
    spec('2', { ...response(), ...requestBody({ id: { type: 'string' }, extra: { type: 'integer' } }, [], false) }),
  );
  assert.ok(fieldOptionalAdded.findings.some((item) => item.code === 'REQ_ADDED'));

  const fieldRemoved = compareContracts(
    spec('1', { ...response(), ...requestBody({ id: { type: 'string' } }, ['id'], true) }),
    spec('2', { ...response(), ...requestBody({}, [], true) }),
  );
  assert.ok(fieldRemoved.findings.some((item) => item.code === 'REQ_REMOVED'));

  const typeChanged = compareContracts(
    spec('1', { ...response(), ...requestBody({ id: { type: 'string' } }, ['id'], true) }),
    spec('2', { ...response(), ...requestBody({ id: { type: 'integer' } }, [], true) }),
  );
  assert.equal(typeChanged.findings.filter((item) => item.code === 'TYPE_CHANGED').length, 1);
  assert.equal(typeChanged.findings.some((item) => item.code === 'REQ_OPTIONAL'), false);
});

test('body requiredness and field requiredness are evaluated independently', () => {
  const baseline = spec('1', {
    ...response(),
    ...requestBody({ id: { type: 'string' } }, [], false),
  });
  const candidate = spec('2', {
    ...response(),
    ...requestBody({ id: { type: 'string' } }, ['id'], true),
  });
  const result = compareContracts(baseline, candidate);
  assert.equal(result.findings.filter((item) => item.code === 'REQ_REQUIRED').length, 2);
});

test('request and response type changes take priority over requiredness', () => {
  const baseline = spec('1', {
    ...response({ id: { type: 'string' } }, ['id']),
    ...requestBody({ name: { type: 'string' } }, [], false),
  });
  const candidate = spec('2', {
    ...response({ id: { type: 'integer' } }, []),
    ...requestBody({ name: { type: 'integer' } }, ['name'], true),
  });
  const result = compareContracts(baseline, candidate);

  assert.equal(result.findings.filter((item) => item.code === 'TYPE_CHANGED').length, 2);
  assert.equal(result.findings.some((item) => item.code === 'RES_OPTIONAL'), false);
  assert.equal(result.findings.some((item) => item.code === 'REQ_REQUIRED' && item.field === 'request.name'), false);
});

test('field removal from required list is one breaking finding', () => {
  const result = compareContracts(
    spec('1', response({ id: { type: 'string' }, legacy: { type: 'number' } }, ['id', 'legacy'])),
    spec('2', response({ id: { type: 'string' } }, ['id'])),
  );
  assert.equal(result.findings.filter((item) => item.code === 'RES_REMOVED').length, 1);
  assert.equal(result.counts.breaking, 1);
});

test('property order and path order do not affect findings or verdict', () => {
  const baseline = {
    openapi: '3.0.3',
    info: { version: '1' },
    paths: {
      '/b': spec('1').paths['/items'],
      '/a': spec('1').paths['/items'],
    },
  };
  const candidate = {
    openapi: '3.0.3',
    info: { version: '2' },
    paths: {
      '/a': spec('2', response({ id: { type: 'integer' } }, ['id'])).paths['/items'],
      '/b': spec('2', response({ id: { type: 'integer' } }, ['id'])).paths['/items'],
    },
  };

  const result = compareContracts(baseline, candidate);
  assert.equal(result.counts.breaking, 2);
  const tuples = result.findings.map((item) => [item.operation, item.field, item.code]);
  assert.deepEqual(tuples, [...tuples].sort((left, right) => (
    left[0].localeCompare(right[0])
    || left[1].localeCompare(right[1])
    || left[2].localeCompare(right[2])
  )));
});

test('unsupported specs are rejected before comparison', () => {
  assert.throws(
    () => compareContracts(
      { openapi: '3.0.3', info: { version: '1' } },
      spec('2'),
    ),
    OpenApiValidationError,
  );
});

test('supplied breaking sample yields four breaking and one additive finding', async () => {
  const result = compareContracts(await fixture('orders-v1.json'), await fixture('orders-breaking.json'));
  console.log('1.0.0 -> 2.0.0 findings:', JSON.stringify(result.findings));
  assert.equal(result.counts.breaking, 4);
  assert.equal(result.counts.additive, 1);
  assert.equal(result.verdict, 'BLOCK');
  assert.ok(result.findings.some((item) => item.code === 'RES_REMOVED' && item.field === 'response.total'));
  assert.ok(result.findings.some((item) => item.code === 'RES_ADDED' && item.field === 'response.totalAmount'));
});

test('supplied compatible sample yields no breaking and one additive finding', async () => {
  const result = compareContracts(await fixture('orders-v1.json'), await fixture('orders-compatible.json'));
  console.log('1.0.0 -> 1.1.0 findings:', JSON.stringify(result.findings));
  assert.equal(result.counts.breaking, 0);
  assert.equal(result.counts.additive, 1);
  assert.equal(result.verdict, 'PASS');
});
