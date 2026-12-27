/**
 * The drawings of the page of the fridge left open: `KitchenView`, `GainChart`.
 *
 * Apart from `fridgeopen-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `fridgeopen-sections.tsx` the text below it. Every number drawn is the port's (`simulate/fridgeopen.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COPS,
  DAY_H,
  SURROUND_C,
  figures,
  temperature,
  type Kitchen,
  type KitchenFigures,
} from "./simulate/fridgeopen";
import { STAGE, VIEW_FRAME } from "./stage";

const COLD_HUE = 0;
const WARM_HUE = 1;
const CLOSED_HUE = 2;
const CURRENT_HUE = 3;

/** The scene in its own units: the kitchen above, its day below. The wall stands behind the fridge, or around it. */
const SCENE = { width: 560, height: 330, left: 16, top: 12, floor: 186, wall: 452, around: 366 };
const FRIDGE = { front: 322, back: 392, top: 50 };
/** The widest band, for all that is given off; the others in proportion. */
const BAND = 14;
const DAY = { left: 56, right: 436, top: 214, base: 300, apart: 13 };
const POINTS = 48;

/** A band of heat or current along `d`, with its head: a triangle at `tip`, `turn` degrees from pointing right. */
function Band({ d, tip, turn = 0, wide, colour }: BandProps) {
  const half = wide / 2 + 4;
  return (
    <g>
      <path d={d} fill="none" stroke={colour} strokeWidth={wide} />
      <path
        d={`M0,${-half} L12,0 L0,${half} Z`}
        fill={colour}
        transform={`translate(${tip[0]} ${tip[1]}) rotate(${turn})`}
      />
    </g>
  );
}

interface BandProps {
  d: string;
  tip: readonly [number, number];
  turn?: number;
  wide: number;
  colour: string;
}

/** The fridge in section: its box, two shelves, and the door shut or swung into the kitchen. */
function Fridge({ open, colour }: { open: boolean; colour: string }) {
  const { front, back, top } = FRIDGE;
  const { floor } = SCENE;
  const swung = `M${front},${top} L${front - 24},${top + 9} L${front - 24},${floor - 9} L${front},${floor} Z`;
  const box = { x: front, y: top, width: back - front, height: floor - top };
  return (
    <g>
      {/* Opaque first: the wall it stands in must not show through it. */}
      <rect {...box} fill="var(--bg-surface)" />
      <rect {...box} fill={colour} fillOpacity={0.25} stroke="currentColor" strokeWidth={2} />
      {[84, 130].map((y) => (
        <line key={y} x1={front + 8} y1={y} x2={back - 8} y2={y} stroke="currentColor" strokeOpacity={0.5} />
      ))}
      {open ? (
        <path d={swung} fill="currentColor" fillOpacity={0.12} stroke="currentColor" />
      ) : (
        <line x1={front} y1={top} x2={front} y2={floor} stroke="currentColor" strokeWidth={7} />
      )}
    </g>
  );
}

/** What goes into the machine and what comes out of it, each band as wide as its share. */
function Flows({ kitchen, shown }: { kitchen: Kitchen; shown: KitchenFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { front, back } = FRIDGE;
  const says = (key: string, watts: number) =>
    `${t(`experiments.fridgeopen.play.band.${key}`)} ${formatNumber(watts, 0, locale)} W`;
  const wide = (watts: number) => (BAND * watts) / shown.released_w;
  const text = { fontSize: 14, className: "fill-current" };
  const outside = kitchen.setup === "outside";
  return (
    <g>
      <Band d={`M232,108 H${front - 12}`} tip={[front - 12, 108]} wide={wide(shown.drawn_w)} colour={hue(COLD_HUE)} />
      <text x={224} y={113} textAnchor="end" {...text}>
        {says("drawn", shown.drawn_w)}
      </text>
      <Band
        d={`M232,170 H${front - 12}`}
        tip={[front - 12, 170]}
        wide={wide(shown.electric_w)}
        colour={hue(CURRENT_HUE)}
      />
      <text x={224} y={175} textAnchor="end" {...text}>
        {says("electric", shown.electric_w)}
      </text>
      {outside ? (
        <Band d={`M${back},90 H452`} tip={[452, 90]} wide={BAND} colour={hue(WARM_HUE)} />
      ) : (
        <Band
          d={`M${back},84 C432,84 432,30 ${back},30 H284`}
          tip={[284, 30]}
          turn={180}
          wide={BAND}
          colour={hue(WARM_HUE)}
        />
      )}
      <text x={outside ? 400 : 264} y={outside ? 70 : 35} textAnchor={outside ? "start" : "end"} {...text}>
        {says("released", shown.released_w)}
      </text>
    </g>
  );
}

/** The day of the three kitchens: the reader's bold, up to the hour the clock shows a dot on it. */
function DayChart({ kitchen, hours }: { kitchen: Kitchen; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, apart } = DAY;
  const rows = [
    { setup: "open", colour: hue(WARM_HUE) },
    { setup: "closed", colour: hue(CLOSED_HUE) },
    { setup: "outside", colour: hue(COLD_HUE) },
  ] as const;
  // Of the three the open fridge always ends warmest and the one with its back outdoors coldest.
  const [warmest, closed, coldest] = rows.map(({ setup }) => temperature({ ...kitchen, setup }, DAY_H));
  const x = (h: number) => left + (h / DAY_H) * (right - left);
  const y = (celsius: number) => top + ((warmest - celsius) / (warmest - coldest)) * (base - top);
  const names = [Math.min(y(warmest), y(closed) - apart), y(closed), Math.max(y(coldest), y(closed) + apart)];
  return (
    <g>
      <line x1={left} y1={y(SURROUND_C)} x2={right} y2={y(SURROUND_C)} stroke="currentColor" strokeDasharray="4 4" />
      <text x={left - 6} y={y(SURROUND_C) + 4} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(SURROUND_C, 0, locale)} °C`}
      </text>
      {rows.map(({ setup, colour }, i) => {
        const mine = setup === kitchen.setup;
        const line = Array.from({ length: POINTS + 1 }, (_, j) => {
          const h = (j / POINTS) * DAY_H;
          return `${x(h).toFixed(1)},${y(temperature({ ...kitchen, setup }, h)).toFixed(1)}`;
        });
        return (
          <g key={setup}>
            <polyline points={line.join(" ")} fill="none" stroke={colour} strokeWidth={mine ? 4 : 1.5} />
            <text x={right + 8} y={names[i] + 4} fontSize={11} fontWeight={mine ? 700 : 400} className="fill-current">
              {t(`experiments.fridgeopen.play.name.${setup}`)}
            </text>
          </g>
        );
      })}
      <circle cx={x(hours)} cy={y(temperature(kitchen, hours))} r={6} className="fill-current" />
      {[0, 6, 12, 18, 24].map((h) => (
        <text key={h} x={x(h)} y={base + 21} fontSize={12} textAnchor="middle" className="fill-current">
          {`${h} h`}
        </text>
      ))}
    </g>
  );
}

/** The kitchen with its fridge and what flows, tinted as it grows warmer or colder; under it the day of the three. */
export function KitchenView({ kitchen, shown, hours }: { kitchen: Kitchen; shown: KitchenFigures; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, top, floor } = SCENE;
  const outside = kitchen.setup === "outside";
  const now = temperature(kitchen, hours);
  const wall = outside ? SCENE.around : SCENE.wall;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fridgeopen.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={left}
        y={top}
        width={wall - left}
        height={floor - top}
        fill={hue(now >= SURROUND_C ? WARM_HUE : COLD_HUE)}
        fillOpacity={Math.min(0.45, Math.abs(now - SURROUND_C) / 15)}
        stroke="currentColor"
        strokeWidth={3}
      />
      <Fridge open={kitchen.setup !== "closed"} colour={hue(COLD_HUE)} />
      <Flows kitchen={kitchen} shown={shown} />
      <text x={left + 14} y={top + 32} fontSize={22} fontWeight={700} className="fill-current">
        {`${formatNumber(now, 1, locale)} °C`}
      </text>
      <text x={left + 14} y={top + 52} fontSize={13} className="fill-current">
        {t("experiments.fridgeopen.play.after", { hours: formatNumber(hours, 0, locale) })}
      </text>
      {outside && (
        <text x={SCENE.width - 8} y={floor - 8} fontSize={13} textAnchor="end" className="fill-current">
          {t("experiments.fridgeopen.play.outdoors")}
        </text>
      )}
      <DayChart kitchen={kitchen} hours={hours} />
    </svg>
  );
}

/** The trick's chart in its own units: watts into the kitchen over the machine's coefficient. */
const GAIN = { width: 330, height: 200, left: 48, right: 318, top: 26, base: 162, most: 100, least: -500 };
/** The page's own machine, whatever the sliders say: 100 W. */
const MACHINE = { power_w: 100, area_m2: 12, loss_w_k: 20 };

/** What the kitchen gains for every coefficient of a machine of 100 W: indoors always the same. */
export function GainChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = COPS;
  const x = (cop: number) => GAIN.left + (cop / high) * (GAIN.right - GAIN.left);
  const y = (watts: number) => GAIN.top + ((GAIN.most - watts) / (GAIN.most - GAIN.least)) * (GAIN.base - GAIN.top);
  const gain = (setup: Kitchen["setup"], cop: number) => figures({ ...MACHINE, setup, cop }).gain_w;
  const rows = [
    { setup: "open", colour: hue(WARM_HUE), name: { x: GAIN.right, y: y(100) - 7, anchor: "end" } },
    { setup: "outside", colour: hue(COLD_HUE), name: { x: x(2.3), y: y(-300), anchor: "end" } },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${GAIN.width} ${GAIN.height}`}
      role="img"
      aria-label={t("experiments.fridgeopen.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={GAIN.left} y1={GAIN.top} x2={GAIN.left} y2={GAIN.base} stroke="currentColor" />
      <line x1={GAIN.left} y1={y(0)} x2={GAIN.right} y2={y(0)} stroke="currentColor" strokeDasharray="4 3" />
      {rows.map(({ setup, colour, name }) => (
        <g key={setup}>
          <line
            x1={x(low)}
            y1={y(gain(setup, low))}
            x2={x(high)}
            y2={y(gain(setup, high))}
            stroke={colour}
            strokeWidth={3}
          />
          <text x={name.x} y={name.y} fontSize={11} textAnchor={name.anchor} className="fill-current">
            {t(`experiments.fridgeopen.play.name.${setup}`)}
          </text>
        </g>
      ))}
      {[100, 0, -200, -400].map((watts) => (
        <text key={watts} x={GAIN.left - 5} y={y(watts) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {`${formatNumber(watts, 0, locale)} W`}
        </text>
      ))}
      {[1, 2, 3, 4, 5].map((cop) => (
        <text key={cop} x={x(cop)} y={GAIN.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(cop, 0, locale)}
        </text>
      ))}
      <text x={GAIN.right} y={GAIN.base + 30} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.fridgeopen.trick.axis")}
      </text>
    </svg>
  );
}
