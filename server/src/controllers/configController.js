const { readJSON } = require('../utils/jsonStore');
const { calculateLineGST } = require('../utils/pricing');

async function getSiteConfig(_req, res, next) {
  try {
    const config = await readJSON('siteConfig.json', {});
    return res.json({ success: true, config });
  } catch (err) {
    return next(err);
  }
}

async function getFilters(req, res, next) {
  try {
    const category = String(req.query.category || '').toLowerCase().trim();
    const [config, catalog] = await Promise.all([
      readJSON('siteConfig.json', { filters: {} }),
      readJSON('products.json', { categories: {} })
    ]);

    const filters = config.filters || {};
    let pool = [];
    const cats = catalog.categories || {};
    if (category && cats[category]) {
      pool = cats[category].products || [];
    } else {
      Object.keys(cats).forEach((slug) => {
        pool.push(...(cats[slug].products || []));
      });
    }

    const priceRanges = (filters.priceRanges || []).map((r) => {
      const count = pool.filter((p) => {
        const total = calculateLineGST(p.price, 1).unitTotal;
        if (r.id === 'under-3000') return total < 3000;
        if (r.id === '3000-5000') return total >= 3000 && total < 5000;
        if (r.id === '5000-7000') return total >= 5000 && total < 7000;
        if (r.id === 'above-7000') return total >= 7000;
        return false;
      }).length;
      return { ...r, count };
    });

    const colours = (filters.colours || []).map((c) => ({
      ...c,
      count: pool.filter((p) => p.title.toLowerCase().includes(c.name.toLowerCase())).length
    }));

    const fabrics = (filters.fabrics || []).map((name) => ({
      name,
      count: pool.filter((p) => p.title.toLowerCase().includes(name.toLowerCase())).length
    }));

    const works = (filters.works || []).map((name) => ({
      name,
      count: pool.filter((p) => p.title.toLowerCase().includes(name.toLowerCase())).length
    }));

    return res.json({
      success: true,
      category: category || 'all',
      totalProducts: pool.length,
      priceRanges,
      sizes: filters.sizes || [],
      colours,
      fabrics,
      works
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getSiteConfig, getFilters };
