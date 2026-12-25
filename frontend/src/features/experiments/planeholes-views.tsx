/**
 * The drawings of the holes' page: `SceneView`, `ReckonView`, `TrickView`.
 *
 * Apart from `planeholes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `planeholes-sections.tsx` the text below it. Every number drawn is the port's (`simulate/planeholes.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  areas,
  ARMOUR,
  BOXES,
  figures,
  fly,
  PARTS,
  SQFT_M2,
  WALD_SEEN,
  type Armour,
  type Fleet,
  type Hit,
  type Part,
  type Reckoned,
  type Tally,
} from "./simulate/planeholes";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the plane's axis, the height of its nose, and how long a foot is drawn. */
const SCENE = { width: 440, height: 340, axis: 220, nose: 34, foot: 16 };
/** Where a part's name stands, its number mirrored at the axis: so far from the axis, and at which height. */
const NAMES: Record<Part, { off: number; y: number; beside?: boolean }> = {
  engines: { off: 104, y: 75 },
  fuselage: { off: 28, y: 52, beside: true },
  fuel: { off: 52, y: 187 },
  rest: { off: 158, y: 187 },
};
const SEEN_HUE = 0;
const LOST_HUE = 3;

const px = (feet: number) => SCENE.axis + feet * SCENE.foot;
const py = (feet: number) => SCENE.nose + feet * SCENE.foot;

/** Holes per square metre on each part. */
export function perM2(seen: readonly number[]): number[] {
  const each = areas();
  return seen.map((n, i) => n / (each[i] * SQFT_M2));
}

/** Where Wald's 202 holes might be: he gives only how many on each part, so they are strewn there, always alike. */
export function waldHoles(): Hit[] {
  const strewn = fly({ planes: 1000, hits: 1, engines: 0, fuselage: 0, fuel: 0, rest: 0, armour: "none" }).flat();
  return WALD_SEEN.flatMap((n, part) => strewn.filter((hit) => hit.part === part).slice(0, n));
}

/** Any number of dots as one path: a line of no length with round ends each. */
function Dots({ hits, color, size }: { hits: readonly Hit[]; color: string; size: number }) {
  const path = hits.map(({ x, y }) => `M${px(x).toFixed(1)},${py(y).toFixed(1)}h0`).join("");
  return <path d={path} fill="none" stroke={color} strokeWidth={size} strokeLinecap="round" />;
}

function Plane({ armour }: { armour: Armour }) {
  return (
    <>
      {PARTS.flatMap((part) =>
        BOXES[part].map(([x, y, w, h]) => (
          <rect
            key={`${part} ${x}`}
            x={px(x)}
            y={py(y)}
            width={w * SCENE.foot}
            height={h * SCENE.foot}
            rx={3}
            className="fill-current"
            fillOpacity={part === "engines" ? 0.2 : 0.09}
            stroke="currentColor"
            strokeWidth={part === armour ? 4 : 1}
          />
        )),
      )}
    </>
  );
}

/** The parts' names on the left, how many holes are counted on each on the right. */
function Names({ seen }: { seen: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g className="fill-current" fontSize={12.5}>
      {PARTS.map((part, i) => {
        const { off, y, beside } = NAMES[part];
        return (
          <g key={part}>
            <text x={SCENE.axis - off} y={y} textAnchor={beside ? "end" : "middle"}>
              {t(`experiments.planeholes.parts.${part}`)}
            </text>
            <text x={SCENE.axis + off} y={y} textAnchor={beside ? "start" : "middle"} fontWeight={600}>
              {formatNumber(seen[i], 0, locale)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The plane from above, one drawing for the whole fleet: a dot for every hole on the planes that came back, at its place;
 * where the reader asks, the hits of the planes that did not; the armoured part with a thick edge.
 */
export function SceneView({
  count,
  holes,
  lost,
  armour,
}: {
  count: Pick<Tally, "sent" | "back" | "seen">;
  holes: readonly Hit[];
  /** The hits of the planes that did not come back, or null where they are not shown. */
  lost: readonly Hit[] | null;
  armour: Armour;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.planeholes.play.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const legend = [{ key: "seen_dot", color: hue(SEEN_HUE) }];
  if (lost) legend.push({ key: "lost_dot", color: hue(LOST_HUE) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.planeholes.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Plane armour={armour} />
      {lost && <Dots hits={lost} color={hue(LOST_HUE)} size={4} />}
      <Dots hits={holes} color={hue(SEEN_HUE)} size={4} />
      <Names seen={count.seen} />
      <g className="fill-current" fontSize={12.5}>
        <text x={10} y={20} fontWeight={600}>
          {p("back_of", { back: n(count.back), sent: n(count.sent) })}
        </text>
        {legend.map(({ key, color }, i) => (
          <g key={key}>
            <circle cx={14} cy={302 + 19 * i} r={4} fill={color} />
            <text x={24} y={306 + 19 * i}>
              {p(key)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Both charts' rows, one a part: its name and a line under it, the bar's track, the number at the right end. */
const ROWS = { width: 440, height: 214, top: 26, row: 44, left: 176, right: 376, bar: 16, end: 432, foot: 206 };

function Rows({
  label,
  lines,
  ends,
  children,
}: {
  label: string;
  lines: { under: string; value: string }[];
  ends: [string, string];
  /** What is drawn in a part's row, the top of its bar given. */
  children: (part: number, y: number) => ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PARTS.map((part, i) => {
        const y = ROWS.top + i * ROWS.row;
        return (
          <g key={part}>
            <g className="fill-current" fontSize={12.5}>
              <text x={8} y={y} fontWeight={600}>
                {t(`experiments.planeholes.parts.${part}`)}
              </text>
              <text x={8} y={y + 15} fontSize={11.5}>
                {lines[i].under}
              </text>
              <text x={ROWS.end} y={y + 5} textAnchor="end" fontWeight={600}>
                {lines[i].value}
              </text>
            </g>
            {children(i, y - ROWS.bar / 2)}
          </g>
        );
      })}
      <line x1={ROWS.left} y1={12} x2={ROWS.left} y2={ROWS.foot - 12} stroke="currentColor" />
      <g className="fill-current" fontSize={11}>
        <text x={ROWS.left} y={ROWS.foot} textAnchor="middle">
          {ends[0]}
        </text>
        <text x={ROWS.right} y={ROWS.foot} textAnchor="middle">
          {ends[1]}
        </text>
      </g>
    </svg>
  );
}

const share = (value: number) => Math.min(1, Math.max(0, value)) * (ROWS.right - ROWS.left);

/**
 * Wald's way back: for every part the chance that a hit there downs the plane, reckoned from the returned planes' holes
 * alone, as a bar (none below naught, which chance can bring about), and a line where the fleet's own chance is set.
 */
export function ReckonView({
  seen,
  found,
  fleet,
}: {
  seen: readonly number[];
  found: Reckoned | null;
  /** The fleet whose chances are known, or null for Wald's planes. */
  fleet: Fleet | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.planeholes.reckon.${key}`, o);
  const percent = (value: number) => `${formatNumber(100 * Math.max(0, value), 0, locale)} %`;
  const density = perM2(seen);
  const lines = PARTS.map((_, i) => ({
    under: w("holes", { count: formatNumber(seen[i], 0, locale), density: formatNumber(density[i], 0, locale) }),
    value: found ? percent(found.parts[i]) : "–",
  }));
  return (
    <Rows label={t("experiments.planeholes.view_reckon")} lines={lines} ends={["0", "100 %"]}>
      {(i, y) => {
        const set = fleet && fleet[PARTS[i]] * (PARTS[i] === fleet.armour ? ARMOUR : 1);
        const at = ROWS.left + share(set ?? 0);
        return (
          <>
            <rect x={ROWS.left} y={y} width={share(found?.parts[i] ?? 0)} height={ROWS.bar} fill={hue(LOST_HUE)} />
            {set !== null && (
              <line x1={at} y1={y - 5} x2={at} y2={y + ROWS.bar + 5} stroke="currentColor" strokeWidth={2.5} />
            )}
          </>
        );
      }}
    </Rows>
  );
}

/**
 * Why few holes mean danger: per square metre every part was hit alike (the frame, as long on each), and what is missing
 * from the filled bar went down. The means of `fleet`.
 */
export function TrickView({ fleet }: { fleet: Fleet }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { seen, seen_m2, all_m2 } = figures(fleet);
  const lines = seen.map((n, i) => ({
    under: t("experiments.planeholes.chart.holes", { count: formatNumber(n, 0, locale) }),
    value: formatNumber(seen_m2[i], 0, locale),
  }));
  return (
    <Rows
      label={t("experiments.planeholes.view_trick")}
      lines={lines}
      ends={["0", t("experiments.planeholes.chart.per_m2", { all: formatNumber(all_m2, 0, locale) })]}
    >
      {(i, y) => (
        <>
          <rect x={ROWS.left} y={y} width={share(seen_m2[i] / all_m2)} height={ROWS.bar} fill={hue(SEEN_HUE)} />
          <rect x={ROWS.left} y={y} width={share(1)} height={ROWS.bar} fill="none" stroke="currentColor" />
        </>
      )}
    </Rows>
  );
}
