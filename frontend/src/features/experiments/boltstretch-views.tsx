/**
 * The drawings of the page of the long spanner: `SceneView` (the bolt in its cut-open plates, the spanner to scale, the forces, and the
 * window of torques) and `FrictionView` (the same torque on bolts with other friction); and what a torque does (`FATE`).
 *
 * Apart from `boltstretch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `boltstretch-sections.tsx` the text. Every number drawn is the port's (`simulate/boltstretch.ts`); how far the joint gapes is not.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { figures, STIFFER, type BoltFigures, type Setup, type Verdict } from "./simulate/boltstretch";
import { STAGE, VIEW_FRAME } from "./stage";

/** The four fates of a joint and the parts drawn: the same in both themes. */
const OPENS = "rgb(58 134 202)";
const HOLDS = "rgb(62 150 92)";
const GIVES = "rgb(230 150 50)";
const SNAPS = "rgb(200 62 62)";
const BOLT = "rgb(120 134 150)";
const PLATE = "rgb(196 160 116)";

const FATE: Readonly<Record<Verdict, string>> = {
  holds: HOLDS,
  opens: OPENS,
  none: OPENS,
  gives: GIVES,
  weak: GIVES,
  snaps: SNAPS,
};

/** The page's words and the language numbers are written in. */
export function useBoltWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.boltstretch.${key}`, values);
  return { say, locale };
}

/** The scene in its own units. */
const SCENE = { width: 400, height: 312 } as const;
/** The bolt's axis, the spanner's height, the units of a centimetre, how long the spanner is before a pipe is put on, cm; the gap drawn. */
const AT = { axis: 92, spanner: 64, cm: 2.6, bare: 16, gap: 12 } as const;
/** The window's bar: its left end, its length, its top; and how far it goes, as a multiple of the torque that snaps the bolt unloaded. */
const BAR = { left: 14, long: 372, top: 244, reach: 1.4 } as const;

const MOVES = "motion-safe:transition-transform motion-safe:duration-700";

/** The spanner on the nut, to scale, with a pipe over its end once it is long; the hand pulls into the picture. */
function Spanner({ setup }: { setup: Setup }) {
  const { say, locale } = useBoltWords();
  const end = AT.axis + AT.cm * setup.spanner_cm;
  const piped = setup.spanner_cm > AT.bare;
  const steel = piped ? AT.axis + AT.cm * AT.bare : end;
  return (
    <g>
      <rect
        x={AT.axis}
        y={AT.spanner - 6}
        width={steel - AT.axis}
        height={12}
        rx={3}
        fill={BOLT}
        stroke="currentColor"
      />
      {piped && (
        <rect
          data-testid="pipe"
          x={steel - 8}
          y={AT.spanner - 9}
          width={end - steel + 8}
          height={18}
          rx={2}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
      <circle cx={end} cy={AT.spanner} r={9} fill="white" stroke="black" strokeWidth={1.5} />
      <path
        d={`M${(end - 5).toFixed(1)} ${AT.spanner - 5}l10 10m0 -10l-10 10`}
        fill="none"
        stroke="black"
        strokeWidth={1.5}
      />
      <text
        x={Math.min(332, Math.max(168, end))}
        y={36}
        fontSize={13}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {say("scene.hand", {
          newton: formatNumber(setup.hand_n, 0, locale),
          cm: formatNumber(setup.spanner_cm, 0, locale),
        })}
      </text>
    </g>
  );
}

/** The bolt's shank: whole, drawn out to a waist, or the upper half of a snapped one. */
function shank(broken: boolean, waist: boolean): string {
  const left = AT.axis - 12;
  if (broken) return `M${left} 40h24v58l-6 7l-6 -6l-6 8l-6 -7z`;
  if (!waist) return `M${left} 40h24v130h-24z`;
  return `M${left} 40h24v58q-6 18 0 36v36h-24v-36q6 -18 0 -36z`;
}

/** A plate cut open, its hole a little wider than the bolt. */
function Plate({ top }: { top: number }) {
  return (
    <g fill={PLATE} stroke="currentColor">
      <rect x={14} y={top} width={62} height={40} />
      <rect x={108} y={top} width={62} height={40} />
    </g>
  );
}

/** The load's arrows on one plate, up or down. */
function Pull({ y, way }: { y: number; way: 1 | -1 }) {
  return (
    <path
      d={[45, 139].map((x) => `M${x} ${y}v${22 * way}m-5 ${-7 * way}l5 ${7 * way}l5 ${-7 * way}`).join("")}
      fill="none"
      stroke="black"
      strokeWidth={2.5}
    />
  );
}

/** The bolt, its nut and head, and the two plates between them: together, apart under the load, or let go by a snapped bolt. */
function Joint({ setup, f }: { setup: Setup; f: BoltFigures }) {
  const broken = f.bolt_kn === 0;
  const waist = !broken && f.torque_nm >= f.give_nm;
  const apart = broken || (setup.load_kn > 0 && f.joint_kn === 0);
  const loaded = setup.load_kn > 0;
  return (
    <g data-testid={broken ? "bolt-snapped" : waist ? "bolt-drawn-out" : "bolt-whole"}>
      <path d={shank(broken, waist)} fill={BOLT} stroke="currentColor" />
      <path d="M80 44h24M80 48h24" stroke="currentColor" strokeOpacity={0.6} />
      <Plate top={76} />
      {loaded && <Pull y={107} way={-1} />}
      <g
        data-testid={apart ? "joint-open" : "joint-closed"}
        className={MOVES}
        style={{ transform: `translateY(${apart ? AT.gap : 0}px)` }}
      >
        {broken && <path d="M80 160v-48l6 6l6 -8l6 7l6 -6v49z" fill={BOLT} stroke="currentColor" />}
        <Plate top={116} />
        {loaded && <Pull y={125} way={1} />}
        <rect x={68} y={156} width={48} height={20} rx={3} fill={BOLT} stroke="currentColor" />
      </g>
      <rect x={70} y={52} width={44} height={24} rx={2} fill={BOLT} stroke="currentColor" />
    </g>
  );
}

/** What the bolt pulls with, what still presses the plates together, and the load. */
function Forces({ setup, f }: { setup: Setup; f: BoltFigures }) {
  const { say, locale } = useBoltWords();
  const rows: [string, number][] = [
    ["bolt", f.bolt_kn],
    ["joint", f.joint_kn],
    ["load", setup.load_kn],
  ];
  return (
    <g className="fill-current">
      {rows.map(([key, kn], i) => (
        <g key={key}>
          <text x={186} y={98 + 38 * i} fontSize={12}>
            {say(`scene.${key}`)}
          </text>
          <text x={186} y={114 + 38 * i} fontSize={14} fontWeight={600}>
            {`${formatNumber(kn, 1, locale)}\u00a0kN`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The window: from which torque the joint stays closed, the bolt stretches for good, and it snaps, all with the load on; and the torque now. */
function Window({ f }: { f: BoltFigures }) {
  const { say, locale } = useBoltWords();
  const most = BAR.reach * f.bare_snap_nm;
  const x = (nm: number) => BAR.left + (Math.min(nm, most) / most) * BAR.long;
  const closed = Math.min(f.least_nm, f.give_nm);
  const zones: [string, string, number, number][] = [
    ["opens", OPENS, 0, closed],
    ["holds", HOLDS, closed, f.give_nm],
    ["gives", GIVES, f.give_nm, f.snap_nm],
    ["snaps", SNAPS, f.snap_nm, most],
  ];
  const now = x(f.torque_nm);
  return (
    <g>
      <text x={BAR.left} y={226} fontSize={13} fontWeight={600} className="fill-current">
        {say("scene.torque", { nm: formatNumber(f.torque_nm, 1, locale) })}
      </text>
      {zones.map(([key, colour, from, to]) => (
        <rect key={key} x={x(from)} y={BAR.top} width={x(to) - x(from)} height={16} fill={colour} />
      ))}
      <path
        data-testid="torque-now"
        d={`M${now.toFixed(1)} ${BAR.top}l-6 -10h12zM${now.toFixed(1)} ${BAR.top}v16`}
        className="fill-current"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={12} className="fill-current">
        {zones.map(([key, colour], i) => {
          const left = BAR.left + 190 * (i % 2);
          const y = 282 + 18 * Math.floor(i / 2);
          return (
            <g key={key}>
              <rect x={left} y={y - 9} width={12} height={10} fill={colour} />
              <text x={left + 18} y={y}>
                {say(`zones.${key}`)}
              </text>
            </g>
          );
        })}
      </g>
    </g>
  );
}

/** The bolt under the spanner, its forces, and the window of torques. */
export function SceneView({ setup, f }: { setup: Setup; f: BoltFigures }) {
  const { say } = useBoltWords();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Joint setup={setup} f={f} />
      <Spanner setup={setup} />
      <Forces setup={setup} f={f} />
      <text x={AT.axis} y={206} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {`M${setup.size} · ${setup.grade}`}
      </text>
      <Window f={f} />
    </svg>
  );
}

/** The frictions the reader's torque is tried on, from well oiled to dry and rough. */
const FRICTIONS = [0.08, 0.12, 0.16, 0.2, 0.25, 0.3];
const ROWS = { width: 340, height: 206, left: 46, long: 214, top: 44, step: 26 } as const;

/** The reader's bolt, spanner and load with other friction: what the same torque presses with, and what becomes of the joint. */
export function FrictionView({ setup }: { setup: Setup }) {
  const { say, locale } = useBoltWords();
  const rows = FRICTIONS.map((friction) => ({ friction, f: figures({ ...setup, friction }) }));
  const needed = (setup.load_kn * STIFFER) / (1 + STIFFER);
  const most = Math.max(needed, ...rows.map(({ f }) => f.clamp_kn)) || 1;
  const wide = (kn: number) => (kn / most) * ROWS.long;
  const line = ROWS.left + wide(needed);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={say("view_friction")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={8} y={16} fontWeight={600}>
          {say("rows.title", { nm: formatNumber((setup.hand_n * setup.spanner_cm) / 100, 1, locale) })}
        </text>
        {needed > 0 && (
          <text x={Math.min(250, Math.max(64, line))} y={35} textAnchor="middle">
            {say("rows.needed", { kn: formatNumber(needed, 1, locale) })}
          </text>
        )}
        {rows.map(({ friction, f }, i) => {
          const y = ROWS.top + ROWS.step * i;
          return (
            <g key={friction} data-testid={`friction-${f.verdict}`}>
              <text x={8} y={y + 14}>
                {formatNumber(friction, 2, locale)}
              </text>
              <rect x={ROWS.left} y={y} width={wide(f.clamp_kn)} height={18} fill={FATE[f.verdict]} />
              <text x={332} y={y + 14} textAnchor="end" fontWeight={600}>
                {f.clamp_kn > 0 ? `${formatNumber(f.clamp_kn, 1, locale)}\u00a0kN` : say("rows.snapped")}
              </text>
            </g>
          );
        })}
      </g>
      {needed > 0 && (
        <line
          x1={line}
          y1={40}
          x2={line}
          y2={ROWS.height - 6}
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="5 4"
        />
      )}
    </svg>
  );
}
