/**
 * The drawings of the wing's page: `SceneView`, `LiftChart`, `TrickView`.
 *
 * Apart from `wing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `wing-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/wing.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANGLE_DEG,
  MEASURED,
  SAMPLE,
  figures,
  liftCl,
  outline,
  path,
  storyCl,
  ways,
  type Point,
  type Wing,
  type WingFigures,
} from "./simulate/wing";
import { STAGE, VIEW_FRAME } from "./stage";

const ABOVE_HUE = 0;
const BELOW_HUE = 3;
const STORY_HUE = 4;
/** The ground behind words that dust or a curve runs through. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** The scene in its own units: so many a chord, the wing's middle, an arrow a lift coefficient. */
const SCENE = { width: 560, height: 320, chord: 188, x: 226, y: 150, arrow: 40 };
/** The grains of a row, in chords of undisturbed wind off the dividing line, on each side of it. */
const GRAINS = [0.01, 0.06, 0.14, 0.24, 0.36, 0.5, 0.66];
/** How far behind the wing's middle a grain is followed (out of the picture), and the time
 *  between two rows, in the wind's times for a chord. */
const UNTIL = 1.85;
const PERIOD = 0.6;

const placed = ([x, y]: Point): string =>
  `${(SCENE.x + x * SCENE.chord).toFixed(1)},${(SCENE.y - y * SCENE.chord).toFixed(1)}`;

/** Where a grain is at an age, between two samples of its path; nowhere once it has left. */
function grainAt(points: readonly Point[], age: number): Point | null {
  const k = Math.floor(age / SAMPLE);
  if (k + 1 >= points.length) return null;
  const share = age / SAMPLE - k;
  const [a, b] = [points[k], points[k + 1]];
  return [a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1])];
}

/** One row's grains on one side of the wing, joined by the line they set out on. */
function HalfRow({ grains, hue }: { grains: Point[]; hue: string }) {
  return (
    <g>
      <polyline points={grains.map(placed).join(" ")} fill="none" stroke={hue} strokeWidth={1.4} strokeOpacity={0.7} />
      {grains.map((grain, i) => {
        const [cx, cy] = placed(grain).split(",");
        return <circle key={i} cx={cx} cy={cy} r={3} fill={hue} />;
      })}
    </g>
  );
}

/** The two grains nearest the wing, once both are past it: how far apart they have come. */
function Gap({ above, below, rear }: { above: Point | null; below: Point | null; rear: number }) {
  if (!above || !below || Math.min(above[0], below[0]) < rear) return null;
  return (
    <polyline
      points={[above, below].map(placed).join(" ")}
      stroke="currentColor"
      strokeWidth={3}
      fill="none"
      data-testid="gap"
    />
  );
}

/** The dust's paths past a wing, above and below, each from the wing outwards. */
function usePaths({ angle_deg, camber_pct, thickness_pct }: Wing) {
  return useMemo(() => {
    // The paths are in chords and in the wind's own times: its speed does not change them.
    const wing = { angle_deg, camber_pct, thickness_pct, speed_m_s: 30 };
    const side = (sign: number) => GRAINS.map((grain) => path(wing, sign * grain, UNTIL));
    return { above: side(1), below: side(-1), shape: outline(wing) };
  }, [angle_deg, camber_pct, thickness_pct]);
}

/** The lift on the wing as an arrow, up or down, with its kilograms a square metre. */
function LiftArrow({ shown, words }: { shown: WingFigures; words: string }) {
  const long = shown.cl * SCENE.arrow;
  const x = SCENE.x - 0.22 * SCENE.chord;
  const tip = SCENE.y - long;
  const back = long > 0 ? 9 : -9;
  // Clear of the wing even where the lift is small and the wing thick and bent; the arrow of the
  // sliders' greatest lift, 3.15, still ends inside the picture.
  const wordsY = long >= 0 ? Math.max(36, Math.min(tip + 4, SCENE.y - 36)) : Math.max(tip + 6, SCENE.y + 46);
  return (
    <g>
      {Math.abs(long) > 12 && (
        <path
          d={`M${x},${SCENE.y} V${tip + back} M${x - 6},${tip + back} L${x},${tip} L${x + 6},${tip + back} Z`}
          stroke="currentColor"
          strokeWidth={3}
          fill="currentColor"
        />
      )}
      <text x={x + 12} y={wordsY} fontSize={15} fontWeight={600} {...HALO} className="fill-current" data-testid="load">
        {words}
      </text>
    </g>
  );
}

/**
 * The wing in the wind from the side, rows of dust let go one after another as straight lines,
 * the grains above in one colour and those below in the other; `clock` in the wind's times for
 * a chord. Behind the wing a bar joins the two grains that passed it closest.
 */
export function SceneView({ wing, shown, clock }: { wing: Wing; shown: WingFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { above, below, shape } = usePaths(wing);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wing.scene.${key}`, o);
  const longest = Math.max(...[...above, ...below].map((points) => points.length)) * SAMPLE;
  const ages = Array.from({ length: Math.ceil(longest / PERIOD) }, (_, i) => (clock % PERIOD) + i * PERIOD);
  const rear = Math.cos((wing.angle_deg * Math.PI) / 180) / 2;
  const present = (points: readonly Point[][], age: number) =>
    points.map((one) => grainAt(one, age)).filter((grain) => grain !== null);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wing.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[...above, ...below].map((points, i) => (
        <polyline
          key={i}
          points={points
            .filter((_, k) => k % 3 === 0)
            .map(placed)
            .join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.2}
        />
      ))}
      {ages.map((age, i) => (
        <g key={i}>
          <HalfRow grains={present(above, age)} hue={hue(ABOVE_HUE)} />
          <HalfRow grains={present(below, age)} hue={hue(BELOW_HUE)} />
        </g>
      ))}
      <polygon
        points={shape.map(placed).join(" ")}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      {ages.map((age, i) => (
        <Gap key={i} above={grainAt(above[0], age)} below={grainAt(below[0], age)} rear={rear} />
      ))}
      <LiftArrow shown={shown} words={`${formatNumber(shown.carries_kg, 0, locale)} kg/m²`} />
      <text x={10} y={20} fontSize={13} {...HALO} fill={hue(ABOVE_HUE)}>
        {s("above")}
      </text>
      <text x={10} y={SCENE.height - 10} fontSize={13} {...HALO} fill={hue(BELOW_HUE)}>
        {s("below")}
      </text>
      <text x={SCENE.width - 10} y={20} fontSize={13} textAnchor="end" {...HALO} className="fill-current">
        {s("wind", { speed: formatNumber(wing.speed_m_s, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart of the lift over the angle: its frame and its ends. */
const CHART = { width: 400, height: 236, left: 36, right: 388, top: 18, foot: 190 };
const CL = { low: -2, high: 3.2 };
const DEG = { low: ANGLE_DEG[0], high: 20 };

const degX = (deg: number) => CHART.left + ((deg - DEG.low) / (DEG.high - DEG.low)) * (CHART.right - CHART.left);
const clY = (cl: number) => CHART.foot - ((cl - CL.low) / (CL.high - CL.low)) * (CHART.foot - CHART.top);

/** The chart's two curves for a shape of wing: the model's lift and the story's, a corner a degree.
 *  Kept while the dust moves: they do not change from frame to frame. */
function useCurves({ camber_pct, thickness_pct }: Wing) {
  return useMemo(() => {
    const curve = (of: (at: Wing) => number) =>
      Array.from({ length: ANGLE_DEG[1] - ANGLE_DEG[0] + 1 }, (_, i) => ANGLE_DEG[0] + i)
        .map((angle_deg) => {
          const cl = of({ angle_deg, camber_pct, thickness_pct, speed_m_s: 30 });
          return `${degX(angle_deg).toFixed(1)},${clY(cl).toFixed(1)}`;
        })
        .join(" ");
    return { story: curve((at) => storyCl(...ways(at))), model: curve(liftCl) };
  }, [camber_pct, thickness_pct]);
}

/** The lift coefficient over the angle: this wing's in the model, the story's for it, and a
 *  symmetric wing's in the wind tunnel, which lets go at the end. */
export function LiftChart({ wing, shown }: { wing: Wing; shown: WingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.wing.chart.${key}`);
  const curves = useCurves(wing);
  const legend = [
    // The longest words at the top, where a much bent wing's curve comes last.
    { key: "tunnel", hue: "currentColor" },
    { key: "model", hue: hue(ABOVE_HUE) },
    { key: "story", hue: hue(STORY_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wing.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[-2, -1, 0, 1, 2, 3].map((cl) => (
        <g key={cl}>
          <line
            x1={CHART.left}
            y1={clY(cl)}
            x2={CHART.right}
            y2={clY(cl)}
            stroke="currentColor"
            strokeOpacity={cl === 0 ? 0.8 : 0.18}
          />
          <text x={CHART.left - 6} y={clY(cl) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(cl, 0, locale)}
          </text>
        </g>
      ))}
      {[-5, 0, 5, 10, 15, 20].map((deg) => (
        <text key={deg} x={degX(deg)} y={CHART.foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <polyline points={curves.story} fill="none" stroke={hue(STORY_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <polyline points={curves.model} fill="none" stroke={hue(ABOVE_HUE)} strokeWidth={2.4} />
      {MEASURED.map(([deg, cl]) => (
        <circle key={deg} cx={degX(deg)} cy={clY(cl)} r={2.8} className="fill-current" />
      ))}
      <circle
        cx={degX(wing.angle_deg)}
        cy={clY(shown.cl)}
        r={5.5}
        fill={hue(ABOVE_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {legend.map(({ key, hue: colour }, i) => (
        <g key={key}>
          <circle cx={CHART.left + 10} cy={CHART.top + 6 + 15 * i} r={3.6} fill={colour} />
          <text x={CHART.left + 18} y={CHART.top + 9.5 + 15 * i} fontSize={10} {...HALO} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 10} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}

/** The trick's three wings, at the page's wind. */
const THREE = [
  { key: "bent", wing: { angle_deg: 6, camber_pct: 4, thickness_pct: 12, speed_m_s: 30 } },
  { key: "plate", wing: { angle_deg: 5, camber_pct: 0, thickness_pct: 0, speed_m_s: 30 } },
  { key: "turned", wing: { angle_deg: 8, camber_pct: -4, thickness_pct: 12, speed_m_s: 30 } },
] as const;
const ROWS = { width: 440, height: 246, row: 78, first: 34, wing: 76, middle: 62, bars: 132, kg: 2 };

/** Three wings, and for each what the story of the longer way lets it carry and what it carries. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tr = (key: string, o?: Record<string, string>) => t(`experiments.wing.trick.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.wing.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {THREE.map(({ key, wing }, i) => {
        const y = ROWS.first + ROWS.row * i;
        const shown = figures(wing);
        const shape = outline(wing)
          .map(([px, py]) => `${(ROWS.middle + px * ROWS.wing).toFixed(1)},${(y + 14 - py * ROWS.wing).toFixed(1)}`)
          .join(" ");
        const bars = [
          { of: "story", kg: shown.story_kg, hue: hue(STORY_HUE) },
          { of: "wing", kg: shown.carries_kg, hue: hue(ABOVE_HUE) },
        ];
        return (
          <g key={key}>
            <polygon points={shape} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
            <text x={ROWS.bars} y={y - 12} fontSize={12} fontWeight={600} className="fill-current">
              {tr(key, { more: n(100 * (shown.upper / shown.lower - 1), 1) })}
            </text>
            {bars.map((bar, k) => (
              <g key={bar.of}>
                <rect x={ROWS.bars} y={y - 4 + 20 * k} width={bar.kg * ROWS.kg} height={14} rx={2} fill={bar.hue} />
                <text x={ROWS.bars + bar.kg * ROWS.kg + 6} y={y + 7.5 + 20 * k} fontSize={11} className="fill-current">
                  {`${n(bar.kg)} kg/m²${i === 0 ? ` ${tr(bar.of)}` : ""}`}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
