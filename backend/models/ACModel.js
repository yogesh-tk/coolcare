const mongoose = require('mongoose');

const acModelSchema = new mongoose.Schema(
  {
    brandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ACBrand',
      required: true,
      index: true
    },
    modelName: {
      type: String,
      required: [true, 'Model name is required'],
      trim: true
    },
    acType: {
      type: String,
      required: [true, 'AC Type is required'],
      trim: true
    },
    capacities: {
      type: [String],
      default: ['1 Ton', '1.5 Ton', '2 Ton']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

acModelSchema.index({ brandId: 1, modelName: 1 }, { unique: true });

module.exports = mongoose.model('ACModel', acModelSchema);
