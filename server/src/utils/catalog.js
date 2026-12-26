const { calculateLineGST } = require('./pricing');

/**
 * Flattens products.json categories map into a single array of products
 * enriched with category slug, categoryTitle, and optionally unitTotal (incl. GST).
 */
function flattenProducts(data = {}, options = {}) {
  const { includeUnitTotal = false } = options;
  const list = [];
  const categories = data.categories || {};

  Object.keys(categories).forEach((slug) => {
    const category = categories[slug];
    (category.products || []).forEach((product) => {
      const entry = {
        ...product,
        category: slug,
        categoryTitle: category.title || slug
      };
      if (includeUnitTotal) {
        entry.unitTotal = calculateLineGST(product.price, 1).unitTotal;
      }
      list.push(entry);
    });
  });

  return list;
}

module.exports = { flattenProducts };
