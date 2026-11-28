const mongoose = require('mongoose');

const catalogOptionSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      enum: ['acType', 'acCapacity', 'serviceCategory'],
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

catalogOptionSchema.index({ kind: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('CatalogOption', catalogOptionSchema);
