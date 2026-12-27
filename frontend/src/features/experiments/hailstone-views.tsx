/**
 * The drawings of the hailstone's page: `FallView`, `EnergyChart`, `EightView`, and how its figures are written.
 *
 * Apart from `hailstone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hailstone-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/hailstone.ts`); the dent's outline is Shi and others' equation (4), `w·exp(−0.09·(r/t)^1.4)`.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SHEET_M, STONE_CM, stoneOf, type Hail, type HailFigures, type Stone } from "./simulate/hailstone";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** The decimals that give `value` so many telling figures, four at most. */
export function digitsFor(value: number, telling: number): number {
  return Math.min(4, Math.max(0, telling - 1 - Math.floor(Math.log10(value))));
}

/** A stone's width as the page writes it. */
export const widthText = (cm: number, locale: string) => `${formatNumber(cm, 1, locale)}${NBSP}cm`;
export const speedText = (ms: number, locale: string) => `${formatNumber(3.6 * ms, 0, locale)}${NBSP}km/h`;
export const energyText = (joules: number, locale: string) =>
  `${formatNumber(joules, digitsFor(joules, 3), locale)}${NBSP}J`;

/** The last metres of the fall that are drawn. */
export const FALL_M = 10;

/** The scene in its own units: 10 to a centimetre of stone and of sheet, the dent 30 times too deep, the fall squeezed. */
const SCENE = { width: 360, height: 330, left: 90, right: 270, from: 126, sheet: 250, half: 80 } as const;
const PER_CM = 10;
const DEEPER = 30;

/** One stone over its sheet `fallen` metres into the last ten: falling, or landed, with its dent and its energy. */
function Column({
  x,
  label,
  width_cm,
  stone,
  fallen,
  colour,
  id,
}: {
  x: number;
  label: string;
  width_cm: number;
  stone: Stone;
  fallen: number;
  colour: string;
  id: string;
}) {
  const locale = useLocale();
  const landed = fallen >= FALL_M;
  const radius = (width_cm * PER_CM) / 2;
  const low = SCENE.from + (SCENE.sheet - SCENE.from) * Math.min(1, fallen / FALL_M);
  const thick_mm = 1000 * SHEET_M;
  const deep = landed ? DEEPER * stone.dent_mm * (PER_CM / 10) : 0;
  const sheet = Array.from({ length: 2 * SCENE.half + 1 }, (_, k) => {
    const r = k - SCENE.half;
    const y = SCENE.sheet + thick_mm / 2 + deep * Math.exp(-0.09 * (Math.abs(r) / thick_mm) ** 1.4);
    return `${k ? "L" : "M"}${x + r},${y.toFixed(2)}`;
  });
  return (
    <g>
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={x} y={18} fontWeight={600}>
          {label}
        </text>
        <text x={x} y={36}>
          {widthText(width_cm, locale)} · {speedText(stone.speed_ms, locale)}
        </text>
        {landed && (
          <text x={x} y={320}>
            {energyText(stone.energy_j, locale)}
          </text>
        )}
      </g>
      <path d={sheet.join(" ")} fill="none" stroke="currentColor" strokeWidth={thick_mm} />
      <circle
        data-testid={`${id}-${landed ? "landed" : "falling"}`}
        cx={x}
        cy={low - radius}
        r={radius}
        fill={colour}
        fillOpacity={landed ? 0.12 : 0.6}
        stroke={colour}
        strokeWidth={1.5}
        strokeDasharray={landed ? "4 3" : undefined}
      />
    </g>
  );
}

/** Both stones over their sheets, `clock_s` seconds after they passed ten metres' height. */
export function FallView({ hail, shown, clock_s }: { hail: Hail; shown: HailFigures; clock_s: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hailstone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Column
        id="stone"
        x={SCENE.left}
        label={t("experiments.hailstone.scene.yours")}
        width_cm={hail.stone_cm}
        stone={shown.stone}
        fallen={shown.stone.speed_ms * clock_s}
        colour={hue(0)}
      />
      <Column
        id="other"
        x={SCENE.right}
        label={t("experiments.hailstone.scene.beside")}
        width_cm={hail.other_cm}
        stone={shown.other}
        fallen={shown.other.speed_ms * clock_s}
        colour={hue(2)}
      />
    </svg>
  );
}

const CHART = { width: 340, height: 250, left: 46, right: 326, top: 32, base: 202 } as const;

/** The next round number up. */
function roundUp(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 3, 4, 6, 8].find((m) => m * ten >= value) ?? 10) * ten;
}

/** The energy over the diameter, with both stones on the curve. */
export function EnergyChart({ hail, shown }: { hail: Hail; shown: HailFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [from, to] = STONE_CM;
  const most = roundUp(stoneOf(to, hail.drag).energy_j);
  const x = (cm: number) => CHART.left + ((cm - from) / (to - from)) * (CHART.right - CHART.left);
  const y = (joules: number) => CHART.base - (joules / most) * (CHART.base - CHART.top);
  const curve = Array.from({ length: 71 }, (_, k) => {
    const cm = from + ((to - from) * k) / 70;
    return `${k ? "L" : "M"}${x(cm).toFixed(2)},${y(stoneOf(cm, hail.drag).energy_j).toFixed(2)}`;
  });
  const dots = [
    { key: "yours", cm: hail.stone_cm, joules: shown.stone.energy_j, colour: hue(0) },
    { key: "beside", cm: hail.other_cm, joules: shown.other.energy_j, colour: hue(2) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hailstone.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={10} y={16}>
          {t("experiments.hailstone.chart.energy")}
        </text>
        <text x={CHART.right} y={CHART.base + 37} textAnchor="end">
          {t("experiments.hailstone.chart.width")}
        </text>
        {[0, most / 2, most].map((value) => (
          <text key={value} x={CHART.left - 6} y={y(value) + 4} textAnchor="end">
            {formatNumber(value, 0, locale)}
          </text>
        ))}
        {[1, 2, 3, 4, 5, 6, 7, 8].map((cm) => (
          <text key={cm} x={x(cm)} y={CHART.base + 17} textAnchor="middle">
            {formatNumber(cm, 0, locale)}
          </text>
        ))}
        {dots.map(({ key, colour }, k) => (
          <g key={key}>
            <circle cx={64} cy={48 + 20 * k} r={5} fill={colour} stroke="currentColor" />
            <text x={75} y={52 + 20 * k}>
              {t(`experiments.hailstone.scene.${key}`)}
            </text>
          </g>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <path d={curve.join(" ")} fill="none" stroke={hue(1)} strokeWidth={2.5} />
      {dots.map(({ key, cm, joules, colour }) => (
        <circle key={key} cx={x(cm)} cy={y(joules)} r={5} fill={colour} stroke="currentColor" />
      ))}
    </svg>
  );
}

/** The trick's stones: one, and eight half as wide, at the insurers' drag. */
const EIGHT = { width: 345, height: 192, big_cm: 6, small_cm: 3, many: 8, drag: 0.5, per_cm: 14, bar: 1.8 } as const;

/** One stone and the same ice in eight, with the energy each side brings. */
export function EightView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [big, small] = [stoneOf(EIGHT.big_cm, EIGHT.drag), stoneOf(EIGHT.small_cm, EIGHT.drag)];
  const sides = [
    { x: 70, colour: hue(0), count: 1, cm: EIGHT.big_cm, joules: big.energy_j },
    { x: 242, colour: hue(2), count: EIGHT.many, cm: EIGHT.small_cm, joules: EIGHT.many * small.energy_j },
  ];
  return (
    <svg
      viewBox={`0 0 ${EIGHT.width} ${EIGHT.height}`}
      role="img"
      aria-label={t("experiments.hailstone.view_eight")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fillOpacity={0.6} strokeWidth={1.5}>
        <circle cx={sides[0].x} cy={58} r={(EIGHT.big_cm * EIGHT.per_cm) / 2} fill={hue(0)} stroke={hue(0)} />
        {Array.from({ length: EIGHT.many }, (_, k) => (
          <circle
            key={k}
            cx={sides[1].x + 47 * ((k % 4) - 1.5)}
            cy={k < 4 ? 34 : 82}
            r={(EIGHT.small_cm * EIGHT.per_cm) / 2}
            fill={hue(2)}
            stroke={hue(2)}
          />
        ))}
      </g>
      {sides.map(({ x, colour, count, cm, joules }) => (
        <g key={count}>
          <g fontSize={13} textAnchor="middle" className="fill-current">
            <text x={x} y={126}>
              {count} × {cm}
              {NBSP}cm
            </text>
            <text x={x} y={146}>
              {formatNumber(joules, 0, locale)}
              {NBSP}J
            </text>
          </g>
          <rect x={x - (EIGHT.bar * joules) / 2} y={158} width={EIGHT.bar * joules} height={14} rx={2} fill={colour} />
        </g>
      ))}
    </svg>
  );
}
