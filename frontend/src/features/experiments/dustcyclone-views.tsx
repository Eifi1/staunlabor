/**
 * The drawings of the vacuum cleaner without a bag: `CycloneView` (the cyclone from the side, its dust whirling down, and one grain's way
 * from above) and `CatchChart` (how much is caught over the grains' size, for one row of cyclones or several).
 *
 * Apart from `dustcyclone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `dustcyclone-sections.tsx` the text below it. How many grains stay and how far one gets in its six turns are the port's
 * (`simulate/dustcyclone.ts`); the pace and how the grains leave the whirl are a sketch, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, GRAIN_UM, TURNS, type DustcycloneFigures, type Setup } from "./simulate/dustcyclone";
import { STAGE, VIEW_FRAME } from "./stage";

/** Dust in the air of a clear pot, the same by day and night. */
const AIR = "#d5e2ea";
const DUST = "#5a4632";
const METAL = "#66727c";
const MARK = "#c2410c";

type Point = readonly [number, number];

/** The cyclone in its own proportions, 60 units wide: the barrel and the cone twice as high as wide, the pipe half as wide. */
const SCENE = { width: 360, height: 324 } as const;
const POT = { x: 110, r: 30, top: 44, waist: 164, foot: 284, neck: 7.5, base: 316 } as const;
const PIPE = { r: 15, top: 12, end: 81.5 } as const;
/** The same cyclone from above: the ring between pipe and wall is as wide as the inlet, half the radius. */
const RING = { x: 264, y: 130, r: 62, from: 172 } as const;

const GRAINS = 80;
/** The seconds a grain takes through the drawing, and the shares of them at which it enters the whirl and leaves it. */
const PASSAGE_S = 6;
const ENTERS = 0.1;
const LEAVES = 0.7;
/** The grain seen from above: its turns in a second, and the seconds it is then left at its end. */
const TURNS_S = 1.5;
const REST_S = 1.5;

const part = (v: number) => v - Math.floor(v);

/** Where grain `k` is drawn, `age` of its way through: in the inlet, in the whirl, then down the cone or up the pipe. */
function placeOf(k: number, age: number, caught: boolean): Point {
  const height = 59 + 22 * (part(k * 0.7320508) - 0.5);
  if (age < ENTERS) return [8 + (age / ENTERS) * (POT.x - 8), height];
  const whirled = (age - ENTERS) / (LEAVES - ENTERS);
  const swing = Math.sin(2 * Math.PI * TURNS * whirled);
  const start = 0.55 + 0.4 * part(k * 0.41421356);
  if (age < LEAVES) {
    const out = caught ? start + (0.95 - start) * Math.min(1, 1.5 * whirled) : start;
    return [POT.x + POT.r * out * swing, height + (POT.waist - height) * whirled];
  }
  const after = (age - LEAVES) / (1 - LEAVES);
  if (!caught) {
    const r = POT.r * start + (9 - POT.r * start) * Math.min(1, 3 * after);
    return [POT.x + r * swing, POT.waist + (PIPE.top - POT.waist) * after];
  }
  const y = POT.waist + (POT.base - 14 - POT.waist) * after;
  const wide = Math.max(POT.neck, POT.r - ((POT.r - POT.neck) * (y - POT.waist)) / (POT.foot - POT.waist));
  return [POT.x + 0.85 * wide * swing, y];
}

function Dust({ setup, share, clock }: { setup: Setup; share: number; clock: number }) {
  return Array.from({ length: GRAINS }, (_, k) => {
    const way = part(k * 0.61803398875) + clock / PASSAGE_S;
    const lot = part(k * 0.7548776662 + Math.floor(way) * 0.569840291);
    const [cx, cy] = placeOf(k, part(way), lot < share);
    return <circle key={k} cx={cx} cy={cy} r={sizeOf(setup)} fill={DUST} />;
  });
}

/** A drawn grain's radius: larger for larger grains, far from to scale. */
const sizeOf = (setup: Setup) => 1.7 + 0.7 * Math.log10(setup.grain_um);

/** The pot, its pipe and its bin, with a heap as high as the share that is caught. */
function Pot({ share }: { share: number }) {
  const { x, r, top, waist, foot, neck, base } = POT;
  return (
    <g>
      <path
        d={`M8,${top}H${x + r}V${waist}L${x + neck},${foot}H${x + 28}V${base}H${x - 28}V${foot}H${x - neck}L${x - r},${waist}V${top + r}H8Z`}
        fill={AIR}
        stroke={METAL}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path d={`M${x - 26},${base - 1}Q${x},${base - 1 - 44 * share} ${x + 26},${base - 1}Z`} fill={DUST} />
      <rect
        x={x - PIPE.r}
        y={PIPE.top}
        width={2 * PIPE.r}
        height={PIPE.end - PIPE.top}
        fill={AIR}
        fillOpacity={0.8}
        stroke={METAL}
        strokeWidth={1.5}
      />
    </g>
  );
}

/** Where a grain from the inlet's middle is after so many turns, seen from above: the air turns clockwise, the drift is steady. */
function turned(turns: number, toWall: number): Point {
  const r = RING.r * (0.75 + 0.25 * Math.min(1, turns / toWall)) - 2;
  const angle = 2 * Math.PI * turns - Math.PI / 2;
  return [RING.x + r * Math.cos(angle), RING.y + r * Math.sin(angle)];
}

/** The cyclone from above with one grain's whole way, and the grain on it. */
function FromAbove({ setup, toWall, clock }: { setup: Setup; toWall: number | null; clock: number }) {
  const { x, y, r, from } = RING;
  const most = toWall === null ? 0 : Math.min(TURNS, toWall);
  const steps = Math.max(2, Math.ceil(48 * most));
  const way = Array.from({ length: steps + 1 }, (_, k) => turned((most * k) / steps, toWall ?? 1));
  const now = Math.min(most, TURNS_S * (clock % (most / TURNS_S + REST_S)));
  const [cx, cy] = turned(now, toWall ?? 1);
  return (
    <g>
      <path
        d={`M${from},${y - r}H${x}A${r},${r} 0 1 1 ${x - r * Math.cos(Math.PI / 6)},${y - r / 2}H${from}Z`}
        fill={AIR}
        stroke={METAL}
        strokeWidth={1.5}
      />
      <circle cx={x} cy={y} r={r / 2} fill="var(--bg-surface-2)" stroke={METAL} strokeWidth={1.5} />
      {toWall !== null && (
        <>
          <polyline
            points={`${from},${way[0][1].toFixed(1)} ${way.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ")}`}
            fill="none"
            stroke={DUST}
            strokeWidth={1}
          />
          <circle cx={cx} cy={cy} r={sizeOf(setup) + 1.8} fill={MARK} />
        </>
      )}
    </g>
  );
}

/** The words beside the drawing: what leaves, one grain's fate, and the cyclones' size. */
function Words({ setup, shown }: { setup: Setup; shown: DustcycloneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.dustcyclone.drawn.${key}`, o);
  const one = (v: number) => formatNumber(v, 1, locale);
  const { caught, turns } = shown;
  const out = caught === null ? null : 100 * (1 - caught);
  const fate = () => {
    if (turns === null) return d("no_model");
    if (turns > TURNS) return d("misses");
    return turns < 0.05 ? d("at_once") : d("reaches", { turns: one(turns) });
  };
  const size = { number: formatNumber(setup.cyclones, 0, locale), wide: one(setup.wide_cm) };
  return (
    <g fontSize={12} className="fill-current">
      <text x={8} y={36}>
        {d("in")}
      </text>
      {out !== null && (
        <text x={133} y={24} fontWeight={600}>
          {out < 0.1 ? d("out_least") : d("out", { share: one(out) })}
        </text>
      )}
      <text x={146} y={306}>
        {d("bin")}
      </text>
      <g textAnchor="middle">
        <text x={RING.x} y={54}>
          {d("above")}
        </text>
        <text x={RING.x} y={212}>
          {fate()}
        </text>
        <text x={RING.x} y={246}>
          {setup.cyclones === 1 ? d("single", { wide: size.wide }) : d("several", size)}
        </text>
      </g>
    </g>
  );
}

/** One of the cyclones from the side and from above, `clock` seconds in. */
export function CycloneView({ setup, clock }: { setup: Setup; clock: number }) {
  const { t } = useTranslation();
  const shown = figures(setup);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dustcyclone.view_cyclone")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Pot share={shown.caught ?? 0} />
      {shown.caught !== null && <Dust setup={setup} share={shown.caught} clock={clock} />}
      <FromAbove setup={setup} toWall={shown.turns} clock={clock} />
      <Words setup={setup} shown={shown} />
    </svg>
  );
}

/** The chart's frame in its own units. */
const FRAME = { width: 340, height: 214, left: 36, right: 324, top: 26, base: 170 } as const;
const SIZES = [0.5, 1, 3, 10, 30, 100] as const;
const SHARES = [0, 25, 50, 75, 100] as const;
const DASHES = [undefined, "9 3", "3 3"] as const;

const atSize = (um: number) =>
  FRAME.left + (Math.log(um / GRAIN_UM[0]) / Math.log(GRAIN_UM[1] / GRAIN_UM[0])) * (FRAME.right - FRAME.left);
const up = (percent: number) => FRAME.base - (percent / 100) * (FRAME.base - FRAME.top);

/** The curve of one row of cyclones; empty where the model gives nothing. */
function curveOf(setup: Setup): string {
  return Array.from({ length: 81 }, (_, k) => {
    const grain_um = Math.min(GRAIN_UM[1], GRAIN_UM[0] * (GRAIN_UM[1] / GRAIN_UM[0]) ** (k / 80));
    const { caught } = figures({ ...setup, grain_um });
    return caught === null ? "" : `${atSize(grain_um).toFixed(1)},${up(100 * caught).toFixed(1)}`;
  })
    .join(" ")
    .trim();
}

/** How much is caught over the grains' size, a line for each row of cyclones; `dot` marks the grains the reader has chosen. */
export function CatchChart({ rows, label, dot }: { rows: readonly Setup[]; label: string; dot?: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, width, height } = FRAME;
  const caught = dot && figures(dot).caught;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
        <path d={`M${left},${up(50)}H${right}`} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 3" />
        {SHARES.map((v) => (
          <text key={v} x={left - 5} y={up(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {SIZES.map((v) => (
          <g key={v}>
            <path d={`M${atSize(v)},${base}v4`} stroke="currentColor" />
            <text x={atSize(v)} y={base + 16} textAnchor="middle">
              {formatNumber(v, v < 1 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {t("experiments.dustcyclone.chart.caught")}
        </text>
        <text x={right} y={height - 8} textAnchor="end">
          {t("experiments.dustcyclone.chart.size")}
        </text>
      </g>
      {rows.map((setup, k) => (
        <polyline
          key={k}
          points={curveOf(setup)}
          fill="none"
          stroke={hue(k)}
          strokeWidth={2.4}
          strokeDasharray={DASHES[k]}
        />
      ))}
      {dot && typeof caught === "number" && (
        <circle cx={atSize(dot.grain_um)} cy={up(100 * caught)} r={5} fill={hue(0)} />
      )}
    </svg>
  );
}

/** The names of the chart's lines, under it, each with its line as it is drawn. */
export function CatchKey({ names }: { names: readonly string[] }) {
  const hue = useChartHue();
  return (
    <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {names.map((name, k) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
            <line x1={0} y1={4} x2={20} y2={4} stroke={hue(k)} strokeWidth={2.5} strokeDasharray={DASHES[k]} />
          </svg>
          {name}
        </span>
      ))}
    </p>
  );
}
