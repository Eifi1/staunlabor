/**
 * The drawings of the tree's page: `SceneView`, `LoadChart`.
 *
 * Apart from `treewind-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `treewind-sections.tsx` the text below it. Every number drawn is the port's (`simulate/treewind.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, load, WIND_MS, type Tree, type TreeFigures } from "./simulate/treewind";
import { STAGE, VIEW_FRAME } from "./stage";

const TREE_HUE = 2;
const STIFF_HUE = 1;
const WIND_HUE = 0;
const KMH = 3.6;

/** The scene in its own units: a metre, the ground, and where the two trees stand. */
const SCENE = { width: 600, height: 306, perM: 5.6, ground: 250, stiff: 52, gives: 342 } as const;
/** How far the top leans at the limit, a share of the height; how a felled tree lies, degrees; the stump, units. */
const LEAN = { most: 0.16, lies: 81, stump: 9 } as const;
/** The wind's streaks: their heights, and their way in units for the wind squared (rising steadily, it is its integral). */
const STREAKS = { y: [48, 82, 116, 150, 184, 218], way: 1.5, wide: 660 } as const;

/** Lines that lengthen and move on with the wind. */
function Streaks({ wind }: { wind: number }) {
  const hue = useChartHue();
  if (wind <= 0) return null;
  return (
    <g stroke={hue(WIND_HUE)} strokeOpacity={0.45} strokeWidth={2} strokeLinecap="round" aria-hidden>
      {STREAKS.y.flatMap((y, row) =>
        [0, 1, 2].map((k) => {
          const x = ((row * 97 + k * 220 + STREAKS.way * wind ** 2) % STREAKS.wide) - 60;
          return <line key={`${row}-${k}`} x1={x} y1={y} x2={x + 6 + 1.6 * wind} y2={y} />;
        }),
      )}
    </g>
  );
}

/** One tree, its foot at the origin and up as minus y: a trunk that leans and a crown `slim` times its width at rest;
 *  over its limit it lies, off its stump or with its roots in the air. */
function DrawnTree({
  tree,
  shown,
  share,
  slim,
  hue,
}: {
  tree: Tree;
  shown: TreeFigures;
  share: number;
  slim: number;
  hue: string;
}) {
  const down = share >= 1;
  const tall = tree.height_m * SCENE.perM;
  const depth = shown.depth_m * SCENE.perM;
  const half = (shown.width_m * SCENE.perM * slim) / 2;
  const lean = down ? 0 : LEAN.most * tall * share;
  const at = (up: number) => lean * (up / tall) ** 2;
  const [foot, middle] = [tall - depth, tall - depth / 2];
  const trunk = `M0,0 Q0,${-tall / 2} ${lean},${-tall}`;
  // The curve's control point, so that the crown is as wide as it should be half-way up.
  const side = (s: 1 | -1) => `${at(middle) + s * 1.72 * half},${-middle}`;
  const leaves = `M${lean},${-tall} Q${side(1)} ${at(foot) + half * 0.55},${-foot} L${at(foot) - half * 0.55},${-foot} Q${side(-1)} ${lean},${-tall} Z`;
  const thick = 2 + tree.diameter_cm / 10;
  const roots = 8 + tree.diameter_cm / 4;
  const snapped = down && shown.snaps;
  return (
    <g>
      {snapped && <line y2={-LEAN.stump} stroke="currentColor" strokeWidth={thick} />}
      <g transform={down ? `translate(0,${snapped ? -LEAN.stump : 0}) rotate(${LEAN.lies})` : undefined}>
        {!snapped && <ellipse rx={roots} ry={5} fill="currentColor" fillOpacity={0.6} />}
        <path d={trunk} fill="none" stroke="currentColor" strokeWidth={thick} />
        <path d={leaves} fill={hue} fillOpacity={0.55} stroke={hue} strokeWidth={1.5} />
      </g>
    </g>
  );
}

/** What a tree is and how it fares, under it. */
function Caption({ x, name, state, hue }: { x: number; name: string; state: string; hue: string }) {
  return (
    <>
      <text x={x} y={274} fontSize={15} fontWeight={600} fill={hue}>
        {name}
      </text>
      <text x={x} y={295} fontSize={15} className="fill-current">
        {state}
      </text>
    </>
  );
}

/** Twice the same tree in the same wind: on the left with a crown that stays stiff, on the right with one that folds;
 *  each leans with its load and lies once the load passes what trunk or roots hold. */
export function SceneView({ tree }: { tree: Tree }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(tree);
  const limit = shown.limit_nm;
  const w = (key: string, o?: Record<string, string>) => t(`experiments.treewind.scene.${key}`, o);
  const twins = [
    { key: "stiff", x: SCENE.stiff, share: shown.stiff_load_nm / limit, slim: 1, colour: hue(STIFF_HUE) },
    {
      key: "gives",
      x: SCENE.gives,
      share: shown.load_nm / limit,
      slim: shown.drag / shown.stiff_drag,
      colour: hue(TREE_HUE),
    },
  ] as const;
  const state = (share: number) =>
    share >= 1
      ? w(shown.snaps ? "snapped" : "uprooted")
      : w("stands", { percent: formatNumber(Math.min(99, 100 * share), 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.treewind.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Streaks wind={tree.wind_ms} />
      {twins.map(({ key, x, share, slim, colour }) => (
        <g key={key} transform={`translate(${x},${SCENE.ground})`}>
          <DrawnTree tree={tree} shown={shown} share={share} slim={slim} hue={colour} />
        </g>
      ))}
      <rect y={SCENE.ground} width={SCENE.width} height={SCENE.height - SCENE.ground} fill="var(--bg-surface-2)" />
      <line y1={SCENE.ground} x2={SCENE.width} y2={SCENE.ground} stroke="currentColor" strokeWidth={2} />
      {twins.map(({ key, x, share, colour }) => (
        <Caption key={key} x={x - 40} name={w(key)} state={state(share)} hue={colour} />
      ))}
      <text x={12} y={24} fontSize={16} fontWeight={600} fill={hue(WIND_HUE)}>
        {`${w("wind", { kmh: formatNumber(KMH * tree.wind_ms, 0, locale) })} →`}
      </text>
    </svg>
  );
}

/** The chart: its frame, its axes' ends and marks (km/h and kN m), and how many pieces a curve has. */
const CHART = { width: 320, height: 214, left: 34, right: 308, base: 176, top: 26, most: 160, pieces: 60 } as const;
const TICKS = { wind: [0, 50, 100, 150], load: [0, 50, 100, 150] } as const;

/** The load on both trees over the wind, against what the weaker of trunk and roots holds: where each curve crosses the
 *  line, that tree goes down. */
export function LoadChart({ tree }: { tree: Tree }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(tree);
  const limit = shown.limit_nm / 1000;
  const fastest = KMH * WIND_MS[1];
  const x = (kmh: number) => CHART.left + (kmh / fastest) * (CHART.right - CHART.left);
  const y = (knm: number) => CHART.base - (knm / CHART.most) * (CHART.base - CHART.top);
  const curve = (stiff: boolean) =>
    Array.from({ length: CHART.pieces + 1 }, (_, k) => {
      const wind = (WIND_MS[1] * k) / CHART.pieces;
      return { kmh: KMH * wind, knm: load(tree, wind, stiff) / 1000 };
    })
      .filter((point) => point.knm <= CHART.most)
      .map((point) => `${x(point.kmh).toFixed(1)},${y(point.knm).toFixed(1)}`)
      .join(" ");
  const words = (key: string) => t(`experiments.treewind.chart.${key}`);
  const falls = [
    { key: "stiff", kmh: KMH * shown.stiff_stands_ms, colour: hue(STIFF_HUE) },
    { key: "gives", kmh: KMH * shown.stands_ms, colour: hue(TREE_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.treewind.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(limit)} x2={CHART.right} y2={y(limit)} stroke="currentColor" strokeDasharray="5 4" />
      <text x={CHART.left + 5} y={y(limit) - 5} fontSize={9.5} className="fill-current">
        {words("limit")}
      </text>
      {falls.map(({ key, kmh, colour }) => (
        <g key={key}>
          <polyline points={curve(key === "stiff")} fill="none" stroke={colour} strokeWidth={2.5} />
          <line x1={x(kmh)} y1={y(limit)} x2={x(kmh)} y2={CHART.base} stroke={colour} strokeDasharray="2 3" />
          <circle cx={x(kmh)} cy={y(limit)} r={4} fill={colour} />
          <text x={x(kmh) + 4} y={CHART.base - 6} fontSize={9.5} fontWeight={600} fill={colour}>
            {formatNumber(kmh, 0, locale)}
          </text>
        </g>
      ))}
      <text x={x(104)} y={y(147)} fontSize={9.5} fontWeight={600} textAnchor="end" fill={hue(STIFF_HUE)}>
        {words("stiff")}
      </text>
      <text x={CHART.right} y={y(70)} fontSize={9.5} fontWeight={600} textAnchor="end" fill={hue(TREE_HUE)}>
        {words("gives")}
      </text>
      <text x={4} y={12} fontSize={9.5} className="fill-current">
        {words("axis")}
      </text>
      {TICKS.load.map((knm) => (
        <text key={knm} x={CHART.left - 5} y={y(knm) + 3} fontSize={9.5} textAnchor="end" className="fill-current">
          {formatNumber(knm, 0, locale)}
        </text>
      ))}
      {TICKS.wind.map((kmh) => (
        <text key={kmh} x={x(kmh)} y={CHART.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
          {formatNumber(kmh, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={9.5} textAnchor="end" className="fill-current">
        {words("foot")}
      </text>
    </svg>
  );
}
