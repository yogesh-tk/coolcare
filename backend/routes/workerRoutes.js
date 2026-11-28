const express = require('express');
const router = express.Router();
const { getWorkerDashboard, updateJobStatus } = require('../controllers/workerController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('worker'));

router.get('/dashboard', getWorkerDashboard);
router.patch('/jobs/:id/status', updateJobStatus);

module.exports = router;
