/**
 * The drawings of the page of the race down the ramp: `RaceView`, `EnergyChart`, `TieChart`.
 *
 * Apart from `souprace-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `souprace-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/souprace.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  finishS,
  RACERS,
  tieMm2S,
  turnedPart,
  VISCOSITY_MM2_S,
  wayM,
  type Racer,
  type Setup,
  type SoupraceFigures,
} from "./simulate/souprace";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: the bodies' middles at the start and at the foot, the first lane, the lanes' distance. */
const SCENE = { width: 560, height: 336, from: 104, to: 482, top: 52, lane: 61 };
/** The tracks fall by this part of their real angle, so that four steep ones find room. */
const FLATTER = 1 / 3;
/** The wedge with the real angle, at the bottom left. */
const WEDGE = { x: 14, y: 322, long: 70 };
/** The can's drawn radius, and the others' at 1 cm and at 10 cm. */
const CAN_R = 18;
const SIZE_R = [9, 18] as const;
/** Where the bits of the soup lie, as parts of the radius, and the angle each begins at. */
const BITS = [
  [0.3, 0.4],
  [0.52, 2.2],
  [0.68, 4.1],
  [0.8, 5.6],
  [0.8, 3.0],
] as const;
const HUES: Record<Racer, number> = { ball: 2, cylinder: 1, ring: 4, can: 3 };

const radians = (deg: number) => (deg * Math.PI) / 180;

/** A solid body from the side, turned by `turn`: a ball with a seam, a cylinder with a cross, a thin ring with a mark. */
function Solid({ who, r, turn, hue }: { who: Exclude<Racer, "can">; r: number; turn: number; hue: string }) {
  return (
    <g transform={`rotate(${((turn * 180) / Math.PI).toFixed(2)})`}>
      {who === "ring" ? (
        <circle r={r - 1.5} fill="none" stroke={hue} strokeWidth={3} />
      ) : (
        <circle r={r} fill={hue} fillOpacity={0.85} />
      )}
      {who === "ball" && (
        <path
          d={`M0,${-r} Q${r * 0.7},0 0,${r} M0,${-r} Q${-r * 0.7},0 0,${r}`}
          fill="none"
          stroke="var(--bg-surface-2)"
          strokeWidth={1.8}
        />
      )}
      {who === "cylinder" && (
        <path
          d={`M${-r * 0.75},0 L${r * 0.75},0 M0,${-r * 0.75} L0,${r * 0.75}`}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.8}
        />
      )}
      {who === "ring" && <circle cy={-r + 1.5} r={2.6} className="fill-current" />}
    </g>
  );
}

/** The can from its end, as if its lid were glass: the steel with a mark, and bits in the soup, each
 *  turned as far as the soup is there. */
function Can({ setup, seconds, turn, hue }: { setup: Setup; seconds: number; turn: number; hue: string }) {
  const mark = [CAN_R * Math.sin(turn), -CAN_R * Math.cos(turn)];
  return (
    <g>
      <circle r={CAN_R - 1.5} fill={hue} fillOpacity={0.22} stroke={hue} strokeWidth={3} />
      {BITS.map(([at, begins], i) => {
        const angle = begins + turn * turnedPart(setup, at, seconds);
        const r = at * (CAN_R - 2);
        return <circle key={i} cx={r * Math.sin(angle)} cy={-r * Math.cos(angle)} r={2} className="fill-current" />;
      })}
      <line x1={mark[0] * 0.82} y1={mark[1] * 0.82} x2={mark[0]} y2={mark[1]} stroke="currentColor" strokeWidth={3} />
    </g>
  );
}

function Wedge({ setup }: { setup: Setup }) {
  const locale = useLocale();
  const { x, y, long } = WEDGE;
  const high = long * Math.tan(radians(setup.angle_deg));
  return (
    <g>
      <path
        d={`M${x},${y - high} L${x},${y} L${x + long},${y} Z`}
        className="fill-current"
        fillOpacity={0.2}
        stroke="currentColor"
      />
      <text x={x + long + 8} y={y} fontSize={13} className="fill-current">
        {`${formatNumber(setup.angle_deg, 0, locale)}°`}
      </text>
    </g>
  );
}

/**
 * The race from the side, a track for each body, `seconds` after the start: each at the way the
 * port gives it, rolling on its track without slipping; at the foot the time it took.
 */
export function RaceView({ setup, shown, seconds }: { setup: Setup; shown: SoupraceFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { from, to, top, lane } = SCENE;
  const slope = Math.tan(radians(setup.angle_deg * FLATTER));
  const lean = 1 / Math.hypot(1, slope);
  const solidR = SIZE_R[0] + ((SIZE_R[1] - SIZE_R[0]) * (setup.size_m - 0.01)) / 0.09;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.souprace.view_race")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {RACERS.map((who, i) => {
        const track = (x: number) => top + i * lane + (x - from) * slope;
        const time = shown.finishes.find((f) => f.who === who)?.time_s ?? 0;
        const done = seconds >= time;
        const part = done ? 1 : Math.min(1, wayM(setup, who, seconds) / setup.length_m);
        const r = who === "can" ? CAN_R : solidR;
        const at = from + part * (to - from);
        // The body's middle stands over its foot at right angles to the track.
        const [x, y] = [at + r * slope * lean, track(at) - r * lean];
        const turn = (part * (to - from)) / lean / r;
        return (
          <g key={who}>
            <line
              x1={from - 20}
              y1={track(from - 20)}
              x2={to + 20}
              y2={track(to + 20)}
              stroke="currentColor"
              strokeWidth={2}
            />
            <line x1={to} y1={track(to)} x2={to} y2={track(to) + 9} stroke="currentColor" strokeWidth={2} />
            <text x={6} y={track(from - 20) + 2} fontSize={13} className="fill-current">
              {t(`experiments.souprace.names.${who}`)}
            </text>
            <g transform={`translate(${x.toFixed(2)},${y.toFixed(2)})`}>
              {who === "can" ? (
                <Can setup={setup} seconds={Math.min(seconds, time)} turn={turn} hue={hue(HUES.can)} />
              ) : (
                <Solid who={who} r={r} turn={turn} hue={hue(HUES[who])} />
              )}
            </g>
            {done && (
              <text x={SCENE.width - 6} y={track(to) - 8} fontSize={13} textAnchor="end" className="fill-current">
                {`${formatNumber(time, 2, locale)} s`}
              </text>
            )}
          </g>
        );
      })}
      <Wedge setup={setup} />
    </svg>
  );
}

/** The energy chart: a row for each body, its name, its bar, its percentage. */
const BARS = { width: 340, height: 136, left: 78, right: 292, top: 12, row: 30, thick: 16 };

/** Where the energy of the drop is at the foot: the part in moving on, filled, of the whole. */
export function EnergyChart({ shown, run }: { shown: SoupraceFigures; run: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const long = BARS.right - BARS.left;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.souprace.view_energy")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {RACERS.map((who, i) => {
        const y = BARS.top + i * BARS.row;
        const forward = shown.finishes.find((f) => f.who === who)?.forward ?? 0;
        return (
          <g key={who}>
            <text x={6} y={y + 12} fontSize={11} className="fill-current">
              {t(`experiments.souprace.names.${who}`)}
            </text>
            <rect
              x={BARS.left}
              y={y}
              width={long}
              height={BARS.thick}
              className="fill-current"
              fillOpacity={0.12}
              stroke="currentColor"
              strokeOpacity={0.5}
            />
            {run && <rect x={BARS.left} y={y} width={long * forward} height={BARS.thick} fill={hue(HUES[who])} />}
            <text x={BARS.width - 6} y={y + 12} fontSize={11} textAnchor="end" className="fill-current">
              {run ? `${formatNumber(100 * forward, 0, locale)} %` : "?"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart of the soups: the frame, and how many soups the curve is drawn through. */
const TIE = { width: 340, height: 206, left: 40, right: 330, base: 166, top: 26, points: 60 };

/**
 * The can's time over how thick its soup is, on a logarithmic scale, with the times of the ball, the
 * cylinder and the ring, and rings where it ties with one of them.
 */
export function TieChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = VISCOSITY_MM2_S;
  const drawn = useMemo(() => {
    const soups = Array.from({ length: TIE.points + 1 }, (_, i) => low * (high / low) ** (i / TIE.points));
    return {
      curve: soups.map((v) => [v, finishS({ ...setup, contents: "liquid", viscosity_mm2_s: v }, "can")] as const),
      others: (["ball", "cylinder", "ring"] as const).map((who) => ({
        who,
        time: finishS(setup, who),
        tie: tieMm2S(setup, who),
      })),
    };
  }, [setup, low, high]);
  const least = finishS({ ...setup, contents: "free" }, "can") * 0.98;
  const most = finishS(setup, "ring") * 1.02;
  const x = (v: number) => TIE.left + (Math.log(v / low) / Math.log(high / low)) * (TIE.right - TIE.left);
  const y = (time: number) => TIE.base - ((time - least) / (most - least)) * (TIE.base - TIE.top);
  return (
    <svg
      viewBox={`0 0 ${TIE.width} ${TIE.height}`}
      role="img"
      aria-label={t("experiments.souprace.view_tie")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${TIE.left},${TIE.top} V${TIE.base} H${TIE.right}`} fill="none" stroke="currentColor" />
      {drawn.others.map(({ who, time, tie }) => (
        <g key={who}>
          <line x1={TIE.left} y1={y(time)} x2={TIE.right} y2={y(time)} stroke={hue(HUES[who])} strokeDasharray="5 3" />
          <text x={TIE.left + 5} y={y(time) - 3} fontSize={9} className="fill-current">
            {t(`experiments.souprace.names.${who}`)}
          </text>
          <text x={TIE.left - 4} y={y(time) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(time, 2, locale)}
          </text>
          {tie !== null && <circle cx={x(tie)} cy={y(time)} r={4.5} fill="none" stroke="currentColor" />}
        </g>
      ))}
      <polyline
        points={drawn.curve.map(([v, time]) => `${x(v).toFixed(1)},${y(time).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(HUES.can)}
        strokeWidth={2.5}
      />
      <text x={x(12)} y={y(drawn.curve[0][1]) + 6} fontSize={9} className="fill-current">
        {t("experiments.souprace.names.can")}
      </text>
      {[1, 100, 10_000].map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={TIE.base} x2={x(v)} y2={TIE.base + 4} stroke="currentColor" />
          <text
            x={x(v)}
            y={TIE.base + 14}
            fontSize={9}
            textAnchor={v === 1 ? "start" : "middle"}
            className="fill-current"
          >
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={14} fontSize={9} className="fill-current">
        {t("experiments.souprace.tie.up")}
      </text>
      <text x={TIE.right} y={TIE.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.souprace.tie.along")}
      </text>
    </svg>
  );
}
