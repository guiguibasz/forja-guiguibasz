"use client";

import React from "react";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: round2(cx + radius * Math.cos(rad)),
    y: round2(cy + radius * Math.sin(rad)),
  };
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

/**
 * Precision semicircular tick-mark dial inspired by biometric dashboards
 * (fine radial tick ruler, luminous progress arc, dotted pointer needle).
 */
export function TickArcGauge({
  value,
  max = 100,
  displayValue,
  subtitle,
  pillText,
  accentColor = "#ff8a3d",
  secondaryColor = "#d4ff33",
}: {
  value: number;
  max?: number;
  displayValue: string;
  subtitle: string;
  pillText?: string;
  accentColor?: string;
  secondaryColor?: string;
}) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const startDeg = -115;
  const endDeg = 115;
  const sweepDeg = endDeg - startDeg;
  const activeEndDeg = startDeg + sweepDeg * ratio;

  const cx = 130;
  const cy = 118;
  const arcR = 92;
  const tickCount = 46;

  const pointerTip = polarToCartesian(cx, cy, arcR - 6, activeEndDeg);
  const bgArc = describeArc(cx, cy, arcR, startDeg, endDeg);
  const fgArc =
    ratio > 0.01 ? describeArc(cx, cy, arcR, startDeg, activeEndDeg) : "";

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 260 176"
        className="w-full max-w-[260px] overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tickArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={secondaryColor} />
            <stop offset="100%" stopColor={accentColor} />
          </linearGradient>
        </defs>

        {/* Fine outer ruler tick marks */}
        {Array.from({ length: tickCount + 1 }, (_, idx) => {
          const t = idx / tickCount;
          const angle = startDeg + sweepDeg * t;
          const isMajor = idx % 5 === 0;
          const p1 = polarToCartesian(cx, cy, arcR + 10, angle);
          const p2 = polarToCartesian(
            cx,
            cy,
            arcR + (isMajor ? 18 : 14),
            angle
          );
          const isLit = t <= ratio && ratio > 0;
          return (
            <line
              key={idx}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={isLit ? accentColor : "rgba(255,255,255,0.16)"}
              strokeWidth={isMajor ? 1.5 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Track Arc */}
        <path
          d={bgArc}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Active Luminous Arc */}
        {fgArc && (
          <path
            d={fgArc}
            fill="none"
            stroke="url(#tickArcGrad)"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        )}

        {/* Dotted Pointer Needle */}
        {ratio > 0 && (
          <>
            <line
              x1={cx}
              y1={cy + 26}
              x2={pointerTip.x}
              y2={pointerTip.y}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.2"
              strokeDasharray="3 4"
            />
            <circle cx={cx} cy={cy + 26} r="3.5" fill="#ffffff" />
            <circle cx={pointerTip.x} cy={pointerTip.y} r="4.5" fill="#ffffff" />
          </>
        )}
      </svg>

      {/* Center Monumental Typography */}
      <div className="-mt-[104px] mb-3 flex flex-col items-center text-center">
        <span className="bg-gradient-to-b from-white via-white to-white/65 bg-clip-text text-[54px] font-light leading-none tracking-tight text-transparent tabular-nums">
          {displayValue}
        </span>
        <span className="mt-1.5 text-xs font-medium text-zinc-400">
          {subtitle}
        </span>
        {pillText && (
          <span className="mt-2 inline-flex items-center rounded-full border border-white/10 bg-white/[0.06] px-3 py-0.5 text-[11px] font-medium text-zinc-200 backdrop-blur-md">
            {pillText}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * 40-spoke circular fitness level ring inspired by Image 3 ("Fitness Level").
 */
export function SpokeRingGauge({
  percent,
  centerValue,
  centerLabel,
  badgeText,
  leftLabel,
  rightLabel,
  accentColor = "#ff8a3d",
}: {
  percent: number;
  centerValue: string;
  centerLabel: string;
  badgeText?: string;
  leftLabel?: string;
  rightLabel?: string;
  accentColor?: string;
}) {
  const clamped = Math.min(100, Math.max(0, percent));
  const spokeCount = 44;
  const cx = 90;
  const cy = 90;

  return (
    <div className="flex items-center justify-center gap-3">
      {leftLabel && (
        <span className="text-xs font-medium text-zinc-500 tabular-nums">
          {leftLabel}
        </span>
      )}

      <div className="relative flex h-[168px] w-[168px] items-center justify-center">
        <svg viewBox="0 0 180 180" className="h-full w-full" aria-hidden="true">
          {Array.from({ length: spokeCount }, (_, i) => {
            const t = i / spokeCount;
            const angle = t * 360;
            const isLit = t * 100 <= clamped && clamped > 0;
            const p1 = polarToCartesian(cx, cy, 58, angle);
            const p2 = polarToCartesian(cx, cy, isLit ? 80 : 75, angle);
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isLit ? accentColor : "rgba(255,255,255,0.18)"}
                strokeWidth={isLit ? 2 : 1.25}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-light tracking-tight text-white tabular-nums">
            {centerValue}
          </span>
          <span className="text-[11px] text-zinc-400">{centerLabel}</span>
          {badgeText && (
            <span className="mt-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-medium text-zinc-200">
              {badgeText}
            </span>
          )}
        </div>
      </div>

      {rightLabel && (
        <span className="text-xs font-medium text-zinc-500 tabular-nums">
          {rightLabel}
        </span>
      )}
    </div>
  );
}

/**
 * Compact circular ring indicator around an icon or number (Image 1 Bento cards).
 */
export function MiniRingProgress({
  value,
  max,
  size = 42,
  strokeColor = "#d4ff33",
  children,
}: {
  value: number;
  max: number;
  size?: number;
  strokeColor?: string;
  children?: React.ReactNode;
}) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const strokeWidth = 3;
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = round2(circ * (1 - ratio));

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="rgba(255,255,255,0.03)"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={strokeWidth}
        />
        {ratio > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={round2(circ)}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}
