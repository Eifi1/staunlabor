/**
 * The drawings of the egg under load: `ShellView`, `PullChart`.
 *
 * Apart from `eggstrength-page.tsx` (the size limits): the page holds the state and the play, `eggstrength-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/eggstrength.ts`) but the two measured forces.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, pullsMpa, STRENGTH_MPA, type Egg, type EggFigures } from "./simulate/eggstrength";
import { STAGE, VIEW_FRAME } from "./stage";

const PULL_HUE = 4;
const PRESS_HUE = 2;
const FORCE_HUE = 1;

/** The scene in its own units: the load's place on the shell's middle, units a millimetre, how far the shell is drawn to each side, mm,
 *  and in how many pieces. */
const SCENE = { width: 400, height: 300, x: 200, y: 116, perMm: 24, half: 7.2, pieces: 72 };
/** How far through the shell the crack goes that stops: 0.25 of 0.38 mm. */
const STOPPED = 0.66;
/** The eggs under a person: this many in a row, a step apart. */
const TRAY = { row: 30, step: 12.4, left: 20, top: 228, down: 19 };

/** A point of the shell, `along` mm from the load, `up` mm outwards from the shell's middle. */
function onShell(egg: Egg, along: number, up: number): [number, number] {
  const turn = along / egg.radius_mm;
  const out = egg.radius_mm + up;
  return [SCENE.x + SCENE.perMm * out * Math.sin(turn), SCENE.y + SCENE.perMm * (egg.radius_mm - out * Math.cos(turn))];
}

const points = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** The shell cut open, its outer and its inner half coloured by what each face bears. */
function Shell({ egg, force }: { egg: Egg; force: number }) {
  const hue = useChartHue();
  const half = egg.thickness_mm / 2;
  const wide = (2 * SCENE.half) / SCENE.pieces;
  const edge = (k: number) => -SCENE.half + k * wide;
  return (
    <g>
      {Array.from({ length: SCENE.pieces }, (_, k) => {
        const [from, to] = [edge(k), edge(k + 1)];
        const pulls = pullsMpa(egg, force, Math.abs((from + to) / 2));
        return pulls.map((pull, face) => {
          const [top, foot] = face === 0 ? [half, 0] : [0, -half];
          return (
            <polygon
              key={`${k}:${face}`}
              points={points([
                onShell(egg, from, top),
                onShell(egg, to, top),
                onShell(egg, to, foot),
                onShell(egg, from, foot),
              ])}
              fill={hue(pull > 0 ? PULL_HUE : PRESS_HUE)}
              fillOpacity={0.08 + 0.87 * Math.min(1, Math.abs(pull) / STRENGTH_MPA)}
            />
          );
        });
      })}
      {[half, -half].map((up) => (
        <polyline
          key={up}
          points={points(Array.from({ length: SCENE.pieces + 1 }, (_, k) => onShell(egg, edge(k), up)))}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}
    </g>
  );
}

/** Where the cracks begin: the one inside that stops, and the one that goes through where the egg breaks. From outside that one begins at a
 *  single place of the ring and runs away from the load, so it is drawn on one side only. */
function Cracks({ egg, shown }: { egg: Egg; shown: EggFigures }) {
  if (shown.state === "whole") return null;
  const half = egg.thickness_mm / 2;
  const through = egg.way === "peck" ? 0 : shown.ring_mm;
  const cracks = [
    ...(egg.way === "peck" ? [] : [{ at: 0, top: -half + STOPPED * egg.thickness_mm }]),
    ...(shown.state === "broken" ? [{ at: through, top: half }] : []),
  ];
  return (
    <g stroke="currentColor" strokeWidth={2.5}>
      {cracks.map(({ at, top }) => {
        const [x1, y1] = onShell(egg, at, -half);
        const [x2, y2] = onShell(egg, at, top);
        return <line key={at} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
    </g>
  );
}

/** What presses: a stamp as wide as the spot, above the shell or under it, and the force's arrow. */
function Load({ egg }: { egg: Egg }) {
  const hue = useChartHue();
  const side = egg.way === "peck" ? 1 : -1;
  const wide = egg.spot_mm * SCENE.perMm;
  const face = SCENE.y + side * (egg.thickness_mm / 2) * SCENE.perMm;
  const [near, far] = [face + side * 12, face + side * 62];
  return (
    <g>
      <rect
        x={SCENE.x - wide / 2}
        y={Math.min(face, near)}
        width={wide}
        height={12}
        fill={hue(FORCE_HUE)}
        fillOpacity={0.5}
      />
      <line x1={SCENE.x} y1={far} x2={SCENE.x} y2={near + side * 8} stroke={hue(FORCE_HUE)} strokeWidth={4} />
      <polygon
        points={points([
          [SCENE.x, near],
          [SCENE.x - 7, near + side * 10],
          [SCENE.x + 7, near + side * 10],
        ])}
        fill={hue(FORCE_HUE)}
      />
    </g>
  );
}

/** The eggs that share the person's weight, crossed out where they break. */
function Tray({ egg, broken }: { egg: Egg; broken: boolean }) {
  return (
    <g stroke="currentColor" strokeWidth={1.2} fill="none">
      {Array.from({ length: egg.eggs }, (_, k) => {
        const x = TRAY.left + (k % TRAY.row) * TRAY.step;
        const y = TRAY.top + Math.floor(k / TRAY.row) * TRAY.down;
        return (
          <g key={k}>
            <ellipse cx={x} cy={y} rx={4.8} ry={6.4} />
            {broken && <path d={`M${x - 4} ${y - 1} l3 3 l2 -4 l3 3`} />}
          </g>
        );
      })}
    </g>
  );
}

/**
 * The top of the egg cut open, to scale: the shell's two faces coloured by pull and push, the load with its arrow, the cracks; for a person
 * standing, the eggs that share the weight.
 */
export function ShellView({ egg, shown }: { egg: Egg; shown: EggFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.eggstrength.scene.${key}`);
  const newton = (value: number) => `${formatNumber(value, egg.way === "peck" ? 2 : 1, locale)}\u00a0N`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.eggstrength.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={22} fontSize={14} className="fill-current">
        {s("force")} {newton(shown.force_n)}
      </text>
      <text x={SCENE.width - 12} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {s("limit")} {newton(shown.break_n)}
      </text>
      <Shell egg={egg} force={shown.force_n} />
      <Load egg={egg} />
      <Cracks egg={egg} shown={shown} />
      <text x={90} y={88} fontSize={13} textAnchor="middle" className="fill-current">
        {s("outside")}
      </text>
      <text x={90} y={192} fontSize={13} textAnchor="middle" className="fill-current">
        {s("inside")}
      </text>
      {egg.way === "stand" && <Tray egg={egg} broken={shown.state === "broken"} />}
      {[
        { key: "pull", at: PULL_HUE, x: 12 },
        { key: "press", at: PRESS_HUE, x: 206 },
      ].map(({ key, at, x }) => (
        <g key={key}>
          <rect x={x} y={273} width={14} height={14} fill={hue(at)} fillOpacity={0.8} />
          <text x={x + 20} y={285} fontSize={13} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart: the force up to 80 N, the outer face's greatest pull up to 30 MPa. */
const CHART = { width: 400, height: 270, left: 40, right: 388, top: 34, base: 218, force: 80, pull: 30 };
/** What broke the eggs of Liu and others (2024), N: `checks/eggstrength.py` quotes both. */
const MEASURED = [2.6, 49] as const;

/** The outer face's greatest pull over the force, pushed from within and pressed from outside; where a line meets the strength the egg
 *  breaks. Rings mark what was measured. */
export function PullChart({ egg }: { egg: Egg }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.eggstrength.chart.${key}`);
  const x = (newton: number) => CHART.left + (newton / CHART.force) * (CHART.right - CHART.left);
  const y = (mpa: number) => CHART.base - (mpa / CHART.pull) * (CHART.base - CHART.top);
  const lines = (["peck", "press"] as const).map((way, k) => {
    const breaks = figures({ ...egg, way }).break_n;
    const end = Math.min(CHART.force, (CHART.pull / STRENGTH_MPA) * breaks);
    return { way, breaks, end, colour: hue(k === 0 ? 0 : 3) };
  });
  const label = { fontSize: 12, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eggstrength.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 10, 20, 30].map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(v) + 4} textAnchor="end" {...label}>
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 20, 40, 60, 80].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 18} textAnchor={v === 80 ? "end" : "middle"} {...label}>
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={8} y={18} {...label}>
        {c("pull")}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 14} textAnchor="middle" {...label}>
        {c("force")}
      </text>
      <line
        x1={CHART.left}
        y1={y(STRENGTH_MPA)}
        x2={CHART.right}
        y2={y(STRENGTH_MPA)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="6 4"
      />
      <text x={x(8)} y={y(STRENGTH_MPA) - 7} {...label}>
        {c("strength")}
      </text>
      {lines.map(({ way, breaks, end, colour }) => (
        <g key={way}>
          <line x1={x(0)} y1={y(0)} x2={x(end)} y2={y((STRENGTH_MPA * end) / breaks)} stroke={colour} strokeWidth={3} />
          <circle cx={x(breaks)} cy={y(STRENGTH_MPA)} r={5} fill={colour} />
        </g>
      ))}
      {MEASURED.map((newton) => (
        <circle
          key={newton}
          cx={x(newton)}
          cy={y(STRENGTH_MPA)}
          r={8}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <text x={x(5)} y={y(26.5)} {...label}>
        {c("peck")}
      </text>
      <text x={x(33)} y={y(4)} {...label}>
        {c("press")}
      </text>
    </svg>
  );
}
