/**
 * The drawings of the page `ropewave`: `RopeView`, the rope with the hump on it at one moment; `ShareChart`, how much comes
 * back over the second rope's mass; `MirrorView`, the hump and its mirror's wave before, in and after the turn. The page
 * (`ropewave-page.tsx`) holds the state and the play, `ropewave-sections.tsx` the text. Every height drawn is the port's
 * (`simulate/ropewave.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { displacementM, figures, HEIGHT_M, LENGTH_M, wavesM, type RopeFigures, type Setup } from "./simulate/ropewave";
import { STAGE, VIEW_FRAME } from "./stage";

const ROPE_HUE = 2;
const SECOND_HUE = 3;
const MIRROR_HUE = 4;

/** Below this share of the height nothing to be seen comes back, and none is told. */
export const UNSEEN = 0.005;

/** The scene in its own units: the hand's place, a metre along the rope, a metre of height (ten times larger), the rope at rest. */
const SCENE = { width: 560, height: 250, hand: 40, along: 48, up: 480, base: 136 };
/** Steps along the first rope and along the second, where a hump may be a tenth of a metre long. */
const STEPS = { first: 300, second: 700 };

/** A curve `height(x)` from `from` to `to` metres as an SVG point list. */
function points(
  height: (x: number) => number,
  [from, to]: [number, number],
  steps: number,
  place: (x: number, y: number) => [number, number],
): string {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / steps;
    const [px, py] = place(x, height(x));
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(" ");
}

const sceneX = (m: number) => SCENE.hand + SCENE.along * m;
const sceneY = (m: number) => SCENE.base - SCENE.up * m;
const scenePlace = (x: number, y: number): [number, number] => [sceneX(x), sceneY(y)];
/** The drawing's right edge, in metres from the hand. */
const EDGE_M = (SCENE.width - SCENE.hand) / SCENE.along;
const END_X = sceneX(LENGTH_M);

/** How thick the second rope is drawn beside the first's 3: by its mass, within what can be drawn. */
const thickness = (setup: Setup) => Math.min(9, Math.max(1.2, 3 * Math.sqrt(setup.second_g_m / setup.rope_g_m)));

/** What the rope ends at: a wall, a ring on its pole, or the knot. */
function EndSign({ setup, now }: { setup: Setup; now: number }) {
  const { base } = SCENE;
  const y = sceneY(displacementM(setup, LENGTH_M, now));
  if (setup.end === "wall") {
    return (
      <>
        <rect x={END_X} y={base - 64} width={12} height={128} fill="currentColor" fillOpacity={0.35} />
        <line x1={END_X} y1={base - 64} x2={END_X} y2={base + 64} stroke="currentColor" strokeWidth={2} />
      </>
    );
  }
  if (setup.end === "ring") {
    return (
      <>
        <line x1={END_X} y1={base - 116} x2={END_X} y2={base + 64} stroke="currentColor" strokeWidth={2} />
        <ellipse cx={END_X} cy={y} rx={8} ry={4.5} fill="none" stroke="currentColor" strokeWidth={3} />
      </>
    );
  }
  return <circle cx={END_X} cy={y} r={6} className="fill-current" />;
}

/** Which way each whole hump runs: an arrow on the rope's empty side of it. */
function Ways({ setup, f, now }: { setup: Setup; f: RopeFigures; now: number }) {
  const middle = now - setup.flick_s / 2;
  const ways: { key: string; at: number; to: number; up: boolean }[] = [];
  if (now >= setup.flick_s && now <= f.arrive_s) ways.push({ key: "out", at: f.speed_m_s * middle, to: 1, up: true });
  if (now >= f.turned_s) {
    if (Math.abs(f.back) >= UNSEEN) {
      ways.push({ key: "back", at: 2 * LENGTH_M - f.speed_m_s * middle, to: -1, up: f.back > 0 });
    }
    if (f.second_m_s !== null) {
      const at = LENGTH_M + f.second_m_s * (middle - f.arrive_s);
      if (at < EDGE_M - 0.5) ways.push({ key: "on", at, to: 1, up: true });
    }
  }
  return ways.map(({ key, at, to, up }) => {
    const y = SCENE.base + (up ? 18 : -18);
    return (
      <line
        key={key}
        x1={sceneX(at) - 18 * to}
        y1={y}
        x2={sceneX(at) + 18 * to}
        y2={y}
        stroke="currentColor"
        strokeWidth={2}
        markerEnd="url(#ropewave-head)"
      />
    );
  });
}

/** The words under the scene: the hand, the end, and what each rope weighs and how fast the wave is on it. */
function SceneWords({ setup, f }: { setup: Setup; f: RopeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const rope = (g: number, v: number) =>
    t("experiments.ropewave.scene.rope", { g: formatNumber(g, 0, locale), v: formatNumber(v, 1, locale) });
  return (
    <g fontSize={15} className="fill-current">
      <text x={8} y={219}>
        {t("experiments.ropewave.scene.hand")}
      </text>
      <text x={END_X} y={219} textAnchor="middle">
        {t(`experiments.ropewave.scene.${setup.end}_end`)}
      </text>
      <text x={(SCENE.hand + END_X) / 2} y={241} textAnchor="middle">
        {rope(setup.rope_g_m, f.speed_m_s)}
      </text>
      {f.second_m_s !== null && (
        <text x={(END_X + SCENE.width) / 2} y={241} textAnchor="middle">
          {rope(setup.second_g_m, f.second_m_s)}
        </text>
      )}
    </g>
  );
}

/** The rope from the side `now` seconds after the flick began; `mirror` adds, dashed, the two waves as they would run on
 *  behind a wall or a ring. */
export function RopeView({ setup, now, mirror }: { setup: Setup; now: number; mirror: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(setup);
  const height = (x: number) => displacementM(setup, x, now);
  const hand = sceneY(height(0));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ropewave.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="ropewave-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <line
        x1={SCENE.hand}
        y1={SCENE.base}
        x2={setup.end === "rope" ? SCENE.width : END_X}
        y2={SCENE.base}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="2 5"
      />
      {mirror &&
        setup.end !== "rope" &&
        ([0, 1] as const).map((way) => (
          <polyline
            key={way}
            points={points((x) => wavesM(setup, x, now)[way], [LENGTH_M, EDGE_M], STEPS.first, scenePlace)}
            fill="none"
            stroke={hue(way === 0 ? ROPE_HUE : MIRROR_HUE)}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
        ))}
      {setup.end === "rope" && (
        <polyline
          points={points(height, [LENGTH_M, EDGE_M], STEPS.second, scenePlace)}
          fill="none"
          stroke={hue(SECOND_HUE)}
          strokeWidth={thickness(setup)}
        />
      )}
      <polyline
        points={points(height, [0, LENGTH_M], STEPS.first, scenePlace)}
        fill="none"
        stroke={hue(ROPE_HUE)}
        strokeWidth={3}
      />
      <EndSign setup={setup} now={now} />
      <rect x={SCENE.hand - 24} y={hand - 8} width={24} height={16} rx={6} className="fill-current" />
      <Ways setup={setup} f={f} now={now} />
      <text x={8} y={21} fontSize={15} className="fill-current">
        {`${formatNumber(now, 2, locale)} s`}
      </text>
      <SceneWords setup={setup} f={f} />
    </svg>
  );
}

const CHART = { width: 320, height: 196, left: 44, right: 304, top: 30, base: 154 };
/** The chart's masses: from a hundredth of the first rope's to a hundred times it. */
const FACTORS = [0.01, 0.1, 1, 10, 100];

/** How much of the height comes back over how many times as heavy the second rope is, between the loose ring's all upright and
 *  the wall's all upside down; the dot is the reader's setting, a ring at the light edge and a wall at the heavy one. */
export function ShareChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.ropewave.chart.${key}`);
  const { left, right, top, base } = CHART;
  const x = (factor: number) => left + ((Math.log10(factor) + 2) / 4) * (right - left);
  const y = (share: number) => base - ((share + 1) / 2) * (base - top);
  // The masses' ratio alone decides: the curve is drawn on ropes both within the engine's bounds, 50 to 200 and 5 to 5000 g/m.
  const share = (factor: number) => {
    const rope_g_m = factor < 1 ? 200 : 50;
    return factor * rope_g_m < 5
      ? null
      : figures({ ...setup, end: "rope", rope_g_m, second_g_m: factor * rope_g_m }).back;
  };
  const curve = Array.from({ length: 81 }, (_, i) => 10 ** Math.min(2, -1.6 + (3.6 * i) / 80)).flatMap((factor) => {
    const back = share(factor);
    return back === null ? [] : [`${x(factor).toFixed(1)},${y(back).toFixed(1)}`];
  });
  const dot = setup.end === "wall" ? right : setup.end === "ring" ? left : x(setup.second_g_m / setup.rope_g_m);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ropewave.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" />
      {[1, -1].map((edge) => (
        <line key={edge} x1={left} y1={y(edge)} x2={right} y2={y(edge)} stroke="currentColor" strokeDasharray="4 3" />
      ))}
      {[1, 0, -1].map((edge) => (
        <text key={edge} x={left - 8} y={y(edge) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(100 * edge, 0, locale)}
        </text>
      ))}
      <text x={right} y={y(1) + 13} fontSize={10} textAnchor="end" className="fill-current">
        {c("ring")}
      </text>
      <text x={left + 6} y={y(-1) - 6} fontSize={10} className="fill-current">
        {c("wall")}
      </text>
      <polyline points={curve.join(" ")} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={2} />
      <circle cx={dot} cy={y(figures(setup).back)} r={4.5} fill={hue(SECOND_HUE)} />
      {FACTORS.map((factor) => (
        <text key={factor} x={x(factor)} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(factor, factor < 0.1 ? 2 : factor < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={6} y={16} fontSize={10} className="fill-current">
        {c("height")}
      </text>
      <text x={right} y={CHART.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {c("factor")}
      </text>
    </svg>
  );
}

/** The mirror's drawing: the wall in the middle, three moments under each other. */
const MIRROR = { width: 320, height: 256, wall: 170, along: 44, up: 260, first: 58, apart: 78, span: 3.3 };

/** The rope of `setup` at its wall before, in the middle of and after the turn: thick the rope, dashed the two waves it is the
 *  sum of, which run on through the wall as if it were not there. */
export function MirrorView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const m = (key: string) => t(`experiments.ropewave.mirror.${key}`);
  const f = figures(setup);
  const { wall, along, up, span } = MIRROR;
  const middle = f.arrive_s + setup.flick_s / 2;
  const aside = 1.4 * setup.flick_s;
  const rows = [
    { key: "before", now: middle - aside },
    { key: "turn", now: middle },
    { key: "after", now: middle + aside },
  ];
  return (
    <svg
      viewBox={`0 0 ${MIRROR.width} ${MIRROR.height}`}
      role="img"
      aria-label={t("experiments.ropewave.view_mirror")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={wall}
        y={22}
        width={MIRROR.width - wall}
        height={MIRROR.height - 28}
        fill="currentColor"
        fillOpacity={0.08}
      />
      <line x1={wall} y1={22} x2={wall} y2={MIRROR.height - 6} stroke="currentColor" strokeWidth={2} />
      <text x={wall - 6} y={15} fontSize={10} textAnchor="end" className="fill-current">
        {m("rope")}
      </text>
      <text x={wall + 6} y={15} fontSize={10} className="fill-current">
        {m("behind")}
      </text>
      {rows.map(({ key, now }, row) => {
        const base = MIRROR.first + row * MIRROR.apart;
        const place = (x: number, y: number): [number, number] => [wall + along * (x - LENGTH_M), base - up * y];
        return (
          <g key={key}>
            <text x={5} y={base - up * HEIGHT_M - 2} fontSize={10} className="fill-current">
              {m(key)}
            </text>
            {([0, 1] as const).map((way) => (
              <polyline
                key={way}
                points={points((x) => wavesM(setup, x, now)[way], [LENGTH_M - span, LENGTH_M + span], 200, place)}
                fill="none"
                stroke={hue(way === 0 ? ROPE_HUE : MIRROR_HUE)}
                strokeWidth={1.8}
                strokeDasharray="5 3"
              />
            ))}
            <polyline
              points={points((x) => displacementM(setup, x, now), [LENGTH_M - span, LENGTH_M], 200, place)}
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeOpacity={0.75}
            />
          </g>
        );
      })}
    </svg>
  );
}
