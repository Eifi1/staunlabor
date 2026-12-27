/**
 * The drawings of the plucked and touched string's page: `StringView`, `PartialsView`, `MirrorView`.
 *
 * Apart from `pluckpoint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `pluckpoint-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/pluckpoint.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { shareText, TALLER, zoomOf } from "./pluckpoint-marks";
import { figures, HEIGHT_M, levels, PARTIALS, shapesM, type Setup } from "./simulate/pluckpoint";
import { STAGE, VIEW_FRAME } from "./stage";

/** The string's drawing in its own units: the nut left, the bridge right, the string at rest along `mid`. */
const VIEW = { width: 340, height: 172, nut: 20, bridge: 320, mid: 80 };
/** A pluck's height in those units, the string being a metre long: 54. */
const HIGH = TALLER * HEIGHT_M * (VIEW.bridge - VIEW.nut);
/** The finger's tip as it rests on the string and as it waits below, and its foot. */
const FINGER = { rests: 82, waits: 138, foot: 154, wide: 11 };
/** The string is drawn through this many places, evenly spread. */
const PLACES = Array.from({ length: 145 }, (_, k) => k / 144);
/** Beyond this a mark's word stands on its left, or it would leave the drawing. */
const TURN = 275;
/** The partials' bars: their frame, the row of numbers, the pluck's crosses and the finger's dots. */
const BARS = {
  width: 340,
  height: 156,
  left: 28,
  right: 334,
  top: 12,
  base: 110,
  numbers: 122,
  crosses: 135,
  dots: 147,
};
/** The trick's bars: up from `up`, down from `down`, the numbers between. */
const MIRROR = { width: 340, height: 190, left: 8, right: 332, up: 88, numbers: 98, down: 103, tall: 66 };
const STRING_HUE = 0;
const FINGER_HUE = 3;
const PLUCK_HUE = 4;
const NUMBERS = Array.from({ length: PARTIALS }, (_, i) => i + 1);

/** What has happened to the string: seconds since the pluck, those the finger rested, the swings drawn, the finger on it or not. */
export interface Ringing {
  since: number;
  touched: number;
  cycles: number;
  finger: boolean;
}

/** The string between nut and bridge as it swings, the plectrum above the place it was plucked, the finger on it or waiting. */
export function StringView({ setup, ringing }: { setup: Setup; ringing: Ringing }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.pluckpoint.view.${key}`, o);
  const { since, touched, cycles, finger } = ringing;
  const zoom = zoomOf(setup, touched);
  const x = (xi: number) => VIEW.bridge - xi * (VIEW.bridge - VIEW.nut);
  const line = shapesM(setup, PLACES, cycles, since, touched)
    .map((y, k) => `${x(PLACES[k]).toFixed(1)},${(VIEW.mid - (y / HEIGHT_M) * zoom * HIGH).toFixed(2)}`)
    .join(" ");
  const pluck = x(setup.pluck_at);
  const touch = x(setup.touch_at);
  const tip = finger ? FINGER.rests : FINGER.waits;
  const beside = (at: number) =>
    at > TURN ? { x: at - 10, textAnchor: "end" as const } : { x: at + 10, textAnchor: "start" as const };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={v("string")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={VIEW.nut} y1={VIEW.mid} x2={VIEW.bridge} y2={VIEW.mid} stroke="currentColor" strokeDasharray="2 4" />
      {[VIEW.nut - 5, VIEW.bridge].map((left) => (
        <rect key={left} x={left} y={VIEW.mid - 4} width={5} height={76} className="fill-current" fillOpacity={0.5} />
      ))}
      <polyline points={line} fill="none" stroke={hue(STRING_HUE)} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M${pluck - 7},5 L${pluck + 7},5 L${pluck},20 Z`} fill={hue(PLUCK_HUE)} />
      <text {...beside(pluck)} y={14} fontSize={10} className="fill-current">
        {shareText(setup.pluck_at, locale)}
      </text>
      <rect
        data-testid="finger"
        x={touch - FINGER.wide / 2}
        y={tip}
        width={FINGER.wide}
        height={FINGER.foot - tip}
        rx={FINGER.wide / 2}
        fill={hue(FINGER_HUE)}
        fillOpacity={finger ? 0.85 : 0.5}
      />
      <text {...beside(touch)} y={FINGER.foot - 4} fontSize={10} className="fill-current">
        {shareText(setup.touch_at, locale)}
      </text>
      <text x={VIEW.nut - 5} y={VIEW.height - 5} fontSize={10} className="fill-current">
        {v("nut")}
      </text>
      <text x={VIEW.bridge + 5} y={VIEW.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {v("bridge")}
      </text>
      {zoom > 1 && (
        <text x={VIEW.width / 2} y={VIEW.height - 5} fontSize={10} textAnchor="middle" className="fill-current">
          {v("zoom", { times: String(zoom) })}
        </text>
      )}
    </svg>
  );
}

/** The first sixteen partials: outlined as the pluck made them, filled what sounds now; a cross under those the pluck left out,
 *  a dot under those the finger spares. */
export function PartialsView({ setup, ringing }: { setup: Setup; ringing: Ringing }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { missing, spared } = figures(setup);
  const made = levels(setup, 0, 0);
  const now = levels(setup, ringing.since, ringing.touched);
  const step = (BARS.right - BARS.left) / PARTIALS;
  const tall = (share: number) => (BARS.base - BARS.top) * share;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.pluckpoint.view.partials")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={BARS.left}
            y1={BARS.base - tall(share)}
            x2={BARS.right}
            y2={BARS.base - tall(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.25}
          />
          <text
            x={BARS.left - 5}
            y={BARS.base - tall(share) + 4}
            fontSize={10}
            textAnchor="end"
            className="fill-current"
          >
            {formatNumber(share, share === 0.5 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {NUMBERS.map((n, i) => {
        const centre = BARS.left + step * (i + 0.5);
        return (
          <g key={n}>
            <rect
              x={centre - 6}
              y={BARS.base - tall(made[i])}
              width={12}
              height={tall(made[i])}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.6}
            />
            <rect
              x={centre - 6}
              y={BARS.base - tall(now[i])}
              width={12}
              height={tall(now[i])}
              fill={hue(STRING_HUE)}
              fillOpacity={0.85}
            />
            <text x={centre} y={BARS.numbers} fontSize={10} textAnchor="middle" className="fill-current">
              {n}
            </text>
            {missing.includes(n) && (
              <text x={centre} y={BARS.crosses} fontSize={12} textAnchor="middle" className="fill-current">
                ×
              </text>
            )}
            {spared.includes(n) && <circle cx={centre} cy={BARS.dots} r={3.5} fill={hue(FINGER_HUE)} />}
          </g>
        );
      })}
    </svg>
  );
}

/** One place on the string, both ways: upwards how far each partial's own shape swings there, which the pluck needs, downwards the
 *  square of it, which the finger damps by. Where one is naught, so is the other. */
export function MirrorView({ at }: { at: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { missing } = figures({ pluck_at: at, touch_at: at });
  const step = (MIRROR.right - MIRROR.left) / PARTIALS;
  return (
    <svg
      viewBox={`0 0 ${MIRROR.width} ${MIRROR.height}`}
      role="img"
      aria-label={t("experiments.pluckpoint.view.mirror")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={MIRROR.left} y={14} fontSize={10} className="fill-current">
        {t("experiments.pluckpoint.view.wakes")}
      </text>
      {NUMBERS.map((n, i) => {
        const centre = MIRROR.left + step * (i + 0.5);
        const node = missing.includes(n);
        const swing = node ? 0 : Math.abs(Math.sin(n * Math.PI * at));
        return (
          <g key={n}>
            <rect
              x={centre - 6}
              y={MIRROR.up - MIRROR.tall * swing}
              width={12}
              height={MIRROR.tall * swing}
              fill={hue(PLUCK_HUE)}
            />
            <text
              x={centre}
              y={MIRROR.numbers}
              fontSize={10}
              textAnchor="middle"
              className="fill-current"
              fontWeight={node ? 700 : 400}
            >
              {n}
            </text>
            <rect
              x={centre - 6}
              y={MIRROR.down}
              width={12}
              height={MIRROR.tall * swing ** 2}
              fill={hue(FINGER_HUE)}
              fillOpacity={0.85}
            />
          </g>
        );
      })}
      <text x={MIRROR.left} y={MIRROR.height - 6} fontSize={10} className="fill-current">
        {t("experiments.pluckpoint.view.takes")}
      </text>
    </svg>
  );
}
