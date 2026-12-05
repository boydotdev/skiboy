import { useState } from 'react';
import './ChristmasMode.css';

interface ChristmasModeProps {
  enabled: boolean;
}

export function ChristmasMode({ enabled }: ChristmasModeProps) {
  // Generate lights once with random delays
  const [lights] = useState(() =>
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: (i * 5) + 2.5,
      animationDelay: Math.random() * 2,
    }))
  );

  // Generate snowflakes once with random properties
  const [snowflakes] = useState(() =>
    Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: Math.random() * 100, // 0-100%
      delay: Math.random() * 5, // 0-5s delay
      duration: 10 + Math.random() * 15, // 10-25s duration
      size: 0.5 + Math.random() * 1.5, // 0.5-2rem
    }))
  );

  if (!enabled) return null;

  return (
    <div className="christmas-mode">
      {/* Twinkly lights */}
      <div className="christmas-lights">
        {lights.map((light) => (
          <div
            key={light.id}
            className="christmas-light"
            style={{
              left: `${light.left}%`,
              animationDelay: `${light.animationDelay}s`,
            }}
          />
        ))}
      </div>

      {/* Falling snowflakes */}
      <div className="christmas-snowfall">
        {snowflakes.map((flake) => (
          <div
            key={flake.id}
            className="christmas-snowflake"
            style={{
              left: `${flake.left}%`,
              animationDelay: `${flake.delay}s`,
              animationDuration: `${flake.duration}s`,
              fontSize: `${flake.size}rem`,
            }}
          >
            ❄
          </div>
        ))}
      </div>
    </div>
  );
}
