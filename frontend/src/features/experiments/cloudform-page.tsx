import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CloudformRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cloudform";
import { CloudformComputed, CloudformModel, CloudformTrick } from "./cloudform-sections";
import { CrossingChart, SkyView } from "./cloudform-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DEW_C, figures, HEIGHT_M, LAKE_K, TEMP_C, type CloudformFigures, type Setup } from "./simulate/cloudform";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Fast motion: so many metres of height a second. */
const CLIMB_M_S = 500;
/** How far above the fields' base a run ends: the drawing's choice, for the model has no top. */
const GROWN_M = 1500;
/** So long the preview rests on the grown clouds, s. */
const REST_S = 2;
/** The air at the ground that the two buttons set, °C. */
const HUMID = { temp_c: 30, dew_c: 24 } as const;
const DRY = { temp_c: 35, dew_c: 5 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** Where a run ends. */
const topOf = (shown: CloudformFigures) => Math.min(HEIGHT_M[1], shown.land.base_m + GROWN_M);

/**
 * Why clouds are flat below (`experiments.cloudform`): bubbles of air rise from fields and a lake and turn to cloud at their dew point, from
 * the browser port (`simulate/cloudform.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CloudformPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cloudform as CloudformRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cloudform"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cloudform.at.see")}</p>
          <p>{t("experiments.cloudform.at.set")}</p>
        </>
      }
      whatHappens={<CloudformModel />}
      computed={<CloudformComputed />}
      sweetSpot={<CloudformTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CloudformPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bubbles rising into flat clouds, over and over, for the overview. */
export function CloudformPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cloudform as CloudformRequest | undefined;
  return start ? <CloudformLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CloudformLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const top = topOf(figures(start));
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (top / CLIMB_M_S + REST_S)));
  const setup = { ...start, height_m: Math.min(top, clock * CLIMB_M_S) };
  return <SkyView setup={setup} shown={figures(setup)} />;
}

/** The bubbles' climb: Run begins at the ground, or goes on where it was paused; the air may change under way. */
function useClimb(start: Setup) {
  const [setup, setSetup] = useState<Setup>(start);
  const [midway, setMidway] = useState(false);
  const { running, setRunning } = useRunning({ initially: false });
  useFrameLoop(running, (dt) => {
    const top = topOf(figures(setup));
    const next = setup.height_m + dt * CLIMB_M_S;
    if (next >= top) {
      setRunning(false);
      setMidway(false);
    }
    setSetup({ ...setup, height_m: Math.min(top, next) });
  });
  const stand = () => {
    setRunning(false);
    setMidway(false);
  };
  return {
    setup,
    running,
    midway,
    run: (on: boolean) => {
      if (on && !midway) setSetup({ ...setup, height_m: 0 });
      if (on) setMidway(true);
      setRunning(on);
    },
    hold: () => setRunning(false),
    /** The ground's air: the dew point stays at or below the temperature. */
    change: (next: Partial<Setup>) => {
      const air = { ...setup, ...next };
      setSetup({ ...air, dew_c: Math.min(air.dew_c, air.temp_c) });
    },
    /** A height set by hand, or a whole setting: the bubbles stand. */
    place: (next: Partial<Setup>) => {
      stand();
      setSetup({ ...setup, ...next });
    },
  };
}

type Climb = ReturnType<typeof useClimb>;

function CloudformControls({ climb }: { climb: Climb }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cloudform.play.${key}`);
  const { setup, change, place, hold } = climb;
  return (
    <>
      <SliderField
        label={p("temp")}
        unit="°C"
        value={setup.temp_c}
        min={TEMP_C[0]}
        max={TEMP_C[1]}
        step={0.5}
        digits={1}
        onChange={(v) => change({ temp_c: clamp(v, TEMP_C) })}
      />
      <SliderField
        label={p("dew")}
        unit="°C"
        value={setup.dew_c}
        min={DEW_C[0]}
        max={DEW_C[1]}
        step={0.5}
        digits={1}
        hint={p("dew_hint")}
        onChange={(v) => change({ dew_c: clamp(v, DEW_C) })}
      />
      <SliderField
        label={p("lake")}
        unit="K"
        value={setup.lake_k}
        min={LAKE_K[0]}
        max={LAKE_K[1]}
        step={0.5}
        digits={1}
        hint={p("lake_hint")}
        onChange={(v) => change({ lake_k: clamp(v, LAKE_K) })}
      />
      {/* The climb moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={hold}>
        <SliderField
          label={p("height")}
          unit="m"
          value={setup.height_m}
          min={HEIGHT_M[0]}
          max={HEIGHT_M[1]}
          step={50}
          digits={0}
          hint={p("height_hint")}
          onChange={(v) => place({ height_m: clamp(v, HEIGHT_M) })}
        />
      </div>
    </>
  );
}

function CloudformStatus({ setup, shown, running }: { setup: Setup; shown: CloudformFigures; running: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { land } = shown;
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const which = land.base_m === 0 ? "fog" : land.cloudy ? "cloud" : "clear";
  const wide = { height: n(HEIGHT_M[1], 0), temp: n(-35.6, 1) };
  return (
    <StatusLine
      aria-live={running ? "off" : "polite"}
      room={{ at: "experiments.cloudform.play.status", widest: { clear: { ...wide, dew: n(-10, 1) }, cloud: wide } }}
    >
      {t(`experiments.cloudform.play.status.${which}`, {
        height: n(setup.height_m, 0),
        temp: n(land.temp_c, 1),
        dew: n(land.dew_c, 1),
        base: n(land.base_m, 0),
      })}
    </StatusLine>
  );
}

function CloudformTiles({ shown }: { shown: CloudformFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.cloudform.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("base", shown.land.base_m, 0, "m"),
        tile("rule", shown.espy_m, 0, "m"),
        tile("base_c", shown.land.base_c, 1, "°C"),
        tile("lower", shown.step_m, 0, "m"),
        tile("spread", shown.spread_k, 1, "K"),
        tile("humidity", shown.humidity_pct, 0, "%"),
      ]}
    />
  );
}

function CloudformPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cloudform.play.${key}`);
  const climb = useClimb(start);
  const { setup, running, midway, run, change, place } = climb;
  const shown = figures(setup);

  // A check case's "Set it up": the ground's air, the lake's, and the height.
  useCheckSetting("cloudform", (setting) => {
    const n = (key: keyof Setup & string) => settingNumber(setting, key, setup[key]);
    place({ temp_c: n("temp_c"), dew_c: n("dew_c"), lake_k: n("lake_k"), height_m: n("height_m") });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={midway} />
          <Button size="sm" variant="secondary" onClick={() => change(HUMID)}>
            {p("humid")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => change(DRY)}>
            {p("dry")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <SkyView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CrossingChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CloudformStatus setup={setup} shown={shown} running={running} />
          <CloudformControls climb={climb} />
          <CloudformTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
