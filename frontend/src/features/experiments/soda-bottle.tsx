/**
 * The bottle of `soda-views.tsx`: its outline, the drink at its level, the carbon
 * dioxide as dots (as many in a patch of drink or of neck as their amount says,
 * to one scale), the bubbles of the open bottle, the candy, the cap, and the gauge.
 *
 * Apart from `soda-views.tsx` (the size limits, Marcel, 2026-12-11). The bubbles are
 * no count: more of them rise the further the drink is above the grams at which they
 * stop, and none once it is there.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AIR_BAR, MOLAR_G, R_BAR, ZERO_C, type Bottle, type SodaFigures } from "./simulate/soda";

/** Where the bottle stands: its body, neck, shoulder and base, and the full bottle's level. */
export const BOTTLE = { left: 24, right: 128, neckL: 63, neckR: 89, lip: 48, neck: 72, body: 108, base: 212, full: 80 };
const GAUGE = { x: 168, y: 62, r: 30, most: 10 };
const GAS_HUE = 1;
const WATER_HUE = 0;
/** Dots for a mole of gas in a litre, on so many square pixels, and the most of them. */
const DOTS = { per_mol: 520, area: 10000, most: 130 };
/** Bubbles for a gram a litre above where they stop, and the most of them. */
const BUBBLES = { per_g: 5, most: 26 };

const OUTLINE = (() => {
  const { left, right, neckL, neckR, lip, neck, body, base } = BOTTLE;
  return `M${neckL},${lip} V${neck} C${neckL},${neck + 16} ${left},${body - 20} ${left},${body} V${base - 8} Q${left},${base} ${left + 8},${base} H${right - 8} Q${right},${base} ${right},${base - 8} V${body} C${right},${body - 20} ${neckR},${neck + 16} ${neckR},${neck} V${lip}`;
})();

/** A dot's place in a box, evenly scattered, trembling with the clock. */
function place(k: number, clock: number, box: { x: number; y: number; w: number; h: number }) {
  const x = (0.5 + (k + 1) * 0.7548776662466927) % 1;
  const y = (0.5 + (k + 1) * 0.5698402909980532) % 1;
  return {
    cx: box.x + x * box.w + 1.6 * Math.sin(1.7 * clock + 2.1 * k),
    cy: box.y + y * box.h + 1.6 * Math.cos(1.3 * clock + 3.7 * k),
  };
}

/** The gas as dots: in the drink, and in the shut neck under its pressure. */
function Gas({ bottle, shown, clock, level }: { bottle: Bottle; shown: SodaFigures; clock: number; level: number }) {
  const hue = useChartHue();
  const { left, right, neckL, neckR, lip, body, base } = BOTTLE;
  const drinkTop = Math.max(level + 5, body - 4);
  const drink = { x: left + 6, y: drinkTop, w: right - left - 12, h: Math.max(0, base - 6 - drinkTop) };
  const inside = bottle.cap === "open" ? 0 : shown.gauge_bar - (bottle.cap === "again" ? AIR_BAR : 0);
  // Below the shoulder the gas has the body's width, above it the neck's.
  const neckBox = { x: neckL + 4, y: lip + 5, w: neckR - neckL - 8, h: Math.max(6, Math.min(level, body) - lip - 12) };
  const bodyBox = { x: left + 6, y: body, w: right - left - 12, h: Math.max(0, level - body - 5) };
  const dots = (molL: number, box: { w: number; h: number }) =>
    Math.min(DOTS.most, Math.round((molL * DOTS.per_mol * box.w * box.h) / DOTS.area));
  const gas = inside / (R_BAR * (ZERO_C + bottle.celsius));
  return (
    <>
      {[
        { key: "drink", box: drink, n: dots(shown.dissolved_g_l / MOLAR_G, drink) },
        { key: "neck", box: neckBox, n: dots(gas, neckBox) },
        { key: "body", box: bodyBox, n: dots(gas, bodyBox) },
      ].map(({ key, box, n }) =>
        Array.from({ length: n }, (_, k) => (
          <circle
            key={`${key}-${k}`}
            {...place(k, key === "drink" ? clock : 2.5 * clock, box)}
            r={2}
            fill={hue(GAS_HUE)}
            data-gas={key}
          />
        )),
      )}
    </>
  );
}

/** The bubbles on their way up, from the wall's scratches or from the candy. */
function Bubbles({
  bottle,
  shown,
  clock,
  level,
}: {
  bottle: Bottle;
  shown: SodaFigures;
  clock: number;
  level: number;
}) {
  const { left, right, base, body } = BOTTLE;
  if (shown.outcome !== "bubbles" || shown.stops_g_l === null) return null;
  const n = Math.min(BUBBLES.most, Math.ceil(BUBBLES.per_g * (shown.dissolved_g_l - shown.stops_g_l)));
  const candy = bottle.germs === "mint";
  const middle = (left + right) / 2;
  const top = Math.min(level, base - 14);
  return (
    <>
      {Array.from({ length: n }, (_, k) => {
        const seat = ((k + 1) * 0.6180339887498949) % 1;
        const way = (clock * (candy ? 0.7 : 0.3) + k * 0.7548776662466927) % 1;
        const from = candy ? middle + (seat - 0.5) * 22 : left + 8 + seat * (right - left - 16);
        const wide = candy ? middle + (seat - 0.5) * 80 : from;
        const y = base - 8 - way * (base - 8 - top);
        // The neck is narrower than the body: a bubble that high leans in.
        const x = from + (wide - from) * Math.min(1, 1.6 * way);
        const lean = y < body ? (body - y) / (body - BOTTLE.full + 8) : 0;
        return (
          <circle
            key={k}
            cx={x + (middle - x) * 0.7 * Math.min(1, lean)}
            cy={y}
            r={1.6 + 2.6 * way}
            className="fill-surface"
            fillOpacity={0.55}
            stroke="currentColor"
            strokeWidth={0.9}
            data-testid="bubble"
          />
        );
      })}
    </>
  );
}

/** The bottle with what is in it now; its cap on it, or lying beside it. */
export function BottleDrawing({ bottle, shown, clock }: { bottle: Bottle; shown: SodaFigures; clock: number }) {
  const hue = useChartHue();
  const { left, right, neckL, neckR, lip, base, full } = BOTTLE;
  const level = base - bottle.litres * (base - full);
  const open = bottle.cap === "open";
  return (
    <g data-testid="bottle" data-cap={bottle.cap}>
      <clipPath id="soda-bottle">
        <path d={`${OUTLINE} Z`} />
      </clipPath>
      <rect
        x={left}
        y={level}
        width={right - left}
        height={base - level}
        fill={hue(WATER_HUE)}
        fillOpacity={0.16}
        clipPath="url(#soda-bottle)"
      />
      <line
        x1={left}
        x2={right}
        y1={level}
        y2={level}
        stroke={hue(WATER_HUE)}
        strokeWidth={1.4}
        clipPath="url(#soda-bottle)"
      />
      <Gas bottle={bottle} shown={shown} clock={clock} level={level} />
      {bottle.germs === "mint" && (
        <ellipse
          cx={(left + right) / 2}
          cy={base - 7}
          rx={13}
          ry={5}
          className="fill-surface"
          stroke="currentColor"
          strokeWidth={1.2}
        />
      )}
      <Bubbles bottle={bottle} shown={shown} clock={clock} level={level} />
      <path d={OUTLINE} fill="none" stroke="currentColor" strokeWidth={2} />
      <rect
        x={neckL - 3}
        y={lip - 12}
        width={neckR - neckL + 6}
        height={13}
        rx={2.5}
        className="fill-current"
        opacity={0.75}
        transform={open ? `translate(-44 4) rotate(-24 ${neckL + 13} ${lip - 6})` : undefined}
      />
    </g>
  );
}

/** The gauge on the neck: the whole pressure in the bottle, the air's one bar when it is open. */
export function Gauge({ bar }: { bar: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, r, most } = GAUGE;
  const turn = (p: number) => ((-225 + 270 * Math.min(1, p / most)) * Math.PI) / 180;
  const spot = (p: number, at: number) => ({ px: x + at * Math.cos(turn(p)), py: y + at * Math.sin(turn(p)) });
  const tip = spot(bar, r - 9);
  return (
    <g>
      <path d={`M${BOTTLE.neckR},${y} H${x - r}`} stroke="currentColor" strokeWidth={3} />
      <circle cx={x} cy={y} r={r} className="fill-surface" stroke="currentColor" strokeWidth={2} />
      {[0, 2, 4, 6, 8, 10].map((p) => {
        const from = spot(p, r - 6);
        const to = spot(p, r - 2);
        return <line key={p} x1={from.px} y1={from.py} x2={to.px} y2={to.py} stroke="currentColor" strokeWidth={1.4} />;
      })}
      <line x1={x} y1={y} x2={tip.px} y2={tip.py} stroke={hue(GAS_HUE)} strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={3} fill={hue(GAS_HUE)} />
      <text x={x} y={y + r + 16} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(bar, 1, locale)} bar`}
      </text>
      <text x={x} y={y - r - 8} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.soda.scene.gauge")}
      </text>
    </g>
  );
}
