import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BirdduetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BirdduetComputed, BirdduetModel, BirdduetTrick } from "./birdduet-sections";
import { useSyllable } from "./birdduet-sound";
import { BirdView } from "./birdduet-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/birdduet";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  GLIDE,
  HIGH_HZ,
  LOW_HZ,
  OPEN,
  PITCH_HZ,
  SWITCH_HZ,
  SYLLABLE_S,
  WAYS,
  type Open,
  type Setup,
  type SongFigures,
  type Way,
} from "./simulate/birdduet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The picture runs at a tenth of the bird's pace: half a second in five. */
const SLOWED = 10;
/** At rest the picture shows the middle of the syllable. */
const REST_S = SYLLABLE_S / 2;
/** The preview shows the whole syllable for so long before the next, s. */
const PREVIEW_REST_S = 1.5;
/** An interval that shows as naught, semitones. */
const SAME = 0.05;

/** The two pairs of tones that were measured, both held still. */
const MEASURED = {
  magpie: { left_hz: 1538, right_hz: 1775 },
  mockingbird: { left_hz: 2145, right_hz: 2695 },
} as const;

type Amount = Exclude<keyof Setup, "way" | "open">;

/** The sliders of each way of singing, with their bounds, unit and step. */
const SLIDERS: Record<Way, readonly { key: Amount; bounds: readonly [number, number]; unit: string; step: number }[]> =
  {
    duet: [
      { key: "left_hz", bounds: PITCH_HZ, unit: "Hz", step: 1 },
      { key: "left_glide", bounds: GLIDE, unit: "", step: 1 },
      { key: "right_hz", bounds: PITCH_HZ, unit: "Hz", step: 1 },
      { key: "right_glide", bounds: GLIDE, unit: "", step: 1 },
    ],
    relay: [
      { key: "high_hz", bounds: HIGH_HZ, unit: "Hz", step: 10 },
      { key: "switch_hz", bounds: SWITCH_HZ, unit: "Hz", step: 10 },
      { key: "low_hz", bounds: LOW_HZ, unit: "Hz", step: 10 },
    ],
  };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isWay = (v: unknown): v is Way => (WAYS as readonly unknown[]).includes(v);
const isOpen = (v: unknown): v is Open => (OPEN as readonly unknown[]).includes(v);

/** What a check case asks for, over the reader's. */
function setupWith(current: Setup, setting: CheckSetting): Setup {
  const next: Setup = {
    ...current,
    way: isWay(setting.way) ? setting.way : current.way,
    open: isOpen(setting.open) ? setting.open : current.open,
  };
  for (const { key } of [...SLIDERS.duet, ...SLIDERS.relay]) next[key] = settingNumber(setting, key, current[key]);
  return next;
}

/**
 * The bird that sings with two voices (`experiments.birdduet`): a songbird's
 * syrinx with a source of sound in each branch of the windpipe, two tones at
 * once or one glide shared between the sides, from the browser port
 * (`simulate/birdduet.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function BirdduetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? (defaults.data?.birdduet as BirdduetRequest | undefined);
  return (
    <ExhibitFrame
      exhibit="birdduet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.birdduet.at.bird")}</p>
          <p>{t("experiments.birdduet.at.organ")}</p>
          <p>{t("experiments.birdduet.at.page")}</p>
        </>
      }
      whatHappens={<BirdduetModel />}
      computed={<BirdduetComputed />}
      sweetSpot={<BirdduetTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BirdduetPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The syllable in slow motion, again and again, for the overview. */
export function BirdduetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.birdduet as BirdduetRequest | undefined;
  return start ? <SingingBird setup={start} preview paused={paused} /> : <PreviewPending />;
}

function SingingBird({ setup, preview, paused }: { setup: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  // Null before the first frame, and paused: the middle.
  const [clock, setClock] = useState<number | null>(null);
  useFrameLoop(running, (dt) => setClock((c) => ((c ?? 0) + dt) % (SLOWED * SYLLABLE_S + PREVIEW_REST_S)));
  return <BirdView setup={setup} clock={clock === null ? REST_S : Math.min(SYLLABLE_S, clock / SLOWED)} />;
}

/** What the reader is told: how the two tones lie to one another, or what is left with one side shut. */
function useStatus(setup: Setup, shown: SongFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(Number(v.toFixed(digits)) + 0, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.birdduet.play.status.${key}`, values);
  const khz = (hz: number) => n(hz / 1000, 2);
  if (setup.way === "relay") {
    return s(`relay_${setup.open}`, {
      high: khz(setup.high_hz),
      change: khz(setup.switch_hz),
      low: khz(setup.low_hz),
    });
  }
  if (setup.open !== "both") {
    const [hz, glide] = setup.open === "left" ? [setup.left_hz, setup.left_glide] : [setup.right_hz, setup.right_glide];
    return s(`only_${setup.open}`, { from: n(hz, 0), to: n(hz * 2 ** (glide / 12), 0) });
  }
  const interval = { from: n(shown.interval_start, 1), to: n(shown.interval_end, 1) };
  if (setup.left_glide !== setup.right_glide) return s("moves", interval);
  return s(Math.abs(shown.interval_start) < SAME ? "same" : "kept", interval);
}

/** At once or one after the other, and which side is open. */
function SideChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.birdduet.play.${key}`);
  return (
    <>
      <ToggleGroup<Way>
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(way) => onSetup({ ...setup, way })}
        options={WAYS.map((value) => ({ value, label: p(`way_${value}`) }))}
      />
      <ToggleGroup<Open>
        label={p("open")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.open}
        onChange={(open) => onSetup({ ...setup, open })}
        options={OPEN.map((value) => ({ value, label: p(`open_${value}`) }))}
      />
    </>
  );
}

/** The tones of the way chosen, and for the duet the two birds that were measured. */
function ToneControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.birdduet.play.${key}`);
  return (
    <>
      {setup.way === "duet" && (
        <div className="flex flex-wrap gap-2">
          {(["magpie", "mockingbird"] as const).map((bird) => (
            <Button
              key={bird}
              size="sm"
              onClick={() => onSetup({ ...setup, ...MEASURED[bird], left_glide: 0, right_glide: 0, open: "both" })}
            >
              {p(bird)}
            </Button>
          ))}
        </div>
      )}
      {SLIDERS[setup.way].map(({ key, bounds, unit, step }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit || p("semitones")}
          value={setup[key]}
          min={bounds[0]}
          max={bounds[1]}
          step={step}
          digits={0}
          marks={bounds === GLIDE ? [0] : undefined}
          hint={p(`${key}_hint`)}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, bounds) })}
        />
      ))}
    </>
  );
}

function BirdduetPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  // Null until it runs or the reader picks a moment.
  const [clock, setClock] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const sound = useSyllable(soundOn);
  const time = clock ?? REST_S;
  const shown = useMemo(() => figures(setup, time), [setup, time]);
  const status = useStatus(setup, shown);
  const p = (key: string) => t(`experiments.birdduet.play.${key}`);

  useFrameLoop(running, (dt) => {
    const next = Math.min(SYLLABLE_S, (clock ?? 0) + dt / SLOWED);
    setClock(next);
    if (next >= SYLLABLE_S) setRunning(false);
  });

  const go = (on: boolean) => {
    if (on && time >= SYLLABLE_S) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its tones, at their start.
  useCheckSetting("birdduet", (setting) => {
    setRunning(false);
    setClock(0);
    onSetup(setupWith(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={clock !== null && clock > 0 && time < SYLLABLE_S}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button size="sm" disabled={!soundOn} onClick={() => sound.sing(setup)}>
            {p("listen")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SideChoices setup={setup} onSetup={onSetup} />
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={sound.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <BirdView setup={setup} clock={time} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToneControls setup={setup} onSetup={onSetup} />
          {/* The next frame would overwrite a time being typed. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("time")}
              unit="ms"
              value={1000 * time}
              min={0}
              max={1000 * SYLLABLE_S}
              step={1}
              digits={0}
              hint={p("time_hint")}
              onChange={(v) => {
                setRunning(false);
                setClock(clamp(v / 1000, [0, SYLLABLE_S]));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              { key: "left", label: p("left_tile"), value: shown.left_hz, digits: 0, unit: "Hz" },
              { key: "right", label: p("right_tile"), value: shown.right_hz, digits: 0, unit: "Hz" },
              { key: "difference", label: p("difference_tile"), value: shown.difference_hz, digits: 0, unit: "Hz" },
              { key: "swell", label: p("swell_tile"), value: shown.swell_ms, digits: 1, unit: "ms" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
