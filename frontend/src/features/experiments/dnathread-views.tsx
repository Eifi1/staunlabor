/**
 * The drawings of the DNA thread's page: `SceneView` (the nucleus with its thread, pulled out of it past a disc that fills),
 * `RulerView` (nucleus, thread and all threads beside the Moon, the Sun and Neptune) and `TrickView` (the share of the nucleus
 * its thread takes over the nucleus' width); and how a length and a number are written (`lengthText`, `digitsOf`, `twoFigures`).
 *
 * Apart from `dnathread-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `dnathread-sections.tsx` the text. Every number drawn is the port's (`simulate/dnathread.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AU_M,
  CELLS,
  FOOTBALL_M,
  NUCLEUS_UM,
  PACKED,
  THICK_NM,
  type Thread,
  type ThreadFigures,
} from "./simulate/dnathread";
import { STAGE, VIEW_FRAME } from "./stage";

/** The sizes the scene names: the real ones, or all blown up until the nucleus is as wide as a football. */
export type Scale = "real" | "football";

/** How many digits after the point give a number's first two figures, or all of its whole ones. */
export function digitsOf(value: number): number {
  // A number that would round up to the next power of ten takes that one's digits: "10", not "10.0".
  return value > 0 ? Math.min(6, Math.max(0, 1 - Math.floor(Math.log10(value * 1.005)))) : 0;
}

/** Two figures of a number, all of its whole ones: 0.073, 2.3, 76, 3847. */
export const twoFigures = (value: number, locale: string) => formatNumber(value, digitsOf(value), locale);

/** Metres in the unit that suits them, millimetres to kilometres; metres to the centimetre under ten. */
export function lengthText(m: number, locale: string): string {
  if (m === 0) return `0\u00a0m`;
  if (m >= 1000) return `${twoFigures(m / 1000, locale)}\u00a0km`;
  if (m >= 1) return `${formatNumber(m, m < 9.995 ? 2 : 0, locale)}\u00a0m`;
  return m >= 0.01 ? `${twoFigures(100 * m, locale)}\u00a0cm` : `${twoFigures(1000 * m, locale)}\u00a0mm`;
}

/** The narrowest nucleus, rounded up to a tenth, so that a nucleus as wide as the text says does hold the thread. */
export const narrowestText = (um: number, locale: string) => formatNumber(Math.ceil(10 * um) / 10, 1, locale);

/** The page's words and the reader's locale. */
export function useThreadWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.dnathread.${key}`, values);
  return { say, locale };
}

/** The scene in its own units: the nucleus left, the disc right, the thread between them. */
const SCENE = { width: 400, height: 240, x: 80, y: 128, r: 54, words: 160, disc: 332, rim: 38, hole: 7 } as const;
/** Pieces of the drawn tangle. */
const BENDS = 900;
/** How far a thread that does not go in stands out of the nucleus, in its radii. */
const OVERFULL = 1.25;

/** The tangle in the nucleus, a curve winding through the middle, `left` of it still there; drawn, not calculated. */
function tangle(left: number, reach: number): string {
  const count = Math.round(left * BENDS);
  return Array.from({ length: count + 1 }, (_, i) => {
    const s = (i / BENDS) * 40 * Math.PI;
    const from = reach * Math.sin(s * 1.37 + 0.4);
    const turn = 0.61 * s + 0.5 * Math.sin(2.3 * s);
    return `${(SCENE.x + from * Math.cos(turn)).toFixed(1)},${(SCENE.y + from * Math.sin(turn)).toFixed(1)}`;
  }).join(" ");
}

/**
 * The nucleus with what is left of its thread in it. The tangle stands out of a nucleus too small for it, whose rim is then red
 * and broken: without that, and the scene's words under it, it looks like a slip of the drawing (Marcel, 2026-12-27).
 */
function Nucleus({ left, bursts, colour }: { left: number; bursts: boolean; colour: string }) {
  const { x, y, r } = SCENE;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" />
      {left > 0 && (
        <polyline
          points={tangle(left, r * (bursts ? OVERFULL : 0.92))}
          fill="none"
          stroke={colour}
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      )}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={bursts ? "var(--danger)" : "currentColor"}
        strokeWidth={bursts ? 2.5 : 2}
        strokeDasharray={bursts ? "6 4" : undefined}
      />
    </g>
  );
}

/** A compact disc, filled from the inside as far as the thread has been read. */
function Disc({ read, colour }: { read: number; colour: string }) {
  const { disc: x, y, rim, hole } = SCENE;
  return (
    <g>
      <circle cx={x} cy={y} r={rim} fill="var(--bg-surface)" />
      {read > 0 && <circle cx={x} cy={y} r={hole + read * (rim - hole)} fill={colour} fillOpacity={0.55} />}
      <circle cx={x} cy={y} r={hole} fill="var(--bg-surface)" stroke="currentColor" />
      <circle cx={x} cy={y} r={rim} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

/** The nucleus and its thread, which runs out of it past the disc; in the real sizes or in a football's. */
export function SceneView({ thread, f, scale }: { thread: Thread; f: ThreadFigures; scale: Scale }) {
  const { say, locale } = useThreadWords();
  const hue = useChartHue();
  const real = scale === "real";
  const out = real ? f.out_m : thread.pulled * f.football_km * 1000;
  const whole = real ? f.length_m : f.football_km * 1000;
  const nucleus = real
    ? `${formatNumber(thread.nucleus_um, 1, locale)}\u00a0µm`
    : `${formatNumber(100 * FOOTBALL_M, 0, locale)}\u00a0cm`;
  const thick = real ? `${formatNumber(THICK_NM, 0, locale)}\u00a0nm` : `${twoFigures(f.football_mm, locale)}\u00a0mm`;
  const { x, y, r, words } = SCENE;
  // With all of it out nothing stands over the rim any more.
  const bursts = f.share > PACKED && thread.pulled < 1;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={x} y={40} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {say("scene.nucleus", { size: nucleus })}
      </text>
      <text x={words} y={40} fontSize={13} fontWeight={600} className="fill-current">
        {say("scene.out", { length: lengthText(out, locale) })}
      </text>
      <text x={words} y={58} fontSize={12} className="fill-current">
        {say("scene.whole", { length: lengthText(whole, locale) })}
      </text>
      <Nucleus left={1 - thread.pulled} bursts={bursts} colour={hue(0)} />
      {bursts && (
        <text x={x} y={218} fontSize={13} fontWeight={600} textAnchor="middle" fill="var(--danger)">
          {say("scene.bursts")}
        </text>
      )}
      {thread.pulled > 0 && thread.pulled < 1 && (
        <line x1={x + r} y1={y} x2={SCENE.disc - SCENE.rim} y2={y} stroke={hue(0)} strokeWidth={1.6} />
      )}
      <Disc read={thread.pulled} colour={hue(1)} />
      <text x={words} y={196} fontSize={13} fontWeight={600} className="fill-current">
        {say("scene.read", { discs: twoFigures(f.out_discs, locale) })}
      </text>
      <text x={words} y={214} fontSize={12} className="fill-current">
        {say("scene.thick", { thick })}
      </text>
    </svg>
  );
}

/** The ruler in its own units; it runs from a micrometre to 10¹⁵ m, each step of its axis a thousand times the last. */
const RULER = { width: 330, height: 226, left: 18, right: 312, top: 30, row: 27, base: 184, from: -6, to: 15 } as const;
const along = (m: number) =>
  RULER.left + ((Math.log10(m) - RULER.from) / (RULER.to - RULER.from)) * (RULER.right - RULER.left);
const STEPS = [
  { m: 1e-6, name: "1\u00a0µm" },
  { m: 1e-3, name: "1\u00a0mm" },
  { m: 1, name: "1\u00a0m" },
  { m: 1e3, name: "1\u00a0km" },
  { m: 1e6, name: "10³\u00a0km" },
  { m: 1e9, name: "10⁶\u00a0km" },
  { m: 1e12, name: "10⁹\u00a0km" },
] as const;
/** The Moon's mean distance from the Earth, m, and Neptune's from the Sun (Wikipedia, "Lunar distance" and "Neptune"). */
const MOON_M = 3.84399e8;
const NEPTUNE_M = 30.07 * AU_M;

/** The nucleus, its thread and the threads of all cells on one ruler with the Moon, the Sun and Neptune. */
export function RulerView({ thread, f }: { thread: Thread; f: ThreadFigures }) {
  const { say, locale } = useThreadWords();
  const hue = useChartHue();
  const rows = [
    { key: "nucleus", m: thread.nucleus_um * 1e-6, own: true },
    { key: "thread", m: f.length_m, own: true },
    { key: "moon", m: MOON_M, own: false },
    { key: "sun", m: AU_M, own: false },
    { key: "neptune", m: NEPTUNE_M, own: false },
    { key: "all", m: CELLS * f.length_m, own: true },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${RULER.width} ${RULER.height}`}
      role="img"
      aria-label={say("view_ruler")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, m, own }, i) => {
        const y = RULER.top + i * RULER.row;
        const colour = own ? hue(0) : "currentColor";
        return (
          <g key={key}>
            <text x={RULER.left} y={y - 7} fontSize={11} fontWeight={own ? 600 : 400} className="fill-current">
              {say(`ruler.${key}`, { length: lengthText(f.length_m, locale) })}
            </text>
            <line x1={RULER.left} y1={y} x2={along(m)} y2={y} stroke={colour} strokeWidth={own ? 2.5 : 1.2} />
            <circle cx={along(m)} cy={y} r={own ? 4 : 3} fill={colour} />
          </g>
        );
      })}
      <line x1={RULER.left} y1={RULER.base} x2={RULER.right} y2={RULER.base} stroke="currentColor" />
      {STEPS.map(({ m, name }) => (
        <g key={name}>
          <line x1={along(m)} y1={RULER.base} x2={along(m)} y2={RULER.base + 5} stroke="currentColor" />
          <text x={along(m)} y={RULER.base + 17} fontSize={10.5} textAnchor="middle" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <text
        x={(RULER.left + RULER.right) / 2}
        y={RULER.base + 34}
        fontSize={10.5}
        textAnchor="middle"
        className="fill-current"
      >
        {say("ruler.along")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units; shares from 10⁻⁵ to ten times the nucleus. */
const CHART = { width: 330, height: 236, left: 54, right: 312, top: 62, base: 194, low: -5, high: 1 } as const;
const across = (um: number) =>
  CHART.left + (Math.log(um / NUCLEUS_UM[0]) / Math.log(NUCLEUS_UM[1] / NUCLEUS_UM[0])) * (CHART.right - CHART.left);
/** A share's height, held at the chart's edges. */
function up(share: number): number {
  const at = (Math.log10(share) - CHART.low) / (CHART.high - CHART.low);
  return CHART.base - Math.min(1, Math.max(0, at)) * (CHART.base - CHART.top);
}

/** A line's name above the chart, beside a piece of it. */
function Key({ row, name, colour, dash }: { row: number; name: string; colour: string; dash?: string }) {
  const y = 12 + 14 * row;
  return (
    <g>
      <line x1={12} y1={y} x2={32} y2={y} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={38} y={y + 3.5} fontSize={10.5} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** Both axes with their figures. */
function Axes({ name }: { name: string }) {
  const { locale } = useThreadWords();
  return (
    <g className="fill-current" fontSize={10.5}>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[1e-5, 1e-3, 0.1, 10].map((share) => (
        <text key={share} x={CHART.left - 5} y={up(share) + 3.5} textAnchor="end">
          {`${formatNumber(100 * share, share < 1e-2 ? Math.round(-Math.log10(100 * share)) : 0, locale)}\u00a0%`}
        </text>
      ))}
      {[1, 2, 5, 10, 20, 40].map((um) => (
        <text key={um} x={across(um)} y={CHART.base + 14} textAnchor="middle">
          {formatNumber(um, 0, locale)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 32} textAnchor="middle">
        {name}
      </text>
    </g>
  );
}

/**
 * The share of the nucleus its thread takes over the nucleus' width, both in powers: twice as wide, an eighth of the share. A
 * thread ten times as thick takes a hundred times as much. Above the level line it does not go in; the dot is the page's cell.
 */
export function TrickView({ thread, f }: { thread: Thread; f: ThreadFigures }) {
  const { say } = useThreadWords();
  const hue = useChartHue();
  // A straight line on these axes, drawn only as far as they reach: the widths at which it takes ten times all and 10⁻⁵.
  const line = (times: number) => {
    const at = (share: number) => thread.nucleus_um * Math.cbrt((times * f.share) / share);
    const ends = [at(10 ** CHART.high), at(10 ** CHART.low)].map((um) =>
      Math.min(NUCLEUS_UM[1], Math.max(NUCLEUS_UM[0], um)),
    );
    const share = (um: number) => times * f.share * (thread.nucleus_um / um) ** 3;
    return ends.map((um) => `${across(um).toFixed(1)},${up(share(um)).toFixed(1)}`).join(" ");
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("trick.thread")} colour={hue(0)} />
      <Key row={1} name={say("trick.thicker")} colour={hue(2)} dash="2 3" />
      <Key row={2} name={say("trick.full")} colour={hue(1)} dash="6 3" />
      <Axes name={say("trick.along")} />
      <polyline points={line(100)} fill="none" stroke={hue(2)} strokeWidth={2} strokeDasharray="2 3" />
      <line
        x1={CHART.left}
        y1={up(PACKED)}
        x2={CHART.right}
        y2={up(PACKED)}
        stroke={hue(1)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <polyline points={line(1)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <circle cx={across(thread.nucleus_um)} cy={up(f.share)} r={4.5} fill={hue(0)} stroke="currentColor" />
    </svg>
  );
}
