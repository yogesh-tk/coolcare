const Review = require('../models/Review');
const Complaint = require('../models/Complaint');
const WorkerProfile = require('../models/WorkerProfile');
const { notifyAdmins, createNotification } = require('../services/notificationService');

const ALLOWED_REVIEW_STATUSES = ['Work Completed', 'Bill Generated', 'Closed'];

const createReview = async (req, res, next) => {
  try {
    const { complaintId, rating, description } = req.body;
    const numericRating = Number(rating);

    if (!complaintId || !numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ success: false, message: 'Valid complaint ID and rating (1-5) are required.' });
    }
    if (!description || String(description).trim().length < 5) {
      return res.status(400).json({ success: false, message: 'Please provide a brief review description (min 5 characters).' });
    }

    const complaint = await Complaint.findById(complaintId);
    if (!complaint) return res.status(404).json({ success: false, message: 'Service request not found.' });
    if (String(complaint.customerId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You can only review your own service requests.' });
    }
    if (!ALLOWED_REVIEW_STATUSES.includes(complaint.status)) {
      return res.status(400).json({
        success: false,
        message: 'Reviews can only be submitted after the service has been completed.'
      });
    }

    const existing = await Review.findOne({ complaintId: complaint._id });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You have already submitted a review for this service request.' });
    }

    const imagePath = req.file ? `/uploads/reviews/${req.file.filename}` : '';
    const review = await Review.create({
      complaintId: complaint._id,
      customerId: req.user._id,
      workerId: complaint.assignedWorkerId || null,
      rating: numericRating,
      description: String(description).trim(),
      image: imagePath
    });

    if (complaint.assignedWorkerId) {
      const stats = await Review.aggregate([
        { $match: { workerId: complaint.assignedWorkerId } },
        { $group: { _id: '$workerId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
      ]);
      if (stats.length) {
        await WorkerProfile.findOneAndUpdate(
          { userId: complaint.assignedWorkerId },
          { ratingAvg: Number(stats[0].avg.toFixed(2)), totalRatings: stats[0].count }
        );
      }

      await createNotification({
        userId: complaint.assignedWorkerId,
        type: 'NEW_REVIEW',
        title: `New ${numericRating}-Star Review`,
        message: `${req.user.fullName} rated job ${complaint.complaintId} ${numericRating}/5.`,
        relatedModel: 'Review',
        relatedId: String(review._id)
      });
    }

    await notifyAdmins({
      type: 'NEW_REVIEW',
      title: `New Customer Review (${numericRating}/5)`,
      message: `${req.user.fullName} reviewed ${complaint.complaintId}: "${String(description).slice(0, 60)}"`,
      relatedModel: 'Review',
      relatedId: String(review._id)
    });

    const populated = await Review.findById(review._id)
      .populate('customerId', 'fullName')
      .populate('workerId', 'fullName')
      .populate('complaintId', 'complaintId title acBrandName acModelName');

    res.status(201).json({ success: true, message: 'Thank you for your review!', data: populated });
  } catch (err) {
    next(err);
  }
};

const listReviews = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'customer') filter.customerId = req.user._id;
    else if (req.user.role === 'worker') filter.workerId = req.user._id;

    const reviews = await Review.find(filter)
      .populate('customerId', 'fullName email')
      .populate('workerId', 'fullName')
      .populate('complaintId', 'complaintId title acBrandName acModelName problemCategory')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
};

module.exports = { createReview, listReviews };
