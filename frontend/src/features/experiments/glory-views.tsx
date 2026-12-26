/**
 * The drawings of the page of the shadow with a halo: `RingsView`, `WayView`, `ColourChart`.
 *
 * Apart from `glory-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glory-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/glory.ts`); only the
 * aeroplane's outline and the cloud's white under the rings are this file's own.
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { onScreen, type Rgb } from "./simulate/colour";
import {
  figures,
  LENGTH_M,
  light,
  lightAt,
  STEP_DEG,
  SUN_RADIUS_DEG,
  sunPoints,
  type GloryFigures,
  type Setup,
} from "./simulate/glory";
import { STAGE, VIEW_FRAME } from "./stage";

/** The picture in the canvas's pixels, 15 by 10 degrees, the middle of the rings in its middle. */
const SKY = { width: 480, height: 320, perDeg: 32 } as const;
/** So much of the picture's white is the cloud's own light, by choice: over it the rings are drawn. */
const VEIL = 0.3;
/** The shadow's colour, and how much of the cloud's light it takes in its core. */
const SHADE = { ink: "15, 23, 42", core: 0.6 } as const;
/** The shadow's edge is as wide as the Sun: the outline is drawn once for each of these points of its disc. */
const SUN = sunPoints();

/**
 * Half of a two-engined airliner from above, its nose at 0: metres towards the tail and out to the wing's tip. Drawn for this page after
 * the A320's length, width and span; not its plan.
 */
const HALF: readonly (readonly [number, number])[] = [
  [0, 0],
  [1.2, 1.1],
  [4, 1.97],
  [12.5, 1.97],
  [20.8, 17.05],
  [22.2, 17.05],
  [19.4, 6.4],
  [19.2, 1.97],
  [28, 1.8],
  [31.5, 1.2],
  [34.8, 6.2],
  [36.2, 6.2],
  [35.4, 0.8],
  [LENGTH_M, 0.2],
];
const OUTLINE = [...HALF, ...HALF.map(([along, out]) => [along, -out] as const).reverse()];

const degrees = (rad: number) => (rad * 180) / Math.PI;

/**
 * The colour at every pixel's distance from the middle. What is too bright for the picture fades to white and keeps its hue on the way:
 * each colour cut off by itself would draw a magenta seam round the Sun's glare, where red and blue are full and green is not.
 */
function palette(rows: readonly Rgb[], exposure: number): Uint8ClampedArray {
  const reach = Math.ceil(Math.hypot(SKY.width, SKY.height) / 2) + 1;
  const found = new Uint8ClampedArray(3 * reach);
  for (let k = 0; k < reach; k++) {
    const lit = lightAt(rows, k / SKY.perDeg).map((part) => Math.max(0, part / exposure));
    const over = Math.max(1, ...lit);
    const seen = lit.map((part) => VEIL + (1 - VEIL) * (1 - (1 - part / over) / over));
    onScreen(seen).forEach((part, i) => (found[3 * k + i] = Math.round(255 * part)));
  }
  return found;
}

function paintRings(ctx: CanvasRenderingContext2D, colours: Uint8ClampedArray): void {
  const image = ctx.createImageData(SKY.width, SKY.height);
  for (let y = 0; y < SKY.height; y++) {
    for (let x = 0; x < SKY.width; x++) {
      const from = 3 * Math.round(Math.hypot(x + 0.5 - SKY.width / 2, y + 0.5 - SKY.height / 2));
      const to = 4 * (y * SKY.width + x);
      image.data[to] = colours[from];
      image.data[to + 1] = colours[from + 1];
      image.data[to + 2] = colours[from + 2];
      image.data[to + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** Where a point of the aeroplane casts its shadow: metres from the seat, to pixels from the middle. The nose points to the right. */
function castAt([along, out]: readonly [number, number], setup: Setup): [number, number] {
  const right = (LENGTH_M * setup.seat_pct) / 100 - along;
  const far = Math.hypot(right, out);
  const scale = far > 0 ? (degrees(Math.atan(far / setup.cloud_m)) / far) * SKY.perDeg : 0;
  return [right * scale, out * scale];
}

function paintShadow(ctx: CanvasRenderingContext2D, setup: Setup): void {
  const outline = OUTLINE.map((point) => castAt(point, setup));
  // Laid over each other, all of them together take `core` of the light.
  ctx.fillStyle = `rgba(${SHADE.ink}, ${1 - (1 - SHADE.core) ** (1 / SUN.length)})`;
  for (const [right, up] of SUN) {
    ctx.beginPath();
    for (const [x, y] of outline) {
      ctx.lineTo(SKY.width / 2 + x + right * SKY.perDeg, SKY.height / 2 + y + up * SKY.perDeg);
    }
    ctx.fill();
  }
}

/** The seat's place, or the Sun's disc, and one degree as a measure. */
function paintMarks(ctx: CanvasRenderingContext2D, setup: Setup): void {
  const [cx, cy] = [SKY.width / 2, SKY.height / 2];
  ctx.beginPath();
  if (setup.side === "glory") {
    ctx.fillStyle = "#ffffff";
    ctx.arc(cx, cy, 3, 0, 2 * Math.PI);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.arc(cx, cy, SUN_RADIUS_DEG * SKY.perDeg, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
  ctx.fillRect(10, SKY.height - 46, SKY.perDeg + 24, 36);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(22, SKY.height - 18, SKY.perDeg, 3);
  ctx.font = "18px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("1°", 22 + SKY.perDeg / 2, SKY.height - 24);
}

/** What one sees: the cloud under the aeroplane with its shadow and the rings, or the thin cloud before the Sun. */
export function RingsView({
  setup,
  rows,
  exposure,
}: {
  setup: Setup;
  rows: readonly Rgb[];
  /** The light that is drawn as white: `figures`' own. */
  exposure: number;
}) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const colours = useMemo(() => palette(rows, exposure), [rows, exposure]);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    paintRings(ctx, colours);
    if (setup.side === "glory") paintShadow(ctx, setup);
    paintMarks(ctx, setup);
  }, [setup, colours]);
  return (
    <canvas
      ref={canvas}
      width={SKY.width}
      height={SKY.height}
      role="img"
      aria-label={t(`experiments.glory.view_${setup.side}`)}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

/** The way of the light from the side; the ring's angle is drawn so many times as wide. */
const WAY = { width: 360, height: 270, middle: 180, wider: 6, dot: 6, arc: 46 } as const;
/** Where the eye and the cloud are, from the top: above the cloud, or under it. */
const PLACES = { glory: { eye: 64, cloud: 206 }, corona: { eye: 236, cloud: 94 } } as const;
const RED = "#f87171";

/** A little aeroplane from the side, its nose to the right, around the eye; or a head on the ground. */
function Watcher({ side, y }: { side: Setup["side"]; y: number }) {
  if (side === "corona") {
    return (
      <g fill="currentColor">
        <circle cx={WAY.middle} cy={y} r={7} />
        <path d={`M${WAY.middle - 13},${y + 24} a13,14 0 0 1 26,0 z`} />
      </g>
    );
  }
  return (
    <path
      transform={`translate(${WAY.middle} ${y})`}
      d="M-14,-9 h4 l4,6 h14 q5,1 6,3 q-1,3 -6,3 h-17 q-4,-1 -5,-12 z"
      fill="currentColor"
    />
  );
}

/** Two droplets of the cloud that send red light to the eye, at the ring's angle from the line between the Sun and one's own shadow. */
export function WayView({ setup, shown }: { setup: Setup; shown: GloryFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { eye, cloud } = PLACES[setup.side];
  const [ring] = shown.rings_deg;
  const drawn = (WAY.wider * ring * Math.PI) / 180;
  const aside = Math.abs(cloud - eye) * Math.tan(drawn);
  const down = Math.sign(cloud - eye);
  const arc = [WAY.arc * Math.sin(drawn), eye + down * WAY.arc * Math.cos(drawn)];
  return (
    <svg
      viewBox={`0 0 ${WAY.width} ${WAY.height}`}
      role="img"
      aria-label={t("experiments.glory.view_way")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={{ background: "#0b1f3a", color: "#e2e8f0" }}
    >
      <rect x={0} y={cloud - 18} width={WAY.width} height={36} fill="#94a3b8" fillOpacity={0.35} />
      <path
        d={`M${WAY.middle},${eye} V${setup.side === "glory" ? cloud : 0}`}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="6 5"
        fill="none"
      />
      {[-1, 1].map((way) => {
        const x = WAY.middle + way * aside;
        return (
          <g key={way}>
            <path
              d={`M${x},0 V${cloud - 12} m-5,-8 l5,8 l5,-8`}
              stroke="#fde68a"
              strokeWidth={2}
              fill="none"
              strokeLinejoin="round"
            />
            <path d={`M${x},${cloud} L${WAY.middle},${eye}`} stroke={RED} strokeWidth={2.5} />
            <circle cx={x} cy={cloud} r={WAY.dot} fill="#bae6fd" stroke="#0b1f3a" />
          </g>
        );
      })}
      <path
        d={`M${WAY.middle},${eye + down * WAY.arc} A${WAY.arc},${WAY.arc} 0 0 ${down > 0 ? 0 : 1} ${WAY.middle + arc[0]},${arc[1]}`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
      />
      <Watcher side={setup.side} y={eye} />
      <text x={WAY.width - 10} y={24} fontSize={15} textAnchor="end" fill="currentColor">
        {`θ = ${formatNumber(ring, 1, locale)}°`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 250, left: 16, right: 346, top: 30, bottom: 206, deg: 6 } as const;
/** The screen's three colours, in inks that show on a light and on a dark ground. */
const INKS = ["#ef4444", "#22a35a", "#3b82f6"] as const;
const chartX = (deg: number) => CHART.left + (deg / CHART.deg) * (CHART.right - CHART.left);

/** How much red, green and blue light the page's first droplets send back at every angle; the red rings stand at the dashed lines. */
export function ColourChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { curves, marks } = useMemo(() => {
    const all = light(setup.side, setup.radius_um, setup.spread_pct);
    const rows = all.slice(0, Math.round(CHART.deg / STEP_DEG) + 1);
    const most = Math.max(...rows.flat());
    const y = (part: number) => CHART.bottom - (Math.max(0, part) / most) * (CHART.bottom - CHART.top);
    return {
      curves: INKS.map((ink, i) => ({
        ink,
        points: rows.map((row, k) => `${chartX(k * STEP_DEG).toFixed(1)},${y(row[i]).toFixed(1)}`).join(" "),
      })),
      marks: figures(setup, all).rings_deg,
    };
  }, [setup]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glory.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 2, 4, 6].map((deg) => (
        <g key={deg}>
          <path d={`M${chartX(deg)},${CHART.bottom} v5`} stroke="currentColor" />
          <text
            x={chartX(deg)}
            y={CHART.bottom + 18}
            fontSize={12}
            textAnchor={deg === CHART.deg ? "end" : "middle"}
            className="fill-current"
          >
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.bottom} H${CHART.right}`} stroke="currentColor" />
      {marks.map((deg) => (
        <path
          key={deg}
          d={`M${chartX(deg)},${CHART.top} V${CHART.bottom}`}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
      ))}
      {curves.map(({ ink, points }) => (
        <polyline key={ink} points={points} fill="none" stroke={ink} strokeWidth={2.5} />
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {t("experiments.glory.chart.light")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.glory.chart.angle")}
      </text>
    </svg>
  );
}
