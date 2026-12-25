import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SoundliftRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/soundlift";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOND_BURST, figures, LIQUIDS, type Liquid, type Setup, type SoundDropFigures } from "./simulate/soundlift";
import { SoundliftComputed, SoundliftModel, SoundliftTrick } from "./soundlift-sections";
import { SceneView, WindowChart } from "./soundlift-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the level in dB, the round drop across in mm. */
const LEVEL_DB = { lowest: 150, highest: 182 } as const;
const SIZE_MM = { lowest: 0.4, highest: 3 } as const;
/** How many times a second the air's swing is drawn, slowed down from its 40,000. */
const SHOWN_HZ = 0.6;
/** The preview: the level rises from the one to the other and falls back, in so many seconds. */
const PREVIEW = { low: 157, high: 167.5, loop: 8 } as const;

const NAMES = Object.keys(LIQUIDS) as Liquid[];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isLiquid = (v: unknown): v is Liquid => typeof v === "string" && (NAMES as string[]).includes(v);

/** The drop and the level a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    liquid: isLiquid(setting.liquid) ? setting.liquid : current.liquid,
    diameter_m: settingNumber(setting, "diameter_m", current.diameter_m),
    level_db: settingNumber(setting, "level_db", current.level_db),
  };
}

/**
 * The tone that carries a drop (`experiments.soundlift`): a drop held in a standing
 * wave of ultrasound and squeezed flat by it, from the browser port
 * (`simulate/soundlift.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults. No sound: 40 kHz is too high to hear.
 */
export function SoundliftPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.soundlift as SoundliftRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="soundlift"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.soundlift.at.drop")}</p>
          <p>{t("experiments.soundlift.at.flat")}</p>
          <p>{t("experiments.soundlift.at.limits")}</p>
        </>
      }
      whatHappens={<SoundliftModel />}
      computed={<SoundliftComputed />}
      sweetSpot={<SoundliftTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SoundliftPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The drop growing flat and round again as the tone swells and fades, for the overview. */
export function SoundliftPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.soundlift as SoundliftRequest | undefined;
  return start ? <SoundliftPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: that the drop falls, floats and how flat, or bursts, and where the limits lie. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: SoundDropFigures, locale: string) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.soundlift.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const limits = { least: n(shown.least_db, 1), most: n(shown.most_db, 1) };
  const rough = shown.small ? "" : ` ${s("rough")}`;
  if (shown.state === "bursts") return `${s("bursts", limits)}${rough}`;
  if (shown.state === "falls") {
    return `${s("falls", { ...limits, share: n(Math.floor(100 * (shown.carry ?? 0)), 0) })}${rough}`;
  }
  const floats = s("floats", {
    ...limits,
    aspect: n(shown.aspect ?? 1, 2),
    width: n(1000 * (shown.width_m ?? 0), 2),
    height: n(1000 * (shown.height_m ?? 0), 2),
  });
  return `${floats}${rough}`;
}

/** The level, the drop, the status and the figures, beside the views. */
function SoundliftControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SoundDropFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.soundlift.play.${key}`, o);
  const mm = (v: number | null) => (v === null ? null : 1000 * v);
  const gone = shown.state === "floats" ? undefined : p(`${shown.state}_note`);
  const seen = shown.measured_db
    ? p("measured_note", {
        low: formatNumber(shown.measured_db[0], 1, locale),
        high: formatNumber(shown.measured_db[1], 1, locale),
      })
    : undefined;
  const torn = shown.state === "bursts" ? p("bursts_note") : undefined;
  return (
    <>
      <SliderField
        label={p("level")}
        unit="dB"
        value={setup.level_db}
        min={LEVEL_DB.lowest}
        max={LEVEL_DB.highest}
        step={0.1}
        digits={1}
        marks={[165]}
        hint={p("level_hint")}
        onChange={(v) => onSetup({ ...setup, level_db: clamp(v, LEVEL_DB.lowest, LEVEL_DB.highest) })}
      />
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={setup.diameter_m * 1000}
        min={SIZE_MM.lowest}
        max={SIZE_MM.highest}
        step={0.05}
        digits={2}
        marks={[1.5]}
        hint={p("diameter_hint")}
        onChange={(v) => onSetup({ ...setup, diameter_m: clamp(v, SIZE_MM.lowest, SIZE_MM.highest) / 1000 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "aspect", label: p("aspect"), value: shown.aspect, digits: 2, unit: "×", note: torn },
          { key: "width", label: p("width"), value: mm(shown.width_m), digits: 2, unit: "mm", note: torn },
          { key: "height", label: p("height"), value: mm(shown.height_m), digits: 2, unit: "mm", note: torn },
          {
            key: "bond",
            label: p("bond"),
            value: shown.bond,
            digits: 2,
            note: p("bond_note", { most: formatNumber(BOND_BURST, 2, locale) }),
          },
          { key: "least", label: p("least"), value: shown.least_db, digits: 1, unit: "dB" },
          { key: "most", label: p("most"), value: shown.most_db, digits: 1, unit: "dB", note: seen },
          { key: "wind", label: p("wind"), value: shown.wind_m_s, digits: 1, unit: "m/s" },
          { key: "pressure", label: p("pressure"), value: shown.amplitude_pa, digits: 0, unit: "Pa" },
          { key: "carry", label: p("carry"), value: shown.carry, digits: 2, unit: "×", note: torn },
          {
            key: "sag",
            label: p("sag"),
            value: shown.sag_m === null ? null : 1e6 * shown.sag_m,
            digits: 0,
            unit: "µm",
            note: gone,
          },
        ]}
      />
    </>
  );
}

function SoundliftPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const swell = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.loop)) / 2;
  const set = preview ? { ...setup, level_db: PREVIEW.low + (PREVIEW.high - PREVIEW.low) * swell } : setup;
  const shown = figures(set);

  useFrameLoop(running, (dt) => setClock((at) => at + dt));

  // A check case's "Set it up": its drop and its level.
  useCheckSetting("soundlift", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={set} shown={shown} phase={2 * Math.PI * SHOWN_HZ * clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.soundlift.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSetup({ ...setup, level_db: Math.ceil(shown.least_db * 10) / 10 })}
          >
            {p("softest")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSetup({ ...setup, level_db: Math.floor(shown.most_db * 10) / 10 })}
          >
            {p("loudest")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Select
            label={p("liquid")}
            value={setup.liquid}
            onChange={(e) => isLiquid(e.target.value) && onSetup({ ...setup, liquid: e.target.value })}
          >
            {NAMES.map((name) => (
              <option key={name} value={name}>
                {p(`liquids.${name}`)}
              </option>
            ))}
          </Select>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WindowChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.soundlift.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SoundliftControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
