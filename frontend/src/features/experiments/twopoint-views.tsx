/**
 * The drawings of the two points' page: `SkinView`, `PlacesView`, `BodyView`.
 *
 * Apart from `twopoint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `twopoint-sections.tsx` the text below it, and this file the drawings.
 * Every fibre and every share drawn is the port's (`simulate/twopoint.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PLACES,
  body,
  figures,
  isPlace,
  type PartFigures,
  type PartKey,
  type Touch,
  type TouchFigures,
} from "./simulate/twopoint";
import { STAGE, VIEW_FRAME } from "./stage";

/** The patch of skin in its own units; `row` is the row of fibres the points come down on. */
const SKIN = { width: 360, height: 208, top: 32, bottom: 176, row: 114, middle: 180 } as const;
/** How wide a patch may be shown, mm, each with the length of its scale bar. */
const PATCHES = [
  { across: 12, bar: 2 },
  { across: 30, bar: 5 },
  { across: 75, bar: 10 },
] as const;

/** The closest look that still holds both points and three fibres in a row. */
function patchFor(gap_mm: number, spacing_mm: number) {
  return PATCHES.find(({ across }) => gap_mm <= 0.72 * across && 3 * spacing_mm <= across) ?? PATCHES[2];
}

/** The skin from above: the fibres in their grid, the two points on one row, the fibres they stir. */
export function SkinView({ touch, shown }: { touch: Touch; shown: TouchFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const grid = useId();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.twopoint.scene.${key}`, values);
  const { across, bar } = patchFor(touch.gap_mm, shown.spacing_mm);
  const scale = SKIN.width / across;
  const step = shown.spacing_mm * scale;
  const r = Math.min(6, Math.max(1.3, 0.18 * step));
  const fibre = (k: number) => SKIN.middle + (k + touch.shift) * step;
  const tips = [-1, 1].map((side) => SKIN.middle + (side * touch.gap_mm * scale) / 2);
  const calm = Array.from({ length: shown.calm }, (_, i) => shown.first + 1 + i);
  return (
    <svg
      viewBox={`0 0 ${SKIN.width} ${SKIN.height}`}
      role="img"
      aria-label={t("experiments.twopoint.view_skin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <pattern
          id={grid}
          patternUnits="userSpaceOnUse"
          x={fibre(0) - step / 2}
          y={SKIN.row - step / 2}
          width={step}
          height={step}
        >
          <circle cx={step / 2} cy={step / 2} r={r} fill="currentColor" fillOpacity={0.45} />
        </pattern>
      </defs>
      <rect y={SKIN.top} width={SKIN.width} height={SKIN.bottom - SKIN.top} fill={`url(#${grid})`} />
      <path d={`M0,${SKIN.top} H${SKIN.width} M0,${SKIN.bottom} H${SKIN.width}`} stroke="currentColor" />
      <g data-testid="calm">
        {calm.map((k) => (
          <circle key={k} cx={fibre(k)} cy={SKIN.row} r={r + 1.2} fill="none" stroke="currentColor" />
        ))}
      </g>
      {[shown.first, shown.second].map((k, i) => (
        <g key={i}>
          <line x1={tips[i]} y1={SKIN.row} x2={fibre(k)} y2={SKIN.row} stroke={hue(0)} strokeWidth={2} />
          <circle cx={fibre(k)} cy={SKIN.row} r={r + 2} fill={hue(0)} />
        </g>
      ))}
      <path
        d={`M${tips[0]},${SKIN.row} L${SKIN.middle},10 L${tips[1]},${SKIN.row}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {tips.map((x, i) => (
        <circle
          key={i}
          cx={x}
          cy={SKIN.row}
          r={2.6}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={1.6}
        />
      ))}
      <text x={8} y={20} fontSize={12} className="fill-current">
        {s("gap", { gap: formatNumber(touch.gap_mm, 1, locale) })}
      </text>
      <text x={352} y={20} fontSize={12} textAnchor="end" className="fill-current">
        {t(`experiments.twopoint.places.${touch.place}`)}
      </text>
      <path d={`M8,190 v8 M8,194 h${bar * scale} M${8 + bar * scale},190 v8`} fill="none" stroke="currentColor" />
      <text x={14 + bar * scale} y={198} fontSize={12} className="fill-current">
        {`${bar} mm`}
      </text>
      <text x={352} y={198} fontSize={12} fontWeight={600} textAnchor="end" className="fill-current" data-testid="here">
        {s(shown.calm > 0 ? "two" : "one")}
      </text>
    </svg>
  );
}

/** The row of places in its own units: names, bars to 50 mm, numbers. */
const ROWS = { width: 360, names: 108, left: 114, right: 314, numbers: 352, top: 22, each: 17 } as const;
const ROWS_BASE = ROWS.top + ROWS.each * Object.keys(PLACES).length;
const ROWS_MM = 50;
const rowX = (mm: number) => ROWS.left + (mm / ROWS_MM) * (ROWS.right - ROWS.left);

/** What was measured at the eleven places, the rule's gap on each, and the gap now set. */
export function PlacesView({ touch }: { touch: Touch }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS_BASE + 38}`}
      role="img"
      aria-label={t("experiments.twopoint.view_places")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={ROWS.numbers} y={14} fontSize={11} textAnchor="end" className="fill-current">
        mm
      </text>
      {Object.keys(PLACES)
        .filter(isPlace)
        .map((key, i) => {
          const at = figures({ ...touch, place: key });
          const y = ROWS.top + i * ROWS.each;
          const now = key === touch.place;
          return (
            <g key={key}>
              <text
                x={ROWS.names}
                y={y + 11.5}
                fontSize={11}
                fontWeight={now ? 700 : 400}
                textAnchor="end"
                className="fill-current"
              >
                {t(`experiments.twopoint.places.${key}`)}
              </text>
              <rect
                x={ROWS.left}
                y={y + 3}
                width={rowX(at.measured_mm) - ROWS.left}
                height={ROWS.each - 6}
                fill={at.felt ? hue(0) : "currentColor"}
                fillOpacity={at.felt ? 0.85 : 0.3}
                data-felt={at.felt}
              />
              <line
                x1={rowX(at.sure_mm)}
                x2={rowX(at.sure_mm)}
                y1={y + 0.5}
                y2={y + ROWS.each - 0.5}
                stroke="currentColor"
                strokeWidth={2.2}
              />
              <text
                x={ROWS.numbers}
                y={y + 11.5}
                fontSize={11}
                fontWeight={now ? 700 : 400}
                textAnchor="end"
                className="fill-current"
              >
                {formatNumber(at.measured_mm, 1, locale)}
              </text>
            </g>
          );
        })}
      <path d={`M${ROWS.left},${ROWS.top} V${ROWS_BASE} H${ROWS.right}`} fill="none" stroke="currentColor" />
      <line
        x1={rowX(touch.gap_mm)}
        x2={rowX(touch.gap_mm)}
        y1={ROWS.top - 6}
        y2={ROWS_BASE}
        stroke={hue(1)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      {[0, 10, 20, 30, 40, 50].map((mm) => (
        <text key={mm} x={rowX(mm)} y={ROWS_BASE + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {mm}
        </text>
      ))}
      <text x={ROWS.right} y={ROWS_BASE + 30} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.twopoint.chart.axis")}
      </text>
    </svg>
  );
}

/** The two bodies made of discs: their middles, their trunks' height, and the radius all the skin would have. */
const BODY = { width: 360, height: 264, middles: [92, 268], trunk: 126, all: 58 } as const;

/** One disc: whose it is, its middle from the trunk's, right and down, and its radius. */
interface Disc {
  part: PartKey;
  x: number;
  y: number;
  r: number;
}

/** A body of touching discs, each as large as its part's share; what a body has twice stands twice. */
function discs(share: (part: PartKey) => number): Disc[] {
  const r = (part: PartKey, twice = false) => BODY.all * Math.sqrt(share(part) / (twice ? 2 : 1));
  const [trunk, face, head] = [r("trunk"), r("face"), r("head")];
  const [arm, hand, leg, foot] = [r("arms", true), r("hands", true), r("legs", true), r("soles", true)];
  const armX = (trunk + arm) * Math.cos(Math.PI / 18);
  const armY = -(trunk + arm) * Math.sin(Math.PI / 18);
  const legY = Math.sqrt((trunk + leg) ** 2 - leg ** 2);
  const down = (2 * Math.PI) / 9;
  const pair = (part: PartKey, x: number, y: number, size: number): Disc[] => [
    { part, x: -x, y, r: size },
    { part, x, y, r: size },
  ];
  return [
    { part: "trunk", x: 0, y: 0, r: trunk },
    { part: "face", x: 0, y: -trunk - face, r: face },
    { part: "head", x: 0, y: -trunk - 2 * face - head, r: head },
    ...pair("arms", armX, armY, arm),
    ...pair("hands", armX + (arm + hand) * Math.cos(down), armY + (arm + hand) * Math.sin(down), hand),
    ...pair("legs", leg, legY, leg),
    ...pair("soles", leg, legY + leg + foot, foot),
  ];
}

/** The body by its skin and by its touch fibres, the hands and the face coloured. */
export function BodyView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const parts = body();
  const b = (key: string) => t(`experiments.twopoint.body.${key}`);
  const fill = (part: PartKey) => (part === "hands" ? hue(0) : part === "face" ? hue(1) : "currentColor");
  const percent = (v: number) => `${formatNumber(100 * v, v < 0.1 ? 1 : 0, locale)} %`;
  const line = (part: "hands" | "face", { skin, fibres }: PartFigures) =>
    `${b(part)}: ${percent(skin)} → ${percent(fibres)}`;
  return (
    <svg
      viewBox={`0 0 ${BODY.width} ${BODY.height}`}
      role="img"
      aria-label={t("experiments.twopoint.view_body")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["skin", "fibres"] as const).map((by, i) => (
        <g key={by}>
          <text x={BODY.middles[i]} y={15} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
            {b(`by_${by}`)}
          </text>
          {discs((part) => parts[part][by]).map(({ part, x, y, r }) => (
            <circle
              key={`${part} ${x}`}
              cx={BODY.middles[i] + x}
              cy={BODY.trunk + y}
              r={r}
              fill={fill(part)}
              fillOpacity={part === "hands" || part === "face" ? 0.9 : 0.35}
              stroke="currentColor"
            />
          ))}
        </g>
      ))}
      {(["hands", "face"] as const).map((part, i) => (
        <g key={part}>
          <circle cx={96} cy={232 + 18 * i} r={5} fill={fill(part)} fillOpacity={0.9} stroke="currentColor" />
          <text x={108} y={236 + 18 * i} fontSize={12} className="fill-current">
            {line(part, parts[part])}
          </text>
        </g>
      ))}
    </svg>
  );
}
