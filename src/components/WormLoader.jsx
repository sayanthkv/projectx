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
        <span className="w-2 h-2 rounded-full bg-zinc-300" />
        <span className="w-2 h-2 rounded-full bg-zinc-300" />
        <span className="w-2 h-2 rounded-full bg-zinc-300" />
        <span className="worm-pill absolute top-1/2 -translate-y-1/2 h-2 rounded-full bg-zinc-950 shadow-xs shadow-zinc-950/25" />
      </div>
      {label && (
        <span className="text-xs font-semibold text-zinc-500 tracking-wide">{label}</span>
      )}
    </div>
  );
}
