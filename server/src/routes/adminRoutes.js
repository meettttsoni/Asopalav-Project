const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const {
  getDashboardStats,
  listAllOrders,
  updateOrderStatus,
  listAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listInquiries
} = require('../controllers/adminController');

const router = express.Router();

// All admin endpoints strictly require valid JWT + role === 'admin'
router.use(requireAuth, requireAdmin);

router.get('/stats', getDashboardStats);
router.get('/orders', listAllOrders);
router.patch('/orders/:orderNumber/status', updateOrderStatus);
router.get('/products', listAdminProducts);
router.post('/products', createProduct);
router.patch('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);
router.get('/inquiries', listInquiries);

module.exports = router;
