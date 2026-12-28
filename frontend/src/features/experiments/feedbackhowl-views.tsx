/**
 * The drawings of the page `feedbackhowl`: `HowlView` (loudspeaker, microphone and amplifier, the sound on its way, and under them how
 * strong each fitting tone is at this moment) and `LoopChart` (what every tone gains or loses in one turn). The page
 * (`feedbackhowl-page.tsx`) holds the state and the play, `feedbackhowl-sections.tsx` the text below it. Every tone, level and gain drawn
 * is the port's (`simulate/feedbackhowl.ts`); the distance is drawn squeezed, and the caption says so.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, levels, loopDb, RANGES, TOP_HZ, tones, type Setup } from "./simulate/feedbackhowl";
import { STAGE, VIEW_FRAME } from "./stage";

/** Words that a line may cross stand on the frame's ground. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;
const KILOHERTZ = [0, 2, 4, 6, 8];
/** Both plots share their left and right ends. */
const PLOT = { left: 40, right: 346 };
const toX = (hz: number) => PLOT.left + (hz / TOP_HZ) * (PLOT.right - PLOT.left);
const minus = (db: number) => String(db).replace("-", "−");

/** The whole drawing in its own units: the scene above, the tones' levels below. */
const VIEW = { width: 360, height: 288 };
/** The loudspeaker's front, the height of the sound's way, and where the microphone's head stands at both ends of its slider. */
const FRONT_X = 58;
const WAY_Y = 62;
const HEAD = { near: 112, far: 300 };
const HANDLE = 36;
const AMPLIFIER = { x: 146, y: 108, width: 72, height: 22 };
const BARS = { top: 168, base: 258, low: -80 };

/** The microphone's head: the slider's logarithm laid over the way. */
function headX(distance_m: number): number {
  const [low, high] = RANGES.distance_m;
  return HEAD.near + (Math.log(distance_m / low) / Math.log(high / low)) * (HEAD.far - HEAD.near);
}

/** The kilohertz under a plot. */
function Hertz({ base }: { base: number }) {
  return KILOHERTZ.map((khz) => (
    <text key={khz} x={toX(1000 * khz)} y={base + 17} textAnchor={khz === 8 ? "end" : "middle"}>
      {khz === 8 ? "8 kHz" : khz}
    </text>
  ));
}

/** Loudspeaker, microphone, amplifier and the cable between them; one front of the sound on its way for each turn. */
function Scene({ setup, turns, loudest }: { setup: Setup; turns: number; loudest: number }) {
  const hue = useChartHue();
  const locale = useLocale();
  const x = headX(setup.distance_m);
  const turned = (setup.angle_deg * Math.PI) / 180;
  const end = { x: x + HANDLE * Math.cos(turned), y: WAY_Y + HANDLE * Math.sin(turned) };
  const way = (turns % 1) * (x - FRONT_X);
  const open = Math.asin(Math.min(0.7, 38 / Math.max(way, 1)));
  const [dx, dy] = [way * Math.cos(open), way * Math.sin(open)];
  // From a rustle to the loudspeaker's limit.
  const strength = Math.max(0, Math.min(1, 1 + loudest / 60));
  const middle = AMPLIFIER.y + AMPLIFIER.height / 2;
  // The cable reaches the amplifier from the right, over its box where the handle ends to the left of it.
  const bend = {
    x: Math.max(end.x + 14 * Math.cos(turned), 250),
    y: end.x < AMPLIFIER.x + AMPLIFIER.width ? 100 : middle,
  };
  return (
    <g>
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeOpacity={0.5}>
        <path d={`M${end.x},${end.y} Q${bend.x},${bend.y} ${AMPLIFIER.x + AMPLIFIER.width},${middle}`} />
        <path d={`M${AMPLIFIER.x},${middle} H36 V96`} />
      </g>
      <rect {...AMPLIFIER} rx={4} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <text
        x={AMPLIFIER.x + AMPLIFIER.width / 2}
        y={middle + 4}
        textAnchor="middle"
        fontSize={12}
        className="fill-current"
      >
        {`${formatNumber(setup.gain_db, 1, locale)}\u00a0dB`}
      </text>
      <rect x={16} y={28} width={40} height={68} rx={4} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={36} cy={44} r={7} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={36} cy={74} r={15} fill={hue(1)} fillOpacity={0.15 + 0.75 * strength} stroke="currentColor" />
      {way > 1 && (
        <path
          d={`M${FRONT_X + dx},${WAY_Y - dy} A${way},${way} 0 0 1 ${FRONT_X + dx},${WAY_Y + dy}`}
          fill="none"
          stroke={hue(1)}
          strokeWidth={2 + 3 * strength}
          strokeOpacity={0.35 + 0.65 * strength}
          strokeLinecap="round"
        />
      )}
      <line x1={x} y1={WAY_Y} x2={end.x} y2={end.y} stroke="currentColor" strokeWidth={8} strokeLinecap="round" />
      <circle cx={x} cy={WAY_Y} r={9} fill={hue(0)} stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** How strong each fitting tone is now; the one that wins in colour. */
function Tones({ setup, now }: { setup: Setup; now: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const hertz = useMemo(() => tones(setup), [setup]);
  const { swings, spacing_hz } = figures(setup);
  const y = (db: number) => BARS.top + (db / BARS.low) * (BARS.base - BARS.top);
  const width = Math.min(5, Math.max(1, 0.4 * (toX(spacing_hz) - PLOT.left)));
  return (
    <g>
      <line x1={PLOT.left} y1={BARS.base} x2={PLOT.right} y2={BARS.base} stroke="currentColor" strokeOpacity={0.6} />
      <line
        x1={PLOT.left}
        y1={BARS.top}
        x2={PLOT.right}
        y2={BARS.top}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="5 4"
      />
      {hertz.map((hz, i) =>
        now[i] <= BARS.low || i === swings - 1 ? null : (
          <line
            key={i}
            x1={toX(hz)}
            y1={BARS.base}
            x2={toX(hz)}
            y2={y(now[i])}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeWidth={width}
          />
        ),
      )}
      {now[swings - 1] > BARS.low && (
        <line
          x1={toX(hertz[swings - 1])}
          y1={BARS.base}
          x2={toX(hertz[swings - 1])}
          y2={y(now[swings - 1])}
          stroke={hue(1)}
          strokeWidth={Math.max(3, width)}
        />
      )}
      <g fontSize={12} className="fill-current">
        <text x={PLOT.left} y={BARS.top - 9}>
          {t("experiments.feedbackhowl.scene.bars")}
        </text>
        {[0, BARS.low / 2, BARS.low].map((db) => (
          <text key={db} x={PLOT.left - 5} y={y(db) + 4} textAnchor="end">
            {minus(db)}
          </text>
        ))}
        <text x={PLOT.left - 5} y={y(BARS.low / 4) + 4} textAnchor="end">
          dB
        </text>
        <Hertz base={BARS.base} />
      </g>
    </g>
  );
}

/** The loop after `turns` turns of the sound. */
export function HowlView({ setup, turns }: { setup: Setup; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const now = levels(setup, turns);
  const whole = Math.floor(turns);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.feedbackhowl.view_howl")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Scene setup={setup} turns={turns} loudest={Math.max(...now)} />
      <Tones setup={setup} now={now} />
      <text x={VIEW.width - 10} y={18} textAnchor="end" fontSize={12} className="fill-current tabular-nums">
        {t("experiments.feedbackhowl.scene.turn", {
          turns: String(whole),
          time: formatNumber(1000 * whole * figures(setup).turn_s, 1, locale),
        })}
      </text>
    </svg>
  );
}

const LOOP = { width: 360, height: 218, top: 34, base: 188, low: -60, high: 30 };
const DECIBELS = [30, 0, -30, -60];
const loopY = (db: number) => LOOP.top + ((LOOP.high - db) / (LOOP.high - LOOP.low)) * (LOOP.base - LOOP.top);

/** What a tone gains or loses in one turn, over its frequency; dots where a whole number of swings fits. */
export function LoopChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { curve, dots } = useMemo(
    () => ({
      curve: Array.from({ length: 159 }, (_, i) => 100 + 50 * i)
        .map((hz) => [hz, loopDb(setup, hz)] as const)
        .filter(([, db]) => db >= LOOP.low),
      dots: tones(setup).map((hz) => [hz, loopDb(setup, hz)] as const),
    }),
    [setup],
  );
  const { swings, spacing_hz } = figures(setup);
  const radius = Math.min(4, Math.max(1.4, 0.35 * (toX(spacing_hz) - PLOT.left)));
  const [bestHz, bestDb] = dots[swings - 1];
  return (
    <svg
      viewBox={`0 0 ${LOOP.width} ${LOOP.height}`}
      role="img"
      aria-label={t("experiments.feedbackhowl.view_loop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={PLOT.left}
        y={LOOP.top}
        width={PLOT.right - PLOT.left}
        height={loopY(0) - LOOP.top}
        fill={hue(1)}
        fillOpacity={0.12}
      />
      {DECIBELS.map((db) => (
        <line
          key={db}
          x1={PLOT.left}
          y1={loopY(db)}
          x2={PLOT.right}
          y2={loopY(db)}
          stroke="currentColor"
          strokeOpacity={db === 0 ? 0.9 : 0.2}
        />
      ))}
      <polyline
        points={curve.map(([hz, db]) => `${toX(hz).toFixed(1)},${loopY(db).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {dots.map(([hz, db], i) =>
        db < LOOP.low ? null : <circle key={i} cx={toX(hz)} cy={loopY(db)} r={radius} fill={hue(0)} />,
      )}
      <circle cx={toX(bestHz)} cy={loopY(bestDb)} r={5.5} fill={hue(1)} />
      <g fontSize={12} className="fill-current">
        <text x={PLOT.left} y={18}>
          {t("experiments.feedbackhowl.chart.loop")}
        </text>
        <text x={PLOT.right - 6} y={LOOP.top + 15} textAnchor="end" {...HALO}>
          {t("experiments.feedbackhowl.chart.grows")}
        </text>
        <text x={PLOT.right - 6} y={LOOP.base - 8} textAnchor="end" {...HALO}>
          {t("experiments.feedbackhowl.chart.fades")}
        </text>
        {DECIBELS.map((db) => (
          <text key={db} x={PLOT.left - 5} y={loopY(db) + 4} textAnchor="end">
            {db > 0 ? `+${db}` : minus(db)}
          </text>
        ))}
        <text x={PLOT.left - 5} y={loopY(15) + 4} textAnchor="end">
          dB
        </text>
        <Hertz base={LOOP.base} />
      </g>
    </svg>
  );
}
