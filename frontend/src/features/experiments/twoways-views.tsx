/**
 * The drawings of the page of the click at the dark exit: `SceneView`, `PhaseChart`, `TrickView`.
 *
 * Apart from `twoways-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `twoways-sections.tsx` the text below it, and this file the drawings. Every share and amplitude drawn
 * is the port's (`simulate/twoways.ts`). The two spots on the ways are the calculation's two possibilities, which the
 * caption says; no path of a photon is drawn, since the model has none.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { amplitudes, figures, MOST_PHASE_DEG, type End, type Setup } from "./simulate/twoways";
import { STAGE, VIEW_FRAME } from "./stage";

const PHOTON_HUE = 1;
const DARK_HUE = 4;

/** How many photons ended at either exit and at the thing in the way. */
export interface Counts {
  exit_one: number;
  exit_two: number;
  hit: number;
}

/** The scene in its own units: the square of the ways, the source, the two detectors, the thing's place. */
const SCENE = { width: 580, height: 300, left: 130, right: 410, top: 110, bottom: 250 } as const;
const SOURCE_X = 36;
const EXIT_ONE_X = 510;
const EXIT_TWO_Y = 30;
const THING_X = 270;
const PLATE_X = 190;
/** The ways' lengths: to the first mirror, along either way, from the second mirror to the exits. */
const LEG = {
  before: SCENE.left - SOURCE_X,
  ways: SCENE.right - SCENE.left + SCENE.bottom - SCENE.top,
  after: EXIT_ONE_X - SCENE.right,
} as const;
const ALL = LEG.before + LEG.ways + LEG.after;
/** Where the thing stands along way 1 and along way 2, and where the covered box begins. */
const THING_AT = { one: THING_X - SCENE.left, two: SCENE.bottom - SCENE.top + THING_X - SCENE.left } as const;
const BOX_HALF = 30;

/** The place on a way, `along` it from the first mirror. */
function onWay(way: "one" | "two", along: number): [number, number] {
  const across = SCENE.right - SCENE.left;
  const up = SCENE.bottom - SCENE.top;
  if (way === "one") {
    return along <= across ? [SCENE.left + along, SCENE.bottom] : [SCENE.right, SCENE.bottom - (along - across)];
  }
  return along <= up ? [SCENE.left, SCENE.bottom - along] : [SCENE.left + along - up, SCENE.top];
}

interface Spot {
  at: [number, number];
  weight: number;
}

/** The calculation's possibilities at `share` of the way, each with its share of one. What a covered box hides, the
 *  drawing leaves out too: a spot that came out of it would give away that it is empty. */
function spotsAt(setup: Setup, share: number, covered: boolean): Spot[] {
  const gone = share * ALL;
  if (gone < LEG.before) return [{ at: [SOURCE_X + gone, SCENE.bottom], weight: 1 }];
  const along = gone - LEG.before;
  if (covered && along > THING_AT.two - BOX_HALF) return [];
  const through = setup.through_pct / 100;
  if (along < LEG.ways) {
    return (["one", "two"] as const)
      .filter((way) => setup.blocked !== way || along < THING_AT[way])
      .map((way) => ({ at: onWay(way, along), weight: way === "one" ? through : 1 - through }));
  }
  const { exit_one, exit_two } = figures(setup);
  const out = along - LEG.ways;
  const up = (out / LEG.after) * (SCENE.top - EXIT_TWO_Y);
  return [
    { at: [SCENE.right + out, SCENE.top], weight: exit_one },
    { at: [SCENE.right, SCENE.top - up], weight: exit_two },
  ];
}

/** A mirror at 45 degrees; a half-silvered one is thin and dashed. */
function Mirror({ x, y, half }: { x: number; y: number; half: boolean }) {
  return (
    <line
      x1={x - 17}
      y1={y + 17}
      x2={x + 17}
      y2={y - 17}
      stroke="currentColor"
      strokeWidth={half ? 3 : 6}
      strokeDasharray={half ? "7 4" : undefined}
    />
  );
}

/** A detector: a half disc open to the light, filled and ringed at the moment it clicks. */
function Detector({
  x,
  y,
  turn,
  clicks,
  colour,
}: {
  x: number;
  y: number;
  turn: number;
  clicks: boolean;
  colour: string;
}) {
  return (
    <g transform={`translate(${x},${y}) rotate(${turn})`}>
      {clicks && <circle r={26} fill={colour} fillOpacity={0.3} />}
      <path
        d="M0,-15 A15,15 0 0 1 0,15 Z"
        fill={clicks ? colour : "var(--bg-surface-2)"}
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** What stands in a way, or the covered box it may stand in. */
function Thing({ y, covered, hit, colour }: { y: number; covered: boolean; hit: boolean; colour: string }) {
  if (covered) {
    return (
      <g>
        <rect
          x={THING_X - BOX_HALF}
          y={y - BOX_HALF + 4}
          width={2 * BOX_HALF}
          height={2 * BOX_HALF - 8}
          rx={4}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={3}
        />
        <text x={THING_X} y={y + 9} fontSize={26} textAnchor="middle" className="fill-current font-semibold">
          ?
        </text>
      </g>
    );
  }
  return (
    <g>
      {hit && <circle cx={THING_X} cy={y} r={30} fill={colour} fillOpacity={0.4} />}
      <rect x={THING_X - 11} y={y - 18} width={22} height={36} rx={3} className="fill-current" />
    </g>
  );
}

/** The glass that makes way 2 later, thicker for more, with its angle under it. */
function Plate({ deg }: { deg: number }) {
  const locale = useLocale();
  const wide = 4 + (20 * deg) / MOST_PHASE_DEG;
  return (
    <g>
      <rect
        x={PLATE_X - wide / 2}
        y={SCENE.top - 16}
        width={wide}
        height={32}
        fill="currentColor"
        fillOpacity={0.3}
        stroke="currentColor"
      />
      <text x={PLATE_X} y={SCENE.top + 36} fontSize={15} textAnchor="middle" className="fill-current">
        {`${formatNumber(deg, 0, locale)}°`}
      </text>
    </g>
  );
}

/** The two exits' names and how often each has clicked, and how many photons the thing has swallowed. */
function CountWords({ counts, thingY }: { counts: Counts; thingY: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.twoways.scene.${key}`);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <g className="fill-current">
      <text x={EXIT_ONE_X} y={SCENE.top + 42} fontSize={15} textAnchor="middle">
        {w("exit_one")}
      </text>
      <text x={EXIT_ONE_X} y={SCENE.top + 66} fontSize={20} textAnchor="middle" className="font-semibold">
        {n(counts.exit_one)}
      </text>
      <text x={SCENE.right + 32} y={26} fontSize={15}>
        {w("exit_two")}
      </text>
      <text x={SCENE.right + 32} y={50} fontSize={20} className="font-semibold">
        {n(counts.exit_two)}
      </text>
      {thingY !== null && (
        <text
          x={THING_X}
          y={thingY === SCENE.top ? SCENE.top + 50 : SCENE.bottom - 36}
          fontSize={15}
          textAnchor="middle"
        >
          {`${w("hit")} ${n(counts.hit)}`}
        </text>
      )}
    </g>
  );
}

/**
 * The square of the two ways from above: the source, the half-silvered mirror that opens the ways, the two mirrors,
 * the second half-silvered one, an exit to the right and one upwards, each with its detector and its count.
 */
export function SceneView({
  setup,
  cover,
  share,
  end,
  counts,
}: {
  setup: Setup;
  /** The box in way 2: covered, its lid off, or none there. */
  cover: "on" | "off" | null;
  /** How far the photon has come, 0 to 1; `null` before the first. */
  share: number | null;
  /** Where the photon that has just arrived ended. */
  end: End | null;
  counts: Counts;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, bottom } = SCENE;
  const w = (key: string) => t(`experiments.twoways.scene.${key}`);
  const covered = cover === "on";
  const thingY = covered || setup.blocked === "two" ? top : setup.blocked === "one" ? bottom : null;
  const spots = share !== null && share < 1 ? spotsAt(setup, share, covered) : [];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.twoways.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${SOURCE_X},${bottom} H${right} V${EXIT_TWO_Y} M${left},${bottom} V${top} H${EXIT_ONE_X}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={2}
      />
      <rect x={10} y={bottom - 14} width={38} height={28} rx={4} className="fill-current" />
      <text x={10} y={bottom + 38} fontSize={15} className="fill-current">
        {w("source")}
      </text>
      {setup.phase_deg > 0 && <Plate deg={setup.phase_deg} />}
      {spots.map(({ at, weight }, i) => (
        <circle key={i} cx={at[0]} cy={at[1]} r={9} fill={hue(PHOTON_HUE)} fillOpacity={weight} />
      ))}
      <Mirror x={left} y={bottom} half />
      <Mirror x={right} y={bottom} half={false} />
      <Mirror x={left} y={top} half={false} />
      <Mirror x={right} y={top} half />
      {thingY !== null && <Thing y={thingY} covered={covered} hit={end === "hit"} colour={hue(PHOTON_HUE)} />}
      <text x={350} y={top - 11} fontSize={15} textAnchor="middle" className="fill-current">
        {w("way_two")}
      </text>
      <text x={350} y={bottom - 11} fontSize={15} textAnchor="middle" className="fill-current">
        {w("way_one")}
      </text>
      <Detector x={EXIT_ONE_X} y={top} turn={0} clicks={end === "exit_one"} colour={hue(PHOTON_HUE)} />
      <Detector x={right} y={EXIT_TWO_Y} turn={-90} clicks={end === "exit_two"} colour={hue(DARK_HUE)} />
      <CountWords counts={counts} thingY={covered ? null : thingY} />
    </svg>
  );
}

/** The chart in its own units; its two lines' names stand above it. */
const CHART = { width: 320, height: 214, left: 40, right: 306, base: 172, top: 44 } as const;
const phaseX = (deg: number) => CHART.left + (deg / MOST_PHASE_DEG) * (CHART.right - CHART.left);
const shareY = (share: number) => CHART.base - share * (CHART.base - CHART.top);

/** How many photons come to exit 2 over how much later way 2 is: with both ways free, and with one blocked, where the
 *  phase makes no difference. The dashed line is the reader's setting. */
export function PhaseChart({ choice }: { choice: { through_pct: number; phase_deg: number } }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.twoways.chart.${key}`);
  const free = (deg: number) => figures({ ...choice, phase_deg: deg, blocked: "none" }).exit_two;
  const blocked = shareY(figures({ ...choice, blocked: "two" }).exit_two);
  const points = Array.from({ length: 73 }, (_, i) => 5 * i)
    .map((deg) => `${phaseX(deg).toFixed(1)},${shareY(free(deg)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.twoways.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[
        { key: "free", colour: hue(PHOTON_HUE), y: 14 },
        { key: "blocked", colour: hue(DARK_HUE), y: 30 },
      ].map(({ key, colour, y }) => (
        <g key={key}>
          <line x1={CHART.left} y1={y - 4} x2={CHART.left + 18} y2={y - 4} stroke={colour} strokeWidth={3} />
          <text x={CHART.left + 24} y={y} fontSize={11} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {[0, 0.25, 0.5, 1].map((share) => (
        <text
          key={share}
          x={CHART.left - 5}
          y={shareY(share) + 4}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {`${100 * share} %`}
        </text>
      ))}
      {[0, 60, 180, 300, 360].map((deg) => (
        <text key={deg} x={phaseX(deg)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {`${deg}°`}
        </text>
      ))}
      <line x1={CHART.left} y1={blocked} x2={CHART.right} y2={blocked} stroke={hue(DARK_HUE)} strokeWidth={2.5} />
      <polyline points={points} fill="none" stroke={hue(PHOTON_HUE)} strokeWidth={2.5} />
      <line
        x1={phaseX(choice.phase_deg)}
        y1={CHART.top}
        x2={phaseX(choice.phase_deg)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <circle cx={phaseX(choice.phase_deg)} cy={shareY(free(choice.phase_deg))} r={4} fill={hue(PHOTON_HUE)} />
      <circle cx={phaseX(choice.phase_deg)} cy={blocked} r={4} fill={hue(DARK_HUE)} />
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the middle of each exit's column, an amplitude of one, the two rows. */
const TRICK = { width: 400, height: 186, columns: [110, 290], unit: 90, rows: [48, 134] } as const;

/** One exit in one row: way 1's arrow, way 2's set on its tip, and the square of where they end. */
function Sum({ x, y, one, two }: { x: number; y: number; one: number; two: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const from = x - (TRICK.unit * Math.max(one, one + two)) / 2;
  const arrow = (start: number, length: number, down: number, colour: string) => {
    if (length === 0) return null;
    const tip = start + TRICK.unit * length;
    const back = 8 * Math.sign(length);
    return (
      <g fill={colour} stroke={colour}>
        <line x1={start} y1={down} x2={tip - back} y2={down} strokeWidth={3} />
        <path d={`M${tip},${down} l${-back},-5 v10 Z`} stroke="none" />
      </g>
    );
  };
  const sum = one + two;
  const digits = (v: number) => (Number.isInteger(v) ? 0 : Number.isInteger(2 * v) ? 1 : 2);
  const n = (v: number) => formatNumber(v, digits(v), locale);
  return (
    <g>
      {arrow(from, one, y + 10, hue(PHOTON_HUE))}
      {arrow(from + TRICK.unit * one, two, y + 22, hue(DARK_HUE))}
      <text x={x} y={y + 45} fontSize={14} textAnchor="middle" className="fill-current">
        {`${n(sum)}² = ${n(sum ** 2)}`}
      </text>
    </g>
  );
}

/** Why the dark exit wakes up: what both ways bring to each exit, with both free and with way 2 blocked. */
export function TrickView() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.twoways.${key}`);
  const rows = (["none", "two"] as const).map((blocked) => amplitudes({ through_pct: 50, phase_deg: 0, blocked }));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={w("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {["scene.exit_one", "scene.exit_two"].map((key, i) => (
        <text
          key={key}
          x={TRICK.columns[i]}
          y={18}
          fontSize={14}
          textAnchor="middle"
          className="fill-current font-semibold"
        >
          {w(key)}
        </text>
      ))}
      {rows.map((a, i) => (
        <g key={i}>
          <text x={10} y={TRICK.rows[i] - 6} fontSize={12} className="fill-current">
            {w(i === 0 ? "trick.free" : "trick.blocked")}
          </text>
          <Sum x={TRICK.columns[0]} y={TRICK.rows[i]} one={a.first_one} two={a.first_two[0]} />
          <Sum x={TRICK.columns[1]} y={TRICK.rows[i]} one={a.second_one} two={a.second_two[0]} />
        </g>
      ))}
    </svg>
  );
}
