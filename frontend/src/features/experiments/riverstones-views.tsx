/**
 * The drawings of the page "The river sorts its stones": `RiverView`, the river's fall from the source to the sea with the stone on its
 * bed, the stone enlarged beside the outline it began with, and the largest stone the flood rolls at nine places; `ZonesView`, the sizes
 * that lie, roll and float along the river, with the ways of five stones.
 *
 * Apart from `riverstones-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `riverstones-sections.tsx` the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { RiverstonesRequest } from "@/shared/types/experiments";
import { LENGTH_KM, STONE_MM, at, carried, height, journey, settles, type Stone } from "./simulate/riverstones";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: water, and the stone the reader follows. */
const HUE = { water: 0, stone: 1 } as const;

/** So many digits that a size or a share reads to two or three figures: 774, 30.0, 7.3, 0.020. */
export function digitsOf(value: number): number {
  if (!(value > 0)) return 0;
  return Math.min(8, Math.max(0, (value < 10 ? 1 : 2) - Math.floor(Math.log10(value))));
}

const RIVER = { width: 372, height: 334, left: 30, right: 362, top: 42, foot: 226 } as const;
const LENS = { x: 278, y: 96, r: 66, half: 44 } as const;
/** Every so many km the largest stone that rolls there is drawn. */
const PLACES = [0, 25, 50, 75, 100, 125, 150, 175, 200] as const;
/** A rolled km turns the stone so far, degrees: the drawing's own, a real stone turns thousands of times. */
const TURN_DEG = 20;

const riverX = (km: number) => RIVER.left + ((RIVER.right - RIVER.left) * km) / LENGTH_KM;
const riverY = (km: number) => RIVER.foot - ((RIVER.foot - RIVER.top) * height(km)) / height(0);
/** A size on the drawing for one of hundreds of millimetres down to hundredths. */
const dotOf = (mm: number) => Math.max(1.8, 2 + 3 * Math.log10(mm));

/** The outline `|x|ⁿ + |y|ⁿ = 1`, so many px from the middle to a side. */
function outline(exponent: number, half: number): string {
  const points = Array.from({ length: 96 }, (_, i) => {
    const angle = (2 * Math.PI * i) / 96;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const reach = half / (Math.abs(c) ** exponent + Math.abs(s) ** exponent) ** (1 / exponent);
    return `${(reach * c).toFixed(2)} ${(reach * s).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}

const BED = Array.from({ length: 101 }, (_, i) => (LENGTH_KM * i) / 100);

/** The river from the side, the stone on its way, the same stone enlarged, and what the flood rolls along the river. */
export function RiverView({ setup, km, stone }: { setup: RiverstonesRequest; km: number; stone: Stone }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.riverstones.river.${key}`);
  const [water, mark] = [hue(HUE.water), hue(HUE.stone)];
  const bed = BED.map((place) => `${riverX(place).toFixed(1)} ${riverY(place).toFixed(1)}`).join("L");
  const surface = [...BED].reverse().map((place) => `${riverX(place).toFixed(1)} ${(riverY(place) - 9).toFixed(1)}`);
  const small = Math.min(8, dotOf(stone.width_mm));
  return (
    <svg
      viewBox={`0 0 ${RIVER.width} ${RIVER.height}`}
      role="img"
      aria-label={v("view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${bed}V${RIVER.foot + 6}H${RIVER.left}Z`} fill="currentColor" fillOpacity={0.3} />
      <path d={`M${bed}L${surface.join("L")}Z`} fill={water} fillOpacity={0.55} />
      <path d={`M${RIVER.right} ${RIVER.foot - 9}H${RIVER.width}V${RIVER.foot + 6}H${RIVER.right}Z`} fill={water} />
      <path
        d={outline(stone.exponent, small)}
        transform={`translate(${riverX(km).toFixed(1)} ${(riverY(km) - small - (stone.floats ? 4 : 0)).toFixed(1)})`}
        fill={mark}
        stroke="var(--text-primary)"
        strokeWidth={1}
      />
      <Lens setup={setup} km={km} stone={stone} water={water} mark={mark} />
      <g fontSize={12} className="fill-current">
        <text x={RIVER.left + 42} y={64}>
          {v("gorge")}
        </text>
        <text x={riverX(82)} y={180} textAnchor="middle">
          {v("valley")}
        </text>
        <text x={RIVER.width - 6} y={RIVER.foot - 14} textAnchor="end">
          {v("sea")}
        </text>
      </g>
      <Largest depth={setup.depth_m} />
    </svg>
  );
}

/** The stone enlarged, turned as it rolled, in the outline it had at the source; under it its width. */
function Lens({
  setup,
  km,
  stone,
  water,
  mark,
}: {
  setup: RiverstonesRequest;
  km: number;
  stone: Stone;
  water: string;
  mark: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const rolled = Math.max(0, km - journey(setup).rolls_km);
  const { half } = LENS;
  return (
    <g>
      <circle cx={LENS.x} cy={LENS.y} r={LENS.r} fill={water} fillOpacity={0.15} stroke="currentColor" />
      <g transform={`translate(${LENS.x} ${LENS.y}) rotate(${((rolled * TURN_DEG) % 360).toFixed(1)})`}>
        <path d={outline(stone.exponent, (half * stone.width_mm) / setup.stone_mm)} fill={mark} />
        <rect
          x={-half}
          y={-half}
          width={2 * half}
          height={2 * half}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth={1.2}
          strokeDasharray="4 3"
        />
      </g>
      <text
        x={LENS.x}
        y={LENS.y + LENS.r + 18}
        textAnchor="middle"
        fontSize={14}
        fontWeight={600}
        fill="var(--text-primary)"
        className="tabular-nums"
      >
        {t("experiments.riverstones.river.width", {
          size: formatNumber(stone.width_mm, digitsOf(stone.width_mm), locale),
        })}
      </text>
    </g>
  );
}

/** The largest stone the flood rolls, at nine places, its size in mm under it. */
function Largest({ depth }: { depth: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={12} className="fill-current">
      <text x={RIVER.width / 2} y={248} textAnchor="middle">
        {t("experiments.riverstones.river.largest")}
      </text>
      {PLACES.map((place) => {
        const size = carried(place, depth);
        return (
          <g key={place}>
            <circle cx={riverX(place)} cy={266} r={dotOf(size)} fillOpacity={0.75} />
            <text x={riverX(place)} y={293} textAnchor="middle" fill="var(--text-primary)">
              {formatNumber(size, size < 10 ? 1 : 0, locale)}
            </text>
            <text x={riverX(place)} y={310} textAnchor="middle">
              {place}
            </text>
          </g>
        );
      })}
      <text x={RIVER.width / 2} y={326} textAnchor="middle">
        {t("experiments.riverstones.river.km")}
      </text>
    </g>
  );
}

const PLOT = { width: 360, height: 266, left: 46, right: 346, top: 28, foot: 212 } as const;
/** The river of the page's start, and the five stones sent down it, mm. */
const START = { wear_per_km: 0.01, depth_m: 2 } as const;
const SENT = [500, 200, 30, 1, 0.02] as const;
const DECADES = Math.log10(STONE_MM[1] / STONE_MM[0]);

const plotX = (km: number) => PLOT.left + ((PLOT.right - PLOT.left) * km) / LENGTH_KM;
const plotY = (mm: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * Math.log10(mm / STONE_MM[0])) / DECADES;
const spot = (km: number, mm: number) => `${plotX(km).toFixed(1)} ${plotY(mm).toFixed(1)}`;

/** The largest grain that still floats, along the river: its size for each place, read the other way round. */
function floating(): string {
  const sizes = Array.from({ length: 61 }, (_, i) => 0.2 * 200 ** (i / 60)).reverse();
  return sizes
    .map((mm) => ({ mm, km: settles(mm, START.depth_m) }))
    .filter(({ km }) => km >= 0 && km <= LENGTH_KM)
    .map(({ mm, km }) => spot(km, mm))
    .join("L");
}

/** A stone's width along its way, and where it ends. */
function wayOf(mm: number) {
  const setup = { ...START, stone_mm: mm };
  const { end_km: end } = journey(setup);
  const places = Array.from({ length: 41 }, (_, i) => (end * i) / 40);
  return { mm, path: places.map((km) => spot(km, at(setup, km).width_mm)).join("L"), end, last: at(setup, end) };
}

/** What lies, rolls and floats: size against way, both limits, and five stones. */
export function ZonesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const z = (key: string) => t(`experiments.riverstones.zones.${key}`);
  const [water, mark] = [hue(HUE.water), hue(HUE.stone)];
  const { float, ways } = useMemo(() => ({ float: floating(), ways: SENT.map(wayOf) }), []);
  return (
    <figure className="mx-auto w-full max-w-md space-y-1">
      <svg
        viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
        role="img"
        aria-label={z("view")}
        className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <path
          d={`M${spot(0, carried(0, START.depth_m))}L${spot(LENGTH_KM, carried(LENGTH_KM, START.depth_m))}`}
          stroke="var(--text-primary)"
          strokeWidth={2.5}
        />
        <path d={`M${float}`} fill="none" stroke={water} strokeWidth={2.5} />
        {ways.map(({ mm, path, end, last }) => (
          <g key={mm}>
            <path d={`M${path}`} fill="none" stroke={mark} strokeWidth={2} strokeDasharray="6 3" />
            <circle cx={plotX(end)} cy={plotY(last.width_mm)} r={4} fill={mark} />
          </g>
        ))}
        <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.foot}H${PLOT.right}`} fill="none" stroke="currentColor" />
        <g fontSize={12} className="fill-current">
          <text x={6} y={16}>
            {z("size")}
          </text>
          {[0.01, 0.1, 1, 10, 100, 1000].map((mm) => (
            <text key={mm} x={PLOT.left - 6} y={plotY(mm) + 4} textAnchor="end">
              {formatNumber(mm, mm < 1 ? Math.round(-Math.log10(mm)) : 0, locale)}
            </text>
          ))}
          {[0, 50, 100, 150, 200].map((km) => (
            <text key={km} x={plotX(km)} y={PLOT.foot + 17} textAnchor="middle">
              {km}
            </text>
          ))}
          <text x={(PLOT.left + PLOT.right) / 2} y={PLOT.foot + 38} textAnchor="middle">
            {t("experiments.riverstones.river.km")}
          </text>
        </g>
        <g fontSize={13} fontWeight={600} fill="var(--text-primary)" textAnchor="middle">
          <text x={plotX(135)} y={plotY(200)}>
            {z("lies")}
          </text>
          <text x={plotX(125)} y={plotY(3.2)}>
            {z("rolls")}
          </text>
          <text x={plotX(60)} y={plotY(0.13)}>
            {z("floats")}
          </text>
        </g>
      </svg>
      <figcaption className="text-center text-caption text-muted">{z("caption")}</figcaption>
    </figure>
  );
}
