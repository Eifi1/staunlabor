/**
 * The drawings of the DNA copies: `TubeView`, `CurveView`, `StartsView`,
 * `DilutionView`.
 *
 * Apart from `copies-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `copies-sections.tsx` the
 * text below it, `copies-strands.ts` which strands are drawn, and this file the
 * drawings. Every number drawn is the port's (`simulate/copies.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { formatCopies } from "./copies-format";
import { childrenOf, copiedAt, gridOf, piecesAt, WANTED, type Piece, type Strand } from "./copies-strands";
import {
  COOL_S,
  COPY_S,
  DILUTIONS,
  dilutionRound,
  HEAT_S,
  LIGHT_COPIES,
  lightRound,
  MEASURED_EFFICIENCY,
  MOST_ROUNDS,
  PRIMER_PAIRS,
  run,
  type Round,
  type Tube,
} from "./simulate/copies";
import { STAGE, VIEW_FRAME } from "./stage";

/** A copy too long, one of the wanted length, the starters and the tube's light: a colour each on the whole page. */
const LONG_HUE = 1;
const WANTED_HUE = 2;
const STARTER_HUE = 0;
const LIGHT_HUE = 3;

/** The picture in its own units: a line of words on top, the strands' field, the tube beside it, the key below. */
const SCENE = {
  width: 560,
  height: 300,
  field: { x: 8, y: 30, w: 446, h: 232 },
  tube: { x: 482, y: 52, w: 52, h: 176 },
};
/** A piece takes this share of its place's width. */
const PIECE_WIDE = 0.86;
/** A starter's length, as a share of a piece's width. */
const STARTER = 0.09;

const ROUND_S = HEAT_S + COOL_S + COPY_S;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const within = (t: number) => Math.min(1, Math.max(0, t));

/** Where in a round the picture is: how far the strands are apart, the starters settled, the copies built. */
function phaseOf(part: number) {
  const s = part * ROUND_S;
  const apart = within(s / HEAT_S);
  return {
    step: s < HEAT_S ? "heat" : s < HEAT_S + COOL_S ? "cool" : "copy",
    apart: apart * apart * (3 - 2 * apart),
    settled: within((s - HEAT_S) / COOL_S),
    built: within((s - HEAT_S - COOL_S) / COPY_S),
  };
}

type Hue = ReturnType<typeof useChartHue>;
/** The middle of a strand and the width a whole one would have. */
interface Place {
  x: number;
  y: number;
  wide: number;
}
/** Above this width a piece's lines are drawn thicker. */
const BIG = 150;

/** An original's colour is the words', a copy's says whether it is of the wanted length. */
function strokeOf([from, to]: Strand, hue: Hue) {
  if (from === 0 && to === 1) return "currentColor";
  return hue(from === WANTED[0] && to === WANTED[1] ? WANTED_HUE : LONG_HUE);
}

/** One strand at `x`, `y`, `wide` across, dotted where it goes on beyond the picture. */
function StrandLine({ strand, stroke, x, y, wide }: { strand: Strand; stroke: string } & Place) {
  const [from, to] = strand;
  const left = x - wide / 2;
  const [a, b] = [left + wide * Math.max(from, 0.05), left + wide * Math.min(to, 0.95)];
  return (
    <g stroke={stroke} strokeWidth={wide > BIG ? 3.2 : 2.4}>
      <line x1={a} y1={y} x2={b} y2={y} />
      {from === 0 && <line x1={left} y1={y} x2={a} y2={y} strokeDasharray="1.5 2.5" />}
      {to === 1 && <line x1={b} y1={y} x2={left + wide} y2={y} strokeDasharray="1.5 2.5" />}
    </g>
  );
}

/** The copy that comes to be `strand`: its starter drifting in while it cools, then the strand from there on. */
function Growing({
  strand,
  toRight,
  settled,
  built,
  x,
  y,
  wide,
}: { strand: Strand; toRight: boolean; settled: number; built: number } & Place) {
  const hue = useChartHue();
  const [from, end] = toRight ? strand : [strand[1], strand[0]];
  const starter = from + (toRight ? STARTER : -STARTER);
  const reached = lerp(starter, end, built);
  const left = x - wide / 2;
  const drift = (toRight ? -14 : 14) * (1 - settled);
  return (
    <g>
      {built > 0 && (
        <StrandLine
          strand={toRight ? [from, reached] : [reached, from]}
          stroke={strokeOf(strand, hue)}
          {...{ x, y, wide }}
        />
      )}
      <line
        x1={left + wide * from}
        y1={y + drift}
        x2={left + wide * starter}
        y2={y + drift}
        stroke={hue(STARTER_HUE)}
        strokeWidth={wide > BIG ? 5 : 3.6}
        opacity={settled}
      />
    </g>
  );
}

/** The strands of `pieces`, `part` of the way through the round that copies the first `copied` of them. */
function Strands({ pieces, copied, part }: { pieces: readonly Piece[]; copied: number; part: number }) {
  const hue = useChartHue();
  const { x: x0, y: y0, w, h } = SCENE.field;
  const { apart, settled, built } = phaseOf(part);
  const before = gridOf(pieces.length, w, h);
  const after = gridOf(pieces.length + copied, w, h);
  const wide = lerp(before.w, after.w, apart) * PIECE_WIDE;
  const gap = Math.min(7, lerp(before.h, after.h, apart) * 0.17);
  // A piece that is not copied parts as well, and closes again.
  const open = gap * (1 + 1.1 * apart * (1 - built));
  const children = part > 0 ? childrenOf(pieces, copied) : [];
  const place = (grid: typeof before, k: number): readonly [number, number] => {
    const [x, y] = grid.at(k);
    return [x0 + x, y0 + y];
  };
  const between = (k: number, child: number): readonly [number, number] => {
    const [a, b] = [place(before, k), place(after, child)];
    return [lerp(a[0], b[0], apart), lerp(a[1], b[1], apart)];
  };
  const band = (k: number, [x, y]: readonly [number, number], opacity: number) => (
    <rect
      key={k}
      x={x - wide / 2 + wide * WANTED[0]}
      y={y - gap * 2.1}
      width={wide * (WANTED[1] - WANTED[0])}
      height={gap * 4.2}
      rx={3}
      fill={hue(WANTED_HUE)}
      fillOpacity={0.13 * opacity}
    />
  );
  return (
    <g>
      {pieces.map((_, k) => band(k, place(before, k), 1 - apart))}
      {children.map((_, k) => band(k, place(after, k), apart))}
      {pieces.map((piece, k) => {
        const split = k < copied;
        const first = split ? 2 * k : k + copied;
        const [tx, ty] = between(k, first);
        const [bx, by] = split ? between(k, first + 1) : [tx, ty];
        const half = split ? gap : open;
        return (
          <g key={k}>
            <StrandLine strand={piece.top} stroke={strokeOf(piece.top, hue)} x={tx} y={ty - half} wide={wide} />
            <StrandLine strand={piece.bottom} stroke={strokeOf(piece.bottom, hue)} x={bx} y={by + half} wide={wide} />
            {split && settled > 0 && (
              <>
                <Growing
                  strand={children[first].bottom}
                  toRight={false}
                  {...{ x: tx, y: ty + gap, wide, settled, built }}
                />
                <Growing strand={children[first + 1].top} toRight {...{ x: bx, y: by - gap, wide, settled, built }} />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** How bright the tube is drawn: dark under the threshold, full once the starters are used up. */
const glowOf = (copies: number) =>
  copies < LIGHT_COPIES ? 0 : 0.25 + (0.7 * Math.log(copies / LIGHT_COPIES)) / Math.log(PRIMER_PAIRS / LIGHT_COPIES);

/** The tube itself: glass, liquid, and its light once there are copies enough. */
function Glass({ copies }: { copies: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, w, h } = SCENE.tube;
  const glow = within(glowOf(copies));
  const body = (top: number) =>
    `M${x},${top}V${y + h * 0.62}L${x + w * 0.32},${y + h}Q${x + w / 2},${y + h + 7} ${x + w * 0.68},${y + h}L${x + w},${y + h * 0.62}V${top}`;
  return (
    <g>
      {glow > 0 && (
        <ellipse
          cx={x + w / 2}
          cy={y + h * 0.58}
          rx={w * 0.72}
          ry={h * 0.48}
          fill={hue(LIGHT_HUE)}
          fillOpacity={glow * 0.3}
        />
      )}
      <path
        d={`${body(y + h * 0.35)}Z`}
        fill={hue(glow > 0 ? LIGHT_HUE : WANTED_HUE)}
        fillOpacity={0.08 + glow * 0.8}
      />
      <path d={body(y)} fill="none" stroke="currentColor" strokeWidth={2} />
      <line x1={x - 5} y1={y} x2={x + w + 5} y2={y} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <text
        x={x + w / 2}
        y={SCENE.field.y + SCENE.field.h - 6}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t(`experiments.copies.scene.${glow > 0 ? "lit" : "dark"}`)}
      </text>
    </g>
  );
}

/** What the colours of the strands are, and how many pieces are drawn. */
function Key({ drawn }: { drawn: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.copies.scene.${key}`, o);
  const y = SCENE.height - 13;
  const entries = [
    { x: 10, key: "original", stroke: "currentColor" },
    { x: 136, key: "long", stroke: hue(LONG_HUE) },
    { x: 262, key: "wanted", stroke: hue(WANTED_HUE) },
  ];
  return (
    <g fontSize={12} className="fill-current">
      {entries.map(({ x, key, stroke }) => (
        <g key={key}>
          <line x1={x} y1={y - 4} x2={x + 18} y2={y - 4} stroke={stroke} strokeWidth={3.2} />
          <text x={x + 23} y={y}>
            {s(key)}
          </text>
        </g>
      ))}
      <text x={SCENE.width - 10} y={y} textAnchor="end">
        {s("drawn", { k: formatNumber(drawn, 0, locale) })}
      </text>
    </g>
  );
}

/**
 * The round being run: the strands parting, their starters settling, the
 * missing strands growing; pale the wanted stretch behind each piece. Up to the
 * fourth round all that one piece has become, then sixteen of it. Beside them
 * the tube, dark until the machine can tell its light. What is counted is what
 * the last finished round left: a strand half built is no copy yet.
 */
export function TubeView({ tube, rounds, clock }: { tube: Tube; rounds: readonly Round[]; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = Math.min(MOST_ROUNDS, Math.floor(clock));
  const part = n < MOST_ROUNDS ? clock - n : 0;
  const pieces = piecesAt(tube, rounds, n);
  const copied = copiedAt(tube, rounds, n, pieces.length);
  const { step, built } = phaseOf(part);
  const now = rounds[n].copies;
  const copies = n < MOST_ROUNDS ? now * (rounds[n + 1].copies / now) ** built : now;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.copies.scene.${key}`, o);
  const said = part > 0 ? s(step, { n: formatNumber(n + 1, 0, locale) }) : s("rest", { n: formatNumber(n, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.copies.view_tube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Strands pieces={pieces} copied={copied} part={part} />
      <Glass copies={copies} />
      <text x={10} y={19} fontSize={14} className="fill-current">
        {n === 0 && part === 0 ? s("begin") : said}
      </text>
      <text x={SCENE.width - 10} y={19} fontSize={14} textAnchor="end" className="fill-current">
        {s("copies", { copies: formatCopies(now, locale) })}
      </text>
      <Key drawn={pieces.length} />
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 30, right: 310, base: 160, top: 24 };
/** The copies' axis ends here, powers of ten. */
const TOP_POWER = 13;
const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const powerOfTen = (k: number) => (k < 1 ? "1" : `10${[...String(k)].map((d) => SUPERSCRIPT[Number(d)]).join("")}`);

/** The two axes with their words: what goes up over the left one, what goes right under its end. */
function Axes({ up, along, ticks }: { up: string; along: string; ticks: readonly { x: number; text: string }[] }) {
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map(({ x, text }) => (
        <text key={text} x={x} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/**
 * The copies over the rounds, every line up ten times as many: the tube's
 * curve, thin where it has not been yet; dashed the same without an end of the
 * starters; dotted the number the machine needs, and the round it is reached.
 */
export function CurveView({ tube, rounds, clock }: { tube: Tube; rounds: readonly Round[]; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.copies.chart.${key}`, o);
  const x = (n: number) => CHART.left + (n / MOST_ROUNDS) * (CHART.right - CHART.left);
  const y = (copies: number) => CHART.base - (Math.log10(copies) / TOP_POWER) * (CHART.base - CHART.top);
  const curve = rounds.map((r, n) => [x(n), y(r.copies)] as const);
  const n = Math.min(MOST_ROUNDS, Math.floor(clock));
  const endless = Math.min(MOST_ROUNDS, Math.log(10 ** TOP_POWER / tube.start) / Math.log(1 + tube.efficiency));
  const light = lightRound(tube);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.copies.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_copies")}
        along={c("axis_rounds")}
        ticks={[0, 10, 20, 30, 40, 50, 60].map((k) => ({ x: x(k), text: formatNumber(k, 0, locale) }))}
      />
      <g fontSize={8.5} className="fill-current" textAnchor="end">
        {[0, 3, 6, 9, 12].map((k) => (
          <text key={k} x={CHART.left - 7} y={y(10 ** k) + 3}>
            {powerOfTen(k)}
          </text>
        ))}
      </g>
      <line
        x1={CHART.left}
        y1={y(LIGHT_COPIES)}
        x2={CHART.right}
        y2={y(LIGHT_COPIES)}
        stroke="currentColor"
        strokeDasharray="1.5 3"
      />
      <line
        x1={x(light)}
        y1={y(LIGHT_COPIES)}
        x2={x(light)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="1.5 3"
      />
      <text x={CHART.left + 5} y={y(LIGHT_COPIES) - 4} fontSize={9} className="fill-current">
        {c("light")}
      </text>
      <line
        x1={x(0)}
        y1={y(tube.start)}
        x2={x(endless)}
        y2={y(tube.start * (1 + tube.efficiency) ** endless)}
        stroke="currentColor"
        strokeDasharray="5 3"
      />
      <polyline points={points(curve)} fill="none" stroke={hue(WANTED_HUE)} strokeWidth={1.2} opacity={0.6} />
      <polyline points={points(curve.slice(0, n + 1))} fill="none" stroke={hue(WANTED_HUE)} strokeWidth={2.6} />
      <circle cx={curve[n][0]} cy={curve[n][1]} r={4.5} fill={hue(WANTED_HUE)} />
    </svg>
  );
}

/** The trick's tubes: from one piece to a million, tenfold each time, and the rounds shown. */
const STARTS = [1, 10, 100, 1e3, 1e4, 1e5, 1e6] as const;
const SHOWN = { from: 14, to: 48 };

/**
 * Seven tubes that begin with one piece, ten, a hundred and so on to a million:
 * how much light each gives, over the rounds. All end at the same height; what
 * tells them apart is when they rise.
 */
export function StartsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.copies.starts.${key}`, o);
  const top = 46;
  const x = (n: number) => CHART.left + ((n - SHOWN.from) / (SHOWN.to - SHOWN.from)) * (CHART.right - CHART.left);
  const y = (copies: number) => CHART.base - (copies / PRIMER_PAIRS) * (CHART.base - top);
  /** The round, with its fraction, in which half the light is there. */
  const halfway = (rounds: readonly Round[]) => {
    const n = rounds.findIndex((r) => r.copies >= PRIMER_PAIRS / 2);
    const [a, b] = [rounds[n - 1].copies, rounds[n].copies];
    return n - 1 + (PRIMER_PAIRS / 2 - a) / (b - a);
  };
  const tubes = STARTS.map((start) => ({ start, rounds: run({ start, efficiency: 1 }, SHOWN.to) }));
  const middle = y(PRIMER_PAIRS / 2);
  const [late, early] = [x(halfway(tubes[0].rounds)), x(halfway(tubes[1].rounds))];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.copies.view_starts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_light")}
        along={t("experiments.copies.chart.axis_rounds")}
        ticks={[15, 20, 25, 30, 35, 40, 45].map((k) => ({ x: x(k), text: formatNumber(k, 0, locale) }))}
      />
      {tubes.map(({ start, rounds }, k) => (
        <g key={start}>
          <polyline
            points={points(rounds.map((r, n) => [x(n), y(r.copies)] as const).filter((_, n) => n >= SHOWN.from))}
            fill="none"
            stroke={hue(k)}
            strokeWidth={1.8}
          />
          <text x={x(halfway(rounds)) + 3} y={top - 7} fontSize={8.5} textAnchor="middle" className="fill-current">
            {start < 1000 ? formatNumber(start, 0, locale) : powerOfTen(Math.log10(start))}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={top - 19} fontSize={9} textAnchor="end" className="fill-current">
        {c("at_start")}
      </text>
      <g stroke="currentColor" strokeWidth={1}>
        <line x1={early} y1={middle} x2={late} y2={middle} />
        <path d={`M${early + 4},${middle - 3}l-4,3l4,3M${late - 4},${middle - 3}l4,3l-4,3`} fill="none" />
      </g>
      <text x={late + 5} y={middle + 3} fontSize={9} className="fill-current">
        {c("shift", {
          rounds: formatNumber(
            lightRound({ start: 1, efficiency: 1 }) - lightRound({ start: 10, efficiency: 1 }),
            1,
            locale,
          ),
        })}
      </text>
    </svg>
  );
}

/** The dilutions' axis, rounds. */
const LINE = { from: 5, to: 30 };

/**
 * Svec's six solutions, each ten times as strong as the one before: the round in
 * which each gave light, measured four times, and the line for the efficiency
 * found from them; dashed the one with every piece copied.
 */
export function DilutionView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.copies.dilution.${key}`);
  const last = DILUTIONS.length - 1;
  const x = (step: number) => CHART.left + ((step + 0.4) / (last + 0.8)) * (CHART.right - CHART.left);
  const y = (n: number) => CHART.base - ((n - LINE.from) / (LINE.to - LINE.from)) * (CHART.base - CHART.top);
  const line = (efficiency: number) => ({
    x1: x(0),
    y1: y(dilutionRound(efficiency, 0)),
    x2: x(last),
    y2: y(dilutionRound(efficiency, last)),
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.copies.view_dilution")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_round")}
        along={c("axis_start")}
        ticks={DILUTIONS.map((_, k) => ({
          x: x(k),
          text: `× ${k < 3 ? formatNumber(10 ** k, 0, locale) : powerOfTen(k)}`,
        }))}
      />
      <g fontSize={9} className="fill-current" textAnchor="end">
        {[10, 20, 30].map((n) => (
          <text key={n} x={CHART.left - 4} y={y(n) + 3}>
            {formatNumber(n, 0, locale)}
          </text>
        ))}
      </g>
      <line {...line(1)} stroke="currentColor" strokeDasharray="5 3" />
      <line {...line(MEASURED_EFFICIENCY)} stroke={hue(WANTED_HUE)} strokeWidth={1.8} />
      {DILUTIONS.flatMap((four, k) =>
        four.map((n, i) => (
          <circle key={`${k}-${i}`} cx={x(k) + (i - 1.5) * 4} cy={y(n)} r={2.4} fill={hue(WANTED_HUE)} />
        )),
      )}
    </svg>
  );
}
