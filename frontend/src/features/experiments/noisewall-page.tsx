import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NoisewallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/noisewall";
import { ExhibitFrame } from "./exhibit-frame";
import { NoisewallComputed, NoisewallModel, NoisewallTrick } from "./noisewall-sections";
import { useRoadNoise } from "./noisewall-sound";
import { BandChart, WaveView, crestStep, lengthText } from "./noisewall-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BANDS_HZ,
  BEHIND_M,
  EAR_M,
  MOST_DB,
  ROAD_M,
  SPEED_KMH,
  WALL_M,
  figures,
  type NoisewallFigures,
  type Setup,
  type Vehicle,
} from "./simulate/noisewall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The octave drawn at first: 125 Hz, whose every crest has room. */
const FIRST_BAND = 1;
/** How many gaps between two crests drawn the waves move on in a second. */
const PACE = 0.5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Where noise comes round the corner (`experiments.noisewall`): a wall between a road and an ear, a tone's crests
 * bending over its edge, and what the wall takes from each octave, from the browser port (`simulate/noisewall.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function NoisewallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.noisewall as NoisewallRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="noisewall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.noisewall.at.wall")}</p>
          <p>{t("experiments.noisewall.at.page")}</p>
        </>
      }
      whatHappens={<NoisewallModel />}
      computed={<NoisewallComputed />}
      sweetSpot={<NoisewallTrick shown={setup ? figures(setup) : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NoisewallPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The crests running over the wall, for the overview. */
export function NoisewallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.noisewall as NoisewallRequest | undefined;
  return start ? <NoisewallPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The detour, and what the wall takes from the drawn tone. */
function useStatus(shown: NoisewallFigures, band: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const loss = shown.losses_db[band];
  const values = {
    hz: `${BANDS_HZ[band]}`,
    loss: formatNumber(loss, 1, locale),
    share: formatNumber(100 * 10 ** (-loss / 10), loss > 10 ? 1 : 0, locale),
    detour: lengthText(Math.abs(shown.detour_m), locale),
  };
  const key = shown.detour_m < 0 ? (loss < 0.05 ? "nothing" : "seen") : loss >= MOST_DB ? "most" : "shadow";
  return t(`experiments.noisewall.play.status.${key}`, values);
}

function NoisewallSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.noisewall.play.${key}`);
  const metres = (
    key: "wall" | "ear" | "behind" | "road",
    value: number,
    range: readonly [number, number],
    next: (v: number) => Partial<Setup>,
  ) => (
    <SliderField
      label={p(key)}
      unit="m"
      value={value}
      min={range[0]}
      max={range[1]}
      step={0.1}
      digits={1}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange(next(clamp(v, range)))}
    />
  );
  return (
    <>
      {metres("wall", setup.wall_m, WALL_M, (v) => ({ wall_m: v }))}
      {metres("ear", setup.ear_m, EAR_M, (v) => ({ ear_m: v }))}
      {metres("behind", setup.behind_m, BEHIND_M, (v) => ({ behind_m: v }))}
      {metres("road", setup.road_m, ROAD_M, (v) => ({ road_m: v }))}
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_kmh}
        min={SPEED_KMH[0]}
        max={SPEED_KMH[1]}
        step={5}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_kmh: clamp(v, SPEED_KMH) })}
      />
    </>
  );
}

function NoisewallTiles({ shown }: { shown: NoisewallFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.noisewall.play.${key}`);
  // Never "−0.0": the sum of eight octaves leaves a crumb where nothing is taken.
  const taken = (key: string, value: number) => ({
    key,
    label: p(key),
    value: Math.abs(value),
    digits: 1,
    unit: "dB(A)",
  });
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        taken("whole", shown.taken_db),
        taken("from_engine", shown.engine_taken_db),
        taken("from_tyres", shown.tyres_taken_db),
        taken("from_road", shown.road_taken_db),
        { key: "light", label: p("light"), value: shown.light_mm, digits: 0, unit: "mm" },
      ]}
    />
  );
}

/** The switch for the sound and, while it is on, whether the wall stands before it. */
function NoisewallSound({ shown }: { shown: NoisewallFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.noisewall.play.${key}`);
  const [on, setOn] = useState(false);
  const [place, setPlace] = useState<"behind" | "open">("behind");
  const levels = useMemo(
    () => shown.source_db.map((level, i) => (place === "behind" ? level - shown.losses_db[i] : level)),
    [shown, place],
  );
  const loud = 10 * Math.log10(shown.source_db.reduce((sum, level) => sum + 10 ** (level / 10), 0));
  const { available } = useRoadNoise(on, levels, loud);
  return (
    <>
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      {on && (
        <ToggleGroup
          label={p("place")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={place}
          onChange={(v: string) => setPlace(v === "open" ? "open" : "behind")}
          options={[
            { value: "behind", label: p("places.behind") },
            { value: "open", label: p("places.open") },
          ]}
        />
      )}
    </>
  );
}

function NoisewallPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [phase, setPhase] = useState(0);
  const [band, setBand] = useState(FIRST_BAND);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown, band);
  const hz = BANDS_HZ[band];
  const change = (next: Partial<Setup>) => onSetup?.({ ...setup, ...next });

  useFrameLoop(running, (dt) => setPhase((now) => (now + PACE * dt) % 1));

  // A check case's "Set it up": the vehicle, its speed, the wall and the ear.
  useCheckSetting("noisewall", (setting) => {
    if (preview) return false;
    change({
      vehicle: setting.vehicle === "car" ? "car" : "lorry",
      speed_kmh: settingNumber(setting, "speed_kmh", setup.speed_kmh),
      wall_m: settingNumber(setting, "wall_m", setup.wall_m),
      road_m: settingNumber(setting, "road_m", setup.road_m),
      behind_m: settingNumber(setting, "behind_m", setup.behind_m),
      ear_m: settingNumber(setting, "ear_m", setup.ear_m),
    });
    return true;
  });

  const scene = <WaveView setup={setup} hz={hz} phase={phase} />;
  if (preview) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.noisewall.play.${key}`, values);
  const step = crestStep(hz);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={phase > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("vehicle")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.vehicle}
            onChange={(v: string) => change({ vehicle: v === "car" ? "car" : "lorry" })}
            options={(["lorry", "car"] as Vehicle[]).map((value) => ({ value, label: p(`vehicles.${value}`) }))}
          />
          <ToggleGroup
            label={p("tone")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={`${hz}`}
            onChange={(v: string) => setBand(Math.max(0, BANDS_HZ.indexOf(Number(v))))}
            options={BANDS_HZ.map((value) => ({ value: `${value}`, label: `${value}` }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {step === 1 ? p("caption") : p("caption_some", { step: `${step}` })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BandChart shown={shown} band={band} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.noisewall.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <NoisewallSliders setup={setup} onChange={change} />
          <NoisewallTiles shown={shown} />
          <NoisewallSound shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
