import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import { PathWiseBrand } from './PathWiseBrand';

import { careerTracks } from '../careerTracks';

const routes = careerTracks.slice(0, 5).map((track, index) => ({ ...track, y: 24 + index * 32 }));

export default function AuthHero({ photo, showNavigation = true }) {
  const [position, setPosition] = useState(0);

  function handleMapAnimationEnd(event) {
    if (
      event.target === event.currentTarget &&
      event.animationName === 'auth-map-cycle'
    ) {
      setPosition((current) => (current + 1) % 4);
    }
  }

  return (
    <section className="relative isolate flex flex-col gap-4 overflow-hidden text-[#F2EFE8] p-4 sm:gap-6 sm:p-8 lg:min-h-64 lg:p-12">
      <img
        src={photo}
        alt=""
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#0C1017] via-[#0C1017]/75 to-[#0C1017]/20" />

      {showNavigation && (
        <div className="auth-hero-header">
          <PathWiseBrand />
          <ThemeToggle />
        </div>
      )}
      <div className="auth-map-stage">
        <svg
          key={position}
          data-position={position}
          role="img"
          aria-label="You are here. Five career routes branch from this station."
          viewBox="0 0 350 176"
          className="auth-map"
          onAnimationEnd={handleMapAnimationEnd}
        >
          {routes.map(({ name, color, y }, index) => (
            <g key={name} style={{ '--route-delay': `${500 + index * 850}ms` }}>
              <path
                className="auth-map-line"
                pathLength={1}
                d={`M108 88 H128 L${128 + Math.abs(y - 88)} ${y} H224`}
                fill="none"
                stroke={color}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <g className="auth-map-stop">
                <circle cx="224" cy={y} r="5" fill={color} />
                <text
                  x="238"
                  y={y + 4}
                  fill="#F2EFE8"
                  className="font-mono text-[12px] uppercase"
                >
                  {name}
                </text>
              </g>
            </g>
          ))}

          <g className="auth-map-origin">
            <circle cx="108" cy="88" r="13" fill="#C8F135" opacity=".2" />
            <circle cx="108" cy="88" r="7" fill="#C8F135" />
            <text x="4" y="92" fill="#C8F135" className="font-mono text-[11px]">
              YOU ARE HERE
            </text>
          </g>
        </svg>
      </div>
    </section>
  );
}
