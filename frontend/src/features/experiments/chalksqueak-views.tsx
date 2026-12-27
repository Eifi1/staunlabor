/**
 * The drawings of the page of the squeaking chalk: `BoardView`, `LimitChart`, `SwayView`.
 *
 * Apart from `chalksqueak-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `chalksqueak-sections.tsx` the text below it. Every number drawn is the port's (`simulate/chalksqueak.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FREES_MM,
  KEPT_M,
  KEPT_S,
  PLACES,
  PRESSES_N,
  SPEEDS_M_S,
  figures,
  type Chalk,
  type ChalkFigures,
  type Line,
} from "./simulate/chalksqueak";
import { STAGE, VIEW_FRAME } from "./stage";

const CHALK_HUE = 1;
const LINE_HUE = 2;
const HALF_HUE = 4;

/** The scene in its own units, `mm` of them to a millimetre: the board from the side, below it the line from the front. */
const SCENE = { width: 640, height: 304, mm: 2.4, start: 140, board: 224, line: 252, words: 294 } as const;
/** Half the chalk's thickness and how much of it the hand holds, mm; how much too high it is drawn lifted, and from which
 *  height on no higher, mm, so that the hand stays in the picture. */
const STICK = { half: 4.5, held: 12, lift: 3, highest: 4 } as const;
/** How far the squeaking tip is drawn to each side, and the hand. */
const SWAY = 9;
const HAND = { rx: 26, ry: 17 } as const;
/** Where along the line a chalk that sticks fast is drawn. */
const STUCK_AT = 0.3;

/** The squeaking tip's place against its middle, m, `turn` rounds after it caught on the board: it goes with the hand's
 *  speed until it comes loose, and swings back on the chalk's own spring. */
function swayAt(speed_m_s: number, shown: ChalkFigures, turn: number): number {
  const { stick_s, slip_s, swing_m } = shown;
  if (stick_s === null || slip_s === null || swing_m === null) return 0;
  const half = (speed_m_s * stick_s) / 2;
  const at = (turn - Math.floor(turn)) * (stick_s + slip_s);
  if (at < stick_s) return speed_m_s * at - half;
  const loose = Math.asin(Math.min(1, half / swing_m));
  return swing_m * Math.sin(loose + ((at - stick_s) / slip_s) * (2 * Math.PI - 2 * loose));
}

/** Where the tip is and how high, m, once the hand has written the share `share` of the drawn line. */
function tipAt(chalk: Chalk, line: Line, share: number): [number, number] {
  const kept = Math.max(KEPT_M, chalk.speed_m_s * KEPT_S);
  const i = Math.round(((share * KEPT_M) / kept) * PLACES);
  const [x, y] = line.tip[Math.min(i, line.tip.length - 1)];
  return [Math.min(KEPT_M, Math.max(0, x)), y];
}

/** The chalk in the hand, its free end swayed by `sway`, and the two ends of its sway where it squeaks. */
function Stick({ chalk, tip, sway }: { chalk: Chalk; tip: [number, number]; sway: number | null }) {
  const hue = useChartHue();
  const { mm } = SCENE;
  const side = chalk.way === "pushed" ? 1 : -1;
  const a = (chalk.angle_deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  // The lower edge of the chalk's end stands on the board, so its middle is beside it and above.
  const x0 = SCENE.start + tip[0] * 1000 * mm + side * STICK.half * mm * sin;
  const y0 = SCENE.board - Math.min(STICK.highest, tip[1] * 1000) * mm * STICK.lift - STICK.half * mm * cos;
  const points = (swayed: number) =>
    Array.from({ length: 13 }, (_, i) => {
      const along = ((chalk.free_mm + STICK.held) * i) / 12;
      const off = swayed * SWAY * Math.max(0, 1 - along / chalk.free_mm) ** 2;
      const x = x0 - side * along * mm * cos + off;
      return `${x.toFixed(1)},${(y0 - along * mm * sin).toFixed(1)}`;
    }).join(" ");
  const held = (chalk.free_mm + STICK.held) * mm;
  const hand = { x: x0 - side * held * cos, y: y0 - held * sin };
  const width = 2 * STICK.half * mm;
  return (
    <g fill="none">
      {sway !== null &&
        [-1, 1].map((end) => (
          <polyline key={end} points={points(end)} stroke={hue(CHALK_HUE)} strokeWidth={width} opacity={0.25} />
        ))}
      <polyline points={points(sway ?? 0)} stroke={hue(CHALK_HUE)} strokeWidth={width} />
      <ellipse
        cx={hand.x}
        cy={hand.y}
        rx={HAND.rx}
        ry={HAND.ry}
        transform={`rotate(${side * chalk.angle_deg} ${hand.x.toFixed(1)} ${hand.y.toFixed(1)})`}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
    </g>
  );
}

/** What the chalk leaves up to its tip: strokes, and in a dotted line a dot where it stood still. */
function Written({ line, shown, upTo }: { line: Line; shown: ChalkFigures; upTo: number }) {
  const hue = useChartHue();
  const x = (m: number) => SCENE.start + Math.min(upTo, Math.max(0, m)) * 1000 * SCENE.mm;
  return (
    <g stroke={hue(LINE_HUE)} strokeWidth={4} fill={hue(LINE_HUE)}>
      {line.touches
        .filter(([from]) => from < upTo)
        .map(([from, to], i) => (
          <line key={i} x1={x(from)} y1={SCENE.line} x2={x(to)} y2={SCENE.line} />
        ))}
      {shown.state === "dots" &&
        line.stops
          .filter((m) => m >= 0 && m <= upTo)
          .map((m, i) => <circle key={i} cx={x(m)} cy={SCENE.line} r={5} stroke="none" />)}
    </g>
  );
}

/** The chalk at work: the board from the side, and below it the same board from the front with the line. */
export function BoardView({
  chalk,
  line,
  shown,
  share,
  turn,
}: {
  chalk: Chalk;
  line: Line | null;
  shown: ChalkFigures;
  share: number;
  turn: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, board } = SCENE;
  const tip: [number, number] = line ? tipAt(chalk, line, share) : [STUCK_AT * KEPT_M, 0];
  const sway = shown.swing_m === null ? null : swayAt(chalk.speed_m_s, shown, turn) / shown.swing_m;
  const result = {
    squeak: `${formatNumber(shown.hz ?? 0, 0, locale)} Hz`,
    dots: `${formatNumber(shown.pitch_mm ?? 0, 1, locale)} mm`,
    quiet: t("experiments.chalksqueak.play.quiet"),
    stuck: t("experiments.chalksqueak.play.stuck"),
  }[shown.state];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.chalksqueak.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={16} y={board + 8} width={width - 32} height={40} fill="currentColor" opacity={0.15} />
      <line x1={16} y1={board + 2} x2={width - 16} y2={board + 2} stroke="currentColor" strokeWidth={4} />
      {line && <Written line={line} shown={shown} upTo={tip[0]} />}
      <Stick chalk={chalk} tip={tip} sway={sway} />
      <text x={16} y={SCENE.words} fontSize={20} className="fill-current">
        {`→ ${formatNumber(chalk.speed_m_s, 2, locale)} m/s`}
      </text>
      <text x={width - 16} y={SCENE.words} fontSize={22} fontWeight={600} textAnchor="end" className="fill-current">
        {result}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 190, left: 42, right: 308, base: 160, top: 32 } as const;

/** Under which speed the chalk squeaks, over the pressing force: as it is held, and with half of it sticking out. */
export function LimitChart({ chalk, shown }: { chalk: Chalk; shown: ChalkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [, hardest] = PRESSES_N;
  const [, fastest] = SPEEDS_M_S;
  const x = (force: number) => CHART.left + (force / hardest) * (CHART.right - CHART.left);
  const y = (speed: number) => CHART.base - (speed / fastest) * (CHART.base - CHART.top);
  // Both limits are straight lines through naught, so one point gives each.
  const slope = shown.limit_m_s === null ? null : shown.limit_m_s / chalk.press_n;
  const half = chalk.free_mm / 2;
  const lines =
    slope === null
      ? []
      : [
          { key: "set", slope, at: CHART.left, colour: hue(LINE_HUE), dash: undefined, wide: 3 },
          // Half as long, the chalk squeaks up to half the speed (the engine's test holds it).
          ...(half < FREES_MM[0]
            ? []
            : [{ key: "half", slope: slope / 2, at: CHART.left + 128, colour: hue(HALF_HUE), dash: "5 3", wide: 2 }]),
        ];
  const end = (rise: number) => (rise * hardest <= fastest ? [hardest, rise * hardest] : [fastest / rise, fastest]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chalksqueak.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lines.slice(0, 1).map((entry) => {
        const [force, speed] = end(entry.slope);
        const corner = `${x(hardest)},${y(speed)} ${x(hardest)},${y(0)}`;
        return (
          <polygon
            key={entry.key}
            points={`${x(0)},${y(0)} ${x(force)},${y(speed)} ${corner}`}
            fill={entry.colour}
            opacity={0.2}
          />
        );
      })}
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {lines.map((entry) => {
        const [force, speed] = end(entry.slope);
        const look = { stroke: entry.colour, strokeWidth: entry.wide, strokeDasharray: entry.dash };
        return (
          <g key={entry.key}>
            <line x1={x(0)} y1={y(0)} x2={x(force)} y2={y(speed)} {...look} />
            <line x1={entry.at} y1={12} x2={entry.at + 14} y2={12} {...look} />
            <text x={entry.at + 18} y={15} fontSize={9} className="fill-current">
              {t(`experiments.chalksqueak.chart.${entry.key}`)}
            </text>
          </g>
        );
      })}
      {slope === null ? (
        <text x={(CHART.left + CHART.right) / 2} y={100} fontSize={10} textAnchor="middle" className="fill-current">
          {t(`experiments.chalksqueak.chart.${shown.state}`)}
        </text>
      ) : (
        <circle cx={x(chalk.press_n)} cy={y(chalk.speed_m_s)} r={4.5} fill="currentColor" />
      )}
      {[0, 0.25, 0.5].map((speed) => (
        <text key={speed} x={CHART.left - 5} y={y(speed) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(speed, speed === 0 ? 0 : 2, locale)}
        </text>
      ))}
      <text x={CHART.left - 5} y={CHART.top - 9} fontSize={9} textAnchor="end" className="fill-current">
        m/s
      </text>
      {[0, 2, 4, 6, 8].map((force) => (
        <text key={force} x={x(force)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {force}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={9} textAnchor="end" className="fill-current">
        N
      </text>
    </svg>
  );
}

/** The trick's drawing: two rounds of the tip, `scale` units to a thousandth of a millimetre. */
const TRACE = { width: 330, height: 180, left: 40, right: 316, middle: 92, scale: 6, words: 20 } as const;
/** The chalk it is drawn for: the page's own at a slow stroke, where sticking and slipping take about as long. */
const SLOW: Chalk = { way: "pushed", angle_deg: 45, press_n: 3, speed_m_s: 0.05, free_mm: 45 };

/** The squeaking tip over two rounds: carried along slowly by the board, swung back by the chalk's spring. */
export function SwayView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(SLOW);
  const round = (shown.stick_s ?? 0) + (shown.slip_s ?? 1);
  const caught = (shown.stick_s ?? 0) / round;
  const x = (turn: number) => TRACE.left + (turn / 2) * (TRACE.right - TRACE.left);
  const y = (turn: number) => TRACE.middle - swayAt(SLOW.speed_m_s, shown, turn) * 1e6 * TRACE.scale;
  const curve = (from: number, to: number) =>
    Array.from({ length: 41 }, (_, i) => {
      // Just short of the end, where the next part begins.
      const turn = from + ((to - from) * i * 0.99999) / 40;
      return `${x(turn).toFixed(1)},${y(turn).toFixed(1)}`;
    }).join(" ");
  const base = TRACE.height - 26;
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.chalksqueak.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRACE.left} y1={TRACE.words + 8} x2={TRACE.left} y2={base} stroke="currentColor" />
      <line x1={TRACE.left} y1={base} x2={TRACE.right} y2={base} stroke="currentColor" />
      {[0, 1].map((k) => (
        <g key={k} fill="none" strokeWidth={3}>
          <polyline points={curve(k, k + caught)} stroke={hue(LINE_HUE)} />
          <polyline points={curve(k + caught, k + 1)} stroke={hue(HALF_HUE)} strokeDasharray="5 3" />
        </g>
      ))}
      {(
        [
          ["sticks", TRACE.left + 6, LINE_HUE, undefined],
          ["slips", TRACE.left + 140, HALF_HUE, "5 3"],
        ] as const
      ).map(([key, at, shade, dash]) => (
        <g key={key}>
          <line x1={at} y1={12} x2={at + 16} y2={12} stroke={hue(shade)} strokeWidth={3} strokeDasharray={dash} />
          <text x={at + 21} y={15.5} fontSize={10} className="fill-current">
            {t(`experiments.chalksqueak.trick.${key}`)}
          </text>
        </g>
      ))}
      {[-5, 0, 5].map((micro) => (
        <text
          key={micro}
          x={TRACE.left - 5}
          y={TRACE.middle - micro * TRACE.scale + 3.5}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {micro < 0 ? `−${-micro}` : micro}
        </text>
      ))}
      <text x={TRACE.left - 5} y={TRACE.words + 12} fontSize={10} textAnchor="end" className="fill-current">
        µm
      </text>
      {[0, 0.5, 1].map((ms) => (
        <text
          key={ms}
          x={x(ms / 1000 / round)}
          y={base + 15}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(ms, ms === 0.5 ? 1 : 0, locale)}${ms === 1 ? " ms" : ""}`}
        </text>
      ))}
    </svg>
  );
}
