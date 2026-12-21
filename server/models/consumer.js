import mongoose from 'mongoose';

export const consumerSchema = new mongoose.Schema(
  {
    apiId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Api',
      required: true,
      immutable: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    nameKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 1,
      maxlength: 80,
    },
    operations: {
      type: [String],
      required: true,
      validate: {
        validator: (operations) => (
          operations.length > 0 && new Set(operations).size === operations.length
        ),
        message: 'Operations must be nonempty and unique.',
      },
    },
  },
  {
    collection: 'consumers',
    timestamps: true,
    versionKey: false,
  },
);

consumerSchema.index({ apiId: 1, nameKey: 1 }, { unique: true });
