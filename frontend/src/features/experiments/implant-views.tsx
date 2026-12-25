/**
 * The drawings of the implant's page: `ChannelsView`, `LevelsView`, `TrickView`.
 *
 * Apart from `implant-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `implant-sections.tsx` the text below it. Every pitch and strength drawn is the port's (`simulate/implant.ts`).
 */

import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { lengthOf, partialsOf, ROUNDS, segmentAt, sharesOf, type Sound } from "./implant-rounds";
import {
  CHANNELS,
  curve,
  RANGE_HZ,
  shareOf,
  type CurvePoint,
  type Harmonic,
  type ImplantFigures,
} from "./simulate/implant";
import { VOWELS } from "./simulate/vowels";
import { STAGE, VIEW_FRAME } from "./stage";

const SOUND_HUE = 0;
const CHANNEL_HUE = 1;
const TICKS_HZ = [100, 300, 1000, 3000, 8000] as const;
/** The weakest strength drawn, dB below the whole sound. */
const FLOOR_DB = -50;

/** How strong a share of the power is, from 0 at the floor to 1. */
const strengthOf = (share: number) => (share > 0 ? Math.max(0, 1 - (10 * Math.log10(share)) / FLOOR_DB) : 0);

/** Every harmonic the implant takes in, with its share of the sound's power. */
function sharesIn(partials: readonly Harmonic[]): { hz: number; share: number }[] {
  const whole = partials.reduce((sum, [, strength]) => sum + strength ** 2, 0);
  return partials
    .filter(([hz]) => hz >= RANGE_HZ[0] && hz <= RANGE_HZ[1])
    .map(([hz, strength]) => ({ hz, share: strength ** 2 / whole }));
}

interface Scene {
  sound: Sound;
  shown: ImplantFigures;
  voiceHz: number;
  /** Where the round stands, s. */
  clock: number;
}

/** What the lines and the areas mean, in two rows. */
function Key({ top }: { top: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g fontSize={13} className="fill-current">
      <line x1={20} y1={top - 4} x2={44} y2={top - 4} stroke={hue(SOUND_HUE)} strokeWidth={3} />
      <text x={52} y={top}>
        {t("experiments.implant.view.in")}
      </text>
      <rect x={20} y={top + 8} width={24} height={12} fill={hue(CHANNEL_HUE)} fillOpacity={0.5} />
      <text x={52} y={top + 19}>
        {t("experiments.implant.view.out")}
      </text>
    </g>
  );
}

/** The channels' frame: time across, the place in the ear up, the low pitches at the foot. */
const LANES = { width: 440, height: 338, left: 50, right: 430, top: 26, base: 274 } as const;
const laneY = (share: number) => LANES.base - share * (LANES.base - LANES.top);

/** What goes in and what comes out during one note or vowel. */
function SegmentMarks({ scene, at, x }: { scene: Scene; at: number; x: (s: number) => number }) {
  const hue = useChartHue();
  const { sound, shown, voiceHz } = scene;
  const { from, to } = ROUNDS[sound][at];
  // A little apart, so that a repeated note is seen to be two.
  const [left, right] = [x(from) + 1, x(to) - 1.5];
  const edges = shown.edges_hz.map((hz) => laneY(shareOf(hz)));
  return (
    <g>
      {sharesOf(sound, shown, at).map((share, channel) => {
        const strong = strengthOf(share);
        return strong > 0 ? (
          <rect
            key={channel}
            x={left}
            y={edges[channel + 1]}
            width={right - left}
            height={edges[channel] - edges[channel + 1]}
            fill={hue(CHANNEL_HUE)}
            fillOpacity={0.08 + 0.52 * strong}
          />
        ) : null;
      })}
      {sharesIn(partialsOf(sound, shown, voiceHz, at)).map(({ hz, share }) => {
        const strong = strengthOf(share);
        return strong > 0 ? (
          <line
            key={hz}
            x1={left}
            y1={laneY(shareOf(hz))}
            x2={right}
            y2={laneY(shareOf(hz))}
            stroke={hue(SOUND_HUE)}
            strokeWidth={0.6 + 2.4 * strong}
            strokeOpacity={0.35 + 0.65 * strong}
          />
        ) : null;
      })}
    </g>
  );
}

/** The bands' edges across the frame. */
function BandEdges({ shown }: { shown: ImplantFigures }) {
  return (
    <>
      {shown.edges_hz.map((hz) => (
        <line
          key={hz}
          x1={LANES.left}
          y1={laneY(shareOf(hz))}
          x2={LANES.right}
          y2={laneY(shareOf(hz))}
          stroke="currentColor"
          strokeOpacity={0.3}
          strokeWidth={0.8}
        />
      ))}
    </>
  );
}

/** One round as a picture of pitch over time: the sound as lines, and the channels it is squeezed into as areas. */
export function ChannelsView(scene: Scene) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { sound, shown, clock } = scene;
  const x = (s: number) => LANES.left + (s / lengthOf(sound)) * (LANES.right - LANES.left);
  return (
    <svg
      viewBox={`0 0 ${LANES.width} ${LANES.height}`}
      role="img"
      aria-label={t("experiments.implant.view_channels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={LANES.left - 5} y={LANES.top - 11} textAnchor="end">
          Hz
        </text>
        {TICKS_HZ.map((hz) => (
          <text key={hz} x={LANES.left - 5} y={laneY(shareOf(hz)) + 4} textAnchor="end">
            {formatNumber(hz, 0, locale)}
          </text>
        ))}
      </g>
      <BandEdges shown={shown} />
      {ROUNDS[sound].map(({ from }, at) => (
        <SegmentMarks key={from} scene={scene} at={at} x={x} />
      ))}
      {sound === "vowels" &&
        VOWELS.map((vowel, at) => (
          <text
            key={vowel}
            x={(x(ROUNDS.vowels[at].from) + x(ROUNDS.vowels[at].to)) / 2}
            y={LANES.base + 17}
            fontSize={15}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {vowel}
          </text>
        ))}
      <line x1={x(clock)} y1={LANES.top} x2={x(clock)} y2={LANES.base} stroke="currentColor" strokeWidth={1.6} />
      <Key top={LANES.base + 38} />
    </svg>
  );
}

/** The levels' frame: the place in the ear across, the strength up. */
const LEVELS = { width: 440, height: 288, left: 40, right: 430, top: 34, base: 206 } as const;
const LEVEL_TICKS_DB = [0, -20, -40] as const;
const levelX = (share: number) => LEVELS.left + share * (LEVELS.right - LEVELS.left);
const levelY = (strong: number) => LEVELS.base - strong * (LEVELS.base - LEVELS.top);

/** One moment: the harmonics that go in as sticks, and the one number each channel makes of them as bars. */
export function LevelsView({ sound, shown, voiceHz, clock }: Scene) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = segmentAt(sound, clock);
  const edges = shown.edges_hz.map((hz) => levelX(shareOf(hz)));
  const title =
    sound === "vowels"
      ? t("experiments.implant.view.vowel", { vowel: VOWELS[at] })
      : t("experiments.implant.view.note", { note: String(at + 1), notes: String(ROUNDS.tune.length) });
  return (
    <svg
      viewBox={`0 0 ${LEVELS.width} ${LEVELS.height}`}
      role="img"
      aria-label={t("experiments.implant.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text
        x={(LEVELS.left + LEVELS.right) / 2}
        y={LEVELS.top - 14}
        fontSize={13}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {title}
      </text>
      <g fontSize={12} className="fill-current">
        <text x={LEVELS.left - 6} y={LEVELS.top - 14} textAnchor="end">
          dB
        </text>
        {LEVEL_TICKS_DB.map((db) => (
          <Fragment key={db}>
            <line
              x1={LEVELS.left}
              y1={levelY(1 - db / FLOOR_DB)}
              x2={LEVELS.right}
              y2={levelY(1 - db / FLOOR_DB)}
              stroke="currentColor"
              strokeOpacity={0.16}
            />
            <text x={LEVELS.left - 6} y={levelY(1 - db / FLOOR_DB) + 4} textAnchor="end">
              {formatNumber(db, 0, locale)}
            </text>
          </Fragment>
        ))}
        {TICKS_HZ.map((hz, i) => (
          <text
            key={hz}
            x={levelX(shareOf(hz))}
            y={LEVELS.base + 17}
            textAnchor={i === TICKS_HZ.length - 1 ? "end" : "middle"}
          >
            {i === TICKS_HZ.length - 1 ? `${formatNumber(hz, 0, locale)} Hz` : formatNumber(hz, 0, locale)}
          </text>
        ))}
      </g>
      {sharesOf(sound, shown, at).map((share, channel) => {
        const top = levelY(strengthOf(share));
        return (
          <rect
            key={channel}
            x={edges[channel]}
            y={top}
            width={edges[channel + 1] - edges[channel]}
            height={LEVELS.base - top}
            fill={hue(CHANNEL_HUE)}
            fillOpacity={0.4}
            stroke={hue(CHANNEL_HUE)}
            strokeWidth={1}
          />
        );
      })}
      {sharesIn(partialsOf(sound, shown, voiceHz, at)).map(({ hz, share }) => (
        <line
          key={hz}
          x1={levelX(shareOf(hz))}
          y1={LEVELS.base}
          x2={levelX(shareOf(hz))}
          y2={levelY(strengthOf(share))}
          stroke={hue(SOUND_HUE)}
          strokeWidth={2}
        />
      ))}
      <line x1={LEVELS.left} y1={LEVELS.base} x2={LEVELS.right} y2={LEVELS.base} stroke="currentColor" />
      <Key top={LEVELS.base + 44} />
    </svg>
  );
}

/** The trick's frame: the number of channels across, what survives up. */
const TRICK = { width: 440, height: 284, left: 44, right: 426, top: 32, base: 198 } as const;
const TRICK_TICKS = [1, 4, 8, 12, 16, 20, 24, 28, 32] as const;
const TRICK_PCT = [0, 50, 100] as const;
const trickX = (channels: number) =>
  TRICK.left + ((channels - CHANNELS[0]) / (CHANNELS[1] - CHANNELS[0])) * (TRICK.right - TRICK.left);
const trickY = (pct: number) => TRICK.base - (pct / 100) * (TRICK.base - TRICK.top);

/** How many of the vowels and of the tune's steps survive, for every number of channels. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = useMemo(() => curve(), []);
  const line = (of: (p: CurvePoint) => number) =>
    points.map((p) => `${trickX(p.channels).toFixed(1)},${trickY(of(p)).toFixed(1)}`).join(" ");
  const rows = [
    { key: "vowels", color: hue(SOUND_HUE), points: line((p) => p.vowels_pct), dash: undefined },
    { key: "tune", color: hue(CHANNEL_HUE), points: line((p) => p.changes_pct), dash: "7 4" },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.implant.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={TRICK.left - 6} y={TRICK.top - 14} textAnchor="end">
          %
        </text>
        {TRICK_PCT.map((pct) => (
          <Fragment key={pct}>
            <line
              x1={TRICK.left}
              y1={trickY(pct)}
              x2={TRICK.right}
              y2={trickY(pct)}
              stroke="currentColor"
              strokeOpacity={pct === 0 ? 1 : 0.16}
            />
            <text x={TRICK.left - 6} y={trickY(pct) + 4} textAnchor="end">
              {formatNumber(pct, 0, locale)}
            </text>
          </Fragment>
        ))}
        {TRICK_TICKS.map((channels) => (
          <text key={channels} x={trickX(channels)} y={TRICK.base + 17} textAnchor="middle">
            {channels}
          </text>
        ))}
        <text x={(TRICK.left + TRICK.right) / 2} y={TRICK.base + 35} fontSize={13} textAnchor="middle">
          {t("experiments.implant.trick.axis")}
        </text>
      </g>
      {rows.map(({ key, color, points: along, dash }, i) => (
        <Fragment key={key}>
          <polyline
            points={along}
            fill="none"
            stroke={color}
            strokeWidth={2.6}
            strokeLinejoin="round"
            strokeDasharray={dash}
          />
          <line
            x1={20}
            y1={TRICK.base + 53 + 19 * i}
            x2={48}
            y2={TRICK.base + 53 + 19 * i}
            stroke={color}
            strokeWidth={2.6}
            strokeDasharray={dash}
          />
          <text x={56} y={TRICK.base + 57 + 19 * i} fontSize={13} className="fill-current">
            {t(`experiments.implant.trick.${key}`)}
          </text>
        </Fragment>
      ))}
    </svg>
  );
}
