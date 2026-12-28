/**
 * The drawings of the flying buttress's page: `ChurchView`, `TurnedChart`.
 *
 * Apart from `buttress-page.tsx` (the size limits): the page holds the state and the play, `buttress-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/buttress.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARM_FALL_M,
  ARM_KN,
  ARM_SPAN_M,
  TOP_M,
  TURNED_M,
  figures,
  type ButtressFigures,
  type Setup,
} from "./simulate/buttress";
import { STAGE, VIEW_FRAME } from "./stage";

/** The church in its own units: 8 a metre, the ground, the middle of the nave; its half width, m. */
const SCENE = { width: 400, height: 350, perM: 8, ground: 292, middle: 84, nave: 9 };
/** The vault, m from the level of the push: where it springs, and its peak. */
const VAULT = { springs: -2, peak: 6 } as const;
/** The pinnacle: as deep as this, m, and as tall as this at the greatest weight, kN; its height goes with the weight's root. */
const PINNACLE = { deep: 2, tall: 8.5, most: 600 } as const;
/** How far a toppling block is shown leaning, degrees, and a sliding one shifted, units. */
const LEAN_DEG = 5;
const SHIFT = 12;
const STAND_HUE = 0;
const FALL_HUE = 1;
const PUSH_HUE = 2;

type Point = readonly [number, number];
const path = (points: readonly Point[]) => points.map(([x, y]) => `${x},${y}`).join(" ");

/** A height above the ground as the drawing has it. */
const up = (metres: number) => SCENE.ground - metres * SCENE.perM;

/** The arm's outline and the line of thrust in it, from the wall's outer face at `x0` down to the pier. */
function armOf(setup: Setup, x0: number): { outline: Point[]; line: Point[] } {
  const steps = Array.from({ length: 21 }, (_, k) => k / 20);
  const x = (u: number) => x0 + u * ARM_SPAN_M * SCENE.perM;
  const chord = (u: number) => setup.foot_m + ARM_FALL_M * (1 - u);
  const bow = (u: number) => 4 * u * (1 - u);
  // Under its own weight, spread evenly over the span, the line of thrust is a parabola over the chord.
  const rise = (ARM_KN * ARM_SPAN_M) / (8 * setup.thrust_kn);
  const above = steps.map((u): Point => [x(u), up(chord(u) + 1.9)]);
  const below = steps.map((u): Point => [x(u), up(chord(u) - 2 + 1.6 * bow(u))]);
  return {
    outline: [...above, ...below.reverse()],
    line: steps.map((u) => [x(u), up(chord(u) + rise * bow(u))]),
  };
}

/** The nave's vault and the wall on the far side. */
function Nave({ push, wall }: { push: number; wall: number }) {
  const { middle, nave, perM } = SCENE;
  const [left, right] = [middle - nave * perM, middle + nave * perM];
  const springs = up(push + VAULT.springs);
  const peak = up(push + VAULT.peak);
  const bend = peak + 14;
  return (
    <g>
      <rect
        x={left - wall * perM}
        y={up(push + TOP_M)}
        width={wall * perM}
        height={(push + TOP_M) * perM}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <path
        d={`M${left} ${springs} Q${left + 6} ${bend} ${middle} ${peak} Q${right - 6} ${bend} ${right} ${springs}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeWidth={5}
      />
    </g>
  );
}

/** What has cracked off behind the block, and the block as it goes over or slides off, dashed. */
function Failing({ shown, inner, outer, top }: { shown: ButtressFigures; inner: number; outer: number; top: number }) {
  const hue = useChartHue();
  const { crack_m: crack, leaves_m: leaves } = shown;
  if (shown.outcome === "slides") {
    const at = shown.line[0][0];
    const slab: Point[] = [
      [inner, up(at)],
      [inner, up(top)],
      [outer, up(top)],
      [outer, up(at)],
    ];
    return (
      <polygon
        points={path(slab)}
        transform={`translate(${SHIFT} 0)`}
        fill="none"
        stroke={hue(FALL_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
    );
  }
  if (crack === null) return null;
  const foot: Point = leaves === null ? [outer - shown.bearing_m * SCENE.perM, SCENE.ground] : [outer, up(leaves)];
  const wedge: Point[] = [[inner, up(crack)], foot, ...(leaves === null ? [] : [[outer, SCENE.ground] as const])];
  const body: Point[] = [[inner, up(crack)], [inner, up(top)], [outer, up(top)], foot];
  return (
    <g>
      <polygon points={path([...wedge, [inner, SCENE.ground]])} fill="var(--bg-surface-2)" fillOpacity={0.6} />
      <line
        x1={inner}
        y1={up(crack)}
        x2={foot[0]}
        y2={foot[1]}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="2 3"
      />
      {leaves !== null && (
        <g>
          <polygon
            points={path(body)}
            transform={`rotate(${LEAN_DEG} ${foot[0]} ${foot[1]})`}
            fill="none"
            stroke={hue(FALL_HUE)}
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <circle cx={foot[0]} cy={foot[1]} r={4.5} fill={hue(FALL_HUE)} />
        </g>
      )}
    </g>
  );
}

/** The two rows under the ground: the push and what is borne, and the names of the line and the crack. */
function Legend({ setup, shown, colour }: { setup: Setup; shown: ButtressFigures; colour: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.buttress.scene.${key}`);
  const kn = (value: number) => `${formatNumber(value, 0, locale)}\u00a0kN`;
  const [one, two] = [SCENE.ground + 24, SCENE.ground + 46];
  return (
    <g fontSize={13} className="fill-current">
      <circle cx={16} cy={one - 4} r={5} fill={hue(PUSH_HUE)} />
      <text x={30} y={one}>{`${s("push")} ${kn(setup.thrust_kn)}`}</text>
      <text x={206} y={one}>{`${s("bears")} ${kn(shown.bears_kn)}`}</text>
      <line x1={8} y1={two - 4} x2={24} y2={two - 4} stroke={colour} strokeWidth={3.5} />
      <text x={30} y={two}>
        {s("line")}
      </text>
      <line x1={206} y1={two - 4} x2={226} y2={two - 4} stroke="currentColor" strokeWidth={2} strokeDasharray="2 3" />
      <text x={232} y={two}>
        {s("crack")}
      </text>
    </g>
  );
}

/**
 * A slice through the church, to scale but for the pinnacle: the nave under its vault, the wall, and, where there is one, the arm over the
 * aisle and the pier. The arrow is the vault's push; the thick line the line of thrust through the stone, down to the ground or to
 * where it leaves the stone.
 */
export function ChurchView({ setup, shown }: { setup: Setup; shown: ButtressFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { perM, ground } = SCENE;
  const push = setup.foot_m + ARM_FALL_M;
  const face = SCENE.middle + SCENE.nave * perM;
  const back = face + setup.wall_m * perM;
  const armed = setup.way === "arm";
  const inner = armed ? back + ARM_SPAN_M * perM : face;
  const depth = armed ? setup.depth_m : setup.wall_m;
  const outer = inner + depth * perM;
  const top = (armed ? setup.foot_m : push) + TOP_M;
  const arm = armOf(setup, back);
  const falls = shown.outcome === "topples" || shown.outcome === "slides";
  const colour = hue(falls ? FALL_HUE : STAND_HUE);
  const line: Point[] = shown.line.map(([height, place]) => [outer - place * perM, up(height)]);
  const tall = PINNACLE.tall * Math.sqrt(setup.pinnacle_kn / PINNACLE.most);
  const half = (PINNACLE.deep * perM) / 2;
  const centre = (inner + outer) / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.buttress.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Nave push={push} wall={setup.wall_m} />
      <g fill="currentColor" fillOpacity={0.35}>
        <rect x={face} y={up(push + TOP_M)} width={back - face} height={(push + TOP_M) * perM} />
        {armed && <polygon points={path(arm.outline)} />}
        {armed && <rect x={inner} y={up(top)} width={outer - inner} height={top * perM} />}
        {armed && tall > 0 && (
          <polygon
            points={path([
              [centre - half, up(top)],
              [centre - half, up(top + tall / 3)],
              [centre, up(top + tall)],
              [centre + half, up(top + tall / 3)],
              [centre + half, up(top)],
            ])}
          />
        )}
      </g>
      <Failing shown={shown} inner={inner} outer={outer} top={top} />
      <polyline
        points={path(armed ? [[face, up(push)], ...arm.line, ...line] : [[face, up(push)], ...line])}
        fill="none"
        stroke={colour}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <line x1={face - 46} y1={up(push)} x2={face - 8} y2={up(push)} stroke={hue(PUSH_HUE)} strokeWidth={4} />
      <polygon
        points={path([
          [face, up(push)],
          [face - 11, up(push) - 6],
          [face - 11, up(push) + 6],
        ])}
        fill={hue(PUSH_HUE)}
      />
      {/* A person of 1.75 m, for the scale. */}
      <g fill="currentColor">
        <circle cx={SCENE.middle} cy={up(1.6)} r={1.7} />
        <rect x={SCENE.middle - 1.6} y={up(1.35)} width={3.2} height={1.35 * perM} rx={1.5} />
      </g>
      {/* On both sides beyond the scene: its frame can be wider. */}
      <line x1={-SCENE.width} y1={ground} x2={2 * SCENE.width} y2={ground} stroke="currentColor" strokeWidth={2} />
      <Legend setup={setup} shown={shown} colour={colour} />
    </svg>
  );
}

/** The trick's chart: the depth over which the stone is spread, 0 to 7 m, and the push it bears, naught to 800 kN. */
const CHART = { width: 400, height: 260, left: 44, right: 384, top: 34, base: 208, deepest: 7, most: 800 };
/** The depths whose points are written out, and where their figures stand. */
const MARKED = [
  { depth: 1, dx: 0, dy: -12 },
  { depth: 5, dx: -30, dy: -12 },
] as const;

/** The largest push one and the same stone bears, spread along the wall or stood across it, and the vault's push beside it. */
export function TurnedChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.buttress.chart.${key}`);
  const kn = figures(setup).turned_kn;
  const x = (depth: number) => CHART.left + (depth / CHART.deepest) * (CHART.right - CHART.left);
  const y = (push: number) => CHART.base - (push / CHART.most) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.buttress.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 200, 400, 600, 800].map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {[1, 2, 3, 4, 5, 6, 7].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {c("bears")}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {c("depth")}
      </text>
      <line
        x1={CHART.left}
        y1={y(setup.thrust_kn)}
        x2={CHART.right}
        y2={y(setup.thrust_kn)}
        stroke={hue(PUSH_HUE)}
        strokeWidth={2}
        strokeDasharray="7 4"
      />
      <text x={CHART.left + 6} y={y(setup.thrust_kn) - 6} fontSize={12} className="fill-current">
        {c("push")}
      </text>
      <polyline
        points={path(TURNED_M.map((depth, k) => [x(depth), y(kn[k])]))}
        fill="none"
        stroke={hue(STAND_HUE)}
        strokeWidth={2.5}
      />
      {MARKED.map(({ depth, dx, dy }) => {
        const push = kn[TURNED_M.indexOf(depth)];
        return (
          <g key={depth}>
            <circle cx={x(depth)} cy={y(push)} r={5} fill={hue(STAND_HUE)} />
            <text x={x(depth) + dx} y={y(push) + dy} fontSize={12} textAnchor="middle" className="fill-current">
              {`${formatNumber(push, 0, locale)}\u00a0kN`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
