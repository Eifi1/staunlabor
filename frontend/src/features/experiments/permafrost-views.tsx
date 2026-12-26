/**
 * The drawings of the page of the ground that never thaws: `GroundView`, `YearChart`, `SnowChart`.
 *
 * Apart from `permafrost-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `permafrost-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/permafrost.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { day, figures, THROUGH, YEAR_D, type Day, type PermafrostFigures, type Setup } from "./simulate/permafrost";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const MARK_HUE = 1;
/** The ground's own colours, the same by day and by night: thawed soil, soil frozen for the winter, soil frozen all year; snow. */
const THAWED = "#7a5230";
const FROZEN = "#a9d0ea";
const FOR_GOOD = "#6fa8d6";
const SNOW = "#f3f8fc";
const ON_THAWED = "#ffffff";
const ON_FROZEN = "#12293b";

/** A day of the year as a date; the year's own last instant still belongs to 31 December. */
export function dateOf(at: number, locale: string): string {
  const date = Date.UTC(2001, 0, 1 + Math.min(YEAR_D - 1, Math.floor(at)));
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(date);
}

type Kind = "thawed" | "frozen" | "for_good" | "never";
interface Band {
  from: number;
  to: number;
  kind: Kind;
}

const FILL: Record<Kind, string> = { thawed: THAWED, frozen: FROZEN, for_good: FOR_GOOD, never: THAWED };

/** What lies under the meadow from the top down to `bottom` metres: this season's layer, last season's still under it, and the rest. */
function bandsOf(now: Day, shown: PermafrostFigures, bottom: number): Band[] {
  const { front_m, thawing } = now;
  const { layer_m, for_good } = shown;
  const bands: Band[] = [
    { from: 0, to: front_m, kind: thawing ? "thawed" : "frozen" },
    { from: front_m, to: layer_m, kind: thawing ? "frozen" : "thawed" },
    { from: layer_m, to: bottom, kind: for_good ? "for_good" : "never" },
  ];
  return bands.filter(({ from, to }) => to > from);
}

/** How many metres the drawings show, by how deep the ground thaws and freezes. */
const bottomOf = (shown: PermafrostFigures) => (shown.layer_m > 1.8 ? 4 : 2);

/** The section in its own units: at the left the top metres, at the right the first kilometre. */
const GROUND = {
  width: 360,
  height: 262,
  left: 44,
  right: 214,
  top: 78,
  base: 230,
  bar: 272,
  wide: 26,
  km: 1000,
} as const;
const BLADES = [54, 71, 88, 105, 122, 139, 156, 173, 190, 205] as const;
const DEPTHS = [0, 500, 1000] as const;

/** The metres at the left, a line and its number for each. */
function Metres({ bottom, x, y }: { bottom: number; x: number; y: (metres: number) => number }) {
  return (
    <g fontSize={12} className="fill-current">
      {[0, bottom / 2, bottom].map((metres) => (
        <g key={metres}>
          <line x1={x - 4} y1={y(metres)} x2={x} y2={y(metres)} stroke="currentColor" strokeWidth={1.2} />
          <text x={x - 7} y={y(metres) + 4} textAnchor="end">
            {`${metres}${NBSP}m`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Grass while it thaws, snow while it freezes: the thicker, the less of the cold it lets through. */
function Cover({ thawing, through }: { thawing: boolean; through: number }) {
  const { left, right, top } = GROUND;
  const thick = 24 * (1 - through);
  if (!thawing) {
    if (thick < 0.5) return null;
    return (
      <rect
        data-testid="snow"
        x={left}
        y={top - thick}
        width={right - left}
        height={thick}
        fill={SNOW}
        stroke="currentColor"
        strokeWidth={0.8}
      />
    );
  }
  return (
    <path
      data-testid="grass"
      d={BLADES.map(
        (x) => `M${x - 3},${top - 8} L${x},${top} L${x + 1},${top - 11} M${x},${top} L${x + 5},${top - 7}`,
      ).join(" ")}
      fill="none"
      stroke="#4c9a4a"
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  );
}

/**
 * A meadow cut open on one day: at the left its top metres, thawed brown and frozen blue, at the right the same ground down to a
 * kilometre with the part that stays frozen.
 */
export function GroundView({ setup, shown, at }: { setup: Setup; shown: PermafrostFigures; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, left, right, top, base, bar, wide, km } = GROUND;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.permafrost.scene.${key}`, values);
  const now = day(setup, at);
  const bottom = bottomOf(shown);
  const y = (metres: number) => top + (metres / bottom) * (base - top);
  const deep = (metres: number) => top + (metres / km) * (base - top);
  const middle = (left + right) / 2;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.permafrost.view_ground")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <text x={8} y={20}>
          {dateOf(at, locale)}
        </text>
        <text x={8} y={38}>
          {s("air", { air: formatNumber(now.air_c, 1, locale) })}
        </text>
      </g>
      <Cover thawing={now.thawing} through={setup.through} />
      {bandsOf(now, shown, bottom).map(({ from, to, kind }) => (
        <g key={kind}>
          <rect
            data-testid={kind}
            x={left}
            y={y(from)}
            width={right - left}
            height={y(to) - y(from)}
            fill={FILL[kind]}
          />
          {y(to) - y(from) >= 18 && (
            <text
              x={middle}
              y={(y(from) + y(to)) / 2 + 4}
              fontSize={12}
              textAnchor="middle"
              fill={FILL[kind] === THAWED ? ON_THAWED : ON_FROZEN}
            >
              {s(kind)}
            </text>
          )}
        </g>
      ))}
      <rect
        x={left}
        y={top}
        width={right - left}
        height={base - top}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <Metres bottom={bottom} x={left} y={y} />
      {shown.layer_m > 0 && (
        <g>
          <line
            x1={left}
            y1={y(shown.layer_m)}
            x2={right + 5}
            y2={y(shown.layer_m)}
            stroke="currentColor"
            strokeWidth={1.2}
            strokeDasharray="4 3"
          />
          <text x={right + 8} y={y(shown.layer_m) + 4} fontSize={12} className="fill-current">
            {`${formatNumber(shown.layer_m, 2, locale)}${NBSP}m`}
          </text>
        </g>
      )}
      <rect x={bar} y={top} width={wide} height={base - top} fill={THAWED} />
      {shown.base_m !== null && (
        <rect data-testid="deep" x={bar} y={top} width={wide} height={deep(shown.base_m) - top} fill={FOR_GOOD} />
      )}
      <rect x={bar} y={top} width={wide} height={base - top} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <g fontSize={12} className="fill-current">
        {DEPTHS.map((metres) => (
          <text key={metres} x={bar + wide + 5} y={deep(metres) + 4}>
            {`${formatNumber(metres, 0, locale)}${NBSP}m`}
          </text>
        ))}
        <text x={width - 8} y={base + 22} textAnchor="end">
          {shown.base_m === null
            ? s("no_frost")
            : s("frost_to", { base: formatNumber(shown.base_m, shown.base_m < 10 ? 1 : 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

const YEAR = { width: 360, height: 206, left: 44, right: 346, top: 32, base: 176 } as const;
/** The chart's columns, five days each. */
const COLUMN_D = 5;
const COLUMNS = Array.from({ length: YEAR_D / COLUMN_D }, (_, k) => k * COLUMN_D);
const MONTHS = [0, 2, 4, 6, 8, 10] as const;

/** The whole year under the meadow, from January to December: brown where the ground is thawed, blue where it is frozen; the line is
 *  the day drawn above. */
export function YearChart({ setup, shown, at }: { setup: Setup; shown: PermafrostFigures; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = YEAR;
  const bottom = bottomOf(shown);
  const x = (days: number) => left + (days / YEAR_D) * (right - left);
  const y = (metres: number) => top + (metres / bottom) * (base - top);
  const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  return (
    <svg
      viewBox={`0 0 ${YEAR.width} ${YEAR.height}`}
      role="img"
      aria-label={t("experiments.permafrost.view_year")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={12} className="fill-current">
        {t("experiments.permafrost.year.depth")}
      </text>
      <rect x={left} y={top} width={right - left} height={base - top} fill={shown.for_good ? FOR_GOOD : THAWED} />
      {COLUMNS.flatMap((from) =>
        bandsOf(day(setup, from + COLUMN_D / 2), shown, bottom)
          .filter(({ to }) => to < bottom)
          .map((band) => (
            <rect
              key={`${from}-${band.kind}`}
              x={x(from)}
              y={y(band.from)}
              // A little over the next column, or the background shows through between them.
              width={Math.min(right, x(from + COLUMN_D) + 0.4) - x(from)}
              height={y(band.to) - y(band.from)}
              fill={FILL[band.kind]}
            />
          )),
      )}
      <rect
        x={left}
        y={top}
        width={right - left}
        height={base - top}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <Metres bottom={bottom} x={left} y={y} />
      <line
        data-testid="today"
        x1={x(at)}
        y1={top - 5}
        x2={x(at)}
        y2={base + 4}
        stroke={hue(MARK_HUE)}
        strokeWidth={3}
      />
      <g fontSize={12} className="fill-current">
        {MONTHS.map((m) => (
          <text key={m} x={x(((m + 0.5) * YEAR_D) / 12)} y={base + 20} textAnchor="middle">
            {month.format(Date.UTC(2001, m, 15))}
          </text>
        ))}
      </g>
    </svg>
  );
}

const SNOWS = { width: 360, height: 250, left: 56, right: 346, top: 32, base: 196, deep: 400 } as const;
const SHARES = [0, 25, 50, 75, 100] as const;
const LEVELS = [0, 200, 400] as const;
/** The shares of the cold at which the curve is worked out, half a percent apart. */
const HALF_PERCENT = Array.from({ length: 191 }, (_, k) => THROUGH[0] + k / 200).filter((share) => share <= THROUGH[1]);

/** How far down the ground stays frozen in the page's first climate, by how much of the winter's cold the snow lets through. */
export function SnowChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, deep } = SNOWS;
  const c = (key: string) => t(`experiments.permafrost.snow.${key}`);
  const x = (share: number) => left + share * (right - left);
  const y = (metres: number) => top + (Math.min(metres, deep) / deep) * (base - top);
  const least = figures(start).least_through ?? 1;
  const points = HALF_PERCENT.flatMap((through) => {
    const { base_m } = figures({ ...start, through });
    return base_m === null ? [] : [`${x(through).toFixed(1)},${y(base_m).toFixed(1)}`];
  });
  return (
    <svg
      viewBox={`0 0 ${SNOWS.width} ${SNOWS.height}`}
      role="img"
      aria-label={t("experiments.permafrost.view_snow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={right - left} height={base - top} fill={THAWED} />
      <polygon points={`${x(least).toFixed(1)},${top} ${points.join(" ")} ${right},${top}`} fill={FOR_GOOD} />
      <line x1={x(least)} y1={top - 6} x2={x(least)} y2={base} stroke={hue(MARK_HUE)} strokeWidth={2.5} />
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <g fontSize={12}>
        <text x={x(0.74)} y={y(60)} textAnchor="middle" fill={ON_FROZEN}>
          {c("frozen")}
        </text>
        <text x={x(0.42)} y={y(330)} textAnchor="middle" fill={ON_THAWED}>
          {c("thawed")}
        </text>
      </g>
      <g fontSize={12} className="fill-current">
        <text x={8} y={18}>
          {c("depth")}
        </text>
        {LEVELS.map((metres) => (
          <text key={metres} x={left - 6} y={y(metres) + 4} textAnchor="end">
            {`${metres}${NBSP}m`}
          </text>
        ))}
        {SHARES.map((pct) => (
          <text key={pct} x={x(pct / 100)} y={base + 18} textAnchor="middle">
            {pct}
          </text>
        ))}
        <text x={right} y={base + 40} textAnchor="end">
          {c("share")}
        </text>
        <text x={x(least) + 6} y={top - 5}>
          {`${formatNumber(100 * least, 0, locale)}${NBSP}%`}
        </text>
      </g>
    </svg>
  );
}
