const express = require('express');
const router = express.Router();
const {
  getCatalogPublic,
  getModelsByBrand,
  getAllBrandsAdmin,
  createBrand,
  updateBrand,
  deleteBrand,
  createModel,
  updateModel,
  deleteModel,
  createCatalogOption,
  updateCatalogOption,
  deleteCatalogOption
} = require('../controllers/brandController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public / Customer accessible catalog endpoints
router.get('/catalog', getCatalogPublic);
router.get('/:brandId/models', getModelsByBrand);

// Admin catalog management
router.get('/admin/all', protect, authorize('admin'), getAllBrandsAdmin);
router.post('/brands', protect, authorize('admin'), createBrand);
router.put('/brands/:id', protect, authorize('admin'), updateBrand);
router.delete('/brands/:id', protect, authorize('admin'), deleteBrand);

router.post('/models', protect, authorize('admin'), createModel);
router.put('/models/:id', protect, authorize('admin'), updateModel);
router.delete('/models/:id', protect, authorize('admin'), deleteModel);

router.post('/options', protect, authorize('admin'), createCatalogOption);
router.put('/options/:id', protect, authorize('admin'), updateCatalogOption);
router.delete('/options/:id', protect, authorize('admin'), deleteCatalogOption);

module.exports = router;
