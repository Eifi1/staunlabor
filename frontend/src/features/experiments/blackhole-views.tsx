/**
 * The drawings of the black hole's page: `SceneView`, `SkyView`, `SightView`,
 * `TurnChart`.
 *
 * Apart from `blackhole-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `blackhole-sections.tsx`
 * the text below it, and this file the drawings. Every path is the port's
 * (`simulate/blackhole.ts`), in the hole's own radii.
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CIRCLE, CRITICAL, MOST_AIM, ray, type BlackholeFigures } from "./simulate/blackhole";
import { STAGE, VIEW_FRAME } from "./stage";

/** Space is dark in both themes. */
const NIGHT = {
  sky: "#10162b",
  hole: "#000000",
  ink: "#e8ecf7",
  faint: "#8e9cc4",
  ray: "#ffb066",
  lost: "#ff7a6b",
  free: "#8fc7ff",
  gas: "#d9722e",
};
const TURN_HUE = 1;
const RULE_HUE = 2;

/** The view from the side: the hole's middle and units per radius of the hole. */
const SCENE = { width: 360, height: 292, cx: 180, cy: 146, k: 17, hand: 14 } as const;

type Path = readonly (readonly [number, number])[];

const sceneX = (x: number) => SCENE.cx + SCENE.k * x;
const sceneY = (y: number) => SCENE.cy - SCENE.k * y;
const line = (path: Path, side = 1) =>
  path.map(([x, y]) => `${sceneX(x).toFixed(1)},${sceneY(side * y).toFixed(1)}`).join(" ");

/** How long a path is as drawn, the hole's radii. */
export function lengthOf(path: Path): number {
  return path.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - path[i][0], y - path[i][1]), 0);
}

/** The part of a path that light has covered after `length`. */
function covered(path: Path, length: number): Path {
  let left = length;
  for (let i = 1; i < path.length; i++) {
    const [[x0, y0], [x1, y1]] = [path[i - 1], path[i]];
    const piece = Math.hypot(x1 - x0, y1 - y0);
    if (left < piece) {
      const share = left / piece;
      return [...path.slice(0, i), [x0 + share * (x1 - x0), y0 + share * (y1 - y0)]];
    }
    left -= piece;
  }
  return path;
}

/** The hole and the circle light can run on. */
function Hole() {
  return (
    <>
      <circle
        cx={SCENE.cx}
        cy={SCENE.cy}
        r={CIRCLE * SCENE.k}
        fill="none"
        stroke={NIGHT.ink}
        strokeOpacity={0.8}
        strokeDasharray="3 3"
      />
      <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.k} fill={NIGHT.hole} stroke={NIGHT.faint} />
    </>
  );
}

/**
 * The hole from the side and one ray from the left: dotted where it would run
 * without the hole, faint its whole path, bright what it has covered. Given
 * `onAim`, it is taken at the left edge by mouse or finger.
 */
export function SceneView({
  aim,
  path,
  run,
  onAim,
}: {
  aim: number;
  path: Path;
  /** How far the light has come, the hole's radii. */
  run: number;
  onAim?: (aim: number) => void;
}) {
  const { t } = useTranslation();
  const [holding, setHolding] = useState(false);
  const grabbed = useRef(false);
  const release = () => {
    grabbed.current = false;
    setHolding(false);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!grabbed.current || !onAim) return;
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (p) onAim(Math.min(MOST_AIM, Math.max(0, (SCENE.cy - p[1]) / SCENE.k)));
  };
  const done = covered(path, run);
  const [headX, headY] = done[done.length - 1];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.blackhole.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onAim ? "select-none" : ""}`}
      style={{ backgroundColor: NIGHT.sky }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <line
        x1={0}
        y1={sceneY(aim)}
        x2={SCENE.width}
        y2={sceneY(aim)}
        stroke={NIGHT.faint}
        strokeOpacity={0.7}
        strokeDasharray="1.5 4"
      />
      <Hole />
      <polyline points={line(path)} fill="none" stroke={NIGHT.ray} strokeOpacity={0.35} strokeWidth={1.5} />
      <polyline points={line(done)} fill="none" stroke={NIGHT.ray} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={sceneX(headX)} cy={sceneY(headY)} r={4} fill={NIGHT.ink} />
      {onAim && (
        <>
          <circle cx={SCENE.hand} cy={sceneY(aim)} r={7} fill={NIGHT.ray} stroke={NIGHT.sky} strokeWidth={2} />
          <circle
            ref={holdTouch}
            cx={SCENE.hand}
            cy={sceneY(aim)}
            r={22}
            fill="transparent"
            className={holding ? "cursor-grabbing" : "cursor-grab"}
            onPointerDown={(e: PointerEvent<SVGCircleElement>) => {
              e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
              grabbed.current = true;
              setHolding(true);
            }}
          />
        </>
      )}
    </svg>
  );
}

/** What one sees: the hole's middle and units per radius of the hole. */
const SKY = { width: 360, height: 200, cx: 180, cy: 97, k: 21 } as const;

/**
 * The dark disc as one sees it, the hole's own size dashed in it, the ring the
 * telescopes measured as a band as wide as its error, and where the ray's line
 * of sight points.
 */
export function SkyView({ aim, name, shown }: { aim: number; name: string; shown: BlackholeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const glow = useId().replace(/:/g, "");
  const perUas = (CRITICAL * SKY.k) / shown.shadow_uas;
  const edge = CRITICAL * SKY.k;
  const foot = SKY.cy + 78;
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.blackhole.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={{ backgroundColor: NIGHT.sky }}
    >
      <radialGradient id={glow}>
        <stop offset="40%" stopColor={NIGHT.gas} stopOpacity={0.9} />
        <stop offset="100%" stopColor={NIGHT.gas} stopOpacity={0} />
      </radialGradient>
      <circle cx={SKY.cx} cy={SKY.cy} r={edge * 2} fill={`url(#${glow})`} />
      <circle cx={SKY.cx} cy={SKY.cy} r={edge} fill={NIGHT.hole} />
      <circle
        cx={SKY.cx}
        cy={SKY.cy}
        r={shown.ring_uas * perUas}
        fill="none"
        stroke={NIGHT.free}
        strokeOpacity={0.75}
        strokeWidth={2 * shown.ring_error_uas * perUas}
      />
      <circle cx={SKY.cx} cy={SKY.cy} r={SKY.k} fill="none" stroke={NIGHT.ink} strokeDasharray="3 3" />
      <circle cx={SKY.cx + SKY.k * aim} cy={SKY.cy} r={5} fill={NIGHT.ray} stroke={NIGHT.hole} strokeWidth={1.5} />
      <path
        d={`M${SKY.cx - edge},${foot - 4} v8 M${SKY.cx + edge},${foot - 4} v8 M${SKY.cx - edge},${foot} h${2 * edge}`}
        stroke={NIGHT.ink}
        fill="none"
      />
      <text x={SKY.cx} y={foot + 17} fontSize={12} textAnchor="middle" fill={NIGHT.ink}>
        {`${formatNumber(shown.shadow_uas, 0, locale)} µas`}
      </text>
      <text x={8} y={17} fontSize={13} fill={NIGHT.ink}>
        {name}
      </text>
    </svg>
  );
}

/** The lines of sight drawn, on both sides of the middle. */
const SIGHTS = [0.3, 0.9, 1.5, 2.1, 2.5, 2.7, 3.3, 3.9, 4.5, 5.1, 5.7, 6.3, 6.9] as const;

/** Many lines of sight at once: those that end in the hole, and those that get past it. */
export function SightView() {
  const { t } = useTranslation();
  const sights = useMemo(() => SIGHTS.map((aim) => ({ aim, ...ray(aim) })), []);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.blackhole.view_sights")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={{ backgroundColor: NIGHT.sky }}
      data-no-dock
    >
      {sights.flatMap(({ aim, fate, path }) =>
        [1, -1].map((side) => (
          <polyline
            key={side * aim}
            points={line(path, side)}
            fill="none"
            stroke={fate === "in" ? NIGHT.lost : NIGHT.free}
            strokeWidth={1.3}
            strokeDasharray={fate === "in" ? undefined : "6 2"}
          />
        )),
      )}
      <Hole />
      <text x={8} y={18} fontSize={13} fill={NIGHT.ink}>
        {`← ${t("experiments.blackhole.scene.eye")}`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units; it spans aims up to the slider's end and turns up to `top` degrees. */
const CHART = { width: 320, height: 200, left: 34, right: 312, up: 22, base: 170, top: 450 } as const;
const chartX = (aim: number) => CHART.left + (aim / MOST_AIM) * (CHART.right - CHART.left);
const chartY = (deg: number) => CHART.base - (deg / CHART.top) * (CHART.base - CHART.up);
/** The aims of the curve, closest together at the edge, where it climbs without end. */
const AIMS = Array.from({ length: 70 }, (_, i) => CRITICAL + 0.0009 + (MOST_AIM - CRITICAL - 0.0009) * (i / 69) ** 4);

/** By how much a ray is turned, by its aim: reckoned in full, and by the rule for rays far out. */
export function TurnChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const degrees = 180 / Math.PI;
  const turned = useMemo(
    () => AIMS.map((aim) => `${chartX(aim).toFixed(1)},${chartY((ray(aim).turn ?? 0) * degrees).toFixed(1)}`).join(" "),
    [degrees],
  );
  const rule = AIMS.map((aim) => `${chartX(aim).toFixed(1)},${chartY((2 / aim) * degrees).toFixed(1)}`).join(" ");
  const curves = [
    { key: "turn", points: turned, color: hue(TURN_HUE), dash: undefined },
    { key: "rule", points: rule, color: hue(RULE_HUE), dash: "5 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.blackhole.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={CHART.left}
        y={CHART.up}
        width={chartX(CRITICAL) - CHART.left}
        height={CHART.base - CHART.up}
        fill="currentColor"
        fillOpacity={0.12}
      />
      {[0, 90, 180, 270, 360].map((deg) => (
        <g key={deg}>
          <line
            x1={CHART.left}
            y1={chartY(deg)}
            x2={CHART.right}
            y2={chartY(deg)}
            stroke="currentColor"
            strokeOpacity={deg === 0 ? 0.6 : 0.15}
          />
          <text x={CHART.left - 4} y={chartY(deg) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      {[0, 2, 4, 6, 8].map((aim) => (
        <text key={aim} x={chartX(aim)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(aim, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + chartX(CRITICAL)) / 2}
        y={chartY(225) + 3}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.blackhole.chart.lost")}
      </text>
      {curves.map(({ key, points, color, dash }, i) => (
        <g key={key}>
          <polyline points={points} fill="none" stroke={color} strokeWidth={2} strokeDasharray={dash} />
          <line
            x1={152}
            x2={172}
            y1={30 + 12 * i}
            y2={30 + 12 * i}
            stroke={color}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={177} y={33.5 + 12 * i} fontSize={10} className="fill-current">
            {t(`experiments.blackhole.chart.${key}`)}
          </text>
        </g>
      ))}
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.blackhole.chart.up")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.blackhole.chart.across")}
      </text>
    </svg>
  );
}
