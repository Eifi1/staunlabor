import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { UpwellingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/upwelling";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LATITUDE_DEG,
  LAYER_M,
  MOST_DAYS,
  WIND_M_S,
  figures,
  type Coast,
  type UpwellingFigures,
} from "./simulate/upwelling";
import { SIDE } from "./stage";
import { UpwellingComputed, UpwellingModel, UpwellingTrick } from "./upwelling-sections";
import { MapView, SceneView } from "./upwelling-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The days that pass in a second, on the page and in the preview; the preview's first day, then round and round. */
const PACE = 2.5;
const PREVIEW = { pace: 5, from: 20 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** `size` with the sign of `like`: a slider sets how much, the choice beside it which way. */
const signedAs = (size: number, like: number) => (like < 0 ? -size : size);

/** The coast a check case asks for, over the reader's. */
function coastFrom(now: Coast, setting: CheckSetting): Coast {
  const n = (key: keyof Coast) => settingNumber(setting, key, now[key]);
  return { wind_m_s: n("wind_m_s"), latitude_deg: n("latitude_deg"), layer_m: n("layer_m") };
}

/**
 * The wind pushes the water sideways (`experiments.upwelling`): a wind along a coast, the warm water that goes off at
 * right angles to it and the cold water that comes up instead, from the browser port (`simulate/upwelling.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function UpwellingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.upwelling as UpwellingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="upwelling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.upwelling.at.coast")}</p>
          <p>{t("experiments.upwelling.at.page")}</p>
        </>
      }
      whatHappens={<UpwellingModel />}
      computed={<UpwellingComputed />}
      sweetSpot={<UpwellingTrick coast={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <UpwellingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wind blowing day after day, the cold strip growing, for the overview. */
export function UpwellingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.upwelling as UpwellingRequest | undefined;
  return start ? <UpwellingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the water does: before the wind, the cold on its way up, at the surface, or the warm driven to the shore. */
function statusOf(
  t: (key: string, values?: Record<string, string>) => string,
  shown: UpwellingFigures,
  days: number,
  locale: string,
): string {
  const s = (key: string, values: Record<string, string>) => t(`experiments.upwelling.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 1, locale);
  if (days === 0) return s(shown.offshore ? "start_out" : "start_in", { flow: n(shown.transport_m2_s) });
  if (shown.surface_days === null) return s("down", { day: n(days), coast: n(shown.coast_m) });
  if (shown.front_km > 0) return s("up", { day: n(days), front: n(shown.front_km) });
  return s("rising", { day: n(days), coast: n(shown.coast_m), up: n(shown.surface_days) });
}

/** Which way the wind blows and on which half of the earth the coast lies. */
function CoastChoices({ coast, onCoast }: { coast: Coast; onCoast: (next: Partial<Coast>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.upwelling.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("wind_to")}
        labelPlacement="above"
        size="sm"
        value={coast.wind_m_s > 0 ? "north" : "south"}
        onChange={(v: string) => onCoast({ wind_m_s: signedAs(Math.abs(coast.wind_m_s), v === "north" ? 1 : -1) })}
        options={[
          { value: "north", label: p("to_north") },
          { value: "south", label: p("to_south") },
        ]}
      />
      <ToggleGroup
        label={p("half")}
        labelPlacement="above"
        size="sm"
        value={coast.latitude_deg < 0 ? "southern" : "northern"}
        onChange={(v: string) =>
          onCoast({ latitude_deg: signedAs(Math.abs(coast.latitude_deg), v === "southern" ? -1 : 1) })
        }
        options={[
          { value: "southern", label: p("half_south") },
          { value: "northern", label: p("half_north") },
        ]}
      />
    </div>
  );
}

/** The four sliders; the days stop running once the reader is in their field. */
function CoastSliders({
  coast,
  days,
  onCoast,
  onDays,
  onHold,
}: {
  coast: Coast;
  days: number;
  onCoast: (next: Partial<Coast>) => void;
  onDays: (days: number) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.upwelling.play.${key}`);
  return (
    <>
      <div onFocus={onHold}>
        <SliderField
          label={p("days")}
          unit={p("days_unit")}
          value={days}
          min={0}
          max={MOST_DAYS}
          step={0.5}
          digits={1}
          onChange={(v) => onDays(clamp(v, [0, MOST_DAYS]))}
        />
      </div>
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={Math.abs(coast.wind_m_s)}
        min={WIND_M_S[0]}
        max={WIND_M_S[1]}
        step={0.1}
        digits={1}
        marks={[6.5]}
        hint={p("wind_hint")}
        onChange={(v) => onCoast({ wind_m_s: signedAs(clamp(v, WIND_M_S), coast.wind_m_s) })}
      />
      <SliderField
        label={p("latitude")}
        unit="°"
        value={Math.abs(coast.latitude_deg)}
        min={LATITUDE_DEG[0]}
        max={LATITUDE_DEG[1]}
        step={1}
        digits={0}
        marks={[15, 37]}
        hint={p("latitude_hint")}
        onChange={(v) => onCoast({ latitude_deg: signedAs(clamp(v, LATITUDE_DEG), coast.latitude_deg) })}
      />
      <SliderField
        label={p("layer")}
        unit="m"
        value={coast.layer_m}
        min={LAYER_M[0]}
        max={LAYER_M[1]}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("layer_hint")}
        onChange={(v) => onCoast({ layer_m: clamp(v, LAYER_M) })}
      />
    </>
  );
}

function CoastFigures({ coast, shown }: { coast: Coast; shown: UpwellingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.upwelling.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "flow", label: p("flow"), value: shown.transport_m2_s, digits: 1, unit: "m³/s" },
        {
          key: "surface",
          label: p("surface"),
          value: shown.surface_days,
          digits: 1,
          unit: p("days_unit"),
          note: shown.surface_days === null ? p("never") : undefined,
        },
        { key: "rise", label: p(shown.offshore ? "rise" : "sink"), value: shown.rise_m_day, digits: 1, unit: "m" },
        { key: "coast", label: p("thick"), value: shown.coast_m, digits: 1, unit: "m" },
        { key: "front", label: p("front"), value: shown.front_km, digits: 1, unit: "km" },
        { key: "radius", label: p("radius"), value: shown.radius_km, digits: 1, unit: "km" },
        {
          key: "reach",
          label: p("reach"),
          value: shown.reach_m,
          digits: 0,
          unit: "m",
          note: shown.reach_m > coast.layer_m ? p("too_deep") : undefined,
        },
        { key: "drift", label: p("drift"), value: 100 * shown.drift_m_s, digits: 0, unit: "cm/s" },
      ]}
    />
  );
}

function UpwellingPlay({ start, preview = false, paused = false }: { start: Coast } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [coast, setCoast] = useState<Coast>(start);
  const [days, setDays] = useState<number>(preview ? PREVIEW.from : 0);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setDays((now) => (now + dt * PREVIEW.pace) % MOST_DAYS);
      return;
    }
    const next = Math.min(MOST_DAYS, days + dt * PACE);
    setDays(next);
    if (next >= MOST_DAYS) setRunning(false);
  });

  // A check case's "Set it up": its coast on its day, standing still.
  useCheckSetting("upwelling", (setting) => {
    if (preview) return false;
    setCoast((now) => coastFrom(now, setting));
    setDays(settingNumber(setting, "days", days));
    setRunning(false);
    return true;
  });

  const scene = <SceneView coast={coast} days={days} />;
  if (preview) return scene;

  const change = (part: Partial<Coast>) => setCoast((now) => ({ ...now, ...part }));
  /** Started again at the last day, the wind begins anew. */
  const run = (next: boolean) => {
    if (next && days >= MOST_DAYS) setDays(0);
    setRunning(next);
  };
  const p = (key: string) => t(`experiments.upwelling.play.${key}`);
  const shown = figures(coast, days);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={days > 0} />
          <RestartButton onClick={() => setDays(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <CoastChoices coast={coast} onCoast={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <MapView coast={coast} days={days} />
            <figcaption className="text-center text-caption text-muted">{p("map_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CoastSliders
            coast={coast}
            days={days}
            onCoast={change}
            onDays={(day) => {
              setRunning(false);
              setDays(day);
            }}
            onHold={() => setRunning(false)}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, shown, days, locale)}
          </p>
          <CoastFigures coast={coast} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
