import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { RunPauseButton, ToggleGroup, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ, useGlidingTones, type Voice } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHORD,
  HARMONICS,
  HOLE,
  MOST_SHIFT,
  NARROWEST_HOLE,
  NOZZLE,
  SEEBECK_SHIFT,
  TURNS_PER_S,
  WIDEST_HOLE,
  WIDEST_NOZZLE,
  chord,
  figures,
  lines,
  note,
  openShare,
  puff,
  repeatHz,
  type Disc,
  type Line,
} from "./simulate/siren";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** The page's start, as the defaults carry it: the disc and its speed. */
type SirenStart = Disc & { turns_per_s: number };

/** Where the air blows: on one ring (by its holes), or on the chord's four. */
type Blown = number | "chord";

/** The drawing turns this many times slower than the disc: at 11 turns a
 *  second a hole would pass in a frame, and the eye sees a blur. */
const SLOW = 40;
/** The speed slider, in turns a minute: Seebeck's 6 to 12 turns a second and
 *  well past them, on a grid of ten that holds every check case's speed. */
const LEAST_RPM = 60;
const MOST_RPM = 2400;
const RPM_STEP = 10;
/** The disc from the front, in its own units: the rim, and the outermost ring
 *  this far from the axle; every ring at a radius in the ratio of its holes. */
const RIM = 95;
const OUTER = 86;
/** The answer comes out once the chord has sounded at two speeds this far apart. */
const APART = 1.5;
/** The lines the speaker plays of a ring: its first eight harmonics, Seebeck's
 *  sixteen half-lines; beyond them the puffs' lines are faint. */
const PLAYED_HARMONICS = 8;
/** The spectrum's drawing, in its own units: the puffs over time above, the
 *  lines under them. */
const SPEC = { width: 320, height: 196, left: 12, right: 308, stripTop: 10, stripBottom: 52, top: 74, base: 162 };
const STRIP_POINTS = 240;
const ENVELOPE_POINTS = 160;
/** The trick's drawing: the four rings' tones over the speed, both axes
 *  logarithmic. */
const TRICK = { width: 320, height: 200, left: 40, right: 310, top: 12, base: 166 };
const TRICK_TURNS = [1, 40] as const;
const TRICK_HZ = [20, 2000] as const;
const SEEBECK_HUE = 4;

/** The hue of a ring: the chord's in its order, Seebeck's its own. */
function ringHue(disc: Disc, holes: number): number {
  const ring = disc.rings.find((r) => r.holes === holes);
  if (ring && ring.shift > 0) return SEEBECK_HUE;
  return Math.max(0, CHORD.indexOf(holes as (typeof CHORD)[number]));
}

/** The rings the air blows on, fewest holes first. */
function blownRings(disc: Disc, blown: Blown): number[] {
  if (blown !== "chord") return [blown];
  return chordDisc(disc).rings.map((r) => r.holes);
}

/** The disc's chord rings alone, fewest holes first: Seebeck's ring set to
 *  even gaps is no part of the chord. */
function chordDisc(disc: Disc): Disc {
  const chordHoles: readonly number[] = CHORD;
  return {
    ...disc,
    rings: disc.rings.filter((r) => chordHoles.includes(r.holes)).sort((a, b) => a.holes - b.holes),
  };
}

/** The twelve notes' names, as the reader's language writes them. */
function useNotes(): string[] {
  const { t } = useTranslation();
  return t("experiments.siren.notes")
    .split(",")
    .map((name) => name.trim());
}

/** The disc's own bounds, kept as the reader moves a slider. */
function fitted(next: SirenStart): SirenStart {
  return {
    ...next,
    hole: Math.min(WIDEST_HOLE, Math.max(NARROWEST_HOLE, next.hole)),
    nozzle: Math.min(WIDEST_NOZZLE, Math.max(0, next.nozzle)),
  };
}

/** Seebeck's ring with its gaps set: every second one `shift` of the spacing shorter. */
function withShift(disc: SirenStart, shift: number): SirenStart {
  const seebeck = seebeckHoles(disc);
  return {
    ...disc,
    rings: disc.rings.map((r) => (r.holes === seebeck ? { ...r, shift: Math.min(MOST_SHIFT, Math.max(0, shift)) } : r)),
  };
}

/** Seebeck's ring: the one whose gaps may alternate, fewest holes. */
function seebeckHoles(disc: Disc): number {
  const chordHoles: readonly number[] = CHORD;
  return Math.min(...disc.rings.filter((r) => !chordHoles.includes(r.holes)).map((r) => r.holes));
}

/**
 * The siren (`experiments.siren`): a disc of rings of holes, a jet of air on
 * one ring or on the chord's four. From the browser port (`simulate/siren.ts`,
 * held to the engine by `simulate.test.ts`): the tone, the lines, the open
 * share, closed forms. No route.
 */
export function SirenPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.siren as SirenStart | undefined) ?? null;
  const [built, setBuilt] = useState<SirenStart | null>(null);
  const disc = built ?? start;
  return (
    <ExhibitFrame
      exhibit="siren"
      atTheExhibit={
        <>
          <p>{t("experiments.siren.at.disc")}</p>
          <p>{t("experiments.siren.at.chord")}</p>
        </>
      }
      whatHappens={<SirenModel />}
      computed={<SirenComputed />}
      sweetSpot={<SirenTrick />}
    >
      {defaults.isPending || !disc || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SirenPlay disc={disc} start={start} onChange={(next) => setBuilt(fitted(next))} />
          <SirenBuild disc={disc} onChange={(next) => setBuilt(fitted(next))} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The disc turning, the chord's four nozzles blowing, for the overview. */
export function SirenPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const disc = defaults.data?.siren as SirenStart | undefined;
  if (!disc) return <PreviewPending />;
  return <SirenPlay disc={disc} start={disc} preview paused={paused} />;
}

/** Where each hole of a ring stands, in turns from the top, clockwise:
 *  every spacing, or Seebeck's pairs, the second `1 − ε` after the first. */
function holeTurns(holes: number, shift: number): number[] {
  return Array.from({ length: holes }, (_, j) => {
    const x = shift > 0 ? 2 * Math.floor(j / 2) + (j % 2 ? 1 - shift : 0) : j;
    return x / holes;
  });
}

/** The disc from the front, turning (slowed down), the nozzles on their rings
 *  at the top, each lit as much as it stands open; given `onRing`, the single
 *  nozzle a grip to drag from ring to ring. */
function DiscView({
  disc,
  blown,
  turned,
  onRing,
}: {
  disc: Disc;
  blown: Blown;
  turned: number;
  onRing?: (holes: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const most = Math.max(...disc.rings.map((r) => r.holes));
  const radius = (holes: number) => (OUTER * holes) / most;
  const spacing = (2 * Math.PI * OUTER) / most;
  const holeR = Math.max(0.5, (disc.hole * spacing) / 2);
  const nozzleR = Math.max(0.9, (disc.nozzle * spacing) / 2);
  const on = blownRings(disc, blown);
  const grab = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onRing) return;
    const r = Math.hypot(p[0], p[1]);
    const nearest = disc.rings.reduce((best, ring) =>
      Math.abs(radius(ring.holes) - r) < Math.abs(radius(best.holes) - r) ? ring : best,
    );
    onRing(nearest.holes);
  };
  return (
    <svg
      ref={svg}
      viewBox="-100 -100 200 200"
      role={onRing ? "group" : "img"}
      aria-label={t("experiments.siren.view_disc", { holes: on.join(", ") })}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide} ${onRing ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) grab(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      <circle r={RIM} className="fill-current" fillOpacity={0.12} stroke="currentColor" strokeWidth={1} />
      <g transform={`rotate(${(turned % 1) * 360})`}>
        {disc.rings.map((ring) =>
          holeTurns(ring.holes, ring.shift).map((u, j) => (
            <circle
              key={`${ring.holes}-${j}`}
              cx={radius(ring.holes) * Math.sin(2 * Math.PI * u)}
              cy={-radius(ring.holes) * Math.cos(2 * Math.PI * u)}
              r={holeR}
              className="fill-surface"
              stroke="currentColor"
              strokeWidth={0.4}
            />
          )),
        )}
        <circle r={6} className="fill-current" fillOpacity={0.5} />
      </g>
      {on.map((holes) => {
        const r = radius(holes);
        const open = openShare(disc, holes, -turned * holes);
        return (
          <g key={holes}>
            <circle r={r} fill="none" stroke={hue(ringHue(disc, holes))} strokeWidth={0.8} strokeOpacity={0.6} />
            <circle cy={-r} r={nozzleR + 4 * open} fill={hue(ringHue(disc, holes))} fillOpacity={0.25 * open} />
            <circle cy={-r} r={nozzleR} fill={hue(ringHue(disc, holes))} />
          </g>
        );
      })}
      {onRing && (
        <g
          ref={holdTouch}
          className="cursor-ns-resize"
          onPointerDown={(e) => {
            svg.current?.setPointerCapture?.(e.pointerId);
            held.current = true;
            grab(e);
          }}
        >
          {/* The grip: a nozzle's mouth drawn larger, and a strip along the
              top radius as the finger's target. */}
          <circle cy={-radius(on[0])} r={nozzleR + 2.5} fill="none" stroke="currentColor" strokeWidth={1} />
          <rect x={-9} y={-RIM} width={18} height={RIM - 8} fill="transparent" />
        </g>
      )}
    </svg>
  );
}

/** Ticks for a frequency axis up to `top` Hz: six or fewer, round. */
function hzTicks(top: number): number[] {
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
  const step = steps.find((s) => top / s <= 6) ?? 50000;
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, j) => j * step);
}

/** The puffs over time above, for each blown ring over two of the lowest's
 *  repeats; under them the lines, each as tall as its share of the strongest,
 *  and for one ring the puff's own spectrum dashed over them. */
function SpectrumView({ disc, blown, turns }: { disc: Disc; blown: Blown; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const on = blownRings(disc, blown);
  const lowest = disc.rings.find((r) => r.holes === on[0]) ?? disc.rings[0];
  const span = 2 / repeatHz(lowest, turns);
  const top = HARMONICS * on[0] * turns;
  const drawn = on.flatMap((holes) =>
    lines(disc, holes, turns)
      .filter((line) => line.hz <= top)
      .map((line) => ({ holes, line })),
  );
  const strongest = Math.max(...drawn.map((d) => d.line.amplitude));
  const x = (hz: number) => SPEC.left + ((SPEC.right - SPEC.left) * hz) / top;
  const y = (amplitude: number) => SPEC.base - ((SPEC.base - SPEC.top) * amplitude) / strongest;
  const row = (SPEC.stripBottom - SPEC.stripTop) / on.length;
  const strips = on.map((holes, i) => {
    const bottom = SPEC.stripTop + row * (i + 1) - 2;
    const height = row - 4;
    const points = Array.from({ length: STRIP_POINTS + 1 }, (_, j) => {
      const s = (j / STRIP_POINTS) * span;
      const share = openShare(disc, holes, s * holes * turns);
      return `${(SPEC.left + ((SPEC.right - SPEC.left) * j) / STRIP_POINTS).toFixed(2)},${(bottom - height * share).toFixed(2)}`;
    }).join(" ");
    return { holes, points };
  });
  const envelope =
    on.length === 1
      ? Array.from({ length: ENVELOPE_POINTS + 1 }, (_, j) => {
          const hz = (top * j) / ENVELOPE_POINTS;
          const nu = hz / (on[0] * turns);
          return `${x(hz).toFixed(2)},${y(2 * Math.abs(puff(disc, nu))).toFixed(2)}`;
        }).join(" ")
      : null;
  return (
    <svg
      viewBox={`0 0 ${SPEC.width} ${SPEC.height}`}
      role="img"
      aria-label={t("experiments.siren.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {strips.map((s) => (
        <polyline
          key={s.holes}
          points={s.points}
          fill="none"
          stroke={hue(ringHue(disc, s.holes))}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      ))}
      <text x={SPEC.right} y={SPEC.stripBottom + 9} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.siren.spectrum.time", { ms: formatNumber(span * 1000, 1, locale) })}
      </text>
      <line x1={SPEC.left} y1={SPEC.base} x2={SPEC.right} y2={SPEC.base} stroke="currentColor" strokeWidth={1} />
      {hzTicks(top).map((hz) => (
        <g key={hz}>
          <line x1={x(hz)} y1={SPEC.base} x2={x(hz)} y2={SPEC.base + 4} stroke="currentColor" />
          <text x={x(hz)} y={SPEC.base + 13} fontSize={8} textAnchor="middle" className="fill-current">
            {formatNumber(hz, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SPEC.right} y={SPEC.base + 24} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.siren.spectrum.axis")}
      </text>
      {envelope && (
        <polyline points={envelope} fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="4 3" />
      )}
      {drawn.map(({ holes, line }) => (
        <line
          key={`${holes}-${line.order}`}
          x1={x(line.hz)}
          y1={SPEC.base}
          x2={x(line.hz)}
          y2={y(line.amplitude)}
          stroke={hue(ringHue(disc, holes))}
          strokeWidth={3}
        />
      ))}
    </svg>
  );
}

/** The lines the speaker plays: each a sine of its own, as loud as its share
 *  of the strongest; outside what a speaker plays, silent. */
function voicesOf(disc: Disc, blown: Blown, turns: number): Voice[] {
  const played: Line[] = blownRings(disc, blown).flatMap((holes) => lines(disc, holes, turns, PLAYED_HARMONICS));
  const strongest = Math.max(...played.map((line) => line.amplitude));
  return played.map((line) => ({
    hz: line.hz,
    level: line.hz >= LOWEST_PLAYED_HZ && line.hz <= HIGHEST_PLAYED_HZ ? line.amplitude / strongest : 0,
  }));
}

function SirenPlay({
  disc,
  start,
  onChange,
  preview = false,
  paused = false,
}: { disc: SirenStart; start: SirenStart; onChange?: (next: SirenStart) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const notes = useNotes();
  const [rpm, setRpm] = useState(Math.round(start.turns_per_s * 60));
  const [blown, setBlown] = useState<Blown>(preview ? "chord" : CHORD[0]);
  const [turned, setTurned] = useState(0);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [chordSpeeds, setChordSpeeds] = useState<{ low: number; high: number } | null>(null);
  const held = useHeld();
  const { running, setRunning } = useRunning({ preview, paused });
  const turns = rpm / 60;
  useFrameLoop(running, (dt) => setTurned((u) => (u + (turns * dt) / SLOW) % 1));

  /** Notes a speed the chord sounded at: two far enough apart, and the answer is out. */
  const heard = (at: number, on: Blown) => {
    if (on !== "chord") return;
    const next = chordSpeeds
      ? { low: Math.min(chordSpeeds.low, at), high: Math.max(chordSpeeds.high, at) }
      : { low: at, high: at };
    setChordSpeeds(next);
    if (next.high >= APART * next.low) held.show();
  };
  const speed = (next: number) => {
    const at = Math.min(MOST_RPM, Math.max(LEAST_RPM, next));
    setRpm(at);
    heard(at, blown);
  };
  const blow = (on: Blown) => {
    setBlown(on);
    setRunning(true);
    heard(rpm, on);
  };

  // A check case's "Set it up": the case's hole, nozzle and gaps, its speed
  // and where the air blows.
  useCheckSetting("siren", (setting) => {
    if (preview) return false;
    const shift = settingNumber(setting, "shift", SEEBECK_SHIFT);
    onChange?.(
      withShift(
        {
          ...start,
          hole: settingNumber(setting, "hole", start.hole),
          nozzle: settingNumber(setting, "nozzle", start.nozzle),
        },
        shift,
      ),
    );
    setRpm(Math.round(settingNumber(setting, "turns_per_s", start.turns_per_s) * 60));
    setBlown(setting.nozzles === "chord" ? "chord" : settingNumber(setting, "holes", CHORD[0]));
    setRunning(true);
    return true;
  });

  const single = blown === "chord" ? null : figures(disc, blown, turns);
  const played = useMemo(() => chord(chordDisc(disc), turns), [disc, turns]);
  const voices = useMemo(() => voicesOf(disc, blown, turns), [disc, blown, turns]);
  const tones = useGlidingTones(soundOn && !preview, voices, volume / 100, voices.length);
  const name = (hz: number) => {
    const n = note(hz);
    return `${notes[n.key]}${n.octave}`;
  };
  const signed = (cents: number) => `${cents >= 0 ? "+" : "−"}${formatNumber(Math.abs(cents), 0, locale)}`;

  const discView = (
    <div className="mx-auto w-full max-w-[22rem]">
      <DiscView disc={disc} blown={blown} turned={turned} onRing={preview ? undefined : (holes) => blow(holes)} />
    </div>
  );
  if (preview) return discView;

  const status = single
    ? single.lower_share === null
      ? t("experiments.siren.play.status.one", {
          hz: formatNumber(single.tone_hz, 1, locale),
          note: name(single.tone_hz),
          cents: signed(single.note.cents),
        })
      : t("experiments.siren.play.status.seebeck", {
          hz: formatNumber(single.tone_hz, 1, locale),
          low: formatNumber(single.repeat_hz, 1, locale),
          note: name(single.tone_hz),
          below: name(single.repeat_hz),
        })
    : t("experiments.siren.play.status.chord", {
        notes: played.tones_hz.map(name).join(" · "),
        low: formatNumber(played.tones_hz[0], 0, locale),
        high: formatNumber(played.tones_hz[played.tones_hz.length - 1], 0, locale),
      });

  return (
    <WidgetCard
      title={t("experiments.siren.play.title")}
      hint={t("experiments.siren.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["xl"]}`}>
        {/* The disc's figure and the spectrum's stand straight in the views,
            so on a phone the disc is the view that sticks and the spectrum the
            picture that docks beside it (`app.css`, `phone-stage.ts`); in one
            box of their own, the two stuck as one, 500 px tall. */}
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {discView}
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.siren.play.caption", { slow: formatNumber(SLOW, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <SpectrumView disc={disc} blown={blown} turns={turns} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.siren.spectrum.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToggleGroup
            label={t("experiments.siren.play.blow")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(blown)}
            onChange={(v: string) => blow(v === "chord" ? "chord" : Number(v))}
            options={[
              ...disc.rings
                .map((r) => r.holes)
                .sort((a, b) => a - b)
                .map((holes) => ({
                  value: String(holes),
                  label:
                    holes === seebeckHoles(disc)
                      ? t("experiments.siren.play.seebeck_ring", { holes })
                      : t("experiments.siren.play.ring", { holes }),
                })),
              { value: "chord", label: t("experiments.siren.play.chord") },
            ]}
          />
          <SliderField
            label={t("experiments.siren.play.speed")}
            unit={t("experiments.siren.symbols.rpm_unit")}
            value={rpm}
            min={LEAST_RPM}
            max={MOST_RPM}
            step={RPM_STEP}
            digits={0}
            marks={[Math.round(start.turns_per_s * 60)]}
            hint={t("experiments.siren.play.speed_hint")}
            onChange={speed}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.siren.play.sound_hint", {
              low: formatNumber(LOWEST_PLAYED_HZ, 0, locale),
              high: formatNumber(HIGHEST_PLAYED_HZ, 0, locale),
            })}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.siren.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              {
                key: "tone",
                label: t("experiments.siren.play.tone"),
                value: single ? single.tone_hz : played.tones_hz[0],
                digits: 1,
                unit: "Hz",
              },
              { key: "turns", label: t("experiments.siren.play.turns"), value: turns, digits: 2, unit: "1/s" },
              ...(single && single.lower_share !== null
                ? [
                    {
                      key: "lower",
                      label: t("experiments.siren.play.lower"),
                      value: single.lower_share * 100,
                      digits: 1,
                      unit: "%",
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">{t("experiments.siren.play.verdict")}</p>
        <Figures
          tiles={[
            { key: "third", label: t("experiments.siren.play.third"), value: played.cents[1], digits: 1, unit: "Cent" },
            { key: "fifth", label: t("experiments.siren.play.fifth"), value: played.cents[2], digits: 1, unit: "Cent" },
            {
              key: "ratio",
              label: t("experiments.siren.play.ratio"),
              value: played.ratios[played.ratios.length - 1],
              digits: 2,
            },
          ]}
        />
      </HeldAnswer>
    </WidgetCard>
  );
}

function SirenBuild({ disc, onChange }: { disc: SirenStart; onChange: (next: SirenStart) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.siren.change.${key}`);
  const seebeck = seebeckHoles(disc);
  const shift = disc.rings.find((r) => r.holes === seebeck)?.shift ?? 0;
  // The lower tone's line does not depend on the speed; evenly spaced, there is none.
  const lower = shift > 0 ? figures(disc, seebeck, TURNS_PER_S).lower_share : null;
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("hole")}
          unit="%"
          value={disc.hole * 100}
          min={NARROWEST_HOLE * 100}
          max={WIDEST_HOLE * 100}
          step={1}
          digits={0}
          marks={[HOLE * 100, WIDEST_HOLE * 100]}
          hint={c("hole_hint")}
          onChange={(v) => onChange({ ...disc, hole: v / 100 })}
        />
        <SliderField
          label={c("nozzle")}
          unit="%"
          value={disc.nozzle * 100}
          min={0}
          max={WIDEST_NOZZLE * 100}
          step={1}
          digits={0}
          marks={[0, NOZZLE * 100, WIDEST_NOZZLE * 100]}
          hint={c("nozzle_hint")}
          onChange={(v) => onChange({ ...disc, nozzle: v / 100 })}
        />
        <SliderField
          label={c("shift")}
          unit="%"
          value={shift * 100}
          min={0}
          max={MOST_SHIFT * 100}
          step={0.5}
          digits={1}
          marks={[5, 10, 100 / 6]}
          hint={c("shift_hint")}
          onChange={(v) => onChange(withShift(disc, v / 100))}
        />
      </div>
      <Figures
        tiles={[
          { key: "open", label: c("open"), value: Math.max(disc.hole, disc.nozzle) * 100, digits: 0, unit: "%" },
          {
            key: "lower",
            label: c("lower"),
            value: lower === null ? null : lower * 100,
            digits: 1,
            unit: "%",
          },
        ]}
      />
    </WidgetCard>
  );
}

function SirenModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.siren.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.siren.model.intro")}</p>
      <Equation
        tex={String.raw`f = N\,n`}
        reads={t("experiments.siren.model.tone")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "N", meaning: s("N") },
          { tex: "n", meaning: s("n"), unit: "1/s" },
        ]}
      />
      <p>{t("experiments.siren.model.rings")}</p>
      <Equation
        tex={String.raw`f_{24} : f_{30} : f_{36} : f_{48} = 24 : 30 : 36 : 48 = 4 : 5 : 6 : 8`}
        reads={t("experiments.siren.model.chord")}
        symbols={[{ tex: String.raw`f_{N}`, meaning: s("f_N"), unit: "Hz" }]}
      />
      <p>{t("experiments.siren.model.puff")}</p>
      <Equation
        tex={String.raw`A_k = 2\,\max(a, b)\,\left|\frac{\sin \pi k a}{\pi k a}\cdot\frac{\sin \pi k b}{\pi k b}\right|, \qquad f_k = k\,f`}
        reads={t("experiments.siren.model.lines")}
        symbols={[
          { tex: "A_k", meaning: s("A_k") },
          { tex: "k", meaning: s("k") },
          { tex: "a", meaning: s("a") },
          { tex: "b", meaning: s("b") },
          { tex: "f_k", meaning: s("f_k"), unit: "Hz" },
        ]}
      />
      <p>{t("experiments.siren.model.seebeck")}</p>
      <Equation
        tex={String.raw`A_m = 2\,\left|G\!\left(\tfrac{m}{2}\right)\right|\,\left|\cos\frac{\pi m (1 - \varepsilon)}{2}\right|, \qquad f_m = m\,\frac{f}{2}`}
        reads={t("experiments.siren.model.pairs")}
        symbols={[
          { tex: "A_m", meaning: s("A_m") },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`G(\nu)`, meaning: s("G") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "f_m", meaning: s("f_m"), unit: "Hz" },
        ]}
      />
      <p>{t("experiments.siren.model.ear")}</p>
    </>
  );
}

function SirenComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.siren.computed.${key}`);
  const s = (key: string) => t(`experiments.siren.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`q = 69 + 12\,\log_2\frac{f}{440\ \text{Hz}}, \qquad c = 100\,\big(q - \operatorname{round}(q)\big)`}
        reads={c("note")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "Cent" },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The chord's four tones over the speed, both axes logarithmic: four
 *  parallel lines, their gaps the chord's intervals at every speed. */
function ParallelTones() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const plot = useId();
  const lx = (turns: number) =>
    TRICK.left +
    ((TRICK.right - TRICK.left) * Math.log(turns / TRICK_TURNS[0])) / Math.log(TRICK_TURNS[1] / TRICK_TURNS[0]);
  const ly = (hz: number) =>
    TRICK.base - ((TRICK.base - TRICK.top) * Math.log(hz / TRICK_HZ[0])) / Math.log(TRICK_HZ[1] / TRICK_HZ[0]);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.siren.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={plot}>
          <rect x={TRICK.left} y={TRICK.top} width={TRICK.right - TRICK.left} height={TRICK.base - TRICK.top} />
        </clipPath>
      </defs>
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {[1, 2, 5, 10, 20, 40].map((turns) => (
        <text key={turns} x={lx(turns)} y={TRICK.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {formatNumber(turns, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.base + 24} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.siren.trick.turns")}
      </text>
      {[20, 50, 100, 200, 500, 1000, 2000].map((hz) => (
        <text key={hz} x={TRICK.left - 4} y={ly(hz) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={TRICK.left + 4} y={TRICK.top + 8} fontSize={8} className="fill-current">
        Hz
      </text>
      <g clipPath={`url(#${plot})`}>
        {CHORD.map((holes, i) => (
          <line
            key={holes}
            x1={lx(TRICK_TURNS[0])}
            y1={ly(holes * TRICK_TURNS[0])}
            x2={lx(TRICK_TURNS[1])}
            y2={ly(holes * TRICK_TURNS[1])}
            stroke={hue(i)}
            strokeWidth={2}
          />
        ))}
      </g>
      {/* The rings' names as a key in the empty corner the lines leave, low
          on the right: along the lines, 7 units apart, they stood on one another. */}
      {CHORD.map((holes, i) => (
        <text
          key={holes}
          x={TRICK.right - 72 + 18 * i}
          y={TRICK.base - 8}
          fontSize={9}
          textAnchor="middle"
          fontWeight={600}
          fill={hue(i)}
        >
          {holes}
        </text>
      ))}
    </svg>
  );
}

function SirenTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.siren.sweet.trick")}</p>
      <p>{t("experiments.siren.sweet.numbers")}</p>
      <p>{t("experiments.siren.sweet.sources")}</p>
      <figure className="space-y-1">
        <ParallelTones />
        <figcaption className="text-center text-caption text-muted">{t("experiments.siren.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
