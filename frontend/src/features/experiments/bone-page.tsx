import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BoneComputed, BoneModel, BoneTrick } from "./bone-sections";
import { LevelChart, SceneView, atThreshold } from "./bone-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bone";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FARTHEST_M,
  HIGHEST_HZ,
  LEAST_NM,
  LOWEST_HZ,
  MOST_NM,
  NEAREST_M,
  PATHS,
  THICKEST_MM,
  THINNEST_MM,
  figures,
  type BoneFigures,
  type Path,
  type Rod,
} from "./simulate/bone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the rod and the way to the ear. */
interface Setup {
  rod: Rod;
  path: Path;
}

/** The preview: each way to the ear for this many seconds, the rings going out this fast. */
const PREVIEW_HOLD_S = 2.5;
const RINGS_PER_S = 1.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Three figures for a motion that spans seven decades: 0.0883, 58.8, 1500. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(v)), 0, 4);
const isPath = (v: unknown): v is Path => PATHS.includes(v as Path);

function startOf(start: BoneRequest): Setup {
  const { frequency_hz, amplitude_nm, diameter_mm, distance_m, path } = start;
  return { rod: { frequency_hz, amplitude_nm, diameter_mm, distance_m }, path };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Rod) => settingNumber(setting, key, current.rod[key]);
  return {
    rod: {
      frequency_hz: n("frequency_hz"),
      amplitude_nm: n("amplitude_nm"),
      diameter_mm: n("diameter_mm"),
      distance_m: n("distance_m"),
    },
    path: isPath(setting.path) ? setting.path : current.path,
  };
}

/**
 * Music through the bone (`experiments.bone`): a rod shaken by a loudspeaker,
 * heard through the air, through the teeth biting it and with the ears
 * plugged, from the browser port (`simulate/bone.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bone as BoneRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="bone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bone.at.rod")}</p>
          <p>{t("experiments.bone.at.bite")}</p>
          <p>{t("experiments.bone.at.why")}</p>
        </>
      }
      whatHappens={<BoneModel />}
      computed={<BoneComputed />}
      sweetSpot={<BoneTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BonePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's rod heard by each way in turn, the rings going out, for the overview. */
export function BonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bone as BoneRequest | undefined;
  return start ? <BonePlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how loud the chosen way is against its threshold. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: BoneFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  // At the threshold to a tenth of a dB, which "Just audible" sets: neither
  // above nor below, whichever side the last bit of the sum falls on.
  if (atThreshold(shown)) return t("experiments.bone.play.status.just");
  const margin = n(Math.abs(shown.level_db), 1);
  const values: Record<Path, Record<string, string>> = {
    air: { cm: n(setup.rod.distance_m * 100, 0), spl: n(shown.spl_db, 1), margin },
    teeth: { force: n(shown.force_n, 3), margin },
    plugged: { occlusion: n(shown.occlusion_db, 1), margin },
  };
  const key = `${setup.path}_${shown.heard ? "heard" : "quiet"}`;
  return t(`experiments.bone.play.status.${key}`, values[setup.path]);
}

/** The rod and the ear, what is heard and the figures, in the column beside the views. */
function BoneControls({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: BoneFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.bone.play.${key}`);
  const { rod } = setup;
  const withRod = (next: Partial<Rod>) => onSetup({ ...setup, rod: { ...rod, ...next } });
  return (
    <>
      <SliderField
        label={p("frequency")}
        unit="Hz"
        value={rod.frequency_hz}
        min={LOWEST_HZ}
        max={HIGHEST_HZ}
        step={1}
        log
        digits={0}
        marks={[500, 1000]}
        hint={p("frequency_hint")}
        onChange={(v) => withRod({ frequency_hz: clamp(v, LOWEST_HZ, HIGHEST_HZ) })}
      />
      <SliderField
        label={p("amplitude")}
        unit="nm"
        value={rod.amplitude_nm}
        min={LEAST_NM}
        max={MOST_NM}
        step={1}
        log
        digits={digitsFor(rod.amplitude_nm)}
        marks={[100]}
        hint={p("amplitude_hint")}
        onChange={(v) => withRod({ amplitude_nm: clamp(v, LEAST_NM, MOST_NM) })}
      />
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={rod.diameter_mm}
        min={THINNEST_MM}
        max={THICKEST_MM}
        step={0.5}
        digits={1}
        marks={[8]}
        hint={p("diameter_hint")}
        onChange={(v) => withRod({ diameter_mm: clamp(v, THINNEST_MM, THICKEST_MM) })}
      />
      <SliderField
        label={p("distance")}
        unit="cm"
        value={rod.distance_m * 100}
        min={NEAREST_M * 100}
        max={FARTHEST_M * 100}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("distance_hint")}
        onChange={(v) => withRod({ distance_m: clamp(v, NEAREST_M * 100, FARTHEST_M * 100) / 100 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "spl", label: p("spl_tile"), value: shown.spl_db, digits: 1, unit: "dB" },
          { key: "force", label: p("force_tile"), value: shown.force_n, digits: 3, unit: "N" },
          { key: "air", label: p("air_tile"), value: shown.air_db, digits: 1, unit: "dB" },
          { key: "teeth", label: p("teeth_tile"), value: shown.teeth_db, digits: 1, unit: "dB" },
          { key: "plugged", label: p("plugged_tile"), value: shown.plugged_db, digits: 1, unit: "dB" },
          { key: "air_nm", label: p("air_nm_tile"), value: shown.air_nm, digits: digitsFor(shown.air_nm), unit: "nm" },
          {
            key: "teeth_nm",
            label: p("teeth_nm_tile"),
            value: shown.teeth_nm,
            digits: digitsFor(shown.teeth_nm),
            unit: "nm",
          },
          { key: "power", label: p("power_tile"), value: shown.power_w * 1e12, digits: 3, unit: "pW" },
        ]}
      />
    </>
  );
}

/** The motion just heard by the chosen way, if the rod can move so. */
function justHeard(shown: BoneFigures, path: Path): number | null {
  const nm = { air: shown.air_nm, teeth: shown.teeth_nm, plugged: shown.plugged_nm }[path];
  return nm >= LEAST_NM && nm <= MOST_NM ? nm : null;
}

function BonePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  const path = preview ? PATHS[Math.floor(clock / PREVIEW_HOLD_S) % PATHS.length] : setup.path;
  const shown = figures(setup.rod, path);

  // A check case's "Set it up": its rod and its way to the ear.
  useCheckSetting("bone", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView rod={setup.rod} shown={shown} path={path} phase={clock * RINGS_PER_S} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.bone.play.${key}`);
  const just = justHeard(shown, setup.path);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={just === null || atThreshold(shown)}
          onClick={() => just !== null && onSetup({ ...setup, rod: { ...setup.rod, amplitude_nm: just } })}
        >
          {p("just")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            value={setup.path}
            onChange={(v: Path) => onSetup({ ...setup, path: v })}
            options={PATHS.map((name) => ({ value: name, label: p(`ways.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LevelChart rod={setup.rod} path={setup.path} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bone.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BoneControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
