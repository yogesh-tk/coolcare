const mongoose = require('mongoose');

const workerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    specialization: {
      type: String,
      default: 'General AC Service',
      trim: true
    },
    experience: {
      type: Number,
      default: 1,
      min: 0
    },
    availability: {
      type: String,
      enum: ['Available', 'Busy', 'On Leave'],
      default: 'Available'
    },
    ratingAvg: {
      type: Number,
      default: 0
    },
    totalRatings: {
      type: Number,
      default: 0
    },
    completedJobsCount: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);
