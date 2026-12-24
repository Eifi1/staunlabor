/**
 * The drawings of the page on how water gets up a tree: `SceneView`, `PullChart`, `TrickView`.
 *
 * Apart from `tree-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tree-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/tree.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  climbed,
  HIGHEST_M,
  MEASURED,
  pullBar,
  suctionM,
  TEARS_BAR,
  topBar,
  type Tree,
  type TreeFigures,
} from "./simulate/tree";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue and its red, as the captions name them. */
const WATER_HUE = 2;
const PULL_HUE = 4;

/** The scene in its own units: the ground, how high 200 m reach, the trunk's middle, the two lenses. */
const SCENE = { width: 460, height: 380, ground: 336, sky: 34, trunk: 130 };
const LENS = { x: 356, r: 68, pore: 90, tube: 280 };
const treeY = (m: number) => SCENE.ground - (m / HIGHEST_M) * (SCENE.ground - SCENE.sky);
/** The drops under way in the trunk at once, evenly apart in time. */
const DROPS = 8;
/** Where the trunk's colours are taken: closer together towards the top, where the pull jumps. */
const STOPS = [0, 0.25, 0.5, 0.75, 0.9, 0.96, 0.985, 0.995, 1];
/** Where torn threads show their bubbles, as shares of the height. */
const BUBBLES = [0.98, 0.93, 0.86, 0.78];

/** What the drawings need of the play: the tree, its figures, and how far the film is, in drops' ways. */
export interface TreeScene {
  tree: Tree;
  shown: TreeFigures;
  phase: number;
}

/** The trunk's half width at a share of its height, in the scene's units, and the crown's reach. */
const trunkHalf = (tall: number, share: number) => (2 + tall / 45) * (1 - 0.75 * share);
const crownReach = (tall: number) => 14 + tall / 7;

/** The crown as five tiers of a conifer, from two fifths of the height up. */
function Crown({ tall }: { tall: number }) {
  const { trunk: x, ground } = SCENE;
  const reach = crownReach(tall);
  const tiers = [0.4, 0.52, 0.64, 0.76, 0.87].map((from, k) => {
    const half = reach * (1 - 0.17 * k);
    const [low, high] = [ground - from * tall, ground - Math.min(1.01, from + 0.2) * tall];
    return `M${x - half},${low} L${x},${high} L${x + half},${low} Z`;
  });
  return <path d={tiers.join(" ")} className="fill-current" fillOpacity={0.16} />;
}

/** The trunk, the redder the stronger the pull at its height; with torn threads empty from the first tear up. */
function Trunk({ tree, shown }: { tree: Tree; shown: TreeFigures }) {
  const hue = useChartHue();
  const { trunk: x, ground } = SCENE;
  const top = treeY(tree.height_m);
  const tall = ground - top;
  const [foot, tip] = [trunkHalf(tall, 0), trunkHalf(tall, 1)];
  const outline = `M${x - foot},${ground} L${x - tip},${top} L${x + tip},${top} L${x + foot},${ground} Z`;
  // A pore that let go: the thread has slipped down, the wood above it is dry.
  const dry = shown.state === "slips" ? 0.3 : 0;
  return (
    <g>
      <defs>
        <linearGradient id="tree-pull" x1="0" y1="1" x2="0" y2="0">
          {STOPS.map((share) => (
            <stop
              key={share}
              offset={share}
              stopColor={hue(PULL_HUE)}
              stopOpacity={Math.min(1, pullBar(tree, share * tree.height_m) / TEARS_BAR) ** 1.4}
            />
          ))}
        </linearGradient>
      </defs>
      <path d={outline} fill={hue(WATER_HUE)} fillOpacity={0.85} />
      <path d={outline} fill="url(#tree-pull)" />
      {dry > 0 && (
        <path
          d={`M${x - tip - 1},${top - 1} L${x - trunkHalf(tall, 1 - dry) - 1},${top + dry * tall} L${x + trunkHalf(tall, 1 - dry) + 1},${top + dry * tall} L${x + tip + 1},${top - 1} Z`}
          className="fill-surface"
          stroke="currentColor"
          strokeWidth={0.8}
        />
      )}
      {shown.state === "tears" &&
        BUBBLES.map((share) => (
          <circle
            key={share}
            cx={x}
            cy={ground - share * tall}
            r={Math.max(2.4, trunkHalf(tall, share))}
            className="fill-surface"
            stroke="currentColor"
            strokeWidth={1.2}
          />
        ))}
    </g>
  );
}

/** The drops on their way up, slow in the wide foot and fast in the narrow top. */
function Drops({ tree, phase }: { tree: Tree; phase: number }) {
  return (
    <g>
      {Array.from({ length: DROPS }, (_, k) => {
        const share = climbed((phase + k / DROPS) % 1);
        return (
          <circle
            key={k}
            cx={SCENE.trunk}
            cy={treeY(share * tree.height_m)}
            r={2}
            className="fill-surface"
            stroke="currentColor"
            strokeWidth={0.8}
          />
        );
      })}
    </g>
  );
}

/** The roots, the ground and the soil's own pull written under it. */
function Ground({ tall, soil }: { tall: number; soil: string }) {
  const { trunk: x, ground } = SCENE;
  const reach = 16 + tall / 8;
  return (
    <g>
      <path
        d={`M${x},${ground} q${-reach * 0.4},6 ${-reach},9 M${x},${ground} q${reach * 0.4},6 ${reach},9 M${x},${ground} v13`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      <line x1={8} y1={ground} x2={250} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      <text x={x} y={ground + 32} fontSize={13} textAnchor="middle" className="fill-current">
        {soil}
      </text>
    </g>
  );
}

/** A lens: a round window with its name above and a line under it, joined to the place it shows. */
function Lens({
  y,
  to,
  title,
  note,
  children,
}: {
  y: number;
  to: readonly [number, number];
  title: string;
  note: string;
  children: ReactNode;
}) {
  const clip = `tree-lens-${y}`;
  return (
    <g>
      <line x1={LENS.x - LENS.r} y1={y} x2={to[0]} y2={to[1]} stroke="currentColor" strokeOpacity={0.5} />
      <defs>
        <clipPath id={clip}>
          <circle cx={LENS.x} cy={y} r={LENS.r} />
        </clipPath>
      </defs>
      <circle cx={LENS.x} cy={y} r={LENS.r} className="fill-surface" />
      <g clipPath={`url(#${clip})`}>{children}</g>
      <circle cx={LENS.x} cy={y} r={LENS.r} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={LENS.x} y={y - LENS.r - 7} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {title}
      </text>
      <text x={LENS.x} y={y + LENS.r + 16} fontSize={12} textAnchor="middle" className="fill-current">
        {note}
      </text>
    </g>
  );
}

/** The pore in the leaf's wall: its meniscus the deeper the more of its hold is used, the vapour leaving above. */
function Pore({ shown, evaporation, phase }: { shown: TreeFigures; evaporation: number; phase: number }) {
  const hue = useChartHue();
  const { x, pore: y, r } = LENS;
  const half = 26;
  const gone = shown.state === "slips";
  const sag = Math.min(1, shown.top_bar / shown.hold_bar) * half;
  const edge = gone ? y + 40 : y - 14;
  const vapour = shown.state === "holds" ? Math.round(3 + 5 * evaporation) : 0;
  return (
    <g>
      <path
        d={`M${x - half},${edge} Q${x},${edge + 2 * sag} ${x + half},${edge} V${y + r} H${x - half} Z`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.6}
        stroke={hue(WATER_HUE)}
        strokeWidth={2}
      />
      {[-1, 1].map((side) => (
        <rect
          key={side}
          x={side < 0 ? x - r : x + half}
          y={y - 14}
          width={r - half}
          height={r + 14}
          className="fill-current"
          fillOpacity={0.35}
        />
      ))}
      {evaporation > 0 &&
        Array.from({ length: vapour }, (_, k) => {
          const rise = (phase * 6 + k / vapour) % 1;
          return (
            <circle
              key={k}
              cx={x + ((k * 17) % 41) - 20 + 6 * Math.sin(rise * 6 + k)}
              cy={y - 16 - rise * 56}
              r={2}
              fill={hue(WATER_HUE)}
              fillOpacity={1 - rise}
            />
          );
        })}
    </g>
  );
}

/** The tube at the trunk's foot: the thread between its walls and what drifts up in it. */
function Tube({ shown, phase }: { shown: TreeFigures; phase: number }) {
  const hue = useChartHue();
  const { x, tube: y, r } = LENS;
  // Drawn to one scale at every setting: 63 µm are 44 units across.
  const half = Math.min(r - 8, Math.max(10, shown.base_um * 0.35));
  return (
    <g>
      <rect x={x - r} y={y - r} width={2 * r} height={2 * r} className="fill-current" fillOpacity={0.22} />
      <rect x={x - half} y={y - r} width={2 * half} height={2 * r} className="fill-surface" />
      <rect x={x - half} y={y - r} width={2 * half} height={2 * r} fill={hue(WATER_HUE)} fillOpacity={0.6} />
      {Array.from({ length: 7 }, (_, k) => {
        const rise = (phase * 3 + k / 7) % 1;
        return (
          <circle
            key={k}
            cx={x + (((k * 23) % 7) / 3 - 1) * (half - 5)}
            cy={y + r - rise * 2 * r}
            r={2.4}
            className="fill-surface"
          />
        );
      })}
      {shown.state === "tears" && (
        <ellipse cx={x} cy={y} rx={half - 1} ry={26} className="fill-surface" stroke={hue(WATER_HUE)} strokeWidth={2} />
      )}
    </g>
  );
}

/**
 * The tree to its height beside a pump's ten metres, its trunk the redder the
 * stronger the pull, drops on their way up; and two lenses, the pore in a leaf
 * at the top with its meniscus and the tube at the foot. Where the threads give,
 * bubbles sit in the trunk, or the thread has slipped down from its pore.
 */
export function SceneView({ tree, shown, phase }: TreeScene) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.tree.scene.${key}`, values);
  const top = treeY(tree.height_m);
  const tall = SCENE.ground - top;
  const pump = treeY(suctionM());
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tree.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[50, 100, 150, 200].map((m) => (
        <g key={m}>
          <line x1={8} y1={treeY(m)} x2={14} y2={treeY(m)} stroke="currentColor" />
          <text x={18} y={treeY(m) + 4} fontSize={11} className="fill-current">
            {`${m} m`}
          </text>
        </g>
      ))}
      <line x1={8} y1={SCENE.ground} x2={8} y2={treeY(HIGHEST_M)} stroke="currentColor" />
      <Crown tall={tall} />
      <Trunk tree={tree} shown={shown} />
      {shown.state === "holds" && tree.evaporation > 0 && <Drops tree={tree} phase={phase} />}
      <line x1={8} y1={pump} x2={250} y2={pump} stroke="currentColor" strokeDasharray="4 3" />
      <text x={158} y={pump + 11.5} fontSize={11} className="fill-current">
        {s("pump", { m: n(suctionM(), 0) })}
      </text>
      <Ground tall={tall} soil={s("soil", { bar: n(tree.soil_bar) })} />
      {/* Left of the lens's line, and over the pump's for a tree lower than it. */}
      <text
        x={SCENE.trunk + 10}
        y={Math.min(top - 10, pump - 6)}
        fontSize={14}
        fontWeight={700}
        textAnchor="end"
        className="fill-current"
      >
        {s("pull", { bar: n(shown.top_bar) })}
      </text>
      <Lens
        y={LENS.pore}
        to={[SCENE.trunk + 5, top + 2]}
        title={s("pore", { nm: n(tree.pore_nm, 0) })}
        note={s("holds", { bar: n(shown.hold_bar, shown.hold_bar < 100 ? 1 : 0) })}
      >
        <Pore shown={shown} evaporation={tree.evaporation} phase={phase} />
      </Lens>
      <Lens
        y={LENS.tube}
        to={[SCENE.trunk + trunkHalf(tall, 0), SCENE.ground - Math.min(30, tall / 2)]}
        title={s("tube", { um: n(shown.base_um, 0) })}
        note={s("rises", { m: n(shown.base_rise_m, 2) })}
      >
        <Tube shown={shown} phase={phase} />
      </Lens>
    </svg>
  );
}

/** The chart's frame, in its own units: the pull along, the height up. */
const CHART = { width: 340, height: 232, left: 34, right: 328, base: 198, top: 18, bar: 26 };

/**
 * The pull at the leaves over their height: with the leaves shut (dashed) and
 * now, the redwoods' readings predawn and at midday, where the threads give, and
 * the tree's own top.
 */
export function PullChart({ tree, shown }: { tree: Tree; shown: TreeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tree.chart.${key}`);
  const tallest = Math.max(140, Math.ceil(tree.height_m / 20) * 20);
  const x = (bar: number) => CHART.left + (Math.min(bar, CHART.bar) / CHART.bar) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / tallest) * (CHART.base - CHART.top);
  const heights = Array.from({ length: 57 }, (_, k) => 1 + (k / 56) * (tallest - 1));
  const line = (evaporation: number) =>
    heights
      .map((m) => [topBar({ ...tree, evaporation, height_m: m }), m] as const)
      .filter(([bar]) => bar <= CHART.bar)
      .map(([bar, m]) => `${x(bar).toFixed(1)},${y(m).toFixed(1)}`)
      .join(" ");
  const gives = shown.bears_bar;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tree.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 5, 10, 15, 20, 25].map((bar) => (
        <text key={bar} x={x(bar)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {bar}
        </text>
      ))}
      {[50, 100, 150, 200]
        .filter((m) => m <= tallest)
        .map((m) => (
          <text key={m} x={CHART.left - 4} y={y(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {m}
          </text>
        ))}
      <rect
        x={x(gives)}
        y={CHART.top}
        width={CHART.right - x(gives)}
        height={CHART.base - CHART.top}
        fill={hue(PULL_HUE)}
        fillOpacity={0.14}
      />
      <line x1={x(gives)} y1={CHART.top} x2={x(gives)} y2={CHART.base} stroke={hue(PULL_HUE)} strokeWidth={1.5} />
      <polyline points={line(0)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={1.6} strokeDasharray="5 3" />
      <polyline points={line(tree.evaporation)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.2} />
      {MEASURED.map(([m, predawn, midday]) => (
        <g key={m} stroke="currentColor" strokeWidth={1.2}>
          <rect x={x(predawn) - 3} y={y(m) - 3} width={6} height={6} className="fill-surface" />
          <rect x={x(midday) - 3} y={y(m) - 3} width={6} height={6} className="fill-current" />
        </g>
      ))}
      <circle cx={x(shown.top_bar)} cy={y(tree.height_m)} r={6} fill="none" stroke={hue(PULL_HUE)} strokeWidth={2.4} />
      <text x={CHART.right} y={CHART.top - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${c("gives")} ${formatNumber(gives, gives < TEARS_BAR ? 1 : 0, locale)} bar`}
      </text>
      <text x={CHART.right} y={CHART.height - 7} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_pull")}
      </text>
      <text x={4} y={CHART.top - 6} fontSize={9} className="fill-current">
        {c("axis_height")}
      </text>
    </svg>
  );
}

/** The trick's four columns, in their own units: 120 m reach the top. */
const TRICK = { width: 340, height: 214, base: 176, top: 24, reach: 120, half: 9 };
const COLUMNS = { pump: 66, tube: 140, fine: 214, tree: 288 };

/**
 * Four ways to get water up, to one scale: a suction pump, the trunk's wide tube
 * and the finest one by themselves, and the wide tube closed at the top by a wall
 * with pores, which is full to the treetop and would carry far more.
 */
export function TrickView({ tree, shown }: { tree: Tree; shown: TreeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string, values?: Record<string, string>) => t(`experiments.tree.trick.${key}`, values);
  const y = (m: number) => TRICK.base - (Math.min(m, TRICK.reach) / TRICK.reach) * (TRICK.base - TRICK.top);
  const n = (v: number, digits: number) => `${formatNumber(v, digits, locale)} m`;
  const top = y(tree.height_m);
  const columns = [
    { key: "pump", x: COLUMNS.pump, m: suctionM(), digits: 0, half: TRICK.half },
    { key: "tube", x: COLUMNS.tube, m: shown.base_rise_m, digits: 2, half: TRICK.half },
    { key: "fine", x: COLUMNS.fine, m: shown.tip_rise_m, digits: 1, half: 2 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.tree.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={12} y1={top} x2={TRICK.width - 12} y2={top} stroke="currentColor" strokeDasharray="4 3" />
      <text x={12} y={top - 5} fontSize={9} className="fill-current">
        {k("treetop", { m: formatNumber(tree.height_m, 0, locale) })}
      </text>
      {columns.map(({ key, x, m, digits, half }) => (
        <g key={key}>
          <rect
            x={x - half}
            y={y(m)}
            width={2 * half}
            height={TRICK.base - y(m)}
            fill={hue(WATER_HUE)}
            fillOpacity={0.7}
          />
          <path
            d={`M${x - half},${TRICK.base} V${top} M${x + half},${TRICK.base} V${top}`}
            stroke="currentColor"
            strokeOpacity={0.6}
          />
          <text x={x + half + 4} y={y(m) - 4} fontSize={10} fontWeight={600} className="fill-current">
            {n(m, digits)}
          </text>
        </g>
      ))}
      <rect
        x={COLUMNS.tree - TRICK.half}
        y={top}
        width={2 * TRICK.half}
        height={TRICK.base - top}
        fill={hue(WATER_HUE)}
        fillOpacity={0.7}
      />
      <path
        d={`M${COLUMNS.tree - TRICK.half},${TRICK.base} V${top} M${COLUMNS.tree + TRICK.half},${TRICK.base} V${top}`}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {/* The wall with its pores: the one narrow place. */}
      <line
        x1={COLUMNS.tree - TRICK.half - 2}
        y1={top}
        x2={COLUMNS.tree + TRICK.half + 2}
        y2={top}
        stroke={hue(PULL_HUE)}
        strokeWidth={5}
        strokeDasharray="3 1.4"
      />
      <text x={COLUMNS.tree} y={top - 9} fontSize={10} fontWeight={600} textAnchor="middle" className="fill-current">
        {k("bears", { m: formatNumber(shown.pore_rise_m, 0, locale) })}
      </text>
      <line x1={12} y1={TRICK.base} x2={TRICK.width - 12} y2={TRICK.base} stroke="currentColor" strokeWidth={2} />
      {(["pump", "tube", "fine", "tree"] as const).map((key) => (
        <text
          key={key}
          x={COLUMNS[key]}
          y={TRICK.base + 15}
          fontSize={9.5}
          textAnchor="middle"
          className="fill-current"
        >
          <tspan x={COLUMNS[key]}>{k(`${key}_1`)}</tspan>
          <tspan x={COLUMNS[key]} dy={12}>
            {k(`${key}_2`)}
          </tspan>
        </text>
      ))}
    </svg>
  );
}
