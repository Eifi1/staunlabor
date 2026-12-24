/**
 * The drawings of the page `flamecolour`: `FlameView`, `EyeView`.
 *
 * Apart from `flamecolour-page.tsx` from the first line (the size limits): the page holds
 * the state and the play, `flamecolour-sections.tsx` the text below it, and this file the
 * drawings. Every light and colour drawn is the port's (`simulate/flamecolour.ts`); a single
 * wavelength's colour is the site's own way to the screen (`simulate/colour.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import { bare, behind, type FlameFigures, type Light, type Look } from "./simulate/flamecolour";
import { STAGE, VIEW_FRAME } from "./stage";

/** The flame's panel on the left, the two strips on the right, in the drawing's own units. */
const SCENE = { width: 420, height: 196, left: 128, right: 412, bare: 28, glass: 110, tall: 50 } as const;
const FROM_NM = 400;
const TO_NM = 780;
/** What is drawn where no light arrives, and the ink on it. */
const DARK = "rgb(10 10 16)";
const PALE = "rgb(225 228 236)";
const STEEL = "rgb(140 146 158)";
const PANE = "rgb(70 95 235)";
/** The narrowest a line is drawn, and the faintest. */
const THIN = 2;
const FAINT = 0.2;

const xOf = (nm: number) => SCENE.left + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (SCENE.right - SCENE.left);

/** One wavelength's colour, as bright as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}

/** How strongly a line is drawn beside the strongest: a fifth less for every tenth of its
 *  brightness, or all but the strongest would vanish. */
const inkOf = (part: number, most: number) => Math.min(1, Math.max(FAINT, 1 + 0.2 * Math.log10(part / most)));

/** A light taken apart: every wavelength at its place on the scale. */
function Strip({ light, y }: { light: Light; y: number }) {
  const shown = light.filter(([, part]) => part > 0);
  const most = Math.max(...shown.map(([, part]) => part));
  return (
    <>
      {shown.map(([nm, part]) => (
        <rect
          key={nm}
          x={xOf(nm) - THIN / 2}
          y={y}
          width={THIN}
          height={SCENE.tall}
          fill={spectral(nm)}
          fillOpacity={inkOf(part, most)}
        />
      ))}
    </>
  );
}

const FLAME = "M50,152 C30,116 48,74 61,26 C74,74 92,116 72,152 Z";

/** The burner and its flame; with a glass, the right half is seen through it. */
function Flame({ look, shown }: { look: Look; shown: FlameFigures }) {
  return (
    <g>
      <rect x={8} y={8} width={106} height={180} rx={6} fill={DARK} />
      <path d={FLAME} fill={css(shown.colour)} />
      <rect x={53} y={152} width={16} height={28} fill={STEEL} />
      <rect x={38} y={178} width={46} height={6} rx={2} fill={STEEL} />
      {look.panes > 0 && (
        <>
          <rect x={61} y={18} width={46} height={126} fill={DARK} />
          <path d={FLAME} fill={css(shown.colour_behind)} clipPath="url(#flamecolour-glass)" />
          <rect x={61} y={18} width={46} height={126} fill={PANE} fillOpacity={0.18} stroke={PALE} strokeWidth={1.5} />
        </>
      )}
    </g>
  );
}

/** The scale under both strips. */
function Scale() {
  const { t } = useTranslation();
  const y = SCENE.glass + SCENE.tall;
  return (
    <>
      {[400, 500, 600, 700, 780].map((nm) => (
        <g key={nm}>
          <line x1={xOf(nm)} y1={y} x2={xOf(nm)} y2={y + 4} stroke="currentColor" />
          <text
            x={xOf(nm)}
            y={y + 16}
            fontSize={11}
            textAnchor={nm === TO_NM ? "end" : "middle"}
            className="fill-current"
          >
            {nm === TO_NM ? `780 ${t("experiments.flamecolour.play.nm")}` : nm}
          </text>
        </g>
      ))}
    </>
  );
}

/**
 * The flame on the left, its right half behind the blue glass if there is one; on the right
 * the same light taken apart by wavelength, above without the glass, below behind it.
 */
export function FlameView({ look, shown }: { look: Look; shown: FlameFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.flamecolour.play.${key}`, o);
  const light = bare(look);
  const { width, height, left, right, tall } = SCENE;
  const wide = right - left;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.flamecolour.view_flame")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="flamecolour-glass">
          <rect x={61} y={18} width={46} height={126} />
        </clipPath>
      </defs>
      <Flame look={look} shown={shown} />
      <text x={left} y={SCENE.bare - 8} fontSize={12} className="fill-current">
        {p("bare_strip")}
      </text>
      <rect x={left} y={SCENE.bare} width={wide} height={tall} fill={DARK} />
      <Strip light={light} y={SCENE.bare} />
      <text x={left} y={SCENE.glass - 8} fontSize={12} className="fill-current">
        {p("glass_strip", { n: String(look.panes) })}
      </text>
      <rect x={left} y={SCENE.glass} width={wide} height={tall} fill={DARK} />
      {look.panes > 0 ? (
        <Strip light={behind(light, look.panes)} y={SCENE.glass} />
      ) : (
        <text x={left + wide / 2} y={SCENE.glass + tall / 2 + 4} fontSize={12} textAnchor="middle" fill={PALE}>
          {p("no_glass")}
        </text>
      )}
      <Scale />
    </svg>
  );
}

/** The eye's curve in its own units. */
const EYE = { width: 340, height: 196, left: 40, right: 328, top: 34, base: 160 } as const;
const CURVE_NM = Array.from({ length: 77 }, (_, k) => FROM_NM + 5 * k);
/** The three atoms' strongest lines and where each one's name stands. */
const MARKED = [
  { metal: "sodium", nm: 588.995, dx: 8, dy: -8, anchor: "start" },
  { metal: "lithium", nm: 670.776, dx: 2, dy: -22, anchor: "start" },
  { metal: "potassium", nm: 766.49, dx: 9, dy: -8, anchor: "end" },
] as const;

/**
 * How well the eye sees each wavelength, the best as 1, with the strongest lines of sodium,
 * lithium and potassium: high up, near the foot, and on the ground.
 */
export function EyeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, left, right, top, base } = EYE;
  const x = (nm: number) => left + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (right - left);
  const y = (share: number) => base - share * (base - top);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.flamecolour.view_eye")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={left - 6} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(share, 1, locale)}
        </text>
      ))}
      {[400, 500, 600, 700].map((nm) => (
        <text key={nm} x={x(nm)} y={base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {nm}
        </text>
      ))}
      <text x={right} y={base + 30} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.flamecolour.eye.across")}
      </text>
      <polyline
        points={CURVE_NM.map((nm) => `${x(nm).toFixed(1)},${y(matching(nm)[1]).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {MARKED.map(({ metal, nm, dx, dy, anchor }) => {
        const at = y(matching(nm)[1]);
        return (
          <g key={metal}>
            <circle cx={x(nm)} cy={at} r={5} fill={spectral(nm)} stroke="currentColor" />
            <text x={x(nm) + dx} y={at + dy} fontSize={11.5} textAnchor={anchor} className="fill-current">
              {t(`experiments.flamecolour.metals.${metal}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
