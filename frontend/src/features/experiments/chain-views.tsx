/**
 * The drawings of the chain fountain's page: `SceneView`, `GrowthChart`, `TrickView`.
 *
 * Apart from `chain-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `chain-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/chain.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ChainFigures, FountainRun } from "./simulate/chain";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the floor, the room kept above the fountain, the beaker's middle, the dimension line. */
const SCENE = { width: 300, height: 360, floor: 336, top: 34, bx: 104, dims: 214 };
/** A 1 L beaker, m (Pantaleone's container is 13 cm tall), and the least it is drawn, px. */
const BEAKER_M = 0.13;
const BEAKER_LEAST = 26;
/** The chain's dots along its path, px: a dot and a gap. */
const DOT = 3;
const PERIOD = 10;
const CHAIN_HUE = 0;
const HEIGHT_HUE = 2;
const RISE_HUE = 4;
const FALL_HUE = 1;

/** What the scene shows of a moment: the height over the beaker, the chain picked up and laid down, m. */
export interface Shown {
  height_m: number;
  picked_m: number;
  fallen_m: number;
}

/** The chain lying in the beaker: rows of beads up to its rim. */
function Pile({ x, rim, width, depth }: { x: number; rim: number; width: number; depth: number }) {
  const beads = [];
  for (let row = 0; row * 4 + 3 < depth; row++) {
    const y = rim + 2.5 + row * 4;
    const inner = width / 2 - 2 - (row * 4 * 0.15 * width) / depth;
    for (let k = -Math.floor(inner / 4); k <= Math.floor(inner / 4); k++) {
      beads.push(<circle key={`${row}-${k}`} cx={x + k * 4 + (row % 2) * 2} cy={y} r={1.6} />);
    }
  }
  return (
    <g className="fill-current" fillOpacity={0.55} aria-hidden>
      {beads}
    </g>
  );
}

/** The beaker on its table: a glass a bit narrower at its foot, the table's top and two legs. */
function Stand({ rim, width, depth }: { rim: number; width: number; depth: number }) {
  const { bx, floor } = SCENE;
  const foot = rim + depth;
  const glass = `M${bx - width / 2},${rim} L${bx - width * 0.42},${foot} L${bx + width * 0.42},${foot} L${bx + width / 2},${rim}`;
  return (
    <g aria-hidden>
      <path d={glass} fill="none" stroke="currentColor" strokeWidth={2} />
      <rect x={bx - 40} y={foot} width={80} height={5} className="fill-current" />
      <line x1={bx - 34} y1={foot + 5} x2={bx - 34} y2={floor} stroke="currentColor" strokeWidth={3} />
      <line x1={bx + 34} y1={foot + 5} x2={bx + 34} y2={floor} stroke="currentColor" strokeWidth={3} />
    </g>
  );
}

/** A vertical dimension at the drawing's right: arrows from `from` to `to` and its words beside it. */
function Dimension({ from, to, words }: { from: number; to: number; words: string }) {
  const x = SCENE.dims;
  if (Math.abs(from - to) < 4) return null;
  return (
    <g>
      <line
        x1={x}
        y1={from}
        x2={x}
        y2={to}
        stroke="currentColor"
        markerStart="url(#chain-tip)"
        markerEnd="url(#chain-tip)"
      />
      <text x={x + 6} y={(from + to) / 2 + 4} fontSize={11} className="fill-current">
        {words}
      </text>
    </g>
  );
}

/**
 * The exhibit from the side, heights to scale: the floor, a table with the
 * beaker full of chain to its rim, the chain rising from the pile's middle,
 * turning in a bow and falling beside the beaker to its heap on the floor; its
 * dots move along it as the chain is picked up. The two legs are drawn apart
 * (the model's are one vertical line), the beaker at least big enough to be
 * seen; the drop and the height now as dimensions at the right.
 */
export function SceneView({ dropM, topM, shown }: { dropM: number; topM: number; shown: Shown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { bx, floor, top } = SCENE;
  const scale = (floor - top) / (dropM + topM);
  const rim = floor - dropM * scale;
  const depth = Math.max(BEAKER_M * scale, BEAKER_LEAST);
  const width = depth * 0.7;
  const up = bx - width * 0.12;
  const down = bx + width / 2 + 6;
  const rise = shown.height_m * scale;
  const rx = (down - up) / 2;
  const ry = Math.min(rx, Math.max(rise, 2));
  const crest = rim - Math.max(rise, 2);
  const heap = Math.min(34, 4 + 4 * Math.sqrt(shown.fallen_m));
  const path = `M${up},${rim + 4} L${up},${crest + ry} A${rx},${ry} 0 0 1 ${down},${crest + ry} L${down},${floor - heap * 0.3}`;
  const offset = -((shown.picked_m * scale) % PERIOD);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const cm = shown.height_m * 100;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.chain.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="chain-tip"
          viewBox="0 0 8 8"
          refX={4}
          refY={4}
          markerWidth={5}
          markerHeight={5}
          orient="auto-start-reverse"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <line x1={8} y1={floor} x2={SCENE.width - 8} y2={floor} stroke="currentColor" strokeWidth={2} />
      <Stand rim={rim} width={width} depth={depth} />
      <Pile x={bx} rim={rim} width={width} depth={depth} />
      <ellipse cx={down} cy={floor} rx={heap} ry={heap * 0.3} className="fill-current" fillOpacity={0.45} />
      <path d={path} fill="none" stroke={hue(CHAIN_HUE)} strokeOpacity={0.35} strokeWidth={1.5} />
      <path
        d={path}
        fill="none"
        stroke={hue(CHAIN_HUE)}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeDasharray={`${DOT} ${PERIOD - DOT}`}
        strokeDashoffset={offset}
      />
      <line
        x1={down + 4}
        y1={rim}
        x2={SCENE.dims + 4}
        y2={rim}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 3"
      />
      {rise >= 4 && (
        <line
          x1={up}
          y1={rim - rise}
          x2={SCENE.dims + 4}
          y2={rim - rise}
          stroke={hue(HEIGHT_HUE)}
          strokeDasharray="3 3"
        />
      )}
      <Dimension from={floor} to={rim} words={`h₁ = ${n(dropM, 2)} m`} />
      <Dimension from={rim} to={rim - rise} words={`h₂ = ${n(cm, 1)} cm`} />
      {rise < 4 && (
        <text x={SCENE.dims + 6} y={rim - 6} fontSize={11} className="fill-current">
          {`h₂ = ${n(cm, 1)} cm`}
        </text>
      )}
    </svg>
  );
}

/** The chart's frame, in its own units; the shares it shows, up to this. */
const CHART = { width: 320, height: 184, left: 30, right: 306, base: 150, top: 26 };
const MOST_SHARE = 1.1;

/**
 * Since the start, the run's samples up to now: the height over the beaker and
 * the rising and falling legs' speeds, each over its value once steady (the
 * dashed line at 1), so the three meet there; a mark at now. The time runs to
 * fifteen of `√(h₁/g)`, or to the beaker's emptying, and on with the clock.
 */
export function GrowthChart({ run, steady, clock }: { run: FountainRun; steady: ChainFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = run.t_s[run.t_s.length - 1];
  const span = Math.max(Math.min(end, 15 * steady.time_scale_s), clock, 0.5);
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - (Math.min(share, MOST_SHARE) / MOST_SHARE) * (CHART.base - CHART.top);
  const upTo = run.t_s.findIndex((s) => s > clock);
  const last = upTo === -1 ? run.t_s.length : upTo;
  const line = (values: number[], over: number) =>
    values
      .slice(0, last)
      .map((v, i) => `${x(run.t_s[i]).toFixed(1)},${y(v / over).toFixed(1)}`)
      .join(" ");
  const c = (key: string) => t(`experiments.chain.chart.${key}`);
  const curves = [
    { key: "height", values: run.height_m, over: steady.height_m, hue: HEIGHT_HUE },
    { key: "rise", values: run.rise_m_s, over: steady.speed_m_s, hue: RISE_HUE },
    { key: "fall", values: run.fall_m_s, over: steady.speed_m_s, hue: FALL_HUE },
  ].filter((curve) => curve.over > 0);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chain.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(1)}
        x2={CHART.right}
        y2={y(1)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      {curves.map((curve) => (
        <polyline
          key={curve.key}
          points={line(curve.values, curve.over)}
          fill="none"
          stroke={hue(curve.hue)}
          strokeWidth={2}
        />
      ))}
      {clock > 0 && (
        <line x1={x(clock)} y1={CHART.top} x2={x(clock)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.4} />
      )}
      {curves.map((curve, i) => (
        <text
          key={curve.key}
          x={CHART.right - 4 - (2 - i) * 62}
          y={14}
          fontSize={9}
          textAnchor="end"
          fill={hue(curve.hue)}
        >
          {c(curve.key)}
        </text>
      ))}
      <text x={4} y={14} fontSize={9} className="fill-current">
        {c("axis_share")}
      </text>
      <text x={CHART.left - 4} y={y(1) + 3} fontSize={9} textAnchor="end" className="fill-current">
        1
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {`${c("axis_time")} ${formatNumber(span, 1, locale)}`}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the pile's top, the link's far end and length, its tilt, the beads. */
const TRICK = { width: 320, height: 176, pile: 128, foot: 206, long: 96, tilt: 0.2, bead: 7, pull: 78 };

/**
 * Why the pile pushes: a rigid link of three beads lying on the pile, its near
 * end pulled up by the chain above (the pull over the pile, `(1 − α)λv²`), its
 * far end held up by the pile (the push, `αλv²`), where it would otherwise sink
 * into it as the link turns (dashed). The arrows are as long as the forces, the
 * forces the port's for the page's chain.
 */
export function TrickView({ shown }: { shown: ChainFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { pile, foot, long, tilt, bead } = TRICK;
  const far = { x: foot, y: pile - bead };
  const near = { x: foot - long * Math.cos(tilt), y: far.y - long * Math.sin(tilt) };
  const mid = { x: (near.x + far.x) / 2, y: (near.y + far.y) / 2 };
  const pushLength = Math.max(8, (TRICK.pull * shown.push_n) / Math.max(shown.pot_n, 1e-9));
  const mn = (f: number) => `${formatNumber(f * 1000, 0, locale)} mN`;
  const k = (key: string) => t(`experiments.chain.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.chain.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="chain-trick" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <line x1={20} y1={pile} x2={TRICK.width - 20} y2={pile} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle
          key={i}
          cx={34 + i * 18}
          cy={pile + 22 + (i % 2) * 6}
          r={bead - 1}
          className="fill-current"
          fillOpacity={0.25}
        />
      ))}
      <line
        x1={near.x}
        y1={near.y}
        x2={near.x}
        y2={14}
        stroke={hue(CHAIN_HUE)}
        strokeDasharray="4 6"
        strokeWidth={2.5}
      />
      <line x1={near.x} y1={near.y} x2={far.x} y2={far.y} stroke="currentColor" strokeWidth={2} />
      {[near, mid, far].map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={bead} fill={hue(CHAIN_HUE)} />
      ))}
      <circle cx={far.x + 12} cy={pile + 6} r={bead} fill="none" stroke="currentColor" strokeDasharray="2 2" />
      <line
        x1={near.x - 16}
        y1={near.y}
        x2={near.x - 16}
        y2={near.y - TRICK.pull}
        stroke={hue(RISE_HUE)}
        strokeWidth={2.5}
        markerEnd="url(#chain-trick)"
      />
      <line
        x1={far.x}
        y1={pile + 3 + pushLength}
        x2={far.x}
        y2={pile + 1}
        stroke={hue(HEIGHT_HUE)}
        strokeWidth={2.5}
        markerEnd="url(#chain-trick)"
      />
      <text x={near.x - 22} y={near.y - TRICK.pull / 2} fontSize={10} textAnchor="end" className="fill-current">
        {`${k("pull")} ${mn(shown.pot_n)}`}
      </text>
      <text x={far.x + 22} y={pile - 8} fontSize={10} className="fill-current">
        {`${k("push")} ${mn(shown.push_n)}`}
      </text>
    </svg>
  );
}
