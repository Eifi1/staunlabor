/**
 * The drawings of the page of the rainbow on the disc: `DiscView`, `SideView`, `FansChart`.
 *
 * Apart from `cdrainbow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `cdrainbow-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/cdrainbow.ts`).
 */

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  glow,
  INNER_MM,
  leavesDeg,
  OUTER_MM,
  SEEN_NM,
  type CdrainbowFigures,
  type Disc,
  type Setup,
} from "./simulate/cdrainbow";
import { css, onScreen } from "./simulate/colour";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

/** The disc's picture in the canvas's pixels, a dark room in both themes; `perMm` pixels a millimetre. */
const ROOM = {
  width: 480,
  height: 320,
  perMm: 2.5,
  ground: "#0b1120",
  ring: "#1b2233",
  clear: "#2a3347",
  rim: "#475569",
};
/** The disc's edge and its hole, mm from the middle. */
const EDGE_MM = 60;
const HOLE_MM = 7.5;
/** The places worked out: so many a side of the disc's square, one half of it, the other its mirror image. */
const PLACES = 150;
const APART_MM = (2 * EDGE_MM) / PLACES;
const SPOTS = Array.from({ length: (PLACES * PLACES) / 2 }, (_, k): [number, number] => [
  ((k % PLACES) + 0.5) * APART_MM - EDGE_MM,
  (Math.floor(k / PLACES) + 0.5) * APART_MM,
]);

/** The colours alone, a pixel a place, see-through where nothing shines. */
function colourImage(setup: Setup): ImageData {
  const image = new ImageData(PLACES, PLACES);
  glow(setup, SPOTS).forEach((light, k) => {
    if (Math.max(...light) <= 0) return;
    const [column, row] = [k % PLACES, Math.floor(k / PLACES)];
    const bytes = [...onScreen(light).map((part) => Math.round(255 * part)), 255];
    for (const line of [PLACES / 2 + row, PLACES / 2 - 1 - row]) image.data.set(bytes, 4 * (line * PLACES + column));
  });
  return image;
}

function paintDisc(ctx: CanvasRenderingContext2D, setup: Setup, marked: boolean): void {
  const [cx, cy] = [ROOM.width / 2, ROOM.height / 2];
  const disc = (mm: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, mm * ROOM.perMm, 0, 2 * Math.PI);
    ctx.fill();
  };
  ctx.fillStyle = ROOM.ground;
  ctx.fillRect(0, 0, ROOM.width, ROOM.height);
  disc(EDGE_MM, ROOM.clear);
  disc(OUTER_MM, ROOM.ring);
  const small = document.createElement("canvas");
  [small.width, small.height] = [PLACES, PLACES];
  small.getContext("2d")?.putImageData(colourImage(setup), 0, 0);
  const half = EDGE_MM * ROOM.perMm;
  // The small picture is drawn larger and smoothed; its rims are cut clean by the ring.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, OUTER_MM * ROOM.perMm, 0, 2 * Math.PI);
  ctx.clip();
  ctx.drawImage(small, cx - half, cy - half, 2 * half, 2 * half);
  ctx.restore();
  disc(INNER_MM, ROOM.clear);
  disc(HOLE_MM, ROOM.ground);
  ctx.strokeStyle = ROOM.rim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, half, 0, 2 * Math.PI);
  ctx.stroke();
  if (!marked) return;
  for (const [colour, wide] of [
    ["#000000", 6],
    ["#ffffff", 2.5],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.arc(cx + setup.place_mm * ROOM.perMm, cy, 9, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

/** The whole disc from straight above, each place in the light it sends to the eye; the white ring is the place looked at. */
export function DiscView({ setup, marked }: { setup: Setup; marked: boolean }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (ctx) paintDisc(ctx, setup, marked);
  }, [setup, marked]);
  return (
    <canvas
      ref={canvas}
      width={ROOM.width}
      height={ROOM.height}
      role="img"
      aria-label={t("experiments.cdrainbow.view_disc")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
      style={{ background: ROOM.ground }}
    />
  );
}

/** The wavelengths a fan is drawn in, nm: strips of one width. */
const STRIP_NM = 12;
const STRIPS = Array.from({ length: (SEEN_NM[1] - SEEN_NM[0]) / STRIP_NM }, (_, k) => SEEN_NM[0] + k * STRIP_NM);
const spectral = (nm: number) => css(onScreen(laserColour(nm)));

const SIDE_VIEW = { width: 360, height: 212, cx: 180, base: 180, perMm: 2, lamp: 154, eye: 130 } as const;
/** The first three orders, each on a ring of its own: from and to so far from the place. */
const RINGS = [
  { order: 1, from: 92, to: 114 },
  { order: 2, from: 66, to: 88 },
  { order: 3, from: 40, to: 62 },
] as const;

/** So far from the place under an angle from the upright, positive on the right. */
const polar = (deg: number, far: number): [number, number] => [
  SIDE_VIEW.cx + far * Math.sin((deg * Math.PI) / 180),
  SIDE_VIEW.base - far * Math.cos((deg * Math.PI) / 180),
];
const point = ([x, y]: [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** Where an order leaves the place, colour by colour, as far as it leaves the disc at all. */
function Fan({ disc, inDeg, order, from, to }: { disc: Disc; inDeg: number; order: number; from: number; to: number }) {
  return (
    <>
      {STRIPS.map((nm) => {
        const start = leavesDeg(disc, inDeg, nm, order);
        if (start === null) return null;
        const end = leavesDeg(disc, inDeg, nm + STRIP_NM, order) ?? 90 * Math.sign(order);
        const corners = [polar(start, from), polar(start, to), polar(end, to), polar(end, from)];
        return <polygon key={nm} points={corners.map(point).join(" ")} fill={spectral(nm + STRIP_NM / 2)} />;
      })}
    </>
  );
}

function LampSign({ at }: { at: [number, number] }) {
  const [x, y] = at;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
    const [dx, dy] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    return `M${point([x + 9 * dx, y + 9 * dy])} L${point([x + 13 * dx, y + 13 * dy])}`;
  });
  return (
    <g data-testid="lamp">
      <circle cx={x} cy={y} r={6.5} fill="#fbbf24" stroke="currentColor" />
      <path d={rays.join(" ")} stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

function EyeSign({ at }: { at: [number, number] }) {
  const [x, y] = at;
  return (
    <g data-testid="eye">
      <path
        d={`M${point([x - 11, y])} Q${point([x, y - 12])} ${point([x + 11, y])} Q${point([x, y + 12])} ${point([x - 11, y])} Z`}
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle cx={x} cy={y} r={3.8} fill="#0f172a" />
    </g>
  );
}

/**
 * The place looked at, from the side: the light from the lamp, its mirror's way dashed, and the first three orders as rings of colour
 * where they leave. Where the line to the eye crosses a ring stands the colour the eye gets.
 */
export function SideView({ setup, shown }: { setup: Setup; shown: CdrainbowFigures }) {
  const { t } = useTranslation();
  const { cx, base, perMm } = SIDE_VIEW;
  const middle = cx - setup.place_mm * perMm;
  const place = point([cx, base]);
  return (
    <svg
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="img"
      aria-label={t("experiments.cdrainbow.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {RINGS.map(({ order, from, to }) => (
        <g key={order}>
          <path
            d={`M${cx - (from + to) / 2},${base} A${(from + to) / 2},${(from + to) / 2} 0 0 1 ${cx + (from + to) / 2},${base}`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.12}
            strokeWidth={to - from}
          />
          {shown.track &&
            [1, -1].map((side) => (
              <Fan key={side} disc={setup.disc} inDeg={shown.in_deg} order={side * order} from={from} to={to} />
            ))}
          <text x={cx + (from + to) / 2} y={base + 25} fontSize={12} textAnchor="middle" className="fill-current">
            {order}
          </text>
        </g>
      ))}
      <text x={cx + 122} y={base + 25} fontSize={12} className="fill-current">
        {t("experiments.cdrainbow.side.order")}
      </text>
      {[-1, 1].map((side) => {
        const ends = [middle + side * INNER_MM * perMm, middle + side * OUTER_MM * perMm];
        return (
          <rect
            key={side}
            x={Math.min(...ends)}
            y={base}
            width={(OUTER_MM - INNER_MM) * perMm}
            height={6}
            fill="currentColor"
            fillOpacity={0.7}
          />
        );
      })}
      <path
        d={`M${middle - EDGE_MM * perMm},${base + 3} H${middle + EDGE_MM * perMm}`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {shown.track && (
        <path
          d={`M${place} L${point(polar(-shown.in_deg, SIDE_VIEW.lamp))}`}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
      )}
      <path d={`M${place} L${point(polar(shown.in_deg, SIDE_VIEW.lamp))}`} stroke="#fbbf24" strokeWidth={3} />
      <path d={`M${place} L${point(polar(shown.out_deg, SIDE_VIEW.eye))}`} stroke="currentColor" strokeWidth={2} />
      <LampSign at={polar(shown.in_deg, SIDE_VIEW.lamp)} />
      <EyeSign at={polar(shown.out_deg, SIDE_VIEW.eye)} />
    </svg>
  );
}

const FANS = { width: 360, height: 214, left: 62, right: 346, top: 14, row: 54, lane: 13 } as const;
const DISCS: readonly Disc[] = ["cd", "dvd", "bluray"];
const TICKS = [0, 30, 60, 90];

/** Which angles the colours leave under when the light comes from straight above, for the three discs: a lane for each order. */
export function FansChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.cdrainbow.${key}`);
  const x = (deg: number) => FANS.left + (deg / 90) * (FANS.right - FANS.left);
  const base = FANS.top + 3 * FANS.row;
  return (
    <svg
      viewBox={`0 0 ${FANS.width} ${FANS.height}`}
      role="img"
      aria-label={c("view_fans")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TICKS.map((deg) => (
        <g key={deg}>
          <path d={`M${x(deg)},${FANS.top} V${base + 4}`} stroke="currentColor" strokeOpacity={0.3} />
          <text
            x={x(deg)}
            y={base + 18}
            fontSize={12}
            textAnchor={deg === 90 ? "end" : "middle"}
            className="fill-current"
          >
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      {DISCS.map((disc, row) => {
        const top = FANS.top + row * FANS.row;
        return (
          <g key={disc}>
            <text x={8} y={top + FANS.row / 2 + 4} fontSize={12} className="fill-current">
              {c(`play.discs.${disc}`)}
            </text>
            <path d={`M${FANS.left},${top + FANS.row - 3} H${FANS.right}`} stroke="currentColor" strokeOpacity={0.3} />
            {[1, 2, 3].map((order) =>
              STRIPS.map((nm) => {
                const start = leavesDeg(disc, 0, nm, order);
                if (start === null) return null;
                const end = leavesDeg(disc, 0, nm + STRIP_NM, order) ?? 90;
                return (
                  <rect
                    key={`${order}-${nm}`}
                    x={x(start)}
                    y={top + 4 + (order - 1) * (FANS.lane + 2)}
                    width={x(end) - x(start) + 0.3}
                    height={FANS.lane}
                    fill={spectral(nm + STRIP_NM / 2)}
                  />
                );
              }),
            )}
            {leavesDeg(disc, 0, SEEN_NM[0], 1) === null && (
              <text
                x={(FANS.left + FANS.right) / 2}
                y={top + FANS.row / 2 + 4}
                fontSize={12}
                textAnchor="middle"
                className="fill-current"
                style={{ paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 5 }}
              >
                {c("fans.none")}
              </text>
            )}
          </g>
        );
      })}
      <text x={FANS.right} y={FANS.height - 6} fontSize={12} textAnchor="end" className="fill-current">
        {c("fans.axis")}
      </text>
    </svg>
  );
}
