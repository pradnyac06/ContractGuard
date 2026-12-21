import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { OpenApiValidationError, parseOpenApi } from './openapi.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

async function fixture(name) {
  return JSON.parse(await readFile(path.join(root, 'examples', name), 'utf8'));
}

test('normalizes each supported orders example without altering its source', async () => {
  for (const name of ['orders-v1.json', 'orders-compatible.json', 'orders-breaking.json']) {
    const spec = await fixture(name);
    const normalized = parseOpenApi(spec);
    assert.equal(normalized.version, spec.info.version);
    assert.ok(Object.hasOwn(normalized.operations, 'GET /orders'));
  }

  const baseline = parseOpenApi(await fixture('orders-v1.json'));
  assert.equal(baseline.operations['POST /orders'].requestBody.exists, true);
  assert.equal(baseline.operations['POST /orders'].requestBody.required, true);
  assert.deepEqual(baseline.operations['POST /orders'].requestBody.fields.quantity, {
    type: 'integer',
    required: true,
  });
  assert.deepEqual(baseline.operations['GET /orders'].responseFields.total, {
    type: 'number',
    required: true,
  });
});

test('rejects a document with missing paths and gives a useful path', async () => {
  const spec = await fixture('invalid-missing-paths.json');
  assert.throws(
    () => parseOpenApi(spec),
    (error) => error instanceof OpenApiValidationError && error.path === '$.paths',
  );
});

test('rejects unsupported constructs at their exact path', () => {
  const spec = {
    openapi: '3.0.3',
    info: { version: '1' },
    paths: {
      '/items': {
        get: {
          parameters: [],
          responses: {
            200: {
              content: {
                'application/json': {
                  schema: { type: 'object', properties: {} },
                },
              },
            },
          },
        },
      },
    },
  };

  assert.throws(
    () => parseOpenApi(spec),
    (error) => error instanceof OpenApiValidationError && error.path === '$.paths./items.get.parameters',
  );
});

test('rejects duplicate or undefined required properties', () => {
  for (const required of [['id', 'id'], ['unknown']]) {
    const spec = {
      openapi: '3.0.3',
      info: { version: '1' },
      paths: {
        '/items': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: { id: { type: 'string' } },
                      required,
                    },
                  },
                },
              },
            },
          },
        },
      },
    };
    assert.throws(() => parseOpenApi(spec), OpenApiValidationError);
  }
});

test('ignores supported descriptive metadata', () => {
  const spec = {
    openapi: '3.0.3',
    info: { title: 'Items', version: '1', description: 'Metadata only' },
    paths: {
      '/items': {
        summary: 'List items',
        get: {
          summary: 'Get items',
          responses: {
            200: {
              description: 'Successful response',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    description: 'Response',
                    properties: { id: { type: 'string', description: 'Identifier' } },
                  },
                },
              },
            },
          },
        },
      },
    },
  };

  assert.equal(parseOpenApi(spec).operations['GET /items'].responseFields.id.required, false);
});
