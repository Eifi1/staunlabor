/**
 * The drawings of the crown's page: `BalanceView`, `LevelView`, `TrickView`.
 *
 * Apart from `crown-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `crown-sections.tsx` the text below it. Every number drawn is the port's (`simulate/crown.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ARM_M, figures, type Crown, type CrownFigures } from "./simulate/crown";
import { STAGE, VIEW_FRAME } from "./stage";

const GOLD_FILL = "#f59e0b";
const WATER_HUE = 2;
const BEAM_HUE = 4;

/** The balance in its own units: the pivot, an arm, the strings, and the tank's surface when it is down and up. */
const SCENE = { width: 560, height: 332, px: 280, py: 62, arm: 130, string: 84 } as const;
const TANK = { left: 60, right: 500, down: 204, up: 104, depth: 120, rim: 10 } as const;
/** The furthest tilt drawn, rad: past it the crown would leave the water; the figures run on. */
const TILT_MOST = (15 * Math.PI) / 180;
/** The crown's width at 1000 g and its height over its width. */
const CROWN = { width: 90, tall: 0.45 } as const;
/** The part of the tank's way up over which crown and gold go under. */
const UNDER = { from: 0.15, to: 0.6 } as const;

/** Where the bubbles sit on the crown, across and down, as shares of its width. */
const BUBBLES = Array.from({ length: 20 }, (_, k) => {
  const across = ((k * 0.618034) % 1) - 0.5;
  return [across * 0.88, 0.3 + 0.13 * ((k * 0.754878) % 1)] as const;
});

/** How much of crown and gold is under water with the tank `raise` of its way up. */
function dippedAt(raise: number): number {
  return Math.min(1, Math.max(0, (raise - UNDER.from) / (UNDER.to - UNDER.from)));
}

/** The crown hanging from (`x`, `y`), with the air that clings to it once it is wet. */
function HangingCrown({ x, y, mass, bubbles }: { x: number; y: number; mass: number; bubbles: number }) {
  const hue = useChartHue();
  const w = CROWN.width * Math.cbrt(mass / 1000);
  const at = (dx: number, dy: number) => `${(x + dx * w).toFixed(1)},${(y + dy * w).toFixed(1)}`;
  const line = [
    [-0.5, 0.45],
    [-0.5, 0.08],
    [-0.27, 0.26],
    [0, 0],
    [0.27, 0.26],
    [0.5, 0.08],
    [0.5, CROWN.tall],
  ];
  return (
    <g>
      <polygon
        points={line.map(([dx, dy]) => at(dx, dy)).join(" ")}
        fill={GOLD_FILL}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <polyline points={`${at(-0.5, 0.36)} ${at(0.5, 0.36)}`} stroke="currentColor" strokeWidth={1} />
      {BUBBLES.slice(0, bubbles).map(([dx, dy], k) => (
        <circle
          key={k}
          cx={x + dx * w}
          cy={y + dy * w}
          r={2.6}
          fill="#ffffff"
          stroke={hue(WATER_HUE)}
          strokeWidth={1}
        />
      ))}
    </g>
  );
}

/**
 * The balance from the front: the crown on the left, a cube of pure gold of the same weight on the right, and the tank
 * that comes up under them, `raise` of its way. What each side weighs now stands above it.
 */
export function BalanceView({ crown, raise }: { crown: Crown; raise: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const dipped = dippedAt(raise);
  const now = figures(crown, dipped);
  const tilt = Math.min(TILT_MOST, now.tilt_rad);
  const { px, py, arm, string } = SCENE;
  const [dx, dy] = [arm * Math.cos(tilt), arm * Math.sin(tilt)];
  const [left, right] = [
    { x: px - dx, y: py - dy },
    { x: px + dx, y: py + dy },
  ];
  // The cube at the beam's own scale; its middle hangs level with the crown's.
  const cube = (10 * Math.cbrt(now.gold_cm3) * arm) / (1000 * ARM_M);
  const cubeTop = right.y + string + 13;
  const surface = TANK.down + (TANK.up - TANK.down) * raise;
  const bubbles = dipped > 0 ? Math.ceil(crown.air_cm3) : 0;
  const words = (key: string, grams: number) =>
    `${t(`experiments.crown.scene.${key}`)} ${formatNumber(grams, 1, locale)} g`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.crown.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={px} y1={0} x2={px} y2={py} stroke="currentColor" strokeWidth={3} />
      <line x1={left.x} y1={left.y} x2={left.x} y2={left.y + string} stroke="currentColor" />
      <line x1={right.x} y1={right.y} x2={right.x} y2={cubeTop} stroke="currentColor" />
      <line x1={left.x} y1={left.y} x2={right.x} y2={right.y} stroke="currentColor" strokeWidth={5} />
      <circle cx={px} cy={py} r={5} fill="currentColor" />
      <HangingCrown x={left.x} y={left.y + string} mass={crown.mass_g} bubbles={bubbles} />
      <rect x={right.x - cube / 2} y={cubeTop} width={cube} height={cube} fill={GOLD_FILL} stroke="currentColor" />
      <rect
        x={TANK.left}
        y={surface}
        width={TANK.right - TANK.left}
        height={TANK.depth}
        fill={hue(WATER_HUE)}
        fillOpacity={0.22}
      />
      <line x1={TANK.left} y1={surface} x2={TANK.right} y2={surface} stroke={hue(WATER_HUE)} strokeWidth={1.5} />
      <polyline
        points={[
          [TANK.left, surface - TANK.rim],
          [TANK.left, surface + TANK.depth],
          [TANK.right, surface + TANK.depth],
          [TANK.right, surface - TANK.rim],
        ].join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <text x={px - arm} y={18} fontSize={13} textAnchor="middle" className="fill-current">
        {words("crown", now.crown_g)}
      </text>
      <text x={px + arm} y={18} fontSize={13} textAnchor="middle" className="fill-current">
        {words("gold", now.gold_g)}
      </text>
    </svg>
  );
}

/** The water's edge in its own units: the old level at `base`, the drawing's top, the two vessels. */
const EDGE = { width: 320, height: 172, base: 142, top: 34, left: 40, gold: [48, 172], crown: [180, 304] } as const;

/** The story's way, seen from close by: how far the water stands above its old level for the gold and for the crown. */
export function LevelView({ shown }: { shown: CrownFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const highest = Math.max(3, Math.ceil(shown.crown_rise_mm * 1.1));
  const step = highest <= 8 ? 1 : highest <= 20 ? 2 : 5;
  const y = (mm: number) => EDGE.base - (mm / highest) * (EDGE.base - EDGE.top);
  const ticks = Array.from({ length: Math.floor(highest / step) + 1 }, (_, k) => k * step);
  const water = (key: "gold" | "crown", rise: number) => {
    const [from, to] = EDGE[key];
    return (
      <g>
        <rect x={from} y={y(rise)} width={to - from} height={EDGE.base - y(rise)} fill={hue(WATER_HUE)} opacity={0.3} />
        <line x1={from} y1={y(rise)} x2={to} y2={y(rise)} stroke={hue(WATER_HUE)} strokeWidth={2} />
        <text x={(from + to) / 2} y={EDGE.base + 15} fontSize={10} textAnchor="middle" className="fill-current">
          {`${t(`experiments.crown.scene.${key}`)} ${formatNumber(rise, 2, locale)} mm`}
        </text>
      </g>
    );
  };
  return (
    <svg
      viewBox={`0 0 ${EDGE.width} ${EDGE.height}`}
      role="img"
      aria-label={t("experiments.crown.view_level")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={16} fontSize={10} className="fill-current">
        {t("experiments.crown.level.title")}
      </text>
      <line x1={EDGE.left} y1={EDGE.top - 4} x2={EDGE.left} y2={EDGE.base} stroke="currentColor" />
      <line x1={EDGE.left} y1={EDGE.base} x2={308} y2={EDGE.base} stroke="currentColor" />
      {ticks.map((mm) => (
        <g key={mm}>
          <line x1={EDGE.left - 4} y1={y(mm)} x2={EDGE.left} y2={y(mm)} stroke="currentColor" />
          <text x={EDGE.left - 7} y={y(mm) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      {water("gold", shown.gold_rise_mm)}
      {water("crown", shown.crown_rise_mm)}
      <line
        x1={EDGE.gold[1]}
        y1={y(shown.gold_rise_mm)}
        x2={EDGE.crown[1]}
        y2={y(shown.gold_rise_mm)}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
    </svg>
  );
}

const CHART = { width: 320, height: 182, left: 40, right: 302, top: 18, base: 148 } as const;

/** Both ways over the share of silver, in millimetres on one scale: the end of the beam, and the water's edge. */
export function TrickView({ crown }: { crown: Crown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = Array.from({ length: 51 }, (_, k) => {
    const share = k / 50;
    return { share, at: figures({ ...crown, share }, 1) };
  });
  const highest = 1.05 * points[points.length - 1].at.end_mm;
  const x = (share: number) => CHART.left + share * (CHART.right - CHART.left);
  const y = (mm: number) => CHART.base - (mm / highest) * (CHART.base - CHART.top);
  const curve = (key: "end_mm" | "level_mm") =>
    points.map(({ share, at }) => `${x(share).toFixed(1)},${y(at[key]).toFixed(1)}`).join(" ");
  const here = figures(crown, 1);
  const legend = [
    ["balance", BEAM_HUE],
    ["water", WATER_HUE],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.crown.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.top - 6} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[0, 50, 100, 150].map((mm) => (
        <text key={mm} x={CHART.left - 6} y={y(mm) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      <text x={4} y={10} fontSize={9} className="fill-current">
        mm
      </text>
      <polyline points={curve("end_mm")} fill="none" stroke={hue(BEAM_HUE)} strokeWidth={2} />
      <polyline points={curve("level_mm")} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} />
      <circle cx={x(crown.share)} cy={y(here.end_mm)} r={4} fill={hue(BEAM_HUE)} />
      <circle cx={x(crown.share)} cy={y(here.level_mm)} r={4} fill={hue(WATER_HUE)} />
      {legend.map(([key, colour], k) => (
        <g key={key}>
          <rect x={CHART.left + 8} y={CHART.top + 13 * k - 5} width={8} height={8} fill={hue(colour)} />
          <text x={CHART.left + 20} y={CHART.top + 13 * k + 3} fontSize={9} className="fill-current">
            {t(`experiments.crown.trick.${key}`)}
          </text>
        </g>
      ))}
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={x(share)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.crown.trick.share")}
      </text>
    </svg>
  );
}
