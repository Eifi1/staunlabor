/**
 * The drawings of the page of two on the ice and a rope: `IceView`, `WayChart`, `SpotChart`.
 *
 * Apart from `tugofwar-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `tugofwar-sections.tsx` the text below it, and this file the
 * drawings. Every place, way and pull is the port's (`simulate/tugofwar.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HAULERS, figures, places, type Floor, type PullFigures, type Setup } from "./simulate/tugofwar";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the left person, the right one, the wood under the feet and the ice. */
const LEFT_HUE = 1;
const RIGHT_HUE = 4;
const WOOD_HUE = 3;
const ICE_HUE = 2;

/** The scene: the two starts, the rope's height, the ground and what stands under it. */
const SCENE = { width: 570, height: 272, left: 90, right: 480, rope: 130, ground: 190, thick: 12 } as const;
const LINES = { center: 20, arrow: 224, pull: 243, way: 264 } as const;
/** The longest arrow of a pull, and the coil's loops for all of the rope. */
const ARROW = 46;
const LOOPS = 6;

/** Whose side: which way it faces, and its colour. */
type Side = "left" | "right";
const FACES = { left: 1, right: -1 } as const;
const HUES = { left: LEFT_HUE, right: RIGHT_HUE } as const;

/** A person leaning back from the rope, the hands at `x`; taller the heavier (as the cube root of the mass). */
function Person({ side, x, mass, coil }: { side: Side; x: number; mass: number; coil: number }) {
  const hue = useChartHue();
  const locale = useLocale();
  const size = Math.cbrt(mass / 70);
  const at = (back: number, up: number) =>
    `${(x - FACES[side] * back * size).toFixed(1)},${(SCENE.ground - up * size).toFixed(1)}`;
  const [headX, headY] = at(52, 104).split(",").map(Number);
  return (
    <g>
      <g stroke={hue(HUES[side])} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <polyline points={`${at(18, 2)} ${at(30, 26)} ${at(42, 48)} ${at(36, 24)} ${at(32, 2)}`} />
        <polyline points={`${at(42, 48)} ${at(48, 86)} ${x.toFixed(1)},${SCENE.rope}`} />
        <circle cx={headX} cy={headY} r={10 * size} fill={hue(HUES[side])} stroke="none" />
      </g>
      {Array.from({ length: Math.ceil(LOOPS * coil) }, (_, k) => (
        <ellipse
          key={k}
          cx={x - FACES[side] * 62 * size}
          cy={SCENE.ground - 4 - 3 * k}
          rx={11}
          ry={3.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <text x={headX} y={headY - 10 * size - 7} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(mass, 0, locale)} kg`}
      </text>
    </g>
  );
}

/** The pull at one end of the rope, under the ground: towards the other, equally long at both ends. */
function Pull({ side, x, room, pull }: { side: Side; x: number; room: number; pull: string }) {
  const hue = useChartHue();
  const length = Math.min(ARROW, room);
  const tip = x + FACES[side] * length;
  const back = tip - FACES[side] * 9;
  return (
    <g fill={hue(HUES[side])}>
      {length > 10 && (
        <>
          <line x1={x} y1={LINES.arrow} x2={back} y2={LINES.arrow} stroke={hue(HUES[side])} strokeWidth={4} />
          <polygon points={`${back},${LINES.arrow - 6} ${back},${LINES.arrow + 6} ${tip},${LINES.arrow}`} />
        </>
      )}
      <text
        x={x - FACES[side] * 5}
        y={LINES.pull}
        fontSize={13}
        textAnchor={side === "left" ? "end" : "start"}
        className="fill-current"
      >
        {pull}
      </text>
    </g>
  );
}

/** What one of the two stands on, from its start to where the two meet. */
function Ground({ from, to, floor }: { from: number; to: number; floor: Floor }) {
  const hue = useChartHue();
  const wood = floor === "wood";
  return (
    <rect
      x={from}
      y={SCENE.ground}
      width={Math.max(0, to - from)}
      height={SCENE.thick}
      fill={hue(wood ? WOOD_HUE : ICE_HUE)}
      fillOpacity={wood ? 0.6 : 0.25}
    />
  );
}

/** Two people and their rope `seconds` after the start, with their common centre of mass and the ways gone. */
export function IceView({ setup, shown, seconds }: { setup: Setup; shown: PullFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [left, right, center] = places(setup, seconds);
  const px = (metres: number) => SCENE.left + (metres / setup.gap_m) * (SCENE.right - SCENE.left);
  const metres = (value: number) => `${formatNumber(value, 2, locale)} m`;
  const pull = `${formatNumber(setup.pull_n, 0, locale)} N`;
  const drawn = 1 - (right - left) / setup.gap_m;
  const [shareLeft, shareRight] = HAULERS[setup.hauler];
  const seam = px(shown.meet_m ?? shown.center_m);
  // The words over the centre of mass stay in the picture where friction has moved it to one side.
  const word = Math.min(470, Math.max(100, px(center)));
  const room = (px(right) - px(left)) / 2 - 4;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tugofwar.view_ice")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground from={0} to={seam} floor={setup.floor_left} />
      <Ground from={seam} to={SCENE.width} floor={setup.floor_right} />
      <line x1={0} y1={SCENE.ground} x2={SCENE.width} y2={SCENE.ground} stroke="currentColor" strokeOpacity={0.5} />
      <line
        x1={px(center)}
        y1={LINES.center + 7}
        x2={px(center)}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <polygon
        points={`${px(center)},${SCENE.ground} ${px(center) - 7},${SCENE.ground + SCENE.thick} ${px(center) + 7},${SCENE.ground + SCENE.thick}`}
        className="fill-current"
      />
      <text x={word} y={LINES.center} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {t("experiments.tugofwar.scene.center")}
      </text>
      <line
        x1={px(left)}
        y1={SCENE.rope}
        x2={px(right)}
        y2={SCENE.rope}
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Person side="left" x={px(left)} mass={setup.left_kg} coil={shareLeft * drawn} />
      <Person side="right" x={px(right)} mass={setup.right_kg} coil={shareRight * drawn} />
      <line x1={px(0)} y1={SCENE.ground} x2={px(left)} y2={SCENE.ground} stroke={hue(LEFT_HUE)} strokeWidth={4} />
      <line
        x1={px(setup.gap_m)}
        y1={SCENE.ground}
        x2={px(right)}
        y2={SCENE.ground}
        stroke={hue(RIGHT_HUE)}
        strokeWidth={4}
      />
      <Pull side="left" x={px(left)} room={room} pull={pull} />
      <Pull side="right" x={px(right)} room={room} pull={pull} />
      <text x={12} y={LINES.way} fontSize={13} className="fill-current">
        {t("experiments.tugofwar.scene.way", { way: metres(left) })}
      </text>
      <text x={SCENE.width - 12} y={LINES.way} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.tugofwar.scene.way", { way: metres(setup.gap_m - right) })}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 38, right: 308, top: 24, base: 146 } as const;
const STEPS = 90;
/** How many seconds the first chart shows while nobody slides. */
const STILL_S = 5;

/** The axes, the ticks up the left one and the two axes' words. */
function Axes({ ticks, up, along }: { ticks: { y: number; label: string }[]; up: string; along: string }) {
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map((tick) => (
        <text
          key={tick.label}
          x={CHART.left - 8}
          y={tick.y + 3}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {tick.label}
        </text>
      ))}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {along}
      </text>
    </g>
  );
}

/** Where the two and their common centre of mass are, over the seconds until they meet. */
export function WayChart({ setup, shown, seconds }: { setup: Setup; shown: PullFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const last = shown.meet_s ?? STILL_S;
  const x = (s: number) => CHART.left + (s / last) * (CHART.right - CHART.left);
  const y = (metres: number) => CHART.base - (metres / setup.gap_m) * (CHART.base - CHART.top);
  const moments = Array.from({ length: STEPS + 1 }, (_, i) => (i * last) / STEPS);
  const at = moments.map((s) => places(setup, s));
  const line = (which: 0 | 1 | 2) =>
    moments.map((s, i) => `${x(s).toFixed(1)},${y(at[i][which]).toFixed(1)}`).join(" ");
  const now = places(setup, seconds);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tugofwar.view_way")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        ticks={[0, setup.gap_m].map((metres) => ({
          y: y(metres),
          label: formatNumber(metres, metres % 1 ? 1 : 0, locale),
        }))}
        up={t("experiments.tugofwar.chart.axis_place")}
        along={t("experiments.tugofwar.chart.axis_time", { s: formatNumber(last, 1, locale) })}
      />
      <polyline points={line(2)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 4" />
      <polyline points={line(0)} fill="none" stroke={hue(LEFT_HUE)} strokeWidth={2.5} />
      <polyline points={line(1)} fill="none" stroke={hue(RIGHT_HUE)} strokeWidth={2.5} />
      <circle cx={x(Math.min(seconds, last))} cy={y(now[0])} r={5} fill={hue(LEFT_HUE)} stroke="currentColor" />
      <circle cx={x(Math.min(seconds, last))} cy={y(now[1])} r={5} fill={hue(RIGHT_HUE)} stroke="currentColor" />
    </svg>
  );
}

/** The second chart: how strong a pull it goes to, the metres it shows, and its three grounds. */
const SPOTS = { most: 400, from: 5.5, to: 9.5, steps: 400 } as const;
const GROUNDS = [
  { floor: "smooth", hue: LEFT_HUE },
  { floor: "skates", hue: ICE_HUE },
  { floor: "shoes_ice", hue: RIGHT_HUE },
] as const;

/** Where the page's two meet against the pull, on smooth ice, on skates and in shoes. */
export function SpotChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (pull: number) => CHART.left + (pull / SPOTS.most) * (CHART.right - CHART.left);
  const y = (metres: number) =>
    CHART.base - ((metres - SPOTS.from) / (SPOTS.to - SPOTS.from)) * (CHART.base - CHART.top);
  const pulls = Array.from({ length: SPOTS.steps }, (_, i) => ((i + 1) * SPOTS.most) / SPOTS.steps);
  const line = (floor: Floor) =>
    pulls
      .map((pull_n) => [pull_n, figures({ ...start, pull_n, floor_left: floor, floor_right: floor }).meet_m] as const)
      .flatMap(([pull, meet]) => (meet === null ? [] : [`${x(pull).toFixed(1)},${y(meet).toFixed(1)}`]))
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tugofwar.view_spot")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        ticks={[6, 7, 8, 9].map((metres) => ({ y: y(metres), label: formatNumber(metres, 0, locale) }))}
        up={t("experiments.tugofwar.spot.axis_place")}
        along={t("experiments.tugofwar.spot.axis_pull", { n: formatNumber(SPOTS.most, 0, locale) })}
      />
      {GROUNDS.map((ground, row) => (
        <g key={ground.floor}>
          <polyline points={line(ground.floor)} fill="none" stroke={hue(ground.hue)} strokeWidth={2.5} />
          <line x1={140} y1={34 + 16 * row} x2={158} y2={34 + 16 * row} stroke={hue(ground.hue)} strokeWidth={2.5} />
          <text x={164} y={37 + 16 * row} fontSize={10} className="fill-current">
            {t(`experiments.tugofwar.floors.${ground.floor}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
