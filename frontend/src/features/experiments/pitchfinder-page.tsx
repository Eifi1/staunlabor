import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PitchfinderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pitchfinder";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { PitchfinderComputed, PitchfinderModel, PitchfinderTrick } from "./pitchfinder-sections";
import { MatchChart, signed, TunerView, useNoteName } from "./pitchfinder-views";
import { useRunning } from "./play";
import { IconAction, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CENTS,
  ENOUGH_PCT,
  figures,
  HISS_PCT,
  matchCurve,
  SHIFT_MS,
  snippet,
  SOUNDS,
  type Figures as TunerFigures,
  type Setup,
  type Sound,
} from "./simulate/pitchfinder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A guitar's open strings as piano keys: E2 A2 D3 G3 B3 E4. */
const STRINGS = [20, 25, 30, 35, 39, 44] as const;
const KINDS = ["pure", "full", "octave", "missing"] as const;
/** As many voices as the longest sound has partials, so nothing is built anew when the sound changes. */
const VOICES = SOUNDS.full.length;
/** The preview, s: the copy slides into place, then stays; it begins in place, so a paused card shows the fit. */
const PREVIEW = { slide: 4, stay: 3 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isSound = (value: unknown): value is Sound => KINDS.some((kind) => kind === value);

/** The string a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    ...current,
    key: settingNumber(setting, "key", current.key),
    cents: settingNumber(setting, "cents", current.cents),
    sound: isSound(setting.sound) ? setting.sound : current.sound,
    hiss_pct: settingNumber(setting, "hiss_pct", current.hiss_pct),
    enough_pct: settingNumber(setting, "enough_pct", current.enough_pct),
    // The hiss the case was worked out with.
    seed: 1,
  };
}

/**
 * Which note was that (`experiments.pitchfinder`): a snippet of sound shifted
 * against itself until it fits, and the note a tuner reads off the shift, from
 * the browser port (`simulate/pitchfinder.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PitchfinderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pitchfinder as PitchfinderRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="pitchfinder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pitchfinder.at.numbers")}</p>
          <p>{t("experiments.pitchfinder.at.shift")}</p>
        </>
      }
      whatHappens={<PitchfinderModel />}
      computed={<PitchfinderComputed />}
      sweetSpot={<PitchfinderTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PitchfinderPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The copy sliding over the sound until it fits, again and again, for the overview. */
export function PitchfinderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pitchfinder as PitchfinderRequest | undefined;
  return start ? <SlidingCopy setup={start} preview paused={paused} /> : <PreviewPending />;
}

function SlidingCopy({ setup, preview, paused }: { setup: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState<number>(PREVIEW.slide);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const samples = useMemo(() => snippet(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);
  const share = Math.min(1, (clock % (PREVIEW.slide + PREVIEW.stay)) / PREVIEW.slide);
  return <TunerView samples={samples} shiftMs={share * shown.found_ms} shown={shown} told={share === 1} />;
}

/** What the tuner says, and whether it is right. */
function useStatus(setup: Setup, shown: TunerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = useNoteName();
  return t(`experiments.pitchfinder.play.status.${shown.verdict}`, {
    note: name(shown.key),
    played: name(setup.key),
    cents: signed(shown.cents, locale),
    truth: signed(setup.cents, locale),
    ms: formatNumber(shown.found_ms, 2, locale),
    match: formatNumber(100 * shown.found_match, 0, locale),
    periods: formatNumber(shown.periods, 0, locale),
  });
}

/** Which string is plucked, how it sounds, and the switch to hear it, silent until asked. */
function StringChoices({ setup, onSetup, trueHz }: { setup: Setup; onSetup: (next: Setup) => void; trueHz: number }) {
  const { t } = useTranslation();
  const name = useNoteName();
  const [on, setOn] = useState(false);
  const p = (key: string) => t(`experiments.pitchfinder.play.${key}`);
  const voices = useMemo<Voice[]>(() => {
    const strengths: readonly number[] = SOUNDS[setup.sound];
    return Array.from({ length: VOICES }, (_, i) => ({ hz: (i + 1) * trueHz, level: strengths[i] ?? 0 }));
  }, [setup.sound, trueHz]);
  const { available } = useSlidingTones(on, voices);
  return (
    <>
      <ToggleGroup
        label={p("string")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.key)}
        onChange={(key: string) => onSetup({ ...setup, key: Number(key) })}
        options={STRINGS.map((key) => ({ value: String(key), label: name(key) }))}
      />
      <ToggleGroup<Sound>
        label={p("sound")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.sound}
        onChange={(sound) => onSetup({ ...setup, sound })}
        options={KINDS.map((value) => ({ value, label: p(`sound_${value}`) }))}
      />
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
    </>
  );
}

/** The reader's shift first, then what makes the tuner's work hard, what it says, and the figures. */
function TunerControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: TunerFigures;
}) {
  const { t } = useTranslation();
  const status = useStatus(setup, shown);
  const p = (key: string) => t(`experiments.pitchfinder.play.${key}`);
  return (
    <>
      <SliderField
        label={p("shift")}
        unit="ms"
        value={setup.shift_ms}
        min={SHIFT_MS[0]}
        max={SHIFT_MS[1]}
        step={0.05}
        digits={2}
        onChange={(v) => onSetup({ ...setup, shift_ms: clamp(v, SHIFT_MS) })}
      />
      <SliderField
        label={p("cents")}
        unit="cent"
        value={setup.cents}
        min={CENTS[0]}
        max={CENTS[1]}
        step={1}
        digits={0}
        hint={p("cents_hint")}
        onChange={(v) => onSetup({ ...setup, cents: clamp(v, CENTS) })}
      />
      <SliderField
        label={p("hiss")}
        unit="%"
        value={setup.hiss_pct}
        min={HISS_PCT[0]}
        max={HISS_PCT[1]}
        step={1}
        digits={0}
        hint={p("hiss_hint")}
        onChange={(v) => onSetup({ ...setup, hiss_pct: clamp(v, HISS_PCT) })}
      />
      <SliderField
        label={p("enough")}
        unit="%"
        value={setup.enough_pct}
        min={ENOUGH_PCT[0]}
        max={ENOUGH_PCT[1]}
        step={1}
        digits={0}
        hint={p("enough_hint")}
        onChange={(v) => onSetup({ ...setup, enough_pct: clamp(v, ENOUGH_PCT) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "hand", label: p("hand_match"), value: 100 * shown.hand_match, digits: 0, unit: "%" },
          { key: "hand_hz", label: p("hand_hz"), value: shown.hand_hz || null, digits: 1, unit: "Hz" },
          { key: "found", label: p("found_hz"), value: shown.found_hz, digits: 1, unit: "Hz" },
          { key: "whole", label: p("whole"), value: shown.whole_cents, digits: 1, unit: "cent" },
        ]}
      />
    </>
  );
}

function PitchfinderPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pitchfinder.play.${key}`);
  const shown = useMemo(() => figures(setup), [setup]);
  const { key, cents, sound, hiss_pct, seed } = setup;
  // The snippet does not hang on the reader's shift: it is made once per string and hiss, not once per step of the slider.
  const samples = useMemo(
    () => snippet({ key, cents, sound, hiss_pct, seed, enough_pct: ENOUGH_PCT[1], shift_ms: 0 }),
    [key, cents, sound, hiss_pct, seed],
  );
  const curve = useMemo(() => matchCurve(samples), [samples]);

  // A check case's "Set it up": its string, its sound, its hiss and what is good enough; the copy goes where the tuner puts it.
  useCheckSetting("pitchfinder", (setting) => {
    const next = setupFrom(setup, setting);
    onSetup({ ...next, shift_ms: clamp(figures(next).found_ms, SHIFT_MS) });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onSetup({ ...setup, shift_ms: clamp(shown.found_ms, SHIFT_MS) })}>
            {p("snap")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={p("fresh")}
            variant="secondary"
            disabled={setup.hiss_pct === 0}
            onClick={() => onSetup({ ...setup, seed: setup.seed + 1 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <StringChoices setup={setup} onSetup={onSetup} trueHz={shown.true_hz} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TunerView samples={samples} shiftMs={setup.shift_ms} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <MatchChart curve={curve} setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("match_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TunerControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
