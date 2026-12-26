const { readJSON, writeJSON } = require('../utils/jsonStore');
const { ORDER_STATUSES, ensureStatusHistory } = require('./orderController');
const { sendOrderStatusEmail } = require('../utils/notifications');
const { calculateLineGST } = require('../utils/pricing');
const { flattenProducts } = require('../utils/catalog');

const ORDERS_FILE = 'orders.json';
const PRODUCTS_FILE = 'products.json';
const USERS_FILE = 'users.json';
const CONTACTS_FILE = 'contacts.json';
const VIDEO_CALLS_FILE = 'videoCalls.json';
const NEWSLETTER_FILE = 'newsletter.json';

function parseOrderRevenue(order) {
  if (typeof order.grandTotal === 'number' && !Number.isNaN(order.grandTotal)) {
    return order.grandTotal;
  }
  const parsed = Number(String(order.totalAmount || '0').replace(/[^\d.]/g, ''));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatPriceString(rawPrice) {
  const numeric = Number(String(rawPrice || '').replace(/[^\d.]/g, ''));
  if (Number.isNaN(numeric) || numeric <= 0) return null;
  return {
    numeric,
    formatted: `Rs.${numeric.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`
  };
}

async function getDashboardStats(_req, res, next) {
  try {
    const [ordersRaw, productsData, users, contacts, videoCalls, newsletter] = await Promise.all([
      readJSON(ORDERS_FILE, []),
      readJSON(PRODUCTS_FILE, { categories: {} }),
      readJSON(USERS_FILE, []),
      readJSON(CONTACTS_FILE, []),
      readJSON(VIDEO_CALLS_FILE, []),
      readJSON(NEWSLETTER_FILE, [])
    ]);

    const orders = ordersRaw.map(ensureStatusHistory);
    const activeOrders = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status));
    const deliveredOrders = orders.filter((o) => o.status === 'Delivered');
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');

    const totalRevenue = Number(
      validOrders.reduce((sum, o) => sum + parseOrderRevenue(o), 0).toFixed(2)
    );
    const deliveredRevenue = Number(
      deliveredOrders.reduce((sum, o) => sum + parseOrderRevenue(o), 0).toFixed(2)
    );

    const statusCounts = {};
    ORDER_STATUSES.forEach((s) => {
      statusCounts[s] = orders.filter((o) => o.status === s).length;
    });

    const products = flattenProducts(productsData);
    const categoryCounts = {};
    Object.keys(productsData.categories || {}).forEach((slug) => {
      categoryCounts[slug] = (productsData.categories[slug].products || []).length;
    });

    const customers = users.filter((u) => (u.role || 'user') !== 'admin');

    return res.json({
      success: true,
      stats: {
        totalRevenue,
        deliveredRevenue,
        totalOrders: orders.length,
        activeOrders: activeOrders.length,
        deliveredOrders: deliveredOrders.length,
        cancelledOrders: cancelledOrders.length,
        totalProducts: products.length,
        totalCustomers: customers.length,
        pendingInquiries: contacts.length + videoCalls.length,
        newsletterCount: newsletter.length,
        statusCounts,
        categoryCounts,
        recentOrders: orders.slice(0, 5)
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function listAllOrders(req, res, next) {
  try {
    const { status, search } = req.query;
    const ordersRaw = await readJSON(ORDERS_FILE, []);
    let orders = ordersRaw.map(ensureStatusHistory);

    if (status && status !== 'all') {
      orders = orders.filter((o) => o.status === status);
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      orders = orders.filter((o) => {
        const name = `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase();
        return (
          String(o.orderNumber || '').toLowerCase().includes(q) ||
          String(o.email || '').toLowerCase().includes(q) ||
          String(o.shippingAddress?.phone || '').toLowerCase().includes(q) ||
          String(o.trackingNumber || '').toLowerCase().includes(q) ||
          name.includes(q)
        );
      });
    }

    return res.json({
      success: true,
      count: orders.length,
      statuses: ORDER_STATUSES,
      orders
    });
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const { orderNumber } = req.params;
    const nextStatus = String(req.body.status || '').trim();
    const note = String(req.body.note || '').trim();
    const trackingNumber = String(req.body.trackingNumber || '').trim();
    const courierPartner = String(req.body.courierPartner || '').trim();

    if (!ORDER_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ORDER_STATUSES.join(', ')}`
      });
    }

    const orders = await readJSON(ORDERS_FILE, []);
    const idx = orders.findIndex((o) => o.orderNumber === orderNumber);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const existing = ensureStatusHistory(orders[idx]);
    const nowIso = new Date().toISOString();

    const defaultNotes = {
      Processing: 'Order moved back to processing queue.',
      Confirmed: 'Order confirmed and assigned to our Ahmedabad atelier.',
      'Tailoring & QC': 'Garment is undergoing finishing, steam press, and quality inspection.',
      Shipped: 'Parcel handed over to courier partner for dispatch.',
      'Out for Delivery': 'Order is with the delivery executive and will arrive today.',
      Delivered: 'Order delivered successfully. Thank you for shopping with Asopalav.',
      Cancelled: 'Order cancelled by Asopalav Admin.'
    };

    const updatedOrder = {
      ...existing,
      status: nextStatus,
      updatedAt: nowIso,
      ...(trackingNumber ? { trackingNumber } : {}),
      ...(courierPartner ? { courierPartner } : {}),
      ...(nextStatus === 'Delivered' ? { deliveredAt: nowIso } : {}),
      ...(nextStatus === 'Cancelled' ? { cancelledAt: nowIso } : {}),
      statusHistory: [
        ...existing.statusHistory,
        {
          status: nextStatus,
          note: note || defaultNotes[nextStatus] || `Status updated to ${nextStatus}.`,
          updatedAt: nowIso,
          updatedBy: req.user?.name || 'Admin'
        }
      ]
    };

    orders[idx] = updatedOrder;
    await writeJSON(ORDERS_FILE, orders);

    const emailResult = await sendOrderStatusEmail(updatedOrder, nextStatus, note || defaultNotes[nextStatus]);

    return res.json({
      success: true,
      message: `Order #${orderNumber} updated to "${nextStatus}".`,
      order: updatedOrder,
      emailNotification: emailResult
    });
  } catch (err) {
    return next(err);
  }
}

async function listAdminProducts(req, res, next) {
  try {
    const { category, search } = req.query;
    const data = await readJSON(PRODUCTS_FILE, { categories: {} });
    let products = flattenProducts(data).map((p) => ({
      ...p,
      inclGstPrice: calculateLineGST(p.price, 1).unitTotal
    }));

    if (category && category !== 'all') {
      products = products.filter((p) => p.category === String(category).toLowerCase());
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      products = products.filter(
        (p) => p.title.toLowerCase().includes(q) || String(p.id).toLowerCase().includes(q)
      );
    }

    const categories = Object.keys(data.categories || {}).map((slug) => ({
      slug,
      title: data.categories[slug].title || slug,
      count: (data.categories[slug].products || []).length
    }));

    return res.json({ success: true, count: products.length, categories, products });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || '').trim().toLowerCase();
    const image = String(req.body.image || '').trim();
    const priceInfo = formatPriceString(req.body.price);

    if (title.length < 3) {
      return res.status(400).json({ success: false, message: 'Product title must be at least 3 characters.' });
    }
    if (!priceInfo) {
      return res.status(400).json({ success: false, message: 'Please enter a valid positive base price.' });
    }
    if (!/^https?:\/\//i.test(image)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid http(s) image URL.' });
    }

    const data = await readJSON(PRODUCTS_FILE, { categories: {}, featuredProducts: {} });
    if (!data.categories || !data.categories[category]) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Choose from: ${Object.keys(data.categories || {}).join(', ')}`
      });
    }

    const prefix = category.charAt(0);
    const newProduct = {
      id: `${prefix}-adm-${Date.now().toString().slice(-6)}`,
      title,
      price: priceInfo.formatted,
      image,
      hoverImage: image,
      images: [image]
    };

    data.categories[category].products = [newProduct, ...(data.categories[category].products || [])];
    await writeJSON(PRODUCTS_FILE, data);

    return res.status(201).json({
      success: true,
      message: 'Product added to catalog.',
      product: {
        ...newProduct,
        category,
        categoryTitle: data.categories[category].title || category,
        inclGstPrice: calculateLineGST(newProduct.price, 1).unitTotal
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const data = await readJSON(PRODUCTS_FILE, { categories: {}, featuredProducts: {} });

    let foundSlug = null;
    let foundIdx = -1;
    Object.keys(data.categories || {}).forEach((slug) => {
      const idx = (data.categories[slug].products || []).findIndex((p) => String(p.id) === String(id));
      if (idx !== -1) {
        foundSlug = slug;
        foundIdx = idx;
      }
    });

    if (!foundSlug || foundIdx === -1) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const current = data.categories[foundSlug].products[foundIdx];
    const nextTitle = req.body.title !== undefined ? String(req.body.title).trim() : current.title;
    const nextImage = req.body.image !== undefined ? String(req.body.image).trim() : current.image;
    let nextPrice = current.price;

    if (req.body.price !== undefined) {
      const priceInfo = formatPriceString(req.body.price);
      if (!priceInfo) {
        return res.status(400).json({ success: false, message: 'Please enter a valid positive base price.' });
      }
      nextPrice = priceInfo.formatted;
    }

    if (nextTitle.length < 3) {
      return res.status(400).json({ success: false, message: 'Product title must be at least 3 characters.' });
    }
    if (!/^https?:\/\//i.test(nextImage)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid http(s) image URL.' });
    }

    const updated = {
      ...current,
      title: nextTitle,
      price: nextPrice,
      image: nextImage,
      hoverImage: nextImage === current.image ? current.hoverImage : nextImage,
      images:
        nextImage === current.image
          ? current.images
          : [nextImage, ...(current.images || []).filter((img) => img !== nextImage)]
    };

    data.categories[foundSlug].products[foundIdx] = updated;

    // Keep featuredProducts in sync if this item is featured
    if (data.featuredProducts && Array.isArray(data.featuredProducts[foundSlug])) {
      data.featuredProducts[foundSlug] = data.featuredProducts[foundSlug].map((fp) =>
        String(fp.id) === String(id) ? updated : fp
      );
    }

    await writeJSON(PRODUCTS_FILE, data);

    return res.json({
      success: true,
      message: 'Product updated.',
      product: {
        ...updated,
        category: foundSlug,
        categoryTitle: data.categories[foundSlug].title || foundSlug,
        inclGstPrice: calculateLineGST(updated.price, 1).unitTotal
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const data = await readJSON(PRODUCTS_FILE, { categories: {}, featuredProducts: {} });

    let removed = false;
    Object.keys(data.categories || {}).forEach((slug) => {
      const before = (data.categories[slug].products || []).length;
      data.categories[slug].products = (data.categories[slug].products || []).filter(
        (p) => String(p.id) !== String(id)
      );
      if (data.categories[slug].products.length < before) removed = true;
    });

    if (!removed) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    if (data.featuredProducts) {
      Object.keys(data.featuredProducts).forEach((slug) => {
        if (Array.isArray(data.featuredProducts[slug])) {
          data.featuredProducts[slug] = data.featuredProducts[slug].filter(
            (p) => String(p.id) !== String(id)
          );
        }
      });
    }

    await writeJSON(PRODUCTS_FILE, data);
    return res.json({ success: true, message: 'Product removed from catalog.' });
  } catch (err) {
    return next(err);
  }
}

async function listInquiries(_req, res, next) {
  try {
    const [contacts, videoCalls, newsletter] = await Promise.all([
      readJSON(CONTACTS_FILE, []),
      readJSON(VIDEO_CALLS_FILE, []),
      readJSON(NEWSLETTER_FILE, [])
    ]);

    return res.json({
      success: true,
      contacts,
      videoCalls,
      newsletter
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboardStats,
  listAllOrders,
  updateOrderStatus,
  listAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listInquiries
};
