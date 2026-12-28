import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { MusicboxRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/musicbox";
import { ExhibitFrame } from "./exhibit-frame";
import { MusicboxComputed, MusicboxModel, MusicboxTrick } from "./musicbox-sections";
import { useMusicBox, type Pluck } from "./musicbox-sound";
import { DrumView, PinGrid } from "./musicbox-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  comb,
  figures,
  NOTES,
  REST_S,
  STEPS,
  TUNES,
  TURN_S,
  type Box,
  type Comb,
  type MusicBoxFigures,
  type Tune,
} from "./simulate/musicbox";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drum begins half a place before its first row of pins. */
const BEGUN = -0.5 / STEPS;

/** The box as set, and the pins on its drum. */
interface Setup {
  box: Box;
  pins: readonly number[];
}

const setupOf = ({ turn_s, rest_s, spare, tune }: MusicboxRequest): Setup => ({
  box: { turn_s, rest_s, spare },
  pins: TUNES[tune],
});

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** Which of the page's tunes stands on the drum, if it is one of them. */
const tuneOn = (pins: readonly number[]) =>
  (Object.keys(TUNES) as Tune[]).find((tune) => TUNES[tune].join() === pins.join());

/**
 * The pins that are music (`experiments.musicbox`): a drum with 128 places for pins over a comb of eight notes, from the browser
 * port (`simulate/musicbox.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MusicboxPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const asked = defaults.data?.musicbox as MusicboxRequest | undefined;
  const start = useMemo(() => (asked ? setupOf(asked) : null), [asked]);
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="musicbox"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.musicbox.at.drum")}</p>
          <p>{t("experiments.musicbox.at.you")}</p>
        </>
      }
      whatHappens={<MusicboxModel />}
      computed={<MusicboxComputed />}
      sweetSpot={<MusicboxTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MusicboxPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The drum turning over its comb, for the overview. */
export function MusicboxPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const asked = defaults.data?.musicbox as MusicboxRequest | undefined;
  const start = useMemo(() => (asked ? setupOf(asked) : null), [asked]);
  return start ? <MusicboxPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What sounds in each of the drum's places, and how long until the same tooth is plucked again. */
function plucksOf({ box, pins }: Setup, made: Comb, tones: readonly number[]): Pluck[][] {
  const places: Pluck[][] = Array.from({ length: STEPS }, () => []);
  pins.forEach((pin, n) => {
    const step = Math.floor(pin / NOTES);
    const again = pins
      .filter((other, k) => other % NOTES === pin % NOTES && made.plucks[k] === made.plucks[n])
      .map((other) => (Math.floor(other / NOTES) - step + STEPS) % STEPS || STEPS);
    places[step].push({ hz: tones[pin % NOTES], until_s: (Math.min(...again) * box.turn_s) / STEPS });
  });
  return places;
}

/** The tune, the drum's speed, the teeth's rest and the spare teeth. */
function MusicboxSettings({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.musicbox.play.${key}`);
  const { box, pins } = setup;
  const onBox = (change: Partial<Box>) => onSetup({ box: { ...box, ...change }, pins });
  return (
    <>
      <SliderField
        label={p("turn")}
        unit="s"
        value={box.turn_s}
        min={TURN_S[0]}
        max={TURN_S[1]}
        step={0.5}
        digits={1}
        marks={[15]}
        hint={p("turn_hint")}
        onChange={(v) => onBox({ turn_s: clamp(v, TURN_S) })}
      />
      <SliderField
        label={p("rest")}
        unit="s"
        value={box.rest_s}
        min={REST_S[0]}
        max={REST_S[1]}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("rest_hint")}
        onChange={(v) => onBox({ rest_s: clamp(v, REST_S) })}
      />
      <Switch
        label={p("spare")}
        description={p("spare_hint")}
        checked={box.spare}
        onCheckedChange={(spare: boolean) => onBox({ spare })}
      />
    </>
  );
}

const statusOf = ({ pins, caught, spare }: MusicBoxFigures) =>
  pins === 0 ? "empty" : caught > 0 ? "caught" : spare > 0 ? "spare" : "clean";

/** What the drum and its comb do, in words and in numbers. */
function MusicboxReadout({ shown }: { shown: MusicBoxFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.musicbox.play.${key}`, o);
  const numbers = { caught: String(shown.caught), pins: String(shown.pins), spare: String(shown.spare) };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusOf(shown)}`, numbers)}
      </p>
      <Figures
        tiles={[
          { key: "pins", label: p("pins"), value: shown.pins, digits: 0, note: p("pins_note") },
          { key: "teeth", label: p("teeth"), value: shown.teeth, digits: 0, note: p("teeth_note") },
          { key: "step", label: p("step"), value: shown.step_s, digits: 2, unit: "s", note: p("step_note") },
          {
            key: "soonest",
            label: p("soonest"),
            value: shown.soonest_s,
            digits: 2,
            unit: "s",
            note: p("soonest_note"),
          },
          { key: "fly", label: p("fly"), value: shown.fly_rpm, digits: 0, unit: "1/min", note: p("fly_note") },
        ]}
      />
    </>
  );
}

function MusicboxPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** The drum's turns so far, a running number: another speed goes on from the same place. */
  const [turns, setTurns] = useState(BEGUN);
  const [sound, setSound] = useState(false);
  const { box, pins } = setup;
  const made = useMemo(() => comb(box, pins), [box, pins]);
  const shown = useMemo(() => figures(box, pins), [box, pins]);
  const plucks = useMemo(() => plucksOf(setup, made, shown.tones_hz), [setup, made, shown]);
  const { available } = useMusicBox(sound, running, turns * STEPS, shown.step_s, box.rest_s, plucks);

  useFrameLoop(running, (dt) => setTurns((now) => now + dt / box.turn_s));

  const onPin = useCallback(
    (pin: number) =>
      onSetup?.({
        box,
        pins: pins.includes(pin) ? pins.filter((other) => other !== pin) : [...pins, pin].sort((a, b) => a - b),
      }),
    [box, pins, onSetup],
  );

  /** Another tune plays from its beginning. */
  const play = (next: Setup) => {
    onSetup?.(next);
    setTurns(BEGUN);
  };

  // A check case's "Set it up": its drum, from the beginning.
  useCheckSetting("musicbox", (setting) => {
    if (preview || !onSetup) return false;
    const tune = String(setting.tune);
    play({
      box: {
        turn_s: settingNumber(setting, "turn_s", box.turn_s),
        rest_s: settingNumber(setting, "rest_s", box.rest_s),
        spare: setting.spare !== "no",
      },
      pins: Object.hasOwn(TUNES, tune) ? TUNES[tune as Tune] : pins,
    });
    if (startsRunning()) setRunning(true);
    return true;
  });

  const drum = <DrumView box={box} pins={pins} made={made} lengths={shown.lengths_mm} turns={turns} begun={BEGUN} />;
  if (preview || !onSetup) return drum;

  const p = (key: string) => t(`experiments.musicbox.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={turns > BEGUN} onRunningChange={setRunning} />
          <RestartButton onClick={() => setTurns(BEGUN)} />
          <IconAction icon={Eraser} label={p("clear")} variant="secondary" onClick={() => onSetup({ box, pins: [] })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="mx-auto w-full space-y-2">
            {drum}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToggleGroup
            label={p("tune")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={tuneOn(pins) ?? ""}
            onChange={(tune: string) => play({ box, pins: TUNES[tune as Tune] })}
            options={Object.keys(TUNES).map((value) => ({ value, label: p(`tunes.${value}`) }))}
          />
          <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
          <figure className="space-y-2">
            <PinGrid pins={pins} made={made} now={turns >= 0 ? Math.floor((turns % 1) * STEPS) : null} onPin={onPin} />
            <figcaption className="text-center text-caption text-muted">{p("grid_caption")}</figcaption>
          </figure>
          <MusicboxReadout shown={shown} />
          <MusicboxSettings setup={setup} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
