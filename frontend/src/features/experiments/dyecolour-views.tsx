/**
 * The drawings of the page `dyecolour`: `SceneView`, `BoxView`, `ChainsView`, `CyaninesView`.
 *
 * Apart from `dyecolour-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `dyecolour-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/dyecolour.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  BONDS,
  boxEv,
  CYANINES,
  cyanineNm,
  GAP_EV,
  jumpEv,
  levelEv,
  OPEN_CHAINS,
  RINGED,
  through,
  wavelengthNm,
  type DyecolourFigures,
  type Setup,
} from "./simulate/dyecolour";
import { STAGE, VIEW_FRAME } from "./stage";

/** The box's, the gap's and the measured points' colours on the whole page. */
const BOX_HUE = 0;
const GAP_HUE = 2;
const MEASURED_HUE = 1;

type Point = readonly [number, number];

/** Light of one wavelength on the screen, at full strength. */
function lightColour(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}

const points = (at: readonly Point[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the molecule's middle, one bond's step along and up, a ring's radius. */
const SCENE = { width: 560, height: 306 };
const CHAIN = { x: SCENE.width / 2, y: 68, along: 17, up: 9, ring: 17 };
const GLASS = { left: 44, width: 74, top: 146, foot: 282 };
/** The two strips of light: from 380 to 700 nm, a stripe every 5. */
const STRIP = { left: 176, right: 530, from: 380, to: 700, height: 34, daylight: 146, rest: 218 };
const STRIPES = Array.from({ length: (STRIP.to - STRIP.from) / 5 }, (_, k) => STRIP.from + 5 * k);
const onStrip = (nm: number) => STRIP.left + ((nm - STRIP.from) / (STRIP.to - STRIP.from)) * (STRIP.right - STRIP.left);

/** A double bond's second line, beside the first and a little shorter. */
function second([ax, ay]: Point, [bx, by]: Point): string {
  const [dx, dy] = [bx - ax, by - ay];
  const long = Math.hypot(dx, dy);
  const [ox, oy] = [(-dy / long) * 4, (dx / long) * 4];
  const at = (part: number) => `${(ax + part * dx + ox).toFixed(1)},${(ay + part * dy + oy).toFixed(1)}`;
  return `M${at(0.14)}L${at(0.86)}`;
}

/** An end ring: six carbons, the first of them the one the chain hangs on, `side` -1 at the left and 1 at the right. */
function ringAt([x, y]: Point, side: -1 | 1): Point[] {
  return Array.from({ length: 6 }, (_, k): Point => {
    const turn = (k * Math.PI) / 3;
    return [x + side * CHAIN.ring * (1 - Math.cos(turn)), y - CHAIN.ring * Math.sin(turn)];
  });
}

/** The chain's carbons without the rings', in a zig-zag about the middle. */
function carbonsOf({ bonds, rings }: Setup): Point[] {
  const count = 2 * (bonds - rings);
  return Array.from({ length: count }, (_, k): Point => [
    CHAIN.x + (k - (count - 1) / 2) * CHAIN.along,
    CHAIN.y + (k % 2 ? -1 : 1) * CHAIN.up,
  ]);
}

/** The molecule's skeleton: every bond a line, every double bond a second one; the hydrogens and side groups left out. */
function Molecule({ setup }: { setup: Setup }) {
  const hue = useChartHue();
  const carbons = carbonsOf(setup);
  const first = carbons[0];
  const last = carbons[carbons.length - 1];
  const hooks: { from: Point; ring: Point[] }[] = [];
  if (setup.rings > 0) hooks.push({ from: last, ring: ringAt([last[0] + CHAIN.along, last[1] + 2 * CHAIN.up], 1) });
  if (setup.rings > 1) hooks.push({ from: first, ring: ringAt([first[0] - CHAIN.along, first[1] - 2 * CHAIN.up], -1) });
  const doubles = [
    ...carbons.flatMap((at, k) => (k % 2 === 0 ? [second(at, carbons[k + 1])] : [])),
    ...hooks.map(({ ring }) => second(ring[0], ring[1])),
  ];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="currentColor" strokeWidth={2}>
        <polyline points={points(carbons)} />
        {hooks.map(({ from, ring }) => (
          <path key={from[0]} d={`M${points([from])}L${points([...ring, ring[0]]).replaceAll(" ", "L")}`} />
        ))}
      </g>
      <path data-testid="double-bonds" d={doubles.join("")} stroke={hue(BOX_HUE)} strokeWidth={2.6} />
    </g>
  );
}

/** One strip of light: every stripe in its colour, as strong as `share` says of its wavelength. */
function Strip({ top, share, words }: { top: number; share: (nm: number) => number; words: string }) {
  const wide = (STRIP.right - STRIP.left) / STRIPES.length;
  return (
    <g>
      <rect x={STRIP.left} y={top} width={STRIP.right - STRIP.left} height={STRIP.height} fill="#101014" />
      {STRIPES.map((nm) => (
        <rect
          key={nm}
          x={onStrip(nm)}
          y={top}
          width={wide + 0.4}
          height={STRIP.height}
          fill={lightColour(nm + 2.5)}
          fillOpacity={share(nm + 2.5)}
        />
      ))}
      <text x={STRIP.right} y={top - 8} textAnchor="end">
        {words}
      </text>
    </g>
  );
}

/** Where the dye swallows most: a mark over the lower strip, or an arrow out of it into the ultraviolet. */
function PeakMark({ nm }: { nm: number }) {
  const locale = useLocale();
  const words = `${formatNumber(nm, 0, locale)} nm`;
  const y = STRIP.rest - 3;
  if (nm < STRIP.from) {
    return (
      <g>
        <path
          d={`M${STRIP.left - 6},${y - 9}h-26m7,-5l-7,5l7,5`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x={STRIP.left} y={y - 4}>
          {words}
        </text>
      </g>
    );
  }
  return (
    <g>
      <path d={`M${onStrip(nm)},${y}l-6,-10h12z`} />
      <text x={onStrip(nm) + 10} y={y - 1}>
        {words}
      </text>
    </g>
  );
}

/**
 * The molecule as a skeleton of bonds; under it a glass of the dye in the colour that daylight
 * has behind it, and daylight's colours before the glass and after, with the wavelength the dye
 * swallows most.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: DyecolourFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.dyecolour.scene.${key}`, o);
  const middle = GLASS.left + GLASS.width / 2;
  const right = GLASS.left + GLASS.width;
  const level = GLASS.top + 18;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dyecolour.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Molecule setup={setup} />
      <rect x={GLASS.left} y={level} width={GLASS.width} height={GLASS.foot - level} fill={css(shown.colour)} />
      <path
        d={`M${GLASS.left},${GLASS.top}V${GLASS.foot}H${right}V${GLASS.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <g fontSize={15} className="fill-current">
        <text x={CHAIN.x} y={24} textAnchor="middle">
          {s("chain", { bonds: formatNumber(setup.bonds, 0, locale) })}
        </text>
        <text x={middle} y={GLASS.top - 8} textAnchor="middle">
          {s(shown.name)}
        </text>
        <Strip top={STRIP.daylight} share={() => 1} words={s("daylight")} />
        <Strip top={STRIP.rest} share={(nm) => through(shown.jump_ev, shown.absorbance, nm)} words={s("rest")} />
        <PeakMark nm={shown.wavelength_nm} />
        {[400, 500, 600].map((nm) => (
          <g key={nm}>
            <line
              x1={onStrip(nm)}
              y1={STRIP.rest + STRIP.height}
              x2={onStrip(nm)}
              y2={STRIP.rest + STRIP.height + 5}
              stroke="currentColor"
            />
            <text x={onStrip(nm)} y={STRIP.rest + STRIP.height + 21} textAnchor="middle">
              {nm}
            </text>
          </g>
        ))}
        <text x={STRIP.right} y={STRIP.rest + STRIP.height + 21} textAnchor="end">
          700 nm
        </text>
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, left: 30, right: 310 };

/** The energies' drawing: naught at the foot, so many units an electronvolt, so many a nanometre of box. */
const LADDER = { foot: 176, perEv: 19, perNm: 38, middle: 120, bar: 226, wide: 22, highest: 8 };
const height = (ev: number) => LADDER.foot - ev * LADDER.perEv;

/** The jump as a bar: what the box asks and, on top, the gap. */
function JumpBar({ shown }: { shown: DyecolourFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const b = (key: string) => t(`experiments.dyecolour.box.${key}`);
  const ev = (value: number) => formatNumber(value, 2, locale);
  const parts = [
    { key: "box", from: 0, size: shown.box_ev, colour: hue(BOX_HUE) },
    { key: "gap", from: shown.box_ev, size: shown.gap_ev, colour: hue(GAP_HUE) },
  ];
  return (
    <g fontSize={9} className="fill-current">
      {parts.map(({ key, from, size, colour }) => (
        <g key={key}>
          <rect
            x={LADDER.bar}
            y={height(from + size)}
            width={LADDER.wide}
            height={size * LADDER.perEv}
            fill={colour}
            fillOpacity={0.75}
          />
          <text x={LADDER.bar + LADDER.wide + 5} y={height(from + size / 2) + 3}>
            {`${b(key)} ${ev(size)}`}
          </text>
        </g>
      ))}
      <text x={LADDER.bar + LADDER.wide / 2} y={height(shown.jump_ev) - 5} textAnchor="middle">
        {`${ev(shown.jump_ev)} eV`}
      </text>
    </g>
  );
}

/**
 * The chain as a box, as wide as it is long: the filled levels, the empty one above them, dashed,
 * and the jump between. At the right the whole jump as a bar: the box's part and the gap's.
 */
export function BoxView({ shown }: { shown: DyecolourFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // A chain with rings counts as a broken number of double bonds; levels come whole.
  const filled = Math.round(shown.effective);
  const half = (shown.length_nm / 2) * LADDER.perNm;
  const [left, right] = [LADDER.middle - half, LADDER.middle + half];
  const at = (k: number) => height(levelEv(k, shown.length_nm));
  const levels = Array.from({ length: filled }, (_, k) => `M${left},${at(k + 1).toFixed(2)}H${right}`).join("");
  return (
    <svg
      viewBox="0 0 320 200"
      role="img"
      aria-label={t("experiments.dyecolour.view_box")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={9} className="fill-current">
        <line x1={24} y1={height(LADDER.highest)} x2={24} y2={LADDER.foot} stroke="currentColor" />
        {[0, 2, 4, 6, 8].map((ev) => (
          <text key={ev} x={20} y={height(ev) + 3} textAnchor="end">
            {ev}
          </text>
        ))}
        <text x={4} y={11}>
          {t("experiments.dyecolour.box.axis")}
        </text>
        <text x={LADDER.middle} y={LADDER.foot + 14} textAnchor="middle">
          {`${formatNumber(shown.length_nm, 2, locale)} nm`}
        </text>
      </g>
      <path
        d={`M${left},${height(LADDER.highest)}V${LADDER.foot}H${right}V${height(LADDER.highest)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
      />
      <g stroke={hue(BOX_HUE)} fill="none">
        <path data-testid="filled-levels" d={levels} strokeWidth={1.8} />
        <path d={`M${left},${at(filled + 1)}H${right}`} strokeDasharray="4 3" />
      </g>
      <path
        d={`M${LADDER.middle},${at(filled)}V${at(filled + 1) + 1}m-4,5l4,-5l4,5`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <JumpBar shown={shown} />
    </svg>
  );
}

/** A chart's axes: wavelengths up, words over them, numbers and words along the foot. */
function Axes({
  y,
  foot,
  ups,
  x,
  alongs,
  words,
}: {
  y: (nm: number) => number;
  foot: number;
  ups: readonly number[];
  x: (value: number) => number;
  alongs: readonly number[];
  words: { up: string; along: string };
}) {
  return (
    <g fontSize={9} className="fill-current">
      <path d={`M${CHART.left},20V${foot}H${CHART.right}`} fill="none" stroke="currentColor" />
      {ups.map((nm) => (
        <text key={nm} x={CHART.left - 4} y={y(nm) + 3} textAnchor="end">
          {nm}
        </text>
      ))}
      {alongs.map((value) => (
        <text key={value} x={x(value)} y={foot + 11} textAnchor="middle">
          {value}
        </text>
      ))}
      <text x={4} y={11}>
        {words.up}
      </text>
      <text x={CHART.right} y={foot + 24} textAnchor="end">
        {words.along}
      </text>
    </g>
  );
}

/** The chains' chart: the wavelengths it spans and its foot. */
const CHAINS = { low: 200, high: 800, foot: 176 };

/**
 * The light swallowed most over the number of double bonds: the bare box, which soon leaves the
 * picture, Kuhn's curve with the gap, the longest wavelength it can reach dashed, and the measured
 * carotenes, open chains filled and those with rings hollow. At the left edge the visible colours.
 */
export function ChainsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.dyecolour.chart.${key}`, o);
  const x = (bonds: number) => 42 + ((bonds - BONDS[0]) / (BONDS[1] - BONDS[0])) * (CHART.right - 48);
  const y = (nm: number) => CHAINS.foot - ((nm - CHAINS.low) / (CHAINS.high - CHAINS.low)) * (CHAINS.foot - 20);
  const along = Array.from({ length: 121 }, (_, k) => BONDS[0] + k / 10);
  const curve = (ev: (bonds: number) => number) =>
    points(
      along
        .map((n) => [n, wavelengthNm(ev(n))] as const)
        .flatMap(([n, nm]) => (nm > CHAINS.high ? [] : [[x(n), y(nm)]])),
    );
  const limit = wavelengthNm(GAP_EV);
  return (
    <svg
      viewBox="0 0 320 206"
      role="img"
      data-no-dock
      aria-label={t("experiments.dyecolour.view_chains")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        y={y}
        foot={CHAINS.foot}
        ups={[200, 400, 600, 800]}
        x={x}
        alongs={[3, 5, 7, 9, 11, 13, 15]}
        words={{ up: c("axis_nm"), along: c("axis_bonds") }}
      />
      {STRIPES.map((nm) => (
        <rect
          key={nm}
          x={CHART.left + 1}
          y={y(nm + 5)}
          width={6}
          height={y(nm) - y(nm + 5) + 0.3}
          fill={lightColour(nm)}
        />
      ))}
      <line x1={x(3)} y1={y(limit)} x2={CHART.right} y2={y(limit)} stroke={hue(GAP_HUE)} strokeDasharray="4 3" />
      <polyline points={curve(boxEv)} fill="none" stroke={hue(BOX_HUE)} strokeWidth={1.8} />
      <polyline points={curve(jumpEv)} fill="none" stroke={hue(GAP_HUE)} strokeWidth={2.2} />
      <g stroke={hue(MEASURED_HUE)} strokeWidth={1.6}>
        {OPEN_CHAINS.map(([bonds, nm]) => (
          <circle key={bonds} cx={x(bonds)} cy={y(nm)} r={3} fill={hue(MEASURED_HUE)} />
        ))}
        {RINGED.map(([bonds, , nm]) => (
          <circle key={bonds} cx={x(bonds)} cy={y(nm)} r={3} fill="none" />
        ))}
      </g>
      <g fontSize={9} className="fill-current">
        <text x={x(6)} y={y(740)}>
          {c("box")}
        </text>
        <text x={CHART.right} y={y(limit) + 11} textAnchor="end">
          {c("limit", { nm: formatNumber(limit, 0, locale) })}
        </text>
        <text x={x(6.6)} y={y(335)}>
          {c("kuhn")}
        </text>
      </g>
    </svg>
  );
}

/** The cyanines' chart: the wavelengths it spans and its foot. */
const DYES = { low: 300, high: 800, foot: 146 };

/** Four cyanine dyes, one pair of carbons longer each: the light measured and the bare box's, nothing fitted. */
export function CyaninesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.dyecolour.chart.${key}`);
  const x = (pairs: number) => 62 + pairs * 74;
  const y = (nm: number) => DYES.foot - ((nm - DYES.low) / (DYES.high - DYES.low)) * (DYES.foot - 20);
  const box = CYANINES.map(([pairs]): Point => [x(pairs), y(cyanineNm(pairs))]);
  const measured = CYANINES.map(([pairs, nm]): Point => [x(pairs), y(nm)]);
  return (
    <svg
      viewBox="0 0 320 176"
      role="img"
      data-no-dock
      aria-label={t("experiments.dyecolour.view_cyanines")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        y={y}
        foot={DYES.foot}
        ups={[400, 600, 800]}
        x={x}
        alongs={CYANINES.map(([pairs]) => pairs)}
        words={{ up: c("axis_nm"), along: c("axis_pairs") }}
      />
      <polyline points={points(box)} fill="none" stroke={hue(BOX_HUE)} strokeWidth={1.8} />
      {measured.map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r={3.4} fill={hue(MEASURED_HUE)} />
      ))}
      <g fontSize={9} className="fill-current">
        <text x={x(1) - 8} y={y(585)} textAnchor="end">
          {c("measured")}
        </text>
        <text x={x(1) + 14} y={y(415)}>
          {c("box")}
        </text>
      </g>
    </svg>
  );
}
