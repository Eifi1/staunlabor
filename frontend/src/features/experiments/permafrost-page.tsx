import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PermafrostRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/permafrost";
import { ExhibitFrame } from "./exhibit-frame";
import { PermafrostComputed, PermafrostModel, PermafrostTrick } from "./permafrost-sections";
import { dateOf, GroundView, YearChart } from "./permafrost-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  day,
  figures,
  MEAN_C,
  SWING_K,
  THROUGH,
  YEAR_D,
  type PermafrostFigures,
  type Setup,
  type SoilName,
} from "./simulate/permafrost";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many days a second of the film is, and the longest frame that counts, in seconds. */
const DAYS_A_SECOND = 30;
const FRAME_S = 0.1;
/** The day the page opens on: the middle of September, the ground thawed almost as deep as it gets. */
const START_D = 258;
/** Bare ground, the median and the lower quartile of what snow lets through in northern Canada, percent. */
const BARE_PCT = 100;
const MEDIAN_PCT = 29;
const DEEP_SNOW_PCT = 15;
/** Nearer to freezing than this under the thawed layer, °C, the status says that it is the very edge. */
const EDGE_C = 0.05;
/** A layer thinner than this, m, would be written as 0.00: it does not thaw, or does not freeze. */
const DRAWN_M = 0.005;
const SOIL_NAMES: readonly SoilName[] = ["peat", "silt", "gravel"];

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The meadow a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    soil: SOIL_NAMES.find((name) => name === setting.soil) ?? current.soil,
    mean_c: settingNumber(setting, "mean_c", current.mean_c),
    swing_c: settingNumber(setting, "swing_c", current.swing_c),
    through: settingNumber(setting, "snow_pct", 100 * current.through) / 100,
  };
}

/**
 * The ground that never thaws (`experiments.permafrost`): a meadow cut open while the year goes by, from the browser port
 * (`simulate/permafrost.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PermafrostPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.permafrost as PermafrostRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="permafrost"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.permafrost.at.meadow")}</p>
          <p>{t("experiments.permafrost.at.you")}</p>
        </>
      }
      whatHappens={<PermafrostModel />}
      computed={<PermafrostComputed />}
      sweetSpot={<PermafrostTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PermafrostPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The meadow with the year going by, for the overview. */
export function PermafrostPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.permafrost as PermafrostRequest | undefined;
  return start ? <PermafrostPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what thaws and freezes each year, and whether it stays frozen beneath. */
function useStatus(shown: PermafrostFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.permafrost.play.status.${key}`, values);
  const layer = formatNumber(shown.layer_m, 2, locale);
  if (!shown.for_good && shown.layer_m < DRAWN_M) return s("never");
  if (Math.abs(shown.top_c) < EDGE_C) return s("edge", { layer });
  if (shown.base_m === null) return s("winter", { layer });
  const base = formatNumber(shown.base_m, shown.base_m < 10 ? 1 : 0, locale);
  return shown.layer_m < DRAWN_M ? s("always", { base }) : s("for_good", { layer, base });
}

function PermafrostSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.permafrost.play.${key}`);
  return (
    <>
      <SliderField
        label={p("snow")}
        unit="%"
        value={100 * setup.through}
        min={100 * THROUGH[0]}
        max={100 * THROUGH[1]}
        step={1}
        digits={0}
        marks={[DEEP_SNOW_PCT, MEDIAN_PCT, BARE_PCT]}
        hint={p("snow_hint")}
        onChange={(v) => onSetup({ ...setup, through: clamp(v / 100, THROUGH) })}
      />
      <SliderField
        label={p("mean")}
        unit="°C"
        value={setup.mean_c}
        min={MEAN_C[0]}
        max={MEAN_C[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("mean_hint")}
        onChange={(v) => onSetup({ ...setup, mean_c: clamp(v, MEAN_C) })}
      />
      <SliderField
        label={p("swing")}
        unit="K"
        value={setup.swing_c}
        min={SWING_K[0]}
        max={SWING_K[1]}
        step={0.5}
        digits={1}
        hint={p("swing_hint")}
        onChange={(v) => onSetup({ ...setup, swing_c: clamp(v, SWING_K) })}
      />
    </>
  );
}

function PermafrostTiles({ setup, shown, at }: { setup: Setup; shown: PermafrostFigures; at: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.permafrost.play.${key}`);
  const now = day(setup, at);
  // Above 100 percent even bare ground thaws through: no snow is thin enough.
  const least = shown.least_through !== null && shown.least_through <= 1 ? 100 * shown.least_through : null;
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        {
          key: "today",
          label: p(now.thawing ? "thawed_tile" : "frozen_tile"),
          value: now.front_m,
          digits: 2,
          unit: "m",
        },
        { key: "layer", label: p("layer_tile"), value: shown.layer_m, digits: 2, unit: "m" },
        {
          key: "base",
          label: p("base_tile"),
          value: shown.base_m,
          digits: shown.base_m !== null && shown.base_m < 10 ? 1 : 0,
          unit: "m",
          note: shown.base_m === null ? p("base_none") : undefined,
        },
        { key: "top", label: p("top_tile"), value: shown.top_c, digits: 1, unit: "°C" },
        { key: "warmth", label: p("warmth_tile"), value: shown.thaw_index, digits: 0, unit: "°C·d" },
        { key: "cold", label: p("cold_tile"), value: shown.freeze_index, digits: 0, unit: "°C·d" },
        {
          key: "least",
          label: p("least_tile"),
          value: least,
          digits: 0,
          unit: "%",
          note: least === null ? p("least_none") : undefined,
        },
      ]}
    />
  );
}

function PermafrostPlay({ start, preview = false, paused = false }: { start: PermafrostRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [at, setAt] = useState(START_D);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => setAt((days) => (days + Math.min(dt, FRAME_S) * DAYS_A_SECOND) % YEAR_D));

  useCheckSetting("permafrost", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const ground = <GroundView setup={setup} shown={shown} at={at} />;
  if (preview) return ground;

  const p = (key: string) => t(`experiments.permafrost.${key}`);
  const snow = (pct: number) => () => setSetup({ ...setup, through: pct / 100 });
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={at !== START_D} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setSetup(start);
              setAt(START_D);
            }}
          />
          <Button variant="secondary" size="sm" onClick={snow(BARE_PCT)}>
            {p("play.bare")}
          </Button>
          <Button size="sm" onClick={snow(DEEP_SNOW_PCT)}>
            {p("play.deep_snow")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("play.soil")}
            labelPlacement="above"
            size="sm"
            value={setup.soil}
            onChange={(soil: SoilName) => setSetup({ ...setup, soil })}
            options={SOIL_NAMES.map((value) => ({ value, label: p(`play.soils.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {ground}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <YearChart setup={setup} shown={shown} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("year.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PermafrostSliders setup={setup} onSetup={setSetup} />
          {/* A reader who types a day is not overtaken by the running year. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.day")}
              unit=""
              value={Math.floor(at)}
              min={0}
              max={YEAR_D}
              step={1}
              digits={0}
              hint={t("experiments.permafrost.play.day_hint", { date: dateOf(at, locale) })}
              onChange={(v) => setAt(Math.round(clamp(v, [0, YEAR_D])))}
            />
          </div>
          <PermafrostTiles setup={setup} shown={shown} at={at} />
        </div>
      </div>
    </WidgetCard>
  );
}
