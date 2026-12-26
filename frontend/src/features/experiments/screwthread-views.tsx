/**
 * The drawings of the page of the screw that is a ramp: `SceneView` (the screw in its cut-open plates, beside it one turn of its thread
 * unrolled to a ramp with the load on it and the steepest slope friction holds) and `BudgetView` (where the torque goes, what holds the
 * screw and what turns it back); and whether the screw holds (`verdictOf`).
 *
 * Apart from `screwthread-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `screwthread-sections.tsx` the text. Every number drawn is the port's (`simulate/screwthread.ts`); how far the screw turns back is not.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { PITCH_MM, type ScrewFigures, type Setup } from "./simulate/screwthread";
import { STAGE, VIEW_FRAME } from "./stage";

/** The ramp, friction in the thread, friction under the head: the same in both themes. */
const RAMP = "rgb(222 98 48)";
const THREAD = "rgb(58 134 202)";
const HEAD = "rgb(120 134 150)";
const PLATE = "rgb(196 160 116)";

/** The page's words and the language numbers are written in. */
export function useScrewWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.screwthread.${key}`, values);
  return { say, locale };
}

type Verdict = "holds" | "head" | "even" | "turns" | "slides";

/** Whether the screw holds: by its thread, by its head alone, or not, and why; even where the page would show naught. */
export function verdictOf(f: ScrewFigures, joint: Setup["joint"]): Verdict {
  if (joint === "slides") return "slides";
  if (Math.abs(f.loosen_nm) < 0.0005) return "even";
  if (f.loosen_nm < 0) return "turns";
  return f.friction_deg < f.ramp_deg ? "head" : "holds";
}

/** The scene in its own units. */
const SCENE = { width: 400, height: 284 } as const;
/** The screw: its shank between `left` and `right`, from under the head at `top` to its tip at `tip`; how far it comes out. */
const SCREW = { left: 44, right: 80, top: 96, tip: 200, out: 14 } as const;
/** The ramp: its foot, its length, and where on it the load lies while it holds and once it has slid. */
const SLOPE = { foot: 156, base: 238, long: 230, holds: 0.62, slid: 0.13 } as const;

/** The threads one sees on the shank's near side, cut off at its tip; the first of them stands out. */
function Threads({ setup }: { setup: Setup }) {
  const wide = SCREW.right - SCREW.left;
  const pitch = (PITCH_MM[setup.size] * wide) / setup.size;
  const rise = (setup.starts * pitch) / 2;
  const count = Math.floor((SCREW.tip - SCREW.top + rise) / pitch);
  return (
    <g data-testid="threads">
      {Array.from({ length: count }, (_, i) => {
        const low = SCREW.top + (i + 1) * pitch;
        const over = Math.max(0, low - SCREW.tip);
        const first = i % setup.starts === 0;
        return (
          <line
            key={i}
            x1={SCREW.left + (over / rise) * wide}
            y1={low - over}
            x2={SCREW.right}
            y2={low - rise}
            stroke={first ? RAMP : "currentColor"}
            strokeWidth={first ? 2 : 1}
            strokeOpacity={first ? 1 : 0.6}
          />
        );
      })}
    </g>
  );
}

/** The screw from the side: its head on two plates, cut open, the lower one with the thread that holds it. */
function Screw({ setup, back }: { setup: Setup; back: boolean }) {
  const { say } = useScrewWords();
  const slides = setup.joint === "slides";
  return (
    <g>
      <g fill={PLATE} stroke="currentColor">
        <rect x={6} y={132} width={SCREW.left - 6} height={44} />
        <rect x={SCREW.right} y={132} width={118 - SCREW.right} height={44} />
        <g
          className="motion-safe:transition-transform motion-safe:duration-300"
          style={{ transform: `translateX(${slides ? 4 : 0}px)` }}
        >
          <rect x={6} y={102} width={SCREW.left - 11} height={30} />
          <rect x={SCREW.right + 5} y={102} width={113 - SCREW.right} height={30} />
        </g>
      </g>
      <g
        data-testid={back ? "screw-back" : "screw-holds"}
        className="motion-safe:transition-transform motion-safe:duration-700"
        style={{ transform: `translateY(${back ? -SCREW.out : 0}px)` }}
      >
        <rect
          x={SCREW.left}
          y={SCREW.top}
          width={SCREW.right - SCREW.left}
          height={SCREW.tip - SCREW.top}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
        />
        <Threads setup={setup} />
        <rect x={30} y={70} width={64} height={26} rx={4} fill={HEAD} stroke="currentColor" />
        {setup.head === "rolls" ? (
          <g data-testid="balls" fill="white" stroke="black">
            {[33, 41, 83, 91].map((x) => (
              <circle key={x} cx={x} cy={99} r={3} />
            ))}
          </g>
        ) : (
          <rect x={30} y={96} width={64} height={6} fill={HEAD} stroke="currentColor" />
        )}
      </g>
      {slides && <path data-testid="sliding" d="M10 90h16M10 90l5-4M10 90l5 4M26 90l-5-4M26 90l-5 4" stroke={THREAD} />}
      <g fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        <text x={62} y={218}>{`M${setup.size}`}</text>
        <text x={62} y={234}>
          {say("scene.starts", { n: String(setup.starts) })}
        </text>
      </g>
    </g>
  );
}

/** One turn of the thread, unrolled, to scale: the ramp, the load that presses on it, and the steepest ramp friction holds. */
function Slope({ f, back }: { f: ScrewFigures; back: boolean }) {
  const { say, locale } = useScrewWords();
  const { foot, base, long } = SLOPE;
  const steep = (degrees: number) => long * Math.tan((degrees * Math.PI) / 180);
  const at = back ? SLOPE.slid : SLOPE.holds;
  const x = foot + at * long;
  const y = base - at * steep(f.ramp_deg);
  const middle = foot + long / 2;
  const moves = "motion-safe:transition-transform motion-safe:duration-700";
  return (
    <g>
      <path
        d={`M${foot} ${base}h${long}v${(-steep(f.ramp_deg)).toFixed(1)}z`}
        fill={RAMP}
        fillOpacity={0.35}
        stroke={RAMP}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <line
        data-testid="friction-line"
        x1={foot}
        y1={base}
        x2={foot + long}
        y2={base - steep(f.friction_deg)}
        stroke={THREAD}
        strokeWidth={2.5}
        strokeDasharray="7 4"
      />
      <g
        data-testid={back ? "load-slid" : "load-rests"}
        className={moves}
        style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }}
      >
        <rect
          x={-16}
          y={-20}
          width={32}
          height={19}
          fill={PLATE}
          stroke="currentColor"
          transform={`rotate(${(-f.ramp_deg).toFixed(2)})`}
        />
        <path d="M0 -52v28M-5 -31l5 8l5 -8" fill="none" stroke="currentColor" strokeWidth={2} />
        <text y={-58} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
          {`${formatNumber(f.clamp_n, 0, locale)}\u00a0N`}
        </text>
      </g>
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={middle} y={base + 18}>
          {say("scene.round", { mm: formatNumber(f.round_mm, 1, locale) })}
        </text>
        <text x={middle} y={base + 35}>
          {say("scene.lead", { mm: formatNumber(f.lead_mm, 2, locale) })}
        </text>
      </g>
    </g>
  );
}

/** The screw in its plates, and beside it one turn of its thread unrolled. */
export function SceneView({ setup, f }: { setup: Setup; f: ScrewFigures }) {
  const { say, locale } = useScrewWords();
  const verdict = verdictOf(f, setup.joint);
  const back = verdict === "turns" || verdict === "slides";
  const deg = (value: number) => ({ deg: formatNumber(value, 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={8} y1={16} x2={34} y2={16} stroke={RAMP} strokeWidth={3} />
      <line x1={8} y1={36} x2={34} y2={36} stroke={THREAD} strokeWidth={2.5} strokeDasharray="7 4" />
      <g fontSize={13} fontWeight={600} className="fill-current">
        <text x={42} y={20.5}>
          {say("scene.ramp", deg(f.ramp_deg))}
        </text>
        <text x={42} y={40.5}>
          {say("scene.friction", deg(f.friction_deg))}
        </text>
      </g>
      <Screw setup={setup} back={back} />
      <Slope f={f} back={back} />
    </svg>
  );
}

const BUDGET = { width: 340, height: 186, left: 8, long: 324 } as const;

/** Where the torque goes, what holds the screw and what turns it back, as bars to one scale: the torque it was tightened with. */
export function BudgetView({ f }: { f: ScrewFigures }) {
  const { say, locale } = useScrewWords();
  const all = f.ramp_nm + f.thread_nm + f.head_nm;
  const holds = f.thread_holds_nm + f.head_holds_nm;
  const rows: [string, number, [string, number][]][] = [
    [
      "tighten",
      all,
      [
        [RAMP, f.ramp_nm],
        [THREAD, f.thread_nm],
        [HEAD, f.head_nm],
      ],
    ],
    [
      "holds",
      holds,
      [
        [THREAD, f.thread_holds_nm],
        [HEAD, f.head_holds_nm],
      ],
    ],
    ["back", f.ramp_nm, [[RAMP, f.ramp_nm]]],
  ];
  const wide = (nm: number) => (Math.max(0, nm) / all) * BUDGET.long;
  return (
    <svg
      viewBox={`0 0 ${BUDGET.width} ${BUDGET.height}`}
      role="img"
      aria-label={say("view_budget")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[RAMP, THREAD, HEAD].map((colour, i) => (
        <g key={colour}>
          <rect x={BUDGET.left} y={6 + 16 * i} width={12} height={10} fill={colour} />
          <text x={26} y={15 + 16 * i} fontSize={11} className="fill-current">
            {say(`budget.${["ramp", "thread", "head"][i]}`)}
          </text>
        </g>
      ))}
      {rows.map(([key, nm, parts], row) => {
        const y = 74 + 40 * row;
        const starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, [, part]) => sum + wide(part), 0));
        return (
          <g key={key} data-testid={`budget-${key}`}>
            <text x={BUDGET.left} y={y} fontSize={12} fontWeight={600} className="fill-current">
              {say(`budget.${key}`, { nm: formatNumber(Math.max(0, nm), 3, locale) })}
            </text>
            {parts.map(([colour, part], i) => (
              <rect key={colour} x={BUDGET.left + starts[i]} y={y + 6} width={wide(part)} height={15} fill={colour} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
