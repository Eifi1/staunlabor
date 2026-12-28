/**
 * The drawings of the page of the glass that hot water cracks: `WallView` and `ThicknessChart`.
 *
 * Apart from `crackedglass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `crackedglass-sections.tsx` the text below it, and this file the drawings. The wall's thickness is to scale and its colours are the port's
 * temperatures and stresses (`simulate/crackedglass.ts`); the crack's course, the spoon and how high the wall is are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { heatColour } from "./egg-views";
import {
  KIND_NAMES,
  PLACES,
  WALL,
  type GlassFigures,
  type KindName,
  type Moment,
  type Setup,
} from "./simulate/crackedglass";
import { STAGE, VIEW_FRAME } from "./stage";

type Shade = readonly [number, number, number];
const GLASS: Shade = [206, 218, 222];
const SQUEEZED: Shade = [38, 104, 184];
const PULLED: Shade = [214, 96, 38];
/** The pull at which its shade is at its fullest, MPa; the squeeze is about twice as strong and gets twice the room. */
const FULL_MPA = { pull: 18, squeeze: 36 } as const;
const css = (shade: Shade) => `rgb(${shade.join(",")})`;
const stressShade = (mpa: number) => {
  const to = mpa < 0 ? SQUEEZED : PULLED;
  const share = Math.min(1, Math.abs(mpa) / (mpa < 0 ? FULL_MPA.squeeze : FULL_MPA.pull));
  const part = (i: 0 | 1 | 2) => Math.round(GLASS[i] + (to[i] - GLASS[i]) * share);
  return css([part(0), part(1), part(2)]);
};

const VIEW = { width: 360, height: 288 } as const;
/** The wall's inner face, its top, the line between its two halves, its foot, and how many units a millimetre is. */
const CUT = { x: 112, top: 36, middle: 128, foot: 220, per_mm: 13 } as const;
const SCALE_MM = 5;
/** The crack from the face it starts at: how far in, as a share of the wall, and how far down. */
const CRACK = [
  [0, 0],
  [0.2, 12],
  [0.32, 5],
  [0.52, 19],
  [0.66, 11],
  [0.85, 26],
] as const;

/** The wall cut open: strips from the water to the air, the temperature above, the stress below. */
function Wall({ wide, moment }: { wide: number; moment: Moment }) {
  const strip = wide / (PLACES - 1);
  return (
    <g>
      {Array.from({ length: PLACES - 1 }, (_, i) => {
        const x = CUT.x + i * strip;
        const mean = (values: readonly number[]) => (values[i] + values[i + 1]) / 2;
        // A hair wider than it is, or the ground shows between two strips.
        return (
          <g key={i}>
            <rect
              x={x}
              y={CUT.top}
              width={strip + 0.4}
              height={CUT.middle - CUT.top}
              fill={heatColour(mean(moment.temps_c))}
            />
            <rect
              x={x}
              y={CUT.middle}
              width={strip + 0.4}
              height={CUT.foot - CUT.middle}
              fill={stressShade(mean(moment.stress_mpa))}
            />
          </g>
        );
      })}
      <rect x={CUT.x} y={CUT.top} width={wide} height={CUT.foot - CUT.top} fill="none" stroke="currentColor" />
      <line x1={CUT.x} y1={CUT.middle} x2={CUT.x + wide} y2={CUT.middle} stroke="currentColor" strokeOpacity={0.6} />
    </g>
  );
}

/** The crack, from the pulled face inwards, light and dark so that it shows on every shade. */
function Crack({ wide, hot }: { wide: number; hot: boolean }) {
  const points = [-46, 46]
    .map((off) =>
      CRACK.map(([share, down], i) => {
        const x = CUT.x + (hot ? wide * (1 - share) : wide * share);
        return `${i ? "L" : "M"}${x.toFixed(1)},${CUT.middle + off - 12 + down}`;
      }).join(" "),
    )
    .join(" ");
  return (
    <g data-testid="crack" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={points} stroke="white" strokeWidth={5} />
      <path d={points} stroke="black" strokeWidth={2} />
    </g>
  );
}

/** The two shades' meaning and the drawing's scale. */
function Legend() {
  const { t } = useTranslation();
  const swatches = [
    { key: "squeezed", shade: SQUEEZED, x: 12 },
    { key: "pulled", shade: PULLED, x: 126 },
  ];
  const from = 344 - SCALE_MM * CUT.per_mm;
  return (
    <g>
      {swatches.map(({ key, shade, x }) => (
        <g key={key}>
          <rect x={x} y={262} width={16} height={12} fill={css(shade)} stroke="currentColor" />
          <text x={x + 22} y={273} fontSize={13} className="fill-current">
            {t(`experiments.crackedglass.scene.${key}`)}
          </text>
        </g>
      ))}
      <path d={`M${from},263 v10 M${from},268 H344 M344,263 v10`} stroke="currentColor" />
      <text x={from - 6} y={273} fontSize={13} textAnchor="end" className="fill-current">
        {`${SCALE_MM}\u00a0mm`}
      </text>
    </g>
  );
}

/** A piece of the glass's wall between the water and the air: how warm it is, how strained, and the crack once it is there. */
export function WallView({
  setup,
  waterC,
  moment,
  cracked,
}: {
  setup: Setup;
  waterC: number;
  moment: Moment;
  cracked: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(Number(value.toFixed(digits)) || 0, digits, locale);
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.crackedglass.scene.${key}`, values);
  const wide = setup.wall_mm * CUT.per_mm;
  const last = PLACES - 1;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.crackedglass.view_wall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={CUT.top} width={CUT.x} height={CUT.foot - CUT.top} fill={heatColour(waterC)} fillOpacity={0.3} />
      {setup.spoon && (
        <g data-testid="spoon" stroke="currentColor" fill="var(--bg-surface-2)" strokeWidth={2}>
          <line x1={92} y1={CUT.top - 8} x2={48} y2={182} strokeWidth={4} strokeLinecap="round" />
          <ellipse cx={42} cy={197} rx={10} ry={19} transform="rotate(16 42 197)" />
        </g>
      )}
      <Wall wide={wide} moment={moment} />
      {cracked && <Crack wide={wide} hot={waterC >= setup.glass_c} />}
      <g fontSize={13} className="fill-current">
        <text x={12} y={24}>
          {s("above", { inner: n(moment.temps_c[0]), outer: n(moment.temps_c[last]) })}
        </text>
        <text x={12} y={244}>
          {s("below", { inner: n(moment.stress_mpa[0], 1), outer: n(moment.stress_mpa[last], 1) })}
        </text>
        <text x={8} y={64}>
          {s("water")}
        </text>
        <text x={8} y={82}>{`${n(waterC)}\u00a0°C`}</text>
        <text x={CUT.x + wide + 12} y={64}>
          {s("air")}
        </text>
      </g>
      <Legend />
    </svg>
  );
}

const CHART = { width: 360, height: 286, left: 42, right: 346, top: 84, foot: 236 } as const;
const HUES: Record<KindName, number> = { soda: 1, boro: 0 };
const STRENGTH_DASH = "6 4";
/** The steps between two ticks, MPa: the finest that divides the axis into five at most. */
const TICK_STEPS = [1, 2, 5, 10, 20] as const;
const WALL_TICKS = [1, 2, 4, 6, 8, 10, 12] as const;
const wallX = (mm: number) => CHART.left + ((CHART.right - CHART.left) * (mm - WALL[0])) / (WALL[1] - WALL[0]);

/** The greatest pull by the wall's thickness, in both glasses, and what the glass bears; and the reader's wall. */
export function ThicknessChart({
  setup,
  shown,
  walls,
  pulls,
}: {
  setup: Setup;
  shown: GlassFigures;
  walls: readonly number[];
  pulls: Record<KindName, readonly number[]>;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = 1.1 * Math.max(setup.strength_mpa, ...pulls.soda, ...pulls.boro);
  const y = (mpa: number) => CHART.foot - ((CHART.foot - CHART.top) * mpa) / most;
  const step = TICK_STEPS.find((size) => most / size <= 5) ?? 20;
  const rows = [
    ...KIND_NAMES.map((kind) => ({ key: kind as string, stroke: hue(HUES[kind]), dash: undefined })),
    { key: "bears", stroke: "currentColor", dash: STRENGTH_DASH },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.crackedglass.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, stroke, dash }, i) => (
        <g key={key}>
          <line
            x1={12}
            y1={16 + 21 * i}
            x2={36}
            y2={16 + 21 * i}
            stroke={stroke}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={43} y={20 + 21 * i} fontSize={13} className="fill-current">
            {t(`experiments.crackedglass.chart.${key}`)}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step).map((mpa) => (
        <g key={mpa}>
          <line
            x1={CHART.left}
            y1={y(mpa)}
            x2={CHART.right}
            y2={y(mpa)}
            stroke="currentColor"
            strokeOpacity={mpa === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(mpa) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(mpa, 0, locale)}
          </text>
        </g>
      ))}
      {WALL_TICKS.map((mm) => (
        <text key={mm} x={wallX(mm)} y={CHART.foot + 18} fontSize={13} textAnchor="middle" className="fill-current">
          {mm}
        </text>
      ))}
      {KIND_NAMES.map((kind) => (
        <polyline
          key={kind}
          points={pulls[kind].map((mpa, i) => `${wallX(walls[i]).toFixed(1)},${y(mpa).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(HUES[kind])}
          strokeWidth={3}
        />
      ))}
      <line
        x1={CHART.left}
        y1={y(setup.strength_mpa)}
        x2={CHART.right}
        y2={y(setup.strength_mpa)}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray={STRENGTH_DASH}
      />
      <circle cx={wallX(setup.wall_mm)} cy={y(shown.peak_mpa)} r={6} className="fill-current" />
      <text x={CHART.width / 2} y={CHART.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.crackedglass.chart.axis")}
      </text>
    </svg>
  );
}
