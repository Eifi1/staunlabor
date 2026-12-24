/**
 * The drawings of the two microscopes' page: `ScenesView`, `SizesView`, `OpeningView`.
 *
 * Apart from `electronmicroscope-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `electronmicroscope-sections.tsx` the text below it, and this
 * file the drawings. Every blur and every curve is the port's (`simulate/electronmicroscope.ts`); the
 * things themselves are drawn by hand, to the size the port has for them.
 */

import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  OPENING_MRAD,
  SPECIMENS,
  bestMrad,
  bestNm,
  errorNm,
  isSpecimen,
  spreadNm,
  type Look,
  type LookFigures,
  type SpecimenKey,
} from "./simulate/electronmicroscope";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two round pictures in the drawing's units; `reach` is how far a thing is drawn past the rim, so
 *  that a wide smear finds nothing missing there. */
const SCENE = { width: 360, height: 216, r: 80, y: 106, middles: [92, 268], reach: 150 } as const;
/** The widest smear drawn: from here on nothing of a thing is left but an even grey. */
const WIDEST = 60;
/** The scale bar of each field, nm. */
const BARS: Record<SpecimenKey, number> = {
  hair: 50_000,
  blood: 5_000,
  bacterium: 1_000,
  flu: 50,
  mosaic: 50,
  dna: 2,
  atoms: 0.2,
};

/** The drawing's units a nanometre takes in this thing's field. */
const unitsPerNm = (key: SpecimenKey) => (2 * SCENE.r) / SPECIMENS[key].field_nm;
/** Whole numbers from `-count` to `count`. */
const around = (count: number) => Array.from({ length: 2 * count + 1 }, (_, i) => i - count);

/** A hair from the side with the scales of its skin. */
function Hair() {
  const half = (SPECIMENS.hair.size_nm * unitsPerNm("hair")) / 2;
  return (
    <g>
      <rect
        x={-half}
        y={-SCENE.reach}
        width={2 * half}
        height={2 * SCENE.reach}
        fill="currentColor"
        fillOpacity={0.45}
      />
      {around(9).map((k) => (
        <path
          key={k}
          d={`M${-half},${16 * k} q${half / 2},${k % 2 ? 9 : 4} ${half},2 t${half},${k % 2 ? 3 : -3}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
        />
      ))}
    </g>
  );
}

/** Red blood cells, flat discs with a hollow. */
function Blood() {
  const r = (SPECIMENS.blood.size_nm * unitsPerNm("blood")) / 2;
  const cells = [
    [-4, 4],
    [70, -40],
    [-74, -48],
    [62, 62],
    [-66, 66],
  ];
  return cells.map(([x, y]) => (
    <g key={x}>
      <circle cx={x} cy={y} r={r} fill="currentColor" fillOpacity={0.55} stroke="currentColor" />
      <circle cx={x} cy={y} r={0.45 * r} fill="var(--bg-surface-2)" fillOpacity={0.6} />
    </g>
  ));
}

/** A rod-shaped bacterium, a quarter as thick as long, with grains inside. */
function Bacterium() {
  const long = SPECIMENS.bacterium.size_nm * unitsPerNm("bacterium");
  const thick = long / 4;
  return (
    <g transform="rotate(-28)">
      <rect
        x={-long / 2}
        y={-thick / 2}
        width={long}
        height={thick}
        rx={thick / 2}
        fill="currentColor"
        fillOpacity={0.45}
        stroke="currentColor"
        strokeWidth={1.6}
      />
      {around(5).map((k) => (
        <circle key={k} cx={6 * k} cy={3 * Math.sin(2.4 * k)} r={1.6} fill="currentColor" />
      ))}
    </g>
  );
}

/** A flu virus: a ball with its spikes, the whole as wide as the port has it. */
function Flu() {
  const r = (SPECIMENS.flu.size_nm * unitsPerNm("flu")) / 2;
  const ball = 0.8 * r;
  return (
    <g>
      <circle r={ball} fill="currentColor" fillOpacity={0.45} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 26 }, (_, i) => (
        <g key={i} transform={`rotate(${(360 / 26) * i})`}>
          <line x1={ball} x2={r - 2} stroke="currentColor" strokeWidth={1.4} />
          <circle cx={r - 2} r={2} fill="currentColor" />
        </g>
      ))}
      {around(3).map((k) => (
        <rect
          key={k}
          x={6 * k - 2}
          y={-14 + 3 * Math.abs(k)}
          width={4}
          height={28 - 6 * Math.abs(k)}
          fill="currentColor"
          fillOpacity={0.6}
        />
      ))}
    </g>
  );
}

/** Rods of the tobacco mosaic virus, each with its narrow channel. */
function Mosaic() {
  const thick = SPECIMENS.mosaic.size_nm * unitsPerNm("mosaic");
  return [
    [-52, 24],
    [-8, 21],
    [44, 32],
  ].map(([x, turn]) => (
    <g key={x} transform={`translate(${x} 0) rotate(${turn})`}>
      <rect
        x={-thick / 2}
        y={-SCENE.reach}
        width={thick}
        height={2 * SCENE.reach}
        fill="currentColor"
        fillOpacity={0.5}
        stroke="currentColor"
      />
      <line y1={-SCENE.reach} y2={SCENE.reach} stroke="var(--bg-surface-2)" strokeWidth={0.2 * thick} />
    </g>
  ));
}

/** One turn of the double helix, nm. */
const TURN_NM = 3.4;

/** The double helix from the side: two strands and the rungs between them. */
function Dna() {
  const r = (SPECIMENS.dna.size_nm * unitsPerNm("dna")) / 2;
  const turn = TURN_NM * unitsPerNm("dna");
  const strand = (y: number, side: number) => side * r * Math.cos((2 * Math.PI * y) / turn);
  const heights = around(50).map((k) => 3 * k);
  return (
    <g transform="rotate(18)" stroke="currentColor" fill="none">
      {around(21).map((k) => (
        <line key={k} x1={strand(7 * k, -1)} x2={strand(7 * k, 1)} y1={7 * k} y2={7 * k} strokeWidth={1.4} />
      ))}
      {[-1, 1].map((side) => (
        <path key={side} d={`M${heights.map((y) => `${strand(y, side)},${y}`).join(" L")}`} strokeWidth={4} />
      ))}
    </g>
  );
}

/** Graphene from above: atoms at the corners of a honeycomb, as far apart as the port has it. */
const LATTICE = (() => {
  const bond = SPECIMENS.atoms.size_nm * unitsPerNm("atoms");
  const wide = Math.sqrt(3) * bond;
  return around(5).flatMap((row) =>
    around(5).flatMap((k) => {
      const x = (k + (row % 2 === 0 ? 0 : 0.5)) * wide;
      const y = 1.5 * bond * row;
      return [
        { x, y: y - bond / 2 },
        { x, y: y + bond / 2 },
      ];
    }),
  );
})();

function Atoms() {
  return LATTICE.map(({ x, y }) => <circle key={`${x} ${y}`} cx={x} cy={y} r={7} fill="currentColor" />);
}

const THINGS: Record<SpecimenKey, () => ReactNode> = {
  hair: Hair,
  blood: Blood,
  bacterium: Bacterium,
  flu: Flu,
  mosaic: Mosaic,
  dna: Dna,
  atoms: Atoms,
};

/** A length in the unit it is said in: µm from a thousand nanometres on. */
function useLength() {
  const locale = useLocale();
  return (nm: number, digits = 0) =>
    nm >= 1000 ? `${formatNumber(nm / 1000, digits, locale)} µm` : `${formatNumber(nm, digits, locale)} nm`;
}

/** The same thing twice: as the light microscope draws it and as the electrons do. */
export function ScenesView({ look, shown }: { look: Look; shown: LookFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const length = useLength();
  const id = useId();
  const Thing = THINGS[look.specimen];
  const units = unitsPerNm(look.specimen);
  const bar = BARS[look.specimen];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.electronmicroscope.view_scenes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={`${id}rim`}>
          <circle r={SCENE.r} />
        </clipPath>
      </defs>
      {(["light", "electrons"] as const).map((by, i) => (
        <g key={by} transform={`translate(${SCENE.middles[i]} ${SCENE.y})`}>
          <filter
            id={`${id}${by}`}
            filterUnits="userSpaceOnUse"
            x={-SCENE.reach}
            y={-SCENE.reach}
            width={2 * SCENE.reach}
            height={2 * SCENE.reach}
          >
            <feGaussianBlur stdDeviation={Math.min(WIDEST, shown[by].smear_nm * units).toFixed(3)} />
          </filter>
          <text y={-SCENE.r - 9} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
            {t(`experiments.electronmicroscope.by.${by}`)}
          </text>
          <g clipPath={`url(#${id}rim)`}>
            <g filter={`url(#${id}${by})`} data-testid={`drawn-${by}`}>
              <Thing />
            </g>
          </g>
          <circle r={SCENE.r} fill="none" stroke={hue(i)} strokeWidth={2.5} />
        </g>
      ))}
      <path d={`M12,198 v8 M12,202 h${bar * units} M${12 + bar * units},198 v8`} fill="none" stroke="currentColor" />
      <text x={20 + bar * units} y={206} fontSize={12} className="fill-current">
        {length(bar, bar < 1 ? 1 : 0)}
      </text>
      <text x={348} y={206} fontSize={12} textAnchor="end" className="fill-current">
        {t(`experiments.electronmicroscope.things.${look.specimen}`)}
      </text>
    </svg>
  );
}

/** The row of sizes in its own units, seven rows over ten to the -2 to 5 nanometres. */
const ROWS = { width: 360, names: 118, left: 126, right: 330, top: 26, each: 19, least: -2, most: 5 } as const;
const ROWS_BASE = ROWS.top + ROWS.each * Object.keys(SPECIMENS).length;
const sizeX = (nm: number) =>
  ROWS.left + ((Math.log10(nm) - ROWS.least) / (ROWS.most - ROWS.least)) * (ROWS.right - ROWS.left);

/** The seven things by size, and how far down light and electrons reach. */
export function SizesView({ look, shown }: { look: Look; shown: LookFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const length = useLength();
  const limits = [shown.light.detail_nm, shown.electrons.detail_nm];
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS_BASE + 24}`}
      role="img"
      aria-label={t("experiments.electronmicroscope.view_sizes")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Object.keys(SPECIMENS)
        .filter(isSpecimen)
        .map((key, i) => {
          const y = ROWS.top + (i + 0.5) * ROWS.each;
          const size = SPECIMENS[key].size_nm;
          const by = limits.findIndex((detail) => size >= detail);
          const now = key === look.specimen;
          return (
            <g key={key}>
              <text
                x={ROWS.names}
                y={y + 4}
                fontSize={11}
                fontWeight={now ? 700 : 400}
                textAnchor="end"
                className="fill-current"
              >
                {t(`experiments.electronmicroscope.things.${key}`)}
              </text>
              <line x1={ROWS.left} x2={ROWS.right} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.2} />
              <circle
                cx={sizeX(size)}
                cy={y}
                r={now ? 6 : 4.5}
                fill={by < 0 ? "var(--bg-surface-2)" : hue(by)}
                stroke="currentColor"
                strokeWidth={now ? 2 : 1}
                data-by={by < 0 ? "none" : by === 0 ? "light" : "electrons"}
              />
            </g>
          );
        })}
      {limits.map((detail, i) => (
        <g key={i}>
          <line
            x1={sizeX(detail)}
            x2={sizeX(detail)}
            y1={ROWS.top - 6}
            y2={ROWS_BASE}
            stroke={hue(i)}
            strokeWidth={2}
            strokeDasharray="5 3"
          />
          <text x={sizeX(detail)} y={14} fontSize={11} textAnchor={i === 0 ? "start" : "end"} className="fill-current">
            {t(`experiments.electronmicroscope.by.${i === 0 ? "light" : "electrons"}`)}
          </text>
        </g>
      ))}
      <path d={`M${ROWS.left},${ROWS_BASE} H${ROWS.right}`} fill="none" stroke="currentColor" />
      {[0.1, 10, 1000, 100_000].map((nm) => (
        <g key={nm}>
          <line x1={sizeX(nm)} x2={sizeX(nm)} y1={ROWS_BASE} y2={ROWS_BASE + 4} stroke="currentColor" />
          <text x={sizeX(nm)} y={ROWS_BASE + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {length(nm, nm < 1 ? 1 : 0)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart of the opening: both axes logarithmic, the finest detail from 0.03 to 10 nm. */
const CHART = { width: 360, height: 236, left: 44, right: 344, top: 26, bottom: 190, least: 0.03, most: 10 } as const;
const openingX = (mrad: number) =>
  CHART.left + (Math.log10(mrad) / Math.log10(OPENING_MRAD[1])) * (CHART.right - CHART.left);
const detailY = (nm: number) =>
  CHART.bottom - (Math.log(nm / CHART.least) / Math.log(CHART.most / CHART.least)) * (CHART.bottom - CHART.top);
/** The voltage the chart is drawn for, kV: the page's start. */
const CHART_KV = 100;

/** How the two discs of the electron lens change as it is opened, for both lenses, and where they meet. */
export function OpeningView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const length = useLength();
  const id = useId();
  const c = (key: string) => t(`experiments.electronmicroscope.chart.${key}`);
  // On two logarithmic axes each disc is a straight line, so its two ends draw it.
  const line = (of: (mrad: number) => number) =>
    `M${OPENING_MRAD.map((mrad) => `${openingX(mrad)},${detailY(of(mrad))}`).join(" L")}`;
  const best = (["round", "corrected"] as const).map((lens) => ({
    lens,
    x: openingX(bestMrad(CHART_KV, lens)),
    y: detailY(bestNm(CHART_KV, lens)),
    nm: bestNm(CHART_KV, lens),
  }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.electronmicroscope.view_opening")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={id}>
        <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.bottom - CHART.top} />
      </clipPath>
      <g clipPath={`url(#${id})`} fill="none" strokeWidth={2.4}>
        <path d={line((mrad) => spreadNm(CHART_KV, mrad))} stroke={hue(1)} />
        <path d={line((mrad) => errorNm("round", mrad))} stroke={hue(2)} />
        <path d={line((mrad) => errorNm("corrected", mrad))} stroke={hue(2)} strokeDasharray="6 4" />
      </g>
      {best.map(({ lens, x, y, nm }) => (
        <g key={lens}>
          <circle cx={x} cy={y} r={4.5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
          <text x={x - 20} y={y - 22} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
            {length(nm, 2)}
          </text>
        </g>
      ))}
      <text x={78} y={62} fontSize={11} className="fill-current">
        {c("wave")}
      </text>
      <text x={CHART.right - 2} y={20} fontSize={11} textAnchor="end" className="fill-current">
        {c("round")}
      </text>
      <text x={274} y={184} fontSize={11} textAnchor="end" className="fill-current">
        {c("corrected")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.bottom} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={6} y={14} fontSize={11} className="fill-current">
        nm
      </text>
      {[0.1, 1, 10].map((nm) => (
        <g key={nm}>
          <line x1={CHART.left - 4} x2={CHART.left} y1={detailY(nm)} y2={detailY(nm)} stroke="currentColor" />
          <text x={CHART.left - 7} y={detailY(nm) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(nm, nm < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {[1, 2, 5, 10, 20, 40].map((mrad) => (
        <g key={mrad}>
          <line x1={openingX(mrad)} x2={openingX(mrad)} y1={CHART.bottom} y2={CHART.bottom + 4} stroke="currentColor" />
          <text x={openingX(mrad)} y={CHART.bottom + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {mrad}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.bottom + 36} fontSize={11} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}
