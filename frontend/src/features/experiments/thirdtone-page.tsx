import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThirdtoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/thirdtone";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, FIRST_HZ, LEVEL_DB, SECOND_HZ, type Bend, type Setup, type ThirdFigures } from "./simulate/thirdtone";
import { SIDE } from "./stage";
import { ThirdtoneComputed, ThirdtoneModel, ThirdtoneTrick } from "./thirdtone-sections";
import { GrowthChart, SceneView } from "./thirdtone-views";
import { useExperimentsDefaults } from "./use-experiments";

const BENDS = ["straight", "one_side", "both_sides"] as const;
/** The intervals on buttons: the second flute's frequency against the first's. */
const INTERVALS = { third: 5 / 4, piano: 2 ** (1 / 3), fourth: 4 / 3, fifth: 3 / 2 } as const;
type Interval = keyof typeof INTERVALS;
const INTERVAL_KEYS = ["third", "piano", "fourth", "fifth"] as const;
/** How long the second flute takes to glide up an octave, s. */
const OCTAVE_S = 12;
/** Off by less than this, cents, the third tone counts as a note of the two flutes'. */
const FITS_CENTS = 0.5;
/** How loud the added third tone is played against a flute, so that the reader learns what to listen for. */
const HELP = 0.25;
/** The preview's second flute goes to and fro between these intervals, in so many seconds. */
const PREVIEW = { middle: 1.325, swing: 0.175, loop: 12 } as const;

type Listen = "two" | "helped";

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * The third tone (`experiments.thirdtone`): two flutes play, their sound goes through a straight or a bent line, and the bend
 * makes a tone nobody plays, from the browser port (`simulate/thirdtone.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function ThirdtonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.thirdtone as ThirdtoneRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="thirdtone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.thirdtone.at.flutes")}</p>
          <p>{t("experiments.thirdtone.at.tartini")}</p>
          <p>{t("experiments.thirdtone.at.you")}</p>
        </>
      }
      whatHappens={<ThirdtoneModel />}
      computed={<ThirdtoneComputed />}
      sweetSpot={<ThirdtoneTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ThirdtonePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The second flute gliding to and fro, for the overview. */
export function ThirdtonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.thirdtone as ThirdtoneRequest | undefined;
  return start ? <GlidingFlutes start={start} preview paused={paused} /> : <PreviewPending />;
}

function GlidingFlutes({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const ratio = PREVIEW.middle - PREVIEW.swing * Math.cos((2 * Math.PI * clock) / PREVIEW.loop);
  const setup = { ...start, second_hz: start.first_hz * ratio };
  return <SceneView setup={setup} shown={figures(setup)} />;
}

/** What the reader is told: whether there is a third tone, where, and how loud. */
function useStatus(setup: Setup, shown: ThirdFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) =>
    t(`experiments.thirdtone.play.status.${key}`, {
      hz: formatNumber(shown.third_hz ?? 0, 0, locale),
      apart: formatNumber(shown.difference_hz, 0, locale),
      below: formatNumber(setup.level_db - (shown.third_db ?? 0), 0, locale),
      from: formatNumber(shown.from_db ?? 0, 1, locale),
    });
  const fits = shown.state === "heard" && Math.abs(shown.off_cents ?? FITS_CENTS) < FITS_CENTS;
  return fits ? `${s(shown.state)} ${s("fits")}` : s(shown.state);
}

/** The line the sound goes through, and the second flute's interval on buttons. */
function ThirdtoneChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thirdtone.play.${key}`);
  const now = setup.second_hz / setup.first_hz;
  const interval = INTERVAL_KEYS.find((key) => Math.abs(INTERVALS[key] - now) < 1e-9) ?? "";
  return (
    <>
      <ToggleGroup<Bend>
        label={p("bend")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.bend}
        onChange={(bend) => onSetup({ ...setup, bend })}
        options={BENDS.map((value) => ({ value, label: p(`bend_${value}`) }))}
      />
      <ToggleGroup<Interval | "">
        label={p("interval")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={interval}
        onChange={(key) => {
          if (key) onSetup({ ...setup, second_hz: setup.first_hz * INTERVALS[key] });
        }}
        options={INTERVAL_KEYS.map((value) => ({ value, label: p(`interval_${value}`) }))}
      />
    </>
  );
}

/** The switch, silent until asked, and what one hears: the two flutes' tones alone, or with the third played along. */
function ThirdtoneSound({ setup, shown }: { setup: Setup; shown: ThirdFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [listen, setListen] = useState<Listen>("two");
  const p = (key: string) => t(`experiments.thirdtone.play.${key}`);
  const third = shown.third_hz;
  // Always three voices, so nothing is built anew while a flute glides.
  const voices = useMemo<Voice[]>(
    () => [
      { hz: setup.first_hz, level: 1 },
      { hz: setup.second_hz, level: 1 },
      { hz: third ?? setup.first_hz, level: listen === "helped" && third !== null ? HELP : 0 },
    ],
    [setup.first_hz, setup.second_hz, third, listen],
  );
  const { available } = useSlidingTones(on, voices);
  return (
    <>
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      <ToggleGroup<Listen>
        label={p("listen")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={listen}
        onChange={setListen}
        options={(["two", "helped"] as const).map((value) => ({ value, label: p(`listen_${value}`) }))}
      />
    </>
  );
}

/** The two flutes and how loud they are. */
function ThirdtoneSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thirdtone.play.${key}`);
  return (
    <>
      <SliderField
        label={p("first")}
        unit="Hz"
        value={setup.first_hz}
        min={FIRST_HZ[0]}
        max={FIRST_HZ[1]}
        step={1}
        digits={0}
        marks={[880]}
        onChange={(v) => onSetup({ ...setup, first_hz: clamp(v, FIRST_HZ) })}
      />
      <SliderField
        label={p("second")}
        unit="Hz"
        value={setup.second_hz}
        min={SECOND_HZ[0]}
        max={SECOND_HZ[1]}
        step={1}
        digits={0}
        marks={[1100]}
        hint={p("second_hint")}
        onChange={(v) => onSetup({ ...setup, second_hz: clamp(v, SECOND_HZ) })}
      />
      <SliderField
        label={p("level")}
        unit="dB"
        value={setup.level_db}
        min={LEVEL_DB[0]}
        max={LEVEL_DB[1]}
        step={1}
        digits={0}
        hint={p("level_hint")}
        onChange={(v) => onSetup({ ...setup, level_db: clamp(v, LEVEL_DB) })}
      />
    </>
  );
}

function ThirdtoneTiles({ shown }: { shown: ThirdFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thirdtone.play.${key}`);
  const share = shown.share === null ? null : 100 * shown.share;
  // Plus naught, or a tone that fits would read "−0".
  const off = shown.off_cents === null ? null : Math.round(shown.off_cents) + 0;
  return (
    <Figures
      tiles={[
        { key: "third", label: p("third_tile"), value: shown.third_hz, digits: 1, unit: "Hz" },
        { key: "level", label: p("level_tile"), value: shown.third_db, digits: 1, unit: "dB" },
        { key: "share", label: p("share_tile"), value: share, digits: 2, unit: "%", note: p("share_note") },
        { key: "off", label: p("off_tile"), value: off, digits: 0, unit: "ct", note: p("off_note") },
      ]}
    />
  );
}

function ThirdtonePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [begun, setBegun] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);
  const p = (key: string) => t(`experiments.thirdtone.play.${key}`);

  // The second flute glides up to the octave above the first and stops there.
  useFrameLoop(running, (dt) => {
    const top = 2 * setup.first_hz;
    const next = Math.min(top, setup.second_hz * 2 ** (dt / OCTAVE_S));
    setSetup({ ...setup, second_hz: next });
    if (next < top) return;
    setRunning(false);
    setBegun(false);
  });
  /** Starts the glide where the second flute is, or in unison if it is not between the first and its octave. */
  const go = (on: boolean) => {
    const { first_hz, second_hz } = setup;
    if (on && (second_hz < first_hz || second_hz >= 2 * first_hz)) setSetup({ ...setup, second_hz: first_hz });
    if (on) setBegun(true);
    setRunning(on);
  };
  /** The reader's hand on a control ends the glide. */
  const change = (next: Setup) => {
    setRunning(false);
    setBegun(false);
    setSetup(next);
  };

  // A check case's "Set it up": its flutes, how loud they are and its line.
  useCheckSetting("thirdtone", (setting) => {
    const bend = BENDS.find((name) => name === setting.bend) ?? setup.bend;
    change({
      first_hz: settingNumber(setting, "first_hz", setup.first_hz),
      second_hz: settingNumber(setting, "second_hz", setup.second_hz),
      level_db: settingNumber(setting, "level_db", setup.level_db),
      bend,
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={begun} onRunningChange={go} />
          <RestartButton onClick={() => change(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ThirdtoneChoices setup={setup} onSetup={change} />
          <ThirdtoneSound setup={setup} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <GrowthChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.thirdtone.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {/* A reader who types a number is not overtaken by the gliding flute. */}
          <div className="space-y-4" onFocus={() => setRunning(false)}>
            <ThirdtoneSliders setup={setup} onSetup={change} />
          </div>
          <ThirdtoneTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
