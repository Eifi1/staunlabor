/**
 * The drawings of the page of the glass sung at: `GlassView`, `StressChart`, `NeedChart`.
 *
 * Apart from `glassbreak-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `glassbreak-sections.tsx` the text below it. Every number drawn is the port's (`simulate/glassbreak.ts`); the rim's swing
 * is drawn widened and slowed down, and the pieces lie where the drawing puts them, as the caption says.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, HOLD_S, LEVEL_DB, moment, OFF_HZ, type Song } from "./simulate/glassbreak";
import { STAGE, VIEW_FRAME } from "./stage";

const SOUND_HUE = 2;
const LIMIT_HUE = 4;

/** The scene: the loudspeaker, the glass from the side, the rim from above. */
const SCENE = { width: 640, height: 350, side: 270, rimY: 66, half: 44, top: 500, topY: 170, round: 84 };
/** The swing is drawn five times as wide as it is, at most this share of the rim's radius, and goes once a second. */
const WIDENED = { times: 5, most: 0.3, radius_mm: 30 };
/** The broken rim's pieces: where each ends, as a share of the round, and how far it lies outwards, px. */
const PIECES = [
  [0.02, 0.13, 20],
  [0.15, 0.31, 8],
  [0.33, 0.42, 26],
  [0.44, 0.6, 10],
  [0.62, 0.74, 18],
  [0.76, 0.84, 30],
  [0.86, 0.99, 12],
] as const;
/** The shards beside the broken glass, about the rim's middle. */
const SHARDS = [
  "-58,8 -40,-14 -30,22",
  "-16,-20 8,-28 2,2",
  "26,-10 50,2 34,26",
  "-62,70 -44,56 -46,88",
  "50,64 66,84 46,90",
  "-8,34 14,26 10,56",
] as const;

/** A stretch of the rim from above, `lobe` its swing as a share of the radius, pushed outwards by `out` px. */
function rimPoints(from: number, to: number, lobe: number, out: number): string {
  const count = Math.max(6, Math.round((to - from) * 96));
  const middle = Math.PI * (from + to);
  return Array.from({ length: count + 1 }, (_, i) => {
    const angle = 2 * Math.PI * (from + ((to - from) * i) / count);
    const r = SCENE.round * (1 + lobe * Math.cos(2 * angle));
    const x = SCENE.top + r * Math.cos(angle) + out * Math.cos(middle);
    const y = SCENE.topY + r * Math.sin(angle) + out * Math.sin(middle);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

/** The loudspeaker and its sound: the louder, the stronger the arcs. */
function Source({ level, sounding }: { level: number; sounding: boolean }) {
  const hue = useChartHue();
  const strength = 0.2 + (0.8 * (level - LEVEL_DB[0])) / (LEVEL_DB[1] - LEVEL_DB[0]);
  const y = 130;
  return (
    <g>
      <path
        d={`M24,${y - 18} h18 l26,-26 v88 l-26,-26 h-18 Z`}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={2}
      />
      {sounding &&
        [0, 1, 2, 3].map((k) => (
          <path
            key={k}
            d={`M${88 + 24 * k},${y - 26 - 8 * k} q${14 + 2 * k},${26 + 8 * k} 0,${52 + 16 * k}`}
            fill="none"
            stroke={hue(SOUND_HUE)}
            strokeOpacity={strength}
            strokeWidth={1 + 4 * strength}
          />
        ))}
    </g>
  );
}

/** The glass from the side, whole with its rim swinging, or its foot and the lower bowl with the shards about it. */
function SideGlass({ lobe, broken }: { lobe: number; broken: boolean }) {
  const { side: x, rimY: y, half } = SCENE;
  const wide = half * (1 + lobe);
  return (
    <g transform={`translate(${x},${y})`} stroke="currentColor" strokeWidth={3} strokeLinejoin="round">
      <path d="M0,140 V226 M-36,232 Q0,218 36,232 Z" fill="none" />
      {broken ? (
        <>
          <path
            d="M-41,92 L-28,104 L-16,88 L-2,108 L12,94 L26,106 L41,90 Q34,132 0,140 Q-34,132 -41,92 Z"
            className="fill-current"
            fillOpacity={0.12}
          />
          {SHARDS.map((points) => (
            <polygon key={points} points={points} className="fill-current" fillOpacity={0.12} strokeWidth={2} />
          ))}
        </>
      ) : (
        <>
          <path
            d={`M${-wide},0 C${-half * 1.2},60 ${-half},130 0,140 C${half},130 ${half * 1.2},60 ${wide},0`}
            className="fill-current"
            fillOpacity={0.08}
          />
          <ellipse rx={wide} ry={8} fill="none" />
        </>
      )}
    </g>
  );
}

/** The sound, the glass from the side and its rim from above, `seconds` after the tone began. */
export function GlassView({ song, seconds }: { song: Song; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(song), [song]);
  const broken = shown.break_s !== null && seconds >= shown.break_s;
  const { swing_mm } = moment(song, Math.min(seconds, shown.end_s));
  const far = Math.min(WIDENED.most, (WIDENED.times * swing_mm) / 2 / WIDENED.radius_mm);
  const lobe = far * Math.cos(2 * Math.PI * seconds);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const word = (key: string) => t(`experiments.glassbreak.scene.${key}`);
  const { top, topY, round } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.glassbreak.view_glass")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={20} y={30} fontSize={19} className="fill-current">
        {`${n(song.level_db, 0)} dB, ${n(shown.own_hz + song.off_hz, 1)} Hz`}
      </text>
      <Source level={song.level_db} sounding={seconds > 0} />
      <SideGlass lobe={lobe} broken={broken} />
      <circle
        cx={top}
        cy={topY}
        r={round}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="5 6"
      />
      {broken ? (
        PIECES.map(([from, to, out]) => (
          <polyline
            key={from}
            points={rimPoints(from, to, far, out)}
            fill="none"
            stroke={hue(LIMIT_HUE)}
            strokeWidth={6}
          />
        ))
      ) : (
        <polygon points={rimPoints(0, 1, lobe, 0)} fill="none" stroke={hue(SOUND_HUE)} strokeWidth={6} />
      )}
      <text x={top} y={topY + 7} fontSize={20} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${n(swing_mm, 2)} mm`}
      </text>
      {(["side", "top"] as const).map((key) => (
        <text key={key} x={SCENE[key]} y={336} fontSize={18} textAnchor="middle" className="fill-current">
          {word(key)}
        </text>
      ))}
    </svg>
  );
}

/** The chart of the stress: the frame, the plot's sides, the line of what the rim bears, how many points the curve has. */
const CHART = { width: 340, height: 200, left: 14, right: 326, floor: 168, limit: 44, points: 1500 };

/** The stress in the rim while the tone is held, up to now or to the break, under the line of what it bears. */
export function StressChart({ song, seconds }: { song: Song; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(song), [song]);
  const sx = (time: number) => CHART.left + (time / HOLD_S) * (CHART.right - CHART.left);
  const curve = useMemo(() => {
    const times = Array.from({ length: CHART.points + 1 }, (_, i) => (i / CHART.points) * HOLD_S);
    if (shown.break_s !== null) times.push(shown.break_s);
    return times
      .filter((time) => time <= shown.end_s)
      .sort((a, b) => a - b)
      .map((time) => {
        const share = moment(song, time).stress_mpa / shown.bears_mpa;
        const x = CHART.left + (time / HOLD_S) * (CHART.right - CHART.left);
        const y = CHART.floor - share * (CHART.floor - CHART.limit);
        return { time, point: `${x.toFixed(1)},${y.toFixed(1)}` };
      });
  }, [song, shown]);
  const done = shown.break_s !== null && seconds >= shown.break_s;
  const word = (key: string, o?: Record<string, string>) => t(`experiments.glassbreak.stress.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glassbreak.view_stress")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={CHART.left} y={18} fontSize={11} className="fill-current">
        {word("limit", { mpa: formatNumber(shown.bears_mpa, 0, locale) })}
      </text>
      <line
        x1={CHART.left}
        y1={CHART.limit}
        x2={CHART.right}
        y2={CHART.limit}
        stroke={hue(LIMIT_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <line x1={CHART.left} y1={CHART.floor} x2={CHART.right} y2={CHART.floor} stroke="currentColor" />
      {[0, 2, 4, 6, 8, 10].map((time) => (
        <text key={time} x={sx(time)} y={CHART.floor + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(time, 0, locale)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={196} fontSize={10} textAnchor="middle" className="fill-current">
        {word("seconds")}
      </text>
      <polyline
        points={curve
          .filter(({ time }) => time <= seconds)
          .map(({ point }) => point)
          .join(" ")}
        fill="none"
        stroke={hue(SOUND_HUE)}
        strokeWidth={2}
      />
      {done && <circle cx={sx(shown.end_s)} cy={CHART.limit} r={5} fill={hue(LIMIT_HUE)} stroke="currentColor" />}
    </svg>
  );
}

/** The chart of the level it takes: the frame, the plot's sides, its levels, dB, and how fine the curves are, Hz. */
const NEED = { width: 340, height: 220, left: 34, right: 328, top: 44, floor: 180, low: 90, high: 170, step: 0.1 };

/** The level that breaks the ordinary and the thin glass, over how far the tone lies beside the note. */
export function NeedChart({ ordinary, thin }: { ordinary: Song; thin: Song }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sx = (hz: number) => NEED.left + ((hz - OFF_HZ[0]) / (OFF_HZ[1] - OFF_HZ[0])) * (NEED.right - NEED.left);
  const sy = (db: number) => NEED.floor - ((db - NEED.low) / (NEED.high - NEED.low)) * (NEED.floor - NEED.top);
  const line = (song: Song) => {
    const count = Math.round((OFF_HZ[1] - OFF_HZ[0]) / NEED.step);
    return Array.from({ length: count + 1 }, (_, i) => {
      const off_hz = OFF_HZ[0] + ((OFF_HZ[1] - OFF_HZ[0]) * i) / count;
      return `${sx(off_hz).toFixed(1)},${sy(figures({ ...song, off_hz }).needed_db).toFixed(1)}`;
    }).join(" ");
  };
  const word = (key: string) => t(`experiments.glassbreak.need.${key}`);
  const voice = sy(ordinary.level_db);
  return (
    <svg
      viewBox={`0 0 ${NEED.width} ${NEED.height}`}
      role="img"
      aria-label={t("experiments.glassbreak.view_need")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {([ordinary, thin] as const).map((song, i) => {
        const color = hue(i === 0 ? SOUND_HUE : LIMIT_HUE);
        return (
          <g key={i}>
            <rect x={10} y={7 + 15 * i} width={10} height={10} fill={color} />
            <text x={25} y={16 + 15 * i} fontSize={10} className="fill-current">
              {word(i === 0 ? "ordinary" : "thin")}
            </text>
            <polyline points={line(song)} fill="none" stroke={color} strokeWidth={2.5} />
          </g>
        );
      })}
      {[100, 120, 140, 160].map((db) => (
        <g key={db}>
          <line x1={NEED.left} y1={sy(db)} x2={NEED.right} y2={sy(db)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={NEED.left - 5} y={sy(db) + 4} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={NEED.left} y1={voice} x2={NEED.right} y2={voice} stroke="currentColor" strokeDasharray="3 3" />
      <text x={NEED.left + 4} y={voice - 4} fontSize={10} className="fill-current">
        {word("voice")}
      </text>
      <line x1={NEED.left} y1={NEED.floor} x2={NEED.right} y2={NEED.floor} stroke="currentColor" />
      {[-10, -5, 0, 5, 10].map((hz) => (
        <text key={hz} x={sx(hz)} y={NEED.floor + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={(NEED.left + NEED.right) / 2} y={212} fontSize={10} textAnchor="middle" className="fill-current">
        {word("axis")}
      </text>
    </svg>
  );
}
