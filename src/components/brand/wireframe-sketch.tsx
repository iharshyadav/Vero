import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

/**
 * A web page being drafted: every stroke is drawn in sequence with
 * stroke-dashoffset. `loop` keeps redrawing it (used while a build runs).
 * Motion is disabled under prefers-reduced-motion (see globals.css).
 */
export function WireframeSketch({
  className,
  loop = false,
}: {
  className?: string;
  loop?: boolean;
}) {
  let step = 0;
  const at = (gap = 0.09): CSSProperties =>
    ({ "--len": 1, "--delay": `${(step++ * gap).toFixed(2)}s` }) as CSSProperties;

  const ink = "stroke-ink/70";
  const faint = "stroke-ink/30";

  return (
    <svg
      viewBox="0 0 480 360"
      role="img"
      aria-label="A wireframe of a web page being drawn"
      className={cn(loop && "ink-loop", "h-auto w-full", className)}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* browser frame */}
      <rect x="8" y="8" width="464" height="344" rx="12" pathLength={1} strokeWidth="1.5" className={cn("ink-stroke", ink)} style={at()} />
      <path d="M8 40h464" pathLength={1} strokeWidth="1.5" className={cn("ink-stroke", ink)} style={at()} />
      {[26, 40, 54].map((cx) => (
        <circle key={cx} cx={cx} cy="24" r="4" className="ink-fill fill-ink/25" style={at(0.04)} />
      ))}
      <rect x="160" y="17" width="160" height="14" rx="7" pathLength={1} strokeWidth="1" className={cn("ink-stroke", faint)} style={at()} />

      {/* nav */}
      <rect x="32" y="58" width="44" height="12" rx="3" className="ink-fill fill-cobalt" style={at()} />
      {[300, 344, 388].map((x) => (
        <path key={x} d={`M${x} 64h28`} pathLength={1} strokeWidth="2" className={cn("ink-stroke", faint)} style={at(0.05)} />
      ))}
      <rect x="424" y="56" width="28" height="16" rx="4" pathLength={1} strokeWidth="1.5" className={cn("ink-stroke", ink)} style={at()} />

      {/* hero copy */}
      <path d="M32 110h176" pathLength={1} strokeWidth="9" className={cn("ink-stroke", "stroke-ink/80")} style={at()} />
      <path d="M32 130h132" pathLength={1} strokeWidth="9" className={cn("ink-stroke", "stroke-ink/80")} style={at()} />
      <path d="M32 154h188M32 166h160" pathLength={1} strokeWidth="2.5" className={cn("ink-stroke", faint)} style={at()} />
      <rect x="32" y="184" width="72" height="22" rx="5" className="ink-fill fill-cobalt" style={at()} />
      <rect x="112" y="184" width="60" height="22" rx="5" pathLength={1} strokeWidth="1.5" className={cn("ink-stroke", ink)} style={at()} />

      {/* image placeholder with a dimension line above it */}
      <rect x="256" y="96" width="196" height="118" rx="8" pathLength={1} strokeWidth="1.5" className={cn("ink-stroke", ink)} style={at()} />
      <path d="M256 96l196 118M452 96 256 214" pathLength={1} strokeWidth="1" className={cn("ink-stroke", faint)} style={at()} />
      <path d="M256 84h196M256 80v8M452 80v8" pathLength={1} strokeWidth="1" className="ink-stroke stroke-cobalt/70" style={at()} />
      <rect x="338" y="77" width="32" height="14" rx="3" className="ink-fill fill-paper" style={at(0)} />
      <text x="354" y="88" textAnchor="middle" className="ink-fill fill-cobalt font-mono text-[9px]" style={at(0)}>
        196
      </text>

      {/* feature columns */}
      {[32, 172, 312].map((x) => (
        <g key={x}>
          <rect x={x} y="240" width="136" height="88" rx="8" pathLength={1} strokeWidth="1.5" className={cn("ink-stroke", ink)} style={at(0.07)} />
          <rect x={x + 14} y="254" width="20" height="20" rx="5" className="ink-fill fill-marker" style={at(0.05)} />
          <path d={`M${x + 14} 290h84M${x + 14} 304h104M${x + 14} 314h70`} pathLength={1} strokeWidth="2.5" className={cn("ink-stroke", faint)} style={at(0.05)} />
        </g>
      ))}
    </svg>
  );
}
