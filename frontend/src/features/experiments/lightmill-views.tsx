/**
 * The drawings of the light mill's page: `SceneView`, `PushChart` and `RimView`.
 *
 * Apart from `lightmill-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `lightmill-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/lightmill.ts`); the
 * wheel is to scale, the bulb, the specks of gas and the arrows' lengths are not.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ARM_M, figures, PRESSURE_PA, VANES, type MillFigures, type Setup } from "./simulate/lightmill";
import { STAGE, VIEW_FRAME } from "./stage";

const GAS_HUE = 0;
const LIGHT_HUE = 1;
const BLACK = "rgb(38,38,42)";
const MIRROR = "rgb(222,226,232)";
const EDGE = "rgb(120,124,132)";

/** The scene in its own units: the bulb, the wheel's middle, units to a millimetre, how far the look is from above. */
const VIEW = { width: 360, height: 300, x: 118, y: 126, bulb: 97, perMm: 2.5, tilt: 0.28 } as const;
const UPRIGHT = Math.sqrt(1 - VIEW.tilt ** 2);
/** The panel beside the bulb: a vane from its edge, and its face. */
const PANEL = { x: 294, plate: { top: 34, foot: 104 }, face: { y: 200, r: 34 } } as const;

/** The gas's specks in a full bulb, scattered by the golden angle and taken in a mixed order. */
const SPECKS = Array.from({ length: 90 }, (_, k) => {
  const i = (k * 37) % 90;
  const r = (VIEW.bulb - 6) * Math.sqrt((i + 0.5) / 90);
  return { x: VIEW.x + r * Math.cos(i * 2.399963), y: VIEW.y + r * Math.sin(i * 2.399963) };
});

/** A force's digits: small ones keep two that count. */
export function forceDigits(value: number): number {
  if (value >= 10 || value === 0) return 0;
  if (value >= 1) return 1;
  return value >= 0.1 ? 2 : 3;
}

/** One vane, `angle` round from the front, seen a little from above: its black side trails when the wheel turns on. */
function Vane({ angle, radius }: { angle: number; radius: number }) {
  const arm = ARM_M * 1000 * VIEW.perMm;
  const out = { x: Math.sin(angle), y: VIEW.tilt * Math.cos(angle) };
  const at = { x: VIEW.x + arm * out.x, y: VIEW.y + arm * out.y };
  const points = Array.from({ length: 28 }, (_, k) => {
    const a = (2 * Math.PI * k) / 28;
    const x = at.x + radius * Math.cos(a) * out.x;
    const y = at.y + radius * (Math.cos(a) * out.y - Math.sin(a) * UPRIGHT);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <g>
      <line
        x1={VIEW.x}
        y1={VIEW.y}
        x2={(at.x - radius * out.x).toFixed(1)}
        y2={(at.y - radius * out.y).toFixed(1)}
        stroke={EDGE}
        strokeWidth={2}
      />
      <polygon points={points} fill={Math.sin(angle) > 0 ? BLACK : MIRROR} stroke={EDGE} strokeWidth={1.5} />
    </g>
  );
}

/** The bulb with its gas, the light coming in from all round, and the wheel. */
function Bulb({ setup, angle }: { setup: Setup; angle: number }) {
  const hue = useChartHue();
  const { x, y, bulb } = VIEW;
  const [least, most] = PRESSURE_PA;
  const full = Math.log(setup.pressure_pa / least) / Math.log(most / least);
  const vanes = Array.from({ length: VANES }, (_, k) => angle + (2 * Math.PI * k) / VANES);
  return (
    <g>
      <path
        d={`M${x - 14},${y + bulb - 2} V276 H${x - 40} V292 H${x + 40} V276 H${x + 14} V${y + bulb - 2}`}
        fill="none"
        stroke={EDGE}
        strokeWidth={2.5}
      />
      <circle cx={x} cy={y} r={bulb} fill="none" stroke={EDGE} strokeWidth={2.5} />
      {Array.from({ length: 12 }, (_, k) => (Math.PI * k) / 6)
        .filter((a) => Math.sin(a) < 0.9)
        .map((a) => (
          <line
            key={a}
            x1={(x + (bulb + 5) * Math.cos(a)).toFixed(1)}
            y1={(y + (bulb + 5) * Math.sin(a)).toFixed(1)}
            x2={(x + (bulb + 17) * Math.cos(a)).toFixed(1)}
            y2={(y + (bulb + 17) * Math.sin(a)).toFixed(1)}
            stroke={hue(LIGHT_HUE)}
            strokeWidth={4}
            strokeLinecap="round"
            strokeOpacity={setup.light_w_m2 / 1000}
          />
        ))}
      <g fill={hue(GAS_HUE)} fillOpacity={0.7}>
        {SPECKS.slice(0, 4 + Math.round(86 * full)).map((speck) => (
          <circle key={speck.x} cx={speck.x.toFixed(1)} cy={speck.y.toFixed(1)} r={1.8} />
        ))}
      </g>
      <line x1={x} y1={y - 26} x2={x} y2={y + bulb} stroke={EDGE} strokeWidth={2} />
      {vanes
        .sort((a, b) => Math.cos(a) - Math.cos(b))
        .map((a) => (
          <Vane key={a} angle={a} radius={(setup.vane_mm / 2) * VIEW.perMm} />
        ))}
    </g>
  );
}

/** An arrow whose length grows by the same piece for every ten times the force, up to its tip at `x`. */
function Arrow({ x, y, way, force, colour }: { x: number; y: number; way: 1 | -1; force: number; colour: string }) {
  if (force <= 0) return null;
  const long = Math.max(3, 6 + 8 * Math.log10(force / 0.01));
  return (
    <g stroke={colour} fill={colour}>
      <line x1={x - way * (long + 7)} y1={y} x2={x - way * 7} y2={y} strokeWidth={4} />
      <polygon points={`${x},${y} ${x - way * 9},${y - 6} ${x - way * 9},${y + 6}`} stroke="none" />
    </g>
  );
}

/** A vane's black face with the rim on which the gas pushes. */
function Face({ x, y, r, rim }: { x: number; y: number; r: number; rim: number }) {
  const hue = useChartHue();
  const wide = Math.max(1.5, r * Math.min(1, rim));
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={BLACK} />
      <circle cx={x} cy={y} r={r - wide / 2} fill="none" stroke={hue(GAS_HUE)} strokeWidth={wide} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={EDGE} strokeWidth={1.5} />
    </g>
  );
}

/** The mill in its bulb; beside it a vane from its edge with the two pushes, and its face with the rim the gas pushes on. */
export function SceneView({
  setup,
  shown,
  angle,
  rpm,
}: {
  setup: Setup;
  shown: MillFigures;
  angle: number;
  rpm: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.lightmill.scene.${key}`, values);
  const force = (value: number) => ({ n: formatNumber(value, forceDigits(value), locale) });
  const { x, plate, face } = PANEL;
  const middle = (plate.top + plate.foot) / 2;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.lightmill.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bulb setup={setup} angle={angle} />
      <rect x={x - 5} y={plate.top} width={5} height={plate.foot - plate.top} fill={BLACK} />
      <rect x={x} y={plate.top} width={5} height={plate.foot - plate.top} fill={MIRROR} />
      <rect x={x - 5} y={plate.top} width={10} height={plate.foot - plate.top} fill="none" stroke={EDGE} />
      <Arrow x={x - 7} y={middle} way={1} force={shown.gas_nn} colour={hue(GAS_HUE)} />
      <Arrow x={x + 7} y={middle} way={-1} force={shown.light_nn} colour={hue(LIGHT_HUE)} />
      <Face x={x} y={face.y} r={face.r} rim={shown.rim_mm / (setup.vane_mm / 2)} />
      <g fontSize={13} className="fill-current" textAnchor="middle">
        <text x={x} y={22}>
          {w("gas", force(shown.gas_nn))}
        </text>
        <text x={x} y={124}>
          {w("light", force(shown.light_nn))}
        </text>
        <text x={x} y={156}>
          {w("rim")}
        </text>
        <text x={x} y={272} fontSize={18} fontWeight={700}>
          {formatNumber(Math.abs(rpm), 1, locale)}
        </text>
        <text x={x} y={290}>
          {w("rpm")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 290, left: 52, right: 344, top: 76, foot: 240 } as const;
const PUSHES = { least: 0.01, most: 2000 } as const;
const share = (value: number, least: number, most: number) => Math.log(value / least) / Math.log(most / least);
const across = (pa: number) => CHART.left + (CHART.right - CHART.left) * share(pa, PRESSURE_PA[0], PRESSURE_PA[1]);
const down = (nn: number) => CHART.foot - (CHART.foot - CHART.top) * share(nn, PUSHES.least, PUSHES.most);
/** The curve's pressures: twenty to a power of ten. */
const PRESSURES = Array.from({ length: 121 }, (_, i) => Math.min(PRESSURE_PA[1], 10 ** (i / 20 - 3)));

/** The gas's push over the pressure, the light's and what the bearing takes, all three on scales of powers of ten; the dot is the mill set. */
export function PushChart({ setup, shown }: { setup: Setup; shown: MillFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.lightmill.chart.${key}`);
  const fits = (nn: number) => nn >= PUSHES.least && nn <= PUSHES.most;
  const curve = PRESSURES.map((pa) => ({ pa, nn: figures({ ...setup, pressure_pa: pa }).gas_nn }))
    .filter(({ nn }) => fits(nn))
    .map(({ pa, nn }) => `${across(pa).toFixed(1)},${down(nn).toFixed(1)}`)
    .join(" ");
  const flat = [
    { key: "light", nn: shown.light_nn, colour: hue(LIGHT_HUE), dash: "7 4" },
    { key: "needed", nn: shown.needed_nn, colour: "currentColor", dash: "2 4" },
  ];
  const legend = [{ key: "gas", colour: hue(GAS_HUE), dash: undefined }, ...flat];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lightmill.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        {legend.map(({ key, colour, dash }, i) => (
          <g key={key}>
            <line
              x1={12}
              y1={16 + 18 * i}
              x2={38}
              y2={16 + 18 * i}
              stroke={colour}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <text x={45} y={20 + 18 * i}>
              {w(key)}
            </text>
          </g>
        ))}
        {[0.01, 0.1, 1, 10, 100, 1000].map((nn) => (
          <g key={nn}>
            <line
              x1={CHART.left}
              y1={down(nn)}
              x2={CHART.right}
              y2={down(nn)}
              stroke="currentColor"
              strokeOpacity={nn === PUSHES.least ? 1 : 0.2}
            />
            <text x={CHART.left - 6} y={down(nn) + 4} textAnchor="end">
              {formatNumber(nn, Math.max(0, -Math.log10(nn)), locale)}
            </text>
          </g>
        ))}
        {[0.001, 0.01, 0.1, 1, 10, 100, 1000].map((pa) => (
          <g key={pa}>
            <line x1={across(pa)} y1={CHART.foot} x2={across(pa)} y2={CHART.foot + 5} stroke="currentColor" />
            <text
              x={across(pa)}
              y={CHART.foot + 19}
              textAnchor={pa === 1000 ? "end" : "middle"}
              dx={pa === 1000 ? 9 : 0}
            >
              {formatNumber(pa, Math.max(0, -Math.round(Math.log10(pa))), locale)}
            </text>
          </g>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle">
          {w("axis")}
        </text>
      </g>
      {flat
        .filter(({ nn }) => fits(nn))
        .map(({ key, nn, colour, dash }) => (
          <line
            key={key}
            x1={CHART.left}
            y1={down(nn)}
            x2={CHART.right}
            y2={down(nn)}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
        ))}
      <polyline points={curve} fill="none" stroke={hue(GAS_HUE)} strokeWidth={2.5} />
      {fits(shown.gas_nn) && (
        <circle
          cx={across(setup.pressure_pa)}
          cy={down(shown.gas_nn)}
          r={6}
          fill={hue(GAS_HUE)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

/** Where the gas pushes in dense air, at the best pressure's side and in thin air: a line, a broad rim, the whole face. */
export function RimView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const faces = [100, 3, 0.1].map((pa, i) => {
    const shown = figures({ ...start, pressure_pa: pa });
    return { pa, x: 64 + 116 * i, rim: shown.rim_mm / (start.vane_mm / 2), gas: shown.gas_nn };
  });
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <svg
      viewBox="0 0 360 142"
      role="img"
      aria-label={t("experiments.lightmill.view_rim")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {faces.map(({ pa, x, rim, gas }) => (
        <g key={pa} fontSize={13} className="fill-current" textAnchor="middle">
          <Face x={x} y={52} r={42} rim={rim} />
          <text x={x} y={114} fontWeight={700}>
            {`${n(pa, pa < 1 ? 1 : 0)}\u00a0Pa`}
          </text>
          <text x={x} y={132}>
            {`${n(gas, forceDigits(gas))}\u00a0nN`}
          </text>
        </g>
      ))}
    </svg>
  );
}
