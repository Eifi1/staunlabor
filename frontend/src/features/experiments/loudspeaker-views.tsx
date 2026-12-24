/**
 * The drawings of the singing coil's page: `SceneView`, `ResponseChart`, `TrickView`.
 *
 * Apart from `loudspeaker-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `loudspeaker-sections.tsx` the text below it, and this file the drawings. Each view's own comment
 * says what it shows. Every number drawn is the port's (`simulate/loudspeaker.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HIGHEST_HZ,
  LARGEST_L,
  LIMIT_MM,
  LOWEST_HZ,
  SMALLEST_L,
  figures,
  type LoudspeakerFigures,
  type Setup,
} from "./simulate/loudspeaker";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the front the driver sits in, the axis, the box's top and bottom, the cone's half width. */
const SCENE = { width: 560, height: 280, front: 300, axis: 142, top: 34, bottom: 250, rim: 60 } as const;
/** How far the cone is drawn out at its limit of travel; the root lets small motions still be seen. */
const FARTHEST = 14;
const SOUND_HUE = 2;
const COIL_HUE = 4;
const WALL_HUE = 1;

const drawnTravel = (mm: number) => FARTHEST * Math.sqrt(Math.min(1, mm / LIMIT_MM));
/** The box's depth: from just behind the magnet to nearly the drawing's edge, by the logarithm of its volume. */
const depthOf = (litres: number) => 112 + (168 * Math.log(litres / SMALLEST_L)) / Math.log(LARGEST_L / SMALLEST_L);
/** The drawn length of a wave: shorter the higher the tone, far from the true metres. */
const waveOf = (hz: number) => 84 - (60 * Math.log(hz / LOWEST_HZ)) / Math.log(HIGHEST_HZ / LOWEST_HZ);

/** The box, its air the denser the further the cone is in; or the wall with a room behind it. */
function Housing({ setup, shift }: { setup: Setup; shift: number }) {
  const hue = useChartHue();
  const { front, top, bottom, axis, rim } = SCENE;
  const box = setup.mount === "box";
  const left = front - depthOf(setup.box_l);
  // Shut-up air gives way less the smaller the box: its tint swings more.
  const dense = 0.2 - (0.16 * shift * depthOf(SMALLEST_L)) / (FARTHEST * depthOf(setup.box_l));
  return (
    <g>
      {box && (
        <>
          <rect x={left} y={top} width={front - left} height={bottom - top} fill={hue(SOUND_HUE)} fillOpacity={dense} />
          <path
            d={`M${front},${top} H${left} V${bottom} H${front}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </>
      )}
      {[
        [box ? top : 0, axis - rim - 6],
        [axis + rim + 6, box ? bottom : SCENE.height],
      ].map(([from, to]) => (
        <line key={from} x1={front} y1={from} x2={front} y2={to} stroke="currentColor" strokeWidth={box ? 5 : 9} />
      ))}
    </g>
  );
}

/** The driver cut open: the magnet and its iron, still; coil and cone, moved out by `shift`; the arrow of the push. */
function Driver({ shift, push }: { shift: number; push: number }) {
  const hue = useChartHue();
  const { front, axis, rim } = SCENE;
  const sides = [-1, 1] as const;
  const tip = 284 + 20 * push;
  return (
    <g>
      <g className="fill-current" fillOpacity={0.55}>
        <rect x={208} y={axis - 42} width={12} height={84} />
        <rect x={220} y={axis - 9} width={28} height={18} />
        {sides.map((side) => (
          <rect key={side} x={238} y={side < 0 ? axis - 42 : axis + 20} width={10} height={22} />
        ))}
      </g>
      {sides.map((side) => (
        <g key={side} fill="none" stroke="currentColor">
          <rect
            x={220}
            y={side < 0 ? axis - 42 : axis + 24}
            width={18}
            height={18}
            fill="currentColor"
            fillOpacity={0.25}
          />
          <path d={`M248,${axis + side * 40} L${front},${axis + side * (rim + 6)}`} strokeWidth={2} />
          {/* The spider and the surround: the two springs that lead the cone. */}
          <path
            d={`M${258 + shift},${axis + side * 15} q4,${side * 4} 0,${side * 8} t${-shift},${side * 20}`}
            strokeWidth={1.4}
          />
          <path
            d={`M${front},${axis + side * (rim + 5)} Q${front + 6 + shift / 2},${axis + side * (rim - 1)} ${front - 2 + shift},${axis + side * (rim - 7)}`}
            strokeWidth={2.4}
          />
          <path
            d={`M${264 + shift},${axis + side * 14} L${front - 2 + shift},${axis + side * (rim - 7)}`}
            strokeWidth={3}
          />
          <line x1={232 + shift} y1={axis + side * 14} x2={264 + shift} y2={axis + side * 14} strokeWidth={1.4} />
          <rect x={231 + shift} y={axis + side * 14 - 2.5} width={24} height={5} fill={hue(COIL_HUE)} stroke="none" />
        </g>
      ))}
      <path
        d={`M${264 + shift},${axis - 14} Q${276 + shift},${axis} ${264 + shift},${axis + 14}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {Math.abs(push) > 0.12 && (
        <g stroke={hue(COIL_HUE)} strokeWidth={3} fill="none" strokeLinecap="round">
          <line x1={284 - 20 * push} y1={axis} x2={tip} y2={axis} />
          <path d={`M${tip - 6 * Math.sign(push)},${axis - 5} L${tip},${axis} l${-6 * Math.sign(push)},5`} />
        </g>
      )}
    </g>
  );
}

/** The sound's fronts going out from the cone, the stronger the louder. */
function Waves({ hz, level, turns }: { hz: number; level: number; turns: number }) {
  const hue = useChartHue();
  const long = waveOf(hz);
  const strong = Math.min(1, Math.max(0.12, (level - 50) / 45));
  const first = 78 + (((turns % 1) + 1) % 1) * long;
  const radii = Array.from({ length: 9 }, (_, k) => first + k * long).filter((r) => r < 236);
  return (
    <g fill="none" stroke={hue(SOUND_HUE)} strokeWidth={2.5}>
      {radii.map((r, k) => {
        const angle = Math.min(0.85, Math.asin(Math.min(1, 74 / r)));
        const [x, y] = [SCENE.front + r * Math.cos(angle), r * Math.sin(angle)];
        return (
          <path
            key={k}
            d={`M${x.toFixed(1)},${(SCENE.axis - y).toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${x.toFixed(1)},${(SCENE.axis + y).toFixed(1)}`}
            strokeOpacity={strong * (1 - r / 270)}
          />
        );
      })}
    </g>
  );
}

/**
 * The loudspeaker cut open from the side, `turns` periods into its tone: the magnet with its iron, the coloured coil in
 * the gap and the cone it moves; an arrow for the push on the coil; the box behind, its depth growing with its volume
 * and its air tinted the darker the more it is squeezed, or the wall; the sound going out to the right. The motion is
 * drawn much larger and slower than it is. Top right the level at 1 m, bottom right the tone.
 */
export function SceneView({ setup, shown, turns }: { setup: Setup; shown: LoudspeakerFigures; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const angle = 2 * Math.PI * turns;
  const shift = drawnTravel(shown.travel_mm) * Math.sin(angle + shown.travel_phase);
  const push = Math.sin(angle + shown.current_phase);
  const s = (key: string) => t(`experiments.loudspeaker.scene.${key}`);
  const home = setup.mount === "box" ? `${s("box")}, ${formatNumber(setup.box_l, 0, locale)} L` : s("wall");
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.loudspeaker.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Housing setup={setup} shift={shift} />
      <Waves hz={setup.tone_hz} level={shown.level_db} turns={turns} />
      <Driver shift={shift} push={push} />
      <text x={286} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {home}
      </text>
      <text x={242} y={82} fontSize={14} textAnchor="middle" fill={hue(COIL_HUE)}>
        {s("coil")}
      </text>
      <text x={242} y={204} fontSize={14} textAnchor="middle" className="fill-current">
        {s("magnet")}
      </text>
      <text x={312} y={240} fontSize={14} className="fill-current">
        {s("cone")}
      </text>
      <text x={548} y={30} fontSize={24} fontWeight={700} textAnchor="end" fill={hue(SOUND_HUE)}>
        {`${formatNumber(shown.level_db, 1, locale)} dB`}
      </text>
      <text x={548} y={48} fontSize={14} textAnchor="end" className="fill-current">
        {s("at")}
      </text>
      <text x={548} y={268} fontSize={14} textAnchor="end" className="fill-current">
        {`${formatNumber(setup.tone_hz, 0, locale)} Hz`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 214, left: 34, right: 346, top: 34, base: 182 } as const;
const SPAN = Math.log(HIGHEST_HZ / LOWEST_HZ);
const TONES = Array.from({ length: 121 }, (_, i) => Math.min(HIGHEST_HZ, LOWEST_HZ * Math.exp((i * SPAN) / 120)));
const TICKS = [20, 50, 100, 200, 500];

/**
 * How loud each tone comes out at 1 m, at the voltage set: the reader's loudspeaker as the heavy line with a dot at the
 * tone set, the same driver in a wall dashed, and the resonance as an upright line. Fifty decibels high; what lies
 * under them runs along the foot.
 */
export function ResponseChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.loudspeaker.chart.${key}`, o);
  const now = figures(setup);
  const own = TONES.map((tone_hz) => figures({ ...setup, tone_hz }).level_db);
  const wall = TONES.map((tone_hz) => figures({ ...setup, tone_hz, mount: "wall" }).level_db);
  const high = Math.ceil(Math.max(...own, ...wall) / 10) * 10;
  const low = high - 50;
  const x = (hz: number) => CHART.left + (Math.log(hz / LOWEST_HZ) / SPAN) * (CHART.right - CHART.left);
  const y = (db: number) => CHART.base - ((Math.max(low, db) - low) / 50) * (CHART.base - CHART.top);
  const line = (levels: number[]) => TONES.map((f, i) => `${x(f).toFixed(1)},${y(levels[i]).toFixed(1)}`).join(" ");
  const boxed = setup.mount === "box";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.loudspeaker.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_db")}
      </text>
      <text x={CHART.right} y={12} fontSize={9} textAnchor="end" fill={hue(boxed ? SOUND_HUE : WALL_HUE)}>
        {boxed ? c("own", { litres: formatNumber(setup.box_l, 0, locale) }) : c("wall")}
      </text>
      {boxed && (
        <text x={CHART.right} y={24} fontSize={9} textAnchor="end" fill={hue(WALL_HUE)}>
          {c("wall_dashed")}
        </text>
      )}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 10, 20, 30, 40, 50].map((up) => (
        <g key={up}>
          <line
            x1={CHART.left}
            y1={y(low + up)}
            x2={CHART.right}
            y2={y(low + up)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 4} y={y(low + up) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(low + up, 0, locale)}
          </text>
        </g>
      ))}
      {TICKS.map((f) => (
        <text key={f} x={x(f)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(f, 0, locale)}
        </text>
      ))}
      <line
        x1={x(now.resonance_hz)}
        y1={CHART.top}
        x2={x(now.resonance_hz)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="2 3"
      />
      {boxed && (
        <polyline points={line(wall)} fill="none" stroke={hue(WALL_HUE)} strokeWidth={1.5} strokeDasharray="5 3" />
      )}
      <polyline points={line(own)} fill="none" stroke={hue(boxed ? SOUND_HUE : WALL_HUE)} strokeWidth={2.6} />
      <circle cx={x(setup.tone_hz)} cy={y(now.level_db)} r={4.5} fill={hue(COIL_HUE)} stroke="var(--bg-surface-2)" />
      <text x={CHART.right} y={CHART.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_hz")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units, and its four tones, an octave apart. */
const TRICK = { width: 360, height: 220, left: 72, step: 72, wide: 30 } as const;
const OCTAVES = [50, 100, 200, 400];

/**
 * Four tones, each an octave above the last, from the loudspeaker as the page starts it: above, how far the cone goes
 * each way, as bars that shrink to almost nothing; below, how loud it is, as bars that stay level.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.loudspeaker.trick.${key}`);
  const rows = OCTAVES.map((tone_hz, i) => ({
    tone_hz,
    x: TRICK.left + i * TRICK.step,
    at: figures({ ...setup, tone_hz }),
  }));
  const most = Math.max(...rows.map((row) => row.at.travel_mm));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.loudspeaker.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={13} fontSize={10} className="fill-current">
        {k("travel")}
      </text>
      <text x={6} y={115} fontSize={10} className="fill-current">
        {k("level")}
      </text>
      {rows.map(({ tone_hz, x, at }) => {
        const travel = (55 * at.travel_mm) / most;
        const loud = 0.58 * at.level_db;
        return (
          <g key={tone_hz} fontSize={10} textAnchor="middle">
            <rect x={x - TRICK.wide / 2} y={92 - travel} width={TRICK.wide} height={travel} fill={hue(COIL_HUE)} />
            <text x={x} y={88 - travel} className="fill-current">
              {`${formatNumber(at.travel_mm, 2, locale)} mm`}
            </text>
            <rect x={x - TRICK.wide / 2} y={190 - loud} width={TRICK.wide} height={loud} fill={hue(SOUND_HUE)} />
            <text x={x} y={186 - loud} className="fill-current">
              {`${formatNumber(at.level_db, 1, locale)} dB`}
            </text>
            <text x={x} y={206} className="fill-current">
              {`${tone_hz} Hz`}
            </text>
          </g>
        );
      })}
      {[92, 190].map((foot) => (
        <line key={foot} x1={40} y1={foot} x2={320} y2={foot} stroke="currentColor" />
      ))}
    </svg>
  );
}
