import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ButtonGroup, FOCUS_RING, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ, useGlidingTones, type Voice } from "./doppler-sound";
import { CHECKS } from "./checks/shepard";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BAR_HUE, CENTRE_HUE, ShepardBuild, ShepardComputed, ShepardModel, ShepardTrick } from "./shepard-sections";
import {
  C0_HZ,
  FEWEST_OCTAVES,
  HIGHEST_PEAK_HZ,
  LOWEST_PEAK_HZ,
  MOST_OCTAVES,
  SEMITONES,
  bottomHz,
  centreHz,
  direction,
  figures,
  nearestStep,
  note,
  partials,
  topHz,
  weight,
  type Envelope,
} from "./simulate/shepard";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The glide, Risset's continuous scale: an octave in this many seconds. The
 *  page's pace, slow enough to follow a partial fading in and out. */
const OCTAVE_S = 16;
const GLIDE_SEMITONES_S = SEMITONES / OCTAVE_S;
/** The spectrum's frequency axis: from the lowest bottom the envelope can have
 *  (its lowest peak five octaves down) to the highest top, twelve octaves. */
const AXIS_LO_HZ = LOWEST_PEAK_HZ / 2 ** (MOST_OCTAVES / 2);
const AXIS_OCTAVES = Math.log2((HIGHEST_PEAK_HZ * 2 ** (MOST_OCTAVES / 2)) / AXIS_LO_HZ);
const AXIS_TICKS_HZ = [10, 100, 1000, 10000];
/** The spectrum's drawing, in its own units. */
const SPEC = { width: 320, height: 150, left: 10, right: 310, top: 14, base: 122 } as const;
const ENVELOPE_POINTS = 160;
/** The keyboard: the white keys in order, and where each black key stands, on
 *  the boundary after that many white keys. */
const WHITE_KEYS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_KEYS: readonly [key: number, after: number][] = [
  [1, 1],
  [3, 2],
  [6, 4],
  [8, 5],
  [10, 6],
];

type Glide = "off" | "up" | "down";
const GLIDES: Glide[] = ["off", "up", "down"];

/** The engine's bounds, kept as the reader moves a slider. */
function fitted(next: Envelope): Envelope {
  return {
    peak_hz: Math.min(HIGHEST_PEAK_HZ, Math.max(LOWEST_PEAK_HZ, next.peak_hz)),
    octaves: Math.min(MOST_OCTAVES, Math.max(FEWEST_OCTAVES, Math.round(next.octaves))),
  };
}

/** The twelve notes' names, as the reader's language writes them. */
function useNotes(): string[] {
  const { t } = useTranslation();
  return t("experiments.shepard.notes")
    .split(",")
    .map((name) => name.trim());
}

/** Python's `%` on whole numbers. */
const wrap = (a: number, b: number) => ((a % b) + b) % b;

/** The partials as the speaker plays them: each a sine of its own, kept on the
 *  same sine as it climbs (by its octave above the step's note, which a glide
 *  leaves alone), as loud as the square root of its intensity; outside what a
 *  speaker plays, silent. */
function voicesOf(envelope: Envelope, step: number): Voice[] {
  const voices: Voice[] = Array.from({ length: envelope.octaves }, () => ({ hz: LOWEST_PLAYED_HZ, level: 0 }));
  for (const p of partials(envelope, step)) {
    const strand = Math.round(Math.log2(p.hz / C0_HZ) - step / SEMITONES);
    const played = p.hz >= LOWEST_PLAYED_HZ && p.hz <= HIGHEST_PLAYED_HZ;
    voices[wrap(strand, envelope.octaves)] = { hz: p.hz, level: played ? Math.sqrt(p.weight) : 0 };
  }
  return voices;
}

/**
 * The endless scale (`experiments.shepard`): twelve keys, each a Shepard tone.
 * From the browser port (`simulate/shepard.ts`, held to the engine by
 * `simulate.test.ts`): the partials and their weights, closed forms. No route.
 */
export function ShepardPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.shepard as Envelope | undefined) ?? null;
  const [built, setBuilt] = useState<Envelope | null>(null);
  const envelope = built ?? start;
  return (
    <ExhibitFrame
      exhibit="shepard"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shepard.at.keys")}</p>
          <p>{t("experiments.shepard.at.round")}</p>
        </>
      }
      whatHappens={<ShepardModel />}
      computed={<ShepardComputed />}
      sweetSpot={<ShepardTrick />}
    >
      {defaults.isPending || !envelope || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ShepardPlay envelope={envelope} start={start} onChange={(next) => setBuilt(fitted(next))} />
          <ShepardBuild envelope={envelope} onChange={(next) => setBuilt(fitted(next))} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The tone gliding up without end, for the overview. */
export function ShepardPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const envelope = defaults.data?.shepard as Envelope | undefined;
  if (!envelope) return <PreviewPending />;
  return <ShepardPlay envelope={envelope} start={envelope} preview paused={paused} />;
}

/** The twelve keys as one octave of a piano, the one sounding pressed. */
function Keyboard({ lit, onKey }: { lit: number; onKey?: (key: number) => void }) {
  const { t } = useTranslation();
  const notes = useNotes();
  const shape = "absolute top-0 flex items-end justify-center rounded-b-md border border-strong pb-1 text-caption";
  // Without `onKey` (the link preview) the keys are drawn, not buttons: a
  // preview holds no controls, the page's stay on the page.
  const key = (k: number, className: string, style: { left: string; width: string }) =>
    onKey ? (
      <button
        key={k}
        type="button"
        aria-label={t("experiments.shepard.play.key", { note: notes[k] })}
        aria-pressed={lit === k}
        onClick={() => onKey(k)}
        className={`${shape} ${FOCUS_RING} ${className}`}
        style={style}
      >
        <span aria-hidden>{notes[k]}</span>
      </button>
    ) : (
      <span key={k} aria-hidden className={`${shape} ${className}`} style={style}>
        {notes[k]}
      </span>
    );
  return (
    <div
      role="group"
      aria-label={t("experiments.shepard.view_keys")}
      className="relative mx-auto h-28 w-full max-w-md select-none sm:h-36"
    >
      {WHITE_KEYS.map((k, i) =>
        key(k, `bottom-0 text-secondary ${lit === k ? "bg-brand-soft" : "bg-surface enabled:hover:bg-hover"}`, {
          left: `${(i * 100) / 7}%`,
          width: `${100 / 7}%`,
        }),
      )}
      {BLACK_KEYS.map(([k, after]) =>
        key(k, `z-10 h-3/5 text-inverse ${lit === k ? "bg-brand" : "bg-inverse"}`, {
          left: `${(after * 100) / 7 - 4.5}%`,
          width: "9%",
        }),
      )}
    </div>
  );
}

/** Where a frequency stands across the spectrum's drawing. */
const specX = (hz: number) => SPEC.left + ((SPEC.right - SPEC.left) * Math.log2(hz / AXIS_LO_HZ)) / AXIS_OCTAVES;
const specY = (w: number) => SPEC.base - (SPEC.base - SPEC.top) * w;

/** The step's partials as bars over a log-frequency axis, each as tall as its
 *  intensity, under the fixed envelope; a mark at the spectrum's centre. */
function Spectrum({ envelope, step }: { envelope: Envelope; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lo = bottomHz(envelope);
  const hi = topHz(envelope);
  const curve = Array.from({ length: ENVELOPE_POINTS + 1 }, (_, j) => {
    const hz = lo * (hi / lo) ** (j / ENVELOPE_POINTS);
    return `${specX(hz).toFixed(2)},${specY(weight(envelope, hz)).toFixed(2)}`;
  }).join(" ");
  const centre = specX(centreHz(envelope, step));
  return (
    <svg
      viewBox={`0 0 ${SPEC.width} ${SPEC.height}`}
      role="img"
      aria-label={t("experiments.shepard.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={SPEC.left} y1={SPEC.base} x2={SPEC.right} y2={SPEC.base} stroke="currentColor" strokeWidth={1} />
      {AXIS_TICKS_HZ.map((hz) => (
        <g key={hz}>
          <line x1={specX(hz)} y1={SPEC.base} x2={specX(hz)} y2={SPEC.base + 4} stroke="currentColor" />
          <text x={specX(hz)} y={SPEC.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
            {formatNumber(hz, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SPEC.right} y={SPEC.base + 24} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.shepard.spectrum.axis")}
      </text>
      <polyline points={curve} fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" />
      {partials(envelope, step).map((p, k) => (
        <line
          key={k}
          x1={specX(p.hz)}
          y1={SPEC.base}
          x2={specX(p.hz)}
          y2={specY(p.weight)}
          stroke={hue(BAR_HUE)}
          strokeWidth={5}
          strokeLinecap="butt"
        />
      ))}
      <path d={`M ${centre} ${SPEC.base - 1} l -4 -7 h 8 z`} fill={hue(CENTRE_HUE)} />
    </svg>
  );
}

/** The twelve notes round a clock, C at the top, the sounding one lit and a
 *  hand at the step, which turns on with every round. */
function PitchCircle({ step }: { step: number }) {
  const { t } = useTranslation();
  const notes = useNotes();
  const hue = useChartHue();
  const lit = note(step);
  const at = (k: number, r: number): [number, number] => {
    const a = (2 * Math.PI * k) / SEMITONES - Math.PI / 2;
    return [r * Math.cos(a), r * Math.sin(a)];
  };
  const [hx, hy] = at(step, 30);
  return (
    <svg
      viewBox="-62 -62 124 124"
      role="img"
      aria-label={t("experiments.shepard.view_circle", { note: notes[lit] })}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <circle r={40} fill="none" stroke="currentColor" strokeWidth={0.8} strokeDasharray="2 3" />
      {notes.map((name, k) => {
        const [x, y] = at(k, 40);
        const [lx, ly] = at(k, 52);
        return (
          <g key={k}>
            <circle
              cx={x}
              cy={y}
              r={k === lit ? 6 : 3.5}
              fill={k === lit ? hue(BAR_HUE) : "currentColor"}
              fillOpacity={k === lit ? 1 : 0.5}
            />
            <text
              x={lx}
              y={ly + 3}
              fontSize={k === lit ? 9 : 7}
              textAnchor="middle"
              className={k === lit ? "fill-current font-semibold text-primary" : "fill-current"}
            >
              {name}
            </text>
          </g>
        );
      })}
      <line x1={0} y1={0} x2={hx} y2={hy} stroke={hue(BAR_HUE)} strokeWidth={2} strokeLinecap="round" />
      <circle r={2.5} className="fill-current" />
    </svg>
  );
}

function ShepardPlay({
  envelope,
  start,
  onChange,
  preview = false,
  paused = false,
}: { envelope: Envelope; start: Envelope; onChange?: (next: Envelope) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const notes = useNotes();
  const [step, setStep] = useState(0);
  const [glide, setGlide] = useState<Glide>("off");
  const [last, setLast] = useState<{ from: number; to: number } | null>(null);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const held = useHeld();
  const gliding = preview ? !paused : glide !== "off";
  const sign = preview || glide === "up" ? 1 : -1;
  useFrameLoop(gliding, (dt) => setStep((s) => s + sign * GLIDE_SEMITONES_S * dt));

  /** A step to `to`, from where the tone stands now, as the ear takes it. */
  const go = (to: number) => {
    const from = Math.floor(step + 0.5);
    setGlide("off");
    setStep(to);
    setLast({ from, to });
  };

  // A check case's "Set it up": the case's envelope, the tone on its key.
  useCheckSetting("shepard", (setting) => {
    if (preview) return false;
    onChange?.({
      peak_hz: settingNumber(setting, "peak_hz", start.peak_hz),
      octaves: settingNumber(setting, "octaves", start.octaves),
    });
    setGlide("off");
    setStep(settingNumber(setting, "step", 0));
    setLast(null);
    return true;
  });

  const shown = useMemo(() => figures(envelope, step), [envelope, step]);
  const tones = useGlidingTones(soundOn && !preview, voicesOf(envelope, step), volume / 100, envelope.octaves);
  // Once round, up or down, and the answer is plain: the keys came back.
  const answered = { shown: held.shown || Math.abs(step) >= SEMITONES, show: held.show };

  const views = (
    <div className="view-group space-y-4">
      <Keyboard lit={shown.note} onKey={preview ? undefined : (k) => go(nearestStep(step, k))} />
      <div className="mx-auto grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Spectrum envelope={envelope} step={step} />
        </div>
        <div className="mx-auto w-full max-w-[14rem] sm:max-w-none">
          <PitchCircle step={step} />
        </div>
      </div>
    </div>
  );
  if (preview) return views;

  const status = gliding
    ? t(`experiments.shepard.play.status.gliding_${glide}`)
    : last
      ? t(`experiments.shepard.play.status.${direction(last.from, last.to)}`, { note: notes[note(last.to)] })
      : t("experiments.shepard.play.status.start");
  const climbed = Math.round(step);

  return (
    <WidgetCard title={t("experiments.shepard.play.title")} hint={t("experiments.shepard.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {views}
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shepard.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ButtonGroup aria-label={t("experiments.shepard.play.steps")} variant="gapped">
            <Button variant="secondary" size="sm" onClick={() => go(Math.floor(step + 0.5) - 1)}>
              <ChevronDown className="size-4" aria-hidden />
              {t("experiments.shepard.play.down")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => go(Math.floor(step + 0.5) + 1)}>
              <ChevronUp className="size-4" aria-hidden />
              {t("experiments.shepard.play.up")}
            </Button>
          </ButtonGroup>
          <ToggleGroup
            label={t("experiments.shepard.play.glide")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={glide}
            onChange={(v: Glide) => {
              setGlide(v);
              setLast(null);
            }}
            options={GLIDES.map((v) => ({ value: v, label: t(`experiments.shepard.play.glide_${v}`) }))}
          />
          <p className="text-caption text-muted">
            {t("experiments.shepard.play.glide_hint", { seconds: formatNumber(OCTAVE_S, 0, locale) })}
          </p>
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.shepard.play.sound_hint", {
              low: formatNumber(LOWEST_PLAYED_HZ, 0, locale),
              high: formatNumber(HIGHEST_PLAYED_HZ, 0, locale),
            })}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.shepard.play.volume")}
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
              { key: "climbed", label: t("experiments.shepard.play.climbed"), value: climbed, digits: 0 },
              {
                key: "centre",
                label: t("experiments.shepard.play.centre"),
                value: shown.centre_hz,
                digits: 1,
                unit: "Hz",
              },
              {
                key: "loudest",
                label: t("experiments.shepard.play.loudest"),
                value: shown.loudest_hz,
                digits: 1,
                unit: "Hz",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={answered}>
        <p className="text-sm font-medium text-primary">
          {t("experiments.shepard.play.verdict", {
            wobble: formatNumber(shown.wobble_cents, 1, locale),
            peak: formatNumber(envelope.peak_hz, 0, locale),
          })}
        </p>
        {Math.abs(climbed) >= SEMITONES && (
          <p className="text-sm text-secondary">
            {t(climbed > 0 ? "experiments.shepard.play.climbed_up" : "experiments.shepard.play.climbed_down", {
              steps: Math.abs(climbed),
              note: notes[shown.note],
            })}
          </p>
        )}
        <Figures
          tiles={[
            {
              key: "wobble",
              label: t("experiments.shepard.play.wobble"),
              value: shown.wobble_cents,
              digits: 1,
              unit: "Cent",
            },
            { key: "loudness", label: t("experiments.shepard.play.loudness"), value: shown.loudness, digits: 1 },
          ]}
        />
      </HeldAnswer>
    </WidgetCard>
  );
}
