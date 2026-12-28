import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WinterrangeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/winterrange";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Drive, type WinterrangeFigures } from "./simulate/winterrange";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WinterrangeComputed, WinterrangeModel, WinterrangeTrick } from "./winterrange-sections";
import { RoadView, TripChart } from "./winterrange-views";

type Heating = "plain" | "pump";

const SLIDERS = {
  outside_c: { min: -20, max: 20, step: 1, digits: 0, unit: "°C" },
  trip_km: { min: 2, max: 200, step: 1, digits: 0, unit: "km" },
  speed_km_h: { min: 20, max: 130, step: 5, digits: 0, unit: "km/h" },
  cabin_c: { min: 15, max: 25, step: 1, digits: 0, unit: "°C" },
} as const;
type Key = keyof typeof SLIDERS;
const KEYS = Object.keys(SLIDERS) as Key[];

/** How long the summer's car is on its way on the screen, s, and how long the preview then stands. */
const FILM_S = 7;
const REST_S = 2;

const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** What a check case asks for, over the reader's; its two switches are naught or one. */
function setupFrom(now: Drive, setting: CheckSetting): Drive {
  const n = (key: Key) => settingNumber(setting, key, now[key]);
  return {
    outside_c: n("outside_c"),
    trip_km: n("trip_km"),
    speed_km_h: n("speed_km_h"),
    cabin_c: n("cabin_c"),
    pump: settingNumber(setting, "pump", Number(now.pump)) > 0,
    preheated: settingNumber(setting, "preheated", Number(now.preheated)) > 0,
  };
}

/** How far the battery goes, what the heating has to do with it, and whether the car gets warm or empty on one trip. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Drive,
  f: WinterrangeFigures,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.winterrange.play.status.${key}`, values);
  const range = n(f.range_km, 0);
  const summer = n(f.summer_km, 0);
  // Judged as the numbers are written, so that the sentence never compares two that read the same.
  if (range === summer) return s("same", { range });
  const said = [s("less", { temperature: n(setup.outside_c, 0), range, summer, percent: n(100 * f.loss, 0) })];
  const heating = f.now.holding_kwh + f.now.warming_kwh;
  if (heating > 0) {
    said.push(s("heating", { more: n(f.now.total_kwh - f.summer.total_kwh, 1), heating: n(heating, 1) }));
  } else said.push(s("unheated"));
  if (f.one_go) said.push(s("one_go"));
  else if (Math.round(f.end_c) < Math.round(setup.cabin_c)) said.push(s("cold", { cabin: n(f.end_c, 0) }));
  return said.join(" ");
}

/**
 * The electric car in winter (`experiments.winterrange`): the same car with the same battery on a summer's day and in the cold, from the
 * browser port (`simulate/winterrange.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WinterrangePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.winterrange as WinterrangeRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Drive | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="winterrange"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.winterrange.at.cars")}</p>
          <p>{t("experiments.winterrange.at.set")}</p>
        </>
      }
      whatHappens={<WinterrangeModel />}
      computed={<WinterrangeComputed />}
      sweetSpot={<WinterrangeTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WinterrangePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Both cars driving until their batteries are empty, again and again, for the overview. */
export function WinterrangePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.winterrange as WinterrangeRequest | undefined;
  return start ? <WinterrangeLoop setup={start} paused={paused} /> : <PreviewPending />;
}

function WinterrangeLoop({ setup, paused = false }: { setup: Drive } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (FILM_S + REST_S)));
  return <RoadView setup={setup} driven={(clock / FILM_S) * figures(setup).summer_km} />;
}

/** The sliders, and how the cabin is warmed. */
function Settings({ setup, onSetup }: { setup: Drive; onSetup: (next: Drive) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.winterrange.play.${key}`);
  return (
    <>
      {KEYS.map((key) => (
        <SliderField
          key={key}
          {...SLIDERS[key]}
          label={p(key)}
          hint={p(`${key}_hint`)}
          value={setup[key]}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, SLIDERS[key]) })}
        />
      ))}
      <ToggleGroup
        label={p("heating")}
        labelPlacement="above"
        size="sm"
        value={setup.pump ? "pump" : "plain"}
        onChange={(v: Heating) => onSetup({ ...setup, pump: v === "pump" })}
        options={[
          { value: "plain", label: p("plain") },
          { value: "pump", label: p("pump") },
        ]}
      />
      <Switch
        label={p("preheated")}
        description={p("preheated_hint")}
        checked={setup.preheated}
        onCheckedChange={(on: boolean) => onSetup({ ...setup, preheated: on })}
      />
    </>
  );
}

function WinterrangePlay({ setup, onSetup }: { setup: Drive; onSetup: (next: Drive) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  /** How far the cars have driven, km; none while they stand where their batteries were empty. */
  const [driven, setDriven] = useState<number | null>(null);
  const f = figures(setup);

  useFrameLoop(running, (dt) => {
    const next = (driven ?? 0) + (dt / FILM_S) * f.summer_km;
    if (next < f.summer_km) return setDriven(next);
    setRunning(false);
    setDriven(null);
  });

  /** From the start, or on from where they stood; for a reader who asked for reduced motion the end stays, as it is drawn already. */
  const go = (next: boolean) => {
    if (next && driven === null) {
      if (!startsRunning()) return;
      setDriven(0);
    }
    setRunning(next);
  };
  const change = (next: Drive) => {
    setRunning(false);
    setDriven(null);
    onSetup(next);
  };

  // A check case's "Set it up": its weather, trip and heating.
  useCheckSetting("winterrange", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.winterrange.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={go} started={driven !== null} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RoadView setup={setup} driven={driven ?? undefined} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TripChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.winterrange.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, setup, f, locale)}
          </p>
          <Settings setup={setup} onSetup={change} />
          <Figures
            tiles={[
              { key: "warming", label: p("warming"), value: f.trip_warming_kwh, digits: 2, unit: "kWh" },
              { key: "holding", label: p("holding"), value: f.hold_kw, digits: 2, unit: "kW" },
              { key: "minutes", label: p("minutes"), value: f.warm_min, digits: 0, unit: "min" },
              { key: "end", label: p("end"), value: f.end_c, digits: 0, unit: "°C" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
