import { useState } from 'react';
import { Link } from 'react-router-dom';

const routes = [
  { name: 'Frontend', color: '#FF6F59', y: 24 },
  { name: 'Backend', color: '#35D0C0', y: 56 },
  { name: 'Mobile', color: '#9B8CFF', y: 88 },
  { name: 'QA', color: '#FFB020', y: 120 },
  { name: 'DevOps', color: '#4DA3FF', y: 152 },
];

export default function AuthHero({ photo }) {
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
    <section className="relative isolate flex flex-col gap-4 overflow-hidden p-4 sm:gap-6 sm:p-8 lg:min-h-64 lg:p-12">
      <img
        src={photo}
        alt=""
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#0C1017] via-[#0C1017]/75 to-[#0C1017]/20" />

      <Link
        to="/"
        className="flex min-h-12 w-fit items-center gap-3 text-2xl font-bold"
      >
        <svg aria-hidden="true" width="42" height="24" viewBox="0 0 42 24">
          <path d="M4 19 14 5 24 17 38 4" fill="none" stroke="#C8F135" strokeWidth="3" />
          <circle cx="4" cy="19" r="3.5" fill="#C8F135" />
          <circle cx="14" cy="5" r="3.5" fill="#C8F135" />
          <circle cx="38" cy="4" r="3.5" fill="#C8F135" />
        </svg>
        PathWise
      </Link>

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