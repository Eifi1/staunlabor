/**
 * The drawings of the page of the hand through the board: `SceneView`, `EnergyChart`, `BorderChart`.
 *
 * Apart from `karate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `karate-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/karate.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Blow, Grain, KarateFigures, Moment } from "./simulate/karate";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** What falls short of `limit`, so far down that two digits never show it as equal to it. */
export const below = (value: number, limit: number) => Math.min(value, Math.round(100 * limit) / 100 - 0.01);
const WOOD_HUE = 1;
const HAND_HUE = 0;
const PUSH_HUE = 3;

/** The scene in its own units: 7 to a centimetre along the board; the board's upper side at rest. What moves up and down is
 *  drawn three times as far, 2.1 units a millimetre, or a bend of 5 mm would hardly be seen. */
const SCENE = {
  width: 360,
  height: 236,
  middle: 180,
  level: 112,
  ground: 222,
  perCm: 7,
  perMm: 2.1,
  over: 1.5,
} as const;
/** The hand from the side of its fingertips: four fingers over one another, the little one lowest. */
const FINGERS = [
  { up: 7, rx: 8, ry: 7.5 },
  { up: 21, rx: 9.5, ry: 8.5 },
  { up: 36, rx: 10, ry: 9 },
  { up: 51, rx: 9.5, ry: 8.5 },
] as const;
const HAND_TALL = 60;
const ARROW = { least: 8, most: 22 } as const;
/** How far apart the year rings are drawn on the board's side. */
const RINGS: Readonly<Record<Grain, number>> = { wide: 15, narrow: 6, along: 0 };

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** How deep the board's upper side is, in units, `x` units from the middle: the bent shape of a beam pressed in its middle, its
 *  ends beyond the supports straight on; once broken, two straight halves that turn about the supports. */
function depthAt(x: number, half: number, down: number, broken: boolean): number {
  const s = (half - Math.abs(x)) / (2 * half);
  if (broken) return 2 * s * down;
  return s < 0 ? 3 * s * down : (3 * s - 4 * s ** 3) * down;
}

/** One stretch of the board from `from` to `to`, units from the middle: its outline and what the grain draws on it. */
function Plank({
  from,
  to,
  thick,
  grain,
  depth,
}: {
  from: number;
  to: number;
  thick: number;
  grain: Grain;
  depth: (x: number) => number;
}) {
  const hue = useChartHue();
  const xs = Array.from({ length: 33 }, (_, k) => from + ((to - from) * k) / 32);
  const at = (x: number, down: number) => point(SCENE.middle + x, SCENE.level + depth(x) + down);
  const outline = [...xs.map((x) => at(x, 0)), ...[...xs].reverse().map((x) => at(x, thick))];
  const step = RINGS[grain];
  const rings = step ? Array.from({ length: Math.floor((to - from) / step) }, (_, k) => from + step * (k + 0.5)) : [];
  return (
    <g>
      <polygon
        points={outline.join(" ")}
        fill={hue(WOOD_HUE)}
        fillOpacity={0.35}
        stroke={hue(WOOD_HUE)}
        strokeWidth={1.5}
      />
      <g fill="none" stroke={hue(WOOD_HUE)} strokeWidth={1} strokeOpacity={0.8}>
        {rings.map((x) => (
          <path key={x} d={`M${at(x, 1)} Q${at(x + 3, thick / 2)} ${at(x, thick - 1)}`} />
        ))}
        {!step &&
          [0.3, 0.7].map((share) => <polyline key={share} points={xs.map((x) => at(x, share * thick)).join(" ")} />)}
      </g>
    </g>
  );
}

/** The hand, its lower edge at `y`, and over it the arm's push as an arrow, the longer the harder. */
function Hand({ y, push }: { y: number; push: number }) {
  const hue = useChartHue();
  const long = ARROW.least + (ARROW.most - ARROW.least) * (push / 1000);
  const tip = y - HAND_TALL - 3;
  return (
    <g data-testid="hand">
      {FINGERS.map(({ up, rx, ry }) => (
        <ellipse
          key={up}
          cx={SCENE.middle}
          cy={y - up}
          rx={rx}
          ry={ry}
          fill={hue(HAND_HUE)}
          fillOpacity={0.45}
          stroke={hue(HAND_HUE)}
          strokeWidth={1.5}
        />
      ))}
      {push > 0 && (
        <g data-testid="push">
          <line
            x1={SCENE.middle}
            y1={tip - long}
            x2={SCENE.middle}
            y2={tip - 5}
            stroke={hue(PUSH_HUE)}
            strokeWidth={3}
          />
          <path d={`M${SCENE.middle - 5},${tip - 7} h10 l-5,7 z`} fill={hue(PUSH_HUE)} />
        </g>
      )}
    </g>
  );
}

/**
 * The board from its narrow side on two supports, and the edge of a hand that comes down on its middle: the board bends and
 * cracks, or throws the hand back. Above it the time since the touch and how far the board is bent.
 */
export function SceneView({ blow, moment, at }: { blow: Blow; moment: Moment; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const half = (blow.span_cm / 2) * SCENE.perCm;
  const end = half + SCENE.over * SCENE.perCm;
  const thick = (blow.thick_mm / 10) * SCENE.perCm;
  const depth = (x: number) => depthAt(x, half, moment.bend_mm * SCENE.perMm, moment.broken);
  const plank = { thick, grain: blow.grain, depth };
  // From −0.04 on a number would be written "−0.0".
  const ms = Math.abs(at) < 0.05 ? 0 : at;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.karate.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={13} className="fill-current">
        {`${formatNumber(ms, 1, locale)}${NBSP}ms`}
      </text>
      <text x={SCENE.width - 10} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {moment.broken
          ? t("experiments.karate.scene.broken")
          : t("experiments.karate.scene.bent", { mm: formatNumber(moment.bend_mm, 1, locale) })}
      </text>
      <path d={`M10,${SCENE.ground} H${SCENE.width - 10}`} stroke="currentColor" strokeWidth={1.5} />
      {[-half, half].map((x) => (
        <path
          key={x}
          d={`M${point(SCENE.middle + x, SCENE.level + thick)} L${point(SCENE.middle + x + 9, SCENE.ground)} h-18 z`}
          fill="currentColor"
          fillOpacity={0.35}
        />
      ))}
      {moment.broken ? (
        <g data-testid="broken">
          <Plank {...plank} from={-end} to={-1.5} />
          <Plank {...plank} from={1.5} to={end} />
        </g>
      ) : (
        <Plank {...plank} from={-end} to={end} />
      )}
      <Hand y={SCENE.level + moment.hand_mm * SCENE.perMm} push={blow.push_n} />
    </svg>
  );
}

const BARS = { width: 360, height: 150, left: 10, right: 350, first: 18, row: 46, thick: 14 } as const;

/**
 * Three energies to one scale: what the hand brings (the part the knock takes pale), what is left of it with what the push adds
 * up to the break, and what the board takes before it breaks.
 */
export function EnergyChart({ shown }: { shown: KarateFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const e = (key: string, joules: number) =>
    t(`experiments.karate.energy.${key}`, { joules: formatNumber(joules, 2, locale) });
  const there = shown.kept_j + shown.push_j;
  const most = Math.max(shown.carried_j, there, shown.stored_j);
  const long = (joules: number) => (joules / most) * (BARS.right - BARS.left);
  const kept = { joules: shown.kept_j, hue: HAND_HUE, opacity: 0.9 };
  const rows = [
    { key: "carried", total: shown.carried_j, parts: [kept, { joules: shown.lost_j, hue: HAND_HUE, opacity: 0.3 }] },
    {
      key: shown.push_j > 0 ? "kept_pushed" : "kept",
      total: shown.breaks ? there : below(there, shown.stored_j),
      parts: [kept, { joules: shown.push_j, hue: PUSH_HUE, opacity: 0.9 }],
    },
    { key: "stored", total: shown.stored_j, parts: [{ joules: shown.stored_j, hue: WOOD_HUE, opacity: 0.9 }] },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.karate.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, total, parts }, row) => {
        const y = BARS.first + row * BARS.row;
        return (
          <g key={key}>
            <text x={BARS.left} y={y} fontSize={12} className="fill-current">
              {e(key, total)}
            </text>
            {parts.map((part, k) => (
              <rect
                key={k}
                x={BARS.left + parts.slice(0, k).reduce((sum, before) => sum + long(before.joules), 0)}
                y={y + 6}
                width={long(part.joules)}
                height={BARS.thick}
                fill={hue(part.hue)}
                fillOpacity={part.opacity}
              />
            ))}
          </g>
        );
      })}
      {/* What the board takes, marked on the bar of what is there. */}
      <line
        x1={BARS.left + long(shown.stored_j)}
        y1={BARS.first + BARS.row + 4}
        x2={BARS.left + long(shown.stored_j)}
        y2={BARS.first + BARS.row + 9 + BARS.thick}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
    </svg>
  );
}

const BORDER = { width: 360, height: 226, left: 48, right: 346, top: 30, base: 178 } as const;

/**
 * What breaks the page's board: the hand's speed to the right, the arm's push upwards. Under the curve it holds, over it it
 * breaks. The two dots are a hand without a push and a push without speed.
 */
export function BorderChart({ shown }: { shown: KarateFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.karate.border.${key}`);
  const [fast, hard] = [shown.alone_m_s, shown.force_n / 2];
  const x = (speed: number) => BORDER.left + (speed / (1.5 * fast)) * (BORDER.right - BORDER.left);
  const y = (push: number) => BORDER.base - (push / (1.25 * hard)) * (BORDER.base - BORDER.top);
  const curve = Array.from({ length: 41 }, (_, k) => k / 40).map((v) => point(x(v * fast), y(hard * (1 - v * v))));
  return (
    <svg
      viewBox={`0 0 ${BORDER.width} ${BORDER.height}`}
      role="img"
      aria-label={t("experiments.karate.view_border")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={[point(x(0), y(0)), ...curve].join(" ")} fill={hue(WOOD_HUE)} fillOpacity={0.25} stroke="none" />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(WOOD_HUE)} strokeWidth={2.5} />
      <path
        d={`M${BORDER.left},${BORDER.top} V${BORDER.base} H${BORDER.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <circle cx={x(fast)} cy={y(0)} r={5} fill={hue(HAND_HUE)} />
      <circle cx={x(0)} cy={y(hard)} r={5} fill={hue(PUSH_HUE)} />
      <g fontSize={12} className="fill-current">
        <text x={x(0.36 * fast)} y={y(0.36 * hard)} textAnchor="middle">
          {c("holds")}
        </text>
        <text x={x(1.1 * fast)} y={y(0.72 * hard)} textAnchor="middle">
          {c("breaks")}
        </text>
        <text x={x(fast)} y={BORDER.base + 19} textAnchor="middle">
          {formatNumber(fast, 2, locale)}
        </text>
        <text x={BORDER.left} y={BORDER.base + 19} textAnchor="middle">
          0
        </text>
        <text x={BORDER.left - 9} y={y(hard) + 4} textAnchor="end">
          {formatNumber(hard, 0, locale)}
        </text>
        <text x={10} y={18}>
          {c("push")}
        </text>
        <text x={BORDER.right} y={BORDER.height - 10} textAnchor="end">
          {c("speed")}
        </text>
      </g>
    </svg>
  );
}
