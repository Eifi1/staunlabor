import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CoolroofRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/coolroof";
import { CoolroofComputed, CoolroofModel, CoolroofTrick } from "./coolroof-sections";
import { DayChart, SceneView, TRUSTED_C, degrees } from "./coolroof-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type CoolroofFigures, type Roof } from "./simulate/coolroof";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The roofs to choose from: the barium sulphate paint of the source, and two of the review's table III, "White coating on
 *  shingle" and "Generic black shingle". */
const PAINTS = {
  special: { reflects: 0.981, emits: 0.95 },
  ordinary: { reflects: 0.71, emits: 0.91 },
  black: { reflects: 0.05, emits: 0.91 },
} as const;
type Paint = keyof typeof PAINTS;
const PAINT_NAMES: readonly Paint[] = ["special", "ordinary", "black"];

/** The sliders: which of the roof's numbers, in which unit, how many of them make one of the model's, from where to where, in
 *  which steps. */
const SLIDERS: readonly {
  key: Exclude<keyof Roof, "film">;
  unit: string;
  per: number;
  ends: readonly [number, number];
  step: number;
  digits: number;
}[] = [
  { key: "reflects", unit: "%", per: 100, ends: [0, 100], step: 0.1, digits: 1 },
  { key: "emits", unit: "%", per: 100, ends: [5, 100], step: 1, digits: 0 },
  { key: "noon_w_m2", unit: "W/m²", per: 1, ends: [200, 1100], step: 10, digits: 0 },
  { key: "air_c", unit: "°C", per: 1, ends: [20, 45], step: 0.5, digits: 1 },
  { key: "humidity_pct", unit: "%", per: 1, ends: [20, 100], step: 1, digits: 0 },
  { key: "wind_m_s", unit: "m/s", per: 1, ends: [0, 8], step: 0.1, digits: 1 },
];

/** The day begins at midnight, the page at noon; a whole day passes in so many seconds. */
const NOON_H = 12;
const DAY_H = 24;
const DAY_S = 16;
/** Closer to the air than this the roof counts as equally warm, °C: the page shows tenths. */
const SAME_K = 0.05;

/** The roof a check case asks for, over the reader's. */
function roofFrom(setting: CheckSetting, now: Roof): Roof {
  const n = (key: Exclude<keyof Roof, "film">) => settingNumber(setting, key, now[key]);
  return {
    reflects: n("reflects"),
    emits: n("emits"),
    noon_w_m2: n("noon_w_m2"),
    air_c: n("air_c"),
    humidity_pct: n("humidity_pct"),
    wind_m_s: n("wind_m_s"),
    film: setting.film === "yes",
  };
}

/**
 * A roof cooler than the air in full sun (`experiments.coolroof`): the heat balance of a roof under a clear sky over a drawn day,
 * from the browser port (`simulate/coolroof.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function CoolroofPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.coolroof as CoolroofRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Roof | null>(null);
  const roof = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="coolroof"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coolroof.at.roof")}</p>
          <p>{t("experiments.coolroof.at.page")}</p>
        </>
      }
      whatHappens={<CoolroofModel />}
      computed={<CoolroofComputed />}
      sweetSpot={<CoolroofTrick roof={roof} />}
    >
      {defaults.isPending || !roof ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CoolroofPlay roof={roof} onRoof={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The roof through its day, for the overview. */
export function CoolroofPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coolroof as CoolroofRequest | undefined;
  return start ? <CoolroofLoop roof={start} paused={paused} /> : <PreviewPending />;
}

function CoolroofLoop({ roof, paused = false }: { roof: Roof } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((now) => now + dt));
  const hour = (NOON_H + (seconds * DAY_H) / DAY_S) % DAY_H;
  return <SceneView roof={roof} hour={hour} shown={figures(roof, hour)} />;
}

/** Whether the roof is colder or warmer than the air, by day or at night, and whether dew would settle on it. */
function useStatus(roof: Roof, shown: CoolroofFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.coolroof.play.status.${key}`, values);
  const warmer = shown.surface_c - roof.air_c;
  if (shown.surface_c > TRUSTED_C) return s("beyond");
  if (Math.abs(warmer) < SAME_K) return s("same");
  // Without sun it is always the cooler one: even the dampest sky sends a little less than the roof would.
  const cooler = shown.sun_w_m2 > 0 ? "day" : "night";
  const says = s(warmer > 0 ? "warmer" : cooler, { apart: formatNumber(Math.abs(warmer), 1, locale) });
  return shown.surface_c < shown.dew_c ? `${says} ${s("dew", { dew: degrees(shown.dew_c, locale) })}` : says;
}

function CoolroofControls({ roof, onChange }: { roof: Roof; onChange: (next: Partial<Roof>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolroof.play.${key}`);
  const paint = PAINT_NAMES.find((k) => PAINTS[k].reflects === roof.reflects && PAINTS[k].emits === roof.emits);
  return (
    <>
      <ToggleGroup
        label={p("paint")}
        labelPlacement="above"
        size="sm"
        value={paint ?? ""}
        onChange={(v: string) => onChange(PAINTS[v as Paint])}
        options={PAINT_NAMES.map((value) => ({ value: value as string, label: p(value) }))}
      />
      {SLIDERS.map(({ key, unit, per, ends: [lo, hi], step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={Number((roof[key] * per).toFixed(4))}
          min={lo}
          max={hi}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          readoutClassName={key === "noon_w_m2" ? "w-36" : undefined}
          onChange={(v) => onChange({ ...roof, [key]: Math.min(hi, Math.max(lo, v)) / per })}
        />
      ))}
      <Switch
        label={p("film")}
        description={p("film_hint")}
        checked={roof.film}
        onCheckedChange={(film) => onChange({ film })}
      />
    </>
  );
}

function CoolroofTiles({ roof, shown }: { roof: Roof; shown: CoolroofFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolroof.play.${key}`);
  const least = shown.least_reflects;
  const beyond = shown.surface_c > TRUSTED_C;
  return (
    <Figures
      tiles={[
        {
          key: "apart",
          label: p("apart"),
          value: beyond ? null : shown.surface_c - roof.air_c,
          digits: 1,
          unit: "°C",
          note: beyond ? p("apart_beyond") : undefined,
        },
        { key: "absorbed", label: p("absorbed"), value: shown.absorbed_w_m2, digits: 0, unit: "W/m²" },
        {
          key: "through",
          label: p("through"),
          value: shown.spare_w_m2 + shown.absorbed_w_m2,
          digits: 0,
          unit: "W/m²",
        },
        {
          key: "least",
          label: p("least"),
          value: least === null ? null : 100 * least,
          digits: 1,
          unit: "%",
          note: least === null ? p("least_any") : undefined,
        },
        { key: "sky", label: p("sky"), value: 100 * shown.sky_share, digits: 0, unit: "%" },
        { key: "dew", label: p("dew"), value: shown.dew_c, digits: 1, unit: "°C" },
      ]}
    />
  );
}

function CoolroofPlay({ roof, onRoof }: { roof: Roof; onRoof: (next: Roof) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolroof.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [hour, setHour] = useState<number>(NOON_H);
  const shown = figures(roof, hour);
  const status = useStatus(roof, shown);
  const ended = hour >= DAY_H;

  useFrameLoop(running && !ended, (dt) => setHour((now) => Math.min(DAY_H, now + (dt * DAY_H) / DAY_S)));

  // A check case's "Set it up": its roof and weather, and the hour at which its figure is read.
  useCheckSetting("coolroof", (setting) => {
    setRunning(false);
    onRoof(roofFrom(setting, roof));
    setHour(settingNumber(setting, "hour", NOON_H));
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
            started={hour !== NOON_H && !ended}
          />
          <RestartButton onClick={() => setHour(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView roof={roof} hour={hour} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DayChart roof={roof} ordinary={{ ...roof, ...PAINTS.ordinary }} hour={hour} />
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
          <CoolroofControls roof={roof} onChange={(part) => onRoof({ ...roof, ...part })} />
          <CoolroofTiles roof={roof} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
