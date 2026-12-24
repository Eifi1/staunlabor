/**
 * The drawings of the page of the energy in food: `SceneView`, `BombView`, `GramView`.
 *
 * Apart from `foodenergy-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `foodenergy-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/foodenergy.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BATTERY_KJ_G,
  figures,
  PETROL_KJ_G,
  type EnergyFigures,
  type FoodName,
  type Setup,
} from "./simulate/foodenergy";
import { STAGE, VIEW_FRAME } from "./stage";

/** The foods' own colours, the same in both themes. */
const FOOD_COLOURS: Readonly<Record<FoodName, string>> = {
  chocolate: "#8a5632",
  butter: "#e8cf6a",
  banana: "#e3b62f",
  cucumber: "#5f9e4c",
};
const LIFT_HUE = 0;
const HEAT_HUE = 1;

const VIEW = { width: 560, height: 330 } as const;
/** The portion in squares, the bar of where its energy went under it. */
const PORTION = { cx: 100, top: 36, cell: 25, columns: 4, rows: 6 } as const;
const SQUARES = PORTION.columns * PORTION.rows;
const BAR = { left: 12, width: 176, y: 218, height: 14 } as const;
/** The height's axis from the ground to its top, the landmark's middle and the shaft's two sides. */
const TOWER = { axis: 244, ground: 300, top: 46, landmark: 316, left: 408, right: 452, beam: 18 } as const;
/** The axis' tops, m: the lowest that holds the height. */
const TOPS = [20, 50, 100, 400, 1000, 2000, 5000] as const;
/** A flight of stairs is so high in the drawing, whatever the scale. */
const FLIGHT = 16;
/** What stands beside the way up for comparison: a house on the short axes, the Eiffel Tower on the long
 * ones (330 m to the tip since 2022: Wikipedia, "Eiffel Tower", after Reuters, 15 March 2022). The labels say these. */
const HOUSE_M = 10;
const EIFFEL_M = 330;

/** A number with a decimal only while it is small. */
const shortNumber = (value: number, locale: string) => formatNumber(value, value > 0 && value < 10 ? 1 : 0, locale);

/** The portion as squares, those already used up empty, and where their energy went. */
function Portion({ setup, shown, progress }: { setup: Setup; shown: EnergyFigures; progress: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const used = Math.round(progress * SQUARES);
  const { cx, top, cell, columns } = PORTION;
  const parts = [
    { key: "lifted", kj: shown.lifted_kj * progress, colour: hue(LIFT_HUE) },
    { key: "heat", kj: shown.heat_kj * progress, colour: hue(HEAT_HUE) },
  ];
  const wide = (kj: number) => (BAR.width * kj) / shown.energy_kj;
  return (
    <g>
      <text x={cx} y={22} fontSize={15} textAnchor="middle" className="fill-current">
        {`${t(`experiments.foodenergy.foods.${setup.food}`)}, ${formatNumber(setup.grams, 0, locale)} g`}
      </text>
      {Array.from({ length: SQUARES }, (_, k) => (
        <rect
          key={k}
          x={cx - (columns * cell) / 2 + (k % columns) * cell + 1}
          y={top + Math.floor(k / columns) * cell + 1}
          width={cell - 2}
          height={cell - 2}
          rx={3}
          fill={k < used ? "none" : FOOD_COLOURS[setup.food]}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray={k < used ? "3 3" : undefined}
        />
      ))}
      <text x={BAR.left} y={BAR.y - 8} fontSize={13} className="fill-current">
        {t("experiments.foodenergy.scene.became")}
      </text>
      <rect x={BAR.left} y={BAR.y} width={BAR.width} height={BAR.height} fill="none" stroke="currentColor" />
      {parts.map(({ key, kj, colour }, i) => (
        <g key={key}>
          <rect
            x={BAR.left + (i === 0 ? 0 : wide(parts[0].kj))}
            y={BAR.y}
            width={wide(kj)}
            height={BAR.height}
            fill={colour}
          />
          <rect x={BAR.left} y={BAR.y + 27 + 22 * i} width={12} height={12} fill={colour} />
          <text x={BAR.left + 18} y={BAR.y + 38 + 22 * i} fontSize={14} className="fill-current">
            {`${t(`experiments.foodenergy.scene.${key}`)}: ${shortNumber(kj, locale)} kJ`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A house of ten metres or the Eiffel Tower, to the axis' scale, its name above it. */
function Landmark({ top, toY }: { top: number; toY: (metres: number) => number }) {
  const { t } = useTranslation();
  const metres = top <= 100 ? HOUSE_M : EIFFEL_M;
  const { landmark: x, ground } = TOWER;
  const peak = toY(metres);
  const tall = ground - peak;
  const shape =
    metres === HOUSE_M
      ? `M${x - 0.5 * tall},${ground} v${-0.62 * tall} L${x},${peak} L${x + 0.5 * tall},${ground - 0.62 * tall} V${ground} Z`
      : `M${x - 0.19 * tall},${ground} Q${x - 0.03 * tall},${ground - 0.4 * tall} ${x},${peak} ` +
        `Q${x + 0.03 * tall},${ground - 0.4 * tall} ${x + 0.19 * tall},${ground} h${-0.1 * tall} ` +
        `Q${x},${ground - 0.22 * tall} ${x - 0.09 * tall},${ground} Z`;
  return (
    <g>
      <path d={shape} fill="currentColor" fillOpacity={0.35} />
      <text x={x} y={peak - 7} fontSize={12} textAnchor="middle" className="fill-current">
        {t(`experiments.foodenergy.scene.${metres === HOUSE_M ? "house" : "eiffel"}`, { height: String(metres) })}
      </text>
    </g>
  );
}

/** The car on its platform, hung from the beam. */
function CarLift({ y, colour }: { y: number; colour: string }) {
  const { left, right, beam, ground } = TOWER;
  const x = (left + right) / 2;
  return (
    <g>
      <path
        d={`M${left - 4},${ground} V${beam} H${right + 4} V${ground}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={x} y1={beam} x2={x} y2={y - 17} stroke="currentColor" />
      <line x1={left - 2} y1={y} x2={right + 2} y2={y} stroke="currentColor" strokeWidth={3} />
      <path d={`M${x - 20},${y - 5} v-6 l7,-1 l5,-6 h12 l6,6 l10,2 v5 Z`} fill={colour} />
      {[-11, 11].map((dx) => (
        <circle key={dx} cx={x + dx} cy={y - 5} r={3.5} className="fill-current" />
      ))}
    </g>
  );
}

/** The person on stairs that wind up to the axis' top, a flight as high as the drawing needs it. */
function Climber({ y, colour }: { y: number; colour: string }) {
  const { left, right, top, ground } = TOWER;
  const flights = Math.ceil((ground - top) / FLIGHT);
  const side = (n: number) => (n % 2 === 0 ? left : right);
  const stairs = Array.from({ length: flights + 1 }, (_, n) => `${side(n)},${ground - n * FLIGHT}`).join(" ");
  const climbed = (ground - y) / FLIGHT;
  const flight = Math.floor(climbed);
  const x = side(flight) + (climbed - flight) * (side(flight + 1) - side(flight));
  return (
    <g>
      <polyline points={stairs} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
      <circle cx={x} cy={y - 23} r={5} fill={colour} />
      <path
        d={`M${x},${y - 18} v9 l-4,8 M${x},${y - 9} l4,8 M${x - 6},${y - 12} L${x},${y - 16} L${x + 6},${y - 12}`}
        fill="none"
        stroke={colour}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The portion used up on the left, on the right how high its energy has brought the car or the person. */
export function SceneView({ setup, shown, progress }: { setup: Setup; shown: EnergyFigures; progress: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = TOPS.find((metres) => shown.height_m <= metres) ?? TOPS[TOPS.length - 1];
  const toY = (metres: number) => TOWER.ground - (metres / top) * (TOWER.ground - TOWER.top);
  const height = shown.height_m * progress;
  const climbs = setup.way === "climb";
  const at = { y: toY(height), colour: hue(LIFT_HUE) };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.foodenergy.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Portion setup={setup} shown={shown} progress={progress} />
      <line x1={TOWER.axis} y1={TOWER.ground} x2={VIEW.width - 12} y2={TOWER.ground} stroke="currentColor" />
      <line x1={TOWER.axis} y1={TOWER.ground} x2={TOWER.axis} y2={TOWER.top} stroke="currentColor" />
      {[0, top / 2, top].map((metres) => (
        <g key={metres}>
          <line x1={TOWER.axis - 4} y1={toY(metres)} x2={TOWER.axis} y2={toY(metres)} stroke="currentColor" />
          <text x={TOWER.axis + 5} y={toY(metres) - 4} fontSize={12} className="fill-current">
            {metres === 0 ? "" : `${formatNumber(metres, 0, locale)} m`}
          </text>
        </g>
      ))}
      <Landmark top={top} toY={toY} />
      {climbs ? <Climber {...at} /> : <CarLift {...at} />}
      <text x={TOWER.right + 14} y={toY(height) - 2} fontSize={17} fontWeight={600} className="fill-current">
        {`${shortNumber(height, locale)} m`}
      </text>
      <text x={430} y={TOWER.ground + 19} fontSize={13} textAnchor="middle" className="fill-current">
        {`${t(`experiments.foodenergy.scene.${setup.way}`)}, ${formatNumber(climbs ? setup.person_kg : setup.car_kg, 0, locale)} kg`}
      </text>
    </svg>
  );
}

const BOMB = { width: 360, height: 208 } as const;
/** The vat of water and, beside it, the thermometer's column enlarged, 0 to 5 degrees. */
const VAT = { left: 26, right: 196, top: 44, foot: 192, water: 62 } as const;
const COLUMN = { x: 246, foot: 186, top: 46, most: 5 } as const;

/** A dried gram of the food burnt in its steel bomb under two litres of water, and how much warmer the water gets. */
export function BombView({ shown }: { shown: EnergyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const toY = (kelvin: number) => COLUMN.foot - (kelvin / COLUMN.most) * (COLUMN.foot - COLUMN.top);
  const middle = (VAT.left + VAT.right) / 2;
  const level = toY(shown.rise_k);
  return (
    <svg
      viewBox={`0 0 ${BOMB.width} ${BOMB.height}`}
      role="img"
      aria-label={t("experiments.foodenergy.view_bomb")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={middle} y={26} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.foodenergy.bomb.water")}
      </text>
      <rect
        x={VAT.left}
        y={VAT.water}
        width={VAT.right - VAT.left}
        height={VAT.foot - VAT.water}
        fill={hue(LIFT_HUE)}
        fillOpacity={0.25}
      />
      <path
        d={`M${VAT.left},${VAT.top} V${VAT.foot} H${VAT.right} V${VAT.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      <rect
        x={middle - 50}
        y={92}
        width={86}
        height={80}
        rx={12}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={5}
      />
      <path d={`M${middle - 7},148 q-14,-14 0,-32 q14,18 0,32 Z`} fill={hue(HEAT_HUE)} />
      <path d={`M${middle - 24},150 h34`} stroke="currentColor" strokeWidth={3} />
      <line x1={VAT.right - 22} y1={34} x2={VAT.right - 22} y2={150} stroke="currentColor" strokeWidth={4} />
      <circle cx={VAT.right - 22} cy={154} r={7} fill={hue(HEAT_HUE)} />
      <rect
        x={COLUMN.x}
        y={COLUMN.top}
        width={16}
        height={COLUMN.foot - COLUMN.top}
        fill="none"
        stroke="currentColor"
      />
      <rect x={COLUMN.x} y={level} width={16} height={COLUMN.foot - level} fill={hue(HEAT_HUE)} />
      {[0, 1, 2, 3, 4, 5].map((kelvin) => (
        <text key={kelvin} x={COLUMN.x - 6} y={toY(kelvin) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {kelvin}
        </text>
      ))}
      <text x={COLUMN.x + 24} y={level + 6} fontSize={16} fontWeight={600} className="fill-current">
        {`+${formatNumber(shown.rise_k, 1, locale)} °C`}
      </text>
    </svg>
  );
}

const GRAM = { width: 480, height: 190, left: 160, most: 260, top: 12, row: 28 } as const;

/** What a gram holds: petrol, the foods and a battery, side by side. */
export function GramView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ofFood = (food: FoodName) => ({
    key: food,
    label: t(`experiments.foodenergy.foods.${food}`),
    kj: figures({ ...start, food }).energy_kj / start.grams,
    colour: FOOD_COLOURS[food],
  });
  const plain = (key: "petrol" | "battery", kj: number) => ({
    key,
    label: t(`experiments.foodenergy.gram.${key}`),
    kj,
    colour: hue(LIFT_HUE),
  });
  const rows = [
    plain("petrol", PETROL_KJ_G),
    ofFood("butter"),
    ofFood("chocolate"),
    ofFood("banana"),
    plain("battery", BATTERY_KJ_G),
    ofFood("cucumber"),
  ];
  return (
    <svg
      viewBox={`0 0 ${GRAM.width} ${GRAM.height}`}
      role="img"
      aria-label={t("experiments.foodenergy.view_gram")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, label, kj, colour }, i) => {
        const y = GRAM.top + i * GRAM.row;
        const wide = (GRAM.most * kj) / PETROL_KJ_G;
        return (
          <g key={key}>
            <text x={GRAM.left - 8} y={y + 15} fontSize={13} textAnchor="end" className="fill-current">
              {label}
            </text>
            <rect x={GRAM.left} y={y} width={wide} height={20} fill={colour} />
            <text x={GRAM.left + wide + 6} y={y + 15} fontSize={13} className="fill-current">
              {`${formatNumber(kj, 1, locale)} kJ`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
