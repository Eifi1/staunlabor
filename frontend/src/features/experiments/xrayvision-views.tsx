/**
 * The drawings of why bones show in an X-ray: `FilmView` (the film with its counted rays), `AtomsView` (which atoms of the bone stop
 * them) and `TrickView` (what is missing behind the two bones, by energy).
 *
 * The page (`xrayvision-page.tsx`) holds the state and the play, `xrayvision-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/xrayvision.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COLS,
  ENERGIES_KEV,
  MIDDLES,
  missing,
  picture,
  ROWS,
  type Setup,
  type XrayvisionFigures,
} from "./simulate/xrayvision";
import { STAGE, VIEW_FRAME } from "./stage";

const BONE_HUE = 0;
const SWAPPED_HUE = 1;

/** A share in per cent, never rounded up to all of it. */
export function percent(share: number, locale: string): string {
  if (share > 0.999) return `>${formatNumber(99.9, 1, locale)}`;
  return formatNumber(100 * share, share > 0.99 ? 1 : 0, locale);
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    w: (key: string, o?: Record<string, string>) => t(`experiments.xrayvision.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    share: (value: number) => percent(value, locale),
  };
}

/** The film in its own units: a pixel's side and the film's upper left corner. */
const FILM = { width: 330, height: 226, side: 6.5, left: 9, top: 22 };
const FOOT = FILM.top + ROWS * FILM.side;
/** How dark the flesh stands: the exposure is set so that it is always the same. */
const FLESH_DARK = 0.72;
/** The greys told apart. */
const SHADES = 24;

/** The pixels by their shade, each shade one path: 0 is the unexposed film, white, and `SHADES` black. */
function shadesOf(counts: readonly number[], beside: number): Map<number, string> {
  const paths = new Map<number, string>();
  // With less than one ray a pixel the film is not brightened any more: single rays stay single dots.
  const exposure = FLESH_DARK / Math.max(1, beside);
  counts.forEach((count, i) => {
    const shade = Math.round(SHADES * Math.min(1, exposure * count));
    const x = FILM.left + (i % COLS) * FILM.side;
    const y = FILM.top + Math.floor(i / COLS) * FILM.side;
    paths.set(shade, `${paths.get(shade) ?? ""}M${x},${y}h${FILM.side}v${FILM.side}h-${FILM.side}z`);
  });
  return paths;
}

/** The film from above: open air black at both edges, the flesh dark, the bone and its double without calcium lighter, by as many rays as
 *  each pixel counted. */
export function FilmView({ setup, shown }: { setup: Setup; shown: XrayvisionFigures }) {
  const { w, share } = useWords();
  const shades = useMemo(() => shadesOf(picture(setup, shown), shown.beside), [setup, shown]);
  const bars = [
    { key: "bone", at: MIDDLES[0], lost: shown.missing },
    { key: "swapped", at: MIDDLES[1], lost: shown.missing_swapped },
  ];
  return (
    <svg
      viewBox={`0 0 ${FILM.width} ${FILM.height}`}
      role="img"
      aria-label={w("view_film")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g shapeRendering="crispEdges">
        {[...shades].map(([shade, d]) => {
          const level = Math.round(255 * (1 - shade / SHADES));
          return <path key={shade} d={d} fill={`rgb(${level},${level},${level})`} />;
        })}
      </g>
      <rect
        x={FILM.left}
        y={FILM.top}
        width={COLS * FILM.side}
        height={ROWS * FILM.side}
        fill="none"
        stroke="currentColor"
      />
      {bars.map(({ key, at, lost }) => {
        const x = FILM.left + (at + 0.5) * FILM.side;
        return (
          <g key={key} fontSize={12} textAnchor="middle" className="fill-current">
            <text x={x} y={FILM.top - 7} fontWeight={600}>
              {w(`film.${key}`)}
            </text>
            <text x={x} y={FOOT + 15}>
              {w("film.fewer", { share: share(lost) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The atoms' chart in its own units: where the bars begin, their length for the whole, the first row and a row's height. */
const ATOMS = { width: 330, height: 190, from: 92, whole: 190, first: 46, row: 36 };

/** The bone's elements, each with its share of the weight and its share of the rays stopped. */
export function AtomsView({ shown }: { shown: XrayvisionFigures }) {
  const { w, n } = useWords();
  const hue = useChartHue();
  const kinds = [
    { key: "weight", fill: "currentColor", opacity: 0.35 },
    { key: "stopped", fill: hue(BONE_HUE), opacity: 1 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${ATOMS.width} ${ATOMS.height}`}
      role="img"
      aria-label={w("view_atoms")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {kinds.map(({ key, fill, opacity }, k) => (
        <g key={key}>
          <rect x={8} y={5 + 17 * k} width={12} height={10} fill={fill} fillOpacity={opacity} />
          <text x={26} y={14 + 17 * k} fontSize={11.5} className="fill-current">
            {w(`atoms.${key}`)}
          </text>
        </g>
      ))}
      {shown.parts.map((part, i) => {
        const y = ATOMS.first + i * ATOMS.row;
        return (
          <g key={part.name}>
            <text x={ATOMS.from - 6} y={y + 17} fontSize={12} textAnchor="end" className="fill-current">
              {w(`atoms.${part.name}`)}
            </text>
            {kinds.map(({ key, fill, opacity }, k) => (
              <g key={key}>
                <rect
                  x={ATOMS.from}
                  y={y + 14 * k}
                  width={ATOMS.whole * part[key]}
                  height={12}
                  fill={fill}
                  fillOpacity={opacity}
                />
                <text
                  x={ATOMS.from + ATOMS.whole * part[key] + 5}
                  y={y + 10 + 14 * k}
                  fontSize={11}
                  className="fill-current"
                >
                  {w("percent", { share: n(100 * part[key], 0) })}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's chart in its own units. */
const CHART = { width: 330, height: 226, left: 40, right: 318, top: 48, base: 186 };
const TICKS_KEV = [20, 40, 60, 80, 100, 120, 140];
const TICKS_SHARE = [0, 0.25, 0.5, 0.75, 1];

/** The share missing behind the bone and behind the one without calcium, over the rays' energy; between them calcium's part. */
export function TrickView() {
  const { w, n } = useWords();
  const hue = useChartHue();
  const [low, high] = ENERGIES_KEV;
  const x = (kev: number) => CHART.left + ((kev - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const [bone, swapped] = useMemo(() => {
    const runs = Array.from({ length: high - low + 1 }, (_, i) => missing(low + i));
    return [runs.map((run) => run[0]), runs.map((run) => run[1])];
  }, [low, high]);
  const points = (run: readonly number[]) => run.map((share, i) => `${x(low + i).toFixed(1)},${y(share).toFixed(1)}`);
  const lines = [
    { key: "bone", run: bone, colour: hue(BONE_HUE), dash: undefined },
    { key: "swapped", run: swapped, colour: hue(SWAPPED_HUE), dash: "6 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TICKS_SHARE.map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={y(share)}
            x2={CHART.right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={CHART.left - 5} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {w("percent", { share: n(100 * share, 0) })}
          </text>
        </g>
      ))}
      {TICKS_KEV.map((kev) => (
        <g key={kev}>
          <line x1={x(kev)} y1={CHART.base} x2={x(kev)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(kev)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {n(kev, 0)}
          </text>
        </g>
      ))}
      <polygon
        points={[...points(bone), ...points(swapped).reverse()].join(" ")}
        fill={hue(BONE_HUE)}
        fillOpacity={0.18}
      />
      {lines.map(({ key, run, colour, dash }, k) => (
        <g key={key}>
          <polyline points={points(run).join(" ")} fill="none" stroke={colour} strokeWidth={2} strokeDasharray={dash} />
          <line
            x1={8}
            y1={11 + 17 * k}
            x2={28}
            y2={11 + 17 * k}
            stroke={colour}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={34} y={15 + 17 * k} fontSize={11.5} className="fill-current">
            {w(`trick.${key}`)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {w("trick.axis")}
      </text>
    </svg>
  );
}
