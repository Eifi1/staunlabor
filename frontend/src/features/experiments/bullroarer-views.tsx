/**
 * The drawings of the page on the board that roars: `WhirlView`, `ToneChart`, `TrickView`. The page holds the state and the play,
 * `bullroarer-sections.tsx` the text below. Every number drawn is the port's (`simulate/bullroarer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PATH_M, RUN_S, SLAT_M, type Moment, type Roarer, type RoarerFigures } from "./simulate/bullroarer";
import { STAGE, VIEW_FRAME } from "./stage";

/** The slat and its waves are drawn this many times slower than they run; the arm and the cord at their own pace. */
export const SLOWER = 60;

const SLAT_HUE = 1;
const TONE_HUE = 2;
const CORD_HUE = 4;
const FONT = 11;

/** The scene in its own units: the hand and the path's radius on the left; the slat's cross-section in its circle and the cord's bar on the right. */
const SCENE = {
  width: 360,
  height: 226,
  hand: { x: 98, y: 102 },
  path: 74,
  lens: { x: 268, y: 98, r: 76 },
  bar: { y: 210, half: 68 },
};
/** Half the slat's width in the circle, units per mm; the distance from one drawn wave to the next. */
const HALF_PER_MM = 0.24;
const WAVE = 19;

/** The player, a plain figure holding the cord's end up. */
function Player() {
  const { x, y } = SCENE.hand;
  return (
    <g stroke="currentColor" strokeWidth={3} strokeLinecap="round" fill="none" aria-hidden>
      <circle cx={x - 20} cy={y + 20} r={8} />
      <path d={`M${x - 20},${y + 29} V${y + 70} L${x - 29},${y + 106} M${x - 20},${y + 70} L${x - 11},${y + 106}`} />
      <path d={`M${x - 20},${y + 38} L${x},${y} M${x - 20},${y + 38} L${x - 30},${y + 62}`} />
    </g>
  );
}

/** The slat on its cord, as it comes round. */
function Whirl({ roarer, now }: { roarer: Roarer; now: Moment }) {
  const hue = useChartHue();
  const { hand, path } = SCENE;
  const perM = path / PATH_M;
  const long = SLAT_M * perM;
  const wide = (roarer.width_mm / 1000) * perM;
  const face = Math.abs(Math.cos((2 * Math.PI * now.twist_turns) / SLOWER));
  const shown = Math.max(1.5, wide * face);
  const angle = (360 * roarer.arm_rpm * now.t) / 60 - 90;
  return (
    <g>
      <circle
        cx={hand.x}
        cy={hand.y}
        r={path}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 5"
      />
      <Player />
      <g transform={`translate(${hand.x} ${hand.y}) rotate(${angle.toFixed(2)})`}>
        <line x1={0} y1={0} x2={path - long / 2} y2={0} stroke={hue(CORD_HUE)} strokeWidth={1.5} />
        <rect x={path - long / 2} y={-shown / 2} width={long} height={shown} rx={1} fill={hue(SLAT_HUE)} />
      </g>
    </g>
  );
}

/** Looking along the slat: the wind it is dragged through, its turning and the waves it sends out, slowed. */
function Section({ roarer, now, full }: { roarer: Roarer; now: Moment; full: number }) {
  const hue = useChartHue();
  const { x, y, r } = SCENE.lens;
  const sent = now.waves / SLOWER;
  const half = HALF_PER_MM * roarer.width_mm;
  const angle = (2 * Math.PI * now.twist_turns) / SLOWER;
  const [dx, dy] = [half * Math.sin(angle), half * Math.cos(angle)];
  const strength = Math.min(1, now.level_db / full);
  const rings = Array.from({ length: Math.min(Math.floor(sent), Math.ceil(r / WAVE)) }, (_, i) => (sent % 1) + i);
  return (
    <g>
      {rings.map((k, i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={Math.min(r, k * WAVE)}
          fill="none"
          stroke={hue(TONE_HUE)}
          strokeWidth={2.5}
          strokeOpacity={strength * Math.max(0, 1 - (k * WAVE) / r)}
        />
      ))}
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      {[-34, 0, 34].map((dyWind) => (
        <path
          key={dyWind}
          d={`M${x - 60},${y + dyWind} h22 m-6,-4 l6,4 l-6,4`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <line
        x1={x - dx}
        y1={y + dy}
        x2={x + dx}
        y2={y - dy}
        stroke={hue(SLAT_HUE)}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle cx={x + dx} cy={y - dy} r={2} className="fill-current" />
    </g>
  );
}

/**
 * The player seen from the front, the slat going round at its own pace; beside it the slat's cross-section in the wind with the waves it
 * sends out, slowed; under that how far the cord is twisted, to either side.
 */
export function WhirlView({ roarer, shown, now }: { roarer: Roarer; shown: RoarerFigures; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.bullroarer.scene.${key}`, values);
  const { lens, bar } = SCENE;
  const most = 1.1 * Math.max(shown.wound_turns ?? 0, shown.hold_turns);
  const reach = bar.half * Math.max(-1, Math.min(1, now.twist_turns / most));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bullroarer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Whirl roarer={roarer} now={now} />
      <Section roarer={roarer} now={now} full={shown.level_db} />
      <text x={lens.x} y={14} fontSize={FONT} textAnchor="middle" className="fill-current">
        {v("along")}
      </text>
      <text x={lens.x} y={bar.y - 13} fontSize={FONT} textAnchor="middle" className="fill-current">
        {v("cord", { turns: formatNumber(Math.abs(now.twist_turns), 0, locale) })}
      </text>
      <rect
        x={lens.x - bar.half}
        y={bar.y - 5}
        width={2 * bar.half}
        height={10}
        rx={2}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <rect x={lens.x + Math.min(0, reach)} y={bar.y - 5} width={Math.abs(reach)} height={10} fill={hue(CORD_HUE)} />
      <line x1={lens.x} y1={bar.y - 8} x2={lens.x} y2={bar.y + 8} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The chart's frame, in its own units, and how far over the steady tone it reaches. */
const CHART = { width: 360, height: 178, left: 40, right: 350, top: 28, base: 140, over: 1.3 };
/** Every which moment is drawn: a tenth of a second apart. */
const EVERY = 10;

/** The tone over the half minute: what is still to come faint, what has been heard dark; dashed the tone without the cord's pull. */
export function ToneChart({ moments, shown, index }: { moments: Moment[]; shown: RoarerFigures; index: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bullroarer.chart.${key}`);
  const x = (s: number) => CHART.left + (s / RUN_S) * (CHART.right - CHART.left);
  const y = (hz: number) => CHART.base - (hz / (CHART.over * shown.tone_hz)) * (CHART.base - CHART.top);
  const place = (m: Moment) => `${x(m.t).toFixed(1)},${y(2 * Math.abs(m.spin_hz)).toFixed(1)}`;
  const drawn = moments.filter((_, i) => i % EVERY === 0);
  const past = [...drawn.slice(0, Math.floor(index / EVERY) + 1), moments[index]];
  const steady = y(shown.tone_hz);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bullroarer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top - 6} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={steady} x2={CHART.right} y2={steady} stroke="currentColor" strokeDasharray="4 4" />
      <polyline
        points={drawn.map(place).join(" ")}
        fill="none"
        stroke={hue(TONE_HUE)}
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />
      <polyline points={past.map(place).join(" ")} fill="none" stroke={hue(TONE_HUE)} strokeWidth={2.5} />
      <circle cx={x(moments[index].t)} cy={y(2 * Math.abs(moments[index].spin_hz))} r={4} fill={hue(TONE_HUE)} />
      <g fontSize={FONT} className="fill-current">
        <text x={4} y={14}>
          {c("tone")}
        </text>
        <line x1={150} y1={10} x2={172} y2={10} stroke="currentColor" strokeDasharray="4 4" />
        <text x={178} y={14}>
          {c("free")}
        </text>
        <text x={CHART.left - 5} y={steady + 4} textAnchor="end">
          {formatNumber(shown.tone_hz, 0, locale)}
        </text>
        <text x={CHART.left - 5} y={CHART.base + 4} textAnchor="end">
          0
        </text>
        {[0, 10, 20, 30].map((s) => (
          <text key={s} x={x(s)} y={CHART.base + 15} textAnchor="middle">
            {s}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("time")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing: nine poses of one whole turn, and the pressure in front of the slat under them. */
const TRICK = { width: 360, height: 176, first: 56, step: 34, y: 46, half: 17, wave: 118, swing: 24 };

/** One turn of the slat, eighth by eighth, and the two waves of pressure it makes: a crest each time it stands broadside on to the wind. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { first, step, y, half, wave, swing } = TRICK;
  const last = first + 8 * step;
  const curve = Array.from({ length: 97 }, (_, i) => {
    const turn = i / 96;
    return `${(first + turn * 8 * step).toFixed(1)},${(wave - swing * Math.cos(4 * Math.PI * turn)).toFixed(1)}`;
  });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.bullroarer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-12, 0, 12].map((dy) => (
        <path
          key={dy}
          d={`M8,${y + dy} h20 m-5,-3.5 l5,3.5 l-5,3.5`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      {Array.from({ length: 9 }, (_, i) => {
        const angle = (i * Math.PI) / 4;
        const [dx, dy] = [half * Math.sin(angle), half * Math.cos(angle)];
        const x = first + i * step;
        return (
          <g key={i}>
            <line
              x1={x - dx}
              y1={y + dy}
              x2={x + dx}
              y2={y - dy}
              stroke={hue(SLAT_HUE)}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <circle cx={x + dx} cy={y - dy} r={2} className="fill-current" />
          </g>
        );
      })}
      <line x1={first} y1={wave} x2={last} y2={wave} stroke="currentColor" strokeOpacity={0.4} />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(TONE_HUE)} strokeWidth={2.5} />
      <g fontSize={FONT} className="fill-current">
        <text x={4} y={14}>
          {t("experiments.bullroarer.trick.wind")}
        </text>
        <text x={4} y={84}>
          {t("experiments.bullroarer.trick.pressure")}
        </text>
        <text x={(first + last) / 2} y={TRICK.height - 8} textAnchor="middle">
          {t("experiments.bullroarer.trick.turn")}
        </text>
      </g>
      <path d={`M${first},${wave + swing + 6} v6 H${last} v-6`} fill="none" stroke="currentColor" strokeOpacity={0.6} />
    </svg>
  );
}
