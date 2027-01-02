import React from 'react';

/**
 * Worm Pagination style loader.
 */
export default function WormLoader({ label = '', compact = false }) {
  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div
        className={`relative flex items-center gap-2 ${compact ? 'h-2.5' : 'h-3'}`}
        role="status"
        aria-label={label || 'Loading'}
      >
        <span className="w-2 h-2 rounded-full bg-[#D6E8E6]" />
        <span className="w-2 h-2 rounded-full bg-[#D6E8E6]" />
        <span className="w-2 h-2 rounded-full bg-[#D6E8E6]" />
        <span className="worm-pill absolute top-1/2 -translate-y-1/2 h-2 rounded-full bg-[#2C6E6B] shadow-xs shadow-[#2C6E6B]/25" />
      </div>
      {label && (
        <span className="text-xs font-semibold text-gray-500 tracking-wide">{label}</span>
      )}
    </div>
  );
}
