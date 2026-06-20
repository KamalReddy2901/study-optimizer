import { memo } from 'react';

/**
 * Brand — the Study Optimizer mark.
 * An inked tile with an ember spark (lightning bolt glyph).
 * Replaces every emoji in the product with an intentional mark.
 *
 * @param {number} size - px
 * @param {'full'|'mark'} variant - 'full' includes the serif wordmark
 * @param {function} onClick - optional click handler
 */
function Brand({ size = 32, variant = 'mark', onClick }) {
  if (variant === 'full') {
    return (
      <div className="brand-full" onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}>
        <BrandMark size={size} />
        <span className="brand-word">Study Optimizer</span>
      </div>
    );
  }
  return <BrandMark size={size} onClick={onClick} />;
}

function BrandMark({ size = 32, onClick }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      aria-hidden={onClick ? undefined : true}
      style={onClick ? { cursor: 'pointer' } : undefined}
    >
      {/* inked tile background */}
      <rect width="32" height="32" rx="7" fill="#16140f" />
      {/* subtle bevel */}
      <rect x="0.5" y="0.5" width="31" height="31" rx="6.5" stroke="rgba(244,239,226,0.06)" strokeWidth="1" fill="none" />
      {/* ember lightning bolt */}
      <path
        d="M18.2 5.4 L9.2 17.6 C9.02 17.85 9.2 18.2 9.5 18.2 H14.2 L12.6 26.2 C12.52 26.6 12.96 26.86 13.22 26.58 L22.8 14.4 C23.0 14.15 22.82 13.78 22.5 13.78 H18.0 L19.4 5.8 C19.46 5.44 19.06 5.16 18.78 5.42 Z"
        fill="url(#sparkGrad)"
      />
      <defs>
        <linearGradient id="sparkGrad" x1="9" y1="5" x2="23" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f0b456" />
          <stop offset="1" stopColor="#e8a23d" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default memo(Brand);
