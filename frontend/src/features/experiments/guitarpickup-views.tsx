/**
 * The drawings of the guitar pickup's page: `PickupView`, `PartialsChart`, `PlaceChart`. The page holds the state and the
 * play, `guitarpickup-sections.tsx` the text below it. Every number drawn is the port's (`simulate/guitarpickup.ts`); the
 * string's shape is the plucked string's (`simulate/pluck.ts`), the same ideal string.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COILS,
  HEIGHT_M,
  OPEN_HZ,
  SCALE_M,
  lengthM,
  places,
  response,
  signalMS,
  type GuitarpickupFigures,
  type Setup,
} from "./simulate/guitarpickup";
import { corners } from "./simulate/pluck";
import { STAGE, VIEW_FRAME } from "./stage";

const STRING_HUE = 1;
const COIL_HUE = 4;
const TURNED_HUE = 2;

/** The scene in its own units: the string from nut to bridge, `lift` units for the pluck's height, and the screen under it
 *  that draws the signal over `WINDOW_S`. */
const SCENE = { width: 400, height: 300, nut: 20, bridge: 380, y0: 60, lift: 17 };
const SCREEN = { left: 36, right: 388, top: 168, base: 278 };
/** How much of the signal one screen holds, s. */
export const WINDOW_S = 0.05;
/** Points the signal is drawn with. */
const POINTS = 500;

const alongX = (m: number) => SCENE.bridge - (m / SCALE_M) * (SCENE.bridge - SCENE.nut);

/** The string between fret and bridge `time_s` after it was let go, as an SVG path; behind the fret it lies still. */
function stringPath(setup: Setup, toneHz: number, time_s: number): string {
  const length = lengthM(setup);
  const pluck = { at: setup.pluck_m / length, height_m: HEIGHT_M, stop: 1 };
  const bends = corners(pluck, time_s * toneHz).map(
    ([xi, y]) => `L${alongX(xi * length).toFixed(1)},${(SCENE.y0 - (y / HEIGHT_M) * SCENE.lift).toFixed(1)}`,
  );
  return `M${SCENE.bridge},${SCENE.y0}${bends.join("")}L${SCENE.nut},${SCENE.y0}`;
}

/** The coils under the string: a magnet through each, its upper pole's letter below, and what it hears of the string. */
function Coils({ setup }: { setup: Setup }) {
  const hue = useChartHue();
  const wide = (setup.width_m / SCALE_M) * (SCENE.bridge - SCENE.nut);
  const steel = setup.material === "steel";
  return (
    <>
      {places(setup).map((place, i) => {
        const x = alongX(place);
        const [magnet, winding] = COILS[setup.coils][i];
        const color = hue(winding > 0 ? COIL_HUE : TURNED_HUE);
        return (
          <g key={place}>
            {steel && wide > 0 && (
              <rect x={x - wide / 2} y={38} width={wide} height={50} fill={color} fillOpacity={0.18} />
            )}
            <rect x={x - 4} y={98} width={8} height={24} fill={color} />
            <rect x={x - 1.5} y={90} width={3} height={36} className="fill-current" />
            <text x={x} y={138} fontSize={11} textAnchor="middle" className="fill-current">
              {magnet > 0 ? "N" : "S"}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** What the coils give, over one screen's time: all of it faint, what has been drawn up to now strong. */
function Signal({ setup, time }: { setup: Setup; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = Math.floor(time / WINDOW_S) * WINDOW_S;
  const values = useMemo(
    () => Array.from({ length: POINTS + 1 }, (_, i) => signalMS(setup, from + (i / POINTS) * WINDOW_S)),
    [setup, from],
  );
  const top = Math.max(0.5, Math.ceil(values.reduce((most, v) => Math.max(most, Math.abs(v)), 0) * 2) / 2);
  const middle = (SCREEN.top + SCREEN.base) / 2;
  const x = (share: number) => SCREEN.left + share * (SCREEN.right - SCREEN.left);
  const y = (v: number) => middle - (v / top) * (middle - SCREEN.top);
  const points = values.map((v, i) => `${x(i / POINTS).toFixed(1)},${y(v).toFixed(1)}`);
  const share = Math.min(1, Math.max(0, (time - from) / WINDOW_S));
  const now = signalMS(setup, time);
  const drawn = [...points.slice(0, Math.floor(share * POINTS) + 1), `${x(share).toFixed(1)},${y(now).toFixed(1)}`];
  return (
    <>
      <path
        d={`M${SCREEN.left},${SCREEN.top}V${SCREEN.base}M${SCREEN.left},${middle}H${SCREEN.right}`}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(STRING_HUE)} strokeOpacity={0.3} />
      <polyline points={drawn.join(" ")} fill="none" stroke={hue(STRING_HUE)} strokeWidth={2} />
      <circle cx={x(share)} cy={y(now)} r={4} fill={hue(STRING_HUE)} />
      {[top, 0, -top].map((v) => (
        <text key={v} x={SCREEN.left - 5} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(v, v === 0 ? 0 : 1, locale)}
        </text>
      ))}
      <text x={6} y={156} fontSize={11} className="fill-current">
        {t("experiments.guitarpickup.play.axis_signal")}
      </text>
      <text x={SCREEN.left} y={294} fontSize={11} className="fill-current">
        {formatNumber(0, 0, locale)}
      </text>
      <text x={SCREEN.right} y={294} fontSize={11} textAnchor="end" className="fill-current">
        {`${formatNumber(WINDOW_S * 1000, 0, locale)} ms`}
      </text>
    </>
  );
}

/**
 * The string from the side, slowed down and its swing drawn many times larger than it is, over the pickup's coils; below it
 * the signal the coils give in the same moment.
 */
export function PickupView({ setup, toneHz, time }: { setup: Setup; toneHz: number; time: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const steel = setup.material === "steel";
  const fret = alongX(lengthM(setup));
  const pick = alongX(setup.pluck_m);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.guitarpickup.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={16} fontSize={12} className="fill-current">
        {t("experiments.guitarpickup.play.nut")}
      </text>
      <text x={SCENE.width - 10} y={16} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.guitarpickup.play.bridge")}
      </text>
      <path
        d={`M${SCENE.nut},${SCENE.y0}V82M${SCENE.bridge},${SCENE.y0}V82M${SCENE.nut - 8},82H${SCENE.bridge + 8}`}
        stroke="currentColor"
        strokeWidth={2}
        strokeOpacity={0.6}
      />
      {setup.fret > 0 && <line x1={fret} y1={SCENE.y0} x2={fret} y2={82} stroke="currentColor" strokeWidth={3} />}
      <Coils setup={setup} />
      <path
        d={stringPath(setup, toneHz, time)}
        fill="none"
        stroke={steel ? hue(STRING_HUE) : "currentColor"}
        strokeWidth={steel ? 2.5 : 2}
        strokeDasharray={steel ? undefined : "7 3"}
        strokeLinejoin="round"
      />
      <path d={`M${pick - 6},24H${pick + 6}L${pick},35Z`} className="fill-current" />
      <Signal setup={setup} time={time} />
    </svg>
  );
}

const BARS = { width: 340, height: 190, left: 32, right: 330, top: 26, base: 152 };

/** The first partials: outlined how fast each moves where it swings widest, filled what of it the pickup hears. */
export function PartialsChart({ shown }: { shown: GuitarpickupFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.guitarpickup.partials.${key}`);
  const most = shown.swings_m_s.reduce((a, b) => Math.max(a, b), 0);
  const top = Math.ceil(most * 2) / 2;
  const step = (BARS.right - BARS.left) / shown.swings_m_s.length;
  const y = (v: number) => BARS.base - (v / top) * (BARS.base - BARS.top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.guitarpickup.view_partials")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.swings_m_s.map((swing, i) => {
        const x = BARS.left + (i + 0.5) * step;
        const level = shown.levels_m_s[i];
        return (
          <g key={i}>
            <rect
              x={x - 8}
              y={y(level)}
              width={16}
              height={BARS.base - y(level)}
              fill={hue(COIL_HUE)}
              fillOpacity={0.75}
            />
            <rect
              x={x - 8}
              y={y(swing)}
              width={16}
              height={BARS.base - y(swing)}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.7}
            />
            <text x={x} y={BARS.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
              {formatNumber(i + 1, 0, locale)}
            </text>
          </g>
        );
      })}
      <path
        d={`M${BARS.left},${BARS.top}V${BARS.base}H${BARS.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {[0, top / 2, top].map((v) => (
        <text key={v} x={BARS.left - 5} y={y(v) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(v, v === 0 ? 0 : 2, locale)}
        </text>
      ))}
      <text x={6} y={13} fontSize={10} className="fill-current">
        {c("axis_speed")}
      </text>
      <text x={BARS.right} y={BARS.base + 30} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_partial")}
      </text>
    </svg>
  );
}

const PLACE = { width: 340, height: 200, left: 34, right: 322, top: 36, base: 162, most: 1400 };
const TICKS_HZ = [0, 200, 400, 600, 800, 1000, 1200, 1400] as const;

/** The share heard over the tone, for the pickup by the neck and the one by the bridge, a dot on every partial of the open
 *  low string. */
export function PlaceChart({ neck, bridge }: { neck: Setup; bridge: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.guitarpickup.trick.${key}`);
  const x = (hz: number) => PLACE.left + (hz / PLACE.most) * (PLACE.right - PLACE.left);
  const y = (share: number) => PLACE.base - share * (PLACE.base - PLACE.top);
  const partials = Array.from({ length: Math.floor(PLACE.most / OPEN_HZ) }, (_, i) => (i + 1) * OPEN_HZ);
  const curves = [
    { key: "neck", setup: neck, color: hue(COIL_HUE), at: PLACE.left, anchor: "start" as const },
    { key: "bridge", setup: bridge, color: hue(STRING_HUE), at: PLACE.right, anchor: "end" as const },
  ];
  return (
    <svg
      viewBox={`0 0 ${PLACE.width} ${PLACE.height}`}
      role="img"
      aria-label={t("experiments.guitarpickup.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${PLACE.left},${PLACE.top}V${PLACE.base}H${PLACE.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {curves.map(({ key, setup, color, at, anchor }) => (
        <g key={key}>
          <polyline
            points={Array.from({ length: 281 }, (_, i) => i * 5)
              .map((hz) => `${x(hz).toFixed(1)},${y(response(setup, hz)).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={2}
          />
          {partials.map((hz) => (
            <circle key={hz} cx={x(hz)} cy={y(response(setup, hz))} r={2.5} fill={color} />
          ))}
          <rect x={anchor === "start" ? at : at - 9} y={19} width={9} height={9} fill={color} />
          <text
            x={anchor === "start" ? at + 13 : at - 13}
            y={27}
            fontSize={10}
            textAnchor={anchor}
            className="fill-current"
          >
            {c(key)}
          </text>
        </g>
      ))}
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={PLACE.left - 5} y={y(share) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(share * 100, 0, locale)}
        </text>
      ))}
      {TICKS_HZ.map((hz) => (
        <text key={hz} x={x(hz)} y={PLACE.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={6} y={12} fontSize={10} className="fill-current">
        {c("axis_share")}
      </text>
      <text x={PLACE.right} y={PLACE.base + 30} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_tone")}
      </text>
    </svg>
  );
}
