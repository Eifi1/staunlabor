/**
 * The drawings of the red moon's page: `MoonView`, `EarthView`, `ShadowChart`, `TrickView`.
 *
 * Apart from `redmoon-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `redmoon-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every colour and number drawn is the port's
 * (`simulate/redmoon.ts`); only the brightness is squeezed, since a screen has
 * no room for a moon a hundred thousand times fainter than itself.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css } from "./simulate/colour";
import {
  ARCMIN,
  MOON_RAD,
  SUN_RAD,
  airMasses,
  bright,
  heightFor,
  hue,
  landsRad,
  penumbraRad,
  ringLight,
  through,
  umbraRad,
  type Air,
  type Place,
} from "./simulate/redmoon";
import { STAGE, VIEW_FRAME } from "./stage";

/** The night the drawings stand in, in both appearances, and the words on it. */
const NIGHT = "rgb(8 10 18)";
const PALE = "rgb(200 205 220)";
/** How the brightness is squeezed: the screen's number goes with this power of it. */
const SQUEEZE = 0.08;
/** The air's scale height, km: a piece of the ring as bright as this much undimmed sun is drawn full. */
const FULL_KM = 8;

const shade = (colour: readonly number[], share: number) =>
  css(colour.map((c) => (share > 0 ? c * Math.min(1, share) ** SQUEEZE : 0)));

/** The sky round the shadow in its own units: units a minute of arc, the shadow's axis. */
const SKY = { width: 480, height: 290, scale: 2.2, cx: 240, cy: 175 };
/** The moon's dark plains, much simplified: where and how large, in the moon's radii. */
const PLAINS = [
  [-0.35, -0.42, 0.3],
  [-0.55, 0.02, 0.26],
  [0.22, -0.38, 0.2],
  [0.42, -0.12, 0.22],
  [-0.2, 0.42, 0.18],
] as const;

/**
 * The moon in front of the earth's shadow, as seen from the earth: the rims of
 * the umbra and the penumbra dashed (nobody sees them in the sky), and the
 * moon, every spot of it in the colour of the light that falls there.
 */
export function MoonView({ shadow, xArcmin, yArcmin }: { shadow: readonly Place[]; xArcmin: number; yArcmin: number }) {
  const { t } = useTranslation();
  const { scale, cx, cy } = SKY;
  const moon = (MOON_RAD / ARCMIN) * scale;
  const umbra = (umbraRad() / ARCMIN) * scale;
  const penumbra = (penumbraRad() / ARCMIN) * scale;
  const [mx, my] = [cx + xArcmin * scale, cy - yArcmin * scale];
  const last = shadow.length - 1;
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.redmoon.view_moon")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <radialGradient id="redmoon-shadow" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={last * scale}>
          {shadow.map((place, k) => (
            <stop key={k} offset={k / last} stopColor={shade(place.hue, place.bright)} />
          ))}
        </radialGradient>
        <clipPath id="redmoon-disc">
          <circle cx={mx} cy={my} r={moon} />
        </clipPath>
      </defs>
      <rect width={SKY.width} height={SKY.height} fill={NIGHT} />
      <circle cx={cx} cy={cy} r={penumbra} fill="none" stroke={PALE} strokeOpacity={0.35} strokeDasharray="3 5" />
      <circle cx={cx} cy={cy} r={umbra} fill="none" stroke={PALE} strokeOpacity={0.6} strokeDasharray="4 4" />
      <text x={cx} y={cy + umbra - 12} fontSize={12} textAnchor="middle" fill={PALE}>
        {t("experiments.redmoon.play.umbra")}
      </text>
      <text x={cx} y={cy + umbra + 18} fontSize={12} textAnchor="middle" fill={PALE}>
        {t("experiments.redmoon.play.penumbra")}
      </text>
      <circle cx={mx} cy={my} r={moon} fill="url(#redmoon-shadow)" />
      <g clipPath="url(#redmoon-disc)">
        {PLAINS.map(([x, y, r]) => (
          <circle
            key={`${x} ${y}`}
            cx={mx + x * moon}
            cy={my + y * moon}
            r={r * moon}
            fill="black"
            fillOpacity={0.14}
          />
        ))}
      </g>
    </svg>
  );
}

/** The earth from the moon in its own units: units a minute of arc, its middle, the ring's width. */
const GLOBE = { width: 480, height: 256, scale: 1.55, cx: 240, cy: 128, ring: 9 };
/** The ring is drawn in this many pieces, alike on both sides of the line to the sun. */
const PIECES = 72;

/** A piece of the ring from the angle `from` to `to`, at the radius `r`. */
function arc(r: number, from: number, to: number): string {
  const at = (angle: number) => `${GLOBE.cx + r * Math.cos(angle)},${GLOBE.cy - r * Math.sin(angle)}`;
  return `M${at(from)} A${r},${r} 0 0 0 ${at(to)}`;
}

/**
 * The earth's night side from the middle of the moon: round it the ring of air
 * in which the bent sunlight glows, every piece in its colour and the ring
 * drawn much too wide, and where the sun really is, dashed behind the earth.
 */
export function EarthView({ air, xArcmin, yArcmin }: { air: Air; xArcmin: number; yArcmin: number }) {
  const { t } = useTranslation();
  const { scale, cx, cy, ring } = GLOBE;
  const { there, dust, cloud_km } = air;
  // In quarters of a minute of arc, so that the ring is not worked out anew for every frame.
  const eta = (Math.round(4 * Math.hypot(xArcmin, yArcmin)) / 4) * ARCMIN;
  const glow = useMemo(
    () =>
      Array.from({ length: PIECES / 2 }, (_, k) => {
        const light = ringLight({ there, dust, cloud_km }, eta, ((k + 0.5) * 2 * Math.PI) / PIECES);
        const share = bright(light) / FULL_KM;
        return share > 0 ? shade(hue(light), share) : null;
      }),
    [there, dust, cloud_km, eta],
  );
  const earth = (landsRad(0, false) / ARCMIN) * scale;
  const sun = (SUN_RAD / ARCMIN) * scale;
  // Looking back from the moon, left and right change places.
  const [sx, sy] = [cx - xArcmin * scale, cy - yArcmin * scale];
  const towards = Math.atan2(yArcmin, -xArcmin);
  return (
    <svg
      viewBox={`0 0 ${GLOBE.width} ${GLOBE.height}`}
      role="img"
      aria-label={t("experiments.redmoon.view_earth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect width={GLOBE.width} height={GLOBE.height} fill={NIGHT} />
      <circle cx={sx} cy={sy} r={sun} fill="rgb(255 244 214)" />
      <circle cx={cx} cy={cy} r={earth} fill="rgb(16 20 32)" stroke={PALE} strokeOpacity={0.3} />
      {Array.from({ length: PIECES }, (_, k) => {
        const colour = glow[k < PIECES / 2 ? k : PIECES - 1 - k];
        const from = towards + (k * 2 * Math.PI) / PIECES;
        return (
          colour && (
            <path
              key={k}
              d={arc(earth + ring / 2, from - 0.004, from + (2 * Math.PI) / PIECES + 0.004)}
              fill="none"
              stroke={colour}
              strokeWidth={ring}
            />
          )
        );
      })}
      <circle cx={sx} cy={sy} r={sun} fill="none" stroke="rgb(255 214 120)" strokeDasharray="4 4" />
      <text x={cx} y={cy + earth - 22} fontSize={12} textAnchor="middle" fill={PALE}>
        {t("experiments.redmoon.play.earth")}
      </text>
    </svg>
  );
}

/** The chart in its own units; its scale runs over this many powers of ten. */
const CHART = { width: 320, height: 190, left: 44, right: 310, top: 24, base: 158, decades: 10 };
const RED_INK = "rgb(224 49 49)";
const BLUE_INK = "rgb(59 130 246)";

/**
 * How much of the red and of the blue sunlight reaches each place in the
 * shadow, from its axis outwards, every step of the scale a hundredth; the
 * moon now as a grey band, the umbra's rim dashed. No light at all, and less
 * than the scale has, lies on the bottom line.
 */
export function ShadowChart({ shadow, offArcmin }: { shadow: readonly Place[]; offArcmin: number }) {
  const { t } = useTranslation();
  const last = shadow.length - 1;
  const x = (arcmin: number) => CHART.left + (Math.min(last, Math.max(0, arcmin)) / last) * (CHART.right - CHART.left);
  const y = (share: number) => {
    const down = share > 0 ? Math.min(CHART.decades, -Math.log10(share)) : CHART.decades;
    return CHART.top + (Math.max(0, down) / CHART.decades) * (CHART.base - CHART.top);
  };
  const line = (of: "red" | "blue") => shadow.map((p, k) => `${x(k).toFixed(1)},${y(p[of]).toFixed(1)}`).join(" ");
  const moon = MOON_RAD / ARCMIN;
  const [from, to] = [x(offArcmin - moon), x(offArcmin + moon)];
  const rim = umbraRad() / ARCMIN;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.redmoon.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={from}
        y={CHART.top}
        width={Math.max(0, to - from)}
        height={CHART.base - CHART.top}
        className="fill-current"
        fillOpacity={0.12}
      />
      {Array.from({ length: CHART.decades / 2 + 1 }, (_, k) => {
        const at = y(10 ** (-2 * k));
        return (
          <g key={k}>
            <line x1={CHART.left} y1={at} x2={CHART.right} y2={at} stroke="currentColor" strokeOpacity={0.2} />
            <text x={CHART.left - 4} y={at + 3} fontSize={9} textAnchor="end" className="fill-current">
              {k === 0 ? "1" : "10"}
              {k > 0 && (
                <tspan dy={-3} fontSize={7}>
                  {`−${2 * k}`}
                </tspan>
              )}
            </text>
          </g>
        );
      })}
      <line x1={x(rim)} y1={CHART.top} x2={x(rim)} y2={CHART.base} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={line("blue")} fill="none" stroke={BLUE_INK} strokeWidth={2} />
      <polyline points={line("red")} fill="none" stroke={RED_INK} strokeWidth={2} />
      {[0, 30, 60, 90].map((arcmin) => (
        <text key={arcmin} x={x(arcmin)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {arcmin}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.redmoon.chart.axis")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.redmoon.chart.light")}
      </text>
      <text x={CHART.right - 4} y={CHART.base - 24} fontSize={10} textAnchor="end" fill={RED_INK}>
        {t("experiments.redmoon.chart.red")}
      </text>
      <text x={CHART.right - 4} y={CHART.base - 10} fontSize={10} textAnchor="end" fill={BLUE_INK}>
        {t("experiments.redmoon.chart.blue")}
      </text>
    </svg>
  );
}

/** The trick in its own units: the earth, the moon's distance, units a minute of arc and a km of height. */
const TRICK = { width: 480, height: 176, cx: 62, axis: 116, moon: 354, scale: 0.7, perKm: 2.2 };
/** The clear air the trick is told in. */
const CLEAR: Air = { there: true, dust: 0, cloud_km: 0 };

/**
 * Three rays from the sun's middle past the earth's edge, bent into the
 * shadow's middle, halfway to the umbra's rim and to the rim, each in the
 * colour it has afterwards, with its height and the air it has crossed; the
 * earth and the shadow's width to one scale, the heights drawn far too large
 * and the way to the moon far too short.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { cx, axis, moon, scale, perKm } = TRICK;
  const earth = (landsRad(0, false) / ARCMIN) * scale;
  const rim = (umbraRad() / ARCMIN) * scale;
  const rays = [0, 0.5, 1].map((share) => {
    const h = heightFor(share * umbraRad());
    return { h, masses: airMasses(h), passes: axis - earth - perKm * h, lands: axis - share * rim };
  });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.redmoon.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={TRICK.width} height={TRICK.height} fill={NIGHT} />
      <circle cx={cx} cy={axis} r={earth + 32} fill="rgb(90 140 220)" fillOpacity={0.12} />
      <circle cx={cx} cy={axis} r={earth} fill="rgb(52 72 104)" />
      <text x={cx} y={axis + 4} fontSize={12} textAnchor="middle" fill={PALE}>
        {t("experiments.redmoon.play.earth")}
      </text>
      <line x1={cx + earth} y1={axis} x2={moon} y2={axis} stroke={PALE} strokeOpacity={0.4} strokeDasharray="2 4" />
      <line x1={moon} y1={axis - rim} x2={moon} y2={axis + rim} stroke={PALE} strokeOpacity={0.6} strokeWidth={2} />
      {rays.map(({ h, masses, passes, lands }) => (
        <g key={lands}>
          <line x1={0} y1={passes} x2={cx} y2={passes} stroke="rgb(255 250 235)" strokeWidth={1.6} />
          <line x1={cx} y1={passes} x2={moon} y2={lands} stroke={css(hue(through(CLEAR, h)))} strokeWidth={2} />
          <circle cx={moon} cy={lands} r={3.5} fill={css(hue(through(CLEAR, h)))} />
          <text x={moon + 9} y={lands + 4} fontSize={12} fill={PALE}>
            {`${formatNumber(h, 1, locale)} km · ${formatNumber(masses, 0, locale)}×`}
          </text>
        </g>
      ))}
      <text x={moon + 9} y={axis - rim - 18} fontSize={12} fill={PALE}>
        {t("experiments.redmoon.trick.height")}
      </text>
      <text x={moon + 9} y={axis + 24} fontSize={12} fill={PALE}>
        {t("experiments.redmoon.trick.middle")}
      </text>
    </svg>
  );
}
