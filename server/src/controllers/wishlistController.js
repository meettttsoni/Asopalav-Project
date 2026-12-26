const { readJSON, writeJSON } = require('../utils/jsonStore');
const { getOwnerKey } = require('../middleware/authMiddleware');

const WISHLISTS_FILE = 'wishlists.json';

async function getWishlist(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const wishlists = await readJSON(WISHLISTS_FILE, {});
    const items = wishlists[owner] || [];
    return res.json({ success: true, count: items.length, items });
  } catch (err) {
    return next(err);
  }
}

async function toggleWishlist(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const { product } = req.body;
    const productId = req.body.productId || product?.id;
    if (!productId) {
      return res.status(400).json({ success: false, message: 'productId is required.' });
    }

    const wishlists = await readJSON(WISHLISTS_FILE, {});
    const items = wishlists[owner] ? [...wishlists[owner]] : [];
    const exists = items.some((i) => String(i.id) === String(productId));

    let updated;
    let added;
    if (exists) {
      updated = items.filter((i) => String(i.id) !== String(productId));
      added = false;
    } else {
      let itemToAdd = product;
      if (!itemToAdd) {
        const catalog = await readJSON('products.json', { categories: {} });
        for (const slug of Object.keys(catalog.categories || {})) {
          const found = (catalog.categories[slug].products || []).find((p) => String(p.id) === String(productId));
          if (found) {
            itemToAdd = { ...found, category: slug };
            break;
          }
        }
      }
      if (!itemToAdd) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      updated = [itemToAdd, ...items];
      added = true;
    }

    wishlists[owner] = updated;
    await writeJSON(WISHLISTS_FILE, wishlists);
    return res.json({ success: true, added, count: updated.length, items: updated });
  } catch (err) {
    return next(err);
  }
}

async function removeFromWishlist(req, res, next) {
  try {
    const owner = getOwnerKey(req);
    const { productId } = req.params;
    const wishlists = await readJSON(WISHLISTS_FILE, {});
    const updated = (wishlists[owner] || []).filter((i) => String(i.id) !== String(productId));
    wishlists[owner] = updated;
    await writeJSON(WISHLISTS_FILE, wishlists);
    return res.json({ success: true, count: updated.length, items: updated });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getWishlist, toggleWishlist, removeFromWishlist };
