const { readJSON, writeJSON } = require('../utils/jsonStore');
const { getOwnerKey } = require('../middleware/authMiddleware');
const { calculateOrderTotals } = require('../utils/pricing');

const CARTS_FILE = 'carts.json';

function findProductInCatalog(catalog, productId) {
  const categories = catalog.categories || {};
  for (const slug of Object.keys(categories)) {
    const found = (categories[slug].products || []).find((p) => String(p.id) === String(productId));
    if (found) return { ...found, category: slug };
  }
  return null;
}

function buildCartResponse(items) {
  const totals = calculateOrderTotals(items, null, 'Gujarat');
  const count = items.reduce((sum, i) => sum + (i.quantity || 1), 0);
  return {
    items: totals.items,
    count,
    baseSubtotal: totals.baseSubtotal,
    totalGst: totals.totalGst,
    cartTotal: totals.subtotalInclGst,
    shippingFee: totals.shippingFee,
    freeShippingThreshold: totals.freeShippingThreshold
  };
}

async function getCart(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const carts = await readJSON(CARTS_FILE, {});
    const items = carts[owner] || [];
    return res.json({ success: true, ...buildCartResponse(items) });
  } catch (err) {
    return next(err);
  }
}

async function addItem(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const { productId, product: clientProduct, quantity = 1, selectedSize = 'Free Size' } = req.body;
    const id = productId || clientProduct?.id;
    if (!id) {
      return res.status(400).json({ success: false, message: 'productId is required.' });
    }

    const catalog = await readJSON('products.json', { categories: {} });
    const catalogProduct = findProductInCatalog(catalog, id) || clientProduct;
    if (!catalogProduct) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const qty = Math.max(1, Number(quantity) || 1);
    const size = selectedSize || 'Free Size';

    const carts = await readJSON(CARTS_FILE, {});
    const items = carts[owner] ? [...carts[owner]] : [];
    const idx = items.findIndex(
      (i) => String(i.id) === String(catalogProduct.id) && (i.selectedSize || 'Free Size') === size
    );

    if (idx > -1) {
      items[idx] = { ...items[idx], quantity: (items[idx].quantity || 1) + qty };
    } else {
      items.push({
        id: catalogProduct.id,
        title: catalogProduct.title,
        price: catalogProduct.price,
        image: catalogProduct.image,
        selectedSize: size,
        quantity: qty
      });
    }

    carts[owner] = items;
    await writeJSON(CARTS_FILE, carts);

    return res.status(201).json({ success: true, message: 'Added to bag.', ...buildCartResponse(items) });
  } catch (err) {
    return next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const { productId } = req.params;
    const { quantity, selectedSize } = req.body;
    const qty = Number(quantity);

    const carts = await readJSON(CARTS_FILE, {});
    let items = carts[owner] ? [...carts[owner]] : [];

    if (qty <= 0) {
      items = items.filter((i) => {
        const sameId = String(i.id) === String(productId);
        const sameSize = selectedSize === undefined || (i.selectedSize || 'Free Size') === selectedSize;
        return !(sameId && sameSize);
      });
    } else {
      items = items.map((i) => {
        const sameId = String(i.id) === String(productId);
        const sameSize = selectedSize === undefined || (i.selectedSize || 'Free Size') === selectedSize;
        return sameId && sameSize ? { ...i, quantity: qty } : i;
      });
    }

    carts[owner] = items;
    await writeJSON(CARTS_FILE, carts);
    return res.json({ success: true, ...buildCartResponse(items) });
  } catch (err) {
    return next(err);
  }
}

async function removeItem(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const { productId } = req.params;
    const { selectedSize } = req.query;

    const carts = await readJSON(CARTS_FILE, {});
    const items = (carts[owner] || []).filter((i) => {
      const sameId = String(i.id) === String(productId);
      const sameSize = !selectedSize || (i.selectedSize || 'Free Size') === selectedSize;
      return !(sameId && sameSize);
    });

    carts[owner] = items;
    await writeJSON(CARTS_FILE, carts);
    return res.json({ success: true, ...buildCartResponse(items) });
  } catch (err) {
    return next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const carts = await readJSON(CARTS_FILE, {});
    carts[owner] = [];
    await writeJSON(CARTS_FILE, carts);
    return res.json({ success: true, ...buildCartResponse([]) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
