/**
 * The drawings of the page of the raw and the boiled egg: `SceneView`, `SpeedChart`, `HoldChart`,
 * `ThicknessChart`.
 *
 * Apart from `eggspin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `eggspin-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/eggspin.ts`). All are 360 wide, so that a phone shows their words at nearly full size.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  HOLD_S,
  MEASURED,
  momentAt,
  RINGS,
  SPEED_RAD_S,
  VISCOSITIES_PA_S,
  type Egg,
  type Moment,
} from "./simulate/eggspin";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two eggs' middles, the whole eggs above and the cut ones below, and the cut's radius. */
const SCENE = { width: 360, height: 264, raw: 92, boiled: 268, whole: 42, cut: 146, r: 60 };
/** The whole egg's half length and half breadth: 57 by 44 mm. */
const WHOLE = [34, 26] as const;
/** Bits on each ring of {@link RINGS}. */
const BITS = [2, 5, 8, 11, 14] as const;
const LIQUID_HUE = 1;
const SHELL_HUE = 3;

const TURN = 2 * Math.PI;
const at = (cx: number, cy: number, r: number, angle: number) =>
  `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    w: (key: string, o?: Record<string, string>) => t(`experiments.eggspin.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** Two fingers, one on either side: at the shell while it is held, else a little off and pale. */
function Fingers({ cx, cy, gap, held }: { cx: number; cy: number; gap: number; held: boolean }) {
  const off = held ? 0 : 7;
  return (
    <g className="fill-current" fillOpacity={held ? 0.9 : 0.25}>
      <rect x={cx - gap - off - 9} y={cy - 17} width={9} height={34} rx={4.5} />
      <rect x={cx + gap + off} y={cy - 17} width={9} height={34} rx={4.5} />
    </g>
  );
}

/** An egg seen from above, lying on its side, a stripe towards its pointed end. */
function WholeEgg({ cx, angle, hue }: { cx: number; angle: number; hue: string }) {
  const [a, b] = WHOLE;
  return (
    <g transform={`translate(${cx},${SCENE.whole}) rotate(${((angle * 360) / TURN).toFixed(1)})`}>
      <path
        d={`M${-a},0 C${-a},${-b * 1.35} ${a * 0.45},${-b * 1.15} ${a},0 C${a * 0.45},${b * 1.15} ${-a},${b * 1.35} ${-a},0 Z`}
        fill={hue}
        fillOpacity={0.25}
        stroke={hue}
        strokeWidth={2.5}
      />
      <line x1={0} y1={0} x2={a - 6} y2={0} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** The egg cut through its middle: the shell with a mark, bits on every ring, and a line through one bit of each. */
function CutEgg({ cx, shell, rings }: { cx: number; shell: number; rings: readonly number[] }) {
  const hue = useChartHue();
  const { cut: cy, r } = SCENE;
  const inside = r - 5;
  const line = [
    at(cx, cy, 0, 0),
    ...rings.flatMap((angle, k) => {
      const [was, from] = k === 0 ? [angle, 0] : [rings[k - 1], RINGS[k - 1]];
      return [0.25, 0.5, 0.75, 1].map((part) =>
        at(cx, cy, inside * (from + part * (RINGS[k] - from)), was + part * (angle - was)),
      );
    }),
  ].join(" ");
  return (
    <g>
      <circle cx={cx} cy={cy} r={r - 2} fill={hue(LIQUID_HUE)} fillOpacity={0.12} />
      <circle cx={cx} cy={cy} r={r - 2} fill="none" stroke={hue(SHELL_HUE)} strokeWidth={4} />
      {rings.map((angle, k) =>
        Array.from({ length: BITS[k] }, (_, i) => {
          const a = angle + (TURN * i) / BITS[k];
          const d = inside * RINGS[k];
          return (
            <circle
              key={`${k}-${i}`}
              cx={cx + d * Math.cos(a)}
              cy={cy + d * Math.sin(a)}
              r={2}
              fill={hue(LIQUID_HUE)}
            />
          );
        }),
      )}
      <polyline points={line} fill="none" stroke={hue(LIQUID_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={cx + (r - 2) * Math.cos(shell)} cy={cy + (r - 2) * Math.sin(shell)} r={5} className="fill-current" />
    </g>
  );
}

/**
 * Both eggs from above at `t` seconds since the stop: whole, and cut open below. The line through the liquid
 * is straight at the moment of the stop and winds up from then on; in the boiled egg it stays straight.
 */
export function SceneView({ run, egg, t }: { run: readonly Moment[]; egg: Egg; t: number }) {
  const { w, n } = useWords();
  const hue = useChartHue();
  const now = momentAt(run, t);
  const stop = useMemo(() => momentAt(run, 0), [run]);
  const held = t >= 0 && t < egg.hold_s;
  // The angles since the stop: every ring's mark lies under the shell's then.
  const shell = now.shell_rad - stop.shell_rad;
  const rings = now.rings_rad.map((a, k) => a - stop.rings_rad[k]);
  const solid = Math.min(t, 0) * SPEED_RAD_S;
  const columns = [
    { key: "raw", cx: SCENE.raw, shell, rings, speed: now.shell },
    { key: "boiled", cx: SCENE.boiled, shell: solid, rings: RINGS.map(() => solid), speed: t < 0 ? 1 : 0 },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={w("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {columns.map((c) => (
        <g key={c.key}>
          <WholeEgg cx={c.cx} angle={c.shell} hue={hue(SHELL_HUE)} />
          <Fingers cx={c.cx} cy={SCENE.whole} gap={WHOLE[0] + 3} held={held} />
          <CutEgg cx={c.cx} shell={c.shell} rings={c.rings} />
          <Fingers cx={c.cx} cy={SCENE.cut} gap={SCENE.r + 4} held={held} />
          <text x={c.cx} y={230} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
            {w(`names.${c.key}`)}
          </text>
          <text x={c.cx} y={251} fontSize={14} textAnchor="middle" className="fill-current">
            {w("play.turns", { value: n((Math.abs(c.speed) * SPEED_RAD_S) / TURN, 2) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** A chart's frame: the plot between left, right, top and base. */
const CHART = { width: 360, height: 200, left: 44, right: 346, top: 34, base: 162 };
const across = (part: number) => CHART.left + part * (CHART.right - CHART.left);
const up = (part: number) => CHART.base - part * (CHART.base - CHART.top);

/** The frame of a chart whose height is a part of the speed before the stop, with marks along its foot. */
function Chart({
  label,
  along,
  marks,
  title,
  children,
}: {
  label: string;
  along: string;
  marks: readonly (readonly [number, string])[];
  /** What the height is, over the plot; left out where a legend stands there. */
  title?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((part) => (
        <g key={part}>
          <line
            x1={CHART.left}
            y1={up(part)}
            x2={CHART.right}
            y2={up(part)}
            stroke="currentColor"
            strokeOpacity={part === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 5} y={up(part) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${100 * part}\u00a0%`}
          </text>
        </g>
      ))}
      {marks.map(([part, word]) => (
        <g key={word}>
          <line x1={across(part)} y1={CHART.base} x2={across(part)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={across(part)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {word}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {along}
      </text>
      {title && (
        <text x={8} y={18} fontSize={11} className="fill-current">
          {title}
        </text>
      )}
      {children}
    </svg>
  );
}

/** The speeds through the run, over the speed before the stop: both shells and the liquid; the hold shaded. */
export function SpeedChart({ run, egg, t, lead }: { run: readonly Moment[]; egg: Egg; t: number; lead: number }) {
  const { w, n } = useWords();
  const hue = useChartHue();
  const end = run[run.length - 1].t_s;
  const x = (s: number) => across((s + lead) / (end + lead));
  const [shell, liquid] = useMemo(() => {
    const from = run.filter((m) => m.t_s > -lead);
    const line = (key: "shell" | "liquid") =>
      [momentAt(run, -lead), ...from]
        .map((m) => `${across((m.t_s + lead) / (end + lead)).toFixed(1)},${up(m[key]).toFixed(1)}`)
        .join(" ");
    return [line("shell"), line("liquid")];
  }, [run, lead, end]);
  const boiled = `${x(-lead)},${up(1)} ${x(0)},${up(1)} ${x(0)},${up(0)} ${x(end)},${up(0)}`;
  const legend = [
    { key: "shell", ink: hue(SHELL_HUE), dash: undefined },
    { key: "liquid", ink: hue(LIQUID_HUE), dash: "5 3" },
    { key: "boiled", ink: "currentColor", dash: "2 3" },
  ];
  return (
    <Chart
      label={w("view_speed")}
      along={w("speed.along")}
      marks={[0, 1, 2, 3].map((s) => [(s + lead) / (end + lead), n(s, 0)] as const)}
    >
      <rect
        x={x(0)}
        y={CHART.top}
        width={x(egg.hold_s) - x(0)}
        height={CHART.base - CHART.top}
        className="fill-current"
        fillOpacity={0.15}
      />
      <polyline points={boiled} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="2 3" />
      <polyline points={liquid} fill="none" stroke={hue(LIQUID_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      <polyline points={shell} fill="none" stroke={hue(SHELL_HUE)} strokeWidth={2.5} />
      <line x1={x(t)} y1={CHART.top - 4} x2={x(t)} y2={CHART.base} stroke="currentColor" strokeWidth={1} />
      {legend.map(({ key, ink, dash }, k) => (
        <g key={key}>
          <line
            x1={8 + 118 * k}
            y1={14}
            x2={26 + 118 * k}
            y2={14}
            stroke={ink}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          <text x={30 + 118 * k} y={18} fontSize={11} className="fill-current">
            {w(`speed.${key}`)}
          </text>
        </g>
      ))}
    </Chart>
  );
}

/** What comes back for every hold, the reader's egg else unchanged, and the points measured on a hen's egg. */
export function HoldChart({ egg }: { egg: Egg }) {
  const { w, n } = useWords();
  const hue = useChartHue();
  const span = egg.hold_s > 1 ? HOLD_S[1] : 1;
  const curve = useMemo(
    () =>
      Array.from({ length: 100 }, (_, i) => HOLD_S[0] + ((span - HOLD_S[0]) * i) / 99)
        .map((s) => `${across(s / span).toFixed(1)},${up(figures({ ...egg, hold_s: s }).back).toFixed(1)}`)
        .join(" "),
    [egg, span],
  );
  return (
    <Chart
      label={w("view_hold")}
      along={w("hold.along")}
      title={w("hold.up")}
      marks={[0, 0.25, 0.5, 0.75, 1].map((part) => [part, n(part * span, 2)] as const)}
    >
      <polyline points={curve} fill="none" stroke={hue(SHELL_HUE)} strokeWidth={2.5} />
      {MEASURED.map(([s, back]) => (
        <circle
          key={`${s}-${back}`}
          cx={across(s / span)}
          cy={up(back)}
          r={3}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <circle cx={across(egg.hold_s / span)} cy={up(figures(egg).back)} r={5} fill={hue(SHELL_HUE)} />
    </Chart>
  );
}

/** What comes back for every thickness of the liquid, from thin to stiff, with `egg`'s turning and hold. */
export function ThicknessChart({ egg }: { egg: Egg }) {
  const { w, n } = useWords();
  const hue = useChartHue();
  const [low, high] = VISCOSITIES_PA_S;
  const decades = Math.log10(high / low);
  const place = (v: number) => across(Math.log10(v / low) / decades);
  const curve = Array.from({ length: 120 }, (_, i) => Math.min(high, low * 10 ** ((decades * i) / 119)))
    .map((v) => `${place(v).toFixed(1)},${up(figures({ ...egg, viscosity_pa_s: v }).back).toFixed(1)}`)
    .join(" ");
  return (
    <Chart
      label={w("view_thickness")}
      along={w("thickness.along")}
      title={w("hold.up")}
      marks={[0.01, 0.1, 1, 10].map((v) => [Math.log10(v / low) / decades, n(v, v < 0.1 ? 2 : v < 1 ? 1 : 0)] as const)}
    >
      <polyline points={curve} fill="none" stroke={hue(SHELL_HUE)} strokeWidth={2.5} />
      <circle cx={place(egg.viscosity_pa_s)} cy={up(figures(egg).back)} r={5} fill={hue(SHELL_HUE)} />
    </Chart>
  );
}
