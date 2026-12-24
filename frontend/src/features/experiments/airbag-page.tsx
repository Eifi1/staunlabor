import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AirbagRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AirbagComputed, AirbagModel, AirbagTrick } from "./airbag-sections";
import { SceneView, TimeChart } from "./airbag-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/airbag";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, HOLDS, type Crash, type CrashFigures, type Hold } from "./simulate/airbag";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. An airbag for belted people opens from about 26 km/h (IIHS), so the speed starts above. */
const KMH = { lowest: 30, highest: 100 } as const;
const CRUMPLE_CM = { lowest: 5, highest: 80 } as const;
const SLACK_CM = { lowest: 0, highest: 10 } as const;
/** How many times slower than the real crash the page plays; the texts say thirty. */
const SLOWER = 30;
/** How long the preview shows the car standing before it begins again, in seconds of the clock. */
const PREVIEW_HOLD_S = 2.5 / SLOWER;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** When car and dummy both stand. */
const endOf = (shown: CrashFigures) => Math.max(shown.car_s, shown.person_s);

/** The crash a check case asks for, over the reader's. */
function crashFrom(crash: Crash, setting: CheckSetting): Crash {
  const n = (key: "kmh" | "crumple_m" | "slack_m") => settingNumber(setting, key, crash[key]);
  return {
    kmh: n("kmh"),
    crumple_m: n("crumple_m"),
    slack_m: n("slack_m"),
    hold: HOLDS.find((hold) => hold === setting.hold) ?? crash.hold,
  };
}

/**
 * Stopping in a tenth of a second (`experiments.airbag`): a car crumples against a
 * wall and a dummy is stopped in it, from the browser port (`simulate/airbag.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function AirbagPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.airbag as AirbagRequest | undefined) ?? null;
  const [chosen, setCrash] = useState<Crash | null>(null);
  const crash = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="airbag"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.airbag.at.crash")}</p>
          <p>{t("experiments.airbag.at.hold")}</p>
          <p>{t("experiments.airbag.at.g")}</p>
        </>
      }
      whatHappens={<AirbagModel />}
      computed={<AirbagComputed />}
      sweetSpot={<AirbagTrick crash={crash} />}
    >
      {defaults.isPending || !crash ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AirbagPlay crash={crash} onCrash={setCrash} />
      )}
    </ExhibitFrame>
  );
}

/** The crash with belt and airbag, again and again, for the overview. */
export function AirbagPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.airbag as AirbagRequest | undefined;
  const crash: Crash | null = start ? { ...start, hold: "bag" } : null;
  const end = crash ? endOf(figures(crash)) : 1;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt / SLOWER) % (end + PREVIEW_HOLD_S)));
  return crash ? <SceneView crash={crash} shown={figures(crash)} time={Math.min(clock, end)} /> : <PreviewPending />;
}

/** The crumple way, the belt's slack and the speed. */
function AirbagSliders({ crash, onCrash }: { crash: Crash; onCrash: (next: Partial<Crash>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.airbag.play.${key}`);
  return (
    <>
      <SliderField
        label={p("crumple")}
        unit="cm"
        value={100 * crash.crumple_m}
        min={CRUMPLE_CM.lowest}
        max={CRUMPLE_CM.highest}
        step={5}
        digits={0}
        marks={[45]}
        hint={p("crumple_hint")}
        onChange={(v) => onCrash({ crumple_m: clamp(v, CRUMPLE_CM) / 100 })}
      />
      <SliderField
        label={p("slack")}
        unit="cm"
        value={100 * crash.slack_m}
        min={SLACK_CM.lowest}
        max={SLACK_CM.highest}
        step={1}
        digits={0}
        marks={[5]}
        hint={p("slack_hint")}
        onChange={(v) => onCrash({ slack_m: clamp(v, SLACK_CM) / 100 })}
      />
      <SliderField
        label={p("kmh")}
        unit="km/h"
        value={crash.kmh}
        min={KMH.lowest}
        max={KMH.highest}
        step={5}
        digits={0}
        marks={[50, 80]}
        hint={p("kmh_hint")}
        onChange={(v) => onCrash({ kmh: clamp(v, KMH) })}
      />
    </>
  );
}

/** What holds the dummy. */
function HoldChoice({ crash, onCrash }: { crash: Crash; onCrash: (next: Partial<Crash>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.airbag.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("hold")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={crash.hold}
        onChange={(hold: Hold) => onCrash({ hold })}
        options={HOLDS.map((hold) => ({ value: hold, label: p(`holds.${hold}`) }))}
      />
      <p className="text-caption text-muted">{p(`holds.${crash.hold}_note`)}</p>
    </div>
  );
}

/** What is seen, and the figures, under the sliders. */
function AirbagReadout({ crash, shown, over }: { crash: Crash; shown: CrashFigures; over: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.airbag.play.${key}`, o);
  const ending = crash.hold === "none" ? "none" : "held";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${over ? ending : "start"}`, {
          g: formatNumber(shown.person_g, 0, locale),
          way: formatNumber(100 * shown.way_m, 1, locale),
          u: formatNumber(shown.caught_kmh, 0, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "person", label: p("person_tile"), value: shown.person_g, digits: 1, unit: "g" },
          { key: "car", label: p("car_tile"), value: shown.car_g, digits: 1, unit: "g" },
          { key: "way", label: p("way_tile"), value: 100 * shown.way_m, digits: 1, unit: "cm" },
          { key: "caught", label: p("caught_tile"), value: shown.caught_kmh, digits: 0, unit: "km/h" },
          { key: "stop", label: p("stop_tile"), value: 1000 * shown.person_s, digits: 0, unit: "ms" },
          { key: "fall", label: p("fall_tile"), value: shown.fall_m, digits: 1, unit: "m" },
        ]}
      />
    </>
  );
}

function AirbagPlay({ crash, onCrash }: { crash: Crash; onCrash: (next: Crash) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(0);
  const shown = figures(crash);
  const end = endOf(shown);
  const over = clock >= end;

  useFrameLoop(running && !over, (dt) => setClock((c) => Math.min(end, c + dt / SLOWER)));

  /** Any change sends the car back to where it touches the wall. */
  const change = (next: Partial<Crash>) => {
    setClock(0);
    onCrash({ ...crash, ...next });
  };

  // A check case's "Set it up": its crash, played to the end at once.
  useCheckSetting("airbag", (setting) => {
    const next = crashFrom(crash, setting);
    onCrash(next);
    setClock(endOf(figures(next)));
    return true;
  });

  const p = (key: string) => t(`experiments.airbag.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <HoldChoice crash={crash} onCrash={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView crash={crash} shown={shown} time={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {(["speed", "g"] as const).map((of) => (
            <figure key={of} className="mx-auto w-full max-w-xl space-y-1">
              <TimeChart crash={crash} shown={shown} time={clock} of={of} />
              <figcaption className="text-center text-caption text-muted">
                {t(`experiments.airbag.chart.${of}_caption`)}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className={SIDE.column}>
          <AirbagSliders crash={crash} onCrash={change} />
          <AirbagReadout crash={crash} shown={shown} over={over} />
        </div>
      </div>
    </WidgetCard>
  );
}
