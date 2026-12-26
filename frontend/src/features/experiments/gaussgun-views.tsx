/**
 * The drawings of the page of the magnet that shoots: `RowView`, `StagesChart`, `BlowView`.
 *
 * Apart from `gaussgun-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `gaussgun-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/gaussgun.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, RADIUS_M, WELL_MJ, type GaussgunFigures, type Setup } from "./simulate/gaussgun";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The ball that comes, the magnet, the ball that goes. */
const COMES_HUE = 0;
const MAGNET_HUE = 1;
const GOES_HUE = 2;

/** One moment of a shot: whether the blow has fallen; then the last ball's distance from the row, before it the first one's, in m;
 *  and the speed written over the ball that moves, none while none does. */
export interface Moment {
  struck: boolean;
  gap_m: number;
  speed_m_s: number | null;
}

/** The scene in its own units, a millimetre each: the row's middle, the balls' line, the rail, and the energy's naught and depth. */
const ROW = { width: 360, height: 218, x: 180, ball: 54, naught: 104, deep: 76, words: 211 } as const;
const R = 1000 * RADIUS_M;
const D = 2 * R;

/** The energy's height in the drawing, `gap` millimetres from a row that takes `wellMj` where the ball touches it. */
function depthAt(wellMj: number, touching: number, gap: number): number {
  return ROW.naught + (ROW.deep * wellMj * (touching / (touching + gap)) ** 6) / WELL_MJ[0];
}

/** One side's hollow: from where the ball touches the row (`at`) out to the drawing's edge, its depth written beside it. */
function Hollow({ at, side, wellMj, between }: { at: number; side: 1 | -1; wellMj: number; between: number }) {
  const locale = useLocale();
  const touching = D * (between + 1);
  const long = side > 0 ? ROW.width - at : at;
  const path = Array.from({ length: Math.floor(long) + 1 }, (_, gap) => {
    return `${(at + side * gap).toFixed(1)},${depthAt(wellMj, touching, gap).toFixed(2)}`;
  }).join(" ");
  const bottom = depthAt(wellMj, touching, 0);
  return (
    <g>
      <line
        x1={at}
        y1={ROW.ball + R + 5}
        x2={at}
        y2={bottom}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="2 4"
      />
      <polyline points={path} fill="none" stroke="currentColor" strokeWidth={2} />
      <text
        x={at + side * 11}
        y={Math.max(ROW.naught + 22, bottom + 4)}
        fontSize={13}
        textAnchor={side > 0 ? "start" : "end"}
        className="fill-current"
      >
        {/* Far off the well is a hair below naught, which would read −0.0. */}
        {`${formatNumber(wellMj >= 0.05 ? -wellMj : 0, 1, locale)}${NBSP}mJ`}
      </text>
    </g>
  );
}

/**
 * The rail from the side, a millimetre a unit, and under it the energy a ball has in the magnet's field: the first ball falls into
 * the hollow at the left, the last one climbs out of that at the right.
 */
export function RowView({ setup, shown, moment }: { setup: Setup; shown: GaussgunFigures; moment: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { front, behind, middle } = setup;
  const count = front + behind + 1;
  const first = ROW.x - ((count - 1) * D) / 2;
  const [left, right] = [first - D, first + (count - 1) * D];
  const gap = 1000 * moment.gap_m;
  const comes = moment.struck ? 0 : gap;
  const goes = moment.struck ? gap : 0;
  const moving = moment.struck ? right + goes : left - comes;
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${ROW.height}`}
      role="img"
      aria-label={t("experiments.gaussgun.view_row")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Hollow at={left} side={-1} wellMj={shown.pulled_mj} between={front} />
      <Hollow at={right} side={1} wellMj={shown.leave_mj} between={behind - 1} />
      <rect x={0} y={ROW.ball + R} width={ROW.width} height={4} className="fill-current" fillOpacity={0.45} />
      {Array.from({ length: count - 1 }, (_, k) => {
        const magnet = k === front && middle === "magnet";
        return (
          <circle
            key={k}
            data-testid={magnet ? "magnet" : "steel"}
            cx={first + k * D}
            cy={ROW.ball}
            r={R - 0.5}
            fill={magnet ? hue(MAGNET_HUE) : "currentColor"}
            fillOpacity={magnet ? 1 : 0.35}
            stroke="currentColor"
          />
        );
      })}
      <g stroke="currentColor">
        <circle data-testid="comes" cx={left - comes} cy={ROW.ball} r={R - 0.5} fill={hue(COMES_HUE)} />
        <circle data-testid="goes" cx={right + goes} cy={ROW.ball} r={R - 0.5} fill={hue(GOES_HUE)} />
        <circle cx={left - comes} cy={depthAt(shown.pulled_mj, D * (front + 1), comes)} r={4.5} fill={hue(COMES_HUE)} />
        <circle cx={right + goes} cy={depthAt(shown.leave_mj, D * behind, goes)} r={4.5} fill={hue(GOES_HUE)} />
      </g>
      {moment.speed_m_s !== null && (
        <text
          x={Math.min(ROW.width - 34, Math.max(34, moving))}
          y={ROW.ball - R - 12}
          fontSize={14}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(moment.speed_m_s, 2, locale)}${NBSP}m/s`}
        </text>
      )}
      <text x={8} y={ROW.words} fontSize={12} className="fill-current">
        {t("experiments.gaussgun.scene.energy")}
      </text>
    </svg>
  );
}

const BARS = { width: 340, height: 180, left: 12, step: 32, wide: 20, base: 152, top: 44 } as const;

/** The speed after one, two … ten such rows, each fed with the ball of the one before. */
export function StagesChart({ shown }: { shown: GaussgunFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const speeds = shown.stages_m_s;
  const most = Math.max(...speeds);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.gaussgun.view_stages")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={12} className="fill-current">
        {t("experiments.gaussgun.stages.speed")}
      </text>
      {speeds.map((speed, k) => {
        const x = BARS.left + k * BARS.step;
        const high = most > 0 ? ((BARS.base - BARS.top) * speed) / most : 0;
        return (
          <g key={k}>
            <rect x={x} y={BARS.base - high} width={BARS.wide} height={high} fill={hue(GOES_HUE)} />
            <text
              x={x + BARS.wide / 2}
              y={BARS.base - high - 5}
              fontSize={11}
              textAnchor="middle"
              className="fill-current"
            >
              {formatNumber(speed, 2, locale)}
            </text>
            <text x={x + BARS.wide / 2} y={BARS.base + 16} fontSize={12} textAnchor="middle" className="fill-current">
              {k + 1}
            </text>
          </g>
        );
      })}
      <line x1={8} y1={BARS.base} x2={BARS.width - 8} y2={BARS.base} stroke="currentColor" />
    </svg>
  );
}

const BLOW = { width: 340, height: 212, left: 10, long: 250, high: 14 } as const;

/** What reaches the last ball against what it costs to break away: for the row as loaded, and for a second ball sent after the first. */
export function BlowView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.gaussgun.blow.${key}`);
  const shots = [
    { key: "first", shown: figures(start), y: 18 },
    { key: "second", shown: figures({ ...start, front: start.front + 1, behind: start.behind - 1 }), y: 122 },
  ];
  const most = Math.max(...shots.flatMap(({ shown }) => [shown.passed_mj, shown.leave_mj]));
  return (
    <svg
      viewBox={`0 0 ${BLOW.width} ${BLOW.height}`}
      role="img"
      aria-label={t("experiments.gaussgun.view_blow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shots.map(({ key, shown, y }) => (
        <g key={key} className="fill-current">
          <text x={BLOW.left} y={y} fontSize={13} fontWeight={600}>
            {w(key)}
          </text>
          {(["passed", "leave"] as const).map((part, k) => {
            const energy = part === "passed" ? shown.passed_mj : shown.leave_mj;
            const long = (BLOW.long * energy) / most;
            const top = y + 23 + 34 * k;
            return (
              <g key={part}>
                <text x={BLOW.left} y={top - 4} fontSize={12}>
                  {w(part)}
                </text>
                <rect
                  x={BLOW.left}
                  y={top}
                  width={long}
                  height={BLOW.high}
                  fill={hue(part === "passed" ? GOES_HUE : MAGNET_HUE)}
                />
                <text x={BLOW.left + long + 6} y={top + 12} fontSize={13}>
                  {`${formatNumber(energy, 1, locale)}${NBSP}mJ`}
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
