'use client';

import { useEffect, useMemo, useState } from 'react';

function parseAnimatedValue(value: string) {
  if (value.includes(':') || value.includes('/')) return null;
  const match = value.trim().match(/^(-?\d[\d,]*)(.*)$/);
  if (!match) return null;
  const numeric = Number(match[1].replaceAll(',', ''));
  if (!Number.isFinite(numeric)) return null;
  return {
    numeric,
    suffix: match[2] ?? '',
    shouldGroup: match[1].includes(',') || Math.abs(numeric) >= 1000
  };
}

export function AnimatedValue({ value, duration = 720 }: { value: string; duration?: number }) {
  const parsed = useMemo(() => parseAnimatedValue(value), [value]);
  const [displayValue, setDisplayValue] = useState(() => parsed?.numeric ?? null);

  useEffect(() => {
    if (!parsed) {
      setDisplayValue(null);
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(parsed.numeric);
      return;
    }

    let animationFrame = 0;
    const start = performance.now();
    const end = parsed.numeric;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(end * eased));
      if (progress < 1) {
        animationFrame = requestAnimationFrame(tick);
      }
    };

    setDisplayValue(0);
    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, [duration, parsed]);

  if (!parsed || displayValue === null) return <>{value}</>;

  const numberText = parsed.shouldGroup ? new Intl.NumberFormat('en-US').format(displayValue) : String(displayValue);
  return (
    <span className="inline-block min-w-[1ch] tabular-nums transition-[filter] duration-200">
      {numberText}
      {parsed.suffix}
    </span>
  );
}
