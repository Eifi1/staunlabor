/**
 * The drawings of the page on the picture in pieces: `NetView`, `WindowChart`, `TrickView`. The page holds the state and the
 * play, `packets-sections.tsx` the text below it. Every number is the port's (`simulate/packets.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  LINES,
  odds,
  PIECES,
  SIDE_PIECES,
  type Flight,
  type Loss,
  type Setup,
  type Transfer,
} from "./simulate/packets";
import { STAGE, VIEW_FRAME } from "./stage";

/** A piece on its way, a piece lost, an answer; the picture's own colours. */
const PIECE_HUE = 0;
const LOST_HUE = 1;
const ANSWER_HUE = 2;
const SKY_HUE = 0;
const SUN_HUE = 1;
const HILL_HUE = 2;

type Point = readonly [number, number];

const NET = { width: 360, height: 318, radius: 11, picture: 108, top: 202, left: 8, right: 244 } as const;
/** The sender, the six routers A to F and the receiver. */
const NODES: readonly Point[] = [
  [20, 94],
  [88, 94],
  [134, 40],
  [134, 148],
  [226, 40],
  [226, 148],
  [272, 94],
  [340, 94],
];
/** How long a lost piece's cross is seen, ms of the net's time. */
const CROSS_MS = 45;
/** The waiting pieces drawn at a line, at most; the engine lets no more wait at a router. */
const DRAWN_WAITING = 4;

const letter = (node: number) => String.fromCharCode(64 + node);
const along = (from: number, to: number, share: number): Point => {
  const [a, b] = [NODES[from], NODES[to]];
  return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
};

/** The place of the `k`-th piece waiting for its line: beside the line's start, away from the net's middle. */
function waitingAt(from: number, to: number, k: number): Point {
  const [a, b] = [NODES[from], NODES[to]];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const outwards = -dy * (a[0] - 180) + dx * (a[1] - 94) >= 0 ? 1 : -1;
  const aside = 9 * (Math.min(k, DRAWN_WAITING - 1) + 1) * outwards;
  return [a[0] + 15 * dx - dy * aside, a[1] + 15 * dy + dx * aside];
}

/** The picture itself, in a square of side 1: hills and the sun over a lake. */
function Scene() {
  const hue = useChartHue();
  return (
    <>
      <rect width={1} height={1} fill="var(--bg-surface)" />
      <rect width={1} height={0.7} fill={hue(SKY_HUE)} fillOpacity={0.28} />
      <circle cx={0.74} cy={0.24} r={0.12} fill={hue(SUN_HUE)} />
      <path d="M0,0.7L0.3,0.22L0.55,0.7Z" fill="currentColor" fillOpacity={0.75} />
      <path d="M0.22,0.35L0.3,0.22L0.37,0.35L0.3,0.31Z" fill="var(--bg-surface)" />
      <path d="M0.35,0.7Q0.7,0.36 1,0.55V0.7Z" fill={hue(HILL_HUE)} />
      <rect y={0.7} width={1} height={0.3} fill={hue(SKY_HUE)} fillOpacity={0.7} />
      <path d="M0.62,0.79H0.86M0.67,0.87H0.81" stroke={hue(SUN_HUE)} strokeWidth={0.03} />
    </>
  );
}

/** A picture at `x`, `y`, `size` wide, some of its pieces covered. */
function Picture({
  x,
  y,
  size,
  cover,
}: {
  x: number;
  y: number;
  size: number;
  cover?: (piece: number) => string | null;
}) {
  const tile = size / SIDE_PIECES;
  const covers = cover ? Array.from({ length: PIECES }, (_, piece) => cover(piece)) : [];
  return (
    <g transform={`translate(${x},${y})`}>
      <g transform={`scale(${size})`}>
        <Scene />
      </g>
      {covers.map((fill, piece) =>
        fill === null ? null : (
          <rect
            key={piece}
            x={tile * (piece % SIDE_PIECES)}
            y={tile * Math.floor(piece / SIDE_PIECES)}
            width={tile}
            height={tile}
            fill={fill}
            stroke="currentColor"
            strokeOpacity={0.3}
            strokeWidth={0.5}
          />
        ),
      )}
      <rect width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

/** Whether a line took the focus from the keyboard rather than a press: only then is it shown. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** A line of the net; an inner one is a button that cuts and mends it. */
function Line({ line, cut, onCut }: { line: number; cut: boolean; onCut?: (line: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const [from, to] = LINES[line];
  const [[x1, y1], [x2, y2], [mx, my]] = [NODES[from], NODES[to], along(from, to, 0.5)];
  const ends = { x1, y1, x2, y2 };
  const press = onCut && line > 0 && line < LINES.length - 1 ? () => onCut(line) : undefined;
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    press?.();
  };
  return (
    <g
      role={press ? "button" : undefined}
      tabIndex={press ? 0 : undefined}
      aria-label={press ? t("experiments.packets.line", { from: letter(from), to: letter(to) }) : undefined}
      aria-pressed={press ? cut : undefined}
      className={`outline-none ${press ? "cursor-pointer" : ""}`}
      onClick={press}
      onKeyDown={press ? key : undefined}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <line {...ends} stroke="transparent" strokeWidth={26} />
      {focused && <line {...ends} stroke="currentColor" strokeOpacity={0.3} strokeWidth={14} />}
      <line
        {...ends}
        stroke="currentColor"
        strokeWidth={cut ? 1.5 : 3}
        strokeOpacity={cut ? 0.5 : 0.4}
        strokeDasharray={cut ? "3 6" : undefined}
      />
      {cut && (
        <g>
          <circle cx={mx} cy={my} r={9} fill="var(--bg-surface-2)" />
          <path d={`M${mx - 5},${my - 5}l10,10m0,-10l-10,10`} stroke={hue(LOST_HUE)} strokeWidth={3} />
        </g>
      )}
    </g>
  );
}

/** Everything on the lines at `now` ms: the pieces, those that wait, and the answers. */
function Flights({ flights, now }: { flights: readonly Flight[]; now: number }) {
  const hue = useChartHue();
  const waiting = new Map<string, number>();
  return (
    <g pointerEvents="none">
      {flights.map((f) => {
        const key = `${f.answer ? "a" : "p"}${f.order}`;
        const share = Math.min(1, (now - f.enters) / f.takes);
        if (f.answer) {
          const [x, y] = along(f.start, f.end, Math.max(0, share));
          return <circle key={key} cx={x} cy={y} r={3} fill={hue(ANSWER_HUE)} stroke="var(--bg-surface-2)" />;
        }
        const queue = `${f.start}-${f.end}`;
        const k = waiting.get(queue) ?? 0;
        if (share < 0) waiting.set(queue, k + 1);
        const [x, y] = share < 0 ? waitingAt(f.start, f.end, k) : along(f.start, f.end, share);
        return (
          <rect
            key={key}
            x={x - 4}
            y={y - 4}
            width={8}
            height={8}
            fill={hue(PIECE_HUE)}
            stroke="var(--bg-surface-2)"
            strokeWidth={1}
          />
        );
      })}
    </g>
  );
}

/** The crosses where pieces were lost a moment ago; one lost at a router stands above it. */
function Crosses({ losses, now }: { losses: readonly Loss[]; now: number }) {
  const hue = useChartHue();
  return (
    <g pointerEvents="none" stroke={hue(LOST_HUE)} strokeWidth={3} strokeLinecap="round">
      {losses.map((loss, i) => {
        if (now - loss.ms > CROSS_MS) return null;
        const [x, y] = along(loss.start, loss.end, loss.share);
        const up = loss.start === loss.end ? 20 : 0;
        return <path key={i} d={`M${x - 5},${y - up - 5}l10,10m0,-10l-10,10`} />;
      })}
    </g>
  );
}

/** The three signs, between the two pictures. */
function Signs() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g fontSize={12} className="fill-current">
      <rect x={128} y={261} width={8} height={8} fill={hue(PIECE_HUE)} />
      <circle cx={132} cy={283} r={3.5} fill={hue(ANSWER_HUE)} />
      <path d="M128,297l8,8m0,-8l-8,8" stroke={hue(LOST_HUE)} strokeWidth={2.5} />
      {(["piece", "answer", "lost"] as const).map((sign, i) => (
        <text key={sign} x={143} y={269 + 18 * i}>
          {t(`experiments.packets.signs.${sign}`)}
        </text>
      ))}
    </g>
  );
}

/** The net with everything on its lines at `now` ms, and under it the sender's picture and the receiver's. */
export function NetView({ state, now, onCut }: { state: Transfer; now: number; onCut?: (line: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, radius, picture, top, left, right } = NET;
  const there = state.arrived.filter(Boolean).length;
  const again = new Set(state.again);
  const sending = (piece: number) => {
    if (state.answered[piece]) return "var(--bg-surface-2)";
    if (again.has(piece)) return hue(LOST_HUE);
    return state.under_way.has(piece) ? hue(PIECE_HUE) : null;
  };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role={onCut ? "group" : "img"}
      aria-label={t("experiments.packets.view_net")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LINES.map((_, line) => (
        <Line key={line} line={line} cut={state.cut[line]} onCut={onCut} />
      ))}
      <Flights flights={state.flights} now={now} />
      <g pointerEvents="none" fontSize={12} fontWeight={700} textAnchor="middle" className="fill-current">
        {NODES.map(([x, y], node) => {
          const end = node === 0 || node === NODES.length - 1;
          return (
            <g key={node}>
              {end ? (
                <rect x={x - 12} y={y - 12} width={24} height={24} rx={4} fill="currentColor" />
              ) : (
                <circle cx={x} cy={y} r={radius} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.5} />
              )}
              {!end && (
                <text x={x} y={y + 4.2}>
                  {letter(node)}
                </text>
              )}
            </g>
          );
        })}
      </g>
      <Crosses losses={state.losses} now={now} />
      <g fontSize={12} className="fill-current">
        <text x={left} y={top - 7}>
          {t("experiments.packets.sender")}
        </text>
        <text x={right + picture} y={top - 7} textAnchor="end">
          {t("experiments.packets.receiver")}
        </text>
        <text x={width / 2} y={top + 20} textAnchor="middle" fontSize={16} fontWeight={700}>
          {`${there} / ${PIECES}`}
        </text>
        <text x={width / 2} y={top + 39} textAnchor="middle" fontSize={13}>
          {`${formatNumber(state.time / 1000, 2, locale)}\u00a0s`}
        </text>
      </g>
      <Signs />
      <Picture x={left} y={top} size={picture} cover={sending} />
      <Picture
        x={right}
        y={top}
        size={picture}
        cover={(piece) => (state.arrived[piece] ? null : "var(--bg-surface-2)")}
      />
    </svg>
  );
}

const CHART = { width: 360, height: 214, left: 30, right: 350, top: 14, base: 146 } as const;

/** The axis' end: the first of these that holds the value, or the next whole multiple of the last. */
function axisEnd(value: number, ends: readonly number[]): number {
  const last = ends[ends.length - 1];
  return ends.find((end) => value <= end) ?? last * Math.ceil(value / last);
}

/** The window over the time, with a stroke for every piece lost. */
export function WindowChart({ state }: { state: Transfer }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const end = axisEnd(state.time, [1000, 2000, 4000, 8000]);
  const most = axisEnd(Math.max(...state.history.map(([, size]) => size)), [8, 16, 32, 64]);
  const x = (ms: number) => left + ((right - left) * ms) / end;
  const y = (size: number) => base - ((base - top) * size) / most;
  const steps = state.history.map(([ms, size]) => `H${x(ms).toFixed(1)}V${y(size).toFixed(1)}`).join("");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.packets.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[0, 0.25, 0.5, 0.75, 1].map((share) => (
          <g key={share}>
            <path
              d={`M${left},${y(share * most)}H${right}`}
              stroke="currentColor"
              strokeOpacity={share === 0 ? 0.8 : 0.2}
            />
            <text x={left - 5} y={y(share * most) + 4} textAnchor="end">
              {share * most}
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75].map((share) => (
          <text key={share} x={x(share * end)} y={base + 17} textAnchor="middle">
            {formatNumber((share * end) / 1000, end > 2000 ? 1 : 2, locale)}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 33} textAnchor="middle">
          {t("experiments.packets.chart.axis")}
        </text>
        <text x={42} y={base + 58}>
          {t("experiments.packets.chart.window")}
        </text>
        <text x={222} y={base + 58}>
          {t("experiments.packets.chart.lost")}
        </text>
      </g>
      <g stroke={hue(LOST_HUE)} strokeWidth={2}>
        <path d={`M205,${base + 48}v12`} />
        {state.losses.map((loss, i) => (
          <path key={i} d={`M${x(loss.ms).toFixed(1)},${top}V${base}`} strokeOpacity={0.6} />
        ))}
      </g>
      <g fill="none" stroke={hue(PIECE_HUE)} strokeWidth={2.5}>
        <path d={`M12,${base + 54}H36`} />
        <path d={`M${left},${y(1)}${steps}H${x(state.time).toFixed(1)}`} />
      </g>
    </svg>
  );
}

const TRICK = { width: 360, height: 226, mini: 28, gap: 32, left: 22, first: 34, second: 126, perRow: 10 } as const;

/** What is sent in all: only the lost pieces again, or the whole picture again for every loss. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, mini, gap, left, first, second, perRow } = TRICK;
  const { in_pieces, as_whole } = odds(start);
  const extra = in_pieces - PIECES;
  const pictures = as_whole / PIECES;
  const words = { loss: formatNumber(start.loss_percent, 0, locale) };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.packets.view_trick", words)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12.5} className="fill-current">
        <text x={left} y={first - 10}>
          {t("experiments.packets.sweet.pieces")}
        </text>
        <text x={left} y={second - 10}>
          {t("experiments.packets.sweet.whole")}
        </text>
        <text x={left} y={first + 48} fontSize={14} fontWeight={700}>
          {t("experiments.packets.sweet.count", { pieces: formatNumber(in_pieces, 0, locale) })}
        </text>
        <text x={left} y={second + 86} fontSize={14} fontWeight={700}>
          {t("experiments.packets.sweet.count", { pieces: formatNumber(as_whole, 0, locale) })}
        </text>
      </g>
      <Picture x={left} y={first} size={mini} />
      {Array.from({ length: Math.ceil(extra) }, (_, i) => (
        <rect
          key={i}
          x={left + gap + 4 + 7 * i}
          y={first + 11}
          width={5 * Math.min(1, extra - i)}
          height={5}
          fill={hue(LOST_HUE)}
        />
      ))}
      {Array.from({ length: Math.ceil(pictures) }, (_, i) => (
        <svg
          key={i}
          x={left + gap * (i % perRow)}
          y={second + gap * Math.floor(i / perRow)}
          width={mini * Math.min(1, pictures - i)}
          height={mini}
        >
          <Picture x={0} y={0} size={mini} />
        </svg>
      ))}
    </svg>
  );
}
