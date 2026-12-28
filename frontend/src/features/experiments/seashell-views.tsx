/**
 * The drawings of the page `seashell`: `EarView` (the vessel at the ear, the shell uncoiled, and under it what gets louder and
 * softer in it), `BandChart` (the noise at the ear third by third against the threshold of hearing) and `VesselsChart` (shell and
 * cup compared). The page (`seashell-page.tsx`) holds the state and the play, `seashell-sections.tsx` the text below it. Every
 * level and length drawn is the port's (`simulate/seashell.ts`); the head and the coil are sketches, and the gap is drawn wider.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bands,
  boostDb,
  figures,
  pressureShare,
  RAISED_DB,
  tones,
  TOP_HZ,
  type Held,
  type Tone,
} from "./simulate/seashell";
import { STAGE, VIEW_FRAME } from "./stage";

/** The cup beside the shell: its shape, 10 cm deep and 7 cm wide. */
export const CUP = { vessel: "cup", length_cm: 10, mouth_cm: 7 } as const;

/** A plot of decibels over the frequency, whose steps are octaves; cut off at both ends. */
interface Plot {
  left: number;
  right: number;
  top: number;
  base: number;
}
const FROM_HZ = 100;
const LOW_DB = -30;
const HIGH_DB = 40;
const DECIBELS = [-20, 0, 20, 40];
const HERTZ = [100, 200, 500, 1000, 2000];
const CURVE_POINTS = 260;

const toX = ({ left, right }: Plot, hz: number) =>
  left + (Math.log(hz / FROM_HZ) / Math.log(TOP_HZ / FROM_HZ)) * (right - left);
const toY = ({ top, base }: Plot, db: number) =>
  base - ((Math.max(LOW_DB, Math.min(HIGH_DB, db)) - LOW_DB) / (HIGH_DB - LOW_DB)) * (base - top);
const signed = (db: number) => (db > 0 ? `+${db}` : String(db).replace("-", "−"));

/** The curve's points; every tone is one of them, or a sharp one would be drawn too low. */
function curve(plot: Plot, held: Held, found: readonly Tone[]): string {
  const even = Array.from({ length: CURVE_POINTS + 1 }, (_, i) => FROM_HZ * (TOP_HZ / FROM_HZ) ** (i / CURVE_POINTS));
  return [...even, ...found.map(({ hz }) => hz).filter((hz) => hz > FROM_HZ)]
    .sort((a, b) => a - b)
    .map((hz) => `${toX(plot, hz).toFixed(1)},${toY(plot, boostDb(held, hz)).toFixed(1)}`)
    .join(" ");
}

/** The lines and numbers both plots of decibels share; naught is the room without a vessel. */
function Axes({ plot }: { plot: Plot }) {
  return (
    <>
      {DECIBELS.map((db) => (
        <line
          key={db}
          x1={plot.left}
          y1={toY(plot, db)}
          x2={plot.right}
          y2={toY(plot, db)}
          stroke="currentColor"
          strokeOpacity={db === 0 ? 0.9 : 0.2}
        />
      ))}
      {HERTZ.map((hz) => (
        <line
          key={hz}
          x1={toX(plot, hz)}
          y1={plot.top}
          x2={toX(plot, hz)}
          y2={plot.base}
          stroke="currentColor"
          strokeOpacity={0.15}
        />
      ))}
      <g fontSize={12} className="fill-current">
        {DECIBELS.map((db) => (
          <text key={db} x={plot.left - 5} y={toY(plot, db) + 4} textAnchor="end">
            {signed(db)}
          </text>
        ))}
        {HERTZ.map((hz) => (
          <text
            key={hz}
            x={hz === 2000 ? plot.right + 4 : toX(plot, hz)}
            y={plot.base + 17}
            textAnchor={hz === 2000 ? "end" : "middle"}
          >
            {hz === 2000 ? "2000\u00a0Hz" : hz}
          </text>
        ))}
      </g>
    </>
  );
}

const VIEW = { width: 360, height: 328 };
/** The vessel: where the ear is, its axis, and how many units a centimetre has, along and across alike. */
const EAR_X = 66;
const AXIS_Y = 86;
const CM = 4.2;
const SLICES = 44;
const GAIN: Plot = { left: 36, right: 350, top: 172, base: 306 };
/** The coiled shell in the corner: its middle, how large it is drawn, its turns and the discs it is made of. */
const COIL = { x: 322, y: 30, size: 24, turns: 4, discs: 64 };

/** The shell as it lies on the beach: a cone wound up in four turns, drawn as discs that grow. */
function Coil({ held }: { held: Held }) {
  const hue = useChartHue();
  // An Archimedean spiral of four turns is 4π times as long as its last radius.
  const radius = held.length_cm / (4 * Math.PI);
  const unit = COIL.size / (radius + held.mouth_cm / 2);
  return (
    <g stroke="currentColor" strokeWidth={0.8}>
      {Array.from({ length: COIL.discs }, (_, i) => {
        const share = (i + 1) / COIL.discs;
        const angle = 2 * Math.PI * COIL.turns * share;
        const at = radius * share * unit;
        const place = {
          cx: COIL.x + at * Math.cos(angle),
          cy: COIL.y + at * Math.sin(angle),
          r: (held.mouth_cm / 2) * share ** 2 * unit,
        };
        return (
          <g key={i}>
            <circle {...place} fill="var(--bg-surface-2)" />
            <circle {...place} fill={hue(1)} fillOpacity={0.15 + 0.3 * share} />
          </g>
        );
      })}
    </g>
  );
}

/** The head, the gap, and the vessel, its colour as strong as the air's pressure swings there at the strongest tone. */
function AtTheEar({ held, strongest }: { held: Held; strongest: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.seashell.scene.${key}`, o);
  const shell = held.vessel === "shell";
  const mouthX = EAR_X + 3 + 2.2 * held.opening_cm2;
  const length = held.length_cm * CM;
  const half = (held.mouth_cm / 2) * CM;
  const halfAt = (share: number) => (shell ? half * share : half);
  const endX = mouthX + length;
  const gapX = (EAR_X + mouthX) / 2 + 1;
  return (
    <g>
      <path
        d={`M0,${AXIS_Y - 58} Q58,${AXIS_Y - 48} 58,${AXIS_Y} Q58,${AXIS_Y + 48} 0,${AXIS_Y + 58} Z`}
        fill={hue(3)}
        fillOpacity={0.25}
      />
      <path
        d={`M56,${AXIS_Y - 15} Q68,${AXIS_Y - 17} 66,${AXIS_Y - 4} Q65,${AXIS_Y + 6} 57,${AXIS_Y + 13}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {Array.from({ length: SLICES }, (_, i) => {
        // From the closed end to the mouth.
        const [from, to] = [i / SLICES, (i + 1) / SLICES];
        const [x1, x2] = [endX - from * length, endX - to * length];
        const [h1, h2] = [halfAt(from), halfAt(to)];
        return (
          <polygon
            key={i}
            points={`${x1},${AXIS_Y - h1} ${x2},${AXIS_Y - h2} ${x2},${AXIS_Y + h2} ${x1},${AXIS_Y + h1}`}
            fill={hue(1)}
            fillOpacity={0.08 + 0.8 * pressureShare(held, strongest, (from + to) / 2)}
          />
        );
      })}
      <polyline
        points={`${mouthX},${AXIS_Y - half} ${endX},${AXIS_Y - halfAt(0)} ${endX},${AXIS_Y + halfAt(0)} ${mouthX},${AXIS_Y + half}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path
        d={`M${gapX},24 V${AXIS_Y - half - 6} m-4,-6 l4,6 l4,-6`}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {shell && <Coil held={held} />}
      <g fontSize={12} className="fill-current">
        <text x={3} y={AXIS_Y + 4}>
          {s("ear")}
        </text>
        <text x={EAR_X} y={17}>
          {s("noise")}
        </text>
        {shell && (
          <text x={COIL.x - COIL.size - 6} y={42} textAnchor="end">
            {s("coiled")}
          </text>
        )}
        <text x={EAR_X} y={AXIS_Y + 42}>
          {s("pressure", { hz: formatNumber(strongest, 0, locale) })}
        </text>
      </g>
    </g>
  );
}

/** What is held to the ear, and what it makes louder and softer. */
export function EarView({ held }: { held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { found, line, strongest } = useMemo(() => {
    const all = tones(held);
    const { strongest_hz: hz, strongest_db: db } = figures(held);
    return { found: all, line: curve(GAIN, held, all), strongest: { hz, db } };
  }, [held]);
  const naught = toY(GAIN, 0);
  const labelX = Math.max(GAIN.left + 24, Math.min(GAIN.right - 28, toX(GAIN, Math.max(FROM_HZ, strongest.hz))));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.seashell.view_ear")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <AtTheEar held={held} strongest={strongest.hz} />
      <Axes plot={GAIN} />
      <polygon points={`${GAIN.left},${naught} ${line} ${GAIN.right},${naught}`} fill={hue(1)} fillOpacity={0.2} />
      <polyline points={line} fill="none" stroke={hue(1)} strokeWidth={2.2} strokeLinejoin="round" />
      {found
        .filter(({ hz, db }) => db >= RAISED_DB && hz >= FROM_HZ)
        .map(({ hz, db }) => (
          <circle key={hz} cx={toX(GAIN, hz)} cy={toY(GAIN, db)} r={3.6} fill={hue(1)} />
        ))}
      <g fontSize={12} className="fill-current">
        <text x={8} y={156}>
          {t("experiments.seashell.scene.louder")}
        </text>
        <text
          x={labelX}
          y={toY(GAIN, strongest.db) - 8}
          textAnchor="middle"
          fontWeight={600}
          stroke="var(--bg-surface-2)"
          strokeWidth={4}
          paintOrder="stroke"
        >
          {`${formatNumber(strongest.hz, 0, locale)}\u00a0Hz`}
        </text>
      </g>
    </svg>
  );
}

const BARS = { width: 360, height: 218, left: 36, right: 350, top: 48, base: 190, low: -20, high: 90 };
const LEVELS = [-20, 0, 20, 40, 60, 80];
/** Which bars carry their frequency, by their place. */
const NAMED: Record<number, string> = { 0: "100", 3: "200", 7: "500", 10: "1000", 13: "2000\u00a0Hz" };
const barY = (db: number) =>
  BARS.base -
  ((Math.max(BARS.low, Math.min(BARS.high, db)) - BARS.low) / (BARS.high - BARS.low)) * (BARS.base - BARS.top);

/** The noise at the ear in thirds of an octave, the room's, and what it takes to be heard. */
export function BandChart({ held }: { held: Held }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.seashell.chart.${key}`);
  const thirds = useMemo(() => bands(held), [held]);
  const slot = (BARS.right - BARS.left) / thirds.length;
  const middle = (i: number) => BARS.left + (i + 0.5) * slot;
  const room = barY(thirds[0].room_db);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.seashell.view_bands")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LEVELS.map((db) => (
        <line
          key={db}
          x1={BARS.left}
          y1={barY(db)}
          x2={BARS.right}
          y2={barY(db)}
          stroke="currentColor"
          strokeOpacity={db === BARS.low ? 0.8 : 0.2}
        />
      ))}
      {thirds.map(({ hz, ear_db, quiet_db }, i) => {
        const heard = ear_db >= quiet_db;
        return (
          <rect
            key={hz}
            x={middle(i) - slot / 2 + 2}
            y={barY(ear_db)}
            width={slot - 4}
            height={BARS.base - barY(ear_db)}
            fill={heard ? hue(1) : "currentColor"}
            fillOpacity={heard ? 0.6 : 0.2}
          />
        );
      })}
      <line x1={BARS.left} y1={room} x2={BARS.right} y2={room} stroke={hue(0)} strokeWidth={2} strokeDasharray="6 4" />
      <polyline
        points={thirds.map(({ quiet_db }, i) => `${middle(i).toFixed(1)},${barY(quiet_db).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.4}
      />
      <rect x={BARS.left} y={5} width={16} height={9} fill={hue(1)} fillOpacity={0.6} />
      <line x1={BARS.left} y1={27} x2={BARS.left + 16} y2={27} stroke={hue(2)} strokeWidth={2.4} />
      <line x1={196} y1={10} x2={212} y2={10} stroke={hue(0)} strokeWidth={2} strokeDasharray="6 4" />
      <g fontSize={12} className="fill-current">
        <text x={BARS.left + 22} y={14}>
          {c("at_ear")}
        </text>
        <text x={BARS.left + 22} y={31}>
          {c("threshold")}
        </text>
        <text x={218} y={14}>
          {c("room")}
        </text>
        <text x={BARS.left - 5} y={barY(BARS.high) + 1} textAnchor="end">
          dB
        </text>
        {LEVELS.map((db) => (
          <text key={db} x={BARS.left - 5} y={barY(db) + 4} textAnchor="end">
            {String(db).replace("-", "−")}
          </text>
        ))}
        {Object.entries(NAMED).map(([place, name]) => (
          <text
            key={place}
            x={place === "13" ? BARS.right + 4 : middle(Number(place))}
            y={BARS.base + 17}
            textAnchor={place === "13" ? "end" : "middle"}
          >
            {name}
          </text>
        ))}
      </g>
    </svg>
  );
}

const PAIR = { width: 360, height: 226 };
const BOTH: Plot = { left: 36, right: 350, top: 50, base: 204 };

/** The shell and the cup, each as the page starts it. */
export function VesselsChart({ held }: { held: Held }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lines = useMemo(
    () => [held, { ...held, ...CUP }].map((one) => ({ vessel: one.vessel, points: curve(BOTH, one, tones(one)) })),
    [held],
  );
  return (
    <svg
      viewBox={`0 0 ${PAIR.width} ${PAIR.height}`}
      role="img"
      aria-label={t("experiments.seashell.view_vessels")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes plot={BOTH} />
      {lines.map(({ vessel, points }, i) => (
        <g key={vessel} stroke={hue(vessel === "shell" ? 1 : 0)} strokeWidth={2.2} fill="none">
          <polyline points={points} strokeLinejoin="round" strokeDasharray={vessel === "cup" ? "7 3" : undefined} />
          <line
            x1={BOTH.left}
            y1={12 + 17 * i}
            x2={BOTH.left + 24}
            y2={12 + 17 * i}
            strokeDasharray={vessel === "cup" ? "7 3" : undefined}
          />
        </g>
      ))}
      <g fontSize={12} className="fill-current">
        {lines.map(({ vessel }, i) => (
          <text key={vessel} x={BOTH.left + 32} y={16 + 17 * i}>
            {t(`experiments.seashell.chart.${vessel}`)}
          </text>
        ))}
        <text x={8} y={16}>
          dB
        </text>
      </g>
    </svg>
  );
}
