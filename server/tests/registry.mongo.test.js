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
      await client.get('/api/apis/not-an-object-id/versions').expect(400);
      const missingApiId = new mongoose.Types.ObjectId().toString();
      const missingApiResponse = await client.get(`/api/apis/${missingApiId}/versions`).expect(404);
      assert.equal(missingApiResponse.body.error.code, 'NOT_FOUND');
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

      const compatibleSpec = JSON.parse(
        await readFile(path.join(root, 'examples', 'orders-compatible.json'), 'utf8'),
      );
      const compatibleVersion = await client
        .post(`/api/apis/${apiId}/versions`)
        .send({ spec: compatibleSpec })
        .expect(201);
      const breakingSpec = JSON.parse(
        await readFile(path.join(root, 'examples', 'orders-breaking.json'), 'utf8'),
      );
      const breakingVersion = await client
        .post(`/api/apis/${apiId}/versions`)
        .send({ spec: breakingSpec })
        .expect(201);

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
      assert.equal(await models.Version.countDocuments({ apiId }), 3);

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
      assert.equal(await models.Version.countDocuments({ apiId }), 3);

      const summaryResponse = await client.get(`/api/apis/${apiId}/versions`).expect(200);
      assert.equal(summaryResponse.body.length, 3);
      assert.equal(Object.hasOwn(summaryResponse.body[0], 'specJson'), false);

      const consumerResponse = await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Checkout', operations: ['POST /orders'] })
        .expect(201);
      const consumerId = consumerResponse.body.id;
      const missingConsumerId = new mongoose.Types.ObjectId().toString();
      await client.delete(`/api/apis/${apiId}/consumers/${missingConsumerId}`).expect(404);
      await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'checkout', operations: ['POST /orders'] })
        .expect(409);

      const billingResponse = await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Billing worker', operations: ['GET /orders', 'GET /receipts'] })
        .expect(201);
      const billingId = billingResponse.body.id;
      const catalogResponse = await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Catalog search', operations: ['GET /catalog'] })
        .expect(201);
      const catalogId = catalogResponse.body.id;

      const transientConsumer = await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Temporary client', operations: ['GET /orders'] })
        .expect(201);
      const consumerList = await client.get(`/api/apis/${apiId}/consumers`).expect(200);
      assert.equal(consumerList.body.length, 4);
      await client
        .delete(`/api/apis/${apiId}/consumers/${transientConsumer.body.id}`)
        .expect(204);

      await client
        .post(`/api/apis/${apiId}/consumers`)
        .send({ name: 'Unknown', operations: ['GET /unknown'] })
        .expect(422);
      assert.equal(await models.Consumer.countDocuments({ apiId }), 3);

      const otherApiResponse = await client
        .post('/api/apis')
        .send({ name: `Other ${randomUUID()}` })
        .expect(201);
      const otherApiId = otherApiResponse.body.id;
      await client
        .delete(`/api/apis/${otherApiId}/consumers/${consumerId}`)
        .expect(404);

      await client
        .post(`/api/apis/${apiId}/reports`)
        .send({ baselineId: versionResponse.body.id, candidateId: versionResponse.body.id })
        .expect(422);
      assert.equal(await models.Report.countDocuments({ apiId }), 0);
      await client.get(`/api/apis/${apiId}/reports/not-an-object-id`).expect(400);
      const missingReportId = new mongoose.Types.ObjectId().toString();
      await client.get(`/api/apis/${apiId}/reports/${missingReportId}`).expect(404);

      const zeroConsumerApi = await client
        .post('/api/apis')
        .send({ name: `No consumers ${randomUUID()}` })
        .expect(201);
      const zeroConsumerVersion = await client
        .post(`/api/apis/${zeroConsumerApi.body.id}/versions`)
        .send({ spec })
        .expect(201);
      const zeroConsumerCandidate = await client
        .post(`/api/apis/${zeroConsumerApi.body.id}/versions`)
        .send({ spec: compatibleSpec })
        .expect(201);
      const zeroConsumerReport = await client
        .post(`/api/apis/${zeroConsumerApi.body.id}/reports`)
        .send({
          baselineId: zeroConsumerVersion.body.id,
          candidateId: zeroConsumerCandidate.body.id,
        });
      assert.equal(zeroConsumerReport.status, 201, JSON.stringify(zeroConsumerReport.body));
      assert.equal(zeroConsumerReport.body.registeredCount, 0);
      assert.deepEqual(zeroConsumerReport.body.impacted, []);
      await client.delete(`/api/apis/${zeroConsumerApi.body.id}`).expect(204);

      const otherVersion = await client
        .post(`/api/apis/${otherApiId}/versions`)
        .send({ spec })
        .expect(201);
      const reportCountBeforeCrossApi = await models.Report.countDocuments({});
      await client
        .post(`/api/apis/${apiId}/reports`)
        .send({ baselineId: versionResponse.body.id, candidateId: otherVersion.body.id })
        .expect(422);
      assert.equal(await models.Report.countDocuments({}), reportCountBeforeCrossApi);

      const initialReport = await client
        .post(`/api/apis/${apiId}/reports`)
        .send({ baselineId: versionResponse.body.id, candidateId: breakingVersion.body.id });
      assert.equal(initialReport.status, 201, JSON.stringify(initialReport.body));
      assert.equal(initialReport.body.registeredCount, 3);
      assert.equal(initialReport.body.verdict, 'BLOCK');
      assert.equal(initialReport.body.counts.breaking, 4);
      assert.equal(initialReport.body.counts.additive, 1);
      assert.deepEqual(
        initialReport.body.impacted.map((consumer) => consumer.name),
        ['Billing worker', 'Checkout'],
      );

      const reportList = await client.get(`/api/apis/${apiId}/reports`).expect(200);
      assert.equal(reportList.body.length, 1);
      assert.equal(reportList.body[0].id, initialReport.body.id);
      const originalSnapshot = {
        impacted: initialReport.body.impacted,
        registeredCount: initialReport.body.registeredCount,
        findings: initialReport.body.findings,
        verdict: initialReport.body.verdict,
      };

      await client.delete(`/api/apis/${apiId}/consumers/${billingId}`).expect(204);
      const reopenedReport = await client
        .get(`/api/apis/${apiId}/reports/${initialReport.body.id}`)
        .expect(200);
      assert.deepEqual({
        impacted: reopenedReport.body.impacted,
        registeredCount: reopenedReport.body.registeredCount,
        findings: reopenedReport.body.findings,
        verdict: reopenedReport.body.verdict,
      }, originalSnapshot);

      const freshReport = await client
        .post(`/api/apis/${apiId}/reports`)
        .send({ baselineId: versionResponse.body.id, candidateId: breakingVersion.body.id })
        .expect(201);
      assert.equal(freshReport.body.registeredCount, 2);
      assert.deepEqual(freshReport.body.impacted.map((consumer) => consumer.name), ['Checkout']);

      await client
        .get(`/api/apis/${otherApiId}/reports/${initialReport.body.id}`)
        .expect(404);
      assert.equal(await models.Consumer.findById(catalogId).then(Boolean), true);

      await client.delete(`/api/apis/${apiId}`).expect(204);
      assert.equal(await models.Api.countDocuments({ _id: apiId }), 0);
      assert.equal(await models.Version.countDocuments({ apiId }), 0);
      assert.equal(await models.Consumer.countDocuments({ apiId }), 0);
      assert.equal(await models.Report.countDocuments({ apiId }), 0);

      assert.equal(await models.Report.countDocuments({ apiId: otherApiId }), 0);
      await client.delete(`/api/apis/${otherApiId}`).expect(204);
    } finally {
      if (connection) await connection.close();
      if (memoryServer) await memoryServer.stop();
    }
  },
);
