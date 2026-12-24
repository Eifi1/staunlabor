/**
 * The drawings of the lockstitch's page: `MachineView`, `SeamView`, `LoopView`.
 *
 * Apart from `sewing-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sewing-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/sewing.ts`); how far apart the parts stand is the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { crossing, figures, HOLE, moment, otherEnd, type Moment, type Seam } from "./simulate/sewing";
import { STAGE, VIEW_FRAME } from "./stage";

/** The threads' colours, the same in every view. */
const HUES = { needle: 0, bobbin: 1 } as const;
type Point = readonly [number, number];

/** The view in its own units: the needle's hole, the cloth, the case's radius, a stitch, the needle's
 *  eye at its lowest and its stroke, the thread's way above the cloth. */
const VIEW = { width: 460, height: 326, x: 230, top: 96, foot: 118, r: 66, stitch: 56, low: 170, stroke: 150 };
const ABOVE = { discs: 84, lever: 150, guide: 218, y: 34 } as const;
/** Where the lower thread leaves the case: this share of a turn after the top. */
const EXIT = 340 / 360;
/** The axle's half width, in the case's radii: a little less than the strand's distance when it is stopped. */
const AXLE = 0.09;

const line = (points: readonly Point[]) => `M${points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" L")}`;
/** A point on a circle round `centre`, `turn` of a turn clockwise from its top. */
const onRim = ([x, y]: Point, r: number, turn: number): Point => [
  x + r * Math.sin(2 * Math.PI * turn),
  y - r * Math.cos(2 * Math.PI * turn),
];

/** The part of the case on the loop's far side, which has gone through it already. */
function gonePath(centre: Point, r: number, hook: number): string {
  const other = otherEnd(hook);
  if (other === null) return "";
  const from = onRim(centre, r, other / (2 * Math.PI));
  const to = onRim(centre, r, hook);
  const large = 2 * Math.PI * hook - other > Math.PI ? 1 : 0;
  return `${line([from])} A${r},${r} 0 ${large} 1 ${to.map((v) => v.toFixed(2)).join(",")} Z`;
}

/** The bobbin in its case and the hook round it; the part gone through the loop tinted. */
function Bobbin({ centre, r, hook, holds, through }: { centre: Point; r: number; hook: number } & BobbinState) {
  const hue = useChartHue();
  const [cx, cy] = centre;
  const tint = { fill: hue(HUES.needle), fillOpacity: 0.28 };
  const [beak, back, under] = [
    onRim(centre, r * 1.07, hook),
    onRim(centre, r * 1.17, hook - 0.05),
    onRim(centre, r * 1.03, hook - 0.05),
  ];
  const [from, to] = [onRim(centre, r * 1.1, hook - 0.6), onRim(centre, r * 1.1, hook - 0.04)];
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      <circle
        cx={cx}
        cy={cy}
        r={r * 0.62}
        fill="none"
        stroke={hue(HUES.bobbin)}
        strokeWidth={r * 0.3}
        strokeOpacity={0.75}
      />
      {holds && through === 1 && <circle cx={cx} cy={cy} r={r} {...tint} />}
      {holds && <path d={gonePath(centre, r, hook)} {...tint} />}
      <path
        d={`${line([from])} A${r * 1.1},${r * 1.1} 0 1 1 ${to.map((v) => v.toFixed(2)).join(",")}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={r * 0.1}
      />
      <path d={`${line([beak, back, under])} Z`} className="fill-current" />
    </>
  );
}

interface BobbinState {
  /** Whether the hook holds a loop, and the share of the bobbin gone through it. */
  holds: boolean;
  through: number;
}

/** The axle a bobbin must not have, drawn over the strand that is stopped by it. */
function Axle({ centre: [cx, cy], r }: { centre: Point; r: number }) {
  return <circle cx={cx} cy={cy} r={r * AXLE} className="fill-current" stroke="var(--bg-surface-2)" strokeWidth={1} />;
}

/** A thread sewn in: along the cloth at `along`, at every hole to where the two threads cross. */
function sewn(holes: readonly Point[], along: number, nudge: number): Point[] {
  return holes.flatMap(([x, y]): Point[] => [
    [x - 2.5, along],
    [x - 1.5, y + nudge],
    [x + 1.5, y + nudge],
    [x + 2.5, along],
  ]);
}

/** The two threads' ways through cloth and machine at one moment. */
function threadsOf(now: Moment, pull: number, eye: number, centre: Point) {
  const { x, top, foot, r, stitch } = VIEW;
  const depth = top + crossing(pull) * (foot - top);
  const rim = centre[1] - r;
  const at = (k: number) => x - stitch * (now.fed - k);
  const holes = Array.from({ length: now.passed }, (_, k): Point => [at(k), depth]).filter(([hx]) => hx > 8);
  // The youngest stitch is still being drawn up into the cloth.
  const last = holes.length - 1;
  if (last >= 0 && now.tight < 1 && !now.holds) holes[last] = [x, rim + (depth - rim) * now.tight];
  const start = now.passed > holes.length ? 8 : Math.max(8, at(-1));
  const hook = onRim(centre, r, now.hook);
  const exit = onRim(centre, r, EXIT);
  const upper: Point[] = [[start, top - 1], ...sewn(holes, top - 1, 1.5)];
  const lower: Point[] = [[start, foot + 1], ...sewn(holes, foot + 1, -1.5)];
  const pulledUp = last >= 0 && holes[last][1] > foot;
  if (pulledUp) lower.splice(-4, 4, holes[last]);
  if (now.holds) {
    upper.push([x - 1.5, top], [x - 1.5, foot]);
    if (now.hook > EXIT) lower.push(hook);
  } else if (eye > top) upper.push([x - 1.5, top], [x - 1.5, eye]);
  else upper.push([x, eye]);
  lower.push(exit);
  // The strand before the bobbin comes down along the needle while its eye is under the cloth.
  const from: Point[] =
    eye > foot
      ? [[x + 1.5, eye]]
      : [
          [x, eye],
          [x + 1.5, Math.max(top, eye)],
          [x + 1.5, foot],
        ];
  return { upper, lower, before: [...from, hook], behind: [[x - 1.5, foot] as Point, hook] };
}

/** Needle, thread guide, tension discs and take-up lever, which gives thread while the loop grows. */
function Head({ now, eye }: { now: Moment; eye: number }) {
  const hue = useChartHue();
  const { x, top } = VIEW;
  const lever = 18 + 14 * (1 - now.needle) + 36 * now.out;
  const way: Point[] = [
    [0, ABOVE.y],
    [ABOVE.discs, ABOVE.y],
    [ABOVE.lever, lever],
    [ABOVE.guide, 6],
    [x + 1.5, Math.min(eye, top)],
    [x + 1.5, eye],
  ];
  return (
    <>
      <path
        d={`M${x - 4},0 V${eye - 6} L${x},${eye + 9} L${x + 4},${eye - 6} V0 Z`}
        className="fill-current"
        fillOpacity={0.45}
      />
      <ellipse cx={x} cy={eye} rx={1.6} ry={4} fill="var(--bg-surface-2)" />
      <path d={line(way)} fill="none" stroke={hue(HUES.needle)} strokeWidth={2.5} strokeLinejoin="round" />
      {[-4, 4].map((side) => (
        <ellipse key={side} cx={ABOVE.discs} cy={ABOVE.y + side * 1.6} rx={13} ry={3} className="fill-current" />
      ))}
      <circle cx={ABOVE.lever} cy={lever} r={6} fill="none" stroke="currentColor" strokeWidth={3} />
      <circle cx={ABOVE.guide} cy={6} r={3} className="fill-current" />
    </>
  );
}

/** What is what, at the left; the handwheel, the stitches and the share gone through, at the right. */
function Notes({ now, turns, loose }: { now: Moment; turns: number; loose: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.sewing.scene.${key}`, o);
  const names = [
    { key: "needle", colour: hue(HUES.needle) },
    { key: "bobbin", colour: hue(HUES.bobbin) },
    { key: "hook", colour: "currentColor" },
  ];
  const wheel: Point = [380, 184];
  return (
    <>
      {names.map(({ key, colour }, k) => (
        <g key={key}>
          <line x1={10} x2={28} y1={200 + 20 * k} y2={200 + 20 * k} stroke={colour} strokeWidth={4} />
          <text x={34} y={204 + 20 * k} fontSize={11} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      <circle
        cx={wheel[0]}
        cy={wheel[1]}
        r={26}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeOpacity={0.6}
      />
      <circle {...dot(onRim(wheel, 26, turns))} r={5} className="fill-current" />
      <text x={wheel[0]} y={230} textAnchor="middle" fontSize={11} className="fill-current">
        {w("wheel")}
      </text>
      <text x={wheel[0]} y={258} textAnchor="middle" fontSize={13} fontWeight={600} className="fill-current">
        {w("stitches", { n: formatNumber(now.passed, 0, locale) })}
      </text>
      <text x={wheel[0]} y={280} textAnchor="middle" fontSize={11} className="fill-current">
        {now.holds ? w("through", { share: formatNumber(100 * now.through, 0, locale) }) : loose ? "" : w("fixed")}
      </text>
    </>
  );
}

const dot = ([cx, cy]: Point) => ({ cx, cy });

/**
 * The machine cut open: the cloth from the side with the stitches made, needle, take-up lever and
 * tension above it, hook and bobbin below; the loop as two strands, one before the bobbin, one
 * (dashed) behind it; the part of the bobbin that has gone through it tinted.
 */
export function MachineView({ seam, turns }: { seam: Seam; turns: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = moment(turns, seam.loose);
  const { x, top, foot, r } = VIEW;
  const centre: Point = [x, foot + HOLE * r];
  const eye = VIEW.low - VIEW.stroke * now.needle;
  const threads = threadsOf(now, seam.pull, eye, centre);
  const strand = { fill: "none", stroke: hue(HUES.needle), strokeWidth: 2.5, strokeLinejoin: "round" } as const;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.sewing.view_machine")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {now.holds && <path d={line(threads.behind)} {...strand} strokeOpacity={0.6} />}
      <Bobbin centre={centre} r={r} hook={now.hook} holds={now.holds} through={now.through} />
      {now.holds && <path d={line(threads.behind)} {...strand} strokeOpacity={0.7} strokeDasharray="3 5" />}
      <Head now={now} eye={eye} />
      <rect x={8} y={top} width={VIEW.width - 16} height={foot - top} className="fill-current" fillOpacity={0.14} />
      <path d={line(threads.upper)} {...strand} />
      <path d={line(threads.lower)} {...strand} stroke={hue(HUES.bobbin)} />
      {now.holds && <path d={line(threads.before)} {...strand} />}
      {!seam.loose && <Axle centre={centre} r={r} />}
      <Notes now={now} turns={turns} loose={seam.loose} />
    </svg>
  );
}

/** The seam's section in its own units: millimetres to units, the cloth's middle. */
const SEAM = { width: 440, height: 196, mm: 22, middle: 98 } as const;

/** Twenty millimetres of the seam from the side, to scale: cloth, stitches and where the threads cross. */
export function SeamView({ seam }: { seam: Seam }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(seam);
  const half = (seam.cloth / 2) * SEAM.mm;
  const [top, foot] = [SEAM.middle - half, SEAM.middle + half];
  const step = seam.stitch * SEAM.mm;
  const cross = top + f.depth * SEAM.mm;
  const holes = Array.from({ length: Math.floor(SEAM.width / step + 0.5) }, (_, k): Point => [(k + 0.5) * step, cross]);
  const thread = (along: number, nudge: number) =>
    line([[0, along], ...sewn(holes, along, nudge), [SEAM.width, along]]);
  const words = (key: string, mm: number) => t(`experiments.sewing.scene.${key}`, { mm: formatNumber(mm, 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${SEAM.width} ${SEAM.height}`}
      role="img"
      aria-label={t("experiments.sewing.view_seam")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={top} width={SEAM.width} height={2 * half} className="fill-current" fillOpacity={0.14} />
      <path d={thread(top - 1.5, 1.5)} fill="none" stroke={hue(HUES.needle)} strokeWidth={3} strokeLinejoin="round" />
      <path d={thread(foot + 1.5, -1.5)} fill="none" stroke={hue(HUES.bobbin)} strokeWidth={3} strokeLinejoin="round" />
      <text x={10} y={18} fontSize={12} className="fill-current">
        {words("needle_uses", f.needle_thread)}
      </text>
      <text x={10} y={SEAM.height - 9} fontSize={12} className="fill-current">
        {words("bobbin_uses", f.bobbin_thread)}
      </text>
    </svg>
  );
}

/** The four moments of the trick's drawing, in turns of the hook, and one cell in its own units. */
const LOOP = { hooks: [0.35, 0.5, 0.65, 1], cell: 115, r: 36, hole: 22, height: 160 } as const;

/** The loop on its way round the bobbin, four times, with the share of the bobbin gone through it. */
export function LoopView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cell, r, hole } = LOOP;
  const strand = { fill: "none", stroke: hue(HUES.needle), strokeWidth: 2.5 } as const;
  return (
    <svg
      viewBox={`0 0 ${cell * LOOP.hooks.length} ${LOOP.height}`}
      role="img"
      aria-label={t("experiments.sewing.view_loop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LOOP.hooks.map((hook, k) => {
        const [x, whole] = [(k + 0.5) * cell, hook === 1];
        const centre: Point = [x, hole + HOLE * r];
        // At 1 the hook is back at the top: the strands lie side by side there.
        const at = onRim(centre, r, hook);
        const through = whole ? 1 : moment(200 / 360 + hook / 2, true).through;
        const lower: Point[] = [[x - 46, hole + 2], ...(whole ? [at] : []), onRim(centre, r, EXIT)];
        return (
          <g key={hook}>
            <Bobbin centre={centre} r={r} hook={hook} holds through={through} />
            <path d={line([[x - 2, hole], at])} {...strand} strokeOpacity={0.7} strokeDasharray="3 4" />
            <path d={line(lower)} {...strand} stroke={hue(HUES.bobbin)} />
            <path d={line([[x + 2, hole], at])} {...strand} />
            <line
              x1={x - 48}
              x2={x + 48}
              y1={hole - 4}
              y2={hole - 4}
              stroke="currentColor"
              strokeOpacity={0.3}
              strokeWidth={8}
            />
            <text
              x={x}
              y={LOOP.height - 12}
              textAnchor="middle"
              fontSize={14}
              fontWeight={600}
              className="fill-current"
            >
              {`${formatNumber(100 * through, 0, locale)} %`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
