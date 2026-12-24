import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, LOWEST_PLAYED_HZ, useGlidingTones, type Voice } from "./doppler-sound";
import { CHECKS } from "./checks/siren";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHORD,
  NARROWEST_HOLE,
  SEEBECK_SHIFT,
  WIDEST_HOLE,
  WIDEST_NOZZLE,
  chord,
  figures,
  lines,
  note,
  type Disc,
  type Line,
} from "./simulate/siren";
import {
  SirenBuild,
  SirenComputed,
  SirenModel,
  type SirenStart,
  SirenTrick,
  seebeckHoles,
  withShift,
} from "./siren-sections";
import { type Blown, DiscView, SpectrumView, blownRings, chordDisc } from "./siren-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing turns this many times slower than the disc: at 11 turns a
 *  second a hole would pass in a frame, and the eye sees a blur. */
const SLOW = 40;
/** The speed slider, in turns a minute: Seebeck's 6 to 12 turns a second and
 *  well past them, on a grid of ten that holds every check case's speed. */
const LEAST_RPM = 60;
const MOST_RPM = 2400;
const RPM_STEP = 10;
/** The answer comes out once the chord has sounded at two speeds this far apart. */
const APART = 1.5;
/** The lines the speaker plays of a ring: its first eight harmonics, Seebeck's
 *  sixteen half-lines; beyond them the puffs' lines are faint. */
const PLAYED_HARMONICS = 8;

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
      checks={CHECKS}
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
