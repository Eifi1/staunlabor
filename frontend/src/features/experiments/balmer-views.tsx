/**
 * The drawings of the page `balmer`: `SpectrumView`, `LadderView`, `TrickView`.
 *
 * Apart from `balmer-page.tsx` from the first line (the size limits): the page holds
 * the state and the play, `balmer-sections.tsx` the text below it, and this file the
 * drawings. Every place and number drawn is the port's (`simulate/balmer.ts`); the
 * colours are the site's own way from a wavelength to the screen (`simulate/colour.ts`),
 * close to what the eye sees and not exact.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ELEMENTS,
  LAMPS,
  RED_NM,
  VIOLET_NM,
  levelEv,
  lightLines,
  near,
  photonEv,
  relative,
  type Element,
  type Line,
  type LinesFigures,
  type Look,
} from "./simulate/balmer";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import { STAGE, VIEW_FRAME } from "./stage";

/** The spectra in their own units: the column of names, the strips, the light's strip and the card's rows. */
const SPECTRA = {
  width: 420,
  height: 246,
  left: 88,
  right: 410,
  top: 20,
  tall: 48,
  card: 92,
  row: 31,
  low: 19,
} as const;
/** What a strip shows where no light arrives. */
const DARK = "rgb(10 10 16)";
/** The glow of a hydrogen tube and of the sun, drawn, not computed. */
const HYDROGEN_GLOW = "rgb(255 120 205)";
const SUN_GLOW = "rgb(255 205 70)";
const MATCH_HUE = 2;
/** The narrowest a line is drawn. */
const THIN = 1.5;

const xOf = (nm: number) => SPECTRA.left + ((nm - VIOLET_NM) / (RED_NM - VIOLET_NM)) * (SPECTRA.right - SPECTRA.left);

/** One wavelength's colour, as bright as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}
const RAINBOW = Array.from({ length: 31 }, (_, k) => VIOLET_NM + 10 * k).map((nm) => ({ nm, colour: spectral(nm) }));

/** Bright lines on black, each as wide as the spectroscope blurs it and as strong as its element shows it. */
function Lines({ lines, y, tall, sharpNm }: { lines: readonly Line[]; y: number; tall: number; sharpNm: number }) {
  const wide = Math.max(THIN, xOf(VIOLET_NM + sharpNm) - SPECTRA.left);
  return (
    <>
      {lines.map(([nm, share]) => (
        <rect
          key={nm}
          x={xOf(nm) - wide / 2}
          y={y}
          width={wide}
          height={tall}
          fill={spectral(nm)}
          fillOpacity={0.45 + 0.55 * Math.sqrt(share)}
        />
      ))}
    </>
  );
}

/** What sends the light: a tube with its two ends, or the sun. */
function Source({ look }: { look: Look }) {
  const middle = SPECTRA.top + SPECTRA.tall / 2;
  if (look.light === "sun") return <circle cx={44} cy={middle} r={19} fill={SUN_GLOW} stroke="currentColor" />;
  const riddle = look.light === "riddle";
  return (
    <g>
      <rect
        x={18}
        y={middle - 7}
        width={52}
        height={14}
        rx={7}
        fill={riddle ? "none" : HYDROGEN_GLOW}
        stroke="currentColor"
      />
      <rect x={10} y={middle - 4} width={8} height={8} className="fill-current" />
      <rect x={70} y={middle - 4} width={8} height={8} className="fill-current" />
      {riddle && (
        <text x={44} y={middle + 4.5} fontSize={12} fontWeight={700} textAnchor="middle" className="fill-current">
          ?
        </text>
      )}
    </g>
  );
}

/** The light's own strip, its scale in nanometres and, above it, the place of hydrogen's jump. */
function LightStrip({ look, shown }: { look: Look; shown: LinesFigures }) {
  const { t } = useTranslation();
  const { left, right, top, tall } = SPECTRA;
  const sun = look.light === "sun";
  const lines = lightLines(look);
  const wide = Math.max(THIN, xOf(VIOLET_NM + look.sharp_nm) - left);
  const jump = look.light !== "riddle" && shown.band === "visible" ? xOf(shown.shown_nm) : null;
  return (
    <g>
      <rect x={left} y={top} width={right - left} height={tall} fill={sun ? "url(#balmer-rainbow)" : DARK} />
      {sun ? (
        lines.map(([nm]) => <rect key={nm} x={xOf(nm) - wide / 2} y={top} width={wide} height={tall} fill={DARK} />)
      ) : (
        <Lines lines={lines} y={top} tall={tall} sharpNm={look.sharp_nm} />
      )}
      {jump !== null && (
        <g className="fill-current">
          <path d={`M${jump - 4},${top - 7} L${jump + 4},${top - 7} L${jump},${top - 1} Z`} />
          <text x={jump} y={top - 9} fontSize={11} textAnchor="middle">
            {`${look.upper} → ${look.lower}`}
          </text>
        </g>
      )}
      {[400, 450, 500, 550, 600, 650, 700].map((nm) => (
        <g key={nm}>
          <line x1={xOf(nm)} y1={top + tall} x2={xOf(nm)} y2={top + tall + 4} stroke="currentColor" />
          <text
            x={xOf(nm)}
            y={top + tall + 14}
            fontSize={11}
            textAnchor={nm === 700 ? "end" : "middle"}
            className="fill-current"
          >
            {nm === 700 ? `700 ${t("experiments.balmer.play.nm")}` : nm}
          </text>
        </g>
      ))}
    </g>
  );
}

/** An element's row on the card: its name and its lines; once claimed, how many of them have
 *  one in the light, and a mark over each that has. */
function CardRow({
  element,
  y,
  look,
  shown,
  claimed,
}: {
  element: Element;
  y: number;
  look: Look;
  shown: LinesFigures;
  claimed: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, low } = SPECTRA;
  const light = lightLines(look);
  const hits = claimed ? LAMPS[element].filter(([nm]) => near(nm, light, look.sharp_nm)) : [];
  return (
    <g>
      <text x={8} y={y + 9} fontSize={12.5} fontWeight={claimed ? 700 : 400} className="fill-current">
        {t(`experiments.balmer.elements.${element}`)}
      </text>
      {claimed && (
        <text x={8} y={y + 21} fontSize={11} className="fill-current">
          {t("experiments.balmer.play.of", {
            there: String(shown.there[element]),
            all: String(LAMPS[element].length),
          })}
        </text>
      )}
      <rect
        x={left}
        y={y}
        width={right - left}
        height={low}
        fill={DARK}
        stroke={claimed ? hue(MATCH_HUE) : "none"}
        strokeWidth={1.5}
      />
      <Lines lines={relative(element)} y={y} tall={low} sharpNm={look.sharp_nm} />
      {hits.map(([nm]) => (
        <path
          key={nm}
          d={`M${xOf(nm) - 3.5},${y - 7} L${xOf(nm) + 3.5},${y - 7} L${xOf(nm)},${y - 1.5} Z`}
          fill={hue(MATCH_HUE)}
        />
      ))}
    </g>
  );
}

/**
 * The light through the prism, and the card to compare it with: on top the light's
 * strip from 400 to 700 nm, bright lines on black or the sun's band with dark ones,
 * and under it, on the same scale, the lines of the five elements. A claimed
 * element's row is framed, and a mark stands over each of its lines that has one in
 * the light.
 */
export function SpectrumView({ look, shown, claims }: { look: Look; shown: LinesFigures; claims: readonly Element[] }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SPECTRA.width} ${SPECTRA.height}`}
      role="img"
      aria-label={t("experiments.balmer.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id="balmer-rainbow">
          {RAINBOW.map(({ nm, colour }) => (
            <stop key={nm} offset={(nm - VIOLET_NM) / (RED_NM - VIOLET_NM)} stopColor={colour} />
          ))}
        </linearGradient>
      </defs>
      <Source look={look} />
      <LightStrip look={look} shown={shown} />
      {ELEMENTS.map((element, k) => (
        <CardRow
          key={element}
          element={element}
          y={SPECTRA.card + k * SPECTRA.row}
          look={look}
          shown={shown}
          claimed={claims.includes(element)}
        />
      ))}
    </svg>
  );
}

/** The ladder in its own units: the steps from `left` to `right`, 14 eV high. */
const LADDER = { width: 340, height: 220, left: 104, right: 236, top: 24, tall: 180, ev: 14 } as const;
/** The steps drawn, and the last that has its name written. */
const DRAWN = 12;
const NAMED = 3;

const stepY = (ev: number) => LADDER.top + (-ev / LADDER.ev) * LADDER.tall;

/** The light that leaves: a wave from the arrow to the right, its length and its energy written beside it. */
function Photon({ shown, y, colour }: { shown: LinesFigures; y: number; colour: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const from = LADDER.right + 8;
  const points = Array.from({ length: 49 }, (_, k) => `${from + k * 1.7},${(y + 5 * Math.sin(k * 0.8)).toFixed(1)}`);
  return (
    <g>
      <polyline points={points.join(" ")} fill="none" stroke={colour} strokeWidth={2.5} />
      <text x={from} y={y + 22} fontSize={11.5} fontWeight={700} className="fill-current">
        {`${formatNumber(shown.shown_nm, 1, locale)} nm`}
      </text>
      <text x={from} y={y + 36} fontSize={10.5} className="fill-current">
        {`${formatNumber(shown.photon_ev, 2, locale)} eV`}
      </text>
      <text x={from} y={y + 50} fontSize={10.5} className="fill-current">
        {t(`experiments.balmer.play.${shown.band}`)}
      </text>
    </g>
  );
}

/**
 * Hydrogen's steps, drawn to scale by their energy: the lowest far below, the higher
 * ones crowding under the edge where the electron is free. The chosen jump is the
 * thick arrow, in the colour of its light if the eye can see it; beside it, thin, the
 * other jumps down to the same step.
 */
export function LadderView({ look, shown }: { look: Look; shown: LinesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, width, height } = LADDER;
  const steps = Array.from({ length: DRAWN }, (_, k) => k + 1);
  if (look.upper > DRAWN) steps.push(look.upper);
  const down = steps.filter((n) => n > look.lower);
  const end = stepY(shown.lower_ev);
  const at = (n: number) => left + 14 + (down.indexOf(n) / Math.max(1, down.length - 1)) * (right - left - 28);
  const colour = shown.band === "visible" ? spectral(shown.shown_nm) : "currentColor";
  const x = at(look.upper);
  const start = stepY(levelEv(look.upper));
  // The arrow's point ends on the step; a jump shorter than its head is a head alone.
  const neck = Math.max(start, end - 7);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.balmer.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={stepY(0)} x2={right} y2={stepY(0)} stroke="currentColor" strokeDasharray="4 3" />
      <text x={left} y={stepY(0) - 7} fontSize={10.5} className="fill-current">
        {t("experiments.balmer.play.free")}
      </text>
      {steps.map((n) => {
        const y = stepY(levelEv(n));
        const mine = n === look.upper || n === look.lower;
        return (
          <g key={n}>
            <line x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeWidth={mine ? 2 : 0.8} />
            {n <= NAMED && (
              <text x={left - 6} y={y + 4} fontSize={10.5} textAnchor="end" className="fill-current">
                {`${n}:  ${formatNumber(levelEv(n), 2, locale)} eV`}
              </text>
            )}
          </g>
        );
      })}
      {down.map((n) => (
        <line
          key={n}
          x1={at(n)}
          y1={stepY(levelEv(n))}
          x2={at(n)}
          y2={end}
          stroke="currentColor"
          strokeOpacity={0.35}
        />
      ))}
      <line x1={x} y1={start} x2={x} y2={neck} stroke={colour} strokeWidth={4} />
      <path d={`M${x - 6},${end - 8} L${x + 6},${end - 8} L${x},${end} Z`} fill={colour} />
      <Photon shown={shown} y={Math.min((start + end) / 2, height - 60)} colour={colour} />
    </svg>
  );
}

/** The trick's chart in its own units: `1/m²` to the right, up to a little past a ninth; the energy up. */
const TRICK = {
  width: 340,
  height: 190,
  left: 46,
  right: 326,
  top: 18,
  base: 158,
  most: 0.125,
  low: 1.6,
  high: 3.6,
} as const;

/**
 * Balmer's find as a straight line: the energy of the light over `1/m²`, the four
 * measured lines as dots in their colours, and the line of the steps through them,
 * which meets the edge where the lines crowd together.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base, most, low, high, width, height } = TRICK;
  const x = (share: number) => left + (share / most) * (right - left);
  const y = (ev: number) => base - ((ev - low) / (high - low)) * (base - top);
  const end = -levelEv(2);
  const last = levelEv(1) * most + end;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.balmer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[2, 2.5, 3, 3.5].map((ev) => (
        <text key={ev} x={left - 5} y={y(ev) + 3.5} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(ev, 1, locale)}
        </text>
      ))}
      <line x1={x(0)} y1={y(end)} x2={x(most)} y2={y(last)} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={x(0)} cy={y(end)} r={4} fill="none" stroke="currentColor" />
      <text x={x(0) + 9} y={y(end) - 4} fontSize={11} className="fill-current">
        {`${formatNumber(end, 2, locale)} eV`}
      </text>
      {LAMPS.hydrogen.map(([nm], k) => {
        const m = 6 - k;
        const place = { x: x(1 / m ** 2), y: y(photonEv(nm, true)) };
        return (
          <g key={nm}>
            <circle cx={place.x} cy={place.y} r={5} fill={spectral(nm)} stroke="currentColor" />
            <text x={place.x - 6} y={place.y + 16} fontSize={11} textAnchor="end" className="fill-current">
              {`m = ${m}`}
            </text>
          </g>
        );
      })}
      <text x={right} y={height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.balmer.trick.across")}
      </text>
      <text x={4} y={11} fontSize={11} className="fill-current">
        {t("experiments.balmer.trick.up")}
      </text>
    </svg>
  );
}
