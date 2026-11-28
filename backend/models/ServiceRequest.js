const mongoose = require('mongoose');

const serviceRequestSchema = new mongoose.Schema(
  {
    serviceId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null
    },
    assignedWorkerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    acBrand: {
      type: String,
      required: true,
      trim: true
    },
    acModel: {
      type: String,
      default: '',
      trim: true
    },
    acType: {
      type: String,
      required: true,
      trim: true
    },
    capacity: {
      type: String,
      required: true,
      trim: true
    },
    installationDate: {
      type: Date,
      default: null
    },
    serviceType: {
      type: String,
      required: true,
      trim: true
    },
    preferredDate: {
      type: Date,
      required: true
    },
    preferredTime: {
      type: String,
      required: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      default: 'Pending'
    },
    completedDate: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);
