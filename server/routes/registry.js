import { Router } from 'express';
import mongoose from 'mongoose';
import { compareContracts } from '../domain/compatibility.js';
import { computeConsumerImpact } from '../domain/impact.js';
import { parseOpenApi } from '../domain/openapi.js';
import { AppError } from '../errors.js';
import {
  createModels,
  serializeApi,
  serializeConsumer,
  serializeReport,
  serializeVersion,
} from '../models/index.js';

const MAX_SPEC_BYTES = 512 * 1024;
const MAX_LIST_RESULTS = 200;
const MAX_SUBSCRIPTIONS = 500;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function requireRecord(value, path) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_REQUEST', 'Expected a JSON object.', path);
  }
  return value;
}

function validateId(value, path) {
  if (!OBJECT_ID_PATTERN.test(value)) {
    throw new AppError(400, 'INVALID_ID', 'ID must be a 24-character hexadecimal ObjectId.', path);
  }
  return new mongoose.Types.ObjectId(value);
}

function normalizeName(value, path) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_REQUEST', 'Name must be a string.', path);
  }
  const name = value.trim();
  if (name.length < 1 || name.length > 80) {
    throw new AppError(400, 'INVALID_REQUEST', 'Name must be 1–80 characters.', path);
  }
  return name;
}

async function requireApi(Api, apiId) {
  const api = await Api.findById(apiId);
  if (!api) throw new AppError(404, 'NOT_FOUND', 'API record was not found.');
  return api;
}

export function createRegistryRouter({ connection = mongoose.connection, models = createModels(connection) } = {}) {
  const router = Router();
  const { Api, Version, Consumer, Report } = models;

  router.post('/apis', async (req, res) => {
    const body = requireRecord(req.body, '$');
    const name = normalizeName(body.name, '$.name');
    const api = await Api.create({ name, nameKey: name.toLocaleLowerCase('en-US') });
    res.status(201).json(serializeApi(api));
  });

  router.get('/apis', async (_req, res) => {
    const apis = await Api.find().sort({ nameKey: 1 }).limit(MAX_LIST_RESULTS).lean();
    res.json(apis.map((api) => serializeApi(api)));
  });

  router.delete('/apis/:apiId', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    await requireApi(Api, apiId);

    const results = await Promise.allSettled([
      Version.deleteMany({ apiId }),
      Consumer.deleteMany({ apiId }),
      Report.deleteMany({ apiId }),
    ]);
    const failed = results.find((result) => result.status === 'rejected');
    if (failed) throw failed.reason;

    await Api.deleteOne({ _id: apiId });
    res.status(204).end();
  });

  router.post('/apis/:apiId/versions', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    await requireApi(Api, apiId);
    const body = requireRecord(req.body, '$');
    const spec = body.spec;
    requireRecord(spec, '$.spec');

    let serialized;
    try {
      serialized = JSON.stringify(spec);
    } catch {
      throw new AppError(400, 'INVALID_REQUEST', 'Specification must be JSON serializable.', '$.spec');
    }
    if (Buffer.byteLength(serialized, 'utf8') > MAX_SPEC_BYTES) {
      throw new AppError(413, 'PAYLOAD_TOO_LARGE', 'OpenAPI specification exceeds 512 KiB.', '$.spec');
    }

    const normalized = parseOpenApi(spec);
    const version = await Version.create({
      apiId,
      version: normalized.version,
      specJson: serialized,
      operations: Object.keys(normalized.operations),
    });
    res.status(201).json(serializeVersion(version));
  });

  router.get('/apis/:apiId/versions', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    await requireApi(Api, apiId);
    const versions = await Version.find({ apiId })
      .sort({ createdAt: 1 })
      .limit(MAX_LIST_RESULTS)
      .lean();
    res.json(versions.map((version) => serializeVersion(version)));
  });

  router.post('/apis/:apiId/consumers', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    await requireApi(Api, apiId);
    const body = requireRecord(req.body, '$');
    const name = normalizeName(body.name, '$.name');
    if (!Array.isArray(body.operations) || body.operations.length === 0) {
      throw new AppError(400, 'INVALID_REQUEST', 'Operations must be a nonempty array.', '$.operations');
    }
    if (body.operations.length > MAX_SUBSCRIPTIONS) {
      throw new AppError(400, 'INVALID_REQUEST', `At most ${MAX_SUBSCRIPTIONS} operations may be registered.`, '$.operations');
    }
    if (body.operations.some((operation) => typeof operation !== 'string' || operation.length === 0)) {
      throw new AppError(400, 'INVALID_REQUEST', 'Each operation must be a nonempty string.', '$.operations');
    }
    if (new Set(body.operations).size !== body.operations.length) {
      throw new AppError(400, 'INVALID_REQUEST', 'Operations must not contain duplicates.', '$.operations');
    }

    const savedOperations = await Version.distinct('operations', {
      apiId,
      operations: { $in: body.operations },
    });
    const unknownOperations = body.operations.filter((operation) => !savedOperations.includes(operation));
    if (unknownOperations.length) {
      throw new AppError(
        422,
        'UNKNOWN_SUBSCRIPTION',
        `Operation "${unknownOperations[0]}" does not exist in any saved version for this API.`,
        '$.operations',
      );
    }

    const consumer = await Consumer.create({
      apiId,
      name,
      nameKey: name.toLocaleLowerCase('en-US'),
      operations: body.operations,
    });
    res.status(201).json(serializeConsumer(consumer));
  });

  router.get('/apis/:apiId/consumers', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    await requireApi(Api, apiId);
    const consumers = await Consumer.find({ apiId })
      .sort({ nameKey: 1 })
      .limit(MAX_LIST_RESULTS)
      .lean();
    res.json(consumers.map((consumer) => serializeConsumer(consumer)));
  });

  router.delete('/apis/:apiId/consumers/:consumerId', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    const consumerId = validateId(req.params.consumerId, '$.params.consumerId');
    await requireApi(Api, apiId);
    const result = await Consumer.deleteOne({ _id: consumerId, apiId });
    if (result.deletedCount === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Consumer was not found for this API.');
    }
    res.status(204).end();
  });

  router.post('/apis/:apiId/reports', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    await requireApi(Api, apiId);
    const body = requireRecord(req.body, '$');
    const baselineId = validateId(body.baselineId, '$.baselineId');
    const candidateId = validateId(body.candidateId, '$.candidateId');

    if (baselineId.equals(candidateId)) {
      throw new AppError(422, 'INVALID_COMPARISON', 'Baseline and candidate versions must be different.');
    }

    const [baseline, candidate] = await Promise.all([
      Version.findOne({ _id: baselineId, apiId }),
      Version.findOne({ _id: candidateId, apiId }),
    ]);
    if (!baseline || !candidate) {
      throw new AppError(422, 'INVALID_COMPARISON', 'Both versions must belong to this API.');
    }

    const compatibility = compareContracts(
      JSON.parse(baseline.specJson),
      JSON.parse(candidate.specJson),
    );
    const consumers = await Consumer.find({ apiId }).lean();
    const impacted = computeConsumerImpact(compatibility.findings, consumers);
    const report = await Report.create({
      apiId,
      baselineId,
      candidateId,
      baselineVersion: baseline.version,
      candidateVersion: candidate.version,
      verdict: compatibility.verdict,
      counts: compatibility.counts,
      findings: compatibility.findings,
      impacted,
      registeredCount: consumers.length,
    });

    res.status(201).json(serializeReport(report));
  });

  router.get('/apis/:apiId/reports', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    await requireApi(Api, apiId);
    const reports = await Report.find({ apiId })
      .sort({ createdAt: -1 })
      .limit(MAX_LIST_RESULTS)
      .lean();
    res.json(reports.map((report) => serializeReport(report)));
  });

  router.get('/apis/:apiId/reports/:reportId', async (req, res) => {
    const apiId = validateId(req.params.apiId, '$.params.apiId');
    const reportId = validateId(req.params.reportId, '$.params.reportId');
    await requireApi(Api, apiId);
    const report = await Report.findOne({ _id: reportId, apiId }).lean();
    if (!report) throw new AppError(404, 'NOT_FOUND', 'Report was not found for this API.');
    res.json(serializeReport(report));
  });

  return router;
}
