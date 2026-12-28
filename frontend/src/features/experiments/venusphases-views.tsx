/**
 * The drawings of the page on Venus as a crescent: `SceneView` (the three bodies from above and Venus in the telescope), `WorldsView` (the
 * same day in the three pictures of the world, and the lit share over the whole round) and `AreaChart` (why she is brightest as a crescent).
 *
 * Apart from `venusphases-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `venusphases-sections.tsx` the text below it. Every number drawn is the port's (`simulate/venusphases.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  brightestDay,
  CENTRE,
  DAY,
  moment,
  RATIO,
  widestDay,
  WORLDS,
  type Setup,
  type World,
} from "./simulate/venusphases";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's amber for the sun, blue for the earth, and a colour for each picture of the world. */
const SUN_HUE = 3;
const EARTH_HUE = 2;
const WORLD_HUE: Readonly<Record<World, number>> = { around: 0, below: 1, beyond: 4 };
/** Venus's night side and her lit side, the same in both themes. */
const NIGHT = "#454a56";
const LIT = "#f4efe0";
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Venus in the telescope: the lit limb towards the sun, the edge of the light half an ellipse, the lit area its share of the disc. */
function Disc({
  x,
  y,
  r,
  lit,
  right,
  id,
}: {
  x: number;
  y: number;
  r: number;
  lit: number;
  right: boolean;
  id: string;
}) {
  const across = r * Math.abs(1 - 2 * lit);
  const [limb, back] = right ? [1, lit > 0.5 ? 1 : 0] : [0, lit > 0.5 ? 0 : 1];
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={NIGHT} stroke="currentColor" />
      <path
        data-testid={id}
        d={`M${x},${y - r} A${r},${r} 0 0 ${limb} ${x},${y + r} A${across.toFixed(2)},${r} 0 0 ${back} ${x},${y - r} Z`}
        fill={LIT}
      />
    </g>
  );
}

const SCENE = { width: 360, height: 300, x: 88, y: 164, high: 196, half: 78, faceX: 272, faceY: 142, perAs: 1.03 };
/** So many days round her nearest the name stands above Venus, or it would run into the earth. */
const NEAR_D = 60;

/** From above the north pole, the earth below and the sun above it: Venus's circle, her lit half, the line of sight. */
function MapFromAbove({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const centre = CENTRE[setup.world];
  const top = Math.max(1, centre * (1 + RATIO));
  // The circle on which half of Venus is lit must fit as well as her own.
  const scale = Math.min(SCENE.high / top, SCENE.half / Math.max(centre * RATIO, 0.5));
  const base = SCENE.y + (top * scale) / 2;
  const { ahead, east } = moment(setup);
  const sun = base - scale;
  const [vx, vy] = [SCENE.x - east * scale, base - ahead * scale];
  const turn = (Math.atan2(sun - vy, SCENE.x - vx) * 180) / Math.PI;
  const label = Math.min(156, Math.max(24, vx));
  return (
    <g fontSize={11}>
      <text x={SCENE.x} y={22} textAnchor="middle" className="fill-current">
        {t("experiments.venusphases.scene.above")}
      </text>
      <circle
        cx={SCENE.x}
        cy={base - scale / 2}
        r={scale / 2}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <circle
        cx={SCENE.x}
        cy={base - centre * scale}
        r={centre * RATIO * scale}
        fill="none"
        stroke={hue(WORLD_HUE[setup.world])}
        strokeWidth={2}
      />
      <line x1={SCENE.x} y1={sun} x2={vx} y2={vy} stroke={hue(SUN_HUE)} strokeWidth={1.5} />
      <line x1={SCENE.x} y1={base} x2={vx} y2={vy} stroke="currentColor" strokeOpacity={0.7} />
      <circle cx={SCENE.x} cy={sun} r={7} fill={hue(SUN_HUE)} />
      <circle cx={SCENE.x} cy={base} r={5} fill={hue(EARTH_HUE)} />
      <g transform={`translate(${vx.toFixed(2)} ${vy.toFixed(2)}) rotate(${turn.toFixed(2)})`}>
        <circle r={6} fill={NIGHT} stroke="currentColor" />
        <path d="M0,-6 A6,6 0 0 1 0,6 Z" fill={LIT} />
      </g>
      <text x={SCENE.x + 11} y={sun + 4} className="fill-current" {...HALO}>
        {t("experiments.venusphases.scene.sun")}
      </text>
      <text x={SCENE.x + 9} y={base + 5} className="fill-current" {...HALO}>
        {t("experiments.venusphases.scene.earth")}
      </text>
      <text
        x={label}
        y={Math.abs(setup.day) < NEAR_D ? vy - 11 : vy + 18}
        textAnchor="middle"
        className="fill-current"
        {...HALO}
      >
        {t("experiments.venusphases.scene.venus")}
      </text>
    </g>
  );
}

/** The sun, the earth and Venus from above at the left, and at the right Venus as the telescope shows her that day, always to one scale. */
export function SceneView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const now = moment(setup);
  const words = [
    t("experiments.venusphases.scene.size", { size: formatNumber(now.diameter_as, 0, locale) }),
    t("experiments.venusphases.scene.lit", { lit: formatNumber(now.lit_pct, 0, locale) }),
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.venusphases.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <MapFromAbove setup={setup} />
      <line x1={184} y1={12} x2={184} y2={SCENE.height - 12} stroke="currentColor" strokeOpacity={0.3} />
      <text x={SCENE.faceX} y={22} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.venusphases.scene.telescope")}
      </text>
      <Disc
        x={SCENE.faceX}
        y={SCENE.faceY}
        r={now.diameter_as * SCENE.perAs}
        lit={now.lit_pct / 100}
        right={now.east > 0}
        id="lit"
      />
      {words.map((text, k) => (
        <text key={k} x={SCENE.faceX} y={236 + 20 * k} fontSize={13} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
    </svg>
  );
}

const COMPARE = { width: 360, height: 326, faceY: 58, perAs: 0.75, left: 40, right: 348, top: 168, base: 280 };
const COLUMN: Readonly<Record<World, number>> = { around: 64, below: 180, beyond: 296 };
/** The curves are drawn in steps of so many days. */
const STEP_D = 4;
const CURVE_DAYS = Array.from({ length: (DAY[1] - DAY[0]) / STEP_D + 1 }, (_, k) => DAY[0] + k * STEP_D);
const CURVES = WORLDS.map((world) => ({ world, lit: CURVE_DAYS.map((day) => moment({ day, world }).lit_pct) }));

/** The same day in the three pictures of the world, and under it how much of the disc is lit on every day of the round. */
export function WorldsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (day: number) => COMPARE.left + ((day - DAY[0]) / (DAY[1] - DAY[0])) * (COMPARE.right - COMPARE.left);
  const y = (pct: number) => COMPARE.base - (pct / 100) * (COMPARE.base - COMPARE.top);
  return (
    <svg
      viewBox={`0 0 ${COMPARE.width} ${COMPARE.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.venusphases.view_worlds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {WORLDS.map((world) => {
        const now = moment({ day: setup.day, world });
        return (
          <g key={world}>
            {world === setup.world && (
              <rect
                x={COLUMN[world] - 55}
                y={6}
                width={110}
                height={138}
                rx={6}
                fill="none"
                stroke={hue(WORLD_HUE[world])}
              />
            )}
            <Disc
              x={COLUMN[world]}
              y={COMPARE.faceY}
              r={now.diameter_as * COMPARE.perAs}
              lit={now.lit_pct / 100}
              right={now.east > 0}
              id={`lit-${world}`}
            />
            <text x={COLUMN[world]} y={120} fontSize={11} textAnchor="middle" className="fill-current">
              {t(`experiments.venusphases.worlds.${world}`)}
            </text>
            <text x={COLUMN[world]} y={136} fontSize={12} textAnchor="middle" className="fill-current">
              {`${formatNumber(now.lit_pct, 0, locale)}\u00a0%`}
            </text>
          </g>
        );
      })}
      <g fontSize={11} className="fill-current">
        <text x={8} y={156}>
          {t("experiments.venusphases.worlds.axis_lit")}
        </text>
        {[0, 50, 100].map((pct) => (
          <g key={pct}>
            <line
              x1={COMPARE.left}
              y1={y(pct)}
              x2={COMPARE.right}
              y2={y(pct)}
              stroke="currentColor"
              strokeOpacity={pct === 50 ? 0.8 : 0.35}
              strokeDasharray={pct === 50 ? "3 3" : undefined}
            />
            <text x={COMPARE.left - 6} y={y(pct) + 4} textAnchor="end">
              {pct}
            </text>
          </g>
        ))}
        {[-200, -100, 0, 100, 200].map((day) => (
          <text key={day} x={x(day)} y={COMPARE.base + 16} textAnchor="middle">
            {formatNumber(day, 0, locale)}
          </text>
        ))}
        <text x={(COMPARE.left + COMPARE.right) / 2} y={COMPARE.height - 10} textAnchor="middle">
          {t("experiments.venusphases.worlds.axis_day")}
        </text>
      </g>
      {CURVES.map(({ world, lit }) => (
        <polyline
          key={world}
          points={line(lit.map((pct, k) => [x(CURVE_DAYS[k]), y(pct)]))}
          fill="none"
          stroke={hue(WORLD_HUE[world])}
          strokeWidth={world === setup.world ? 3 : 1.5}
        />
      ))}
      <line x1={x(setup.day)} y1={COMPARE.top} x2={x(setup.day)} y2={COMPARE.base} stroke="currentColor" />
      {WORLDS.map((world) => (
        <circle
          key={world}
          cx={x(setup.day)}
          cy={y(moment({ day: setup.day, world }).lit_pct)}
          r={4}
          fill={hue(WORLD_HUE[world])}
        />
      ))}
    </svg>
  );
}

const AREA = { width: 360, height: 226, left: 14, right: 346, top: 30, base: 140, faces: 172, perAs: 0.27 };

/** The evenings up to the day Venus is nearest: her lit area in the sky, and under it her shape on five of them, to one scale. */
export function AreaChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [half, best] = [-widestDay(), -brightestDay()];
  const days = CURVE_DAYS.filter((day) => day <= 0);
  const area = (day: number) => moment({ day, world: "around" }).area_as2;
  const x = (day: number) => AREA.left + ((day - DAY[0]) / -DAY[0]) * (AREA.right - AREA.left);
  const y = (day: number) => AREA.base - (area(day) / area(best)) * (AREA.base - AREA.top);
  return (
    <svg
      viewBox={`0 0 ${AREA.width} ${AREA.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.venusphases.view_area")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={AREA.left} y1={AREA.base} x2={AREA.right} y2={AREA.base} stroke="currentColor" />
      <polyline
        points={line(days.map((day) => [x(day), y(day)]))}
        fill="none"
        stroke={hue(WORLD_HUE.around)}
        strokeWidth={2.5}
      />
      {[-250, -150, half, best, -8].map((day) => {
        const { diameter_as, lit_pct } = moment({ day, world: "around" });
        const r = diameter_as * AREA.perAs;
        return (
          <g key={day}>
            <line
              x1={x(day)}
              y1={y(day)}
              x2={x(day)}
              y2={AREA.faces - r - 2}
              stroke="currentColor"
              strokeOpacity={0.4}
            />
            <circle cx={x(day)} cy={y(day)} r={day === best ? 5 : 3} fill={hue(WORLD_HUE.around)} />
            <Disc x={x(day)} y={AREA.faces} r={r} lit={lit_pct / 100} right id={`shape${Math.round(day)}`} />
          </g>
        );
      })}
      <g fontSize={11} className="fill-current">
        <text x={AREA.left} y={18}>
          {t("experiments.venusphases.area.lit")}
        </text>
        <text x={AREA.left} y={AREA.height - 12}>
          {t("experiments.venusphases.area.far")}
        </text>
        <text x={AREA.right} y={AREA.height - 12} textAnchor="end">
          {t("experiments.venusphases.area.near")}
        </text>
      </g>
    </svg>
  );
}
