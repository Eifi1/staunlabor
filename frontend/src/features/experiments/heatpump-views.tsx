/**
 * The drawings of the heat pump's page: `SceneView`, `ReachChart`, `TrickView`.
 *
 * The page (`heatpump-page.tsx`) holds the state and the play,
 * `heatpump-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/heatpump.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, HEAT_KWH, MEASURED, performance, type HeatpumpFigures, type Machine } from "./simulate/heatpump";
import { STAGE, VIEW_FRAME } from "./stage";

const HOT_HUE = 1;
const COLD_HUE = 2;
const WORK_HUE = 4;

/** The scene in its own units: the refrigerant's ring, the middle of the bands, their greatest height
 *  and the greatest height of one kilowatt-hour, the two sides' boxes. */
const SCENE = { width: 440, height: 298, band: 110, unit: 16 } as const;
const RING = { left: 130, right: 310, top: 90, bottom: 210 } as const;
const MIDDLE = { x: (RING.left + RING.right) / 2, y: (RING.top + RING.bottom) / 2 } as const;
const BOX = { left: 4, right: 322, top: 36, width: 114, height: 220 } as const;
/** The refrigerant's drops, and the fins on either coil. */
const DROPS = 14;
const FINS = [108, 122, 136, 150, 164, 178, 192] as const;

/** Where a drop is after `part` of a round, from the lower left corner clockwise, and in which state. */
function dropAt(part: number): { x: number; y: number; hot: boolean; vapour: boolean } {
  const [wide, tall] = [RING.right - RING.left, RING.bottom - RING.top];
  let way = part * 2 * (wide + tall);
  if (way < tall) return { x: RING.left, y: RING.bottom - way, hot: false, vapour: way > tall / 2 };
  way -= tall;
  if (way < wide) return { x: RING.left + way, y: RING.top, hot: way > wide / 2, vapour: true };
  way -= wide;
  if (way < tall) return { x: RING.right, y: RING.top + way, hot: true, vapour: way < tall / 2 };
  way -= tall;
  return { x: RING.right - way, y: RING.bottom, hot: way < wide / 2, vapour: false };
}

/** A band of energy to the right, as high as it is much, with a head. */
function Band({ from, to, height, fill }: { from: number; to: number; height: number; fill: string }) {
  const [half, neck] = [height / 2, to - 12];
  const { y } = MIDDLE;
  const points = [
    [from, y - half],
    [neck, y - half],
    [neck, y - half - 5],
    [to, y],
    [neck, y + half + 5],
    [neck, y + half],
    [from, y + half],
  ];
  return <polygon points={points.map((p) => p.join(",")).join(" ")} fill={fill} fillOpacity={0.75} />;
}

/** The ring of pipe with its two coils, the compressor on top, the valve below, and the drops in it. */
function Ring({ round }: { round: number }) {
  const hue = useChartHue();
  const { x } = MIDDLE;
  const pipe = (path: string, colour: string) => <path d={path} fill="none" stroke={colour} strokeWidth={3} />;
  const [cold, hot] = [hue(COLD_HUE), hue(HOT_HUE)];
  return (
    <g>
      {pipe(`M${x},${RING.top} H${RING.left} V${RING.bottom} H${x}`, cold)}
      {pipe(`M${x},${RING.top} H${RING.right} V${RING.bottom} H${x}`, hot)}
      {FINS.map((y) => (
        <g key={y} strokeWidth={1.5}>
          <line x1={RING.left - 9} y1={y} x2={RING.left + 9} y2={y} stroke={cold} />
          <line x1={RING.right - 9} y1={y} x2={RING.right + 9} y2={y} stroke={hot} />
        </g>
      ))}
      {Array.from({ length: DROPS }, (_, k) => {
        const drop = dropAt((k / DROPS + round) % 1);
        const colour = drop.hot ? hot : cold;
        return (
          <circle
            key={k}
            cx={drop.x}
            cy={drop.y}
            r={4}
            fill={drop.vapour ? "var(--bg-surface-2)" : colour}
            stroke={colour}
            strokeWidth={1.8}
          />
        );
      })}
      <circle cx={x} cy={RING.top} r={14} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${x - 5},${RING.top - 8} L${x + 9},${RING.top} L${x - 5},${RING.top + 8} Z`}
        className="fill-current"
      />
      <path
        d={`M${x - 11},${RING.bottom - 8} L${x + 11},${RING.bottom + 8} V${RING.bottom - 8} L${x - 11},${RING.bottom + 8} Z`}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** The two sides: a tinted box for the cold and one for the warm, a roof on the house, a handle on the fridge. */
function Sides({ fridge }: { fridge: boolean }) {
  const hue = useChartHue();
  const box = (x: number, index: number, outlined: boolean) => (
    <rect
      x={x}
      y={BOX.top}
      width={BOX.width}
      height={BOX.height}
      rx={6}
      fill={hue(index)}
      fillOpacity={0.1}
      stroke={outlined ? "currentColor" : "none"}
      strokeWidth={2}
    />
  );
  const roof = BOX.right + BOX.width / 2;
  return (
    <g>
      {box(BOX.left, COLD_HUE, fridge)}
      {box(BOX.right, HOT_HUE, !fridge)}
      {fridge ? (
        <line x1={11} y1={86} x2={11} y2={100} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      ) : (
        <path
          d={`M${BOX.right - 2},${BOX.top} L${roof},8 L${BOX.right + BOX.width + 2},${BOX.top}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/** What goes back through walls and door from the warm side to the cold one, along the foot. */
function WayBack({ label }: { label: string }) {
  const [from, to] = [BOX.right + BOX.width / 2, BOX.left + BOX.width / 2];
  const foot = BOX.top + BOX.height;
  return (
    <g>
      <path
        d={`M${from},${foot + 3} V${foot + 16} H${to} V${foot + 9}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <path d={`M${to - 4},${foot + 10} L${to},${foot + 2} L${to + 4},${foot + 10} Z`} className="fill-current" />
      <text x={SCENE.width / 2} y={foot + 33} fontSize={12} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/**
 * The machine between its two sides: heat from the cold as a band from the
 * left, electricity from above, the heat out as a band to the right, all three
 * on one scale; between them the refrigerant's ring, filled drops liquid, rings
 * vapour, `round` its share of a round; at the foot what goes back.
 */
export function SceneView({ machine, shown, round }: { machine: Machine; shown: HeatpumpFigures; round: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const fridge = machine.place === "fridge";
  const s = (key: string, o?: Record<string, string>) => t(`experiments.heatpump.scene.${key}`, o);
  const side = (key: string, o?: Record<string, string>) => s(`${machine.place}.${key}`, o);
  const kwh = (value: number) => `${formatNumber(value, 2, locale)} kWh`;
  // Rounded first, and a nought added: a sweep just below 0 °C would read "−0".
  const degrees = (value: number) => `${formatNumber(Math.round(value) + 0, 0, locale)} °C`;
  const bar = (value: number) => `${formatNumber(value, 1, locale)} bar`;
  // One scale for the three, small enough for the heat out to fit.
  const unit = Math.min(SCENE.unit, SCENE.band / shown.cop);
  const { x } = MIDDLE;
  const edge = { left: BOX.left + 8, right: BOX.right + BOX.width - 8 };
  const write = (at: number, y: number, words: string, anchor: "start" | "middle" | "end", bold = false) => (
    <text x={at} y={y} fontSize={12} fontWeight={bold ? 700 : 400} textAnchor={anchor} className="fill-current">
      {words}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.heatpump.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Sides fridge={fridge} />
      <Band from={BOX.left + 8} to={RING.left - 12} height={shown.drawn_kwh * unit} fill={hue(COLD_HUE)} />
      <Band from={RING.right + 12} to={edge.right + 4} height={shown.cop * unit} fill={hue(HOT_HUE)} />
      <path
        d={`M${x - unit / 2},8 V60 H${x - unit / 2 - 5} L${x},73 L${x + unit / 2 + 5},60 H${x + unit / 2} V8 Z`}
        fill={hue(WORK_HUE)}
        fillOpacity={0.75}
      />
      <Ring round={round} />
      {write(edge.left, 54, side("cold"), "start")}
      {write(edge.left, 71, degrees(machine.cold_c), "start", true)}
      {write(edge.right, 54, side("warm"), "end")}
      {write(edge.right, 71, degrees(machine.warm_c), "end", true)}
      {write(x + 16, 24, `${formatNumber(1, 0, locale)} kWh`, "start", true)}
      {write(x + 16, 40, s("electricity"), "start")}
      {write(edge.left, 231, kwh(shown.drawn_kwh), "start", true)}
      {write(edge.left, 247, side("drawn"), "start")}
      {write(edge.right, 231, kwh(shown.cop), "end", true)}
      {write(edge.right, 247, side("out"), "end")}
      {write(x, 121, s("squeeze"), "middle")}
      {write(x, 195, s("let_go"), "middle")}
      {write(RING.left + 14, 143, s("boils"), "start")}
      {write(RING.left + 14, 158, degrees(shown.boils_c), "start")}
      {write(RING.left + 14, 173, bar(shown.low_bar), "start")}
      {write(RING.right - 14, 143, s("condenses"), "end")}
      {write(RING.right - 14, 158, degrees(shown.condenses_c), "end")}
      {write(RING.right - 14, 173, bar(shown.high_bar), "end")}
      <WayBack label={side("back", { n: formatNumber(shown.back_kwh, 2, locale) })} />
    </svg>
  );
}

/** The chart's frame in its own units, its cold end and its mild end in °C. */
const CHART = { width: 360, height: 208, left: 34, right: 308, base: 168, top: 26, cold: -20, mild: 15 } as const;
const REFERENCES = [35, 55] as const;

/**
 * Heat for one kilowatt-hour of electricity against the cold side's
 * temperature: the chosen water as a line, 35 and 55 °C dashed, the Swiss test
 * centre's medians for these two as discs and rings, and where the machine is.
 */
export function ReachChart({ machine }: { machine: Machine }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.heatpump.chart.${key}`);
  const now = performance(machine);
  const top = Math.max(6.5, 1.15 * now);
  const x = (cold: number) =>
    CHART.left + ((cold - CHART.cold) / (CHART.mild - CHART.cold)) * (CHART.right - CHART.left);
  const y = (cop: number) => CHART.base - (cop / top) * (CHART.base - CHART.top);
  const curve = (warm_c: number) =>
    Array.from({ length: 71 }, (_, k) => CHART.cold + k / 2)
      .map((cold_c) => [cold_c, performance({ ...machine, cold_c, warm_c })] as const)
      .filter(([, cop]) => cop <= top);
  const line = (warm: number) =>
    curve(warm)
      .map(([cold, cop]) => `${x(cold).toFixed(1)},${y(cop).toFixed(1)}`)
      .join(" ");
  const step = top > 13 ? 5 : top > 7 ? 2 : 1;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.heatpump.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={CHART.left}
            y1={y(tick)}
            x2={CHART.right}
            y2={y(tick)}
            stroke="currentColor"
            strokeOpacity={tick === 0 ? 1 : 0.15}
          />
          <text x={CHART.left - 10} y={y(tick) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(tick, 0, locale)}
          </text>
        </g>
      ))}
      {[-20, -10, 0, 10].map((cold) => (
        <text key={cold} x={x(cold)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(cold, 0, locale)}
        </text>
      ))}
      {REFERENCES.map((warm) => {
        const [cold, cop] = curve(warm).at(-1)!;
        const whole = cold === CHART.mild;
        return (
          <g key={warm}>
            <polyline points={line(warm)} fill="none" stroke="currentColor" strokeDasharray="4 3" />
            <text
              x={x(cold) + (whole ? 6 : -6)}
              y={y(cop) + (whole ? 4 : 8)}
              fontSize={11}
              textAnchor={whole ? "start" : "end"}
              className="fill-current"
            >
              {`${formatNumber(warm, 0, locale)} °C`}
            </text>
          </g>
        );
      })}
      <polyline points={line(machine.warm_c)} fill="none" stroke={hue(HOT_HUE)} strokeWidth={2.5} />
      {MEASURED.filter(([, warm]) => warm !== 45).map(([cold, warm, cop]) => (
        <circle
          key={`${cold} ${warm}`}
          cx={x(cold)}
          cy={y(cop)}
          r={3.6}
          fill={warm === 35 ? hue(COLD_HUE) : "var(--bg-surface-2)"}
          stroke={hue(COLD_HUE)}
          strokeWidth={2}
        />
      ))}
      {machine.cold_c >= CHART.cold && machine.cold_c <= CHART.mild && (
        <circle cx={x(machine.cold_c)} cy={y(now)} r={7} fill="none" stroke={hue(HOT_HUE)} strokeWidth={2.5} />
      )}
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("axis_heat")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {c("axis_cold")}
      </text>
    </svg>
  );
}

/** The trick's bars in their own units: ten kilowatt-hours of heat long, a row's height. */
const TRICK = { width: 400, height: 176, left: 16, long: 368, bar: 22, row: 54, top: 24 } as const;

/** Ten kilowatt-hours of heat three times: into water of 35 and of 55 °C with the heat pump on a frosty
 *  day, and from a heating rod; of each the part that comes from the socket, and the part from the air. */
export function TrickView({ machine }: { machine: Machine }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string, o?: Record<string, string>) => t(`experiments.heatpump.trick.${key}`, o);
  const rows = [
    { key: "floor", electricity: figures({ ...machine, warm_c: 35 }).electricity_kwh },
    { key: "radiators", electricity: figures({ ...machine, warm_c: 55 }).electricity_kwh },
    { key: "rod", electricity: HEAT_KWH },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.heatpump.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, electricity }, k) => {
        const y = TRICK.top + k * TRICK.row;
        const paid = (electricity / HEAT_KWH) * TRICK.long;
        return (
          <g key={key}>
            <text x={TRICK.left} y={y - 6} fontSize={12} className="fill-current">
              {word(key, { n: formatNumber(electricity, 1, locale) })}
            </text>
            <rect x={TRICK.left} y={y} width={paid} height={TRICK.bar} fill={hue(WORK_HUE)} />
            <rect
              x={TRICK.left + paid}
              y={y}
              width={TRICK.long - paid}
              height={TRICK.bar}
              fill={hue(COLD_HUE)}
              fillOpacity={0.45}
            />
          </g>
        );
      })}
    </svg>
  );
}
