/**
 * The drawings of the dot that runs on: `SceneView` (the dark picture the dot crosses and the reader points in),
 * `TriesView` (how far ahead he pointed, by speed), `PlacesView` (where the dot went out and where it is placed, close
 * up), `ShiftChart` (the shift over the speed: the laboratory, the rule, the reader) and `LeadView` (the shifts as times).
 *
 * Apart from `overshootdot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `overshootdot-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/overshootdot.ts`).
 */

import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  RUN_SPEEDS,
  laboratory,
  widthDeg,
  type OvershootdotFigures,
  type Setup,
  type Tally,
} from "./simulate/overshootdot";
import { STAGE, VIEW_FRAME } from "./stage";

/** One speed's pointings and their mean. */
export interface BySpeed extends Tally {
  speed_pct_s: number;
  shifts: number[];
}

const LAB_HUE = 0;
const RULE_HUE = 1;
const OWN_HUE = 2;

/** The dark room, in its own colours in light and dark. */
const ROOM = { ground: "#0e131b", dot: "#ffe39a", ring: "#9fb0c6", cross: "#ff9f7a", lab: "#9fd3ff" };
const SCENE = { width: 380, height: 150, middle: 75, dot: 6, arm: 9 };

/** A cross, its middle at `x`, `y`. */
const crossPath = (x: number, y: number, arm: number) => `M${x - arm},${y} h${2 * arm} M${x},${y - arm} v${2 * arm}`;
/** A diamond round `x`, `y`. */
const diamond = (x: number, y: number, r: number) => `M${x},${y - r} l${r},${r} l${-r},${r} l${-r},${-r} z`;

/** The picture the dot crosses. With `onPoint` a click or a tap says where it went out, percent from the left. */
export function SceneView({
  dot,
  cross,
  gone = null,
  onPoint,
}: {
  dot: number | null;
  cross: number | null;
  /** Where the dot went out, only in the overview's card. */
  gone?: number | null;
  onPoint?: (pct: number) => void;
}) {
  const { t } = useTranslation();
  const x = (pct: number) => (SCENE.width * pct) / 100;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.overshootdot.view.scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} touch-manipulation ${onPoint ? "cursor-crosshair" : ""}`}
      onClick={(event) => {
        const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
        if (at && onPoint) onPoint(Math.min(100, Math.max(0, (100 * at[0]) / SCENE.width)));
      }}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={ROOM.ground} />
      {gone !== null && (
        <circle cx={x(gone)} cy={SCENE.middle} r={SCENE.dot} fill="none" stroke={ROOM.ring} strokeWidth={1.6} />
      )}
      {dot !== null && <circle cx={x(dot)} cy={SCENE.middle} r={SCENE.dot} fill={ROOM.dot} data-testid="dot" />}
      {cross !== null && (
        <path
          d={crossPath(x(cross), SCENE.middle, SCENE.arm)}
          stroke={ROOM.cross}
          strokeWidth={2}
          data-testid="cross"
        />
      )}
    </svg>
  );
}

const TRIES = { width: 380, height: 196, left: 20, right: 360, top: 20, row: 46, line: 18, reach: 8, foot: 164 };

/** Every pointing of a whole run in its speed's row, ahead to the right, with the mean and its range. */
export function TriesView({ means }: { means: readonly BySpeed[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.overshootdot.tries.${key}`);
  const middle = (TRIES.left + TRIES.right) / 2;
  const x = (pct: number) =>
    middle + (Math.max(-TRIES.reach, Math.min(TRIES.reach, pct)) / TRIES.reach) * (TRIES.right - middle);
  return (
    <svg
      viewBox={`0 0 ${TRIES.width} ${TRIES.height}`}
      role="img"
      aria-label={t("experiments.overshootdot.view.tries")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={12}>
        {RUN_SPEEDS.map((speed, i) => {
          const top = TRIES.top + i * TRIES.row;
          const y = top + TRIES.line;
          const own = means.find((m) => m.speed_pct_s === speed);
          return (
            <g key={speed}>
              <text x={TRIES.left} y={top}>
                {t(`experiments.overshootdot.run.speeds.${speed}`)}
              </text>
              <line x1={TRIES.left} y1={y} x2={TRIES.right} y2={y} stroke="currentColor" strokeOpacity={0.2} />
              <line x1={middle} y1={y - 9} x2={middle} y2={y + 9} stroke="currentColor" />
              {own && (
                <g data-testid="row">
                  <line
                    x1={x(own.mean - own.band)}
                    y1={y}
                    x2={x(own.mean + own.band)}
                    y2={y}
                    stroke={hue(OWN_HUE)}
                    strokeOpacity={0.35}
                    strokeWidth={9}
                  />
                  {own.shifts.map((shift, k) => (
                    <circle key={k} cx={x(shift)} cy={y} r={3.5} fill={hue(OWN_HUE)} data-testid="try" />
                  ))}
                  <path d={diamond(x(own.mean), y, 8)} fill="none" stroke="currentColor" strokeWidth={2} />
                </g>
              )}
            </g>
          );
        })}
        {[-8, -4, 0, 4, 8].map((pct) => (
          <text key={pct} x={x(pct)} y={TRIES.foot} textAnchor="middle" fontSize={11}>
            {formatNumber(pct, 0, locale)}
          </text>
        ))}
        <text x={TRIES.left - 8} y={TRIES.foot + 20}>{`← ${c("back")}`}</text>
        <text x={TRIES.right + 8} y={TRIES.foot + 20} textAnchor="end">{`${c("ahead")} →`}</text>
      </g>
    </svg>
  );
}

/** A close-up: so many percent of the picture's width, the place where the dot went out at `gone` of them. */
const PLACES = { width: 380, height: 116, span: 14, gone: 4, middle: 58, dot: 9 };

/** Where the dot went out, where the rule places it, and where the laboratory's people did at this speed. */
export function PlacesView({ shown }: { shown: OvershootdotFigures }) {
  const { t } = useTranslation();
  const x = (ahead_pct: number) => ((PLACES.gone + ahead_pct) / PLACES.span) * PLACES.width;
  const y = PLACES.middle;
  const lab = shown.laboratory_arcmin === null ? null : (100 * shown.laboratory_arcmin) / 60 / shown.width_deg;
  return (
    <svg
      viewBox={`0 0 ${PLACES.width} ${PLACES.height}`}
      role="img"
      aria-label={t("experiments.overshootdot.view.places")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={PLACES.width} height={PLACES.height} rx={8} fill={ROOM.ground} />
      <path
        d={`M12,${y} H${x(0) - 18} m-7,-5 l7,5 l-7,5`}
        fill="none"
        stroke={ROOM.ring}
        strokeOpacity={0.7}
        strokeWidth={1.6}
      />
      <circle cx={x(0)} cy={y} r={PLACES.dot} fill="none" stroke={ROOM.ring} strokeWidth={2} />
      <circle cx={x(shown.ahead_pct)} cy={y - 26} r={PLACES.dot} fill={ROOM.dot} data-testid="placed" />
      <line x1={x(shown.ahead_pct)} y1={y - 17} x2={x(shown.ahead_pct)} y2={y} stroke={ROOM.dot} strokeWidth={1.6} />
      {lab !== null && (
        <g data-testid="laboratory">
          <path d={diamond(x(lab), y + 28, 10)} fill={ROOM.lab} />
          <line x1={x(lab)} y1={y + 18} x2={x(lab)} y2={y} stroke={ROOM.lab} strokeWidth={1.6} />
        </g>
      )}
    </svg>
  );
}

const CHART = { width: 380, height: 292, left: 42, right: 370, top: 66, foot: 250, most_deg_s: 80 };
/** How high the chart reaches, minutes of arc: the least that holds the reader's means. */
const TOPS = [120, 240, 480] as const;

/** The reader's (or the model's) means as angles, at the speeds this seat gives them. */
function ownPoints(means: readonly BySpeed[], widths_away: number) {
  const width_deg = widthDeg(widths_away);
  return means.map((m) => ({
    speed_pct_s: m.speed_pct_s,
    deg_s: (width_deg * m.speed_pct_s) / 100,
    arcmin: (60 * width_deg * m.mean) / 100,
  }));
}

/** The shift over the speed: the laboratory's means and the spread between its people, the rule, the reader's means. */
export function ShiftChart({
  setup,
  shown,
  means,
}: {
  setup: Setup;
  shown: OvershootdotFigures;
  means: readonly BySpeed[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.overshootdot.chart.${key}`);
  const own = ownPoints(means, setup.widths_away);
  const reach = Math.max(0, ...own.map((o) => Math.max(o.arcmin, -3 * o.arcmin)));
  const high = TOPS.find((top) => top >= reach) ?? TOPS[TOPS.length - 1];
  const low = -high / 3;
  const x = (deg_s: number) => CHART.left + (deg_s / CHART.most_deg_s) * (CHART.right - CHART.left);
  const y = (arcmin: number) =>
    CHART.foot - ((Math.min(high, Math.max(low, arcmin)) - low) / (high - low)) * (CHART.foot - CHART.top);
  const lab = laboratory();
  const at = (deg_s: number, arcmin: number) => `${x(deg_s).toFixed(1)},${y(arcmin).toFixed(1)}`;
  const spread = [
    ...lab.map((m) => at(m.speed_deg_s, m.shift_arcmin + m.spread_arcmin)),
    ...[...lab].reverse().map((m) => at(m.speed_deg_s, m.shift_arcmin - m.spread_arcmin)),
  ].join(" ");
  // The rule's line leaves the drawing where it leaves the scale.
  const per_deg_s = (60 * setup.run_on_ms) / 1000;
  const end = Math.min(CHART.most_deg_s, high / Math.max(per_deg_s, 1e-9));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.overshootdot.view.chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={11.5}>
        <circle cx={18} cy={14} r={4} fill={hue(LAB_HUE)} />
        <text x={30} y={18}>
          {c("laboratory")}
        </text>
        <line x1={196} y1={14} x2={210} y2={14} stroke={hue(RULE_HUE)} strokeWidth={2.4} />
        <text x={216} y={18}>
          {c("rule")}
        </text>
        <path d={diamond(18, 32, 5)} fill={hue(OWN_HUE)} />
        <text x={30} y={36}>
          {c("own")}
        </text>
        <text x={CHART.left - 34} y={CHART.top - 10}>
          {c("shift")}
        </text>
        {[low, 0, high / 3, (2 * high) / 3, high].map((arcmin) => (
          <g key={arcmin}>
            <line
              x1={CHART.left}
              y1={y(arcmin)}
              x2={CHART.right}
              y2={y(arcmin)}
              stroke="currentColor"
              strokeOpacity={arcmin === 0 ? 1 : 0.18}
            />
            <text x={CHART.left - 5} y={y(arcmin) + 4} textAnchor="end">
              {formatNumber(arcmin, 0, locale)}
            </text>
          </g>
        ))}
        {[0, 20, 40, 60, 80].map((deg_s) => (
          <text key={deg_s} x={x(deg_s)} y={CHART.foot + 16} textAnchor="middle">
            {formatNumber(deg_s, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.foot + 34} textAnchor="end">
          {c("speed")}
        </text>
      </g>
      <polygon points={spread} fill={hue(LAB_HUE)} fillOpacity={0.12} />
      {shown.speed_deg_s <= CHART.most_deg_s && (
        <line
          x1={x(shown.speed_deg_s)}
          y1={CHART.top}
          x2={x(shown.speed_deg_s)}
          y2={CHART.foot}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="4 4"
        />
      )}
      <polyline
        points={lab.map((m) => at(m.speed_deg_s, m.shift_arcmin)).join(" ")}
        fill="none"
        stroke={hue(LAB_HUE)}
        strokeOpacity={0.6}
        strokeWidth={1.4}
      />
      {lab.map((m) => (
        <circle key={m.speed_deg_s} cx={x(m.speed_deg_s)} cy={y(m.shift_arcmin)} r={4} fill={hue(LAB_HUE)} />
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(end)} y2={y(per_deg_s * end)} stroke={hue(RULE_HUE)} strokeWidth={2.4} />
      {own.map((o) => (
        <path key={o.speed_pct_s} d={diamond(x(o.deg_s), y(o.arcmin), 7)} fill={hue(OWN_HUE)} data-testid="own" />
      ))}
    </svg>
  );
}

const LEAD = { width: 380, height: 214, left: 22, step: 38, bar: 22, top: 44, foot: 168, most_ms: 50 };

/** The laboratory's nine shifts as times: how much later the dot would have been where it was placed. */
export function LeadView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.overshootdot.lead.${key}`);
  return (
    <svg
      viewBox={`0 0 ${LEAD.width} ${LEAD.height}`}
      role="img"
      aria-label={t("experiments.overshootdot.view.lead")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={12}>
        <text x={LEAD.left} y={20}>
          {c("time")}
        </text>
        {laboratory().map((m, i) => {
          const middle = LEAD.left + (i + 0.5) * LEAD.step;
          const tall = (m.lead_ms / LEAD.most_ms) * (LEAD.foot - LEAD.top);
          return (
            <g key={m.speed_deg_s} textAnchor="middle">
              <rect
                x={middle - LEAD.bar / 2}
                y={LEAD.foot - tall}
                width={LEAD.bar}
                height={tall}
                rx={2}
                fill={hue(LAB_HUE)}
                data-testid="lead"
              />
              <text x={middle} y={LEAD.foot - tall - 5}>
                {formatNumber(m.lead_ms, 0, locale)}
              </text>
              <text x={middle} y={LEAD.foot + 16}>
                {formatNumber(m.speed_deg_s, 0, locale)}
              </text>
            </g>
          );
        })}
        <line x1={LEAD.left} y1={LEAD.foot} x2={364} y2={LEAD.foot} stroke="currentColor" />
        <text x={364} y={LEAD.foot + 36} textAnchor="end">
          {c("speed")}
        </text>
      </g>
    </svg>
  );
}
