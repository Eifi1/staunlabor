/**
 * The drawings of the Catherine wheel's page: `WheelView`, `RunChart`, `BalanceChart`.
 *
 * The page (`firewheel-page.tsx`) holds the state and the play, `firewheel-sections.tsx` the text below it, and this file the drawings.
 * Every speed and torque drawn is the port's (`simulate/firewheel.ts`); the wheel's size and its sparks are only a picture.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, moment, type Moment, type Setup } from "./simulate/firewheel";
import { STAGE, VIEW_FRAME } from "./stage";

/** The night is dark in light mode too: its own colours. */
const NIGHT = {
  sky: "#070b1a",
  words: "#e6ebf7",
  wood: "#a9835a",
  rocket: "#d1495b",
  spark: "#ffd23f",
  core: "#fff4c2",
} as const;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The scene in its own units: the wheel's middle, the post's foot, the line of words. */
const SCENE = { width: 360, height: 340, x: 180, y: 158, foot: 312, words: 330, font: 14 } as const;
/** The light a rocket leaves behind it: what it drew in the last twentieth of a second, in so many pieces, each fainter. */
const TRAIL = { seconds: 1 / 20, pieces: 24 } as const;
const SPARKS = 16;

const f1 = (v: number) => v.toFixed(1);
/** The drawn radius: a wheel ten times as large is drawn twice as large. */
const drawnRadius = (radius_m: number) => 60 * (1 + Math.log10(radius_m / 0.1));

/** One rocket at the top of the wheel, blowing to the left as it runs to the right; the sparks fly on with `clock`. */
function Rocket({ r, burns, clock }: { r: number; burns: boolean; clock: number }) {
  return (
    <g transform={`translate(0 ${-r})`}>
      {burns && (
        <g strokeLinecap="round">
          {Array.from({ length: SPARKS }, (_, k) => {
            const way = (clock * 1.5 + k * 0.618) % 1;
            const angle = ((((k * 5) % SPARKS) / (SPARKS - 1) - 0.5) * 40 * Math.PI) / 180;
            const at = (part: number) => `${f1(-15 - 48 * part * Math.cos(angle))},${f1(48 * part * Math.sin(angle))}`;
            return (
              <path
                key={k}
                d={`M${at(way)} L${at(way + 0.12)}`}
                stroke={NIGHT.spark}
                strokeWidth={2}
                strokeOpacity={1 - way}
              />
            );
          })}
          <path d="M-13,-4 L-32,0 L-13,4 Z" fill={NIGHT.core} />
        </g>
      )}
      <rect x={-13} y={-5.5} width={26} height={11} rx={2} fill={NIGHT.rocket} />
    </g>
  );
}

/** The arc of light behind a rocket that stands at the top, brightest at the rocket. */
function Trail({ r, turn }: { r: number; turn: number }) {
  const step = (2 * Math.PI * turn) / TRAIL.pieces;
  const at = (k: number) => `${f1(-r * Math.sin(k * step))} ${f1(-r * Math.cos(k * step))}`;
  return (
    <g fill="none" stroke={NIGHT.spark} strokeWidth={4}>
      {Array.from({ length: TRAIL.pieces }, (_, k) => (
        <path
          key={k}
          d={`M${at(k)} A${f1(r)} ${f1(r)} 0 0 0 ${at(k + 1)}`}
          strokeOpacity={0.8 * (1 - k / TRAIL.pieces)}
        />
      ))}
    </g>
  );
}

/**
 * The wheel from the front, turning to the right, `angle` turns on from its start; the burning rockets with their sparks and trails, and
 * under it the turns a second and the rim's speed.
 */
export function WheelView({ setup, now, angle, clock }: { setup: Setup; now: Moment; angle: number; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const r = drawnRadius(setup.radius_m);
  const burns = now.push_nm > 0;
  const words = { turns: formatNumber(now.turns_s, 1, locale), speed: formatNumber(3.6 * now.rim_m_s, 0, locale) };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.firewheel.view_wheel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={NIGHT.sky} />
      <path
        d={`M${SCENE.x},${SCENE.y} V${SCENE.foot} M${SCENE.x - 34},${SCENE.foot} h68`}
        stroke="#5b6684"
        strokeWidth={6}
      />
      <g transform={`translate(${SCENE.x} ${SCENE.y}) rotate(${f1(360 * (angle % 1))})`}>
        {[0, 1].map((k) => (
          <g key={k} transform={`rotate(${180 * k})`}>
            <line y2={-r} stroke={NIGHT.wood} strokeWidth={1.5 + 0.3 * setup.bar_mm} />
            {burns && k < setup.rockets && <Trail r={r} turn={Math.min(1, now.turns_s * TRAIL.seconds)} />}
            <Rocket r={r} burns={burns && k < setup.rockets} clock={clock} />
          </g>
        ))}
        <circle r={5} fill={NIGHT.words} />
      </g>
      <g fontSize={SCENE.font} fill={NIGHT.words} className="tabular-nums">
        <text x={12} y={SCENE.words}>
          {t("experiments.firewheel.scene.turns", words)}
        </text>
        <text x={SCENE.width - 12} y={SCENE.words} textAnchor="end">
          {t("experiments.firewheel.scene.rim", words)}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' box in their own units. */
const BOX = { width: 360, height: 250, left: 46, right: 344, top: 34, base: 196, font: 12 } as const;

interface Tick {
  at: number;
  text: string;
}

function Axes({ across, up, along, high }: { across: Tick[]; up: Tick[]; along: string; high: string }) {
  return (
    <g fontSize={BOX.font} className="fill-current">
      {up.map(({ at, text }) => (
        <g key={text}>
          <path d={`M${BOX.left},${at} H${BOX.right}`} stroke="currentColor" strokeOpacity={0.15} />
          <text x={BOX.left - 6} y={at + 4} textAnchor="end">
            {text}
          </text>
        </g>
      ))}
      {across.map(({ at, text }) => (
        <text key={text} x={at} y={BOX.base + 17} textAnchor="middle">
          {text}
        </text>
      ))}
      <path d={`M${BOX.left},${BOX.top} V${BOX.base} H${BOX.right}`} fill="none" stroke="currentColor" />
      <text x={8} y={18}>
        {high}
      </text>
      <text x={BOX.right} y={BOX.base + 40} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const pathOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y], k) => `${k ? "L" : "M"}${f1(x)},${f1(y)}`).join(" ");

/** The round step that puts at most five marks under `most`. */
const stepUnder = (most: number) =>
  [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find((step) => most / step <= 5) ?? 1000;
const marks = (most: number, step: number) => Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);

/** The run's curve is drawn in this many steps. */
const STEPS = 160;

/** The turns a second over the whole run, the burning shaded, the balance dashed, a dot at this moment. */
export function RunChart({ setup, end, t: now }: { setup: Setup; end: number; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(setup), [setup]);
  const run = useMemo(
    () =>
      Array.from(
        { length: STEPS + 1 },
        (_, k) => [(end * k) / STEPS, moment(setup, (end * k) / STEPS).turns_s] as const,
      ),
    [setup, end],
  );
  // The curve's peak lies at the end of the burning, mostly between two of its steps.
  const peak: readonly [number, number] = [setup.burn_s, shown.out_turns_s];
  const curve = [...run.filter(([at]) => at < setup.burn_s), peak, ...run.filter(([at]) => at > setup.burn_s)];
  const near = shown.top_turns_s > 0 && shown.top_turns_s < 1.5 * shown.out_turns_s;
  const most = 1.12 * Math.max(shown.out_turns_s, near ? shown.top_turns_s : 0) || 1;
  const x = (at: number) => BOX.left + (at / end) * (BOX.right - BOX.left);
  const y = (turns: number) => BOX.base - (turns / most) * (BOX.base - BOX.top);
  const step = stepUnder(most);
  const written = (v: number, by: number) => formatNumber(v, by < 1 ? 1 : 0, locale);
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.firewheel.view_run")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={BOX.left}
        y={BOX.top}
        width={x(setup.burn_s) - BOX.left}
        height={BOX.base - BOX.top}
        fill={hue(1)}
        fillOpacity={0.15}
      />
      <Axes
        across={marks(end, stepUnder(end)).map((at) => ({ at: x(at), text: written(at, stepUnder(end)) }))}
        up={marks(most, step).map((v) => ({ at: y(v), text: written(v, step) }))}
        along={t("experiments.firewheel.chart.time")}
        high={t("experiments.firewheel.chart.turns")}
      />
      {near && (
        <path
          data-testid="top"
          d={`M${BOX.left},${f1(y(shown.top_turns_s))} H${BOX.right}`}
          stroke={hue(2)}
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      )}
      <path d={pathOf(curve.map(([at, v]) => [x(at), y(v)]))} fill="none" stroke={hue(0)} strokeWidth={3} />
      <circle
        cx={x(now)}
        cy={y(moment(setup, now).turns_s)}
        r={6}
        fill={hue(0)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </svg>
  );
}

/** The balance chart's ends, turns a second and mN·m. */
const MOST = { turns: 14, torque: 220 } as const;

/** Every speed's torques: the push of one rocket and of two, level, and the air's with the pin's, which climbs to meet them. */
export function BalanceChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.firewheel.balance.${key}`);
  const x = (turns: number) => BOX.left + (turns / MOST.turns) * (BOX.right - BOX.left);
  const y = (torque: number) => BOX.base - (torque / MOST.torque) * (BOX.base - BOX.top);
  const { air_nms2: air } = figures(setup);
  const against = (turns: number) => 1000 * air * (2 * Math.PI * turns) ** 2 + setup.friction_mnm;
  const last = Math.sqrt((MOST.torque - setup.friction_mnm) / 1000 / air) / (2 * Math.PI);
  const curve = Array.from({ length: 61 }, (_, k) => (Math.min(last, MOST.turns) * k) / 60);
  const pushes = [1, 2].map((rockets) => {
    const shown = figures({ ...setup, rockets });
    return { rockets, torque: 1000 * shown.push_nm, turns: shown.top_turns_s };
  });
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.firewheel.view_balance")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        across={[0, 2, 4, 6, 8, 10, 12, 14].map((v) => ({ at: x(v), text: formatNumber(v, 0, locale) }))}
        up={[0, 50, 100, 150, 200].map((v) => ({ at: y(v), text: formatNumber(v, 0, locale) }))}
        along={t("experiments.firewheel.chart.turns")}
        high={c("torque")}
      />
      <path d={pathOf(curve.map((v) => [x(v), y(against(v))]))} fill="none" stroke={hue(0)} strokeWidth={3} />
      {pushes.map(({ rockets, torque, turns }) => (
        <g key={rockets}>
          <path d={`M${BOX.left},${f1(y(torque))} H${BOX.right}`} stroke={hue(1)} strokeWidth={2.5} />
          <circle cx={x(turns)} cy={y(torque)} r={6} fill="var(--text-primary)" />
          <text x={BOX.left + 8} y={y(torque) - 7} fontSize={BOX.font} fill="var(--text-primary)" {...HALO}>
            {c(rockets === 1 ? "one" : "two")}
          </text>
          <text x={x(turns) + 8} y={y(torque) + 17} fontSize={BOX.font} fill="var(--text-primary)" {...HALO}>
            {formatNumber(turns, 1, locale)}
          </text>
        </g>
      ))}
      <text x={BOX.right - 4} y={y(28)} fontSize={BOX.font} textAnchor="end" fill="var(--text-primary)" {...HALO}>
        {c("against")}
      </text>
    </svg>
  );
}
