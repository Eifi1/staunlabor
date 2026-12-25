/**
 * The drawings of the page "Noise one does not hear": `WaveView`, `HandView`, `TurnView`.
 *
 * Apart from `fmradio-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fmradio-sections.tsx` the text below it, and this file the drawings. What is read and how the disturbance moves the
 * hand are the port's (`simulate/fmradio.ts`); the wave's own swings are drawn far too slow, and the captions say so.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { PIECE_S, READ_HZ, sent, type Broadcast, type RadioFigures, type Read } from "./simulate/fmradio";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the height, the beat and the disturbance, on every drawing. */
const HEIGHT_HUE = 1;
const BEAT_HUE = 2;
const NOISE_HUE = 4;
const f1 = (v: number) => v.toFixed(1);

/** The part of the tune on the drawing, s, and the drawn wave's swings a second: in rest, and how many more a full tone brings. */
const WINDOW_S = 0.024;
const DRAWN_HZ = 2400;
const DRAWN_SWING_HZ = 1400;

/** The page's piece of the tune, and how many extra swings the drawn beat has gained up to each moment. */
const CLEAN = sent(0);
const GAINED = (() => {
  let sum = 0;
  return CLEAN.map((x) => (sum += (x * DRAWN_SWING_HZ) / READ_HZ));
})();

const WAVES = { width: 560, height: 376, left: 10, right: 550, row: 188 } as const;
/** Within a row: the wave's and the reading's middle lines, the most either is drawn to one side, and what that stands for. */
const WAVE = { middle: 62, half: 34, full: 2 } as const;
const READING = { middle: 148, half: 26, full: 1.2 } as const;
const POINTS = 860;

const place = ({ middle, half, full }: { middle: number; half: number; full: number }, value: number) =>
  middle - (half * Math.max(-full, Math.min(full, value))) / full;

/** The two curves of one row, for the window from second `from` on. */
function curves(read: Read, inBeat: boolean, from: number) {
  const each = (read.along.length - (inBeat ? 1 : 0)) / CLEAN.length;
  const wave: string[] = [];
  const out: string[] = [];
  const clean: string[] = [];
  for (let k = 0; k <= POINTS; k += 1) {
    const t = from + (WINDOW_S * k) / POINTS;
    const m = Math.min(CLEAN.length - 1, Math.floor(t * READ_HZ));
    const i = Math.min(read.along.length - 1, Math.floor(t * READ_HZ * each));
    const [re, im] = [read.along[i], read.across[i]];
    const turns = DRAWN_HZ * t + (inBeat ? GAINED[m] : 0);
    const x = f1(WAVES.left + ((WAVES.right - WAVES.left) * k) / POINTS);
    wave.push(`${x},${f1(place(WAVE, Math.hypot(re, im) * Math.cos(2 * Math.PI * turns + Math.atan2(im, re))))}`);
    if (k % 2 === 0) {
      out.push(`${x},${f1(place(READING, read.out[m]))}`);
      clean.push(`${x},${f1(place(READING, CLEAN[m]))}`);
    }
  }
  return { wave: wave.join(" "), out: out.join(" "), clean: clean.join(" ") };
}

function Row({ title, read, inBeat, from }: { title: string; read: Read; inBeat: boolean; from: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const ink = hue(inBeat ? BEAT_HUE : HEIGHT_HUE);
  const { wave, out, clean } = curves(read, inBeat, from);
  return (
    <g transform={`translate(0 ${inBeat ? WAVES.row : 0})`}>
      <text x={WAVES.left} y={19} fontSize={15} fontWeight={600} className="fill-current">
        {title}
      </text>
      <polyline points={wave} fill="none" stroke={ink} strokeWidth={1.2} strokeLinejoin="round" />
      <text x={WAVES.left} y={115} fontSize={13} className="fill-current">
        {t("experiments.fmradio.scene.read")}
      </text>
      <polyline points={clean} fill="none" stroke="currentColor" strokeWidth={4} strokeOpacity={0.35} />
      <polyline points={out} fill="none" stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
    </g>
  );
}

/** Both waves as they arrive, and under each what its receiver reads, over the tune as it was sent. */
export function WaveView({ inHeight, inBeat, from }: { inHeight: Read; inBeat: Read; from: number }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.fmradio.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${WAVES.width} ${WAVES.height}`}
      role="img"
      aria-label={t("experiments.fmradio.view_waves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Row title={s("height")} read={inHeight} inBeat={false} from={from} />
      <line x1={0} y1={WAVES.row - 3} x2={WAVES.width} y2={WAVES.row - 3} stroke="currentColor" strokeOpacity={0.25} />
      <Row title={s("beat")} read={inBeat} inBeat from={from} />
    </svg>
  );
}

const HANDS = { width: 560, height: 290, unit: 74, top: 34, foot: 258 } as const;
/** The clocks' middles, and the parts of the drawing their dots may stand in. */
const HEIGHT_CLOCK = { x: 140, y: 230, left: 6, right: 274 } as const;
const BEAT_CLOCK = { x: 420, y: 150, left: 286, right: 554 } as const;
/** An odd count: a round one falls into step with the second station and draws spokes. */
const DOTS = 233;

/** Where the received hand's tip was in the window, the tune's own part taken as it is now. */
function tips(read: Read, clock: typeof HEIGHT_CLOCK | typeof BEAT_CLOCK, from: number, inBeat: boolean) {
  const each = (read.along.length - (inBeat ? 1 : 0)) / CLEAN.length;
  const now = inBeat ? 0 : CLEAN[Math.min(CLEAN.length - 1, Math.floor((from + WINDOW_S / 2) * READ_HZ))];
  const spots: [number, number][] = [];
  for (let k = 0; k < DOTS; k += 1) {
    const at = (from + (WINDOW_S * (k + 0.5)) / DOTS) * READ_HZ;
    const i = Math.min(read.along.length - 1, Math.floor(at * each));
    const gone = inBeat ? 0 : CLEAN[Math.min(CLEAN.length - 1, Math.floor(at))];
    const x = clock.x + HANDS.unit * read.across[i];
    const y = clock.y - HANDS.unit * (read.along[i] - gone + now);
    if (x > clock.left && x < clock.right && y > HANDS.top && y < HANDS.foot) spots.push([x, y]);
  }
  return { spots, tip: clock.y - HANDS.unit * (1 + now) };
}

function Clock({ read, from, inBeat }: { read: Read; from: number; inBeat: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clock = inBeat ? BEAT_CLOCK : HEIGHT_CLOCK;
  const { spots, tip } = tips(read, clock, from, inBeat);
  const ink = hue(inBeat ? BEAT_HUE : HEIGHT_HUE);
  const middle = (clock.left + clock.right) / 2;
  const { x, y } = clock;
  return (
    <g>
      <text x={middle} y={20} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {t(`experiments.fmradio.scene.${inBeat ? "hand_beat" : "hand_height"}`)}
      </text>
      {inBeat ? (
        <circle
          cx={x}
          cy={y}
          r={HANDS.unit}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeDasharray="3 5"
        />
      ) : (
        <line
          x1={x}
          y1={y}
          x2={x}
          y2={y - 2 * HANDS.unit}
          stroke="currentColor"
          strokeOpacity={0.4}
          strokeDasharray="3 5"
        />
      )}
      <line x1={x} y1={y} x2={x} y2={f1(tip)} stroke={ink} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill="currentColor" />
      {spots.map(([sx, sy], k) => (
        <circle key={k} cx={f1(sx)} cy={f1(sy)} r={1.8} fill={hue(NOISE_HUE)} />
      ))}
      <text x={middle} y={280} fontSize={13} textAnchor="middle" className="fill-current">
        {t(`experiments.fmradio.scene.${inBeat ? "reads_turn" : "reads_length"}`)}
      </text>
    </g>
  );
}

/** Both waves as clock hands, with where the disturbance has pushed their tips. */
export function HandView({ inHeight, inBeat, from }: { inHeight: Read; inBeat: Read; from: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${HANDS.width} ${HANDS.height}`}
      role="img"
      aria-label={t("experiments.fmradio.view_hands")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Clock read={inHeight} from={from} inBeat={false} />
      <line x1={280} y1={10} x2={280} y2={280} stroke="currentColor" strokeOpacity={0.25} />
      <Clock read={inBeat} from={from} inBeat />
    </svg>
  );
}

const TURN = { width: 560, height: 250, x: 110, y: 214, unit: 116, left: 262, right: 546 } as const;

/** One bar: all the tune can move, and how much of it the disturbance can. */
function Share({ y, word, share, ink }: { y: number; word: string; share: number; ink: string }) {
  const hue = useChartHue();
  const { left, right } = TURN;
  return (
    <g>
      <text x={left} y={y - 9} fontSize={14} fontWeight={600} className="fill-current">
        {word}
      </text>
      <rect x={left} y={y} width={right - left} height={22} fill="none" stroke={ink} strokeWidth={1.5} />
      <rect x={left} y={y} width={f1(share * (right - left))} height={22} fill={hue(NOISE_HUE)} />
    </g>
  );
}

/** A disturbance half as strong as the station: the small hand at the long one's tip, and what it does to either reading. */
export function TurnView({ broadcast, figures }: { broadcast: Broadcast; figures: RadioFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.fmradio.scene.${key}`);
  const { x, y, unit } = TURN;
  const lean = Math.asin(broadcast.strength);
  const reach = unit * Math.cos(lean);
  const at = (length: number) => [x + length * Math.sin(lean), y - length * Math.cos(lean)] as const;
  const [tx, ty] = at(reach);
  const [ax, ay] = at(50);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${TURN.width} ${TURN.height}`}
      role="img"
      aria-label={t("experiments.fmradio.view_turn")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle
        cx={x}
        cy={y - unit}
        r={unit * broadcast.strength}
        fill="none"
        stroke={hue(NOISE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      <line x1={x} y1={y} x2={x} y2={y - unit} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <line
        x1={x}
        y1={y - unit}
        x2={f1(tx)}
        y2={f1(ty)}
        stroke={hue(NOISE_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line x1={x} y1={y} x2={f1(tx)} y2={f1(ty)} stroke={hue(BEAT_HUE)} strokeWidth={3} />
      <path d={`M${x},${y - 50} A50,50 0 0 1 ${f1(ax)},${f1(ay)}`} fill="none" stroke={hue(BEAT_HUE)} strokeWidth={2} />
      <text x={x + 40} y={y - 34} fontSize={14} fontWeight={600} className="fill-current">
        {s("thirty")}
      </text>
      <text x={x} y={240} fontSize={13} textAnchor="middle" className="fill-current">
        {s("hands")}
      </text>
      <Share y={62} word={s("share_height")} share={broadcast.strength} ink={hue(HEIGHT_HUE)} />
      <Share
        y={142}
        word={s("share_beat")}
        share={(figures.turn_deg ?? 360) / (360 * figures.tune_turns)}
        ink={hue(BEAT_HUE)}
      />
      <text x={TURN.left} y={200} fontSize={13} className="fill-current">
        {s("share_foot")}
      </text>
    </svg>
  );
}

/** The latest the window may begin, s. */
export const LAST_S = PIECE_S - WINDOW_S;
