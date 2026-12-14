/**
 * The drawings of the breakfast egg's page: `EggView`, the egg cut in half.
 *
 * Apart from `egg-page.tsx`, as every page since the size limits (Marcel,
 * 2026-12-11): the page holds the state and the play, `egg-sections.tsx` the
 * text below it, and this file the drawings.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  WHITE_BEGINS_C,
  WHITE_FIRM_C,
  YOLK_EDGE,
  YOLK_SET_C,
  YOLK_THICK_C,
  radiusM,
  temperatureC,
  type Cooking,
} from "./simulate/egg";
import { VIEW_FRAME } from "./stage";

export const minutes = (s: number) => s / 60;

type Rgb = readonly [number, number, number];

/** The heat picture's scale, °C to colour: cold blue through a pale middle
 *  to a deep red at the boil. */
const HEAT_STOPS: readonly (readonly [number, Rgb])[] = [
  [0, [44, 79, 191]],
  [25, [88, 166, 224]],
  [50, [239, 230, 162]],
  [75, [240, 140, 58]],
  [100, [178, 24, 43]],
];
/** Egg white raw (glassy) and set (white); yolk runny and solid. */
const WHITE_RAW: Rgb = [207, 217, 212];
const WHITE_SET: Rgb = [251, 250, 244];
const YOLK_RUNNY: Rgb = [242, 158, 12];
const YOLK_SOLID: Rgb = [246, 210, 90];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const rgb = ([r, g, b]: Rgb) => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
const mix = (a: Rgb, b: Rgb, f: number): Rgb => [
  a[0] + (b[0] - a[0]) * f,
  a[1] + (b[1] - a[1]) * f,
  a[2] + (b[2] - a[2]) * f,
];

/** A temperature's colour on the heat picture's scale. */
export function heatColour(c: number): string {
  const t = Math.min(100, Math.max(0, c));
  const k = Math.min(HEAT_STOPS.length - 2, Math.floor(t / 25));
  const [low, from] = HEAT_STOPS[k];
  const [high, to] = HEAT_STOPS[k + 1];
  return rgb(mix(from, to, (t - low) / (high - low)));
}

/** How the cut egg looks at a temperature: white setting between 60 and
 *  85 °C, yolk between 65 and 70 °C. */
function lookColour(inYolk: boolean, c: number): string {
  if (inYolk) return rgb(mix(YOLK_RUNNY, YOLK_SOLID, clamp01((c - YOLK_THICK_C) / (YOLK_SET_C - YOLK_THICK_C))));
  return rgb(mix(WHITE_RAW, WHITE_SET, clamp01((c - WHITE_BEGINS_C) / (WHITE_FIRM_C - WHITE_BEGINS_C))));
}

/** The radii the gradients are sampled at, as shares of the radius. */
const SAMPLES = 24;
const SHARES = Array.from({ length: SAMPLES + 1 }, (_, k) => k / SAMPLES);

/** The two cut faces side by side, the scale under the left one. */
const VIEW = {
  width: 400,
  height: 236,
  cy: 100,
  left: 105,
  right: 295,
  /** Pixels per centimetre: the heaviest egg the engine takes, 100 g, is
   *  80 px across its radius. */
  pxPerCm: 28,
  scaleY: 214,
} as const;

/** The gradient stops of one face: the heat picture's colours, or the look,
 *  with a sharp step at the yolk's edge. */
function stops(cook: Cooking, clock: number, heat: boolean): { offset: number; colour: string }[] {
  const at = (x: number) => temperatureC(cook, x, clock);
  if (heat) return SHARES.map((x) => ({ offset: x, colour: heatColour(at(x)) }));
  const inner = SHARES.filter((x) => x < YOLK_EDGE);
  const outer = SHARES.filter((x) => x > YOLK_EDGE);
  const edge = at(YOLK_EDGE);
  return [
    ...inner.map((x) => ({ offset: x, colour: lookColour(true, at(x)) })),
    { offset: YOLK_EDGE, colour: lookColour(true, edge) },
    { offset: YOLK_EDGE, colour: lookColour(false, edge) },
    ...outer.map((x) => ({ offset: x, colour: lookColour(false, at(x)) })),
  ];
}

function Face({
  id,
  cx,
  r,
  cook,
  clock,
  heat,
}: {
  id: string;
  cx: number;
  r: number;
  cook: Cooking;
  clock: number;
  heat: boolean;
}) {
  return (
    <g>
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
          {stops(cook, clock, heat).map((s, k) => (
            <stop key={k} offset={s.offset} stopColor={s.colour} />
          ))}
        </radialGradient>
      </defs>
      <circle cx={cx} cy={VIEW.cy} r={r} fill={`url(#${id})`} stroke="currentColor" strokeOpacity={0.5} />
      {heat && (
        <>
          <circle
            cx={cx}
            cy={VIEW.cy}
            r={r * YOLK_EDGE}
            fill="none"
            stroke="#ffffff"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            opacity={0.9}
          />
          <circle cx={cx} cy={VIEW.cy} r={2.5} fill="#ffffff" stroke="#000000" strokeWidth={0.5} />
        </>
      )}
    </g>
  );
}

/** The heat picture's scale bar, 0 to 100 °C. */
function Scale({ x, width }: { x: number; width: number }) {
  const id = useId();
  return (
    <g>
      <defs>
        <linearGradient id={id}>
          {HEAT_STOPS.map(([c]) => (
            <stop key={c} offset={c / 100} stopColor={heatColour(c)} />
          ))}
        </linearGradient>
      </defs>
      <rect x={x} y={VIEW.scaleY} width={width} height={6} rx={2} fill={`url(#${id})`} />
      {[0, 50, 100].map((c) => (
        <text
          key={c}
          x={x + (c / 100) * width}
          y={VIEW.scaleY + 18}
          fontSize={10}
          fill="currentColor"
          textAnchor={c === 0 ? "start" : c === 100 ? "end" : "middle"}
        >
          {`${c} °C`}
        </text>
      ))}
    </g>
  );
}

/**
 * The egg cut in half after `clock` seconds in the water: on the left its
 * temperature in the cut, the yolk's edge dashed and the centre a dot; on the
 * right how it looks, the white glassy until it sets and the yolk runny until
 * it is solid. Drawn to scale: a bigger egg is a bigger ball.
 */
export function EggView({ cook, clock }: { cook: Cooking; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const r = radiusM(cook.mass_g) * 100 * VIEW.pxPerCm;
  const c = (v: number) => formatNumber(v, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.egg.play.view", {
        time: c(minutes(clock)),
        centre: c(temperatureC(cook, 0, clock)),
        edge: c(temperatureC(cook, YOLK_EDGE, clock)),
        water: c(cook.water_c),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <Face id={`${id}-heat`} cx={VIEW.left} r={r} cook={cook} clock={clock} heat />
      <Face id={`${id}-look`} cx={VIEW.right} r={r} cook={cook} clock={clock} heat={false} />
      {(
        [
          [VIEW.left, "heat"],
          [VIEW.right, "look"],
        ] as const
      ).map(([x, key]) => (
        <text key={key} x={x} y={VIEW.cy + 80 + 16} fontSize={13} fill="currentColor" textAnchor="middle">
          {t(`experiments.egg.play.${key}`)}
        </text>
      ))}
      <Scale x={VIEW.left - 75} width={150} />
      <text x={VIEW.right} y={VIEW.scaleY + 12} fontSize={12} fill="currentColor" textAnchor="middle">
        {t("experiments.egg.play.water_at", { water: c(cook.water_c) })}
      </text>
    </svg>
  );
}
