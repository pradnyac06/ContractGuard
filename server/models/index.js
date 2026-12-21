import mongoose from 'mongoose';
import { apiSchema } from './api.js';
import { consumerSchema } from './consumer.js';
import { reportSchema } from './report.js';
import { versionSchema } from './version.js';

function modelFor(connection, name, schema, collection) {
  return connection.models[name] ?? connection.model(name, schema, collection);
}

export function createModels(connection = mongoose.connection) {
  return {
    Api: modelFor(connection, 'Api', apiSchema, 'apis'),
    Version: modelFor(connection, 'Version', versionSchema, 'versions'),
    Consumer: modelFor(connection, 'Consumer', consumerSchema, 'consumers'),
    Report: modelFor(connection, 'Report', reportSchema, 'reports'),
  };
}

export async function initializeIndexes(models) {
  await Promise.all(Object.values(models).map((model) => model.init()));
}

export function serializeApi(document) {
  return { id: String(document._id), name: document.name };
}

export function serializeVersion(document, { includeSpec = false } = {}) {
  const result = {
    id: String(document._id),
    apiId: String(document.apiId),
    version: document.version,
    operations: [...document.operations].sort(),
  };
  if (includeSpec) result.specJson = document.specJson;
  return result;
}

export function serializeConsumer(document) {
  return {
    id: String(document._id),
    apiId: String(document.apiId),
    name: document.name,
    operations: [...document.operations].sort(),
  };
}

export function serializeReport(document) {
  return {
    id: String(document._id),
    apiId: String(document.apiId),
    createdAt: document.createdAt,
    baselineId: String(document.baselineId),
    candidateId: String(document.candidateId),
    baselineVersion: document.baselineVersion,
    candidateVersion: document.candidateVersion,
    verdict: document.verdict,
    counts: {
      breaking: document.counts.breaking,
      additive: document.counts.additive,
    },
    findings: document.findings.map((finding) => ({
      code: finding.code,
      severity: finding.severity,
      operation: finding.operation,
      field: finding.field,
      before: finding.before ?? null,
      after: finding.after ?? null,
      fix: finding.fix,
    })),
    impacted: document.impacted.map((consumer) => ({
      id: String(consumer.id),
      name: consumer.name,
      operations: [...consumer.operations],
    })),
    registeredCount: document.registeredCount,
  };
}
