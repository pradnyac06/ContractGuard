import mongoose from 'mongoose';

export const versionSchema = new mongoose.Schema(
  {
    apiId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Api',
      required: true,
      immutable: true,
    },
    version: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 40,
      immutable: true,
    },
    specJson: {
      type: String,
      required: true,
      immutable: true,
    },
    operations: {
      type: [String],
      required: true,
      immutable: true,
    },
  },
  {
    collection: 'versions',
    timestamps: true,
    versionKey: false,
  },
);

versionSchema.index({ apiId: 1, version: 1 }, { unique: true });
versionSchema.index({ apiId: 1, operations: 1 });
