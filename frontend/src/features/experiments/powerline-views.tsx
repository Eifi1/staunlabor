/**
 * The drawings of the power line's page: `SceneView`, `LossChart`, `TrickView`.
 *
 * Apart from `powerline-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `powerline-sections.tsx` the text below it, and
 * this file the drawings. Every number drawn is the port's (`simulate/powerline.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, HOT_W_M, lostShare, type Line, type LineFigures } from "./simulate/powerline";
import { STAGE, VIEW_FRAME } from "./stage";

const HEAT_HUE = 1;
const LAMP_HUE = 2;
const TOWN_HUE = 3;

/** The voltages the page's buttons set and its charts mark: a socket's, and the Swiss grid's own levels. */
export const LEVELS_V = [400, 16_000, 110_000, 380_000] as const;

/** A quantity in the unit that suits its size, three figures that count: 6.73 kW, 15.8 MW. */
function scaled(value: number, units: readonly string[], locale: string): string {
  const step = Math.min(units.length - 1, Math.max(0, Math.floor(Math.log10(value) / 3 + 1e-9)));
  return `${formatSig(value / 1000 ** step, locale, 3)} ${units[step]}`;
}

export const inWatts = (w: number, locale: string) => scaled(w, ["W", "kW", "MW"], locale);
export const inVolts = (v: number, locale: string) => scaled(v, ["V", "kV"], locale);

/** The scene in its own units: the ground, the wires' ends, the pylons and how tall the socket's and the highest are. */
const SCENE = { width: 560, height: 296, ground: 236 };
const ENDS = { left: 116, right: 452, y: 206 };
const PYLONS = [178, 284, 390] as const;
const TALL = { least: 52, most: 146, from: 400, to: 800_000 };
const ARMS = [0, 16, 32] as const;
const BAND = { left: 40, right: 520, top: 250, height: 18 };

/** How tall a pylon is drawn: taller for more voltage, by its logarithm. Not to scale. */
function pylonHeight(voltage: number): number {
  const share = Math.log(voltage / TALL.from) / Math.log(TALL.to / TALL.from);
  return TALL.least + Math.min(1, Math.max(0, share)) * (TALL.most - TALL.least);
}

/** One wire over all the pylons, hanging a little in every span. */
function wirePath(top: number, arm: number): string {
  const points = [
    { x: ENDS.left, y: ENDS.y - 6 + arm / 4 },
    ...PYLONS.map((x) => ({ x, y: top + 6 + arm })),
    { x: ENDS.right, y: ENDS.y - 6 + arm / 4 },
  ];
  return points
    .slice(1)
    .reduce(
      (path, to, i) =>
        `${path} Q${(points[i].x + to.x) / 2},${((points[i].y + to.y) / 2 + 14).toFixed(1)} ${to.x},${to.y.toFixed(1)}`,
      `M${points[0].x},${points[0].y.toFixed(1)}`,
    );
}

/** A mast with three arms, an insulator at each. */
function Pylon({ x, top }: { x: number; top: number }) {
  return (
    <g stroke="currentColor" fill="none" strokeWidth={2}>
      <path d={`M${x - 11},${SCENE.ground} L${x - 2},${top} H${x + 2} L${x + 11},${SCENE.ground}`} />
      {ARMS.map((arm) => (
        <path key={arm} d={`M${x - 13},${top + arm} H${x + 13} M${x},${top + arm} v6`} />
      ))}
    </g>
  );
}

/** The power station: a hall with its roof and a transformer beside it, where the wires begin. */
function Station() {
  const { ground } = SCENE;
  return (
    <g stroke="currentColor" strokeWidth={2} fill="var(--bg-surface-2)">
      <path d={`M16,${ground} V186 L36,172 V186 L56,172 V186 L76,172 V${ground} Z`} />
      <path d={`M50,194 l-9,16 h8 l-4,14 l12,-18 h-8 l5,-12 z`} fill="currentColor" stroke="none" />
      <rect x={96} y={214} width={24} height={22} />
      <path d={`M${ENDS.left - 8},214 V${ENDS.y - 6} M${ENDS.left},214 V${ENDS.y - 6}`} />
    </g>
  );
}

/** The houses: left edge, width, height to the eaves. */
const HOUSES = [
  { x: 470, wide: 24, high: 26 },
  { x: 497, wide: 28, high: 40 },
  { x: 528, wide: 22, high: 24 },
] as const;

/** The town, its windows lit while its power arrives. */
function Town({ lit }: { lit: boolean }) {
  const hue = useChartHue();
  const { ground } = SCENE;
  const pane = lit ? hue(LAMP_HUE) : "var(--bg-surface-2)";
  return (
    <g stroke="currentColor" strokeWidth={2} fill="var(--bg-surface-2)">
      <rect x={446} y={214} width={16} height={22} />
      <path d={`M${ENDS.right},214 V${ENDS.y - 6}`} />
      {HOUSES.map(({ x, wide, high }) => (
        <g key={x}>
          <path
            d={`M${x},${ground} V${ground - high} l${wide / 2},-11 l${wide / 2},11 V${ground} Z`}
            strokeLinejoin="round"
          />
          {Array.from({ length: Math.floor((high - 10) / 11) + 1 }, (_, row) =>
            [0.3, 0.7].map((at) => (
              <rect
                key={`${row}-${at}`}
                x={x + at * wide - 3.5}
                y={ground - high + 3 + row * 11}
                width={7}
                height={7}
                fill={pane}
                strokeWidth={1}
              />
            )),
          )}
        </g>
      ))}
    </g>
  );
}

/** A bird on the top wire, at the middle of the span before the last pylon. */
function Bird({ top }: { top: number }) {
  const [x, y] = [(PYLONS[1] + PYLONS[2]) / 2, top + 6 + 7];
  return (
    <g fill="currentColor" stroke="currentColor" aria-hidden>
      <path d={`M${x - 3},${y} v-5 M${x + 3},${y} v-5`} strokeWidth={1.2} />
      <ellipse cx={x} cy={y - 9} rx={8} ry={5} />
      <circle cx={x + 8} cy={y - 14} r={3.6} />
      <path d={`M${x + 11},${y - 15} l5,1.5 l-5,1.5 z M${x - 6},${y - 10} l-9,3 l8,2 z`} />
    </g>
  );
}

/** Where the station's power ends up: a band cut into what arrives and what heats the air. */
function Band({ shown }: { shown: LineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, height } = BAND;
  const share = shown.lost_share;
  const cut = share === null ? left : right - share * (right - left);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.powerline.play.${key}`, o);
  return (
    <g>
      {share !== null && (
        <>
          <rect x={left} y={top} width={cut - left} height={height} fill={hue(TOWN_HUE)} fillOpacity={0.6} />
          <rect x={cut} y={top} width={right - cut} height={height} fill={hue(HEAT_HUE)} />
        </>
      )}
      <rect x={left} y={top} width={right - left} height={height} fill="none" stroke="currentColor" />
      <g fontSize={15} className="fill-current">
        <text x={left} y={top + height + 17}>
          {share === null ? p("band_dead") : p("band_arrives", { share: formatSig(100 * (1 - share), locale, 3) })}
        </text>
        {share !== null && (
          <text x={right} y={top + height + 17} textAnchor="end">
            {p("band_heat", { share: formatSig(100 * share, locale, 3) })}
          </text>
        )}
      </g>
    </g>
  );
}

/**
 * The line from the station to the town: three wires over pylons that grow with
 * the voltage, glowing with the heat of a metre, the windows lit or dark, and
 * under it where the station's power ends up.
 */
export function SceneView({ line, shown }: { line: Line; shown: LineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = SCENE.ground - pylonHeight(line.voltage_v);
  const glow = Math.min(1, (shown.heat_w_m ?? 0) / HOT_W_M);
  const p = (key: string) => t(`experiments.powerline.play.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.powerline.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={8} y1={SCENE.ground} x2={552} y2={SCENE.ground} stroke="currentColor" strokeWidth={1.5} />
      {PYLONS.map((x) => (
        <Pylon key={x} x={x} top={top} />
      ))}
      {ARMS.map((arm) => (
        <g key={arm} fill="none">
          <path d={wirePath(top, arm)} stroke={hue(HEAT_HUE)} strokeOpacity={0.75 * Math.sqrt(glow)} strokeWidth={8} />
          <path d={wirePath(top, arm)} stroke="currentColor" strokeWidth={1.6} />
        </g>
      ))}
      <Bird top={top} />
      <Station />
      <Town lit={shown.arrives} />
      <Band shown={shown} />
      <g className="fill-current" textAnchor="middle">
        <g fontSize={15}>
          <text x={56} y={138}>
            {p("station")}
          </text>
          <text x={506} y={138}>
            {p("town")}
          </text>
        </g>
        <g fontSize={17} fontWeight={600}>
          {shown.station_w !== null && (
            <text x={56} y={158}>
              {inWatts(shown.station_w, locale)}
            </text>
          )}
          <text x={506} y={158}>
            {shown.arrives ? inWatts(line.power_w, locale) : p("dark")}
          </text>
        </g>
        <text x={284} y={30} fontSize={22} fontWeight={600}>
          {inVolts(line.voltage_v, locale)}
        </text>
        {shown.current_a !== null && (
          <text x={284} y={52} fontSize={16}>
            {`${formatSig(shown.current_a, locale, 3)} A`}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The chart's frame in its own units, its axis from 200 V to a million volts, a tenfold as wide everywhere. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 142, top: 26, from: 200, to: 1e6, most: 50 };

/**
 * The share lost over the voltage, for the line as it is set. To the left of
 * the shaded edge the town's power cannot arrive at all; there half is lost.
 */
export function LossChart({ line, shown }: { line: Line; shown: LineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.powerline.chart.${key}`);
  const span = Math.log(CHART.to / CHART.from);
  const x = (v: number) => CHART.left + (Math.log(v / CHART.from) / span) * (CHART.right - CHART.left);
  const y = (percent: number) => CHART.base - (percent / CHART.most) * (CHART.base - CHART.top);
  const edge = Math.min(CHART.to, Math.max(CHART.from, shown.least_v));
  const curve = Array.from({ length: 121 }, (_, i) => edge * (CHART.to / edge) ** ((i / 120) ** 2)).flatMap((v) => {
    const share = lostShare({ ...line, voltage_v: Math.min(CHART.to, v * (1 + 1e-9)) });
    return share === null ? [] : [`${x(v).toFixed(1)},${y(100 * share).toFixed(1)}`];
  });
  const now = x(line.voltage_v);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.powerline.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={x(edge) - CHART.left}
        height={CHART.base - CHART.top}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <line x1={now} y1={CHART.top + 18} x2={now} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(HEAT_HUE)} strokeWidth={2.5} />
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {shown.lost_share !== null && <circle cx={now} cy={y(100 * shown.lost_share)} r={4.5} fill={hue(HEAT_HUE)} />}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("axis_lost")}
        </text>
        {x(edge) - CHART.left > 118 && (
          <text x={CHART.left + 5} y={CHART.top + 12}>
            {c("dead")}
          </text>
        )}
        {[0, 25, 50].map((percent) => (
          <text key={percent} x={CHART.left - 5} y={y(percent) + 3} textAnchor="end">
            {formatNumber(percent, 0, locale)}
          </text>
        ))}
        {LEVELS_V.map((v) => (
          <text key={v} x={x(v)} y={CHART.base + 13} textAnchor="middle">
            {formatSig(v / 1000, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("axis_volts")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units: 84 to a metre, the person's middle and height, each level's middle. */
const TRICK = { width: 320, height: 200, metre: 84, floor: 160, person: 26, tall: 1.7, at: [116, 208, 252, 296] };

/** A cross-section as a length across: in metres from a metre on, else in millimetres. */
function across(mm: number, locale: string): string {
  return mm >= 1000 ? `${formatNumber(mm / 1000, 2, locale)} m` : `${formatSig(mm, locale, 2)} mm`;
}

/** How thick each wire would have to be to lose a twentieth, at the four voltages, a person beside them. */
export function TrickView({ line }: { line: Line }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { floor, person, metre } = TRICK;
  const head = floor - TRICK.tall * metre;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.powerline.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="currentColor" aria-hidden>
        <circle cx={person} cy={head + 9} r={9} />
        <rect x={person - 11} y={head + 21} width={22} height={58} rx={8} />
        <rect x={person - 9} y={head + 70} width={8} height={floor - head - 70} rx={3} />
        <rect x={person + 1} y={head + 70} width={8} height={floor - head - 70} rx={3} />
      </g>
      <line x1={8} y1={floor} x2={312} y2={floor} stroke="currentColor" />
      {LEVELS_V.map((voltage_v, i) => {
        const mm = figures({ ...line, voltage_v }).needed_mm;
        const r = Math.max(1.1, (mm / 2000) * metre);
        const x = TRICK.at[i];
        return (
          <g key={voltage_v}>
            <circle
              cx={x}
              cy={floor - r}
              r={r}
              fill={hue(TOWN_HUE)}
              fillOpacity={r > 5 ? 0.7 : 1}
              stroke="currentColor"
              strokeWidth={r > 5 ? 1 : 0}
            />
            <g fontSize={10.5} textAnchor="middle" className="fill-current">
              <text x={x} y={floor + 15}>
                {inVolts(voltage_v, locale)}
              </text>
              <text x={x} y={floor + 31} fontWeight={600}>
                {across(mm, locale)}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
