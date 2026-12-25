import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LoudspeakerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/loudspeaker";
import { ExhibitFrame } from "./exhibit-frame";
import { LoudspeakerComputed, LoudspeakerModel, LoudspeakerTrick } from "./loudspeaker-sections";
import { ResponseChart, SceneView } from "./loudspeaker-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HIGHEST_HZ,
  LARGEST_L,
  LEAST_V,
  LIMIT_MM,
  LOWEST_HZ,
  MOST_V,
  MOUNTS,
  SMALLEST_L,
  STRONGEST,
  WEAKEST,
  figures,
  type LoudspeakerFigures,
  type Mount,
  type Setup,
} from "./simulate/loudspeaker";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's periods a second at the lowest tone; higher ones go faster by the root, still in slow motion. */
const TURNS_PER_S = 0.4;
/** Where in a period the drawing starts: the cone well out. */
const START_TURNS = 0.45;
/** The preview's tone, from its lowest to its highest and back. */
const PREVIEW = { low: 30, high: 200, round_s: 12 } as const;
/** This close to the resonance the page says the tone meets it. */
const NEAR = 0.03;
/** This much above the middle tones, dB, the first the page can print, a tone lies in the hump. */
const HUMP_DB = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isMount = (v: unknown): v is Mount => MOUNTS.includes(v as Mount);
/** Three figures for a motion that spans three decades: 13.4, 1.90, 0.028. */
const travelDigits = (mm: number) => clamp(2 - Math.floor(Math.log10(mm)), 1, 4);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "volts" | "tone_hz" | "box_l" | "magnet") => settingNumber(setting, key, current[key]);
  return {
    volts: n("volts"),
    tone_hz: n("tone_hz"),
    mount: isMount(setting.mount) ? setting.mount : current.mount,
    box_l: n("box_l"),
    magnet: n("magnet"),
  };
}

/** The preview's tone at this moment: gliding up and down on a logarithmic scale. */
function previewTone(clock: number): number {
  const there = 0.5 - 0.5 * Math.cos((2 * Math.PI * clock) / PREVIEW.round_s);
  return PREVIEW.low * (PREVIEW.high / PREVIEW.low) ** there;
}

/**
 * A coil that sings (`experiments.loudspeaker`): a woofer cut open, one tone at a time, in a box of the reader's size
 * or in a wall, from the browser port (`simulate/loudspeaker.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function LoudspeakerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.loudspeaker as LoudspeakerRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="loudspeaker"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.loudspeaker.at.coil")}</p>
          <p>{t("experiments.loudspeaker.at.box")}</p>
        </>
      }
      whatHappens={<LoudspeakerModel />}
      computed={<LoudspeakerComputed />}
      sweetSpot={<LoudspeakerTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LoudspeakerPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's loudspeaker, its tone gliding up and down, for the overview. */
export function LoudspeakerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.loudspeaker as LoudspeakerRequest | undefined;
  return start ? <LoudspeakerPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/**
 * What the reader is told: whether the coil would strike, and which side of the resonance the tone lies. Below it the
 * spring holds the cone back only where the tone is no louder than the middle ones: a hump reaches below it.
 */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: LoudspeakerFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.loudspeaker.play.status.${key}`, values);
  if (shown.strikes) return s("strikes", { mm: n(shown.travel_mm, 1), limit: n(LIMIT_MM, 0) });
  const values = {
    hz: n(setup.tone_hz, 0),
    resonance: n(shown.resonance_hz, 0),
    db: n(shown.level_db, 1),
    middle: n(shown.level_db - shown.against_db, 1),
    amps: n(shown.current_a, 2),
    back: n(shown.back_v, 2),
    volts: n(setup.volts, 2),
  };
  const ratio = setup.tone_hz / shown.resonance_hz;
  if (Math.abs(ratio - 1) < NEAR) return s("meets", values);
  if (ratio > 1) return s("above", values);
  return s(shown.against_db >= HUMP_DB ? "hump" : "below", values);
}

/** The figures under the controls. */
function LoudspeakerTiles({ shown }: { shown: LoudspeakerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.loudspeaker.play.${key}`, o);
  const hump = shown.hump_db >= 0.05 ? p("hump", { db: formatNumber(shown.hump_db, 1, locale) }) : p("no_hump");
  return (
    <Figures
      tiles={[
        { key: "level", label: p("level"), value: shown.level_db, digits: 1, unit: "dB" },
        {
          key: "travel",
          label: p("travel"),
          value: shown.travel_mm,
          digits: travelDigits(shown.travel_mm),
          unit: "mm",
          tone: shown.strikes ? "warning" : "neutral",
        },
        { key: "resonance", label: p("resonance"), value: shown.resonance_hz, digits: 1, unit: "Hz" },
        { key: "quality", label: p("quality"), value: shown.quality, digits: 2, note: hump },
        { key: "corner", label: p("corner"), value: shown.corner_hz, digits: 0, unit: "Hz" },
        {
          key: "flat",
          label: p("flat_box"),
          value: shown.flat_box_l,
          digits: 1,
          unit: "L",
          note: shown.flat_box_l === null ? p("no_box") : undefined,
        },
        { key: "current", label: p("current"), value: shown.current_a, digits: 2, unit: "A" },
        { key: "force", label: p("force"), value: shown.force_n, digits: 2, unit: "N" },
        { key: "back", label: p("back"), value: shown.back_v, digits: 2, unit: "V" },
        { key: "ohms", label: p("ohms"), value: shown.ohms, digits: 1, unit: "Ω" },
        { key: "power", label: p("power"), value: shown.power_w, digits: 2, unit: "W" },
        { key: "share", label: p("share"), value: 100 * shown.efficiency, digits: 2, unit: "%" },
      ]}
    />
  );
}

/** The tone, the box, the magnet, the voltage and the sound, in the column beside the views. */
function LoudspeakerControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: LoudspeakerFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.loudspeaker.play.${key}`);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  // Against the middle range, half the voice there: a hump of 6 dB still fits.
  const level = Math.min(1, 0.5 * 10 ** (shown.against_db / 20));
  const voices = useMemo(() => [{ hz: setup.tone_hz, level }], [setup.tone_hz, level]);
  const sound = useGlidingTones(soundOn, voices, volume / 100, 1);
  return (
    <>
      <SliderField
        label={p("tone")}
        unit="Hz"
        value={setup.tone_hz}
        min={LOWEST_HZ}
        max={HIGHEST_HZ}
        step={1}
        log
        digits={0}
        marks={[50, 100, 200, 400]}
        hint={p("tone_hint")}
        onChange={(v) => onSetup({ ...setup, tone_hz: clamp(v, LOWEST_HZ, HIGHEST_HZ) })}
      />
      <SliderField
        label={p("volume")}
        unit="L"
        value={setup.box_l}
        min={SMALLEST_L}
        max={LARGEST_L}
        step={1}
        log
        digits={0}
        marks={[20]}
        hint={p("volume_hint")}
        disabled={setup.mount === "wall"}
        onChange={(v) => onSetup({ ...setup, box_l: clamp(v, SMALLEST_L, LARGEST_L) })}
      />
      <SliderField
        label={p("magnet")}
        unit="%"
        value={setup.magnet * 100}
        min={WEAKEST * 100}
        max={STRONGEST * 100}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("magnet_hint")}
        onChange={(v) => onSetup({ ...setup, magnet: clamp(v / 100, WEAKEST, STRONGEST) })}
      />
      <SliderField
        label={p("volts")}
        unit="V"
        value={setup.volts}
        min={LEAST_V}
        max={MOST_V}
        step={0.01}
        log
        digits={2}
        marks={[2.83]}
        hint={p("volts_hint")}
        onChange={(v) => onSetup({ ...setup, volts: clamp(v, LEAST_V, MOST_V) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <SoundSwitch checked={soundOn} onChange={setSound} available={sound.available} hint={p("sound_hint")} />
      {soundOn && (
        <SliderField
          label={p("loud")}
          unit="%"
          value={volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => setVolume(clamp(v, 0, 100))}
        />
      )}
      <LoudspeakerTiles shown={shown} />
    </>
  );
}

function LoudspeakerPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [turns, setTurns] = useState(START_TURNS);
  const played = preview ? { ...setup, tone_hz: previewTone(clock) } : setup;
  useFrameLoop(running, (dt) => {
    setClock((c) => (c + dt) % PREVIEW.round_s);
    setTurns((n) => n + dt * TURNS_PER_S * Math.sqrt(played.tone_hz / LOWEST_HZ));
  });
  const shown = figures(played);

  // A check case's "Set it up": its tone, mount, box, magnet and voltage.
  useCheckSetting("loudspeaker", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={played} shown={shown} turns={turns} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.loudspeaker.play.${key}`);
  const flat = shown.flat_box_l;
  const reachable = flat !== null && flat >= SMALLEST_L && flat <= LARGEST_L;
  const meets = clamp(shown.resonance_hz, LOWEST_HZ, HIGHEST_HZ);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={turns !== START_TURNS} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.tone_hz === meets}
            onClick={() => onSetup({ ...setup, tone_hz: meets })}
          >
            {p("to_resonance")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!reachable || (setup.mount === "box" && setup.box_l === flat)}
            onClick={() => flat !== null && onSetup({ ...setup, mount: "box", box_l: flat })}
          >
            {p("to_flat")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("mount")}
            labelPlacement="above"
            size="sm"
            value={setup.mount}
            onChange={(v: Mount) => onSetup({ ...setup, mount: v })}
            options={MOUNTS.map((name) => ({ value: name, label: p(`mounts.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ResponseChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.loudspeaker.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LoudspeakerControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
