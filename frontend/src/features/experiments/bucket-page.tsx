import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BucketRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BucketComputed, BucketModel, BucketTrick } from "./bucket-sections";
import { LevelChart, SceneView } from "./bucket-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/bucket";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, vessel, VESSELS, type BucketFigures, type Radio, type VesselName } from "./simulate/bucket";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Top = "open" | "lid";

/** Everything the reader sets: the vessel and the pin, the tone, whether the vessel sits on the pin. */
interface Setup {
  radio: Radio;
  hz: number;
  on: boolean;
}

/** The sliders' ends: the tone in Hz, the bottom and the depth in cm, the pin's speed in mm/s. */
const HZ = { lowest: 50, highest: 10_000 } as const;
const ACROSS_CM = { lowest: 2, highest: 40 } as const;
const DEPTH_CM = { lowest: 0, highest: 40 } as const;
const SPEED_MM_S = { lowest: 0.2, highest: 20 } as const;
/** The level at 1 m the sound plays at full volume, dB: a quiet room's music. */
const LOUD_DB = 70;
/** The sound's share of the hook's quiet master. */
const VOLUME = 0.8;
/** The preview sets the bucket on and takes it off every so many seconds. */
const PREVIEW_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: BucketRequest): Setup {
  const { bottom_d_m, depth_m, lid, speed_m_s, pin_d_m } = start;
  return { radio: { bottom_d_m, depth_m, lid, speed_m_s, pin_d_m }, hz: start.hz, on: start.on };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const { radio } = current;
  return {
    radio: {
      ...radio,
      bottom_d_m: n("bottom_d_m", radio.bottom_d_m),
      depth_m: n("depth_m", radio.depth_m),
      speed_m_s: n("speed_m_s", radio.speed_m_s),
      lid: setting.lid === "on" ? true : setting.lid === "off" ? false : radio.lid,
    },
    hz: n("hz", current.hz),
    on: setting.on === "yes" ? true : setting.on === "no" ? false : current.on,
  };
}

/** Which of the page's vessels the setup's bottom and depth are, if any. */
function vesselOf(radio: Radio): VesselName | null {
  const found = VESSELS.find(([, across, deep]) => across === radio.bottom_d_m && deep === radio.depth_m);
  return found ? found[0] : null;
}

/**
 * The bucket radio (`experiments.bucket`): a pin trembling to the music,
 * alone or with a cup, a jar or a bucket on it, open or with its lid, its level
 * at 1 m from the browser port (`simulate/bucket.ts`, held to the engine by
 * `simulate.test.ts`); its tone, muted until switched on. No route: the start
 * comes with the defaults.
 */
export function BucketPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bucket as BucketRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="bucket"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bucket.at.pin")}</p>
          <p>{t("experiments.bucket.at.vessel")}</p>
          <p>{t("experiments.bucket.at.question")}</p>
        </>
      }
      whatHappens={<BucketModel />}
      computed={<BucketComputed />}
      sweetSpot={<BucketTrick radio={start ? startOf(start).radio : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BucketPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The bucket set on the pin and taken off again, sounding, for the overview. */
export function BucketPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bucket as BucketRequest | undefined;
  return start ? <BucketPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the pin alone, or the vessel and how much louder it is. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: BucketFigures,
  locale: string,
) {
  const n = (v: number) => formatNumber(v, 1, locale);
  if (!setup.on)
    return t("experiments.bucket.play.status.alone", { hz: formatNumber(setup.hz, 0, locale), pin: n(shown.pin_db) });
  return t("experiments.bucket.play.status.on", {
    vessel: n(shown.vessel_db),
    pin: n(shown.pin_db),
    gain: n(shown.gain_db),
  });
}

/** The vessel and its top, above the views. */
function BucketChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bucket.play.${key}`);
  // A press on the chosen vessel again would empty the group: it keeps the vessel.
  const pick = (name: VesselName | null) => {
    if (!name) return;
    const { bottom_d_m, depth_m } = vessel(name);
    onSetup({ ...setup, on: true, radio: { ...setup.radio, bottom_d_m, depth_m } });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        allowEmpty
        label={p("vessel")}
        labelPlacement="above"
        size="sm"
        value={vesselOf(setup.radio)}
        onChange={pick}
        options={VESSELS.map(([name]) => ({ value: name, label: p(`vessels.${name}`) }))}
      />
      <ToggleGroup
        label={p("top")}
        labelPlacement="above"
        size="sm"
        value={setup.radio.lid ? "lid" : "open"}
        onChange={(v: Top) => onSetup({ ...setup, radio: { ...setup.radio, lid: v === "lid" } })}
        options={[
          { value: "open", label: p("open") },
          { value: "lid", label: p("lid") },
        ]}
      />
    </div>
  );
}

/** The tone, the vessel's size and the pin's speed, the status, the figures and the sound. */
function BucketControls({
  setup,
  onSetup,
  shown,
  sound,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: BucketFigures;
  sound: { on: boolean; set: (on: boolean) => void; available: boolean };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bucket.play.${key}`, o);
  const { radio } = setup;
  const withRadio = (next: Partial<Radio>) => onSetup({ ...setup, radio: { ...radio, ...next } });
  const on = (v: number) => (setup.on ? v : null);
  return (
    <>
      <SliderField
        label={p("hz")}
        unit="Hz"
        value={setup.hz}
        min={HZ.lowest}
        max={HZ.highest}
        step={1}
        digits={0}
        log
        marks={[440]}
        hint={p("hz_hint")}
        onChange={(v) => onSetup({ ...setup, hz: clamp(v, HZ.lowest, HZ.highest) })}
      />
      <SliderField
        label={p("across")}
        unit="cm"
        value={radio.bottom_d_m * 100}
        min={ACROSS_CM.lowest}
        max={ACROSS_CM.highest}
        step={0.5}
        digits={1}
        marks={[6, 8, 24]}
        hint={p("across_hint")}
        onChange={(v) => withRadio({ bottom_d_m: clamp(v, ACROSS_CM.lowest, ACROSS_CM.highest) / 100 })}
      />
      <SliderField
        label={p("depth")}
        unit="cm"
        value={radio.depth_m * 100}
        min={DEPTH_CM.lowest}
        max={DEPTH_CM.highest}
        step={0.5}
        digits={1}
        marks={[9, 12, 25]}
        hint={p("depth_hint")}
        onChange={(v) => withRadio({ depth_m: clamp(v, DEPTH_CM.lowest, DEPTH_CM.highest) / 100 })}
      />
      <SliderField
        label={p("speed")}
        unit="mm/s"
        value={radio.speed_m_s * 1000}
        min={SPEED_MM_S.lowest}
        max={SPEED_MM_S.highest}
        step={0.1}
        digits={1}
        log
        marks={[2]}
        hint={p("speed_hint")}
        onChange={(v) => withRadio({ speed_m_s: clamp(v, SPEED_MM_S.lowest, SPEED_MM_S.highest) / 1000 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "pin", label: p("pin_tile"), value: shown.pin_db, digits: 1, unit: "dB" },
          { key: "vessel", label: p("vessel_tile"), value: on(shown.vessel_db), digits: 1, unit: "dB" },
          { key: "gain", label: p("gain_tile"), value: on(shown.gain_db), digits: 1, unit: "dB" },
          { key: "closed", label: p("closed_tile"), value: on(shown.closed_db), digits: 1, unit: "dB" },
          { key: "open", label: p("open_tile"), value: on(shown.open_db), digits: 1, unit: "dB" },
          { key: "low", label: p("low_tile"), value: on(shown.low_gain_db), digits: 1, unit: "dB" },
          { key: "corner", label: p("corner_tile"), value: shown.corner_hz, digits: 0, unit: "Hz" },
          { key: "swing", label: p("swing_tile"), value: shown.swing_m * 1e6, digits: 3, unit: "µm" },
          { key: "area", label: p("area_tile"), value: shown.area_ratio, digits: 0, unit: "×" },
          { key: "ka", label: p("ka_tile"), value: shown.ka_bottom, digits: 2 },
        ]}
      />
      <SoundSwitch checked={sound.on} onChange={sound.set} available={sound.available} hint={p("sound_hint")} />
    </>
  );
}

function BucketPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [soundOn, setSound] = useState(false);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (2 * PREVIEW_S)));

  // A check case's "Set it up": the case's vessel, tone and pin.
  useCheckSetting("bucket", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const shown = setupFor(setup, preview, clock);
  const heard = shown.on ? shown.figures.vessel_db : shown.figures.pin_db;
  const level = setup.hz <= HIGHEST_PLAYED_HZ ? Math.min(1, 10 ** ((heard - LOUD_DB) / 20)) : 0;
  const tones = useGlidingTones(soundOn && !preview, [{ hz: setup.hz, level }], VOLUME, 1);

  const scene = <SceneView radio={setup.radio} on={shown.on} shown={shown.figures} clock={clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.bucket.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onSetup({ ...setup, on: !setup.on })}>
            {setup.on ? p("take_off") : p("put_on")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BucketChoices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LevelChart radio={setup.radio} hz={setup.hz} on={setup.on} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bucket.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BucketControls
            setup={setup}
            onSetup={onSetup}
            shown={shown.figures}
            sound={{ on: soundOn, set: setSound, available: tones.available }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What is drawn now: on the page the reader's setup; in the preview the vessel on for one
 *  stretch of its loop and off for the next. */
function setupFor(setup: Setup, preview: boolean, clock: number): { on: boolean; figures: BucketFigures } {
  const on = preview ? clock >= PREVIEW_S : setup.on;
  return { on, figures: figures(setup.radio, setup.hz) };
}
