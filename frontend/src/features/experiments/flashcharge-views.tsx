/**
 * The drawings of the page of saving up for a flash: `CameraView`, `ChargeChart`, `TrickView`.
 *
 * Apart from `flashcharge-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `flashcharge-sections.tsx` the text below it. Every number drawn is the port's (`simulate/flashcharge.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { flashW, type Flash, type FlashFigures } from "./simulate/flashcharge";
import { STAGE, VIEW_FRAME } from "./stage";

const CHARGE_HUE = 2;
const FLASH_HUE = 4;

/** The scene is at night in either theme: its ground, its ink and the flash. */
const NIGHT = "#141a24";
const PALE = "#e8ecf2";
const LIGHT = "#fff6d8";

/** The scene in its own units: the battery, the capacitor's inside, the reflector's back and the height of the wires. */
const SCENE = {
  width: 560,
  height: 236,
  wire: 112,
  battery: { x: 24, width: 92, tall: 40 },
  can: { x: 214, y: 42, width: 72, tall: 140 },
  tube: { x: 404, tall: 60 },
};

/** Whole from ten on, one digit below: a label's width stays about the same. */
const short = (v: number, locale: string) => formatNumber(v, v >= 10 ? 0 : 1, locale);

/**
 * The battery at the left, whose thin wire fills the capacitor in the middle, as high as its share of the energy; the
 * thick wire on the right leads to the flash tube before its reflector, which `glow` lights, 0 to 1.
 */
export function CameraView({ flash, shown, glow }: { flash: Flash; shown: FlashFigures; glow: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { battery, can, tube, wire } = SCENE;
  const word = (x: number, y: number, text: string) => (
    <text x={x} y={y} textAnchor="middle" fontSize={16} fill={PALE}>
      {text}
    </text>
  );
  const filled = shown.share * (can.tall - 8);
  const end = battery.x + battery.width;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flashcharge.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id="flashcharge-beam">
          <stop offset="0%" stopColor={LIGHT} stopOpacity={1} />
          <stop offset="100%" stopColor={LIGHT} stopOpacity={0.35} />
        </linearGradient>
      </defs>
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={NIGHT} />
      <path
        d={`M${tube.x + 26},${wire - 46} L552,14 L552,210 L${tube.x + 26},${wire + 46} Z`}
        fill="url(#flashcharge-beam)"
        opacity={glow}
      />
      <line x1={end + 8} y1={wire} x2={can.x} y2={wire} stroke={PALE} strokeWidth={1.5} />
      <line x1={can.x + can.width} y1={wire} x2={tube.x} y2={wire} stroke={PALE} strokeWidth={8} />
      <rect
        x={battery.x}
        y={wire - battery.tall / 2}
        width={battery.width}
        height={battery.tall}
        rx={4}
        fill={NIGHT}
        stroke={PALE}
        strokeWidth={2}
      />
      <rect x={end} y={wire - 8} width={8} height={16} fill={PALE} />
      <g stroke={PALE} strokeWidth={2.5}>
        <line x1={battery.x + 12} y1={wire} x2={battery.x + 24} y2={wire} />
        <line x1={end - 24} y1={wire} x2={end - 12} y2={wire} />
        <line x1={end - 18} y1={wire - 6} x2={end - 18} y2={wire + 6} />
      </g>
      <rect x={can.x} y={can.y} width={can.width} height={can.tall} rx={6} fill={NIGHT} stroke={PALE} strokeWidth={2} />
      <rect
        x={can.x + 4}
        y={can.y + can.tall - 4 - filled}
        width={can.width - 8}
        height={filled}
        fill={hue(CHARGE_HUE)}
      />
      <path
        d={`M${tube.x + 26},${wire - 46} Q${tube.x - 24},${wire} ${tube.x + 26},${wire + 46}`}
        fill={NIGHT}
        stroke={PALE}
        strokeWidth={3}
      />
      <rect
        x={tube.x + 12}
        y={wire - tube.tall / 2}
        width={10}
        height={tube.tall}
        rx={5}
        fill={LIGHT}
        fillOpacity={0.1 + 0.9 * glow}
        stroke={PALE}
      />
      {word((end + 8 + can.x) / 2, wire - 12, `${short(flash.power_w, locale)} W`)}
      {word(can.x + can.width / 2, 210, `${short(shown.stored_j, locale)} J, ${short(shown.volts_now, locale)} V`)}
      {word((can.x + can.width + tube.x) / 2 - 2, wire - 16, `${short(shown.mean_w / 1000, locale)} kW`)}
    </svg>
  );
}

/** The two charts in one frame, in its own units: the axes' left and right ends, their foot and top. */
const CHART = { width: 340, height: 164, base: 134, top: 32, fill: [36, 152], flash: [212, 328] } as const;
const POINTS = 60;
/** How many times R·C the flash's chart shows. */
const SPAN = 4;

/** One of the two charts' axes with its name, the largest value beside it and the time at its end. */
function Axes({
  ends,
  title,
  most,
  end,
}: {
  ends: readonly [number, number];
  title: string;
  most: string;
  end: string;
}) {
  const [left, right] = ends;
  return (
    <g>
      <path
        d={`M${left},${CHART.top} L${left},${CHART.base} L${right},${CHART.base}`}
        fill="none"
        stroke="currentColor"
      />
      <g fontSize={9} className="fill-current">
        <text x={(left + right) / 2} y={15} fontSize={10} fontWeight={600} textAnchor="middle">
          {title}
        </text>
        <text x={left - 4} y={CHART.top + 5} textAnchor="end">
          {most}
        </text>
        <text x={left - 4} y={CHART.base + 3} textAnchor="end">
          0
        </text>
        <text x={right} y={CHART.base + 14} textAnchor="end">
          {end}
        </text>
      </g>
    </g>
  );
}

/** Left the energy in the capacitor over the seconds it fills, right the tube's power over the flash let off now. */
export function ChargeChart({ flash, shown }: { flash: Flash; shown: FlashFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.flashcharge.chart.${key}`);
  const tall = CHART.base - CHART.top;
  const [left, right] = CHART.fill;
  const [from, to] = CHART.flash;
  const here = { x: left + shown.share * (right - left), y: CHART.base - shown.share * tall };
  // The right chart is as high as a full flash is strong, so one let off early stays lower.
  const most = (2 * shown.full_j) / (shown.tau_ms / 1000);
  const span = SPAN * shown.tau_ms;
  const run = Array.from({ length: POINTS + 1 }, (_, k) => {
    const power = flashW(flash, (k * span) / POINTS);
    return `${(from + (k / POINTS) * (to - from)).toFixed(1)},${(CHART.base - (power / most) * tall).toFixed(1)}`;
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.flashcharge.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${left},${CHART.base} L${here.x},${here.y} L${here.x},${CHART.base} Z`}
        fill={hue(CHARGE_HUE)}
        opacity={0.3}
      />
      <line x1={left} y1={CHART.base} x2={right} y2={CHART.top} stroke={hue(CHARGE_HUE)} strokeWidth={2.5} />
      <circle cx={here.x} cy={here.y} r={4.5} fill={hue(CHARGE_HUE)} />
      <path
        d={`M${from},${CHART.base} L${run.join(" L")} L${to},${CHART.base} Z`}
        fill={hue(FLASH_HUE)}
        opacity={0.3}
      />
      <polyline points={run.join(" ")} fill="none" stroke={hue(FLASH_HUE)} strokeWidth={2.5} />
      <Axes
        ends={CHART.fill}
        title={c("fill")}
        most={`${short(shown.full_j, locale)} J`}
        end={`${short(shown.full_s, locale)} s`}
      />
      <Axes
        ends={CHART.flash}
        title={c("flash")}
        most={`${short(most / 1000, locale)} kW`}
        end={`${formatNumber(span, 2, locale)} ms`}
      />
    </svg>
  );
}

/** The trick's drawing in its own units: a second is as wide as a watt is high. */
const TRICK = { width: 330, height: 162, base: 134, unit: 14 };
/** Four oblongs of 8 J: watts, seconds, and where each stands. */
const OBLONGS = [
  { watts: 1, seconds: 8, x: 14 },
  { watts: 2, seconds: 4, x: 152 },
  { watts: 4, seconds: 2, x: 234 },
  { watts: 8, seconds: 1, x: 296 },
] as const;

/** One energy in four shapes: half the time, twice the power, and every area the same. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.flashcharge.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {OBLONGS.map(({ watts, seconds, x }) => {
        const wide = seconds * TRICK.unit;
        const tall = watts * TRICK.unit;
        return (
          <g key={watts}>
            <rect x={x} y={TRICK.base - tall} width={wide} height={tall} fill={hue(CHARGE_HUE)} />
            <g fontSize={11} textAnchor="middle" className="fill-current">
              <text x={x + wide / 2} y={TRICK.base - tall - 5}>{`${formatNumber(watts, 0, locale)} W`}</text>
              <text x={x + wide / 2} y={TRICK.base + 16}>{`${formatNumber(seconds, 0, locale)} s`}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
