/**
 * The drawings of the coffee exhibit's page: `MugsView`.
 *
 * Apart from `coffee-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `coffee-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { milkC, mugC, type Cups } from "./simulate/coffee";
import { VIEW_FRAME } from "./stage";

const MUG_FILL = "#f4f1ea";
const MUG_LINE = "#8a7f72";
const BLACK = [59, 36, 22] as const;
const MILK = [244, 234, 216] as const;
const MERCURY = "#d64541";
const STEAM = "#b9c3cc";

export const minutes = (s: number) => s / 60;

/** The coffee's colour, black to milky as the milk's share of the mass grows. */
function coffeeColour(milkShare: number): string {
  const f = Math.min(1, 1.6 * milkShare);
  const mix = (i: 0 | 1 | 2) => Math.round(BLACK[i] + (MILK[i] - BLACK[i]) * f);
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

/** The two mugs on the table, a thermometer in each, the milk jug between them. */
const VIEW = {
  width: 400,
  height: 236,
  table: 200,
  mugW: 92,
  mugH: 92,
  left: 34,
  right: 274,
  /** The thermometers' tubes and their scale, °C. */
  tubeTop: 30,
  tubeBottom: 178,
  scale: [0, 100] as const,
} as const;

export function MugsView({
  cups,
  pourS,
  clock,
}: {
  cups: Cups;
  /** When the right mug's milk goes in, s. */
  pourS: number;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const left = mugC(cups, 0, clock);
  const right = mugC(cups, pourS, clock);
  const poured = clock >= pourS;
  const waiting = milkC(cups, Math.min(clock, pourS));
  const share = cups.milk_kg / (cups.coffee_kg + cups.milk_kg);
  const [low, high] = VIEW.scale;
  const level = (c: number) =>
    VIEW.tubeBottom - ((Math.min(high, Math.max(low, c)) - low) / (high - low)) * (VIEW.tubeBottom - VIEW.tubeTop);
  // How high the liquid stands: a quarter of a kilogram fills two thirds of the mug.
  const fill = (kg: number) => Math.min(VIEW.mugH - 8, 240 * kg);
  const reading = (c: number) => `${formatNumber(c, 1, locale)} °C`;
  const mug = (x: number, temperature: number, withMilk: boolean, handle: "left" | "right", label: string) => {
    const body = VIEW.table - VIEW.mugH;
    const height = fill(cups.coffee_kg + (withMilk ? cups.milk_kg : 0));
    const tube = x + VIEW.mugW / 2 + 16;
    const steam = Math.min(1, Math.max(0, (temperature - 35) / 50));
    const hx = handle === "left" ? x : x + VIEW.mugW;
    const out = handle === "left" ? -18 : 18;
    return (
      <g>
        <text x={x + VIEW.mugW / 2} y={16} fontSize={13} fill="currentColor" textAnchor="middle">
          {label}
        </text>
        {/* Steam, the more the hotter. */}
        {[-1, 0, 1].map((k) => (
          <path
            key={k}
            d={`M ${x + VIEW.mugW / 2 - 14 + 14 * k} ${body - 6} q 6 -10 0 -20 q -6 -10 0 -20`}
            fill="none"
            stroke={STEAM}
            strokeWidth={2}
            opacity={0.8 * steam}
          />
        ))}
        <path
          d={`M ${hx} ${body + 22} c ${out} 0 ${out} 40 0 40`}
          fill="none"
          stroke={MUG_LINE}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <rect x={x} y={body} width={VIEW.mugW} height={VIEW.mugH} rx={10} fill={MUG_FILL} stroke={MUG_LINE} />
        <rect
          x={x + 5}
          y={VIEW.table - 5 - height}
          width={VIEW.mugW - 10}
          height={height}
          rx={6}
          fill={coffeeColour(withMilk ? share : 0)}
        />
        {/* The thermometer, its bulb in the coffee. */}
        <rect
          x={tube - 4}
          y={VIEW.tubeTop}
          width={8}
          height={VIEW.tubeBottom - VIEW.tubeTop + 4}
          rx={4}
          fill="#ffffff"
          fillOpacity={0.85}
          stroke="currentColor"
        />
        <rect
          x={tube - 2}
          y={level(temperature)}
          width={4}
          height={VIEW.tubeBottom + 2 - level(temperature)}
          fill={MERCURY}
        />
        <circle cx={tube} cy={VIEW.tubeBottom + 8} r={6} fill={MERCURY} stroke="currentColor" />
        <text
          x={x + VIEW.mugW / 2}
          y={VIEW.table + 26}
          fontSize={16}
          fontWeight={600}
          fill="currentColor"
          textAnchor="middle"
        >
          {reading(temperature)}
        </text>
      </g>
    );
  };
  // The jug between the mugs: full until the right mug's milk is in.
  const jug = { x: 182, w: 36, h: 40 };
  const jugTop = VIEW.table - jug.h;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.coffee.play.view", {
        left: formatNumber(left, 1, locale),
        right: formatNumber(right, 1, locale),
        time: formatNumber(minutes(clock), 1, locale),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <rect
        x={0}
        y={VIEW.table}
        width={VIEW.width}
        height={VIEW.height - VIEW.table}
        fill="currentColor"
        opacity={0.12}
      />
      {mug(VIEW.left, left, true, "left", t("experiments.coffee.play.left"))}
      {mug(
        VIEW.right,
        right,
        poured,
        "right",
        pourS >= cups.wait_s
          ? t("experiments.coffee.play.right_end")
          : t("experiments.coffee.play.right", { pour: formatNumber(minutes(pourS), 1, locale) }),
      )}
      <path
        d={`M ${jug.x} ${jugTop} l ${jug.w} 0 l -3 ${jug.h} l ${-(jug.w - 6)} 0 z M ${jug.x} ${jugTop} l -6 -4`}
        fill={MUG_FILL}
        stroke={MUG_LINE}
      />
      {!poured && (
        <path
          d={`M ${jug.x + 2} ${jugTop + 10} l ${jug.w - 4} 0 l -2 ${jug.h - 12} l ${-(jug.w - 8)} 0 z`}
          fill="#fbf8f2"
        />
      )}
      <text x={jug.x + jug.w / 2} y={jugTop - 26} fontSize={12} fill="currentColor" textAnchor="middle">
        {t(`experiments.coffee.play.jug.${cups.milk}`)}
      </text>
      <text x={jug.x + jug.w / 2} y={jugTop - 10} fontSize={13} fill="currentColor" textAnchor="middle">
        {poured ? "–" : reading(waiting)}
      </text>
    </svg>
  );
}
