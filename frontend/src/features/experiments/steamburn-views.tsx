/**
 * The drawings of the page of the heat hidden in steam: `GramView`, `MilkView` and `HeatView`.
 *
 * Apart from `steamburn-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `steamburn-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/steamburn.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { END_C, gramFigures, type Moment, type Setup, type SteamFigures } from "./simulate/steamburn";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const LATENT_HUE = 3;
const MILK = "#f1e6cf";

const VIEW = { width: 460, height: 330 } as const;
/** The two columns: their feet, how high the axis goes, J, and in pixels; their left sides and width. */
const COLUMNS = { foot: 238, tall: 206, most: 2800, steam: 100, water: 330, width: 60 } as const;
const columnY = (joule: number) => COLUMNS.foot - (COLUMNS.tall * joule) / COLUMNS.most;

/** A puff of steam that shrinks as it condenses, and the drop that grows out of it. */
function Gram({ x, condensed, colour }: { x: number; condensed: number; colour: string }) {
  const y = COLUMNS.foot + 26;
  const drop = 13 * Math.cbrt(condensed);
  return (
    <g>
      {[
        [-15, 4, 10],
        [0, -4, 14],
        [15, 4, 10],
      ].map(([dx, dy, r]) => (
        <circle key={dx} cx={x + dx} cy={y + dy} r={r} className="fill-current" fillOpacity={0.3 * (1 - condensed)} />
      ))}
      {drop > 0 && (
        <path
          d={`M${x},${y - 1.5 * drop} C${x + 0.4 * drop},${y - 0.8 * drop} ${x + drop},${y - 0.3 * drop} ${x + drop},${y + 0.2 * drop} A${drop},${drop} 0 1 1 ${x - drop},${y + 0.2 * drop} C${x - drop},${y - 0.3 * drop} ${x - 0.4 * drop},${y - 0.8 * drop} ${x},${y - 1.5 * drop} Z`}
          fill={colour}
        />
      )}
    </g>
  );
}

/** The heat given off so far, a gram of steam on the left, a gram of boiling water on the right. */
export function GramView({ shown, now }: { shown: SteamFigures; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.steamburn.scene.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  const { steam: left, water: right, width, foot } = COLUMNS;
  const condensing = Math.min(now.steam, shown.gram.latent_j);
  const cooling = now.steam - condensing;
  const sides = [
    { key: "steam", x: left, whole: shown.gram.steam_j, given: now.steam, celsius: now.steam_c },
    { key: "water", x: right, whole: shown.gram.water_j, given: now.water, celsius: now.water_c },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.steamburn.view_gram")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={13} className="fill-current">
        {s("axis")}
      </text>
      {[0, 1000, 2000].map((joule) => (
        <g key={joule}>
          <line
            x1={58}
            y1={columnY(joule)}
            x2={VIEW.width - 12}
            y2={columnY(joule)}
            stroke="currentColor"
            strokeOpacity={joule === 0 ? 1 : 0.15}
          />
          <text x={52} y={columnY(joule) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {n(joule)}
          </text>
        </g>
      ))}
      <rect x={left} y={columnY(condensing)} width={width} height={foot - columnY(condensing)} fill={hue(LATENT_HUE)} />
      <rect
        x={left}
        y={columnY(now.steam)}
        width={width}
        height={columnY(condensing) - columnY(now.steam)}
        fill={hue(WATER_HUE)}
      />
      <rect x={right} y={columnY(now.water)} width={width} height={foot - columnY(now.water)} fill={hue(WATER_HUE)} />
      {sides.map(({ key, x, whole, given, celsius }) => (
        <g key={key}>
          <rect
            x={x}
            y={columnY(whole)}
            width={width}
            height={foot - columnY(whole)}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
          <text
            x={x + width / 2}
            y={columnY(whole) - 7}
            fontSize={15}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {`${n(given)}\u00a0J`}
          </text>
          <text x={x + width / 2} y={305} fontSize={14} textAnchor="middle" className="fill-current">
            {t(`experiments.steamburn.play.tiles.${key}_j`)}
          </text>
          <text x={x + width / 2} y={323} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
            {/* A rounding's hair below nought would read "−0". */}
            {`${n(Math.round(celsius) || 0)}\u00a0°C`}
          </text>
        </g>
      ))}
      {condensing > 0 && (
        <text x={left + width + 9} y={columnY(shown.gram.latent_j / 2) + 4} fontSize={13} className="fill-current">
          {`${s("condensing")}: ${n(condensing)}\u00a0J`}
        </text>
      )}
      {cooling > 0 && (
        <text
          x={left + width + 9}
          y={columnY(shown.gram.latent_j + shown.gram.water_j / 2) + 4}
          fontSize={13}
          className="fill-current"
        >
          {`${s("cooling")}: ${n(cooling)}\u00a0J`}
        </text>
      )}
      <Gram x={left + width / 2} condensed={now.condensed} colour={hue(WATER_HUE)} />
      <Gram x={right + width / 2} condensed={1} colour={hue(WATER_HUE)} />
    </svg>
  );
}

/** A jug from its rim to its floor, and the thermometer beside it. */
const JUG = { top: 76, floor: 266, half: 62, steam: 100, water: 330 } as const;
const GAUGE = { away: 78, half: 5 } as const;
const gaugeY = (celsius: number) => JUG.floor - ((JUG.floor - JUG.top) * celsius) / 100;

/** One jug: the milk, what has come in on top of it, the warmth and the goal. */
function Jug({
  side,
  x,
  milk,
  added,
  celsius,
  goal,
  room,
  flowing,
}: {
  side: "steam" | "water";
  x: number;
  milk: number;
  added: number;
  celsius: number;
  goal: number;
  /** What fills the jug to the brim, g. */
  room: number;
  flowing: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const deep = JUG.floor - JUG.top;
  const milkY = JUG.floor - (deep * milk) / room;
  const waterY = milkY - (deep * added) / room;
  const { half, floor, top } = JUG;
  const gauge = x + GAUGE.away;
  return (
    <g>
      <text x={x} y={20} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {t(`experiments.steamburn.scene.${side}`)}
      </text>
      <rect x={x - half} y={milkY} width={2 * half} height={floor - milkY} fill={MILK} />
      {/* The milk's surface: its white hardly stands out from a light page. */}
      <line x1={x - half} y1={milkY} x2={x + half} y2={milkY} stroke="currentColor" strokeOpacity={0.6} />
      <rect x={x - half} y={waterY} width={2 * half} height={milkY - waterY} fill={hue(WATER_HUE)} />
      {side === "steam" ? (
        <>
          {/* The steam goes in under the surface, through a thin pipe. */}
          <line x1={x} y1={30} x2={x} y2={milkY + 22} stroke="#8a949d" strokeWidth={6} strokeLinecap="round" />
          {flowing &&
            [-14, 0, 14].map((dx) => (
              <circle key={dx} cx={x + dx} cy={milkY + 34 + Math.abs(dx) / 3} r={5} fill="#b9c3cc" stroke="#8a949d" />
            ))}
        </>
      ) : (
        flowing && <line x1={x} y1={30} x2={x} y2={waterY} stroke={hue(WATER_HUE)} strokeWidth={6} />
      )}
      <path
        d={`M${x - half},${top} V${floor} H${x + half} V${top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <rect
        x={gauge - GAUGE.half}
        y={top}
        width={2 * GAUGE.half}
        height={deep}
        rx={GAUGE.half}
        fill="none"
        stroke="currentColor"
      />
      <rect
        x={gauge - GAUGE.half + 1.5}
        y={gaugeY(celsius)}
        width={2 * GAUGE.half - 3}
        height={floor - gaugeY(celsius)}
        rx={2}
        fill={hue(LATENT_HUE)}
      />
      <line x1={gauge - 9} y1={gaugeY(goal)} x2={gauge + 9} y2={gaugeY(goal)} stroke="currentColor" strokeWidth={2} />
      <text x={gauge + 12} y={gaugeY(goal) + 4} fontSize={13} className="fill-current">
        {formatNumber(goal, 0, locale)}
      </text>
      <text x={x} y={292} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(celsius, 0, locale)}\u00a0°C`}
      </text>
      <text x={x} y={314} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.steamburn.scene.added", { grams: formatNumber(added, added < 100 ? 1 : 0, locale) })}
      </text>
    </g>
  );
}

/** Two jugs with the same milk: steam into the left one, boiling water into the right one. */
export function MilkView({ setup, shown, now }: { setup: Setup; shown: SteamFigures; now: Moment }) {
  const { t } = useTranslation();
  // The fuller jug at the end stays a little under its rim.
  const common = { milk: setup.milk_g, goal: setup.goal_c, room: 1.08 * (setup.milk_g + shown.water_g) };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.steamburn.view_milk")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Jug
        {...common}
        side="steam"
        x={JUG.steam}
        added={now.steam}
        celsius={now.steam_c}
        flowing={now.phase === "both"}
      />
      <Jug
        {...common}
        side="water"
        x={JUG.water}
        added={now.water}
        celsius={now.water_c}
        flowing={now.phase === "both" || now.phase === "pouring"}
      />
    </svg>
  );
}

const HEAT = { width: 440, height: 306, left: 50, right: 424, top: 34, foot: 256, most: 2800 } as const;
const heatX = (celsius: number) => HEAT.left + ((HEAT.right - HEAT.left) * celsius) / END_C[1];
const heatY = (joule: number) => HEAT.foot - ((HEAT.foot - HEAT.top) * joule) / HEAT.most;
/** Ice-cold, the page's skin and hot milk, °C. */
const MARKS = [0, 35, 60] as const;

/** What a gram gives off over the temperature it ends at: two lines, always the same heat of condensing apart. */
export function HeatView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.steamburn.${key}`);
  const [from, to] = END_C.map((celsius) => ({ x: heatX(celsius), gram: gramFigures(celsius) }));
  const line = (key: "steam_j" | "water_j") => `${from.x},${heatY(from.gram[key])} ${to.x},${heatY(to.gram[key])}`;
  return (
    <svg
      viewBox={`0 0 ${HEAT.width} ${HEAT.height}`}
      role="img"
      aria-label={w("view_heat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={13} className="fill-current">
        {w("heat.axis_y")}
      </text>
      <polygon
        points={`${line("steam_j")} ${to.x},${heatY(to.gram.water_j)} ${from.x},${heatY(from.gram.water_j)}`}
        fill={hue(LATENT_HUE)}
        fillOpacity={0.25}
      />
      <polygon
        points={`${line("water_j")} ${to.x},${HEAT.foot} ${from.x},${HEAT.foot}`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.35}
      />
      {[0, 1000, 2000].map((joule) => (
        <g key={joule}>
          <line
            x1={HEAT.left}
            y1={heatY(joule)}
            x2={HEAT.right}
            y2={heatY(joule)}
            stroke="currentColor"
            strokeOpacity={joule === 0 ? 1 : 0.2}
          />
          <text x={HEAT.left - 6} y={heatY(joule) + 4} fontSize={12.5} textAnchor="end" className="fill-current">
            {formatNumber(joule, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={line("steam_j")} fill="none" stroke={hue(LATENT_HUE)} strokeWidth={3} />
      <polyline points={line("water_j")} fill="none" stroke={hue(WATER_HUE)} strokeWidth={3} />
      <text x={HEAT.right - 4} y={heatY(2500)} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
        {w("scene.steam")}
      </text>
      <text x={HEAT.right - 4} y={heatY(340)} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
        {w("scene.water")}
      </text>
      <text x={(HEAT.left + HEAT.right) / 2} y={heatY(1200)} fontSize={13} textAnchor="middle" className="fill-current">
        {w("heat.latent")}
      </text>
      {MARKS.map((celsius) => {
        const gram = gramFigures(celsius);
        const x = heatX(celsius);
        return (
          <g key={celsius}>
            <circle cx={x} cy={heatY(gram.steam_j)} r={4.5} className="fill-current" />
            <circle cx={x} cy={heatY(gram.water_j)} r={4.5} className="fill-current" />
            <text x={x + 8} y={heatY(gram.steam_j) + 22} fontSize={14} fontWeight={600} className="fill-current">
              {`${formatNumber(gram.times, 1, locale)}\u00a0×`}
            </text>
            <text x={x} y={HEAT.foot + 17} fontSize={12.5} textAnchor="middle" className="fill-current">
              {celsius}
            </text>
          </g>
        );
      })}
      <text x={HEAT.right} y={HEAT.foot + 17} fontSize={12.5} textAnchor="middle" className="fill-current">
        {END_C[1]}
      </text>
      <text
        x={(HEAT.left + HEAT.right) / 2}
        y={HEAT.foot + 38}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("heat.axis_x")}
      </text>
    </svg>
  );
}
