/**
 * The drawings of the cork's page: `SceneView`, `ColdChart` and `EnergyView`.
 *
 * Apart from `corkpop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `corkpop-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/corkpop.ts`); the neck,
 * the cork and the way it has come are to scale, the cloud of gas is drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, MOUTH_M, TEMPERATURE_C, WIDENS, type CorkFigures, type Moment, type Setup } from "./simulate/corkpop";
import { STAGE, VIEW_FRAME } from "./stage";

const GAS_HUE = 0;
const CORK_HUE = 1;
const GLASS = "rgb(60,110,80)";
const WINE = "rgb(214,178,86)";
const CORK = "rgb(196,150,104)";
const CORK_EDGE = "rgb(130,92,56)";

/** The scene in its own units, 16 to a centimetre: the neck's axis and the mouth's height. */
const VIEW = { width: 360, height: 300, axis: 120, mouth: 122, perCm: 16 } as const;
const HALF_MOUTH = (MOUTH_M / 2) * 100 * VIEW.perCm;
/** The cork sprung wide, as Wagner, Braun and Scheichl measured one: 2.6 cm at its foot, 2.3 above, 2.5 long; the cap on it drawn freely. */
const STOPPER = { foot: 1.3 * VIEW.perCm, top: 1.15 * VIEW.perCm, high: 2.5 * VIEW.perCm, cap: 24 } as const;
/** The cloud: its specks when all the gas is out, how far one flies, and how soon it slows down. */
const CLOUD = { specks: 130, reach: 88, slows: 7 } as const;
/** The highest pressure the sliders give, for the shade of the gas in the neck. */
const FULL_BAR = 10.5;

const SPECKS = Array.from({ length: CLOUD.specks }, (_, i) => ({
  left: i % 2 === 0,
  steep: (i * 0.618034) % 1,
  size: 1.6 + 1.6 * ((i * 0.381966) % 1),
}));

/** The gas that is out: each speck left the mouth when its share of the gas did, at first flat under the cork, later steeper past it. */
function Cloud({ now, freezes }: { now: Moment; freezes: boolean }) {
  const hue = useChartHue();
  const gap = now.cork_cm * VIEW.perCm;
  const steepest = Math.min(55, 10 + 3 * gap);
  return (
    <g fill={freezes ? hue(GAS_HUE) : "currentColor"} fillOpacity={0.75}>
      {SPECKS.slice(0, Math.round(CLOUD.specks * now.gone)).map((speck, i) => {
        const flown = CLOUD.reach * (1 - Math.exp(-CLOUD.slows * (now.gone - i / CLOUD.specks)));
        const angle = (Math.PI / 180) * steepest * speck.steep;
        const x = HALF_MOUTH + 4 + flown * Math.cos(angle);
        return (
          <circle
            key={i}
            cx={(VIEW.axis + (speck.left ? -x : x)).toFixed(1)}
            cy={(VIEW.mouth - 2 - flown * Math.sin(angle)).toFixed(1)}
            r={speck.size.toFixed(1)}
          />
        );
      })}
    </g>
  );
}

/** The neck cut open, its gas the darker the more it is pressed, and the wine below. */
function Neck({ shown, now }: { shown: CorkFigures; now: Moment }) {
  const hue = useChartHue();
  const { axis, mouth, height, perCm } = VIEW;
  const wine = mouth + shown.neck_m * 100 * perCm;
  const half = (y: number) => HALF_MOUTH + WIDENS * (y - mouth);
  const between = (top: number, foot: number) =>
    `${axis - half(top)},${top} ${axis + half(top)},${top} ${axis + half(foot)},${foot} ${axis - half(foot)},${foot}`;
  return (
    <g>
      <polygon
        points={between(mouth, wine)}
        fill={hue(GAS_HUE)}
        fillOpacity={0.08 + (0.62 * now.pressure_bar) / FULL_BAR}
      />
      <polygon points={between(wine, height)} fill={WINE} />
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={axis + side * (half(mouth) + 3)}
          y1={mouth}
          x2={axis + side * (half(height) + 3)}
          y2={height}
          stroke={GLASS}
          strokeWidth={6}
        />
      ))}
    </g>
  );
}

/** The cork, sprung wide as soon as it is out, and how far its foot is from the mouth. */
function Cork({ now }: { now: Moment }) {
  const { axis, mouth, perCm } = VIEW;
  const foot = mouth - now.cork_cm * perCm;
  const top = foot - STOPPER.high;
  return (
    <g fill={CORK} stroke={CORK_EDGE} strokeWidth={1.5}>
      <path d={`M${axis - STOPPER.cap},${top} a${STOPPER.cap},22 0 0 1 ${2 * STOPPER.cap},0 Z`} />
      <polygon
        points={`${axis - STOPPER.foot},${foot} ${axis + STOPPER.foot},${foot} ${axis + STOPPER.top},${top} ${axis - STOPPER.top},${top}`}
      />
    </g>
  );
}

/** The bottle's neck, the cork above it and the gas shooting out between them, `ms` after the cork cleared the mouth. */
export function SceneView({ shown, now, ms }: { shown: CorkFigures; now: Moment; ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const w = (key: string, values?: Record<string, string>) => t(`experiments.corkpop.scene.${key}`, values);
  const freezes = shown.frost > 1;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.corkpop.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Cloud now={now} freezes={freezes} />
      <Neck shown={shown} now={now} />
      <Cork now={now} />
      <g fontSize={13} className="fill-current">
        <text x={350} y={20} textAnchor="end">
          {w("outside", { temp: n(shown.gas_c, 0) })}
        </text>
        <text x={350} y={37} textAnchor="end">
          {w(freezes ? "freezes" : "too_warm")}
        </text>
        <text x={168} y={168} fontSize={19} fontWeight={700}>
          {`${n(ms, 2)}\u00a0ms`}
        </text>
        <text x={168} y={194}>
          {w("neck", { bar: n(now.pressure_bar, 1), temp: n(now.neck_c, 0) })}
        </text>
        <text x={168} y={214}>
          {w("cork", { cm: n(now.cork_cm, 1) })}
        </text>
        <text x={168} y={234}>
          {w("gone", { share: n(100 * now.gone, 0) })}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 46, right: 344, top: 58, foot: 212 } as const;
const COLDS = { most: -70, least: -100 } as const;
const across = (celsius: number) =>
  CHART.left + ((CHART.right - CHART.left) * (celsius - TEMPERATURE_C[0])) / (TEMPERATURE_C[1] - TEMPERATURE_C[0]);
const down = (celsius: number) =>
  CHART.top + ((CHART.foot - CHART.top) * (COLDS.most - celsius)) / (COLDS.most - COLDS.least);

/** How cold the gas gets from a bottle of each temperature, against the line below which carbon dioxide can freeze; the dot is the bottle set. */
export function ColdChart({ setup, shown }: { setup: Setup; shown: CorkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const w = (key: string, values?: Record<string, string>) => t(`experiments.corkpop.chart.${key}`, values);
  const curve = Array.from({ length: TEMPERATURE_C[1] - TEMPERATURE_C[0] + 1 }, (_, i) => TEMPERATURE_C[0] + i)
    .map((c) => `${across(c).toFixed(1)},${down(figures({ ...setup, temperature_c: c }).gas_c).toFixed(1)}`)
    .join(" ");
  const legend = [
    { y: 20, colour: hue(GAS_HUE), dash: undefined, text: w("gas") },
    { y: 39, colour: "currentColor", dash: "5 4", text: w("frost", { temp: n(shown.frost_c, 1) }) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.corkpop.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {legend.map(({ y, colour, dash, text }) => (
        <g key={y}>
          <line x1={12} y1={y - 4} x2={36} y2={y - 4} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
          <text x={43} y={y} fontSize={13} className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <g fontSize={13} className="fill-current">
        {[-70, -80, -90, -100].map((c) => (
          <g key={c}>
            <line
              x1={CHART.left}
              y1={down(c)}
              x2={CHART.right}
              y2={down(c)}
              stroke="currentColor"
              strokeOpacity={c === COLDS.least ? 1 : 0.2}
            />
            <text x={CHART.left - 6} y={down(c) + 4} textAnchor="end">
              {n(c, 0)}
            </text>
          </g>
        ))}
        {[5, 10, 15, 20, 25, 30].map((c) => (
          <g key={c}>
            <line x1={across(c)} y1={CHART.foot} x2={across(c)} y2={CHART.foot + 5} stroke="currentColor" />
            <text x={across(c)} y={CHART.foot + 19} textAnchor="middle">
              {c}
            </text>
          </g>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {w("axis")}
        </text>
      </g>
      <line
        x1={CHART.left}
        y1={down(shown.frost_c)}
        x2={CHART.right}
        y2={down(shown.frost_c)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline points={curve} fill="none" stroke={hue(GAS_HUE)} strokeWidth={2.5} />
      <circle
        cx={across(setup.temperature_c)}
        cy={down(shown.gas_c)}
        r={6}
        fill={hue(GAS_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** Where the work of the gas goes: the cork's part and all the rest, as one bar. */
export function EnergyView({ shown }: { shown: CorkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = 332;
  const cork = (wide * shown.cork_j) / shown.work_j;
  const rows = [
    { key: "cork", hue: CORK_HUE, joules: shown.cork_j, x: 14, wide: cork, y: 72 },
    { key: "rest", hue: GAS_HUE, joules: shown.work_j - shown.cork_j, x: 14 + cork, wide: wide - cork, y: 94 },
  ];
  return (
    <svg
      viewBox="0 0 360 108"
      role="img"
      aria-label={t("experiments.corkpop.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((row) => (
        <g key={row.key}>
          <rect x={row.x} y={16} width={row.wide} height={28} fill={hue(row.hue)} />
          <rect x={14} y={row.y - 11} width={14} height={12} fill={hue(row.hue)} />
          <text x={35} y={row.y} fontSize={13} className="fill-current">
            {t(`experiments.corkpop.energy.${row.key}`, { n: formatNumber(row.joules, 1, locale) })}
          </text>
        </g>
      ))}
      <rect x={14} y={16} width={wide} height={28} fill="none" stroke="currentColor" />
    </svg>
  );
}
