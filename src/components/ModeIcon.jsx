import { memo } from 'react';

/**
 * ModeIcon — distinct geometric glyph per mode.
 * Understand: concentric node (synthesis)
 * Exam:     targeted prism (focus)
 * Custom:   open comet (freeform)
 *
 * Replaces emoji (🧠🎯✨) with intentional marks.
 *
 * @param {'understand'|'exam'|'custom'} name
 * @param {number} size - px
 */
function ModeIcon({ name, size = 22, className = '' }) {
  const stroke = {
    width: 1.5,
    fill: 'none',
    stroke: 'currentColor',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  let glyph = null;

  if (name === 'understand') {
    glyph = (
      <svg viewBox="0 0 24 24" width={size} height={size} className={`mode-glyph ${className}`}>
        {/* synthesis node — hub with orbiting satellites */}
        <circle cx="12" cy="12" r="3.1" {...stroke} />
        <circle cx="12" cy="12" r="8" {...stroke} opacity="0.45" />
        <circle cx="12" cy="3.5" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="20" cy="16.5" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="4" cy="16.5" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    );
  } else if (name === 'exam') {
    glyph = (
      <svg viewBox="0 0 24 24" width={size} height={size} className={`mode-glyph ${className}`}>
        {/* focus prism — diamond core converging to a point */}
        <path d="M12 3 L20 12 L12 21 L4 12 Z" {...stroke} />
        <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
        <path d="M12 3 L12 8.6" {...stroke} opacity="0.6" />
        <path d="M20 12 L14.4 12" {...stroke} opacity="0.6" />
      </svg>
    );
  } else {
    glyph = (
      <svg viewBox="0 0 24 24" width={size} height={size} className={`mode-glyph ${className}`}>
        {/* freeform comet — arc with a trailing spark */}
        <path d="M4 18 C 7 10, 14 6, 20 7" {...stroke} />
        <path d="M20 7 L 16.5 8.2" {...stroke} opacity="0.7" />
        <circle cx="4" cy="18" r="2" fill="currentColor" stroke="none" />
        <circle cx="20" cy="7" r="1.3" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return glyph;
}

export default memo(ModeIcon);
