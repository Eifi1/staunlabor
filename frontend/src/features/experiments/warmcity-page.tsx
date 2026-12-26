import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WarmcityRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/warmcity";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Setup, type WarmcityFigures } from "./simulate/warmcity";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WarmcityComputed, WarmcityModel, WarmcityTrick } from "./warmcity-sections";
import { DayChart, SceneView, at, clock } from "./warmcity-views";

/** The sliders: which of the setup's numbers, in which unit, how many of them make one of the model's, from where to where, in
 *  which steps. */
const SLIDERS: readonly {
  key: keyof Setup;
  unit: string;
  per: number;
  ends: readonly [number, number];
  step: number;
  digits: number;
}[] = [
  { key: "walls", unit: "", per: 1, ends: [0, 3], step: 0.1, digits: 1 },
  { key: "stone", unit: "", per: 1, ends: [600, 3000], step: 50, digits: 0 },
  { key: "green", unit: "%", per: 100, ends: [0, 60], step: 1, digits: 0 },
  { key: "wind_m_s", unit: "m/s", per: 1, ends: [0, 8], step: 0.1, digits: 1 },
  { key: "sun_w_m2", unit: "W/m²", per: 1, ends: [400, 1000], step: 10, digits: 0 },
];

/** A whole day passes in so many seconds, from midnight to midnight. */
const DAY_H = 24;
const DAY_S = 16;
/** Closer than this the two airs count as equally warm, °C: the page shows tenths. */
const SAME_K = 0.05;
/** Weaker than this no heat counts as going in or out, W/m²: the page shows whole watts. */
const STILL_W = 0.5;

/**
 * The city that stays warm at night (`experiments.warmcity`): a street between stone houses and a meadow through the same clear day,
 * from the browser port (`simulate/warmcity.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function WarmcityPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.warmcity as WarmcityRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="warmcity"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.warmcity.at.night")}</p>
          <p>{t("experiments.warmcity.at.page")}</p>
        </>
      }
      whatHappens={<WarmcityModel />}
      computed={<WarmcityComputed />}
      sweetSpot={<WarmcityTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WarmcityPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** Town and meadow through the day, for the overview. */
export function WarmcityPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.warmcity as WarmcityRequest | undefined;
  return start ? <WarmcityLoop setup={start} paused={paused} /> : <PreviewPending />;
}

function WarmcityLoop({ setup, paused = false }: { setup: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  useFrameLoop(running, (dt) => setSeconds((now) => now + dt));
  return <SceneView setup={setup} hour={((seconds * DAY_H) / DAY_S) % DAY_H} shown={shown} />;
}

/** Which air is the warmer one at this hour, and whether the town's stone takes heat up or gives it back. */
function useStatus(hour: number, shown: WarmcityFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.warmcity.play.status.${key}`, values);
  const gap = at(shown.town.air_c, hour) - at(shown.meadow.air_c, hour);
  const power = at(shown.town.stored_w_m2, hour);
  const airs = Math.abs(gap) < SAME_K ? "same" : gap > 0 ? "warmer" : "cooler";
  const stone = Math.abs(power) < STILL_W ? "still" : power > 0 ? "takes" : "gives";
  const first = s(airs, { clock: clock(hour), gap: formatNumber(Math.abs(gap), 1, locale) });
  return `${first} ${s(stone, { watts: formatNumber(Math.abs(power), 0, locale) })}`;
}

function WarmcityControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.warmcity.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ key, unit, per, ends: [lo, hi], step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={Number((setup[key] * per).toFixed(4))}
          min={lo}
          max={hi}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onChange({ [key]: Math.min(hi, Math.max(lo, v)) / per })}
        />
      ))}
    </>
  );
}

function WarmcityTiles({ shown }: { shown: WarmcityFigures }) {
  const { t } = useTranslation();
  const p = (key: string, values: Record<string, string> = {}) => t(`experiments.warmcity.play.${key}`, values);
  return (
    <Figures
      tiles={[
        { key: "midnight", label: p("midnight"), value: shown.midnight_k, digits: 1, unit: "°C" },
        {
          key: "widest",
          label: p("widest"),
          value: shown.widest_k,
          digits: 1,
          unit: "°C",
          note: p("widest_at", { clock: clock(shown.widest_h) }),
        },
        { key: "stored", label: p("stored"), value: shown.stored_kwh_m2, digits: 1, unit: "kWh/m²" },
        {
          key: "town_share",
          label: p("town_share"),
          value: 100 * shown.town_share,
          digits: 0,
          unit: "%",
          // A deep, shaded street is cooler than the air above by day and takes heat from it too.
          note: shown.town_share > 1 ? p("town_share_air") : undefined,
        },
        { key: "meadow_share", label: p("meadow_share"), value: 100 * shown.meadow_share, digits: 0, unit: "%" },
        { key: "sky", label: p("sky"), value: 100 * shown.sky, digits: 0, unit: "%" },
      ]}
    />
  );
}

function WarmcityPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.warmcity.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [hour, setHour] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(hour, shown);
  const ended = hour >= DAY_H;

  useFrameLoop(running && !ended, (dt) => setHour((now) => Math.min(DAY_H, now + (dt * DAY_H) / DAY_S)));

  // A check case's "Set it up": its street and weather, and the hour at which its figure is read.
  useCheckSetting("warmcity", (setting) => {
    setRunning(false);
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    onSetup({
      walls: n("walls"),
      stone: n("stone"),
      green: n("green"),
      wind_m_s: n("wind_m_s"),
      sun_w_m2: n("sun_w_m2"),
    });
    setHour(settingNumber(setting, "hour", 0));
    return true;
  });

  const setRunningOrAgain = (on: boolean) => {
    if (on && ended) setHour(0);
    setRunning(on);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            onRunningChange={setRunningOrAgain}
            started={hour > 0 && !ended}
          />
          <RestartButton onClick={() => setHour(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} hour={hour} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DayChart hour={hour} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("hour")}
              unit="h"
              value={hour}
              min={0}
              max={DAY_H}
              step={0.25}
              digits={2}
              hint={p("hour_hint")}
              onChange={(v) => setHour(Math.min(DAY_H, Math.max(0, v)))}
            />
          </div>
          <WarmcityControls setup={setup} onChange={(part) => onSetup({ ...setup, ...part })} />
          <WarmcityTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
