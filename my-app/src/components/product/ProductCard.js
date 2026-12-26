import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useQuickView } from '../../context/QuickViewContext';
import { calculateGST, formatINR, inferFabric, getProductBadge, extractSkuFromUrl } from '../../utils/catalog';

function ProductCard({ id, title, price, image, hoverImage, images, badge, category, categoryLabel, index = 0 }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { openQuickView } = useQuickView();

  const mediaRef = useRef(null);
  const [hovering, setHovering] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 24 });

  const resolvedBadge = badge !== undefined ? badge : getProductBadge({ title }, index);
  const fabric = inferFabric(title);

  const safeHoverImage =
    hoverImage && hoverImage !== image && extractSkuFromUrl(hoverImage) === extractSkuFromUrl(image)
      ? hoverImage
      : null;

  const product = {
    id,
    title,
    price,
    image,
    hoverImage: safeHoverImage,
    images: Array.isArray(images) ? images : undefined,
    badge: resolvedBadge,
    category,
    categoryLabel,
    fabric
  };

  const saved = isWishlisted(id);
  const priceInfo = calculateGST(price);

  const handleMouseMove = (e) => {
    const rect = mediaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  };

  const handleOpen = () => {
    localStorage.setItem('currentProduct', JSON.stringify(product));
    navigate(`/product/${id}`);
  };

  const handleAdd = (e) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleWish = (e) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  const handleQuickView = (e) => {
    e.stopPropagation();
    openQuickView(product);
  };

  return (
    <article className="atelier-prod-card">
      <div
        ref={mediaRef}
        className="prod-media-wrap"
        onClick={handleOpen}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => {
          setHovering(false);
          setOrigin({ x: 50, y: 24 });
        }}
        onMouseMove={handleMouseMove}
      >
        <img
          src={safeHoverImage && hovering ? safeHoverImage : image}
          alt={title}
          className="prod-img-primary prod-img-cursor-zoom"
          loading="lazy"
          draggable={false}
          style={{
            transformOrigin: `${origin.x}% ${origin.y}%`,
            transform: hovering ? 'scale(1.16)' : 'scale(1)'
          }}
        />

        {resolvedBadge && <span className="prod-badge">{resolvedBadge}</span>}

        <motion.button
          className={`prod-wish-btn ${saved ? 'active' : ''}`}
          onClick={handleWish}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          whileTap={{ scale: 0.8 }}
        >
          <Heart size={15} strokeWidth={1.6} fill={saved ? 'currentColor' : 'none'} />
        </motion.button>

        <div className="prod-hover-bar">
          <button className="prod-quick-add" onClick={handleAdd}>
            <ShoppingBag size={13} strokeWidth={1.7} />
            Add to Bag
          </button>
          <button
            className="prod-quick-view"
            onClick={handleQuickView}
            aria-label={`Quick view ${title}`}
            title="Quick View"
          >
            <Eye size={15} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <div className="prod-meta" onClick={handleOpen}>
        <div className="prod-fabric-tag">{fabric}</div>
        <h3 className="prod-title">{title}</h3>
        <div className="prod-price-line">
          <span className="prod-price-now">{formatINR(priceInfo.totalPrice)}</span>
          <span className="prod-price-gst">incl. GST</span>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
