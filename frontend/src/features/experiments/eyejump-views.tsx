/**
 * The drawings of the hand that stands still: `ClockView` (the reader's own clock, and the cross to look at first), `LookView`
 * (the model's eye on its way, and under it the steps as they are and as they seem) and `RivalChart` (the excess measured at
 * four lengths against the two explanations).
 *
 * Apart from `eyejump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `eyejump-sections.tsx` the text below it. Every number drawn is the port's (`simulate/eyejump.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANGLES_DEG, MEASURED_DEG, MEASURED_MS, fasterMs, figures, type Look, type Tick } from "./simulate/eyejump";
import { STAGE, VIEW_FRAME } from "./stage";

const HAND_HUE = 0;
const FILL_HUE = 1;

/** The model's drawing begins so long before the hand goes on, ms. */
export const BEFORE_MS = 250;

/** A dial with twelve marks and one hand, `turn` degrees from the top. */
function Dial({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
  const hue = useChartHue();
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          y1={-0.92 * r}
          y2={-0.78 * r}
          stroke="currentColor"
          strokeWidth={i % 3 === 0 ? 2.4 : 1.2}
          transform={`rotate(${30 * i})`}
        />
      ))}
      <line
        y1={0.2 * r}
        y2={-0.74 * r}
        stroke={hue(HAND_HUE)}
        strokeWidth={3}
        strokeLinecap="round"
        transform={`rotate(${turn})`}
        data-testid="hand"
      />
      <circle r={3.5} fill={hue(HAND_HUE)} />
    </g>
  );
}

const cross = (x: number, y: number, arm: number) => `M${x - arm},${y} h${2 * arm} M${x},${y - arm} v${2 * arm}`;

const CLOCK = { width: 400, height: 150, cross: 30, dial: 326, middle: 75, r: 62 };

/** The reader's clock: a hand that goes on by a sixtieth of the round once a second, and the cross while it is there. */
export function ClockView({ tick }: { tick: Tick }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${CLOCK.width} ${CLOCK.height}`}
      role="img"
      aria-label={t("experiments.eyejump.view_clock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {tick.cross && (
        <path d={cross(CLOCK.cross, CLOCK.middle, 10)} stroke="currentColor" strokeWidth={3} data-testid="cross" />
      )}
      <Dial x={CLOCK.dial} y={CLOCK.middle} r={CLOCK.r} turn={(6 * tick.steps) % 360} />
    </svg>
  );
}

const LOOK = { width: 400, height: 254, left: 14, right: 386, middle: 60, r: 38, dial: 316, moved: 28, bar: 18 };
/** How far left of the dial the cross stands for the narrowest jump, and how much further for the widest. */
const CROSS = { near: 62, further: 226 };
const ROWS = { real: 146, felt: 190, axis: 220 } as const;

/** One stretch of a row: a step of the hand with its number, the jump, or what the brain fills in. */
interface Stretch {
  key: string;
  from: number;
  to: number;
  label?: string;
}

/** Where the gaze is, 0 at the cross, 1 at the clock: an even start and landing, drawn for the eye alone. */
function onTheWay(t_ms: number, jump_ms: number): number {
  const s = jump_ms === 0 ? 1 : Math.min(1, Math.max(0, t_ms / jump_ms));
  return s * s * (3 - 2 * s);
}

/** A row of the time line: its steps as frames with a number in them, the jump dark, the filled-in stretch coloured. */
function Row({ y, name, x, stretches }: { y: number; name: string; x: (ms: number) => number; stretches: Stretch[] }) {
  const hue = useChartHue();
  const fill: Record<string, string> = { jump: "currentColor", filled: hue(FILL_HUE) };
  return (
    <g>
      <text x={LOOK.left} y={y - 6} className="fill-current" fontSize={12.5}>
        {name}
      </text>
      {stretches.map(({ key, from, to, label }) => (
        <g key={`${key}-${label ?? "part"}`} data-testid={`${key}-${label ?? "part"}`}>
          <rect
            x={x(from)}
            y={y}
            width={Math.max(0, x(to) - x(from))}
            height={LOOK.bar}
            fill={fill[key] ?? "none"}
            fillOpacity={key === "jump" ? 0.75 : 0.6}
            stroke={label ? "currentColor" : "none"}
          />
          {label && (
            <text x={(x(from) + x(to)) / 2} y={y + 13} textAnchor="middle" className="fill-current" fontSize={12}>
              {label}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

/** When the model's drawing ends: the hand's second step is over, ms after it first went on. */
export const endOf = (look: Look) => figures(look).jump_ms + look.first_ms + look.next_ms;

/** The model's look at the time `t_ms` (naught: the hand goes on, and the eye sets off); null at rest, the eye just landed. */
export function LookView({ look, t_ms }: { look: Look; t_ms: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { jump_ms, effect_ms } = figures(look);
  const now = t_ms ?? jump_ms;
  const landed = jump_ms + look.first_ms;
  const end = landed + look.next_ms;
  const x = (ms: number) => LOOK.left + ((ms + BEFORE_MS) / (end + BEFORE_MS)) * (LOOK.right - LOOK.left);
  const l = (key: string) => t(`experiments.eyejump.line.${key}`);

  const share = (look.angle_deg - ANGLES_DEG[0]) / (ANGLES_DEG[1] - ANGLES_DEG[0]);
  const from = LOOK.dial - CROSS.near - CROSS.further * share;
  const dial = LOOK.dial + (look.way === "moved" && now > 0 ? LOOK.moved : 0);
  const gaze = look.way === "still" ? dial : from + (dial - from) * onTheWay(now, jump_ms);
  const step = now < 0 ? 0 : now < landed ? 1 : 2;

  // What seems to be there before the first step: with nothing filled in, the jump stays a gap.
  const seems = effect_ms > 0 ? jump_ms - effect_ms : jump_ms;
  const steps = (start: number): Stretch[] => [
    { key: "step", from: start, to: landed, label: "1" },
    { key: "step", from: landed, to: end, label: "2" },
  ];
  const gap: Stretch[] = jump_ms > 0 ? [{ key: "jump", from: 0, to: jump_ms }] : [];
  const filled: Stretch[] = effect_ms > 0 ? [{ key: "filled", from: seems, to: jump_ms }] : gap;
  const marks = Array.from({ length: Math.floor(end / 500) + 1 }, (_, i) => 500 * i);
  return (
    <svg
      viewBox={`0 0 ${LOOK.width} ${LOOK.height}`}
      role="img"
      aria-label={t("experiments.eyejump.view_look")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {look.way !== "still" && <path d={cross(from, LOOK.middle, 7)} stroke="currentColor" strokeWidth={2.4} />}
      <Dial x={dial} y={LOOK.middle} r={LOOK.r} turn={30 * step} />
      <circle
        cx={gaze}
        cy={LOOK.middle}
        r={15}
        fill="none"
        stroke={hue(FILL_HUE)}
        strokeWidth={3}
        strokeDasharray="6 4"
        data-testid="gaze"
      />
      <Row y={ROWS.real} name={l("real")} x={x} stretches={[...gap, ...steps(jump_ms)]} />
      <Row y={ROWS.felt} name={l("felt")} x={x} stretches={[...filled, ...steps(seems)]} />
      <g className="fill-current" fontSize={12}>
        <line x1={LOOK.left} y1={ROWS.axis} x2={LOOK.right} y2={ROWS.axis} stroke="currentColor" />
        {marks.map((ms) => (
          <g key={ms}>
            <line x1={x(ms)} y1={ROWS.axis} x2={x(ms)} y2={ROWS.axis + 4} stroke="currentColor" />
            <text x={x(ms)} y={ROWS.axis + 15} textAnchor="middle">
              {formatNumber(ms, 0, locale)}
            </text>
          </g>
        ))}
        <text x={LOOK.right} y={ROWS.axis + 29} textAnchor="end">
          {l("axis")}
        </text>
      </g>
      {t_ms !== null && (
        <line
          x1={x(now)}
          y1={ROWS.real - 2}
          x2={x(now)}
          y2={ROWS.axis}
          stroke={hue(HAND_HUE)}
          strokeWidth={2}
          data-testid="now"
        />
      )}
    </svg>
  );
}

const RIVAL = { width: 400, height: 236, left: 40, right: 386, top: 30, foot: 188, longest: 1400, most: 160 };

/** The excess over the step's length: the four measured, the same amount every time, and a faster clock's. */
export function RivalChart({ lead_ms }: { lead_ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (ms: number) => RIVAL.left + (ms / RIVAL.longest) * (RIVAL.right - RIVAL.left);
  const y = (ms: number) => RIVAL.foot - (ms / RIVAL.most) * (RIVAL.foot - RIVAL.top);
  const r = (key: string) => t(`experiments.eyejump.rival.${key}`);
  const same = figures({ angle_deg: MEASURED_DEG, lead_ms, first_ms: 1000, next_ms: 1000, way: "jump" }).effect_ms;
  return (
    <svg
      viewBox={`0 0 ${RIVAL.width} ${RIVAL.height}`}
      role="img"
      aria-label={t("experiments.eyejump.view_rival")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g className="fill-current" fontSize={12}>
        <text x={8} y={16} fontSize={12.5}>
          {r("excess")}
        </text>
        {[0, 50, 100, 150].map((ms) => (
          <g key={ms}>
            <line
              x1={RIVAL.left}
              y1={y(ms)}
              x2={RIVAL.right}
              y2={y(ms)}
              stroke="currentColor"
              strokeOpacity={ms === 0 ? 1 : 0.18}
            />
            <text x={RIVAL.left - 6} y={y(ms) + 3.5} textAnchor="end">
              {formatNumber(ms, 0, locale)}
            </text>
          </g>
        ))}
        {[0, 500, 1000].map((ms) => (
          <text key={ms} x={x(ms)} y={RIVAL.foot + 15} textAnchor="middle">
            {formatNumber(ms, 0, locale)}
          </text>
        ))}
        <text x={RIVAL.right} y={RIVAL.foot + 34} textAnchor="end" fontSize={12.5}>
          {r("length")}
        </text>
      </g>
      <line x1={x(0)} y1={y(same)} x2={x(RIVAL.longest)} y2={y(same)} stroke={hue(FILL_HUE)} strokeWidth={2.4} />
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(RIVAL.longest)}
        y2={y(fasterMs(RIVAL.longest))}
        stroke={hue(HAND_HUE)}
        strokeWidth={2.4}
        strokeDasharray="7 5"
      />
      <g className="fill-current" fontSize={12.5}>
        <text x={x(0) + 8} y={y(same) - 8}>
          {r("filled")}
        </text>
        <text x={RIVAL.right - 4} y={y(28)} textAnchor="end">
          {r("faster")}
        </text>
      </g>
      {MEASURED_MS.map(([length, excess]) => (
        <circle
          key={length}
          cx={x(length)}
          cy={y(excess)}
          r={5}
          fill="currentColor"
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
          data-testid="measured"
        />
      ))}
    </svg>
  );
}
