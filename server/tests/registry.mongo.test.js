import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../app.js';
import { createModels, initializeIndexes } from '../models/index.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

test(
  'registry CRUD, OpenAPI imports, uniqueness, validation, ownership and scoped cleanup',
  { skip: process.env.CONTRACTGUARD_MONGO_TESTS !== '1' },
  async () => {
    let memoryServer;
    let connection;

    try {
      memoryServer = await MongoMemoryServer.create();
      connection = await mongoose.createConnection(memoryServer.getUri()).asPromise();
      const models = createModels(connection);
      await initializeIndexes(models);
      const app = createApp({ connection });
      const client = request(app);
      const apiName = `Registry test ${randomUUID()}`;

      const apiResponse = await client
        .post('/api/apis')
        .send({ name: apiName })
        .expect(201);
      const apiId = apiResponse.body.id;
      assert.equal(apiResponse.body.name, apiName);
      await client
        .post('/api/apis')
        .send({ name: apiName.toLocaleLowerCase('en-US') })
        .expect(409);
      const apiList = await client.get('/api/apis').expect(200);
      assert.ok(apiList.body.some((api) => api.id === apiId));

      const spec = JSON.parse(
        await readFile(path.join(root, 'examples', 'orders-v1.json'), 'utf8'),
      );
      const versionResponse = await client
        .post(`/api/apis/${apiId}/versions`)
        .send({ spec })
        .expect(201);
      assert.equal(versionResponse.body.version, spec.info.version);
      assert.ok(versionResponse.body.operations.includes('POST /orders'));

      await client
        .post(`/api/apis/${apiId}/versions`)
        .send({ spec })
        .expect(409);

      const invalid = JSON.parse(
        await readFile(path.join(root, 'examples', 'invalid-missing-paths.json'), 'utf8'),
      );
      const invalidResponse = await client
        .post(`/api/apis/${apiId}/versions`)
        .send({ spec: invalid })
        .expect(422);
      assert.equal(invalidResponse.body.error.code, 'INVALID_SPEC');
      assert.equal(invalidResponse.body.error.path, '$.paths');
      assert.equal(await models.Version.countDocuments({ apiId }), 1);

      const unsupported = structuredClone(spec);
      unsupported.paths['/orders'].get.parameters = [];
      const unsupportedResponse = await client
        .post(`/api/apis/${apiId}/versions`)
        .send({ spec: unsupported })
        .expect(422);
      assert.equal(unsupportedResponse.body.error.path, '$.paths./orders.get.parameters');

      const oversized = structuredClone(spec);
      oversized.info.description = 'x'.repeat(512 * 1024);
      await client
        .post(`/api/apis/${apiId}/versions`)
        .send({ spec: oversized })
        .expect(413);
      assert.equal(await models.Version.countDocuments({ apiId }), 1);

      const summaryResponse = await client.get(`/api/apis/${apiId}/versions`).expect(200);
      assert.equal(summaryResponse.body.length, 1);
      assert.equal(Object.hasOwn(summaryResponse.body[0], 'specJson'), false);

      const consumerResponse = await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Checkout', operations: ['POST /orders'] })
        .expect(201);
      const consumerId = consumerResponse.body.id;
      await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'checkout', operations: ['POST /orders'] })
        .expect(409);

      const transientConsumer = await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Temporary client', operations: ['GET /orders'] })
        .expect(201);
      const consumerList = await client.get(`/api/apis/${apiId}/consumers`).expect(200);
      assert.equal(consumerList.body.length, 2);
      await client
        .delete(`/api/apis/${apiId}/consumers/${transientConsumer.body.id}`)
        .expect(204);

      await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Unknown', operations: ['GET /unknown'] })
        .expect(422);
      assert.equal(await models.Consumer.countDocuments({ apiId }), 1);

      const otherApiResponse = await client
        .post('/api/apis')
        .send({ name: `Other ${randomUUID()}` })
        .expect(201);
      const otherApiId = otherApiResponse.body.id;
      await client
        .delete(`/api/apis/${otherApiId}/consumers/${consumerId}`)
        .expect(404);

      await models.Report.create({
        apiId,
        baselineId: versionResponse.body.id,
        candidateId: versionResponse.body.id,
        baselineVersion: spec.info.version,
        candidateVersion: spec.info.version,
        verdict: 'PASS',
        counts: { breaking: 0, additive: 0 },
        findings: [],
        impacted: [],
        registeredCount: 1,
      });

      await client.delete(`/api/apis/${apiId}`).expect(204);
      assert.equal(await models.Api.countDocuments({ _id: apiId }), 0);
      assert.equal(await models.Version.countDocuments({ apiId }), 0);
      assert.equal(await models.Consumer.countDocuments({ apiId }), 0);
      assert.equal(await models.Report.countDocuments({ apiId }), 0);

      await client.delete(`/api/apis/${otherApiId}`).expect(204);
    } finally {
      if (connection) await connection.close();
      if (memoryServer) await memoryServer.stop();
    }
  },
);
