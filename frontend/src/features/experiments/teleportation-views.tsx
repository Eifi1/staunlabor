/**
 * The drawings of the page of the state that is sent, not copied: `SceneView`, `ResultsView`,
 * `TiltChart`, `LabsView`.
 *
 * Apart from `teleportation-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `teleportation-sections.tsx` the text
 * below it, and this file the drawings. Every arrow and every share drawn is the port's
 * (`simulate/teleportation.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  arrow,
  BITS,
  CLASSICAL,
  LABS,
  measuredFidelity,
  MOST_TILT_DEG,
  type Attempt,
  type Sending,
  type Tally,
  type TeleportationFigures,
  type Vector,
} from "./simulate/teleportation";
import { STAGE, VIEW_FRAME } from "./stage";

const HERE_HUE = 0;
const THERE_HUE = 1;
const PAIR_HUE = 2;

/** The steps of one atom's sending, in their order, and how far one of them is, 0 to 1. */
export type Step = "bring" | "measured" | "call" | "turn" | "answer";
export interface Moment {
  step: Step;
  part: number;
}

/** The half turn each result asks for: none, about z, about x, about y. */
const TURN_KEYS = ["none", "z", "x", "y"] as const;
const AXES: Record<(typeof TURN_KEYS)[number], Vector | null> = {
  none: null,
  z: [0, 0, 1],
  x: [1, 0, 0],
  y: [0, 1, 0],
};

/** The eye on the sphere: 25° round from the x axis, 18° up. */
const ROUND = (25 * Math.PI) / 180;
const UP = (18 * Math.PI) / 180;

/** Where a point of the sphere of radius 1 stands on the drawing, right and down. */
function seen([x, y, z]: Vector): [number, number] {
  return [
    -Math.sin(ROUND) * x + Math.cos(ROUND) * y,
    Math.sin(UP) * (Math.cos(ROUND) * x + Math.sin(ROUND) * y) - Math.cos(UP) * z,
  ];
}

/** The arrow turned about one of the axes by `share` of half a turn. */
function turned(v: Vector, axis: Vector | null, share: number): Vector {
  if (!axis) return v;
  const angle = Math.PI * share;
  const along = v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2];
  const across: Vector = [
    axis[1] * v[2] - axis[2] * v[1],
    axis[2] * v[0] - axis[0] * v[2],
    axis[0] * v[1] - axis[1] * v[0],
  ];
  const at = (i: 0 | 1 | 2) =>
    v[i] * Math.cos(angle) + across[i] * Math.sin(angle) + axis[i] * along * (1 - Math.cos(angle));
  return [at(0), at(1), at(2)];
}

/** An atom as a sphere with its equator, and in it its arrow, four pale ones, or a point if it has no direction. */
function AtomBall({
  x,
  y,
  r,
  colour,
  arrows,
  axis = null,
}: {
  x: number;
  y: number;
  r: number;
  colour: string;
  arrows: readonly Vector[];
  axis?: Vector | null;
}) {
  const pale = arrows.length > 1;
  const pole = axis && seen(axis);
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={colour} fillOpacity={0.1} stroke={colour} strokeWidth={2} />
      <ellipse cx={x} cy={y} rx={r} ry={r * Math.sin(UP)} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      {pole && (
        <line
          x1={x - r * 1.15 * pole[0]}
          y1={y - r * 1.15 * pole[1]}
          x2={x + r * 1.15 * pole[0]}
          y2={y + r * 1.15 * pole[1]}
          stroke="currentColor"
          strokeDasharray="4 4"
        />
      )}
      {arrows.map((vector, i) => {
        const [right, down] = seen(vector);
        return (
          <g key={i} opacity={pale ? 0.45 : 1}>
            <line
              x1={x}
              y1={y}
              x2={x + r * right}
              y2={y + r * down}
              stroke={colour}
              strokeWidth={pale ? 3 : 5}
              strokeLinecap="round"
            />
            <circle cx={x + r * right} cy={y + r * down} r={pale ? 4 : 6} fill={colour} />
          </g>
        );
      })}
      {arrows.length === 0 && <circle cx={x} cy={y} r={4} fill="currentColor" />}
    </>
  );
}

/** The scene in its own units: a laboratory on each side, 200 wide, and the way between. */
const SCENE = {
  width: 560,
  height: 300,
  lab: 200,
  top: 40,
  bottom: 254,
  row: 108,
  names: 176,
  first: 208,
  second: 234,
};
const ONE_X = 62;
const TWO_X = 162;
const THREE_X = 448;
const SMALL_R = 34;
/** The pair at the start, small enough to stand with its names between the two laboratories. */
const PAIR = { two: 246, three: 314, r: 26 };
const BIG_R = 46;

const between = (from: number, to: number, share: number) => from + (to - from) * share;

/** What passes between the two: nothing, the two bits on their way, or the call that is not made. */
function Way({ sending, moment, result }: { sending: Sending; moment: Moment; result: number }) {
  const { t } = useTranslation();
  const mid = SCENE.width / 2;
  if (moment.step === "bring" || moment.step === "measured") return null;
  if (sending.phone === "silent")
    return (
      <text x={mid} y={SCENE.first} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.teleportation.scene.no_call")}
      </text>
    );
  const at = moment.step === "call" ? between(238, 322, moment.part) : 322;
  return (
    <>
      <line x1={216} y1={SCENE.first - 5} x2={344} y2={SCENE.first - 5} stroke="currentColor" strokeDasharray="3 5" />
      {moment.step === "call" && (
        <>
          <rect
            x={at - 20}
            y={SCENE.first - 20}
            width={40}
            height={28}
            rx={5}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={2}
          />
          <text x={at} y={SCENE.first} fontSize={16} fontWeight={700} textAnchor="middle" className="fill-current">
            {BITS[result]}
          </text>
        </>
      )}
      <text x={mid} y={SCENE.second + 4} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.teleportation.scene.call")}
      </text>
    </>
  );
}

/** Two lines of words at a laboratory's foot. */
function LabWords({ x, first, second, bold }: { x: number; first?: string; second?: string; bold?: boolean }) {
  return (
    <>
      <text x={x} y={SCENE.first} fontSize={15} textAnchor="middle" className="fill-current">
        {first}
      </text>
      <text
        x={x}
        y={SCENE.second}
        fontSize={15}
        fontWeight={bold ? 700 : 400}
        textAnchor="middle"
        className="fill-current"
      >
        {second}
      </text>
    </>
  );
}

/** Atom 3's arrows at this moment: none, all four that may be, or the one the bits tell of. */
function thereArrows(sending: Sending, shown: TeleportationFigures, moment: Moment, result: number): Vector[] {
  if (moment.step === "bring" || sending.purity === 0) return [];
  if (sending.phone === "silent" || moment.step === "measured" || moment.step === "call")
    return shown.outcomes.map((o) => o.before);
  const share = moment.step === "turn" ? moment.part : 1;
  return [turned(shown.outcomes[result].before, AXES[TURN_KEYS[result]], share)];
}

/**
 * The two laboratories: here atom 1, which carries the state, and one atom of the pair; there
 * the other. The pair is brought, atoms 1 and 2 are measured together, the two bits are phoned,
 * atom 3 is turned and asked.
 */
export function SceneView({
  sending,
  shown,
  moment,
  atom,
  same,
  count,
}: {
  sending: Sending;
  shown: TeleportationFigures;
  moment: Moment;
  atom: Attempt;
  same: number;
  count: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.teleportation.scene.${key}`, o);
  const { step, part } = moment;
  const bringing = step === "bring";
  const twoX = bringing ? between(PAIR.two, TWO_X, part) : TWO_X;
  const threeX = bringing ? between(PAIR.three, THREE_X, part) : THREE_X;
  const twoR = bringing ? between(PAIR.r, SMALL_R, part) : SMALL_R;
  const threeR = bringing ? between(PAIR.r, BIG_R, part) : BIG_R;
  const turning = step === "turn" && sending.phone === "call";
  const told = (turning || step === "answer") && sending.phone === "call";
  const labs = [
    { key: "here", x: 12, hue: HERE_HUE },
    { key: "there", x: SCENE.width - 12 - SCENE.lab, hue: THERE_HUE },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.teleportation.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {labs.map((lab) => (
        <g key={lab.key}>
          <text x={lab.x + SCENE.lab / 2} y={28} fontSize={18} textAnchor="middle" className="fill-current">
            {s(lab.key)}
          </text>
          <rect
            x={lab.x}
            y={SCENE.top}
            width={SCENE.lab}
            height={SCENE.bottom - SCENE.top}
            rx={8}
            fill={hue(lab.hue)}
            fillOpacity={0.06}
            stroke={hue(lab.hue)}
            strokeWidth={2}
          />
        </g>
      ))}
      {/* What is entangled with what: first the pair, after the measurement the two atoms here. */}
      <line
        x1={bringing ? twoX + twoR : ONE_X + SMALL_R}
        y1={SCENE.row}
        x2={bringing ? threeX - threeR : TWO_X - SMALL_R}
        y2={SCENE.row}
        stroke={hue(PAIR_HUE)}
        strokeWidth={4}
        strokeDasharray="2 6"
      />
      <AtomBall
        x={ONE_X}
        y={SCENE.row}
        r={SMALL_R}
        colour={hue(HERE_HUE)}
        arrows={bringing ? [arrow(sending.tilt_deg, sending.turn_deg)] : []}
      />
      <AtomBall x={twoX} y={SCENE.row} r={twoR} colour={hue(PAIR_HUE)} arrows={[]} />
      <AtomBall
        x={threeX}
        y={SCENE.row}
        r={threeR}
        colour={hue(THERE_HUE)}
        arrows={thereArrows(sending, shown, moment, atom.result)}
        axis={turning ? AXES[TURN_KEYS[atom.result]] : null}
      />
      {[ONE_X, twoX, threeX].map((x, i) => (
        <text key={i} x={x} y={SCENE.names} fontSize={15} textAnchor="middle" className="fill-current">
          {s("atom", { n: formatNumber(i + 1, 0, locale) })}
        </text>
      ))}
      {!bringing && (
        <LabWords x={12 + SCENE.lab / 2} first={s("measured", { bits: BITS[atom.result] })} second={s("gone")} />
      )}
      <Way sending={sending} moment={moment} result={atom.result} />
      <LabWords
        x={THREE_X}
        first={told ? t(`experiments.teleportation.turns.${TURN_KEYS[atom.result]}`) : undefined}
        second={step === "answer" ? `${atom.same ? "✓" : "✗"} ${s(atom.same ? "same" : "other")}` : undefined}
        bold
      />
      {count > 0 && (
        <text x={SCENE.width / 2} y={284} fontSize={17} textAnchor="middle" className="fill-current">
          {s("count", { same: formatNumber(same, 0, locale), n: formatNumber(count, 0, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The four results: a line each, its bar from 0 to 100 %. */
const ROWS = { width: 320, height: 150, left: 146, right: 268, top: 14, step: 34 };

/** How often each result came, its bits and the turn they ask for, with a mark at the chance. */
export function ResultsView({ tally, shown }: { tally: Tally; shown: TeleportationFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (share: number) => ROWS.left + share * (ROWS.right - ROWS.left);
  const atoms = tally.results.reduce((total, n) => total + n, 0);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.teleportation.view_results")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {BITS.map((bits, i) => {
        const top = ROWS.top + ROWS.step * i;
        const share = atoms ? tally.results[i] / atoms : 0;
        const mark = at(shown.outcomes[i].chance);
        return (
          <g key={bits}>
            <text x={10} y={top + 13} fontSize={12} fontWeight={700} className="fill-current">
              {bits}
            </text>
            <text x={34} y={top + 13} fontSize={10} className="fill-current">
              {t(`experiments.teleportation.turns.${TURN_KEYS[i]}`)}
            </text>
            <rect
              x={ROWS.left}
              y={top}
              width={ROWS.right - ROWS.left}
              height={18}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.4}
            />
            <rect x={ROWS.left} y={top} width={at(share) - ROWS.left} height={18} fill={hue(PAIR_HUE)} />
            <line x1={mark} y1={top - 4} x2={mark} y2={top + 22} stroke="currentColor" strokeWidth={2} />
            <text x={ROWS.right + 8} y={top + 13} fontSize={11} className="fill-current">
              {formatNumber(tally.results[i], 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** How often the answer is right over the arrow's tilt. */
const TILT = { width: 320, height: 200, left: 40, right: 304, base: 168, top: 16 };
const tiltX = (deg: number) => TILT.left + (deg / MOST_TILT_DEG) * (TILT.right - TILT.left);
const tiltY = (share: number) => TILT.base - share * (TILT.base - TILT.top);

/** Sent over a pair, measured and phoned, and only guessed: over every tilt of the arrow. */
export function TiltChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = [
    { key: "sent", colour: hue(THERE_HUE), dash: undefined, share: () => 1 },
    { key: "measured", colour: hue(HERE_HUE), dash: undefined, share: measuredFidelity },
    { key: "average", colour: hue(HERE_HUE), dash: "5 4", share: () => CLASSICAL },
    { key: "guessed", colour: "currentColor", dash: "2 4", share: () => 0.5 },
  ];
  const steps = Array.from({ length: 61 }, (_, i) => 3 * i);
  return (
    <svg
      viewBox={`0 0 ${TILT.width} ${TILT.height}`}
      role="img"
      aria-label={t("experiments.teleportation.view_tilt")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TILT.left} y1={TILT.base} x2={TILT.right} y2={TILT.base} stroke="currentColor" />
      <line x1={TILT.left} y1={TILT.top} x2={TILT.left} y2={TILT.base} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={TILT.left - 4} y={tiltY(share) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      {[0, 45, 90, 135, 180].map((deg) => (
        <text key={deg} x={tiltX(deg)} y={TILT.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      {curves.map(({ key, colour, dash, share }, i) => (
        <g key={key}>
          <polyline
            points={steps.map((deg) => `${tiltX(deg).toFixed(1)},${tiltY(share(deg)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <line
            x1={62}
            y1={107 + 15 * i}
            x2={82}
            y2={107 + 15 * i}
            stroke={colour}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={88} y={110 + 15 * i} fontSize={10} className="fill-current">
            {t(`experiments.teleportation.tilt.${key}`)}
          </text>
        </g>
      ))}
      <text x={TILT.right} y={TILT.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.teleportation.tilt.axis")}
      </text>
    </svg>
  );
}

/** The laboratories' shares, 50 to 100 %. */
const LAB = { width: 320, height: 142, left: 20, right: 300, base: 106 };
const labX = (share: number) => LAB.left + (share - 0.5) * 2 * (LAB.right - LAB.left);

/** What three laboratories measured, beside the most that measuring and phoning gives. */
export function LabsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const percent = (share: number, digits = 0) => `${formatNumber(100 * share, digits, locale)} %`;
  return (
    <svg
      viewBox={`0 0 ${LAB.width} ${LAB.height}`}
      role="img"
      aria-label={t("experiments.teleportation.view_labs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={LAB.left} y1={LAB.base} x2={LAB.right} y2={LAB.base} stroke="currentColor" />
      <line
        x1={labX(CLASSICAL)}
        y1={12}
        x2={labX(CLASSICAL)}
        y2={LAB.base}
        stroke={hue(HERE_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {[0.5, CLASSICAL, 1].map((share) => (
        <text key={share} x={labX(share)} y={LAB.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {percent(share, share === CLASSICAL ? 1 : 0)}
        </text>
      ))}
      <text x={labX(CLASSICAL)} y={LAB.base + 26} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.teleportation.labs.classical")}
      </text>
      {(["calcium", "beryllium", "satellite"] as const).map((lab, i) => (
        <g key={lab}>
          <circle cx={labX(LABS[lab])} cy={26 + 28 * i} r={5} fill={hue(THERE_HUE)} />
          <text x={labX(LABS[lab]) + 10} y={29 + 28 * i} fontSize={10} className="fill-current">
            {`${t(`experiments.teleportation.labs.${lab}`)}: ${percent(LABS[lab])}`}
          </text>
        </g>
      ))}
    </svg>
  );
}
