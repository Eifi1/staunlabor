/**
 * The charts of seeing sharply: `ReachView` (what the reader's eye sees sharply at
 * every age) and `CompanyView` (four eyes' windows and the reader's, side by side).
 * Both count distance in dioptres, one over the metres, where a lens's work is a
 * length. Every number is the port's (`simulate/eye.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import { BOOK_HUE, MOUNTAIN_HUE } from "./eye-views";
import { distance } from "./eye-words";
import { COMPANY, SHARP_D, windowD, type Eye } from "./simulate/eye";
import { STAGE, VIEW_FRAME } from "./stage";

/** Distances worth a tick, m; far is naught dioptres, a metre too close to it to be told apart. */
const TICKS_M = [0.5, 0.25, 0.15, 0.1, 0.07];
/** The charts' end, a little nearer than the nearest book. */
const MOST = 14.6;

/** Whether a window holds anything the charts show: not wholly beyond far, nor nearer than their end. */
const within = ([far, near]: [number, number]) => near >= -SHARP_D && far <= MOST;

const REACH = { width: 340, height: 214, left: 42, right: 328, top: 18, foot: 178 } as const;
const AGES = [10, 20, 30, 40, 50, 60, 70, 80];

/**
 * The strip of distances seen sharply over the age, through the glass the eye
 * wears; the reader's age as a line, what is looked at as the point on it.
 */
export function ReachView({ eye }: { eye: Eye }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const box = REACH;
  const c = (key: string) => t(`experiments.eye.reach.${key}`);
  const x = (age: number) => box.left + ((age - 10) / 70) * (box.right - box.left);
  const y = (d: number) => box.foot - (Math.min(MOST, Math.max(0, d)) / MOST) * (box.foot - box.top);
  const ages = Array.from({ length: 71 }, (_, i) => 10 + i).filter((age) => within(windowD({ ...eye, age })));
  const windows = ages.map((age) => windowD({ ...eye, age }));
  const strip = [
    ...windows.map(([, near], i) => `${x(ages[i]).toFixed(1)},${y(near).toFixed(1)}`),
    ...windows.map(([far], i) => `${x(ages[i]).toFixed(1)},${y(far).toFixed(1)}`).reverse(),
  ].join(" ");
  return (
    <svg
      viewBox={`0 0 ${box.width} ${box.height}`}
      role="img"
      aria-label={t("experiments.eye.view_reach")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={strip} fill={hue(2)} fillOpacity={0.3} stroke={hue(2)} strokeWidth={1.4} />
      <g className="fill-current" fontSize={9}>
        <line x1={box.left} y1={box.foot} x2={box.right} y2={box.foot} stroke="currentColor" />
        <line x1={box.left} y1={box.top} x2={box.left} y2={box.foot} stroke="currentColor" />
        <text x={box.left - 4} y={box.foot + 1} textAnchor="end">
          {c("far")}
        </text>
        {TICKS_M.map((m) => (
          <text key={m} x={box.left - 4} y={y(1 / m) + 3} textAnchor="end">
            {distance(m, locale)}
          </text>
        ))}
        {AGES.map((age) => (
          <text key={age} x={x(age)} y={box.foot + 14} textAnchor="middle">
            {age}
          </text>
        ))}
        <text x={box.right} y={box.height - 6} textAnchor="end">
          {c("axis_age")}
        </text>
        <text x={4} y={11}>
          {c("axis_distance")}
        </text>
      </g>
      <line x1={x(eye.age)} x2={x(eye.age)} y1={box.top} y2={box.foot} stroke="currentColor" strokeOpacity={0.5} />
      <circle cx={x(eye.age)} cy={y(1 / eye.book_m)} r={4.5} fill={hue(BOOK_HUE)} stroke="currentColor" />
      <circle cx={x(eye.age)} cy={y(0)} r={4.5} fill={hue(MOUNTAIN_HUE)} stroke="currentColor" />
    </svg>
  );
}

const ROW = 28;
const COMPANY_BOX = { width: 340, left: 10, right: 332, top: 16 } as const;
/** How far beyond far the chart goes, dioptres: a long-sighted eye's spare. */
const LEAST = -4;

/**
 * Four eyes of thirty and the reader's, each a bar from the farthest to the
 * nearest it sees sharply. Left of the line lies beyond far: an eye may be ready
 * for it, but nothing is there.
 */
export function CompanyView({ eye }: { eye: Eye }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const box = COMPANY_BOX;
  const c = (key: string) => t(`experiments.eye.company.${key}`);
  const x = (d: number) =>
    box.left + ((Math.min(MOST, Math.max(LEAST, d)) - LEAST) / (MOST - LEAST)) * (box.right - box.left);
  const rows = [...Object.entries(COMPANY), ["yours", eye] as const];
  const foot = box.top + rows.length * ROW;
  // Held close, the book stands at the right edge, and its name to the left of it.
  const late = 1 / eye.book_m > 11;
  return (
    <svg
      viewBox={`0 0 ${box.width} ${foot + 20}`}
      role="img"
      aria-label={t("experiments.eye.view_company")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={0} width={x(0)} height={foot} fill="currentColor" fillOpacity={0.1} />
      <g className="fill-current" fontSize={9}>
        <text x={x(0) - 4} y={11} textAnchor="end">
          {t("experiments.eye.section.mountain")}
        </text>
        <text x={x(1 / eye.book_m) + (late ? -4 : 4)} y={11} textAnchor={late ? "end" : "start"}>
          {t("experiments.eye.section.book")}
        </text>
        <text x={x(0)} y={foot + 13} textAnchor="middle">
          {t("experiments.eye.reach.far")}
        </text>
        {TICKS_M.map((m) => (
          <text key={m} x={x(1 / m)} y={foot + 13} textAnchor="middle">
            {distance(m, locale)}
          </text>
        ))}
      </g>
      {rows.map(([name, one], i) => {
        const [far, near] = windowD(one);
        const y = box.top + i * ROW;
        return (
          <g key={name}>
            <text x={box.left} y={y + 8} fontSize={10} className="fill-current">
              {c(name)}
            </text>
            {within([far, near]) && (
              <rect
                x={x(far)}
                y={y + 12}
                width={Math.max(1.5, x(near) - x(far))}
                height={10}
                rx={2}
                fill={hue(2)}
                fillOpacity={name === "yours" ? 0.95 : 0.55}
              />
            )}
            {/* The two things looked at, only beside the bar, so that no line runs through a name. */}
            <line x1={x(0)} x2={x(0)} y1={y + 10} y2={y + 24} stroke={hue(MOUNTAIN_HUE)} strokeWidth={2.4} />
            <line
              x1={x(1 / eye.book_m)}
              x2={x(1 / eye.book_m)}
              y1={y + 10}
              y2={y + 24}
              stroke={hue(BOOK_HUE)}
              strokeWidth={2.4}
            />
          </g>
        );
      })}
    </svg>
  );
}
