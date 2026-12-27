/**
 * The drawings of the page about which way up a block floats: `SceneView`, `HillChart`, `TrickView`.
 *
 * Apart from `turnedice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `turnedice-sections.tsx` the text below it. Every length and tilt drawn is the port's (`simulate/turnedice.ts`), the block
 * to scale.
 */

import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { armM, criticalRatio, folded, HEIGHT_M, liftM, sunkM, UNDER, type Block } from "./simulate/turnedice";
import { STAGE, VIEW_FRAME } from "./stage";

const ICE_HUE = 0;
const WATER_HUE = 2;
const BALL_HUE = 4;
const f1 = (v: number) => v.toFixed(1);
const DEG = 180 / Math.PI;
/** How far from upright, 0 to 90 degrees: turned by half a turn the block looks the same. */
export const tiltDeg = (tilt: number) => folded(tilt)[0] * DEG;

/** The basin: the water's surface half way up, the block's middle over `cx`. */
const SCENE = { width: 360, height: 300, cx: 180, surface: 150, pxPerM: 800, hand: 92 } as const;

/** What the hand does with the block: takes and turns it, lets it go, or turns it with the arrow keys. */
export interface Hand {
  onTilt: (tilt: number) => void;
  onLetGo: () => void;
  onKey: (event: KeyboardEvent<SVGElement>) => void;
}

/** The whole block and some water round it, unseen: what a finger takes hold of. */
function Handle({
  tilt,
  cy,
  hand,
  angleAt,
  onGrab,
}: {
  tilt: number;
  cy: number;
  hand: Hand;
  angleAt: (e: PointerEvent<SVGElement>) => number | null;
  onGrab: (pointer: number, id: number, on: SVGElement) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = tiltDeg(tilt);
  return (
    <circle
      cx={SCENE.cx}
      cy={cy}
      r={SCENE.hand}
      fill="transparent"
      tabIndex={0}
      role="slider"
      aria-label={t("experiments.turnedice.play.turn")}
      aria-valuemin={0}
      aria-valuemax={90}
      aria-valuenow={Math.round(shown)}
      aria-valuetext={`${formatNumber(shown, 0, locale)}°`}
      className="cursor-grab outline-none focus-visible:stroke-current"
      ref={holdTouch}
      onKeyDown={hand.onKey}
      onKeyUp={(e) => {
        if (e.key.startsWith("Arrow")) hand.onLetGo();
      }}
      onPointerDown={(e) => {
        const angle = angleAt(e);
        if (angle !== null) onGrab(angle, e.pointerId, e.currentTarget);
      }}
    />
  );
}

/**
 * The block in the water, seen from its end: a thick line on the side that was up when it was put in, `G` its middle, `B` the middle
 * of its part under water. With a `hand` it is turned by finger, mouse or arrow keys.
 */
export function SceneView({ block, tilt, hand }: { block: Block; tilt: number; hand?: Hand }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement | null>(null);
  const grab = useRef<{ pointer: number; tilt: number } | null>(null);
  const px = SCENE.pxPerM;
  const cy = SCENE.surface + sunkM(block, tilt) * px;
  const [bx, by] = [SCENE.cx + armM(block, tilt) * px, cy + liftM(block, tilt) * px];
  const [w, h] = [block.width_m * px, HEIGHT_M * px];
  // The pointer's angle round the block's middle, clockwise from straight up, as the block turns.
  const angleAt = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    return p ? Math.atan2(p[0] - SCENE.cx, cy - p[1]) : null;
  };
  const letGo = () => {
    if (grab.current) hand?.onLetGo();
    grab.current = null;
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role={hand ? "group" : "img"}
      aria-label={t("experiments.turnedice.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${hand ? "select-none" : ""}`}
      onPointerMove={(e) => {
        const angle = grab.current && hand ? angleAt(e) : null;
        if (grab.current && angle !== null) hand?.onTilt(grab.current.tilt + angle - grab.current.pointer);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <g transform={`translate(${SCENE.cx},${f1(cy)}) rotate(${(tilt * DEG).toFixed(2)})`}>
        <rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          fill={hue(ICE_HUE)}
          fillOpacity={0.22}
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <line x1={-w / 2} x2={w / 2} y1={-h / 2} y2={-h / 2} stroke="currentColor" strokeWidth={5} />
      </g>
      {/* The water in front of the block, so that what is under it is tinted. */}
      <rect
        x={0}
        y={SCENE.surface}
        width={SCENE.width}
        height={SCENE.height - SCENE.surface}
        fill={hue(WATER_HUE)}
        fillOpacity={0.25}
      />
      <line x1={0} x2={SCENE.width} y1={SCENE.surface} y2={SCENE.surface} stroke={hue(WATER_HUE)} strokeWidth={1.5} />
      <circle cx={f1(bx)} cy={f1(by)} r={3} fill={hue(WATER_HUE)} stroke="currentColor" strokeWidth={0.6} />
      <circle cx={SCENE.cx} cy={f1(cy)} r={3} fill={hue(BALL_HUE)} stroke="currentColor" strokeWidth={0.6} />
      <g fontSize={13} fontWeight={600} className="fill-current">
        <text x={SCENE.cx - 6} y={f1(cy - 4)} textAnchor="end">
          G
        </text>
        <text x={f1(bx + 6)} y={f1(by + 13)}>
          B
        </text>
        <text x={12} y={22}>
          {t("experiments.turnedice.scene.tilt", { deg: formatNumber(tiltDeg(tilt), 0, locale) })}
        </text>
      </g>
      {hand && (
        <Handle
          tilt={tilt}
          cy={cy}
          hand={hand}
          angleAt={angleAt}
          onGrab={(pointer, id, on) => {
            on.ownerSVGElement?.setPointerCapture?.(id);
            grab.current = { pointer, tilt };
            hand.onTilt(tilt);
          }}
        />
      )}
    </svg>
  );
}

const HILL = { width: 360, height: 226, left: 46, right: 344, top: 34, base: 172, samples: 90 } as const;

/** A step of 1, 2 or 5 with noughts that puts two to five lines on the chart, and the digits it is written with. */
function ticksOver(low: number, high: number): { at: number[]; digits: number } {
  const ten = 10 ** Math.floor(Math.log10((high - low) / 2));
  const step = ten * ([5, 2].find((times) => (high - low) / (times * ten) >= 2) ?? 1);
  const first = Math.ceil(low / step);
  const count = Math.floor(high / step) - first + 1;
  return {
    at: Array.from({ length: count }, (_, i) => (first + i) * step),
    digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)),
  };
}

/** The hill: how high `G` lies over `B` at every tilt, its hollows as rings, the block as a ball on it. */
export function HillChart({ block, hollows, tilt }: { block: Block; hollows: readonly number[]; tilt: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, samples } = HILL;
  const mm = (deg: number) => 1000 * liftM(block, deg / DEG);
  const hill = useMemo(
    () =>
      Array.from({ length: samples + 1 }, (_, i) => {
        const deg = (90 * i) / samples;
        return [deg, 1000 * liftM(block, deg / DEG)] as const;
      }),
    [block, samples],
  );
  const heights = hill.map(([, high]) => high);
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  const x = (deg: number) => left + (deg / 90) * (right - left);
  const y = (v: number) => base - 10 - ((v - low) / (high - low)) * (base - top - 18);
  const ticks = ticksOver(low, high);
  const now = tiltDeg(tilt);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${HILL.width} ${HILL.height}`}
      role="img"
      aria-label={t("experiments.turnedice.view_hill")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.at.map((v) => (
        <g key={v}>
          <line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, ticks.digits, locale)}
          </text>
        </g>
      ))}
      <line x1={left} x2={right} y1={base} y2={base} stroke="currentColor" />
      <polyline
        points={hill.map(([deg, v]) => `${f1(x(deg))},${f1(y(v))}`).join(" ")}
        fill="none"
        stroke={hue(ICE_HUE)}
        strokeWidth={2.4}
      />
      {hollows.map((deg) => (
        <circle key={deg} cx={x(deg)} cy={y(mm(deg))} r={8} fill="none" stroke="currentColor" strokeWidth={1.4} />
      ))}
      <circle
        cx={f1(x(now))}
        cy={f1(y(mm(now)))}
        r={4.5}
        fill={hue(BALL_HUE)}
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {t("experiments.turnedice.chart.axis")}
        </text>
        {[0, 30, 60, 90].map((deg) => (
          <text key={deg} x={x(deg)} y={base + 17} textAnchor="middle">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 38} textAnchor="middle">
          {t("experiments.turnedice.chart.foot")}
        </text>
      </g>
    </svg>
  );
}

const MAP = {
  width: 360,
  height: 318,
  left: 42,
  right: 346,
  top: 34,
  base: 262,
  most: 2,
  samples: 90,
  ice: 0.917,
} as const;

/** Which flat side holds, over the share under water and the width by the height: the two limits, and what floats between them. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, most, samples } = MAP;
  const [least, last] = UNDER;
  const x = (under: number) => left + ((under - least) / (last - least)) * (right - left);
  const y = (ratio: number) => base - (ratio / most) * (base - top);
  const shares = Array.from({ length: samples + 1 }, (_, i) => least + ((last - least) * i) / samples);
  const stands = shares.map((u) => `${f1(x(u))},${f1(y(criticalRatio(u)))}`);
  const lies = shares.map((u) => `${f1(x(u))},${f1(y(1 / criticalRatio(u)))}`);
  const s = (key: string) => t(`experiments.turnedice.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.turnedice.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={[...stands, ...[...lies].reverse()].join(" ")} fill={hue(WATER_HUE)} fillOpacity={0.22} />
      {[0, 0.5, 1, 1.5, 2].map((ratio) => (
        <g key={ratio}>
          <line
            x1={left}
            x2={right}
            y1={y(ratio)}
            y2={y(ratio)}
            stroke="currentColor"
            strokeOpacity={ratio ? 0.15 : 1}
          />
          <text x={left - 6} y={y(ratio) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(ratio, 1, locale)}
          </text>
        </g>
      ))}
      <line x1={x(MAP.ice)} x2={x(MAP.ice)} y1={top} y2={base} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={stands.join(" ")} fill="none" stroke={hue(ICE_HUE)} strokeWidth={2.4} />
      <polyline points={lies.join(" ")} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.4} />
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {s("axis")}
        </text>
        <text x={x(MAP.ice)} y={top - 6} textAnchor="middle">
          {s("ice")}
        </text>
        {[0.2, 0.4, 0.6, 0.8].map((under) => (
          <text key={under} x={x(under)} y={base + 17} textAnchor="middle">
            {`${formatNumber(100 * under, 0, locale)}\u00a0%`}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 40} textAnchor="middle">
          {s("foot")}
        </text>
        <text x={x(0.5)} y={y(1.7)} textAnchor="middle" fontWeight={600}>
          {s("stands")}
        </text>
        <text x={x(0.5)} y={y(1) - 6} textAnchor="middle" fontWeight={600}>
          {s("leans")}
        </text>
        <text x={x(0.5)} y={y(0.35)} textAnchor="middle" fontWeight={600}>
          {s("lies")}
        </text>
        <text x={left + 3} y={y(1) + 4} fontWeight={600}>
          {s("both")}
        </text>
      </g>
    </svg>
  );
}
