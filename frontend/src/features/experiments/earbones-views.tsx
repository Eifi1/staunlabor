/**
 * The drawings of the three bones in the ear: `EarView` (ear canal, eardrum, bones as one lever, footplate and what lies behind it, the
 * sound as arrows as thick as its energy) and `ShareChart` (how much goes in over the eardrum's area).
 *
 * Apart from `earbones-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `earbones-sections.tsx` the text below it. Every number drawn is the port's (`simulate/earbones.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DRUM_MM2, figures, type Ear, type EarbonesFigures } from "./simulate/earbones";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
type Point = readonly [number, number];

/** A share in per cent, with as many digits as the smaller of it and its rest needs, so that the two always add up as they are read. */
export const percentText = (share: number, locale: string) => {
  const percent = 100 * share;
  const less = Math.min(percent, 100 - percent);
  const digits = less < 0.005 || less >= 9.95 ? 0 : less < 0.995 ? 2 : 1;
  return `${formatNumber(percent, digits, locale)}${NBSP}%`;
};

/** The scene in its own units. Eardrum and footplate are drawn as wide as round ones of their areas, both to the same scale. */
const SCENE = { width: 360, height: 270 } as const;
const PER_MM = 6;
const CANAL = { left: 8, right: 138, top: 86, base: 234, y: 160 } as const;
const DRUM_X = 145;
/** The chain's hinge, how far below it the eardrum pulls, and where anvil and stirrup meet. */
const HINGE = { x: 200, y: 70, arm: 90, joint: 228 } as const;
/** Where the oval window is drawn with no lever to set its height. */
const BARE_WINDOW = 140;
const INNER = { x: 285, right: 352, top: 76, base: 238 } as const;
/** The swing as drawn: units for each mm/s of the footplate, and the most the eardrum is drawn to swing. */
const SWING = { scale: 9, most: 14 } as const;
/** One swing on the page, s: slow enough to follow. */
export const SWING_S = 1.6;
/** The dashes that run along the arrows. */
const DASH = { on: 10, off: 5, speed: 30 } as const;

const acrossOf = (mm2: number) => PER_MM * Math.sqrt((4 * mm2) / Math.PI);

/** How far eardrum and footplate are drawn from their rest, their ratio the lever's. */
function swingOf(ear: Ear, shown: EarbonesFigures, seconds: number): { drum: number; plate: number } {
  const plate = SWING.scale * shown.plate_mm_s;
  const drum = plate * ear.lever;
  const held = Math.min(1, SWING.most / drum) * Math.sin((2 * Math.PI * seconds) / SWING_S);
  return { drum: drum * held, plate: plate * held };
}
/** Sound on its way, as thick as the energy it carries, its dashes running along. */
function Flow({
  from,
  to,
  y,
  share,
  colour,
  seconds,
}: {
  from: number;
  to: number;
  y: number;
  share: number;
  colour: string;
  seconds: number;
}) {
  const thick = 1 + 13 * share;
  const head = 5 + thick / 2;
  const way = Math.sign(to - from);
  const neck = to - way * head;
  return (
    <g>
      <path
        d={`M${from},${y}H${neck}`}
        stroke={colour}
        strokeWidth={thick}
        strokeDasharray={`${DASH.on} ${DASH.off}`}
        strokeDashoffset={-((seconds * DASH.speed) % (DASH.on + DASH.off))}
      />
      <path d={`M${neck},${y - head}L${to},${y}L${neck},${y + head}Z`} fill={colour} />
    </g>
  );
}

/** Eardrum, hammer, anvil and stirrup, `window` the height of the oval window. */
function Chain({ ear, window: at, swing }: { ear: Ear; window: number; swing: { drum: number; plate: number } }) {
  const half = acrossOf(ear.drum_mm2) / 2;
  const tip = DRUM_X + swing.drum;
  const joint = HINGE.joint + swing.plate;
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path
        d={`M${CANAL.right},${CANAL.top}V${CANAL.y - half}M${CANAL.right},${CANAL.y + half}V${CANAL.base}`}
        strokeWidth={2}
      />
      <path
        data-testid="eardrum"
        d={`M${CANAL.right},${CANAL.y - half}L${tip},${CANAL.y}L${CANAL.right},${CANAL.y + half}`}
        strokeWidth={3}
      />
      <path d={`M${tip},${CANAL.y}L${HINGE.x},${HINGE.y}L${joint},${at}`} strokeWidth={6} />
      <path d={`M${joint},${at}H${INNER.x + swing.plate}`} strokeWidth={4} />
      <circle cx={HINGE.x} cy={HINGE.y} r={5} className="fill-current" />
    </g>
  );
}

/** What lies behind the oval window, and the footplate in it. */
function Behind({ ear, window: at, plate, colour }: { ear: Ear; window: number; plate: number; colour: string }) {
  const half = acrossOf(ear.plate_mm2) / 2;
  const { x, right, top, base } = INNER;
  return (
    <g>
      <rect x={x} y={top} width={right - x} height={base - top} fill={colour} fillOpacity={0.16} />
      <path
        d={`M${x},${at - half}V${top}H${right}V${base}H${x}V${at + half}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d={`M${x + plate},${at - half}V${at + half}`} stroke="currentColor" strokeWidth={5} />
    </g>
  );
}

/** The names beside the parts; without the bones only what lies behind the window has one. */
function Names({ ear, window: at }: { ear: Ear; window: number }) {
  const { t } = useTranslation();
  const d = (key: string) => t(`experiments.earbones.drawn.${key}`);
  return (
    <>
      <text x={INNER.right} y={INNER.top - 6} textAnchor="end">
        {d(ear.behind)}
      </text>
      {ear.bones === "with" && (
        <>
          <text x={CANAL.right + 8} y={CANAL.top - 6} textAnchor="end">
            {d("drum")}
          </text>
          <text x={160} y={180}>
            {d("hammer")}
          </text>
          <text x={HINGE.x + 8} y={HINGE.y - 11}>
            {d("anvil")}
          </text>
          <text x={INNER.x - 8} y={at + 24} textAnchor="end">
            {d("stirrup")}
          </text>
        </>
      )}
    </>
  );
}

/** The ear cut open and much simplified: sound comes from the left, part of it bounces back, the rest goes in. */
export function EarView({ ear, seconds }: { ear: Ear; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.earbones.drawn.${key}`, o);
  const shown = figures(ear);
  const joined = ear.bones === "with";
  const at = joined ? HINGE.y + HINGE.arm / ear.lever : BARE_WINDOW;
  const swing = swingOf(ear, shown, seconds);
  const plate = joined ? swing.plate : SWING.scale * shown.plate_mm_s * Math.sin((2 * Math.PI * seconds) / SWING_S);
  const near = joined ? 122 : INNER.x - 10;
  const rows = joined ? [CANAL.y - 20, CANAL.y + 20] : [at, at + 28];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.earbones.view_ear")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CANAL.left},${CANAL.top}H${CANAL.right}M${CANAL.left},${CANAL.base}H${CANAL.right}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <Behind ear={ear} window={at} plate={plate} colour={hue(1)} />
      <Flow from={CANAL.left + 4} to={near} y={rows[0]} share={1} colour={hue(0)} seconds={seconds} />
      <Flow from={near} to={CANAL.left + 4} y={rows[1]} share={1 - shown.share} colour={hue(0)} seconds={-seconds} />
      <Flow from={INNER.x + 18} to={INNER.right - 5} y={at} share={shown.share} colour={hue(0)} seconds={seconds} />
      {joined && <Chain ear={ear} window={at} swing={swing} />}
      <g fontSize={12} className="fill-current">
        <g textAnchor="middle" fontSize={13} fontWeight={600}>
          <text x={SCENE.width / 2} y={18}>
            {d(joined ? "pressure" : "bare")}
          </text>
          <text x={SCENE.width / 2} y={35}>
            {d(joined ? "times" : "direct", { gain: formatNumber(shown.gain, shown.gain < 99.95 ? 1 : 0, locale) })}
          </text>
        </g>
        <Names ear={ear} window={at} />
        <text x={CANAL.left} y={SCENE.height - 11}>
          {d("back", { share: percentText(1 - shown.share, locale) })}
        </text>
        <text x={INNER.right} y={SCENE.height - 11} textAnchor="end">
          {d("in", { share: percentText(shown.share, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** One entry under the chart: the line as it is drawn and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

const DASHED = "7 4";
/** The chart's frame in its own units, and the marks on its axes: mm², and per cent. */
const FRAME = { width: 340, height: 214, left: 42, right: 322, top: 28, base: 168 } as const;
const AREAS = [0, 100, 200, 300, 400] as const;
const PERCENTS = [0, 25, 50, 75, 100] as const;
const xOf = (mm2: number) => FRAME.left + (mm2 / DRUM_MM2[1]) * (FRAME.right - FRAME.left);
const yOf = (share: number) => FRAME.base - share * (FRAME.base - FRAME.top);
const lineOf = (points: readonly Point[]) =>
  points.map(([mm2, share]) => `${xOf(mm2).toFixed(1)},${yOf(share).toFixed(1)}`).join(" ");

/** The share that goes in over the eardrum's area, footplate, lever and inner ear as set above; the dot is the ear above. */
export function ShareChart({ ear }: { ear: Ear }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.earbones.chart.${key}`);
  const shown = figures(ear);
  const curve = Array.from({ length: 77 }, (_, k): Point => {
    const drum_mm2 = DRUM_MM2[0] + 5 * k;
    return [drum_mm2, figures({ ...ear, drum_mm2, bones: "with" }).share];
  });
  const bare = DRUM_MM2.map((mm2): Point => [mm2, shown.bare_share]);
  const { left, right, top, base, width, height } = FRAME;
  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t("experiments.earbones.view_share")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <g fontSize={12} className="fill-current">
          <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
          {PERCENTS.map((v) => (
            <text key={v} x={left - 5} y={yOf(v / 100) + 4} textAnchor="end">
              {formatNumber(v, 0, locale)}
            </text>
          ))}
          {AREAS.map((v) => (
            <g key={v}>
              <path d={`M${xOf(v)},${base}v4`} stroke="currentColor" />
              <text x={xOf(v)} y={base + 17} textAnchor="middle">
                {formatNumber(v, 0, locale)}
              </text>
            </g>
          ))}
          <text x={6} y={15}>
            {c("share")}
          </text>
          <text x={right} y={height - 9} textAnchor="end">
            {c("area")}
          </text>
        </g>
        <polyline points={lineOf(curve)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
        <polyline points={lineOf(bare)} fill="none" stroke={hue(1)} strokeWidth={2.4} strokeDasharray={DASHED} />
        <circle
          cx={xOf(ear.drum_mm2)}
          cy={yOf(shown.share)}
          r={5}
          fill={hue(ear.bones === "with" ? 0 : 1)}
          stroke="currentColor"
        />
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(0)}>{c("with")}</Key>
        <Key stroke={hue(1)} dash={DASHED}>
          {c("without")}
        </Key>
      </p>
    </>
  );
}
