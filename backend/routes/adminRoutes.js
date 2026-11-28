const express = require('express');
const router = express.Router();
const {
  getAdminOverview,
  listCustomers,
  getCustomerDetails,
  updateCustomer,
  listWorkers,
  createWorker,
  updateWorker
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/customers', listCustomers);
router.get('/customers/:id', getCustomerDetails);
router.put('/customers/:id', updateCustomer);

router.get('/workers', listWorkers);
router.post('/workers', createWorker);
router.put('/workers/:id', updateWorker);

module.exports = router;
