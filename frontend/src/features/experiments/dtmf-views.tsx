/**
 * The drawings of the keys with two tones: `SceneView` (the keypad, the line, the seven filters and what they name) and
 * `TrickView` (how three filters' sums grow while one listens to 697 Hz).
 *
 * Apart from `dtmf-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `dtmf-sections.tsx` the text below it. Every sample and every strength drawn is the port's (`simulate/dtmf.ts`).
 */

import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HALF,
  HIGH_HZ,
  KEYS,
  leak,
  line,
  LOW_HZ,
  RATE_HZ,
  strengths,
  type DtmfFigures,
  type Press,
} from "./simulate/dtmf";
import { STAGE, VIEW_FRAME } from "./stage";

const LOW_HUE = 0;
const HIGH_HUE = 1;

const SCENE = { width: 440, height: 352 } as const;
/** The keypad: its first key's corner, a key's size and the gap between two. */
const PAD = { left: 12, top: 48, wide: 36, tall: 27, gap: 4 } as const;
const WAVE = { left: 176, right: 430, top: 48, bottom: 168 } as const;
/** The filters: their foot, the height of strength 1, the strength the frame ends at, a bar's width and the step to the next. */
const BARS = { base: 304, one: 58, most: 1.6, wide: 30, step: 44, lefts: [30, 226] } as const;
const VERDICT = { left: 362, top: 222, wide: 68, tall: 68 } as const;
/** The fewest samples a filter is asked after while the picture is still filling. */
const FIRST = 8;

const barHeight = (strength: number) => BARS.one * Math.min(BARS.most, strength);

/** The telephone's keys with their row's and column's pitch, the pressed key and its two pitches lit. */
function Keypad({ press, shown }: { press: Press; shown: DtmfFigures }) {
  const hue = useChartHue();
  const columns = HIGH_HZ.length;
  const at = (i: number) => PAD.left + i * (PAD.wide + PAD.gap);
  const down = (i: number) => PAD.top + i * (PAD.tall + PAD.gap);
  return (
    <g>
      {HIGH_HZ.map((hz, i) => (
        <text
          key={hz}
          x={at(i) + PAD.wide / 2}
          y={PAD.top - 6}
          fontSize={12}
          textAnchor="middle"
          fontWeight={hz === shown.high_hz ? 700 : 400}
          className="fill-current"
        >
          {hz}
        </text>
      ))}
      <text x={at(columns)} y={PAD.top - 6} fontSize={12} className="fill-current">
        Hz
      </text>
      {LOW_HZ.map((hz, i) => (
        <text
          key={hz}
          x={at(columns)}
          y={down(i) + 18}
          fontSize={12}
          fontWeight={hz === shown.low_hz ? 700 : 400}
          className="fill-current"
        >
          {hz}
        </text>
      ))}
      {[...KEYS].map((key, i) => {
        const pressed = key === press.key;
        const [x, y] = [at(i % columns), down(Math.floor(i / columns))];
        return (
          <Fragment key={key}>
            <rect
              x={x}
              y={y}
              width={PAD.wide}
              height={PAD.tall}
              rx={5}
              fill={pressed ? hue(LOW_HUE) : "none"}
              fillOpacity={0.3}
              stroke="currentColor"
              strokeWidth={pressed ? 2.4 : 1}
              strokeOpacity={pressed ? 1 : 0.5}
            />
            <text
              x={x + PAD.wide / 2}
              y={y + 19}
              fontSize={15}
              fontWeight={pressed ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {key}
            </text>
          </Fragment>
        );
      })}
    </g>
  );
}

/** The samples heard so far, joined by a line; the highest of the whole press fills the frame. */
function Wave({ samples, upTo }: { samples: number[]; upTo: number }) {
  const hue = useChartHue();
  const middle = (WAVE.top + WAVE.bottom) / 2;
  const most = samples.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
  const points = samples
    .slice(0, upTo)
    .map((x, n) => {
      const across = WAVE.left + (n / (samples.length - 1)) * (WAVE.right - WAVE.left);
      return `${across.toFixed(1)},${(middle - (x / most) * (middle - WAVE.top - 3)).toFixed(1)}`;
    })
    .join(" ");
  return (
    <g>
      <rect
        x={WAVE.left}
        y={WAVE.top}
        width={WAVE.right - WAVE.left}
        height={WAVE.bottom - WAVE.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <polyline points={points} fill="none" stroke={hue(2)} strokeWidth={1.2} strokeLinejoin="round" />
    </g>
  );
}

/** One group's bars, its strongest in colour, and the dashed line half way up the strongest, which no other may pass. */
function Group({
  pitches,
  heard,
  left,
  hue,
  name,
}: {
  pitches: readonly number[];
  heard: number[];
  left: number;
  hue: string;
  name: string;
}) {
  const most = Math.max(...heard);
  const wide = (pitches.length - 1) * BARS.step + BARS.wide;
  const half = BARS.base - barHeight(HALF * most);
  return (
    <g>
      {pitches.map((hz, i) => (
        <Fragment key={hz}>
          <rect
            x={left + i * BARS.step}
            y={BARS.base - barHeight(heard[i])}
            width={BARS.wide}
            height={barHeight(heard[i])}
            fill={heard[i] === most ? hue : "currentColor"}
            fillOpacity={heard[i] === most ? 0.9 : 0.35}
          />
          <text
            x={left + i * BARS.step + BARS.wide / 2}
            y={BARS.base + 16}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {hz}
          </text>
        </Fragment>
      ))}
      <line
        x1={left - 5}
        y1={half}
        x2={left + wide + 5}
        y2={half}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
      <text x={left + wide / 2} y={BARS.base + 34} fontSize={12} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** What the exchange makes of it: the key, a question mark where it does not decide, dots while it listens. */
function Verdict({ says }: { says: string }) {
  const { t } = useTranslation();
  return (
    <g textAnchor="middle" className="fill-current">
      <text x={VERDICT.left + VERDICT.wide / 2} y={VERDICT.top - 8} fontSize={12}>
        {t("experiments.dtmf.view.heard")}
      </text>
      <rect
        x={VERDICT.left}
        y={VERDICT.top}
        width={VERDICT.wide}
        height={VERDICT.tall}
        rx={8}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={VERDICT.left + VERDICT.wide / 2} y={VERDICT.top + 48} fontSize={40} fontWeight={700}>
        {says}
      </text>
    </g>
  );
}

/** The key pressed, what comes down the line and what the filters say of it; `progress` is how much of the listening time
 *  has gone by, from 0 to 1. */
export function SceneView({ press, shown, progress }: { press: Press; shown: DtmfFigures; progress: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.dtmf.view.${key}`, o);
  const samples = useMemo(() => line(press, shown.samples), [press, shown.samples]);
  const done = progress >= 1;
  const upTo = done ? samples.length : Math.max(FIRST, Math.floor(progress * samples.length));
  const heard = done ? shown.strengths : strengths(samples.slice(0, upTo));
  const says = done ? (shown.decided ? shown.named : "?") : "…";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dtmf.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} fontWeight={600} className="fill-current">
        <text x={PAD.left} y={22}>
          {v("phone")}
        </text>
        <text x={WAVE.left} y={22}>
          {v("line", { ms: formatNumber(press.listen_ms, 1, locale) })}
        </text>
        <text x={PAD.left} y={196}>
          {v("filters")}
        </text>
      </g>
      <Keypad press={press} shown={shown} />
      <Wave samples={samples} upTo={upTo} />
      <Group
        pitches={LOW_HZ}
        heard={heard.slice(0, LOW_HZ.length)}
        left={BARS.lefts[0]}
        hue={hue(LOW_HUE)}
        name={v("rows")}
      />
      <Group
        pitches={HIGH_HZ}
        heard={heard.slice(LOW_HZ.length)}
        left={BARS.lefts[1]}
        hue={hue(HIGH_HUE)}
        name={v("columns")}
      />
      <line x1={BARS.lefts[0] - 8} y1={BARS.base} x2={350} y2={BARS.base} stroke="currentColor" />
      <Verdict says={says} />
    </svg>
  );
}

/** The trick: time across, the sum's length up, for a tone of 697 Hz. */
const TRICK = { width: 440, height: 284, left: 24, right: 424, top: 26, base: 200, end_ms: 30, steps: 240 } as const;
const TRICK_TICKS_MS = [0, 10, 20, 30] as const;
/** The filters asked: the tone's own, the row's below it, the first column's. */
const TRICK_FILTERS = [
  { key: "same", hz: LOW_HZ[0], hue: 0, dash: undefined },
  { key: "near", hz: LOW_HZ[1], hue: 1, dash: "7 4" },
  { key: "far", hz: HIGH_HZ[0], hue: 2, dash: "2 3" },
] as const;

const trickX = (ms: number) => TRICK.left + (ms / TRICK.end_ms) * (TRICK.right - TRICK.left);

/** How the sums of three filters grow: the right one's without end, the neighbour's up and back to naught. */
export function TrickView({ apartMs }: { apartMs: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.dtmf.trick.${key}`);
  const curve = (hz: number) =>
    Array.from({ length: TRICK.steps }, (_, i) => {
      const count = i + 1;
      const share = (count * leak(hz - LOW_HZ[0], count)) / TRICK.steps;
      return `${trickX((1000 * count) / RATE_HZ).toFixed(1)},${(TRICK.base - share * (TRICK.base - TRICK.top)).toFixed(1)}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.dtmf.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={12} className="fill-current">
        <text x={TRICK.left} y={TRICK.top - 9}>
          {w("axis")}
        </text>
        {TRICK_TICKS_MS.map((ms) => (
          <text key={ms} x={trickX(ms)} y={TRICK.base + 17} textAnchor={ms === TRICK.end_ms ? "end" : "middle"}>
            {ms === TRICK.end_ms ? `${ms} ms` : ms}
          </text>
        ))}
        <text x={trickX(apartMs) + 6} y={TRICK.top + 14}>
          {formatNumber(apartMs, 1, locale)} ms
        </text>
      </g>
      <line
        x1={trickX(apartMs)}
        y1={TRICK.top}
        x2={trickX(apartMs)}
        y2={TRICK.base}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      <path d={`M ${TRICK.left} ${TRICK.top} V ${TRICK.base} H ${TRICK.right}`} fill="none" stroke="currentColor" />
      {TRICK_FILTERS.map((filter, i) => (
        <g key={filter.key}>
          <polyline
            points={curve(filter.hz)}
            fill="none"
            stroke={hue(filter.hue)}
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeDasharray={filter.dash}
          />
          <line
            x1={TRICK.left}
            y1={236 + 18 * i}
            x2={TRICK.left + 28}
            y2={236 + 18 * i}
            stroke={hue(filter.hue)}
            strokeWidth={2.4}
            strokeDasharray={filter.dash}
          />
          <text x={TRICK.left + 36} y={240 + 18 * i} fontSize={13} className="fill-current">
            {w(filter.key)}
          </text>
        </g>
      ))}
    </svg>
  );
}
