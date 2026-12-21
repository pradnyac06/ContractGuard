import mongoose from 'mongoose';

const countsSchema = new mongoose.Schema(
  {
    breaking: { type: Number, required: true, min: 0, immutable: true },
    additive: { type: Number, required: true, min: 0, immutable: true },
  },
  { _id: false },
);

const findingSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, immutable: true },
    severity: { type: String, enum: ['breaking', 'additive'], required: true, immutable: true },
    operation: { type: String, required: true, immutable: true },
    field: { type: String, required: true, immutable: true },
    before: { type: mongoose.Schema.Types.Mixed, default: null, immutable: true },
    after: { type: mongoose.Schema.Types.Mixed, default: null, immutable: true },
    fix: { type: String, required: true, immutable: true },
  },
  { _id: false },
);

const impactedSchema = new mongoose.Schema(
  {
    id: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
    name: { type: String, required: true, immutable: true },
    operations: { type: [String], required: true, immutable: true },
  },
  { _id: false },
);

export const reportSchema = new mongoose.Schema(
  {
    apiId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Api',
      required: true,
      immutable: true,
    },
    baselineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Version',
      required: true,
      immutable: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Version',
      required: true,
      immutable: true,
    },
    baselineVersion: { type: String, required: true, immutable: true },
    candidateVersion: { type: String, required: true, immutable: true },
    verdict: { type: String, enum: ['PASS', 'BLOCK'], required: true, immutable: true },
    counts: { type: countsSchema, required: true, immutable: true },
    findings: { type: [findingSchema], required: true, immutable: true },
    impacted: { type: [impactedSchema], required: true, immutable: true },
    registeredCount: { type: Number, required: true, min: 0, immutable: true },
  },
  {
    collection: 'reports',
    timestamps: true,
    versionKey: false,
  },
);

reportSchema.index({ apiId: 1, createdAt: -1 });
