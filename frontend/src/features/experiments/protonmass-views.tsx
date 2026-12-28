/**
 * The drawings of the page on where mass comes from: `ScalesView` and `PartsChart`.
 *
 * Apart from `protonmass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `protonmass-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/protonmass.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PARTS_PCT, figures, type Setup, type Thing } from "./simulate/protonmass";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A mass with two or three digits: grams below a kilogram. */
export function massText(kg: number, locale: string): string {
  if (kg < 1) return `${formatNumber(1000 * kg, kg < 0.01 ? 1 : 0, locale)}${NBSP}g`;
  return `${formatNumber(kg, kg < 10 ? 2 : 1, locale)}${NBSP}kg`;
}

/** The scales in the drawing's own units: the platform with the thing on it at the left, the mass as a column at the right. */
const VIEW = { width: 360, height: 244, middle: 114, platform: 172 } as const;
const COLUMN = { left: 252, width: 84, base: 226, whole: 160 } as const;

const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** A handful of each thing's atoms in about the ratio they are there, and of a dozen nucleons how many are protons. */
const SAMPLES: Record<Thing, { atoms: string; protons: number }> = {
  body: { atoms: "H O H C H O H H C H O H", protons: 7 },
  water: { atoms: "H O H H O H H O H H O H", protons: 7 },
  iron: { atoms: Array(12).fill("Fe").join(" "), protons: 6 },
  gold: { atoms: Array(12).fill("Au").join(" "), protons: 5 },
};
const NUCLEONS = 12;

/** The thing in one piece, standing on the platform. */
function Whole({ thing }: { thing: Thing }) {
  const shapes: Record<Thing, string> = {
    body: "M114,64 v52 M114,116 l-16,54 M114,116 l16,54 M114,76 l-26,30 M114,76 l26,30",
    water: "M84,84 l8,86 h44 l8,-86 M87,104 h54",
    iron: "M66,134 v28 M78,126 v43 M78,148 h72 M150,126 v43 M162,134 v28",
    gold: "M64,170 l14,-34 h72 l14,34 Z M78,136 l10,-10 h72 l-10,10 M160,126 l16,30 l-12,14",
  };
  return (
    <g data-testid="whole">
      <path d={shapes[thing]} {...LINE} strokeWidth={thing === "body" || thing === "iron" ? 7 : 2.5} />
      {thing === "body" && <circle cx={VIEW.middle} cy={46} r={14} fill="currentColor" />}
    </g>
  );
}

interface Ball {
  name: string;
  r: number;
  fill: string;
}

/** Where `count` balls lie, heaped on the platform: `wide` in the lowest row and one fewer in each above it. */
function heaped(count: number, wide: number, r: number): { x: number; y: number }[] {
  const step = 2 * r + 1;
  const rows = Array.from({ length: wide }, (_, row) => wide - row);
  return rows
    .flatMap((many, row) =>
      Array.from({ length: many }, (_, place) => ({
        x: VIEW.middle + (place - (many - 1) / 2) * step,
        y: VIEW.platform - r - 1 - row * step * 0.87,
      })),
    )
    .slice(0, count);
}

function Heap({ balls, wide, r }: { balls: Ball[]; wide: number; r: number }) {
  return (
    <g>
      {heaped(balls.length, wide, r).map(({ x, y }, k) => (
        <g key={k} data-testid="ball">
          <circle cx={x} cy={y} r={balls[k].r} fill={balls[k].fill} fillOpacity={0.35} stroke="var(--text-primary)" />
          <text x={x} y={y + 4} fontSize={11} textAnchor="middle" fill="var(--text-primary)">
            {balls[k].name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The same balls well mixed: every seventh in turn, which meets each once as long as their number is no multiple of seven. */
function mixed(balls: Ball[]): Ball[] {
  const step = balls.length % 7 === 0 ? 5 : 7;
  return balls.map((_, k) => balls[(k * step) % balls.length]);
}

function useBalls({ thing, stage }: Setup): { balls: Ball[]; wide: number; r: number } {
  const hue = useChartHue();
  const { atoms, protons } = SAMPLES[thing];
  const some = (count: number, ball: Ball): Ball[] => Array.from({ length: count }, () => ball);
  if (stage === "atoms") {
    return {
      balls: atoms.split(" ").map((name) => ({ name, r: name === "H" ? 11 : 15, fill: "var(--text-muted)" })),
      wide: 5,
      r: 15,
    };
  }
  const electrons = some(protons, { name: "e", r: 6, fill: "var(--text-muted)" });
  if (stage === "nucleons") {
    const heavy = [
      ...some(protons, { name: "p", r: 10, fill: hue(0) }),
      ...some(NUCLEONS - protons, { name: "n", r: 10, fill: hue(1) }),
    ];
    return { balls: mixed([...heavy, ...electrons]), wide: 7, r: 10 };
  }
  const quarks = [
    ...some(NUCLEONS + protons, { name: "u", r: 6, fill: hue(2) }),
    ...some(2 * NUCLEONS - protons, { name: "d", r: 6, fill: hue(3) }),
  ];
  return { balls: mixed([...quarks, ...electrons]), wide: 11, r: 6.5 };
}

/** The platform scales with their reading. */
function Scales({ reading }: { reading: string }) {
  return (
    <g>
      <path d={`M20,${VIEW.platform + 2} H208`} {...LINE} strokeWidth={4} />
      <path d={`M40,${VIEW.platform + 4} L30,226 H198 L188,${VIEW.platform + 4}`} {...LINE} />
      <text
        x={VIEW.middle}
        y={209}
        fontSize={22}
        fontWeight={600}
        textAnchor="middle"
        fill="var(--text-primary)"
        data-testid="reading"
      >
        {reading}
      </text>
    </g>
  );
}

/** The mass as a column beside the thing's own, which stays as a dashed outline. */
function Column({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.protonmass.scene.${key}`, values);
  const shown = figures(setup);
  const height = (COLUMN.whole * shown.shown_kg) / setup.mass_kg;
  const middle = COLUMN.left + COLUMN.width / 2;
  const words = { textAnchor: "middle", fontSize: 13 } as const;
  return (
    <g>
      <text x={middle} y={24} {...words} className="fill-current">
        {s("before", { mass: massText(setup.mass_kg, locale) })}
      </text>
      <rect
        data-testid="mass"
        x={COLUMN.left}
        y={COLUMN.base - height}
        width={COLUMN.width}
        height={height}
        fill={hue(0)}
        fillOpacity={0.7}
      />
      <rect
        x={COLUMN.left}
        y={COLUMN.base - COLUMN.whole}
        width={COLUMN.width}
        height={COLUMN.whole}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      {setup.stage === "nucleons" && (
        <text x={middle} y={46} {...words} fontWeight={600} fill="var(--text-primary)">
          {`+${massText(shown.gained_kg, locale)}`}
        </text>
      )}
      {setup.stage === "quarks" && (
        <g fontWeight={600}>
          <text x={middle} y={138} {...words} fill="var(--text-primary)">
            {s("missing")}
          </text>
          <text x={middle} y={156} {...words} fill="var(--text-primary)">
            {massText(shown.missing_kg, locale)}
          </text>
        </g>
      )}
    </g>
  );
}

/** The thing on the scales, whole or as a heap of its parts, and its mass beside what it was. */
export function ScalesView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const heap = useBalls(setup);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.protonmass.view_scales")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {setup.stage === "whole" ? <Whole thing={setup.thing} /> : <Heap {...heap} />}
      <Scales reading={massText(figures(setup).shown_kg, locale)} />
      <Column setup={setup} />
    </svg>
  );
}

/** The chart in its own units: four rows, a name over each bar; the bars' end at `most` per cent. */
const CHART = { width: 360, height: 206, left: 16, right: 344, top: 24, row: 47, most: 45 } as const;
const PARTS = ["quark_mass", "motion", "field", "anomaly"] as const;

/** The proton's mass by its parts, as a lattice calculation has it, each with its uncertainty and as a part of the thing's mass. */
export function PartsChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.protonmass.chart.${key}`, values);
  const long = (pct: number) => (pct / CHART.most) * (CHART.right - CHART.left);
  const shown = figures(setup);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.protonmass.view_parts")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PARTS.map((part, k) => {
        const y = CHART.top + k * CHART.row;
        const [pct, off] = [PARTS_PCT[k], (100 * shown.parts_error_kg[k]) / setup.mass_kg];
        const [from, to] = [CHART.left + long(pct - off), CHART.left + long(pct + off)];
        return (
          <g key={part}>
            <text x={CHART.left} y={y} fontSize={13} className="fill-current">
              {c(part)}
            </text>
            <text x={CHART.right} y={y} fontSize={13} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
              {c("share", { pct: formatNumber(pct, 0, locale), mass: massText(shown.parts_kg[k], locale) })}
            </text>
            <rect x={CHART.left} y={y + 7} width={long(pct)} height={14} fill={hue(k)} fillOpacity={0.7} />
            <path
              d={`M${from.toFixed(2)},${y + 14} H${to.toFixed(2)} M${from.toFixed(2)},${y + 9} v10 M${to.toFixed(2)},${y + 9} v10`}
              stroke="var(--text-primary)"
              strokeWidth={1.5}
              fill="none"
            />
          </g>
        );
      })}
    </svg>
  );
}
