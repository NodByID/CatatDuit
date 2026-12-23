import React, { useEffect, useRef, useState } from 'react';
import { formatRupiah } from '../utils/finance';

export const AnimatedRupiah: React.FC<{
  value: number;
  signed?: boolean;
  compact?: boolean;
  masked?: boolean;
  className?: string;
}> = ({ value, signed = false, compact = false, masked = false, className = '' }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(end);
      prevRef.current = end;
      return;
    }

    const duration = 260;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return (
    <span className={`font-mono-nums ${className}`}>
      {formatRupiah(display, { signed, compact, masked })}
    </span>
  );
};
