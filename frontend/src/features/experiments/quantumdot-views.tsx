/**
 * The drawings of the page `quantumdot`: `SceneView`, `BoxView`, `SizesView`.
 *
 * Apart from `quantumdot-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `quantumdot-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/quantumdot.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  boxEv,
  CATALOGUE,
  electronEv,
  GAP_EV,
  measuredNm,
  quantumEv,
  SAMPLE_SPREAD,
  SAMPLES,
  wave,
  type Grain,
  type QuantumdotFigures,
} from "./simulate/quantumdot";
import { STAGE, VIEW_FRAME } from "./stage";

/** The page's smallest and largest grain, nm across. */
export const SHOWN = { least: 2, most: 7.5 } as const;

/** The box's and the samples' colour on the whole page. */
const BOX_HUE = 0;
const SAMPLE_HUE = 2;

/** Light of one wavelength on the screen, at full strength. */
function lightColour(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}

/** The scene in its own units: the large vial, the grain's middle and scale, the ruler. */
const SCENE = { width: 560, height: 336 };
const VIAL = { x: 34, width: 66, top: 44, foot: 206 };
const GRAIN = { x: 428, y: 118, perNm: 29 };
const RULER = { left: 34, right: 526, y: 298 };
const onRuler = (sizeNm: number) =>
  RULER.left + ((sizeNm - SHOWN.least) / (SHOWN.most - SHOWN.least)) * (RULER.right - RULER.left);

/** The atoms seen from above lie like a honeycomb: from one to the next so far, in the drawing, nm. */
const NEXT_NM = 0.25;

/** Every place of the honeycomb a grain can hold, once: from the middle, nm, and which of the two atoms. */
const PLACES = (() => {
  const places: { x: number; y: number; first: boolean }[] = [];
  const across = NEXT_NM * Math.sqrt(3);
  for (let row = -20; row <= 20; row++) {
    for (let k = -20; k <= 20; k++) {
      const x = (k + (Math.abs(row) % 2) / 2) * across;
      const y = row * 1.5 * NEXT_NM;
      places.push({ x, y, first: true }, { x, y: y + NEXT_NM, first: false });
    }
  }
  return places.filter(({ x, y }) => Math.hypot(x, y) < SHOWN.most / 2);
})();

/** One kind of the grain's atoms as a single path: circles of the radius `r`, drawing units. */
function atomsPath(sizeNm: number, first: boolean, r: number): string {
  const inside = sizeNm / 2 - r / GRAIN.perNm;
  return PLACES.filter((a) => a.first === first && Math.hypot(a.x, a.y) <= inside)
    .map(({ x, y }) => {
      const [cx, cy] = [GRAIN.x + x * GRAIN.perNm - r, GRAIN.y + y * GRAIN.perNm];
      return `M${cx.toFixed(1)},${cy.toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
    })
    .join("");
}

/** A vial of glowing liquid: its glass from `top` to `foot`, filled from a quarter down. */
function Vial({
  x,
  width,
  top,
  foot,
  colour,
}: {
  x: number;
  width: number;
  top: number;
  foot: number;
  colour: string;
}) {
  const round = width * 0.28;
  const level = top + (foot - top) * 0.24;
  const right = x + width;
  const bottom = `V${foot - round}Q${right},${foot} ${right - round},${foot}H${x + round}Q${x},${foot} ${x},${foot - round}`;
  return (
    <g>
      <path d={`M${x},${level}H${right}${bottom}Z`} fill={colour} fillOpacity={0.92} />
      <path
        d={`M${x},${top}H${right}${bottom}Z`}
        fill="none"
        stroke="currentColor"
        strokeWidth={width > 30 ? 2 : 1.2}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** The ruler under the scene: the maker's six vials at their grains' sizes, the reader's as a mark. */
function Ruler({ sizeNm, words }: { sizeNm: number; words: string }) {
  return (
    <g fontSize={15} className="fill-current">
      {CATALOGUE.map(([nm, from, to]) => (
        <Vial
          key={nm}
          x={onRuler((from + to) / 2) - 10}
          width={20}
          top={RULER.y - 42}
          foot={RULER.y - 4}
          colour={lightColour(nm)}
        />
      ))}
      <line x1={RULER.left - 14} y1={RULER.y} x2={RULER.right + 14} y2={RULER.y} stroke="currentColor" />
      {[2, 3, 4, 5, 6, 7].map((v) => (
        <g key={v}>
          <line x1={onRuler(v)} y1={RULER.y} x2={onRuler(v)} y2={RULER.y + 5} stroke="currentColor" />
          <text x={onRuler(v)} y={RULER.y + 21} textAnchor="middle">
            {v}
          </text>
        </g>
      ))}
      <text x={SCENE.width - 8} y={RULER.y + 21} textAnchor="end">
        {words}
      </text>
      <path d={`M${onRuler(sizeNm)},${RULER.y - 46}l-7,-13h14z`} />
    </g>
  );
}

/**
 * The vial under the ultraviolet lamp in the colour measured for grains of the size
 * set, one of its grains drawn to scale beside it (its atoms only roughly: a honeycomb
 * as seen from above), and a ruler of sizes with the maker's six vials on it.
 */
export function SceneView({ grain, shown }: { grain: Grain; shown: QuantumdotFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.quantumdot.scene.${key}`, o);
  const colour = lightColour(shown.wavelength_nm);
  const radius = (grain.size_nm / 2) * GRAIN.perNm;
  const middle = VIAL.x + VIAL.width / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.quantumdot.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse cx={middle} cy={(VIAL.top + VIAL.foot) / 2 + 18} rx={62} ry={88} fill={colour} fillOpacity={0.16} />
      <ellipse cx={middle} cy={(VIAL.top + VIAL.foot) / 2 + 18} rx={48} ry={74} fill={colour} fillOpacity={0.2} />
      <Vial x={VIAL.x} width={VIAL.width} top={VIAL.top} foot={VIAL.foot} colour={colour} />
      <rect x={VIAL.x} y={VIAL.foot + 10} width={VIAL.width} height={9} rx={4} fill={lightColour(400)} />
      <circle cx={middle} cy={GRAIN.y} r={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <line
        x1={middle + 5}
        y1={GRAIN.y}
        x2={GRAIN.x - radius}
        y2={GRAIN.y}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 4"
      />
      <circle cx={GRAIN.x} cy={GRAIN.y} r={radius} className="fill-surface" />
      <circle cx={GRAIN.x} cy={GRAIN.y} r={radius} fill={colour} fillOpacity={0.3} stroke={colour} strokeWidth={2} />
      <path d={atomsPath(grain.size_nm, true, 2.7)} fill="currentColor" />
      <path d={atomsPath(grain.size_nm, false, 2)} fill="none" stroke="currentColor" />
      <g fontSize={16} className="fill-current">
        <text x={middle} y={28} textAnchor="middle">
          {s("light", { nm: formatNumber(shown.wavelength_nm, 0, locale) })}
        </text>
        <text x={VIAL.x + VIAL.width + 10} y={VIAL.foot + 19}>
          {s("lamp")}
        </text>
        <text x={136} y={76}>
          {s("grain")}
        </text>
        <text x={136} y={98}>
          {s("wide", { size: formatNumber(grain.size_nm, 2, locale) })}
        </text>
        <path d={`M136,138v8m0,-4h${GRAIN.perNm}m0,-4v8`} fill="none" stroke="currentColor" />
        <text x={136 + GRAIN.perNm + 7} y={147} fontSize={14}>
          1 nm
        </text>
      </g>
      <Ruler sizeNm={grain.size_nm} words="nm" />
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, left: 30, right: 310, top: 22 };

const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The energies' axis with its numbers and its words. */
function EnergyAxis({ words, y, from, to }: { words: string; y: (ev: number) => number; from: number; to: number }) {
  const locale = useLocale();
  const ticks = Array.from({ length: Math.floor(to) - Math.ceil(from) + 1 }, (_, k) => Math.ceil(from) + k);
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={y(to)} x2={CHART.left} y2={y(from)} stroke="currentColor" />
      {ticks.map((v) => (
        <text key={v} x={CHART.left - 4} y={y(v) + 3} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={4} y={11}>
        {words}
      </text>
    </g>
  );
}

/** An energy as an arrow from the hole's edge up, its name under it and its size over it. */
function EnergyArrow(o: { x: number; y: (ev: number) => number; ev: number; words: string; colour: string }) {
  const locale = useLocale();
  const tip = o.y(o.ev);
  return (
    <g>
      <path
        d={`M${o.x},${o.y(0)}V${tip + 1}m-4.5,6.5l4.5,-6.5l4.5,6.5`}
        fill="none"
        stroke={o.colour}
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <g fontSize={9} textAnchor="middle" className="fill-current">
        <text x={o.x} y={tip - 5}>
          {formatNumber(o.ev, 2, locale)}
        </text>
        <text x={o.x} y={o.y(0) + 13}>
          {o.words}
        </text>
      </g>
    </g>
  );
}

/**
 * The grain as a box, as wide as the grain: the crystal's gap between the two edges,
 * the electron's lowest wave over it and its second level dashed, the hole's under it.
 * At the right the box's whole energy beside the one measured, both from naught.
 */
export function BoxView({ grain, shown }: { grain: Grain; shown: QuantumdotFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const b = (key: string) => t(`experiments.quantumdot.box.${key}`);
  const [from, to] = [-1, 5.5];
  const y = (ev: number) => 186 - ((ev - from) / (to - from)) * (186 - CHART.top);
  const half = (grain.size_nm / 2) * 22;
  const [left, right] = [124 - half, 124 + half];
  const [electron, hole] = [y(GAP_EV + shown.electron_ev), y(-shown.hole_ev)];
  const second = GAP_EV + electronEv(grain.size_nm, 2);
  const bump = (level: number, up: number) =>
    points(Array.from({ length: 41 }, (_, k) => [left + (half * k) / 20, level - up * 13 * wave(k / 20 - 1)] as const));
  return (
    <svg
      viewBox="0 0 320 194"
      role="img"
      aria-label={t("experiments.quantumdot.view_box")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <EnergyAxis words={b("axis")} y={y} from={from} to={to} />
      <g stroke="currentColor" fill="currentColor">
        <rect x={left} y={y(GAP_EV)} width={right - left} height={y(0) - y(GAP_EV)} fillOpacity={0.12} stroke="none" />
        <path d={`M${left},${y(to)}V${y(GAP_EV)}H${right}V${y(to)}`} fill="none" strokeWidth={2.4} />
        <path d={`M${left},${y(from)}V${y(0)}H${right}V${y(from)}`} fill="none" strokeWidth={2.4} />
      </g>
      <g stroke={hue(BOX_HUE)} fill="none">
        <path d={`M${left},${electron}H${right}M${left},${hole}H${right}`} strokeOpacity={0.55} />
        {second < to && <path d={`M${left},${y(second)}H${right}`} strokeDasharray="4 3" strokeOpacity={0.8} />}
        <polyline points={bump(electron, 1)} strokeWidth={2.2} />
        <polyline points={bump(hole, -1)} strokeWidth={2.2} />
      </g>
      <text x={124} y={y(GAP_EV / 2) + 3} fontSize={9} textAnchor="middle" className="fill-current">
        {b("gap")}
      </text>
      <EnergyArrow x={238} y={y} ev={shown.box_ev} words={b("box")} colour={hue(BOX_HUE)} />
      <EnergyArrow
        x={286}
        y={y}
        ev={shown.quantum_ev}
        words={b("measured")}
        colour={lightColour(shown.wavelength_nm)}
      />
    </svg>
  );
}

/** The sizes' chart: the diameters, nm, and energies, eV, it spans. */
const SIZES = { from: 1.8, to: 8, low: 1.5, high: 4.5, foot: 176 };

/**
 * Energy over size: the box's curve and the measured one, this in its own colours; on it
 * the maker's vials as bars from their smallest to their largest grain and the three
 * samples of 2007 with the microscope's spread; dashed the large crystal's gap.
 */
export function SizesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.quantumdot.chart.${key}`);
  const x = (nm: number) => CHART.left + ((nm - SIZES.from) / (SIZES.to - SIZES.from)) * (CHART.right - CHART.left);
  const y = (ev: number) => SIZES.foot - ((ev - SIZES.low) / (SIZES.high - SIZES.low)) * (SIZES.foot - CHART.top);
  const sizes = Array.from({ length: 63 }, (_, k) => SIZES.from + k / 10);
  const box = sizes.filter((d) => boxEv(d) < SIZES.high).map((d) => [x(d), y(boxEv(d))] as const);
  const measured = sizes.map((d) => ({ d, nm: measuredNm(d) }));
  return (
    <svg
      viewBox="0 0 320 206"
      role="img"
      aria-label={t("experiments.quantumdot.view_sizes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <EnergyAxis words={c("axis_energy")} y={y} from={SIZES.low} to={SIZES.high} />
      <g fontSize={9} className="fill-current">
        <line x1={CHART.left} y1={SIZES.foot} x2={CHART.right} y2={SIZES.foot} stroke="currentColor" />
        {[2, 3, 4, 5, 6, 7, 8].map((v) => (
          <text key={v} x={x(v)} y={SIZES.foot + 11} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={SIZES.foot + 25} textAnchor="end">
          {c("axis_size")}
        </text>
        <text x={CHART.right} y={y(GAP_EV) + 11} textAnchor="end">
          {c("crystal")}
        </text>
        <text x={x(3.2)} y={y(3.3)}>
          {c("box")}
        </text>
        <text x={x(2)} y={y(1.9)}>
          {c("measured")}
        </text>
      </g>
      <line
        x1={CHART.left}
        y1={y(GAP_EV)}
        x2={CHART.right}
        y2={y(GAP_EV)}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <polyline points={points(box)} fill="none" stroke={hue(BOX_HUE)} strokeWidth={1.8} />
      {measured.slice(1).map(({ d, nm }, k) => (
        <line
          key={d}
          x1={x(measured[k].d)}
          y1={y(quantumEv(measured[k].nm))}
          x2={x(d)}
          y2={y(quantumEv(nm))}
          stroke={lightColour(nm)}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
      ))}
      <g stroke="currentColor" strokeWidth={1.4}>
        {CATALOGUE.map(([nm, least, most]) => {
          const at = y(quantumEv(nm));
          return <path key={nm} d={`M${x(least)},${at - 3.5}v7m0,-3.5H${x(most)}m0,-3.5v7`} fill="none" />;
        })}
      </g>
      <g stroke={hue(SAMPLE_HUE)} fill={hue(SAMPLE_HUE)} strokeWidth={1.2}>
        {SAMPLES.map(([d, swallowed]) => {
          const at = y(quantumEv(swallowed));
          return (
            <g key={d}>
              <line x1={x(d - SAMPLE_SPREAD)} y1={at} x2={x(d + SAMPLE_SPREAD)} y2={at} />
              <circle cx={x(d)} cy={at} r={3} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
