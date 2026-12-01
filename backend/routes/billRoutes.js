const express = require('express');
const router = express.Router();
const {
  createBill,
  listBills,
  updateBill,
  approveOrRejectBill,
  downloadBillPDF,
  initiatePayment,
  verifyRazorpayPayment,
  confirmPaymentStatus,
  listPayments
} = require('../controllers/billController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);

router.get('/', listBills);
router.post('/', authorize('admin', 'worker'), createBill);
router.put('/:id', authorize('admin', 'worker'), updateBill);
router.patch('/:id/approval', authorize('admin'), approveOrRejectBill);
router.get('/:id/pdf', downloadBillPDF);

// Payments
router.get('/payments/list', listPayments);
router.post('/payments', authorize('customer'), initiatePayment);
router.post('/payments/razorpay/verify', authorize('customer'), verifyRazorpayPayment);
router.patch('/payments/:id/confirm', authorize('admin', 'worker'), confirmPaymentStatus);

module.exports = router;
