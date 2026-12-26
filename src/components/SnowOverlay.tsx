import { useMemo } from 'react';

interface SnowflakeItem {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

export function SnowOverlay({ enabled }: { enabled: boolean }) {
  const flakes = useMemo<SnowflakeItem[]>(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: (i * 5.8 + ((i * 17) % 9)) % 98,
        size: 10 + (i % 4) * 4,
        duration: 11 + (i % 6) * 2.4,
        delay: (i * 1.15) % 10,
        opacity: 0.16 + (i % 3) * 0.1,
      })),
    [],
  );

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-[1]">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="alian-snowflake select-none"
          style={{
            left: `${flake.left}%`,
            fontSize: `${flake.size}px`,
            animationDuration: `${flake.duration}s`,
            animationDelay: `-${flake.delay}s`,
            opacity: flake.opacity,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
