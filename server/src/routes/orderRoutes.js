const express = require('express');
const {
  listCoupons,
  validateCoupon,
  placeOrder,
  listOrders,
  getOrderByNumber,
  getOrderInvoice,
  cancelOrder
} = require('../controllers/orderController');
const { optionalAuth, requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(optionalAuth);

router.get('/coupons', listCoupons);
router.post('/coupons/validate', validateCoupon);

router.post('/orders', requireAuth, placeOrder);
router.get('/orders', listOrders);
router.get('/orders/:orderNumber', getOrderByNumber);
router.get('/orders/:orderNumber/invoice', getOrderInvoice);
router.patch('/orders/:orderNumber/cancel', requireAuth, cancelOrder);

module.exports = router;
