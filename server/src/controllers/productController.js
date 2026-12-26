const { readJSON } = require('../utils/jsonStore');
const { calculateLineGST } = require('../utils/pricing');
const { flattenProducts } = require('../utils/catalog');

async function listProducts(req, res, next) {
  try {
    const data = await readJSON('products.json', { categories: {} });
    let products = flattenProducts(data);

    const { category, search, types, priceRanges, sort } = req.query;

    if (category) {
      const cat = String(category).toLowerCase();
      products = products.filter((p) => p.category === cat);
    }

    if (search) {
      const q = String(search).toLowerCase().trim();
      products = products.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (types) {
      const typeList = String(types)
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      if (typeList.length > 0) {
        products = products.filter((p) =>
          typeList.some((t) => p.title.toLowerCase().includes(t))
        );
      }
    }

    if (priceRanges) {
      const ranges = String(priceRanges).split(',').filter(Boolean);
      if (ranges.length > 0) {
        products = products.filter((p) => {
          const total = calculateLineGST(p.price, 1).unitTotal;
          return ranges.some((r) => {
            if (r === 'under-3000') return total < 3000;
            if (r === '3000-5000') return total >= 3000 && total < 5000;
            if (r === '5000-7000') return total >= 5000 && total < 7000;
            if (r === 'above-7000') return total >= 7000;
            return true;
          });
        });
      }
    }

    if (sort === 'price-low') {
      products.sort((a, b) => calculateLineGST(a.price).unitTotal - calculateLineGST(b.price).unitTotal);
    } else if (sort === 'price-high') {
      products.sort((a, b) => calculateLineGST(b.price).unitTotal - calculateLineGST(a.price).unitTotal);
    } else if (sort === 'name-az') {
      products.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === 'name-za') {
      products.sort((a, b) => b.title.localeCompare(a.title));
    }

    return res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (err) {
    return next(err);
  }
}

async function getFeatured(_req, res, next) {
  try {
    const data = await readJSON('products.json', { featuredProducts: {} });
    return res.json({
      success: true,
      featuredProducts: data.featuredProducts || {}
    });
  } catch (err) {
    return next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const { id } = req.params;
    const data = await readJSON('products.json', { categories: {} });
    const all = flattenProducts(data);
    const product = all.find((p) => String(p.id) === String(id));
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    const related = all
      .filter((p) => p.category === product.category && String(p.id) !== String(product.id))
      .slice(0, 4);

    return res.json({
      success: true,
      product,
      pricing: calculateLineGST(product.price, 1),
      related
    });
  } catch (err) {
    return next(err);
  }
}

async function listCategories(_req, res, next) {
  try {
    const data = await readJSON('products.json', { categories: {} });
    const cats = data.categories || {};
    const meta = {
      sarees: {
        title: 'Sarees',
        kicker: 'SIX YARDS OF HERITAGE',
        description:
          'From heirloom Patola and Gharchola weaves to weightless satin silks — timeless drapes crafted by Gujarat and Banaras artisans.',
        image:
          'https://asopalav.in/cdn/shop/files/PSAGH1995_33139333-fbfe-4f20-850d-28ff00f0cdbc_1370x.jpg?v=1757058191'
      },
      salwar: {
        title: 'Salwar Suits',
        kicker: 'EFFORTLESS GRACE',
        description:
          'Tailored silhouettes with intricate threadwork, zardozi accents, and breathable weaves designed for daytime celebrations and evenings alike.',
        image:
          'https://asopalav.in/cdn/shop/files/PCCGI1640_7a27c518-899e-4656-907e-383dddf5b6d2_1370x.jpg?v=1758805324'
      },
      lehenga: {
        title: 'Lehenga Choli',
        kicker: 'BRIDAL & FESTIVE COUTURE',
        description:
          'Grand flared skirts, hand-embroidered blouses, and sculpted dupattas created for sangeets, weddings, and unforgettable moments.',
        image:
          'https://asopalav.in/cdn/shop/files/PSKDGI1563_6f07fa36-81a2-4658-8adb-045cbe5e3ac5_1370x.jpg?v=1758805564'
      },
      kurtis: {
        title: 'Kurtis',
        kicker: 'MODERN EVERYDAY ETHNIC',
        description:
          'Refined everyday drapes in pure cotton, linen, and airy rayon — understated craft for workdays, brunches, and intimate gatherings.',
        image:
          'https://asopalav.in/cdn/shop/files/PKRTGI1819_2fedc86d-f1e3-4d4e-bee6-a7151d16ab0b_1370x.jpg?v=1758805329'
      }
    };

    const categories = Object.keys(cats).map((slug) => ({
      slug,
      title: meta[slug]?.title || cats[slug].title || slug,
      kicker: meta[slug]?.kicker || 'COLLECTION',
      description: meta[slug]?.description || '',
      image: meta[slug]?.image || cats[slug].products?.[0]?.image || '',
      count: (cats[slug].products || []).length
    }));

    return res.json({ success: true, categories });
  } catch (err) {
    return next(err);
  }
}

async function listStores(_req, res, next) {
  try {
    const stores = await readJSON('stores.json', []);
    return res.json({ success: true, stores });
  } catch (err) {
    return next(err);
  }
}

async function getStoreById(req, res, next) {
  try {
    const { id } = req.params;
    const stores = await readJSON('stores.json', []);
    const store = stores.find((s) => s.id === id);
    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found.' });
    }
    const others = stores.filter((s) => s.id !== id);
    return res.json({ success: true, store, others });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listProducts,
  getFeatured,
  getProductById,
  listCategories,
  listStores,
  getStoreById
};
