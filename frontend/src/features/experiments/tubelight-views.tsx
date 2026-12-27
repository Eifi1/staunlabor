/**
 * The drawings of the page of the tube that shines unseen: `TubeView`, `EnergyBars`, `ThicknessChart`, `QuantumView`.
 *
 * Apart from `tubelight-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `tubelight-sections.tsx` the text below it. Every number drawn and every quantum's way is the port's
 * (`simulate/tubelight.ts`); which quantum comes next is an even spread, not a measurement.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  ALONE_NM,
  fate,
  figures,
  LAYERS,
  quantumEv,
  UV,
  type Fate,
  type Tube,
  type TubeFigures,
} from "./simulate/tubelight";
import { STAGE, VIEW_FRAME } from "./stage";

/** The room is dark in the light appearance too: a glow is seen in the dark. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(222 222 230)";
const UNSEEN = "rgb(150 150 166)";
const METAL = "rgb(170 176 190)";

/** One line's colour at full strength. */
function lineColour(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}
const COLOURS = {
  red: lineColour(ALONE_NM.red),
  green: lineColour(ALONE_NM.green),
  blue: lineColour(ALONE_NM.blue),
} as const;

/** The tube cut open along its length: its ends, its walls, the coat's drawn thickness for a layer. */
const SCENE = { width: 380, height: 240, left: 40, right: 340, top: 88, bottom: 152, layer: 0.8, glass: 3 };
/** The mercury atoms' places, as shares of the tube's inside. */
const ATOMS: readonly (readonly [number, number])[] = Array.from({ length: 12 }, (_, i) => [
  (i + 0.5) / 12,
  0.3 + 0.4 * ((i * 0.618) % 1),
]);
/** One quantum's drawn life, s, how far its light flies on, and how many are under way for ten watts. */
const QUANTUM = { life_s: 2.4, out: 34, per_10_w: 2.5 };
const ELECTRONS = { count: 12, speed: 26 };
/** So many lumens are drawn as the full glow. */
const FULL_LM = 6000;
/** A share between 0 and 1 for the `k`-th quantum, evenly spread (the powers of 1/1.3247, the plastic number). */
const spread = (k: number, step: number) => (k * step) % 1;

/** A short wave, drawn along its way. */
function Wave({ x, y, angle, colour }: { x: number; y: number; angle: number; colour: string }) {
  return (
    <path
      d="M-9,0 q2.25,-5 4.5,0 t4.5,0 t4.5,0 t4.5,0"
      transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angle.toFixed(0)})`}
      fill="none"
      stroke={colour}
      strokeWidth={2}
      strokeLinecap="round"
    />
  );
}

interface Quantum {
  key: number;
  x: number;
  y: number;
  angle: number;
  colour: string;
  /** At the wall and gone: how much of its mark is still seen. */
  mark: number;
}

const isLight = (end: Fate): end is keyof typeof COLOURS => end in COLOURS;

/** Where the quanta are at `seconds`: from a mercury atom to the wall, and from there on as light, or not at all. */
function quantaAt(tube: Tube, seconds: number): Quantum[] {
  const count = Math.round((tube.power_w / 10) * QUANTUM.per_10_w);
  const inside = SCENE.right - SCENE.left;
  return Array.from({ length: count }, (_, i) => {
    const lives = seconds / QUANTUM.life_s + i / count;
    const k = 1 + i + count * Math.floor(lives);
    const [way, hue] = [spread(k, 0.7548776662), spread(k, 0.569840291)];
    const end = fate(tube, [way, hue]);
    const [across, high] = ATOMS[(k * 5) % ATOMS.length];
    const up = k % 2 === 0 ? -1 : 1;
    const from = { x: SCENE.left + across * inside, y: SCENE.top + high * (SCENE.bottom - SCENE.top) };
    const depth = end === "glass" ? 0 : tube.layers * SCENE.layer;
    const wall = {
      x: Math.min(SCENE.right - 14, Math.max(SCENE.left + 14, from.x + (hue - 0.5) * 50)),
      y: up < 0 ? SCENE.top + depth : SCENE.bottom - depth,
    };
    const share = lives % 1;
    if (share < 0.5) {
      const go = share / 0.5;
      const angle = (Math.atan2(wall.y - from.y, wall.x - from.x) * 180) / Math.PI;
      return {
        key: i,
        x: from.x + go * (wall.x - from.x),
        y: from.y + go * (wall.y - from.y),
        angle,
        colour: UNSEEN,
        mark: 0,
      };
    }
    const go = (share - 0.5) / 0.5;
    if (!isLight(end)) return { key: i, ...wall, angle: 0, colour: UNSEEN, mark: 1 - go };
    const aside = (way - 0.4) * 30;
    const rise = up * (depth + QUANTUM.out);
    return {
      key: i,
      x: wall.x + go * aside,
      y: wall.y + go * rise,
      angle: (Math.atan2(rise, aside) * 180) / Math.PI,
      colour: COLOURS[end],
      mark: 0,
    };
  });
}

/** The glass, the coat inside it, the electrodes, and the glow around it. */
function Glass({ tube, shown }: { tube: Tube; shown: TubeFigures }) {
  const colour = css(shown.rgb);
  const level = Math.sqrt(Math.min(1, shown.lumens / FULL_LM));
  const [width, height] = [SCENE.right - SCENE.left, SCENE.bottom - SCENE.top];
  const thick = tube.layers * SCENE.layer;
  return (
    <>
      {[26, 17, 9].map((pad) => (
        <rect
          key={pad}
          x={SCENE.left - pad}
          y={SCENE.top - pad}
          width={width + 2 * pad}
          height={height + 2 * pad}
          rx={12 + pad}
          fill={colour}
          fillOpacity={0.17 * level}
        />
      ))}
      <rect x={SCENE.left} y={SCENE.top} width={width} height={height} rx={8} fill={DARK} />
      {[SCENE.top, SCENE.bottom - thick].map((y) => (
        <rect key={y} x={SCENE.left + 3} y={y} width={width - 6} height={thick} fill={colour} fillOpacity={0.9} />
      ))}
      <rect
        x={SCENE.left}
        y={SCENE.top - SCENE.glass / 2}
        width={width}
        height={height + SCENE.glass}
        rx={8}
        fill="none"
        stroke={PALE}
        strokeOpacity={0.7}
        strokeWidth={SCENE.glass}
      />
      {[SCENE.left, SCENE.right].map((x) => {
        const inward = x === SCENE.left ? 1 : -1;
        const middle = (SCENE.top + SCENE.bottom) / 2;
        return (
          <path
            key={x}
            d={`M${x - inward * 20},${middle - 9} H${x + inward * 7} V${middle + 9} H${x - inward * 20}`}
            fill="none"
            stroke={METAL}
            strokeWidth={2.5}
          />
        );
      })}
    </>
  );
}

/** What is drawn, in four words under the tube. */
function Legend() {
  const { t } = useTranslation();
  const word = (key: string) => t(`experiments.tubelight.scene.${key}`);
  const [first, second] = [208, 228];
  return (
    <g fontSize={12} fill={PALE}>
      <Wave x={24} y={first - 4} angle={0} colour={UNSEEN} />
      <text x={42} y={first}>
        {word("unseen")}
      </text>
      <Wave x={24} y={second - 4} angle={0} colour={COLOURS.green} />
      <text x={42} y={second}>
        {word("seen")}
      </text>
      <circle cx={216} cy={first - 4} r={5} fill={METAL} />
      <text x={230} y={first}>
        {word("mercury")}
      </text>
      <circle cx={216} cy={second - 4} r={2.2} fill="rgb(110 190 255)" />
      <text x={230} y={second}>
        {word("electron")}
      </text>
    </g>
  );
}

/** The tube cut open: electrons, mercury atoms, the ultraviolet quanta and what the coat makes of them. */
export function TubeView({ tube, seconds }: { tube: Tube; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(tube), [tube]);
  const inside = SCENE.right - SCENE.left - 24;
  const height = SCENE.bottom - SCENE.top;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tubelight.view_tube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={DARK} />
      <text x={SCENE.width / 2} y={32} fontSize={20} fontWeight={600} textAnchor="middle" fill={PALE}>
        {`${formatNumber(shown.lumens, 0, locale)} lm`}
      </text>
      <Glass tube={tube} shown={shown} />
      {ATOMS.map(([across, high]) => (
        <circle
          key={across}
          cx={SCENE.left + across * (SCENE.right - SCENE.left)}
          cy={SCENE.top + high * height}
          r={5}
          fill={METAL}
          fillOpacity={0.75}
        />
      ))}
      {Array.from({ length: ELECTRONS.count }, (_, i) => (
        <circle
          key={i}
          cx={SCENE.left + 12 + ((seconds * ELECTRONS.speed + (i * inside) / ELECTRONS.count) % inside)}
          cy={SCENE.top + height * (0.26 + 0.48 * spread(i + 1, 0.618))}
          r={2.2}
          fill="rgb(110 190 255)"
        />
      ))}
      {quantaAt(tube, seconds).map((quantum) =>
        quantum.mark > 0 ? (
          <circle key={quantum.key} cx={quantum.x} cy={quantum.y} r={3} fill={UNSEEN} fillOpacity={quantum.mark} />
        ) : (
          <Wave key={quantum.key} x={quantum.x} y={quantum.y} angle={quantum.angle} colour={quantum.colour} />
        ),
      )}
      <Legend />
    </svg>
  );
}

const BARS = { width: 340, row: 35, left: 8, height: 10 };
/** Where the power ends, in the order the page tells it, and each part's hue; the light has the tube's own colour. */
const ENDS = [
  ["light", null],
  ["coat_heat", 2],
  ["gas_heat", 4],
  ["glass", 5],
] as const;

/** Where a hundred watts of electric power end. */
export function EnergyBars({ shown }: { shown: TubeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const full = BARS.width - 2 * BARS.left;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.row * ENDS.length + 6}`}
      role="img"
      aria-label={t("experiments.tubelight.view_bars")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ENDS.map(([key, colour], i) => {
        const y = BARS.row * i + 18;
        // Rounding leaves a hair's breadth under naught where nothing ends.
        const share = Math.max(0, shown[key]);
        return (
          <g key={key}>
            <text x={BARS.left} y={y} fontSize={12} className="fill-current">
              {t(`experiments.tubelight.bars.${key}`)}
            </text>
            <text x={BARS.width - BARS.left} y={y} fontSize={12} textAnchor="end" className="fill-current">
              {`${formatNumber(100 * share, 1, locale)}\u00a0%`}
            </text>
            <rect
              x={BARS.left}
              y={y + 5}
              width={full}
              height={BARS.height}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.35}
            />
            <rect
              x={BARS.left}
              y={y + 5}
              width={share * full}
              height={BARS.height}
              fill={colour === null ? css(shown.rgb) : hue(colour)}
              stroke="currentColor"
              strokeWidth={share > 0 ? 0.8 : 0}
            />
          </g>
        );
      })}
    </svg>
  );
}

const CHART = { width: 340, height: 196, left: 44, right: 326, top: 16, bottom: 146 };
const CHART_STEPS = 96;

/** The light against the coat's thickness, as a share of the best this coat can give, and where the tube stands. */
export function ThicknessChart({ tube }: { tube: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { coat, power_w } = tube;
  const curve = useMemo(() => {
    const at = Array.from({ length: CHART_STEPS + 1 }, (_, k) => (k / CHART_STEPS) * LAYERS[1]);
    return at.map((layers) => ({ layers, lumens: figures({ coat, layers, power_w }).lumens }));
  }, [coat, power_w]);
  const best = Math.max(...curve.map(({ lumens }) => lumens));
  const x = (layers: number) => CHART.left + (layers / LAYERS[1]) * (CHART.right - CHART.left);
  const y = (lumens: number) => CHART.bottom - (lumens / best) * (CHART.bottom - CHART.top);
  const here = { x: x(tube.layers), y: y(figures(tube).lumens) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tubelight.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={y(share * best)}
            x2={CHART.right}
            y2={y(share * best)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={y(share * best) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </text>
        </g>
      ))}
      {[0, 4, 8, 12].map((layers) => (
        <text
          key={layers}
          x={x(layers)}
          y={CHART.bottom + 17}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {layers}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.tubelight.chart.axis")}
      </text>
      <polyline
        points={curve.map((p) => `${x(p.layers).toFixed(1)},${y(p.lumens).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.5}
      />
      <line x1={here.x} y1={here.y} x2={here.x} y2={CHART.bottom} stroke="currentColor" strokeDasharray="4 3" />
      <circle cx={here.x} cy={here.y} r={5} fill={hue(2)} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

const LADDER = { width: 340, row: 30, left: 60, long: 166, bar: 14 };
const [UV_NM] = UV[0];

/** One unseen quantum and what red, green and blue light keep of its energy; the rest is warmth. */
export function QuantumView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const whole = quantumEv(UV_NM);
  const n = (value: number) => formatNumber(value, 2, locale);
  const rows = [
    { nm: UV_NM, colour: UNSEEN },
    ...Object.values(ALONE_NM).map((nm) => ({ nm, colour: lineColour(nm) })),
  ];
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.row * rows.length + 10}`}
      role="img"
      aria-label={t("experiments.tubelight.view_quantum")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ nm, colour }, i) => {
        const y = 10 + LADDER.row * i;
        const kept = quantumEv(nm);
        const long = (kept / whole) * LADDER.long;
        return (
          <g key={nm}>
            <text x={LADDER.left - 6} y={y + 12} fontSize={12} textAnchor="end" className="fill-current">
              {`${formatNumber(nm, 0, locale)}\u00a0nm`}
            </text>
            <rect x={LADDER.left} y={y} width={long} height={LADDER.bar} fill={colour} stroke="currentColor" />
            {kept < whole && (
              <rect
                x={LADDER.left + long}
                y={y}
                width={LADDER.long - long}
                height={LADDER.bar}
                fill={hue(2)}
                fillOpacity={0.35}
                stroke="currentColor"
              />
            )}
            <text x={LADDER.left + LADDER.long + 6} y={y + 12} fontSize={12} className="fill-current">
              {kept < whole ? `${n(kept)} + ${n(whole - kept)}\u00a0eV` : `${n(kept)}\u00a0eV`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
