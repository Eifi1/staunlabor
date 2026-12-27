import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GuitarpickupRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/guitarpickup";
import { useGlidingTones, type Voice } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { GuitarpickupComputed, GuitarpickupModel, GuitarpickupTrick } from "./guitarpickup-sections";
import { PartialsChart, PickupView } from "./guitarpickup-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HUM_HZ,
  PARTIALS,
  figures,
  type Coils,
  type GuitarpickupFigures,
  type Material,
  type Setup,
} from "./simulate/guitarpickup";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the pickup, the pluck and the width heard in mm, the hum in m/s. */
const PICKUP_MM = { lowest: 30, highest: 170 } as const;
const PLUCK_MM = { lowest: 40, highest: 200 } as const;
const WIDTH_MM = { lowest: 0, highest: 40 } as const;
const HUM_M_S = { lowest: 0, highest: 0.5 } as const;
const FRETS = 12;
/** The three pickups of the page's guitar, m from the bridge. */
const PICKUPS = { neck: 0.161925, middle: 0.098425, bridge: 0.041275 } as const;
type Pickup = keyof typeof PICKUPS;
const PICKUP_NAMES = Object.keys(PICKUPS) as Pickup[];
/** The drawing runs this many times slower than the string. */
const SLOW = 250;
/** The sound's ring-down, assumed: the first partial falls to 1/e in this long, s, the n-th n times faster. */
const FADE_S = 2;
/** The speed, m/s, that is a voice at its loudest. */
const LOUDEST_M_S = 1.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "pickup_m" | "pluck_m" | "fret" | "width_m" | "hum_m_s") => settingNumber(setting, key, current[key]);
  const { material, coils } = setting;
  return {
    pickup_m: n("pickup_m"),
    pluck_m: n("pluck_m"),
    fret: n("fret"),
    material: material === "steel" || material === "nylon" ? material : current.material,
    coils: coils === "one" || coils === "alike" || coils === "turned" ? coils : current.coils,
    width_m: n("width_m"),
    hum_m_s: n("hum_m_s"),
  };
}

/** The speaker's voices: each partial as strong as in the signal, rung down since the pluck, and the hum. */
function voicesOf(shown: GuitarpickupFigures, since: number): Voice[] {
  const partials = shown.levels_m_s.map((level, i) => ({
    hz: (i + 1) * shown.tone_hz,
    level: (level / LOUDEST_M_S) * Math.exp((-(i + 1) * since) / FADE_S),
  }));
  return [...partials, { hz: HUM_HZ, level: (Math.SQRT2 * shown.hum_m_s) / LOUDEST_M_S }];
}

/** Which of the four sentences holds: whether the string is heard, and whether the hum is. */
function statusOf(setup: Setup, shown: GuitarpickupFigures): string {
  if (setup.material === "nylon") return shown.hum_m_s > 0 ? "nylon_hum" : "nylon_silent";
  return shown.hum_m_s > 0 ? "steel_hum" : "steel_clean";
}

/**
 * The guitar that hardly sounds (`experiments.guitarpickup`): a plucked string over a magnet in a coil, and what of its
 * swing becomes a signal, from the browser port (`simulate/guitarpickup.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function GuitarpickupPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.guitarpickup as GuitarpickupRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="guitarpickup"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.guitarpickup.at.guitar")}</p>
          <p>{t("experiments.guitarpickup.at.pickup")}</p>
        </>
      }
      whatHappens={<GuitarpickupModel />}
      computed={<GuitarpickupComputed />}
      sweetSpot={<GuitarpickupTrick start={start} bridge={PICKUPS.bridge} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GuitarpickupPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's string over its pickup, for the overview. */
export function GuitarpickupPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.guitarpickup as GuitarpickupRequest | undefined;
  return start ? <GuitarpickupPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the string is of, where the pickup sits and what coils it has: the choices over the views. */
function GuitarpickupChoices({ setup, set }: { setup: Setup; set: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.guitarpickup.play.${key}`);
  const known = PICKUP_NAMES.find((name) => Math.abs(PICKUPS[name] - setup.pickup_m) < 1e-6);
  return (
    <div className={`${SIDE.top} space-y-3`}>
      <ToggleGroup
        label={p("material")}
        labelPlacement="above"
        size="sm"
        value={setup.material}
        onChange={(v: Material) => set({ material: v })}
        options={[
          { value: "steel", label: p("steel") },
          { value: "nylon", label: p("nylon") },
        ]}
      />
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={known ?? ""}
        onChange={(v: string) => {
          const name = PICKUP_NAMES.find((one) => one === v);
          if (name) set({ pickup_m: PICKUPS[name] });
        }}
        options={PICKUP_NAMES.map((name) => ({ value: name as string, label: p(`places.${name}`) }))}
      />
      <ToggleGroup
        label={p("coils")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.coils}
        onChange={(v: Coils) => set({ coils: v })}
        options={(["one", "alike", "turned"] as const).map((v) => ({ value: v, label: p(`coil.${v}`) }))}
      />
    </div>
  );
}

/** The sliders, what is heard and the figures, in the column beside the views. */
function GuitarpickupControls({
  setup,
  set,
  shown,
}: {
  setup: Setup;
  set: (next: Partial<Setup>) => void;
  shown: GuitarpickupFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.guitarpickup.play.${key}`);
  const values: Record<string, string> = {
    string: formatNumber(shown.string_m_s, 2, locale),
    hum: formatNumber(shown.hum_m_s, 2, locale),
    silent: formatNumber(shown.silent_hz, 0, locale),
  };
  return (
    <>
      <SliderField
        label={p("pickup")}
        unit="mm"
        value={setup.pickup_m * 1000}
        min={PICKUP_MM.lowest}
        max={PICKUP_MM.highest}
        step={1}
        digits={1}
        marks={PICKUP_NAMES.map((name) => PICKUPS[name] * 1000)}
        hint={p("pickup_hint")}
        onChange={(v) => set({ pickup_m: clamp(v, PICKUP_MM.lowest, PICKUP_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("fret")}
        unit=""
        value={setup.fret}
        min={0}
        max={FRETS}
        step={1}
        digits={0}
        marks={[5, 12]}
        hint={p("fret_hint")}
        onChange={(v) => set({ fret: clamp(Math.round(v), 0, FRETS) })}
      />
      <SliderField
        label={p("pluck")}
        unit="mm"
        value={setup.pluck_m * 1000}
        min={PLUCK_MM.lowest}
        max={PLUCK_MM.highest}
        step={1}
        digits={0}
        marks={[100]}
        hint={p("pluck_hint")}
        onChange={(v) => set({ pluck_m: clamp(v, PLUCK_MM.lowest, PLUCK_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("width")}
        unit="mm"
        value={setup.width_m * 1000}
        min={WIDTH_MM.lowest}
        max={WIDTH_MM.highest}
        step={0.1}
        digits={1}
        marks={[25.4]}
        hint={p("width_hint")}
        onChange={(v) => set({ width_m: clamp(v, WIDTH_MM.lowest, WIDTH_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("hum")}
        unit="m/s"
        value={setup.hum_m_s}
        min={HUM_M_S.lowest}
        max={HUM_M_S.highest}
        step={0.01}
        digits={2}
        marks={[0.2]}
        hint={p("hum_hint")}
        onChange={(v) => set({ hum_m_s: clamp(v, HUM_M_S.lowest, HUM_M_S.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.guitarpickup.play.status.${statusOf(setup, shown)}`, values)}
      </p>
      <Figures
        tiles={[
          { key: "string", label: p("string_tile"), value: shown.string_m_s, digits: 2, unit: "m/s" },
          { key: "hum", label: p("hum_tile"), value: shown.hum_m_s, digits: 2, unit: "m/s" },
          { key: "tone", label: p("tone_tile"), value: shown.tone_hz, digits: 1, unit: "Hz" },
          { key: "silent", label: p("silent_tile"), value: shown.silent_hz, digits: 0, unit: "Hz" },
        ]}
      />
    </>
  );
}

function GuitarpickupPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  // Seconds of the reader's clock since the string was let go; the string's own run SLOW times slower.
  const [since, setSince] = useState(0);
  const elapsed = useRef(0);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const shown = useMemo(() => figures(setup), [setup]);

  const moveTo = (s: number) => {
    elapsed.current = s;
    setSince(s);
  };
  useFrameLoop(running, (dt) => moveTo(elapsed.current + dt));

  /** Another string, pickup or pluck: plucked afresh. */
  const change = (next: Setup) => {
    onSetup?.(next);
    moveTo(0);
    setRunning(true);
  };

  // A check case's "Set it up": its string and pickup, plucked afresh.
  useCheckSetting("guitarpickup", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const sounding = soundOn && running && !preview;
  const tones = useGlidingTones(
    soundOn && !preview,
    voicesOf(shown, since).map((voice) => (sounding ? voice : { ...voice, level: 0 })),
    volume / 100,
    PARTIALS + 1,
  );

  const scene = <PickupView setup={setup} toneHz={shown.tone_hz} time={since / SLOW} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.guitarpickup.play.${key}`);
  const set = (next: Partial<Setup>) => change({ ...setup, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={since > 0} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <GuitarpickupChoices setup={setup} set={set} />
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.guitarpickup.play.caption", { slow: formatNumber(SLOW, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <PartialsChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.guitarpickup.partials.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GuitarpickupControls setup={setup} set={set} shown={shown} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={tones.available} hint={p("sound_hint")} />
          {soundOn && (
            <SliderField
              label={p("volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(clamp(v, 0, 100))}
            />
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
