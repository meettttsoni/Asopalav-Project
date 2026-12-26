const { readJSON, writeJSON } = require('../utils/jsonStore');
const { getOwnerKey } = require('../middleware/authMiddleware');
const { calculateOrderTotals, calculateCouponDiscount } = require('../utils/pricing');
const { buildInvoiceObject, renderInvoiceHTML } = require('../utils/invoice');
const { dispatchOrderNotifications, normalizeIndianPhone } = require('../utils/notifications');

const ORDERS_FILE = 'orders.json';
const CARTS_FILE = 'carts.json';
const COUPONS_FILE = 'coupons.json';

const ORDER_STATUSES = [
  'Processing',
  'Confirmed',
  'Tailoring & QC',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

function ensureStatusHistory(order) {
  if (Array.isArray(order.statusHistory) && order.statusHistory.length > 0) {
    return order;
  }
  const history = [
    {
      status: 'Processing',
      note: 'Order received and awaiting confirmation from Asopalav atelier.',
      updatedAt: order.createdAt || new Date().toISOString(),
      updatedBy: 'System'
    }
  ];
  if (order.status && order.status !== 'Processing') {
    history.push({
      status: order.status,
      note:
        order.status === 'Cancelled'
          ? 'Order was cancelled.'
          : `Order moved to ${order.status}.`,
      updatedAt: order.cancelledAt || order.updatedAt || order.createdAt || new Date().toISOString(),
      updatedBy: order.status === 'Cancelled' ? 'Customer' : 'Admin'
    });
  }
  return { ...order, statusHistory: history };
}

const PAYMENT_LABELS = {
  cod: 'Cash on Delivery',
  upi: 'UPI (GPay, PhonePe, Paytm)',
  online: 'Online Payment (Cards, Net Banking)'
};

async function listCoupons(_req, res, next) {
  try {
    const coupons = await readJSON(COUPONS_FILE, []);
    return res.json({ success: true, coupons });
  } catch (err) {
    return next(err);
  }
}

async function validateCoupon(req, res, next) {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const amount = Number(req.body.amount) || 0;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Please enter a coupon code.' });
    }

    const coupons = await readJSON(COUPONS_FILE, []);
    const coupon = coupons.find((c) => c.code.toUpperCase() === code);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid coupon code.' });
    }
    if (amount < coupon.minAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount of ₹${coupon.minAmount.toLocaleString('en-IN')} required for ${coupon.code}.`
      });
    }

    const discount = calculateCouponDiscount(coupon, amount);
    return res.json({
      success: true,
      coupon,
      discount,
      message: `Coupon ${coupon.code} applied! You saved ₹${discount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
    });
  } catch (err) {
    return next(err);
  }
}

async function placeOrder(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const {
      items: reqItems,
      email,
      shippingAddress = {},
      paymentMethod = 'cod',
      couponCode,
      fromCart = true
    } = req.body;

    const cleanEmail = String(email || '').trim().toLowerCase();
    const firstName = String(shippingAddress.firstName || '').trim();
    const lastName = String(shippingAddress.lastName || '').trim();
    const addressLine = String(shippingAddress.address || '').trim();
    const city = String(shippingAddress.city || '').trim();
    const pincode = String(shippingAddress.pincode || '').replace(/\D/g, '');
    const phoneDigits = normalizeIndianPhone(shippingAddress.phone || '');

    const errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (firstName.length < 2) {
      errors.firstName = 'First name is required (min 2 characters).';
    }
    if (lastName.length < 2) {
      errors.lastName = 'Last name is required (min 2 characters).';
    }
    if (addressLine.length < 6) {
      errors.address = 'Please enter a complete street address.';
    }
    if (city.length < 2) {
      errors.city = 'City is required.';
    }
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      errors.pincode = 'Enter a valid 6-digit Indian PIN code.';
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      errors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors
      });
    }

    shippingAddress.firstName = firstName;
    shippingAddress.lastName = lastName;
    shippingAddress.address = addressLine;
    shippingAddress.city = city;
    shippingAddress.pincode = pincode;
    shippingAddress.phone = phoneDigits;

    let orderItems = Array.isArray(reqItems) ? reqItems : [];
    if (orderItems.length === 0) {
      const carts = await readJSON(CARTS_FILE, {});
      orderItems = carts[owner] || [];
    }

    if (orderItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Cannot place an order with an empty bag.' });
    }

    const coupons = await readJSON(COUPONS_FILE, []);
    const matchedCoupon = couponCode
      ? coupons.find((c) => c.code.toUpperCase() === String(couponCode).trim().toUpperCase())
      : null;

    const totals = calculateOrderTotals(orderItems, matchedCoupon, shippingAddress.state);

    const suffix = Date.now().toString().slice(-8);
    const orderNumber = `ASO${suffix}`;
    const invoiceNumber = `INV-ASO-${new Date().getFullYear()}-${suffix.slice(-5)}`;
    const now = new Date();

    const newOrder = {
      orderNumber,
      invoiceNumber,
      ownerKey: owner,
      userId: req.user?.id || null,
      email: String(email).trim(),
      orderDate: now.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      createdAt: now.toISOString(),
      status: 'Processing',
      paymentMethodKey: paymentMethod,
      paymentMethod: PAYMENT_LABELS[paymentMethod] || 'Cash on Delivery',
      shippingAddress,
      items: totals.items,
      baseSubtotal: totals.baseSubtotal,
      gstRate: totals.gstRate,
      cgst: totals.cgst,
      sgst: totals.sgst,
      igst: totals.igst,
      totalGst: totals.totalGst,
      subtotalInclGst: totals.subtotalInclGst,
      appliedCoupon: totals.couponCode,
      discount: totals.discount,
      shippingFee: totals.shippingFee,
      grandTotal: totals.grandTotal,
      totalAmount: totals.grandTotal.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }),
      trackingNumber: `TRK${suffix}`,
      courierPartner: 'BlueDart Express',
      statusHistory: [
        {
          status: 'Processing',
          note: 'Order placed successfully. Awaiting confirmation from Asopalav atelier.',
          updatedAt: now.toISOString(),
          updatedBy: 'Customer'
        }
      ]
    };

    const orders = await readJSON(ORDERS_FILE, []);
    orders.unshift(newOrder);
    await writeJSON(ORDERS_FILE, orders);

    // Clear persisted cart if order was placed from cart
    if (fromCart) {
      const carts = await readJSON(CARTS_FILE, {});
      carts[owner] = [];
      await writeJSON(CARTS_FILE, carts);
    }

    const invoice = buildInvoiceObject(newOrder);
    const notifications = await dispatchOrderNotifications(newOrder, invoice);

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order: newOrder,
      invoice,
      notifications
    });
  } catch (err) {
    return next(err);
  }
}

async function listOrders(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const includeCancelled = req.query.includeCancelled !== 'false';
    const orders = await readJSON(ORDERS_FILE, []);
    const userOrders = orders
      .filter((o) => o.ownerKey === owner && (includeCancelled || o.status !== 'Cancelled'))
      .map(ensureStatusHistory);
    return res.json({ success: true, count: userOrders.length, orders: userOrders });
  } catch (err) {
    return next(err);
  }
}

async function getOrderByNumber(req, res, next) {
  try {
    const { orderNumber } = req.params;
    const orders = await readJSON(ORDERS_FILE, []);
    const order = orders.find((o) => o.orderNumber === orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const enriched = ensureStatusHistory(order);
    return res.json({ success: true, order: enriched, invoice: buildInvoiceObject(enriched) });
  } catch (err) {
    return next(err);
  }
}

async function getOrderInvoice(req, res, next) {
  try {
    const { orderNumber } = req.params;
    const { format = 'json' } = req.query;
    const orders = await readJSON(ORDERS_FILE, []);
    const order = orders.find((o) => o.orderNumber === orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }
    const invoice = buildInvoiceObject(order);
    if (format === 'html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(renderInvoiceHTML(invoice));
    }
    return res.json({ success: true, invoice });
  } catch (err) {
    return next(err);
  }
}

async function cancelOrder(req, res, next) {
  try {
    const { orderNumber } = req.params;
    const orders = await readJSON(ORDERS_FILE, []);
    const idx = orders.findIndex((o) => o.orderNumber === orderNumber);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (!['Processing', 'Confirmed'].includes(orders[idx].status)) {
      return res.status(400).json({
        success: false,
        message: `Orders in "${orders[idx].status}" stage cannot be cancelled.`
      });
    }
    const nowIso = new Date().toISOString();
    const existing = ensureStatusHistory(orders[idx]);
    orders[idx] = {
      ...existing,
      status: 'Cancelled',
      cancelledAt: nowIso,
      updatedAt: nowIso,
      statusHistory: [
        ...existing.statusHistory,
        {
          status: 'Cancelled',
          note: 'Order cancelled by customer.',
          updatedAt: nowIso,
          updatedBy: req.user?.name || 'Customer'
        }
      ]
    };
    await writeJSON(ORDERS_FILE, orders);
    return res.json({ success: true, message: `Order #${orderNumber} cancelled.`, order: orders[idx] });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  ORDER_STATUSES,
  ensureStatusHistory,
  listCoupons,
  validateCoupon,
  placeOrder,
  listOrders,
  getOrderByNumber,
  getOrderInvoice,
  cancelOrder
};
