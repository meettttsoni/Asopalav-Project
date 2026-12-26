/**
 * Pure formatting and presentation helpers.
 * All catalog data (products, categories, stores, coupons, orders) comes from the Node.js API.
 */

export function parsePrice(priceString) {
  if (!priceString) return 0;
  if (typeof priceString === 'number') return priceString;
  const cleaned = String(priceString)
    .replace(/Rs\./gi, '')
    .replace(/₹/g, '')
    .replace(/,/g, '')
    .trim();
  const value = parseFloat(cleaned);
  return Number.isNaN(value) ? 0 : value;
}

export function calculateGST(priceString) {
  const basePrice = parsePrice(priceString);
  const gstAmount = basePrice * 0.12;
  const totalPrice = basePrice + gstAmount;
  return { basePrice, gstAmount, totalPrice };
}

export function formatINR(amount, showDecimals = false) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  })}`;
}

export function extractSkuFromUrl(url = '') {
  const filename = url.split('/').pop().split('?')[0];
  const match = filename.match(/^([a-zA-Z]{4,6}\d{3,5}[a-zA-Z]?)/);
  return match ? match[1].toUpperCase() : filename;
}

/**
 * Returns real distinct images belonging to the EXACT same garment.
 * Uses product.images (verified multi-angle gallery from asopalav.in) when available.
 */
export function getProductGallery(product) {
  if (!product) return [];

  if (Array.isArray(product.images) && product.images.length > 0) {
    const unique = Array.from(new Set(product.images.filter(Boolean)));
    return unique.map((src, idx) => ({
      src,
      label: idx === 0 ? 'Main View' : `View ${idx + 1}`
    }));
  }

  if (!product.image) return [];

  const images = [{ src: product.image, label: product.title || 'Garment View' }];

  const hasMatchingHover =
    product.hoverImage &&
    product.hoverImage !== product.image &&
    extractSkuFromUrl(product.hoverImage) === extractSkuFromUrl(product.image);

  if (hasMatchingHover) {
    images.push({ src: product.hoverImage, label: 'Alternate Angle' });
  }

  return images;
}

export function inferFabric(title = '') {
  const t = title.toLowerCase();
  if (t.includes('banarasi')) return 'Banarasi Silk';
  if (t.includes('patola')) return 'Patola Silk';
  if (t.includes('gharchola')) return 'Gharchola Silk';
  if (t.includes('satin')) return 'Satin Silk';
  if (t.includes('tussar')) return 'Tussar Silk';
  if (t.includes('silk')) return 'Pure / Art Silk';
  if (t.includes('georgette')) return 'Georgette';
  if (t.includes('linen')) return 'Linen';
  if (t.includes('rayon')) return 'Rayon';
  if (t.includes('cotton')) return 'Cotton';
  if (t.includes('organza')) return 'Organza';
  if (t.includes('crepe')) return 'Crepe';
  return 'Artisan Blend';
}

export function getProductBadge(product, idx = 0) {
  const title = (product?.title || '').toLowerCase();
  if (title.includes('gharchola') || title.includes('patola')) return 'Heritage';
  if (title.includes('bridal') || title.includes('zari')) return 'Signature';
  if (idx % 7 === 0) return 'Bestseller';
  if (idx % 9 === 0) return 'New Arrival';
  return null;
}
