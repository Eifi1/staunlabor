/**
 * The drawings of the tumble dryer page: `SceneView` and `PerLitreChart`.
 *
 * Apart from `tumbledryer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tumbledryer-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/tumbledryer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, moment, type Dryer, type Wash } from "./simulate/tumbledryer";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** An energy: watt-hours below one kilowatt-hour. */
export function energyText(kwh: number, locale: string): string {
  if (Math.abs(kwh) < 1) return `${formatNumber(1000 * kwh, 0, locale)}${NBSP}Wh`;
  return `${formatNumber(kwh, 2, locale)}${NBSP}kWh`;
}

/** Water, a kilogram taken as a litre. */
export const litreText = (kg: number, locale: string) => `${formatNumber(kg, 2, locale)}${NBSP}L`;

/** The scene in its own units: the machine at the left, the two jugs beside it, the two bars of energy below. */
const SCENE = { width: 360, height: 300, left: 16, right: 344 } as const;
const BOX = { x: 16, y: 52, width: 112, height: 108, cx: 72, cy: 106, r: 40 } as const;
const JUG = { top: 66, bottom: 160, width: 76, liquid: 160, vapour: 268 } as const;
const BARS = { spin: 196, dry: 240, down: 8, high: 14 } as const;
/** How often the drum goes round on the way from dripping wet to dry; about once a second as the page plays it. */
const TURNS = 12;

const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

type Phase = "wet" | "spin" | "dry" | "done";

/** What is going on once the share `out` of the water is gone. */
export function phaseOf(wash: Wash, out: number): Phase {
  const { spun_kg, wet_kg } = figures(wash);
  if (out <= 0) return "wet";
  if (out >= 1) return "done";
  return out * wet_kg < spun_kg ? "spin" : "dry";
}

/** Three pieces of washing, in the drawing's own units about the drum's centre: at the rim, or tumbling. */
function Washing({ spinning, hue }: { spinning: boolean; hue: (index: number) => string }) {
  return [0, 1, 2].map((k) => (
    <g key={k} transform={`rotate(${120 * k})`}>
      {spinning ? (
        <path d="M31,0 A31,31 0 0 1 -11,29" fill="none" stroke={hue(k + 3)} strokeWidth={12} strokeOpacity={0.75} />
      ) : (
        <path d="M6,-10 q14,-8 22,2 q4,12 -6,18 q-14,6 -20,-4 q4,-8 4,-16 Z" fill={hue(k + 3)} fillOpacity={0.75} />
      )}
    </g>
  ));
}

function Machine({ phase, out }: { phase: Phase; out: number }) {
  const hue = useChartHue();
  const spinning = phase === "spin" || phase === "wet";
  return (
    <g>
      <rect x={BOX.x} y={BOX.y} width={BOX.width} height={BOX.height} rx={6} {...LINE} />
      <circle cx={BOX.cx} cy={BOX.cy} r={BOX.r} {...LINE} />
      <g data-testid="drum" transform={`translate(${BOX.cx} ${BOX.cy}) rotate(${(360 * TURNS * out).toFixed(1)})`}>
        <Washing spinning={spinning} hue={hue} />
      </g>
      {phase === "spin" &&
        Array.from({ length: 10 }, (_, k) => {
          const r = BOX.r + 3 + 10 * ((TURNS * 2 * out + 0.37 * k) % 1);
          const turn = (2 * Math.PI * k) / 10;
          return (
            <circle
              key={k}
              data-testid="drop"
              cx={(BOX.cx + r * Math.cos(turn)).toFixed(1)}
              cy={(BOX.cy + r * Math.sin(turn)).toFixed(1)}
              r={2.2}
              fill={hue(0)}
            />
          );
        })}
      {phase === "dry" && <Steam />}
    </g>
  );
}

function Steam() {
  return [44, 68, 92].map((x) => <path key={x} d={`M${x},48 q-5,-5 0,-9 q5,-4 0,-9`} {...LINE} strokeOpacity={0.6} />);
}

/** The washing line: three pieces swinging in the wind. */
function WashingLine({ out }: { out: number }) {
  const hue = useChartHue();
  const lean = 10 * Math.sin(2 * Math.PI * TURNS * 0.5 * out);
  return (
    <g>
      <path d="M18,160 V60 M126,160 V60 M18,66 Q72,78 126,66" {...LINE} />
      {[30, 60, 90].map((x, k) => (
        <g key={x} transform={`translate(${x} 72) skewX(${lean.toFixed(1)})`}>
          <rect width={24} height={50} rx={2} fill={hue(k + 3)} fillOpacity={0.75} />
        </g>
      ))}
    </g>
  );
}

/** A jug, `part` of it full; dashed for the vapour, which only fills it once it is water again. */
function Jug({
  x,
  part,
  amount,
  name,
  vapour = false,
  testId,
}: {
  x: number;
  part: number;
  amount: string;
  name: string;
  vapour?: boolean;
  testId: string;
}) {
  const hue = useChartHue();
  const high = (JUG.bottom - JUG.top) * part;
  return (
    <g fontSize={13} textAnchor="middle">
      <rect
        data-testid={testId}
        x={x}
        y={JUG.bottom - high}
        width={JUG.width}
        height={high}
        fill={hue(0)}
        fillOpacity={vapour ? 0.35 : 0.85}
      />
      <path
        d={`M${x},${JUG.top} V${JUG.bottom} H${x + JUG.width} V${JUG.top}`}
        {...LINE}
        strokeDasharray={vapour ? "5 5" : undefined}
      />
      <text x={x + JUG.width / 2} y={JUG.top - 8} fontWeight={600} fill="var(--text-primary)">
        {amount}
      </text>
      <text x={x + JUG.width / 2} y={JUG.bottom + 17} className="fill-current">
        {name}
      </text>
    </g>
  );
}

function Bar({
  y,
  name,
  used,
  width,
  testId,
}: {
  y: number;
  name: string;
  used: string;
  width: number;
  testId: string;
}) {
  const hue = useChartHue();
  return (
    <g fontSize={13}>
      <text x={SCENE.left} y={y + 2} className="fill-current">
        {name}
      </text>
      <text x={SCENE.right} y={y + 2} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
        {used}
      </text>
      <rect data-testid={testId} x={SCENE.left} y={y + BARS.down} width={width} height={BARS.high} fill={hue(2)} />
    </g>
  );
}

/** The wash losing its water, first by spinning, then by drying: the water in two jugs, the electricity in two bars on one scale. */
export function SceneView({ wash, out }: { wash: Wash; out: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.tumbledryer.scene.${key}`, values);
  const phase = phaseOf(wash, out);
  const now = moment(wash, out);
  const { wet_kg } = figures(wash);
  // The dearest way for this load, a condenser dryer after the slowest spin, fills the width: the scale stays as one compares.
  const most = figures({ ...wash, rpm: 1000, dryer: "condenser" }).dry_kwh;
  const wide = (kwh: number) => ((SCENE.right - SCENE.left) * kwh) / most;
  const onLine = wash.dryer === "line" && (phase === "dry" || phase === "done");
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tumbledryer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.left} y={20} fontSize={13} fontWeight={600} fill="var(--text-primary)">
        {s(phase)}
      </text>
      <text x={SCENE.right} y={20} fontSize={13} textAnchor="end" className="fill-current">
        {s("left", { water: litreText(now.left_kg, locale) })}
      </text>
      {onLine ? <WashingLine out={out} /> : <Machine phase={phase} out={out} />}
      <Jug
        x={JUG.liquid}
        part={now.spun_kg / wet_kg}
        amount={litreText(now.spun_kg, locale)}
        name={s("liquid")}
        testId="liquid"
      />
      <Jug
        x={JUG.vapour}
        part={now.dried_kg / wet_kg}
        amount={litreText(now.dried_kg, locale)}
        name={s("vapour")}
        vapour
        testId="vapour"
      />
      <Bar
        y={BARS.spin}
        name={t("experiments.tumbledryer.ways.spin")}
        used={energyText(now.spin_kwh, locale)}
        width={wide(now.spin_kwh)}
        testId="spin"
      />
      <Bar
        y={BARS.dry}
        name={t(`experiments.tumbledryer.ways.${wash.dryer}`)}
        used={energyText(now.dry_kwh, locale)}
        width={wide(now.dry_kwh)}
        testId="dry"
      />
      <rect
        data-testid="heat"
        x={SCENE.left}
        y={BARS.dry + BARS.down - 3}
        width={wide(now.heat_kwh)}
        height={BARS.high + 6}
        {...LINE}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      <text x={SCENE.left} y={BARS.dry + 44} fontSize={12} className="fill-current">
        {s("heat", { energy: energyText(now.heat_kwh, locale) })}
      </text>
    </svg>
  );
}

/** The chart in its own units: a row for each way, watt-hours a litre along. */
const CHART = { width: 360, height: 212, left: 16, right: 344, top: 46, row: 42, most: 1100 } as const;
const DRYERS: readonly Dryer[] = ["heatpump", "vented", "condenser"];

/** What a litre of water costs, spun out or dried away, beside the heat that evaporating it takes. */
export function PerLitreChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const of = (dryer: Dryer) => figures({ load_kg: 5, rpm: 1400, dryer });
  const wh = (value: number) => `${formatNumber(value, 0, locale)}${NBSP}Wh`;
  const { spin_wh_kg, heat_wh_kg } = of("line");
  const rows: { key: string; value: number }[] = [
    { key: "spin", value: spin_wh_kg },
    ...DRYERS.map((dryer) => ({ key: dryer, value: of(dryer).dry_wh_kg })),
  ];
  const long = (value: number) => ((CHART.right - CHART.left) * value) / CHART.most;
  const heatAt = CHART.left + long(heat_wh_kg);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tumbledryer.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={CHART.right} y={18} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.tumbledryer.scene.heat", { energy: wh(heat_wh_kg) })}
      </text>
      {rows.map(({ key, value }, i) => {
        const y = CHART.top + CHART.row * i;
        return (
          <g key={key} fontSize={13}>
            <text x={CHART.left} y={y} className="fill-current">
              {t(`experiments.tumbledryer.ways.${key}`)}
            </text>
            <text x={CHART.right} y={y} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
              {wh(value)}
            </text>
            <rect x={CHART.left} y={y + 7} width={long(value)} height={13} fill={hue(key === "spin" ? 0 : 2)} />
          </g>
        );
      })}
      <path d={`M${heatAt.toFixed(1)},24 V${CHART.height - 8}`} {...LINE} strokeWidth={1.5} strokeDasharray="4 4" />
    </svg>
  );
}
