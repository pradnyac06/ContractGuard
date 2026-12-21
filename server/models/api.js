import mongoose from 'mongoose';

export const apiSchema = new mongoose.Schema(
  {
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
  },
  {
    collection: 'apis',
    timestamps: true,
    versionKey: false,
  },
);

apiSchema.index({ nameKey: 1 }, { unique: true });
