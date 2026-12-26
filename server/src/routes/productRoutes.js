const express = require('express');
const {
  listProducts,
  getFeatured,
  getProductById,
  listCategories,
  listStores,
  getStoreById
} = require('../controllers/productController');
const { getSiteConfig, getFilters } = require('../controllers/configController');

const router = express.Router();

router.get('/site-config', getSiteConfig);
router.get('/filters', getFilters);
router.get('/categories', listCategories);
router.get('/products', listProducts);
router.get('/products/featured', getFeatured);
router.get('/products/:id', getProductById);
router.get('/stores', listStores);
router.get('/stores/:id', getStoreById);

module.exports = router;
