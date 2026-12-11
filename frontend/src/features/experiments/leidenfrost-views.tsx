/**
 * The drawings of the leidenfrost exhibit's page: `DropView`.
 *
 * Apart from `leidenfrost-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `leidenfrost-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SPREAD, filmM, floats, type Hotplate } from "./simulate/leidenfrost";
import { VIEW_FRAME } from "./stage";

/** The side view: millimetres to the drawing's units, the plate's top, and how
 *  much taller than it is the vapour film is drawn (it is a few hundredths of a
 *  millimetre). */
const VIEW = { width: 420, height: 220, perMm: 25, plateTop: 172, plateBottom: 200, film: 10 } as const;
const WATER = "#7fb8e0";
const WATER_LINE = "#3f7fae";
const STEAM = "#b9c3cc";

/** The plate's colour by its temperature: steel at boiling, a dull red glow at 400 °C. */
function plateColour(c: number): string {
  const f = Math.min(1, Math.max(0, (c - 100) / 300));
  const mix = (a: number, b: number) => Math.round(a + (b - a) * f);
  return `rgb(${mix(138, 178)}, ${mix(144, 70)}, ${mix(153, 58)})`;
}

export const mm = (m: number) => m * 1000;
export const um = (m: number) => m * 1e6;

/**
 * The plate from the side and the drop on it: floating, a ball over a film of
 * vapour drawn ten times as thick as it is, skittering; touching, a flat pool
 * that boils, bubbles in it and steam above. Gone, the plate alone.
 */
export function DropView({
  hotplate,
  plateC,
  radiusM,
  hanging,
  gone,
  wobble,
}: {
  hotplate: Hotplate;
  plateC: number;
  radiusM: number;
  /** Not yet let fall: the drop hangs at the dropper's tip. */
  hanging: boolean;
  gone: boolean;
  /** Seconds of the drawing's own clock: the skitter and the bubbles. */
  wobble: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const floating = floats(hotplate, plateC);
  const r = mm(radiusM) * VIEW.perMm;
  const mid = VIEW.width / 2;
  const top = VIEW.plateTop;
  const label = hanging
    ? t("experiments.leidenfrost.view_hanging", { plate: formatNumber(plateC, 0, locale) })
    : gone
      ? t("experiments.leidenfrost.view_gone", { plate: formatNumber(plateC, 0, locale) })
      : floating
        ? t("experiments.leidenfrost.view_floating", {
            plate: formatNumber(plateC, 0, locale),
            film: formatNumber(um(filmM(plateC, radiusM)), 0, locale),
          })
        : t("experiments.leidenfrost.view_touching", { plate: formatNumber(plateC, 0, locale) });
  // The skitter: two slow sways and a quick tremble, the wider the hotter.
  const sway = Math.min(1, (plateC - hotplate.leidenfrost_c + 40) / 160) * 30;
  const x =
    mid + sway * (0.7 * Math.sin(1.3 * wobble) + 0.3 * Math.sin(3.1 * wobble + 1)) + 1.5 * Math.sin(23 * wobble);
  const film = mm(radiusM > 0 ? filmM(plateC, radiusM) : 0) * VIEW.perMm * VIEW.film;
  const wisps = [-1, 0, 1];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} select-none`}
    >
      {/* The plate and the heat under it. */}
      <rect
        x={10}
        y={top}
        width={VIEW.width - 20}
        height={VIEW.plateBottom - top}
        rx={3}
        fill={plateColour(plateC)}
        stroke="currentColor"
      />
      <rect x={30} y={VIEW.plateBottom} width={VIEW.width - 60} height={8} fill="currentColor" opacity={0.2} />
      {/* The dropper over the plate, and the drop at its tip until it is let fall. */}
      <rect x={mid - 6} y={0} width={12} height={22} fill="currentColor" opacity={0.35} />
      {hanging && <circle cx={mid} cy={22 + r} r={r} fill={WATER} stroke={WATER_LINE} strokeWidth={1.5} />}
      {!hanging && !gone && floating && r > 0 && (
        <g>
          {/* The vapour film, drawn ten times as thick: the drop rides on it. */}
          <rect x={x - r * 0.8} y={top - film} width={r * 1.6} height={Math.max(1, film)} fill={STEAM} opacity={0.8} />
          <circle cx={x} cy={top - film - r} r={r} fill={WATER} stroke={WATER_LINE} strokeWidth={1.5} />
          <ellipse
            cx={x - r * 0.35}
            cy={top - film - r * 1.4}
            rx={r * 0.22}
            ry={r * 0.12}
            fill="#ffffff"
            opacity={0.6}
          />
          {wisps.map((k) => (
            <path
              key={k}
              d={`M ${x + k * r * 0.5} ${top - film - 2 * r - 4} q 6 -10 0 -20 q -6 -10 0 -20`}
              fill="none"
              stroke={STEAM}
              strokeWidth={2}
              opacity={0.35 + 0.15 * Math.sin(2 * wobble + k)}
            />
          ))}
        </g>
      )}
      {!hanging && !gone && !floating && r > 0 && (
        <g>
          {/* The drop spread into a pool on the metal, boiling. */}
          <ellipse
            cx={mid}
            cy={top - Math.max(2, r * 0.15)}
            rx={SPREAD * r}
            ry={Math.max(2, r * 0.15)}
            fill={WATER}
            stroke={WATER_LINE}
          />
          {[-0.6, -0.2, 0.25, 0.55].map((k, i) => (
            <circle
              key={k}
              cx={mid + k * SPREAD * r}
              cy={top - Math.max(2, r * 0.15) + 1}
              r={1.5 + Math.abs(Math.sin(9 * wobble + i)) * 2}
              fill="#ffffff"
              opacity={0.7}
            />
          ))}
          {[-2, -1, 0, 1, 2].map((k) => (
            <path
              key={k}
              d={`M ${mid + k * SPREAD * r * 0.35} ${top - 2 * r * 0.15 - 4} q 8 -14 0 -28 q -8 -14 0 -28`}
              fill="none"
              stroke={STEAM}
              strokeWidth={2.5}
              opacity={0.5 + 0.2 * Math.sin(5 * wobble + k)}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
