const express = require('express');
const router = express.Router();
const { getCustomerDashboard } = require('../controllers/customerController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('customer'));
router.get('/dashboard', getCustomerDashboard);

module.exports = router;
