const express = require('express');
const router = express.Router();
const { createReview, listReviews } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadReviewImage } = require('../middleware/uploadMiddleware');

router.use(protect);

router.get('/', listReviews);
router.post('/', authorize('customer'), uploadReviewImage.single('image'), createReview);

module.exports = router;
