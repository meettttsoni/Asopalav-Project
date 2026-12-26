import React, { useState, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ZoomIn } from 'lucide-react';

/**
 * Interactive cursor-tracking zoom image with silky damped spring animation.
 * Gently zooms toward the cursor without snapping or over-magnifying.
 */
function InteractiveZoomImage({
  src,
  alt,
  zoom = 1.35,
  className = '',
  showHint = false,
  hintText = 'Hover to zoom',
  onClick,
  loading = 'eager'
}) {
  const containerRef = useRef(null);
  const [isZooming, setIsZooming] = useState(false);

  const rawX = useMotionValue(50);
  const rawY = useMotionValue(35);
  const rawScale = useMotionValue(1);

  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothScale = useSpring(rawScale, { stiffness: 110, damping: 22, mass: 0.6 });

  const transformOrigin = useTransform([smoothX, smoothY], ([x, y]) => `${x}% ${y}%`);

  const handleMouseEnter = (e) => {
    setIsZooming(true);
    updateOrigin(e);
    rawScale.set(zoom);
  };

  const handleMouseMove = (e) => {
    updateOrigin(e);
  };

  const handleMouseLeave = () => {
    setIsZooming(false);
    rawScale.set(1);
    rawX.set(50);
    rawY.set(35);
  };

  const updateOrigin = (e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    rawX.set(x);
    rawY.set(y);
  };

  return (
    <div
      ref={containerRef}
      className={`zoom-image-container ${isZooming ? 'is-zooming' : ''} ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      onClick={onClick}
    >
      <motion.img
        src={src}
        alt={alt}
        loading={loading}
        draggable={false}
        className="zoom-image-el"
        style={{
          transformOrigin,
          scale: smoothScale
        }}
      />
      {showHint && !isZooming && (
        <span className="zoom-hint-pill">
          <ZoomIn size={12} strokeWidth={1.8} />
          {hintText}
        </span>
      )}
    </div>
  );
}

export default InteractiveZoomImage;
