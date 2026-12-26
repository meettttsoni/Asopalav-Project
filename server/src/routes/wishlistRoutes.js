const express = require('express');
const {
  getWishlist,
  toggleWishlist,
  removeFromWishlist
} = require('../controllers/wishlistController');
const { optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(optionalAuth);

router.get('/', getWishlist);
router.post('/toggle', toggleWishlist);
router.delete('/:productId', removeFromWishlist);

module.exports = router;
