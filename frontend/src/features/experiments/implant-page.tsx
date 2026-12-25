import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { ImplantRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/implant";
import { ExhibitFrame } from "./exhibit-frame";
import { lengthOf, SOUNDS, type Sound } from "./implant-rounds";
import { ImplantComputed, ImplantModel, ImplantTrick } from "./implant-sections";
import { HEARD, useImplantSound, type Heard } from "./implant-sound";
import { ChannelsView, LevelsView } from "./implant-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHANGES,
  CHANNELS,
  figures,
  NOTE_HZ,
  VOICE_HZ,
  type ImplantFigures,
  type Setup as Numbers,
} from "./simulate/implant";
import { VOWELS } from "./simulate/vowels";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets of the model: what goes in, and the engine's numbers. */
type Setup = Numbers & { sound: Sound };

/** The button's two numbers of channels: the page's start, and those of the title. */
const FEW = 4;
const MANY = 20;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's setup. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    sound: SOUNDS.find((sound) => sound === setting.sound) ?? current.sound,
    channels: settingNumber(setting, "channels", current.channels),
    note_hz: settingNumber(setting, "note_hz", current.note_hz),
    voice_hz: settingNumber(setting, "voice_hz", current.voice_hz),
  };
}

/**
 * Hearing with 20 wires (`experiments.implant`): a tune and five vowels through a cochlear implant's channels, what is left
 * of each, and how it sounds. From the browser port (`simulate/implant.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults. Nothing sounds until the reader asks, and nothing is stored or sent.
 */
export function ImplantPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.implant as ImplantRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="implant"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.implant.at.wires")}</p>
          <p>{t("experiments.implant.at.try")}</p>
        </>
      }
      whatHappens={<ImplantModel />}
      computed={<ImplantComputed />}
      sweetSpot={<ImplantTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ImplantPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tune through 20 channels with its moving mark, silent, for the overview. */
export function ImplantPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.implant as ImplantRequest | undefined;
  return start ? <ImplantPlay start={{ ...start, channels: MANY }} preview paused={paused} /> : <PreviewPending />;
}

interface Controls {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** What goes in, and what one hears of it. */
function SoundChoices({ setup, onSetup, heard, onHeard }: Controls & { heard: Heard; onHeard: (next: Heard) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.implant.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("sound")}
        labelPlacement="above"
        size="sm"
        value={setup.sound}
        onChange={(sound: Sound) => onSetup({ ...setup, sound })}
        options={SOUNDS.map((value) => ({ value, label: p(`sounds.${value}`) }))}
      />
      <ToggleGroup
        label={p("heard")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={heard}
        onChange={onHeard}
        options={HEARD.map((value) => ({ value, label: p(`heards.${value}`) }))}
      />
    </>
  );
}

/** The number of channels, and the pitch of what goes in. */
function ImplantSliders({ setup, onSetup }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.implant.play.${key}`);
  return (
    <>
      <SliderField
        label={p("channels")}
        unit=""
        value={setup.channels}
        min={CHANNELS[0]}
        max={CHANNELS[1]}
        step={1}
        digits={0}
        marks={[FEW, MANY]}
        hint={p("channels_hint")}
        onChange={(v) => onSetup({ ...setup, channels: Math.round(clamp(v, CHANNELS)) })}
      />
      {setup.sound === "tune" ? (
        <SliderField
          key="note"
          label={p("note_hz")}
          unit="Hz"
          value={setup.note_hz}
          min={NOTE_HZ[0]}
          max={NOTE_HZ[1]}
          step={1}
          digits={0}
          log
          hint={p("note_hz_hint")}
          onChange={(v) => onSetup({ ...setup, note_hz: Math.round(clamp(v, NOTE_HZ)) })}
        />
      ) : (
        <SliderField
          key="voice"
          label={p("voice_hz")}
          unit="Hz"
          value={setup.voice_hz}
          min={VOICE_HZ[0]}
          max={VOICE_HZ[1]}
          step={1}
          digits={0}
          log
          hint={p("voice_hz_hint")}
          onChange={(v) => onSetup({ ...setup, voice_hz: Math.round(clamp(v, VOICE_HZ)) })}
        />
      )}
    </>
  );
}

/** What is left of the tune and of the vowels, how far the notes are off, and how long a band is in the ear. */
function ImplantTiles({ shown }: { shown: ImplantFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.implant.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "vowels",
          label: p("vowels_tile", { of: String(VOWELS.length) }),
          value: shown.right,
          digits: 0,
          unit: "",
        },
        {
          key: "changes",
          label: p("changes_tile", { of: String(CHANGES) }),
          value: shown.changes_kept,
          digits: 0,
          unit: "",
        },
        { key: "off", label: p("off_tile"), value: shown.off_semitones, digits: 1, unit: "" },
        { key: "wide", label: p("wide_tile"), value: shown.wide_mm, digits: 1, unit: "mm" },
      ]}
    />
  );
}

/** The status line's key: what this number of channels leaves of the sound that goes in. */
function statusOf(setup: Setup, shown: ImplantFigures): string {
  if (setup.sound === "tune") {
    if (shown.changes_kept === 0) return "tune_none";
    return shown.changes_kept === CHANGES ? "tune_all" : "tune_some";
  }
  if (setup.channels === 1) return "vowels_one";
  return shown.right === VOWELS.length ? "vowels_all" : "vowels_some";
}

/** Where the round stands, s: for the drawings as a state, for the sound, which reads it as it starts, as a ref. */
function useRound(running: boolean, length: number) {
  const [clock, setClock] = useState(0);
  const clockS = useRef(0);
  const step = useCallback(
    (dt: number) => {
      clockS.current = (clockS.current + dt) % length;
      setClock(clockS.current);
    },
    [length],
  );
  useFrameLoop(running, step);
  // The vowels' round is shorter than the tune's: the mark stays inside it, paused too.
  return { clock: clock % length, clockS };
}

function ImplantPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [heard, setHeard] = useState<Heard>("tones");
  const [soundOn, setSoundOn] = useState(false);
  const { sound, channels, note_hz, voice_hz } = setup;
  const shown = useMemo(() => figures({ channels, note_hz, voice_hz }), [channels, note_hz, voice_hz]);
  const { clock, clockS } = useRound(running, lengthOf(sound));
  const audio = useImplantSound(soundOn && !preview, running, { sound, heard, shown, voiceHz: voice_hz }, clockS);

  useCheckSetting("implant", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = { sound, shown, voiceHz: voice_hz, clock };
  if (preview) return <ChannelsView {...scene} />;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.implant.play.${key}`, o);
  const other = channels === MANY ? FEW : MANY;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button variant="secondary" size="sm" onClick={() => setSetup({ ...setup, channels: other })}>
            {p("take", { channels: String(other) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SoundChoices setup={setup} onSetup={setSetup} heard={heard} onHeard={setHeard} />
          <SoundSwitch
            checked={soundOn}
            onChange={(on) => {
              setSoundOn(on);
              if (on) setRunning(true);
            }}
            available={audio.available}
            hint={p("sound_hint")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <ChannelsView {...scene} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LevelsView {...scene} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.implant.levels_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ImplantSliders setup={setup} onSetup={setSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusOf(setup, shown)}`, {
              kept: String(shown.changes_kept),
              changes: String(CHANGES),
              right: String(shown.right),
            })}
          </p>
          <ImplantTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
