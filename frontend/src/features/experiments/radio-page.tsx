import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { RadioRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/radio";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RadioComputed, RadioModel, RadioTrick } from "./radio-sections";
import { EnvelopeChart, NearChart, SceneView } from "./radio-views";
import {
  DIAL_KHZ,
  figures,
  NOTES_HZ,
  OVERTONE,
  QUALITY,
  STATIONS_KHZ,
  type RadioFigures,
  type Setup,
} from "./simulate/radio";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.radio.play.status",
  widest: {
    none: { dial: "0'000", first: "0'000", share: "0.0" },
    two: { share: "000" },
    one: { first: "0'000", share: "000" },
  },
};

/** How fast the knob turns by itself, kHz a second: between the stations, and where one begins to swing (from this
 *  share of its full swing on it is at the slow pace). */
const TURN = { fast: 60, slow: 20, from: 0.1 } as const;
/** The preview turns from below the two neighbours to just past them. */
const PREVIEW = { from: 860, to: 1010 } as const;
/** Every station's two tones, and how loud the upper one is played against the lower. */
const PITCHES = NOTES_HZ.flatMap((hz) => [hz, OVERTONE * hz]);
const OVERTONE_LEVEL = 0.5;
/** One station's two tones share the sound's full level. */
const TOGETHER = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    dial_khz: settingNumber(setting, "dial_khz", current.dial_khz),
    quality: settingNumber(setting, "quality", current.quality),
  };
}

/** The knob `dt` seconds later, from the dial's end back to its start. */
function turned(setup: Setup, shown: RadioFigures, dt: number): Setup {
  const pace = TURN.slow + (TURN.fast - TURN.slow) * (1 - Math.min(1, shown.first_share / TURN.from));
  const next = setup.dial_khz + pace * dt;
  return { ...setup, dial_khz: next > DIAL_KHZ[1] ? DIAL_KHZ[0] : next };
}

/** The knob on the next station up the dial, after the last on the first. */
function onNext(setup: Setup): Setup {
  const next = STATIONS_KHZ.find((khz) => khz > setup.dial_khz + 0.5) ?? STATIONS_KHZ[0];
  return { ...setup, dial_khz: next };
}

/**
 * The radio's knob (`experiments.radio`): five stations at the aerial, a circuit that swings with the one the
 * knob is turned to, what the diode makes of it and its sound, from the browser port (`simulate/radio.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RadioPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.radio as RadioRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="radio"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.radio.at.waves")}</p>
          <p>{t("experiments.radio.at.circuit")}</p>
          <p>{t("experiments.radio.at.page")}</p>
        </>
      }
      whatHappens={<RadioModel />}
      computed={<RadioComputed />}
      sweetSpot={<RadioTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RadioPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The knob turning over the two neighbours, again and again, for the overview. */
export function RadioPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.radio as RadioRequest | undefined;
  return start ? <PreviewPlay start={{ ...start, dial_khz: PREVIEW.from }} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [setup, setSetup] = useState(start);
  const shown = figures(setup);
  useFrameLoop(running, (dt) => {
    const next = turned(setup, shown, dt);
    setSetup(next.dial_khz > PREVIEW.to ? start : next);
  });
  return <SceneView setup={setup} shown={shown} />;
}

/** What the knob has found: no station, one, or two at once. */
function useStatus(setup: Setup, shown: RadioFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const khz = (station: number) => formatNumber(STATIONS_KHZ[station], 0, locale);
  const percent = (part: number) => formatSig(100 * part, locale, 2);
  return t(`experiments.radio.play.status.${shown.heard}`, {
    dial: formatNumber(setup.dial_khz, 0, locale),
    first: khz(shown.first),
    second: khz(shown.second),
    share: percent(shown.first_share),
    other: percent(shown.second_share),
  });
}

/** The sound of the five stations, each as loud as its swing in the circuit. */
function RadioSound({ shown }: { shown: RadioFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const levels = useMemo(() => shown.tones.flatMap(([low, high]) => [low, OVERTONE_LEVEL * high]), [shown]);
  const { available } = useTones(on, PITCHES, levels, TOGETHER);
  return (
    <SoundSwitch checked={on} onChange={setOn} available={available} hint={t("experiments.radio.play.sound_hint")} />
  );
}

function RadioSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.radio.play.${key}`);
  return (
    <>
      <SliderField
        label={p("dial")}
        unit="kHz"
        value={setup.dial_khz}
        min={DIAL_KHZ[0]}
        max={DIAL_KHZ[1]}
        step={1}
        digits={1}
        marks={STATIONS_KHZ}
        hint={p("dial_hint")}
        onChange={(v) => onSetup({ ...setup, dial_khz: clamp(v, ...DIAL_KHZ) })}
      />
      <SliderField
        label={p("quality")}
        unit=""
        value={setup.quality}
        min={QUALITY[0]}
        max={QUALITY[1]}
        step={1}
        digits={0}
        log
        marks={[30, 100, 300]}
        hint={p("quality_hint")}
        onChange={(v) => onSetup({ ...setup, quality: clamp(v, ...QUALITY) })}
      />
    </>
  );
}

function RadioTiles({ shown }: { shown: RadioFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.radio.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string, note?: string) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit: unit || undefined,
    note,
  });
  return (
    <Figures
      tiles={[
        tile("first", 100 * shown.first_share, 0, "%"),
        tile("beside", 100 * shown.beside, 0, "%", p("beside_note")),
        tile("treble", 100 * shown.treble_share, 0, "%", p("treble_note")),
        tile("width", shown.bandwidth_khz, 1, "kHz"),
        tile("capacitor", shown.capacitor_pf, 0, "pF"),
        tile("losses", shown.resistance_kohm, 0, "kΩ"),
        tile("ring", shown.ring_us, 0, "µs"),
        tile("swings", shown.ring_swings, 0, ""),
      ]}
    />
  );
}

/** The three drawings: the radio and its dial, the dial close up, and the swing at the diode. */
function RadioViews({ setup, shown }: { setup: Setup; shown: RadioFigures }) {
  const { t } = useTranslation();
  const caption = "text-center text-caption text-muted";
  return (
    <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
      <figure className="space-y-2">
        <SceneView setup={setup} shown={shown} />
        <figcaption className={caption}>{t("experiments.radio.play.caption")}</figcaption>
      </figure>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <NearChart
          dial={setup.dial_khz}
          qualities={[setup.quality]}
          label={t("experiments.radio.view_near")}
          edges={shown}
        />
        <figcaption className={caption}>{t("experiments.radio.near.caption")}</figcaption>
      </figure>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <EnvelopeChart setup={setup} shown={shown} />
        <figcaption className={caption}>{t("experiments.radio.envelope.caption")}</figcaption>
      </figure>
    </div>
  );
}

function RadioPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => setSetup(turned(setup, shown, dt)));

  /** Any change by hand stops the knob that turns by itself. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };
  /** A reader who asked for reduced motion gets the next station at once instead of the turning. */
  const run = (go: boolean) => (go && !startsRunning() ? setSetup(onNext(setup)) : setRunning(go));

  // A check case's "Set it up": its place of the knob and its circuit.
  useCheckSetting("radio", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.radio.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <Button size="sm" variant="secondary" onClick={() => change(onNext(setup))}>
            {p("next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <RadioSound shown={shown} />
        </div>
        <RadioViews setup={setup} shown={shown} />
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <RadioSliders setup={setup} onSetup={change} />
          <RadioTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
