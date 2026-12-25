import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StagingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/staging";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LAUNCH_T,
  MOON_KM_S,
  SATURN_STAGES,
  STAGES_MOST,
  type Rocket,
  type StagingFigures,
} from "./simulate/staging";
import { SIDE } from "./stage";
import { StagingComputed, StagingModel, StagingTrick } from "./staging-sections";
import { PayloadChart, SceneView } from "./staging-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: payload and empty weight in per cent, the exhaust in km/s. */
const PAYLOAD = { lowest: 0.1, highest: 10 } as const;
const STRUCTURE = { lowest: 4, highest: 20 } as const;
const EXHAUST = { lowest: 2.5, highest: 4.5 } as const;
/** A stage's burn as drawn, and the rest before the next launch, in s. */
const BURN_S = 3;
const REST_S = 2.5;
/** Half the last digit the status prints: a rocket that reads 9.4 has reached the orbit's 9.4. */
const NEAR = 0.05;

/** The choices of the rocket: a number of stages, or the Saturn V. */
const CHOICES = ["one", "two", "three", "four"] as const;
type Choice = (typeof CHOICES)[number] | "saturn";

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The rocket a check case asks for, over the reader's. */
function rocketFrom(current: Rocket, setting: CheckSetting): Rocket {
  const n = (key: "stages" | "structure" | "payload" | "exhaust_km_s") => settingNumber(setting, key, current[key]);
  return {
    rocket: setting.rocket === "saturn" || setting.rocket === "model" ? setting.rocket : current.rocket,
    tanks: setting.tanks === "keep" || setting.tanks === "drop" ? setting.tanks : current.tanks,
    stages: Math.round(clamp(n("stages"), { lowest: 1, highest: STAGES_MOST })),
    structure: n("structure"),
    payload: n("payload"),
    exhaust_km_s: n("exhaust_km_s"),
  };
}

/** How many stages burn one after the other, whichever rocket it is. */
const stageCount = (r: Rocket) => (r.rocket === "saturn" ? SATURN_STAGES.length : r.stages);

/** What the status says: too slow for an orbit, an orbit, the Moon, or the Saturn V as it flew. */
function verdict(r: Rocket, shown: StagingFigures): "short" | "orbit" | "moon" | "saturn" {
  if (shown.over_km_s < -NEAR) return "short";
  if (r.rocket === "saturn") return "saturn";
  return shown.total_km_s < MOON_KM_S - NEAR ? "orbit" : "moon";
}

/**
 * The rocket that throws itself away (`experiments.staging`): a rocket of one
 * to four stages, or the Saturn V, and how fast it gets with its empty tanks
 * dropped or kept, from the browser port (`simulate/staging.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StagingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.staging as StagingRequest | undefined) ?? null;
  const [chosen, setRocket] = useState<Rocket | null>(null);
  const rocket = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="staging"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.staging.at.pad")}</p>
          <p>{t("experiments.staging.at.flight")}</p>
          <p>{t("experiments.staging.at.you")}</p>
        </>
      }
      whatHappens={<StagingModel />}
      computed={<StagingComputed />}
      sweetSpot={<StagingTrick start={start} />}
    >
      {defaults.isPending || !rocket ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StagingPlay rocket={rocket} onRocket={setRocket} />
      )}
    </ExhibitFrame>
  );
}

/** The three stages burning one after the other, over and over, for the overview. */
export function StagingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.staging as StagingRequest | undefined;
  return start ? <StagingPlay rocket={start} preview paused={paused} /> : <PreviewPending />;
}

/** The page's own rocket: payload, empty weight, exhaust. */
function StagingSliders({ rocket, onRocket }: { rocket: Rocket; onRocket: (next: Rocket) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.staging.play.${key}`);
  const set = (next: Partial<Rocket>) => onRocket({ ...rocket, ...next });
  return (
    <>
      <SliderField
        label={p("payload")}
        unit="t"
        value={rocket.payload * LAUNCH_T}
        min={PAYLOAD.lowest}
        max={PAYLOAD.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("payload_hint")}
        onChange={(v) => set({ payload: clamp(v, PAYLOAD) / LAUNCH_T })}
      />
      <SliderField
        label={p("structure")}
        unit="%"
        value={rocket.structure * 100}
        min={STRUCTURE.lowest}
        max={STRUCTURE.highest}
        step={0.5}
        digits={1}
        marks={[10]}
        hint={p("structure_hint")}
        onChange={(v) => set({ structure: clamp(v, STRUCTURE) / 100 })}
      />
      <SliderField
        label={p("exhaust")}
        unit="km/s"
        value={rocket.exhaust_km_s}
        min={EXHAUST.lowest}
        max={EXHAUST.highest}
        step={0.1}
        digits={1}
        marks={[3.4, 4.5]}
        hint={p("exhaust_hint")}
        onChange={(v) => set({ exhaust_km_s: clamp(v, EXHAUST) })}
      />
    </>
  );
}

function StagingTiles({ shown }: { shown: StagingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.staging.play.${key}`);
  const tonnes = shown.launch_t > 1000 ? 0 : 1;
  return (
    <Figures
      tiles={[
        { key: "total", label: p("total_tile"), value: shown.total_km_s, digits: 1, unit: "km/s" },
        { key: "kept", label: p("kept_tile"), value: shown.kept_km_s, digits: 1, unit: "km/s" },
        { key: "launch", label: p("launch_tile"), value: shown.launch_t, digits: 0, unit: "t" },
        { key: "fuel", label: p("fuel_tile"), value: shown.fuel_t, digits: tonnes, unit: "t" },
        { key: "payload", label: p("payload_tile"), value: shown.payload_t, digits: 1, unit: "t" },
        { key: "dropped", label: p("dropped_tile"), value: shown.dropped_t, digits: 1, unit: "t" },
      ]}
    />
  );
}

function StagingPlay({
  rocket,
  onRocket,
  preview = false,
  paused = false,
}: { rocket: Rocket; onRocket?: (next: Rocket) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const stages = stageCount(rocket);
  const burnt = Math.min(stages, (clock % (stages * BURN_S + REST_S)) / BURN_S);
  const shown = figures(rocket);

  // A check case's "Set it up": which rocket, its tanks and its make-up.
  useCheckSetting("staging", (setting) => {
    if (preview || !onRocket) return false;
    onRocket(rocketFrom(rocket, setting));
    return true;
  });

  const scene = <SceneView rocket={rocket} shown={shown} burnt={burnt} />;
  if (preview || !onRocket) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.staging.play.${key}`, o);
  const saturn = rocket.rocket === "saturn";
  /** Another rocket is launched from the pad. */
  const choose = (choice: Choice) => {
    setClock(0);
    if (choice === "saturn") onRocket({ ...rocket, rocket: "saturn" });
    else onRocket({ ...rocket, rocket: "model", stages: CHOICES.indexOf(choice) + 1 });
  };
  const status = p(`status_${verdict(rocket, shown)}`, {
    v: formatNumber(shown.total_km_s, 1, locale),
    gap: formatNumber(-shown.over_km_s, 1, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("rocket")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={saturn ? "saturn" : CHOICES[rocket.stages - 1]}
            onChange={choose}
            options={[...CHOICES, "saturn" as const].map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {!saturn && (
            <figure className="mx-auto w-full max-w-xl space-y-1">
              <PayloadChart rocket={rocket} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.staging.chart.caption")}
              </figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <Switch
            label={p("drop")}
            description={p("drop_hint")}
            checked={rocket.tanks === "drop"}
            disabled={stages === 1}
            onCheckedChange={(on) => onRocket({ ...rocket, tanks: on ? "drop" : "keep" })}
          />
          {saturn ? (
            <p className="text-sm text-muted">{p("saturn_note")}</p>
          ) : (
            <StagingSliders rocket={rocket} onRocket={onRocket} />
          )}
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <StagingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
