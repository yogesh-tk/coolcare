const express = require('express');
const router = express.Router();
const {
  createComplaint,
  getMyComplaints,
  getAllComplaintsAdmin,
  getComplaintById,
  approveOrRejectComplaint,
  assignWorkerToComplaint
} = require('../controllers/complaintController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadComplaintImage } = require('../middleware/uploadMiddleware');

router.use(protect);

router.post('/', authorize('customer'), uploadComplaintImage.single('image'), createComplaint);
router.get('/my', authorize('customer'), getMyComplaints);

router.get('/admin/all', authorize('admin'), getAllComplaintsAdmin);
router.patch('/:id/decision', authorize('admin'), approveOrRejectComplaint);
router.patch('/:id/assign', authorize('admin'), assignWorkerToComplaint);

router.get('/:id', getComplaintById);

module.exports = router;
