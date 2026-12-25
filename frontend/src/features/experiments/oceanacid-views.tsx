/**
 * The drawings of the page of the sea that turns more acidic: `SeaView`, `OmegaChart`, `ShareChart`.
 *
 * `oceanacid-page.tsx` holds the state and the play, `oceanacid-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/oceanacid.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEFORE_PPM, figures, type Sea, type SeaFigures } from "./simulate/oceanacid";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const SHELL_HUE = 3;
const GAS_HUE = 6;

/** The slider's ends, which are the charts' too, ppm. */
export const SHOWN_PPM = { lowest: 180, highest: 1200 } as const;

// ── air, water and shell ─────────────────────────────────────────────────────

/** The scene in its own units: the water's surface, the box of the marks in the water and in the air, the shell. */
const SCENE = {
  width: 480,
  height: 322,
  surface: 80,
  marks: { left: 14, right: 318, top: 112, foot: 268 },
  air: { left: 14, right: 466, top: 32, foot: 68 },
  shell: { x: 398, y: 178 },
};
/** One mark in the water stands for this much carbon, µmol in a kilogram; one in the air for this many ppm. */
const UMOL_A_MARK = 20;
const PPM_A_MARK = 25;

/** The k-th of evenly scattered places in a box: the two-dimensional golden ratio's sequence, no two on one another. */
function place(k: number, box: { left: number; right: number; top: number; foot: number }): [number, number] {
  const u = (0.5 + 0.7548776662 * (k + 1)) % 1;
  const v = (0.5 + 0.569840291 * (k + 1)) % 1;
  return [box.left + u * (box.right - box.left), box.top + v * (box.foot - box.top)];
}

/** The snail's tube, a row of discs from the middle outwards: x, y and radius round the shell's middle. */
const WHORLS = Array.from({ length: 29 }, (_, k) => {
  const turn = 0.42 * k;
  const out = 5 * Math.exp(0.17 * turn);
  return { x: out * Math.cos(turn), y: out * Math.sin(turn), r: 0.42 * out + 2 };
});

/** A bare shell: whole while the water is saturated; below, paler and the more pitted the further below. */
function Shell({ omega }: { omega: number }) {
  const hue = useChartHue();
  const lost = Math.max(0, 1 - omega);
  const pits = Math.ceil(30 * lost);
  return (
    <g transform={`translate(${SCENE.shell.x} ${SCENE.shell.y}) scale(1.15)`}>
      {WHORLS.map(({ x, y, r }, k) => (
        <circle
          key={k}
          cx={x}
          cy={y}
          r={r}
          fill={hue(SHELL_HUE)}
          fillOpacity={1 - lost}
          stroke="currentColor"
          strokeWidth={0.8}
          strokeDasharray={lost > 0 ? "2 2" : undefined}
        />
      ))}
      {Array.from({ length: pits }, (_, k) => {
        const { x, y, r } = WHORLS[28 - ((k * 5) % 23)];
        const turn = 2.4 * k;
        return (
          <circle
            key={k}
            cx={x + 0.5 * r * Math.cos(turn)}
            cy={y + 0.5 * r * Math.sin(turn)}
            r={0.24 * r}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={0.6}
          />
        );
      })}
    </g>
  );
}

/** One of the carbon's three forms: carbonate a filled square, bicarbonate a ring, dissolved gas a filled disc. */
function Mark({ kind, x, y }: { kind: "co3" | "hco3" | "co2"; x: number; y: number }) {
  const hue = useChartHue();
  if (kind === "co3") {
    return <rect x={x - 4.5} y={y - 4.5} width={9} height={9} fill={hue(SHELL_HUE)} stroke="currentColor" />;
  }
  if (kind === "hco3") {
    return <circle cx={x} cy={y} r={3.2} fill="none" stroke="currentColor" strokeOpacity={0.55} />;
  }
  return <circle cx={x} cy={y} r={3.8} fill={hue(GAS_HUE)} stroke="currentColor" />;
}

/** The air with its carbon dioxide, the water with the carbon's three forms as marks, and a bare shell in it. */
export function SeaView({ sea, shown }: { sea: Sea; shown: SeaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.oceanacid.scene.${key}`, o);
  const { width, height, surface, marks, air, shell } = SCENE;
  const count = (umol: number) => Math.round(umol / UMOL_A_MARK);
  const carbonates = count(shown.co3_umol);
  const gases = count(shown.co2_umol);
  const all = carbonates + gases + count(shown.hco3_umol);
  const legend = [
    { kind: "co3", x: 14, umol: shown.co3_umol },
    { kind: "hco3", x: 160, umol: shown.hco3_umol },
    { kind: "co2", x: 356, umol: shown.co2_umol },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.oceanacid.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={surface} width={width} height={height - surface} fill={hue(WATER_HUE)} fillOpacity={0.14} />
      <line x1={0} y1={surface} x2={width} y2={surface} stroke={hue(WATER_HUE)} strokeWidth={2} />
      {Array.from({ length: Math.round(sea.co2_ppm / PPM_A_MARK) }, (_, k) => {
        const [x, y] = place(k, air);
        return <Mark key={k} kind="co2" x={x} y={y} />;
      })}
      {Array.from({ length: all }, (_, k) => {
        const [x, y] = place(k, marks);
        return <Mark key={k} kind={k < carbonates ? "co3" : k < all - gases ? "hco3" : "co2"} x={x} y={y} />;
      })}
      <Shell omega={shown.omega} />
      <g fontSize={13} className="fill-current">
        <text x={10} y={19} fontWeight={600}>
          {p("air", { ppm: formatNumber(sea.co2_ppm, 0, locale) })}
        </text>
        <text x={10} y={100}>
          {p("water", { temp: formatNumber(sea.temp_c, 1, locale) })}
        </text>
        <text x={width - 10} y={104} textAnchor="end" fontSize={20} fontWeight={700}>
          {`pH ${formatNumber(shown.ph, 2, locale)}`}
        </text>
        <text x={shell.x} y={246} textAnchor="middle" fontWeight={600}>
          {`Ω = ${formatNumber(shown.omega, 2, locale)}`}
        </text>
        <text x={shell.x} y={263} textAnchor="middle" fontSize={12}>
          {p(shown.omega < 1 ? "dissolves" : "stands")}
        </text>
      </g>
      <line x1={10} y1={280} x2={width - 10} y2={280} stroke="currentColor" strokeOpacity={0.3} />
      {legend.map(({ kind, x, umol }) => (
        <g key={kind}>
          <Mark kind={kind} x={x + 5} y={294} />
          <text x={x + 16} y={298} fontSize={12} className="fill-current">
            {p(kind)}
          </text>
          <text x={x + 16} y={314} fontSize={12} fontWeight={600} className="fill-current">
            {`${formatNumber(umol, 0, locale)} µmol/kg`}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── the charts ───────────────────────────────────────────────────────────────

const CHART = { width: 340, height: 196, left: 40, right: 326, top: 24, base: 160 };
/** The top of the saturation's axis: above the warmest water's under the least carbon dioxide. */
const MOST_OMEGA = 6;
const MOST_SHARE = 1.25;

const xOf = (ppm: number) =>
  CHART.left + ((CHART.right - CHART.left) * (ppm - SHOWN_PPM.lowest)) / (SHOWN_PPM.highest - SHOWN_PPM.lowest);
const PPMS = Array.from({ length: 52 }, (_, k) => SHOWN_PPM.lowest + 20 * k);

/** The frame both charts share: the axes, the carbon dioxide along the foot, the ticks up the side. */
function Axes({ up, ticks }: { up: string; ticks: readonly { y: number; label: string }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {up}
        </text>
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {t("experiments.oceanacid.chart.along")}
        </text>
        {ticks.map(({ y, label }) => (
          <text key={label} x={CHART.left - 4} y={y + 3} textAnchor="end">
            {label}
          </text>
        ))}
        {[BEFORE_PPM, 600, 900, SHOWN_PPM.highest].map((ppm) => (
          <text key={ppm} x={xOf(ppm)} y={CHART.base + 13} textAnchor={ppm === SHOWN_PPM.highest ? "end" : "middle"}>
            {formatNumber(ppm, 0, locale)}
          </text>
        ))}
      </g>
    </>
  );
}

/** Aragonite's saturation over the carbon dioxide in the air, at the water's temperature and, thin, at 0 °C; the line
 *  at 1, below which bare aragonite dissolves; a dot at the air set. */
export function OmegaChart({ sea, shown }: { sea: Sea; shown: SeaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (omega: number) => CHART.base - ((CHART.base - CHART.top) * omega) / MOST_OMEGA;
  const omegaAt = (ppm: number, temp: number) => figures({ co2_ppm: ppm, temp_c: temp }).omega;
  const curve = (temp: number) => PPMS.map((ppm) => `${xOf(ppm).toFixed(1)},${y(omegaAt(ppm, temp)).toFixed(1)}`);
  const degrees = (temp: number) => `${formatNumber(temp, 1, locale)} °C`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.oceanacid.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} x2={CHART.right} y1={y(1)} y2={y(1)} stroke={hue(GAS_HUE)} strokeDasharray="4 3" />
      {sea.temp_c > 2 && (
        <>
          <polyline points={curve(0).join(" ")} fill="none" stroke={hue(WATER_HUE)} strokeWidth={1.5} />
          <text x={CHART.right} y={y(omegaAt(1200, 0)) + 9} textAnchor="end" fontSize={9} className="fill-current">
            {degrees(0)}
          </text>
        </>
      )}
      <polyline points={curve(sea.temp_c).join(" ")} fill="none" stroke={hue(SHELL_HUE)} strokeWidth={2.5} />
      <text x={xOf(320) + 3} y={y(omegaAt(320, sea.temp_c)) - 5} fontSize={10} className="fill-current">
        {degrees(sea.temp_c)}
      </text>
      <Axes
        up={t("experiments.oceanacid.chart.up")}
        ticks={[0, 1, 2, 4, 6].map((omega) => ({ y: y(omega), label: formatNumber(omega, 0, locale) }))}
      />
      <circle
        cx={xOf(sea.co2_ppm)}
        cy={y(shown.omega)}
        r={5}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The trick: all the carbon in the water and its carbonate, each as a share of 1750's, over the carbon dioxide. */
export function ShareChart({ sea }: { sea: Sea }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.oceanacid.share.${key}`);
  const y = (share: number) => CHART.base - ((CHART.base - CHART.top) * share) / MOST_SHARE;
  const run = PPMS.map((ppm) => ({ ppm, at: figures({ ...sea, co2_ppm: ppm }) }));
  const line = (of: (at: SeaFigures) => number) =>
    run
      .filter(({ at }) => of(at) <= MOST_SHARE)
      .map(({ ppm, at }) => `${xOf(ppm).toFixed(1)},${y(of(at)).toFixed(1)}`)
      .join(" ");
  const last = run[run.length - 1].at;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.oceanacid.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(1)}
        y2={y(1)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="4 3"
      />
      <polyline points={line((at) => at.carbon_ratio)} fill="none" stroke={hue(GAS_HUE)} strokeWidth={2.5} />
      <polyline points={line((at) => at.co3_ratio)} fill="none" stroke={hue(SHELL_HUE)} strokeWidth={2.5} />
      <Axes
        up={s("up")}
        ticks={[0, 0.5, 1].map((share) => ({ y: y(share), label: formatNumber(100 * share, 0, locale) }))}
      />
      <g fontSize={10} className="fill-current">
        <text x={CHART.right} y={y(last.carbon_ratio) - 6} textAnchor="end">
          {s("carbon")}
        </text>
        <text x={CHART.right} y={y(last.co3_ratio) + 15} textAnchor="end">
          {s("carbonate")}
        </text>
      </g>
    </svg>
  );
}
