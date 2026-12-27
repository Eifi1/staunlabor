/**
 * The drawings of the stethoscope's page: `ListeningView` (the same patch of skin twice, once under a bell with a tube to the
 * ear, once bare in open air), `PitchChart` (what reaches the ear over the pitch) and `DistanceChart` (tube and open air over
 * the distance). The page (`stethoscope-page.tsx`) holds the state and the play, `stethoscope-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/stethoscope.ts`); the movements are only sketched.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  earDb,
  HZ,
  LENGTH_CM,
  LOOSE_N_M,
  openDb,
  type Listening,
  type StethoscopeFigures,
} from "./simulate/stethoscope";
import { STAGE, VIEW_FRAME } from "./stage";

const TUBE_HUE = 1;
const OPEN_HUE = 2;

/** The page's words, and a number in the reader's language. */
function useWords(part: string) {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    w: (key: string, o?: Record<string, string>) => t(`experiments.stethoscope.${part}.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

const SCENE = { width: 360, height: 304, skin: 58, mouth: 78, tube: 92, open: 212, perCm: 1.72, right: 352 };
/** How far the skin swings on the drawing, px, and how close the tube's dots stand. */
const SWING = 6;
const DOTS = 9;
const earX = (s: Listening) => SCENE.mouth + SCENE.perCm * s.length_cm;

/** The skin's patch, bulged by `by` px. */
function Skin({ y, half, by }: { y: number; half: number; by: number }) {
  return (
    <path
      d={`M${SCENE.skin},${y - half} Q${(SCENE.skin + 2 * by).toFixed(2)},${y} ${SCENE.skin},${y + half}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
    />
  );
}

/** A listener's head, its ear at `x`. */
function Head({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x + 22} cy={y} r={21} fill="currentColor" fillOpacity={0.25} />
      <path d={`M${x + 4},${y - 8} a8,8 0 0 1 0,16`} fill="none" stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** The bell and the tube, the air in them as dots that crowd as the skin pushes; at the ear's end none of it moves. */
function TubeLane({ s, shown, swing }: { s: Listening; shown: StethoscopeFigures; swing: number }) {
  const hue = useChartHue();
  const { skin, mouth, tube: y } = SCENE;
  const end = earX(s);
  const half = s.bell_mm / 2;
  const k = (2 * Math.PI) / (shown.wave_m * 100 * SCENE.perCm);
  const most = k * (end - skin) < Math.PI / 2 ? Math.sin(k * (end - skin)) : 1;
  // Less movement where less arrives, but never too little to be seen.
  const size = SWING * Math.min(1, Math.max(0.2, 10 ** (shown.ear_db / 20)));
  const moved = (x: number) => (size * swing * Math.sin(k * (end - x))) / most;
  const count = Math.floor((end - skin - 6) / DOTS);
  return (
    <g>
      <path
        d={`M${skin},${y - half} H${skin + 10} L${mouth},${y - 5} H${end + 3} M${skin},${y + half} H${skin + 10} L${mouth},${y + 5} H${end + 3}`}
        fill="none"
        stroke={hue(TUBE_HUE)}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      {Array.from({ length: count }, (_, i) => {
        const x = skin + 10 + i * DOTS;
        return <circle key={i} cx={(x + moved(x)).toFixed(2)} cy={y} r={2.4} fill={hue(TUBE_HUE)} />;
      })}
      <Skin y={y} half={half} by={moved(skin)} />
    </g>
  );
}

/** The bare skin: what it pushes spreads into ever wider shells, each moving less and drawn paler. */
function OpenLane({ s, swing }: { s: Listening; swing: number }) {
  const hue = useChartHue();
  const clip = useId();
  const { skin, open: y } = SCENE;
  const reach = earX(s) - skin;
  const first = 16;
  const shells = Array.from({ length: Math.floor((reach - first) / 20) + 1 }, (_, i) => first + 20 * i);
  return (
    <g>
      <clipPath id={clip}>
        <rect x={skin} y={y - 50} width={SCENE.width - skin} height={100} />
      </clipPath>
      <g clipPath={`url(#${clip})`} fill="none" stroke={hue(OPEN_HUE)} strokeWidth={2}>
        {shells.map((r) => (
          <circle
            key={r}
            cx={skin}
            cy={y}
            r={(r + SWING * swing * (first / r) ** 2).toFixed(2)}
            strokeOpacity={Math.max(0.12, first / r)}
          />
        ))}
      </g>
      <Skin y={y} half={s.bell_mm / 2} by={SWING * swing} />
    </g>
  );
}

/** One patch of skin, twice: through the tube above, through open air below, the ears equally far away. `swing` is −1 to 1. */
export function ListeningView({ s, shown, swing }: { s: Listening; shown: StethoscopeFigures; swing: number }) {
  const { t } = useTranslation();
  const { w, n } = useWords("scene");
  const end = earX(s);
  const lanes = [
    { key: "tube", y: 26, db: shown.ear_db },
    { key: "open", y: 154, db: shown.open_db },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.stethoscope.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* From well left of the view: where the frame is wider than the scene, the chest still fills its edge. */}
      <rect
        x={-SCENE.width}
        y={0}
        width={SCENE.width + SCENE.skin}
        height={SCENE.height}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <line x1={SCENE.skin} y1={0} x2={SCENE.skin} y2={SCENE.height} stroke="currentColor" strokeOpacity={0.4} />
      <Head x={end} y={SCENE.tube} />
      <Head x={end} y={SCENE.open} />
      <TubeLane s={s} shown={shown} swing={swing} />
      <OpenLane s={s} swing={swing} />
      <g fontSize={12} className="fill-current">
        <text x={SCENE.skin / 2} y={154} textAnchor="middle">
          {w("chest")}
        </text>
        {lanes.map(({ key, y, db }) => (
          <g key={key}>
            <text x={SCENE.skin + 8} y={y}>
              {w(key)}
            </text>
            <text x={SCENE.right} y={y} textAnchor="end" fontWeight={600}>
              {w("ear", { level: n(db, 1) })}
            </text>
          </g>
        ))}
        <path d={`M${SCENE.skin},274 v8 M${end},274 v8 M${SCENE.skin},278 H${end}`} stroke="currentColor" fill="none" />
        <text x={(SCENE.skin + end) / 2} y={296} textAnchor="middle">
          {w("way", { cm: n(s.length_cm, 0) })}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 232, left: 44, right: 340, top: 30, base: 184 };
/** A chart's height for a level between its two ends, dB. */
const levelY = (db: number, [low, high]: readonly [number, number]) =>
  CHART.base - ((db - low) / (high - low)) * (CHART.base - CHART.top);

interface AxesProps {
  span: readonly [number, number];
  levels: readonly number[];
  marks: readonly { at: number; says: string }[];
  across: string;
}

/** Both charts' lines and words: levels on the left, `marks` along the foot. */
function Axes({ span, levels, marks, across }: AxesProps) {
  const { w, n } = useWords("chart");
  return (
    <g fontSize={11} className="fill-current">
      {levels.map((db) => (
        <g key={db}>
          <line
            x1={CHART.left}
            y1={levelY(db, span)}
            x2={CHART.right}
            y2={levelY(db, span)}
            stroke="currentColor"
            strokeOpacity={db === 0 ? 0.8 : 0.2}
          />
          <text x={CHART.left - 6} y={levelY(db, span) + 4} textAnchor="end">
            {n(db, 0)}
          </text>
        </g>
      ))}
      {marks.map(({ at, says }) => (
        <g key={says}>
          <line x1={at} y1={CHART.base} x2={at} y2={CHART.base + 4} stroke="currentColor" />
          <text x={at} y={CHART.base + 17} textAnchor="middle">
            {says}
          </text>
        </g>
      ))}
      <text x={6} y={15}>
        {w("level")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} textAnchor="end">
        {across}
      </text>
    </g>
  );
}

const PITCH_SPAN = [-30, 30] as const;
const STEPS = 480;
const PITCHES = Array.from({ length: STEPS + 1 }, (_, k) =>
  // The last one is the end itself, not a rounding beyond it.
  k === STEPS ? HZ[1] : HZ[0] * (HZ[1] / HZ[0]) ** (k / STEPS),
);
const pitchX = (hz: number) =>
  CHART.left + (Math.log(hz / HZ[0]) / Math.log(HZ[1] / HZ[0])) * (CHART.right - CHART.left);
const over = (s: Listening) =>
  PITCHES.map((hz) => `${pitchX(hz).toFixed(1)},${levelY(earDb({ ...s, hz }), PITCH_SPAN).toFixed(1)}`).join(" ");

/** What reaches the ear through the tube over the pitch, as set, and dashed with the bell laid on loosely. */
export function PitchChart({ s, shown }: { s: Listening; shown: StethoscopeFigures }) {
  const { t } = useTranslation();
  const { w, n } = useWords("chart");
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stethoscope.view_pitch")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        span={PITCH_SPAN}
        levels={[-30, -20, -10, 0, 10, 20, 30]}
        marks={[20, 50, 100, 200, 500, 1000].map((hz) => ({ at: pitchX(hz), says: n(hz, 0) }))}
        across={w("pitch")}
      />
      <polyline
        points={over({ ...s, tension_n_m: LOOSE_N_M })}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <polyline points={over(s)} fill="none" stroke={hue(TUBE_HUE)} strokeWidth={2.4} />
      <circle cx={pitchX(s.hz)} cy={levelY(shown.ear_db, PITCH_SPAN)} r={5} fill={hue(TUBE_HUE)} />
    </svg>
  );
}

const WAY_SPAN = [-100, 20] as const;
/** The setting the trick's sentences speak of: 50 Hz, the bell of 30 mm laid on loosely. */
const TRICK = { hz: 50, tension_n_m: LOOSE_N_M, bell_mm: 30 };
const WAYS = Array.from({ length: 56 }, (_, k) => LENGTH_CM[0] + 2 * k);
const wayX = (cm: number) => CHART.left + (cm / LENGTH_CM[1]) * (CHART.right - CHART.left);
const along = (level: (s: Listening) => number) =>
  WAYS.map((cm) => `${wayX(cm).toFixed(1)},${levelY(level({ ...TRICK, length_cm: cm }), WAY_SPAN).toFixed(1)}`).join(
    " ",
  );

/** The trick: over the distance to the ear, the level in the tube stays, in open air it is far below and falls. */
export function DistanceChart() {
  const { t } = useTranslation();
  const { w, n } = useWords("chart");
  const scene = useWords("scene");
  const hue = useChartHue();
  const lines = [
    { key: "tube", level: earDb, color: hue(TUBE_HUE) },
    { key: "open", level: openDb, color: hue(OPEN_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stethoscope.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        span={WAY_SPAN}
        levels={[-100, -80, -60, -40, -20, 0, 20]}
        marks={[0, 30, 60, 90, 120].map((cm) => ({ at: wayX(cm), says: n(cm, 0) }))}
        across={w("way")}
      />
      {lines.map(({ key, level, color }) => (
        <g key={key}>
          <polyline points={along(level)} fill="none" stroke={color} strokeWidth={2.4} />
          <text
            x={wayX(60)}
            y={levelY(level({ ...TRICK, length_cm: 60 }), WAY_SPAN) + (key === "tube" ? 20 : -10)}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {scene.w(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}
