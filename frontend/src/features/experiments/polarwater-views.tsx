/**
 * The drawings of the page "The jet that bends": `JetView`, `PullView`, `IonsView`,
 * `ShareChart`.
 *
 * `polarwater-page.tsx` holds the state and the play, `polarwater-sections.tsx` the
 * text below it. The jet's way, the pulls and the distances are the port's
 * (`simulate/polarwater.ts`); the drops are drawn larger than they are.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COMB_BELOW_M,
  FLOOR_M,
  KEEP,
  LEAST_LOG_SIGMA,
  liquid,
  LIQUID_NAMES,
  MOST_LOG_SIGMA,
  share,
  THREAD_M,
  type JetFigures,
  type Point,
  type Setup,
} from "./simulate/polarwater";
import { STAGE, VIEW_FRAME } from "./stage";

const LIQUID_HUE = 0;
const PLUS_HUE = 1;
const MINUS_HUE = 2;

/** The scene in its own units: 10 to a centimetre, the nozzle's mouth at (190, 26). */
const SCENE = { width: 520, height: 350, x: 190, y: 26, cm: 10 } as const;
/** Between two drops, in points of the port's path (2 ms each). */
const APART = 6;
/** What a drop counts as uncharged below, µC/kg: a hundredth of what the page's comb gives. */
const NAUGHT = 0.4;

const xOf = (cm: number) => SCENE.x + SCENE.cm * cm;
const yOf = (cm: number) => SCENE.y + SCENE.cm * cm;

/** Where a drop is `at` path points after it broke off, between the points in a straight line. */
function along(path: readonly Point[], at: number): Point {
  const k = Math.min(Math.floor(at), path.length - 2);
  const [[x0, y0], [x1, y1]] = [path[k], path[k + 1]];
  const part = Math.min(at - k, 1);
  return [x0 + part * (x1 - x0), y0 + part * (y1 - y0)];
}

/** The comb, its teeth's tips where the model has its charge; its charge above it. */
function Comb({ setup, color }: { setup: Setup; color: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [x, y] = [xOf(setup.distance_cm), yOf(100 * COMB_BELOW_M)];
  return (
    <g>
      {Array.from({ length: 9 }, (_, k) => (
        <line key={k} x1={x} y1={y - 28 + 7 * k} x2={x + 26} y2={y - 28 + 7 * k} stroke={color} strokeWidth={2.5} />
      ))}
      <rect x={x + 26} y={y - 31} width={9} height={62} rx={3} fill={color} />
      <rect x={x + 35} y={y - 7} width={62} height={14} rx={5} fill={color} />
      <text x={x + 42} y={y - 38} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {t("experiments.polarwater.scene.comb", { charge: formatNumber(setup.charge_nc, 0, locale) })}
      </text>
    </g>
  );
}

/** What stands on the left of the jet: the liquid and the drops' charge. */
function Words({ name, drops }: { name: string; drops: string }) {
  return (
    <g className="fill-current" textAnchor="end" fontSize={14}>
      <text x={SCENE.x - 28} y={44} fontWeight={600}>
        {name}
      </text>
      <text x={SCENE.x - 28} y={170}>
        {drops}
      </text>
    </g>
  );
}

/**
 * The jet beside the comb, to scale: the thread down to its break, the drops
 * coloured by the sign of their charge, dashed the way without a comb, and the
 * grounded tube when it stands round the nozzle.
 */
export function JetView({
  setup,
  path,
  shown,
  name,
  clock,
}: {
  setup: Setup;
  path: readonly Point[];
  shown: JetFigures;
  /** What the liquid is called in the drawing. */
  name: string;
  /** Milliseconds of the jet's own time. */
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string, o?: Record<string, string>) => t(`experiments.polarwater.scene.${key}`, o);
  const [comb, opposite] = setup.charge_nc > 0 ? [PLUS_HUE, MINUS_HUE] : [MINUS_HUE, PLUS_HUE];
  const charged = shown.charge_uc_kg >= NAUGHT;
  const drop = charged ? hue(opposite) : hue(LIQUID_HUE);
  const phase = (clock / (0.2 * KEEP)) % APART;
  const count = Math.ceil((path.length - 1 - phase) / APART);
  const [land] = path[path.length - 1];
  const [mouth, floor, broken] = [SCENE.y, yOf(100 * FLOOR_M), yOf(100 * THREAD_M)];
  const said = charged ? words(setup.charge_nc > 0 ? "minus" : "plus") : words("none");
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.polarwater.view_jet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={SCENE.x} y1={broken} x2={SCENE.x} y2={floor} stroke="currentColor" strokeDasharray="4 5" />
      <line x1={60} y1={floor + 6} x2={SCENE.width - 60} y2={floor + 6} stroke="currentColor" strokeWidth={2} />
      <rect x={SCENE.x - 9} y={0} width={18} height={mouth} className="fill-current" fillOpacity={0.6} />
      <line x1={SCENE.x} y1={mouth} x2={SCENE.x} y2={broken} stroke={hue(LIQUID_HUE)} strokeWidth={4} />
      {Array.from({ length: count }, (_, k) => {
        const [x, y] = along(path, phase + k * APART);
        return <circle key={k} cx={xOf(x)} cy={yOf(y)} r={4.2} fill={drop} />;
      })}
      {setup.shielded && (
        <path
          d={`M${SCENE.x - 14} ${mouth - 8}V${broken + 14}M${SCENE.x + 14} ${mouth - 8}V${broken + 14}`}
          stroke="currentColor"
          strokeWidth={4}
        />
      )}
      <Comb setup={setup} color={setup.charge_nc === 0 ? "currentColor" : hue(comb)} />
      <Words name={name} drops={said} />
      <text x={xOf(land) + 16} y={floor - 6} fontSize={14} fontWeight={600} className="fill-current">
        {words("aside", { shift: formatNumber(10 * land, land < 0.1 ? 2 : 0, locale) })}
      </text>
    </svg>
  );
}

const PULLS = { width: 340, height: 176, left: 14, right: 326, least: -6, most: 2 } as const;

/** The pulls where the comb is nearest, beside gravity, on a scale of powers of ten. */
export function PullView({ shown }: { shown: JetFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (log: number) =>
    PULLS.left + ((log - PULLS.least) / (PULLS.most - PULLS.least)) * (PULLS.right - PULLS.left);
  const said = (v: number) => {
    if (v === 0) return formatNumber(0, 0, locale);
    if (v < 1e-4) return `< ${formatNumber(1e-4, 4, locale)}`;
    return formatNumber(v, v >= 1 ? 1 : v >= 0.01 ? 3 : 4, locale);
  };
  const rows = [
    { key: "charge", value: shown.charge_pull, color: hue(PLUS_HUE) },
    { key: "dipoles", value: shown.dipole_pull, color: hue(LIQUID_HUE) },
    { key: "weight", value: 9.81, color: "currentColor" },
  ];
  return (
    <svg
      viewBox={`0 0 ${PULLS.width} ${PULLS.height}`}
      role="img"
      aria-label={t("experiments.polarwater.view_pulls")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, value, color }, k) => (
        <g key={key}>
          <text x={PULLS.left} y={20 + 50 * k} fontSize={12} className="fill-current">
            {`${t(`experiments.polarwater.pulls.${key}`)}: ${said(value)} m/s²`}
          </text>
          <rect
            x={PULLS.left}
            y={27 + 50 * k}
            width={value > 0 ? Math.max(0, x(Math.log10(value)) - PULLS.left) : 0}
            height={11}
            rx={2}
            fill={color}
          />
        </g>
      ))}
      {[-6, -4, -2, 0, 2].map((log) => (
        <line key={log} x1={x(log)} y1={148} x2={x(log)} y2={154} stroke="currentColor" />
      ))}
      <line x1={PULLS.left} y1={148} x2={PULLS.right} y2={148} stroke="currentColor" />
      <text x={PULLS.left} y={168} fontSize={11} className="fill-current">
        10⁻⁶
      </text>
      <text x={x(0)} y={168} fontSize={11} textAnchor="middle" className="fill-current">
        1
      </text>
      <text x={PULLS.right} y={168} fontSize={11} textAnchor="end" className="fill-current">
        100 m/s²
      </text>
    </svg>
  );
}

/** Two and a half units to a nanometre: the circle of lamp oil is 71 across the middle. */
const IONS = { width: 340, height: 176, cx: 92, cy: 88, nm: 2.5 } as const;

/** How far apart two ions must be before the heat parts them, to scale in every liquid. */
export function IonsView({ shown }: { shown: JetFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r = IONS.nm * shown.bjerrum_nm;
  const words = (key: string, o?: Record<string, string>) => t(`experiments.polarwater.ions.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${IONS.width} ${IONS.height}`}
      role="img"
      aria-label={t("experiments.polarwater.view_ions")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle
        cx={IONS.cx}
        cy={IONS.cy}
        r={r}
        fill={hue(MINUS_HUE)}
        fillOpacity={0.18}
        stroke={hue(MINUS_HUE)}
        strokeWidth={1.5}
      />
      <circle cx={IONS.cx} cy={IONS.cy} r={1.2} fill={hue(PLUS_HUE)} />
      <text x={186} y={60} fontSize={12} className="fill-current">
        {words("free")}
      </text>
      <text x={186} y={84} fontSize={18} fontWeight={600} className="fill-current">
        {`${formatNumber(shown.bjerrum_nm, shown.bjerrum_nm < 10 ? 2 : 1, locale)} nm`}
      </text>
      <path d={`M186 118h${10 * IONS.nm}M186 113v10M${186 + 10 * IONS.nm} 113v10`} stroke="currentColor" fill="none" />
      <text x={194 + 10 * IONS.nm} y={122} fontSize={12} className="fill-current">
        10 nm
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 220, left: 44, right: 330, top: 34, bottom: 172 } as const;
const TICKS: readonly (readonly [number, string])[] = [
  [-12, "10⁻¹²"],
  [-9, "10⁻⁹"],
  [-6, "10⁻⁶"],
  [-3, "10⁻³"],
];
/** Where each liquid's name stands beside its dot. */
const NAMES = {
  tap: { dx: 24, dy: -12, anchor: "end" },
  pure: { dx: 6, dy: 24, anchor: "start" },
  kerosene: { dx: -4, dy: -12, anchor: "start" },
} as const;

/** What part of the charge reaches the drops in time, over the conductivity: one
 *  curve for every liquid, polar or not. */
export function ShareChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (log: number) =>
    CHART.left + ((log - LEAST_LOG_SIGMA) / (MOST_LOG_SIGMA - LEAST_LOG_SIGMA)) * (CHART.right - CHART.left);
  const y = (part: number) => CHART.bottom - part * (CHART.bottom - CHART.top);
  const curve = Array.from({ length: 89 }, (_, k) => LEAST_LOG_SIGMA + k / 8);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.polarwater.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 50, 100].map((percent) => (
        <g key={percent}>
          <line
            x1={CHART.left}
            y1={y(percent / 100)}
            x2={CHART.right}
            y2={y(percent / 100)}
            stroke="currentColor"
            strokeOpacity={percent ? 0.15 : 0.5}
          />
          <text x={CHART.left - 5} y={y(percent / 100) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${percent}%`}
          </text>
        </g>
      ))}
      {TICKS.map(([log, words]) => (
        <text key={log} x={x(log)} y={CHART.bottom + 19} fontSize={11} textAnchor="middle" className="fill-current">
          {words}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={211} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.polarwater.chart.axis")}
      </text>
      <polyline
        points={curve.map((log) => `${x(log).toFixed(1)},${y(share(log)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(PLUS_HUE)}
        strokeWidth={2}
      />
      {LIQUID_NAMES.map((name) => {
        const log = liquid(name).log_sigma;
        const { dx, dy, anchor } = NAMES[name];
        return (
          <g key={name}>
            <circle cx={x(log)} cy={y(share(log))} r={4.5} fill={hue(LIQUID_HUE)} />
            <text x={x(log) + dx} y={y(share(log)) + dy} fontSize={11} textAnchor={anchor} className="fill-current">
              {t(`experiments.polarwater.liquids.${name}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
