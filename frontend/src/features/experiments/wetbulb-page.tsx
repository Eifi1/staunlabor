import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WetbulbRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wetbulb";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  AIR_C,
  figures,
  HEAT_W,
  HUMIDITY_PCT,
  SKIN_C,
  SWEAT_L_H,
  type Setup,
  type WetbulbFigures,
} from "./simulate/wetbulb";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WetbulbComputed, WetbulbModel, WetbulbTrick } from "./wetbulb-sections";
import { AirChart, SceneView } from "./wetbulb-views";

/** Three airs to compare: °C and %. The first two differ only in their humidity. */
const AIRS = [
  { air_c: 35, humidity_pct: 40 },
  { air_c: 35, humidity_pct: 90 },
  { air_c: 45, humidity_pct: 10 },
] as const;
/** The preview's humidity: most of the sweat runs. */
const PREVIEW_PCT = 90;
/** The drops as the page opens, so many seconds into their fall: none waits at the neck. */
const BEGUN_S = 5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

const setupOf = (start: WetbulbRequest): Setup => ({
  air_c: start.air_c,
  humidity_pct: start.humidity_pct,
  heat_w: start.heat_w,
  skin_c: start.skin_c,
  sweat_l_h: start.sweat_l_h,
});

/** The air and the person a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    air_c: n("air_c"),
    humidity_pct: n("humidity_pct"),
    heat_w: n("heat_w"),
    skin_c: n("skin_c"),
    sweat_l_h: n("sweat_l_h"),
  };
}

/**
 * Why 35 degrees are not 35 degrees (`experiments.wetbulb`): a person in hot air, whose sweat
 * cools where it evaporates and only runs where the air is too damp, from the browser port
 * (`simulate/wetbulb.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function WetbulbPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.wetbulb as WetbulbRequest | undefined;
  const start = sent ? setupOf(sent) : null;
  return (
    <ExhibitFrame
      exhibit="wetbulb"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wetbulb.at.room")}</p>
          <p>{t("experiments.wetbulb.at.play")}</p>
        </>
      }
      whatHappens={<WetbulbModel />}
      computed={<WetbulbComputed />}
      sweetSpot={<WetbulbTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WetbulbPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Damp air of 35 °C, the sweat running, for the overview. */
export function WetbulbPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.wetbulb as WetbulbRequest | undefined;
  return sent ? (
    <RunningPreview setup={{ ...setupOf(sent), humidity_pct: PREVIEW_PCT }} paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function RunningPreview({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(BEGUN_S);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  return <SceneView setup={setup} shown={figures(setup)} t={clock} />;
}

/** The air's temperature and humidity, the heat the body makes, its skin and how much it can sweat. */
function WetbulbSliders({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: WetbulbFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wetbulb.play.${key}`);
  return (
    <>
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={0.5}
        digits={1}
        marks={[setup.skin_c]}
        hint={p("air_hint")}
        onChange={(v) => onSetup({ ...setup, air_c: clamp(v, AIR_C) })}
      />
      <SliderField
        label={p("humidity")}
        unit="%"
        value={setup.humidity_pct}
        min={HUMIDITY_PCT[0]}
        max={HUMIDITY_PCT[1]}
        step={1}
        digits={0}
        marks={shown.limit_pct !== null && shown.limit_pct > HUMIDITY_PCT[0] ? [shown.limit_pct] : []}
        hint={p("humidity_hint")}
        onChange={(v) => onSetup({ ...setup, humidity_pct: clamp(v, HUMIDITY_PCT) })}
      />
      <SliderField
        label={p("heat")}
        unit="W"
        value={setup.heat_w}
        min={HEAT_W[0]}
        max={HEAT_W[1]}
        step={1}
        digits={0}
        marks={[90, 159, 260]}
        hint={p("heat_hint")}
        onChange={(v) => onSetup({ ...setup, heat_w: clamp(v, HEAT_W) })}
      />
      <SliderField
        label={p("sweat")}
        unit={p("per_hour")}
        value={setup.sweat_l_h}
        min={SWEAT_L_H[0]}
        max={SWEAT_L_H[1]}
        step={0.05}
        digits={2}
        marks={[0.5]}
        hint={p("sweat_hint")}
        onChange={(v) => onSetup({ ...setup, sweat_l_h: clamp(v, SWEAT_L_H) })}
      />
      <SliderField
        label={p("skin")}
        unit="°C"
        value={setup.skin_c}
        min={SKIN_C[0]}
        max={SKIN_C[1]}
        step={0.1}
        digits={1}
        marks={[35]}
        hint={p("skin_hint")}
        onChange={(v) => onSetup({ ...setup, skin_c: clamp(v, SKIN_C) })}
      />
    </>
  );
}

/** What the sweat does in words, and the figures. */
function WetbulbReadout({ shown }: { shown: WetbulbFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.wetbulb.play.${key}`, o);
  const n = (v: number) => formatNumber(v, 2, locale);
  const litres = p("per_hour");
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${shown.kind}`, {
          sweat: n(shown.sweat_l_h),
          evaporated: n(shown.evaporated_l_h),
          warming: n(shown.warming_k_h),
        })}
      </p>
      <Figures
        tiles={[
          { key: "wet", label: p("wet_tile"), value: shown.wet_c, digits: 1, unit: "°C" },
          { key: "gained", label: p("gained_tile"), value: shown.gained_w, digits: 0, unit: "W" },
          { key: "most", label: p("most_tile"), value: shown.most_w, digits: 0, unit: "W" },
          { key: "evaporated", label: p("evaporated_tile"), value: shown.evaporated_l_h, digits: 2, unit: litres },
          { key: "runs", label: p("runs_tile"), value: shown.runs_l_h, digits: 2, unit: litres },
          {
            key: "warming",
            label: p("warming_tile"),
            value: shown.warming_k_h,
            digits: 2,
            unit: p("degrees_per_hour"),
          },
          {
            key: "limit",
            label: p("limit_tile"),
            value: shown.limit_pct,
            digits: 0,
            unit: "%",
            note: shown.limit_pct === null ? p("no_limit") : undefined,
          },
          {
            key: "deadly",
            label: p("deadly_tile"),
            value: shown.deadly_pct,
            digits: 0,
            unit: "%",
            note: shown.deadly_pct === null ? p("too_cool") : undefined,
          },
        ]}
      />
    </>
  );
}

function WetbulbPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  const [clock, setClock] = useState(BEGUN_S);
  const { running, setRunning } = useRunning({});
  const shown = figures(setup);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its air and its person.
  useCheckSetting("wetbulb", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.wetbulb.play.${key}`);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > BEGUN_S} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {AIRS.map((air) => (
            <Button
              key={`${air.air_c}-${air.humidity_pct}`}
              variant="secondary"
              size="sm"
              onClick={() => setSetup({ ...setup, ...air })}
            >
              {`${n(air.air_c)} °C, ${n(air.humidity_pct)} %`}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} t={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <AirChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wetbulb.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WetbulbSliders setup={setup} onSetup={setSetup} shown={shown} />
          <WetbulbReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
