import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StutterbrakeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stutterbrake";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { endOf, figures, type BrakeFigures, type Drive, type Road, type Run } from "./simulate/stutterbrake";
import { SIDE } from "./stage";
import { StutterbrakeComputed, StutterbrakeModel, StutterbrakeTrick } from "./stutterbrake-sections";
import { SceneView, WheelChart } from "./stutterbrake-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the speed in km/h, the angle in degrees, the obstacle's distance in metres. */
const SPEED_KMH = { lowest: 30, highest: 120 } as const;
const STEER_DEG = { lowest: 0, highest: 8 } as const;
const AHEAD_M = { lowest: 5, highest: 80 } as const;
const ROAD_NAMES: Road[] = ["dry", "wet", "gravel"];
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** How long the preview shows both cars at the end before it begins again, in seconds. */
const PREVIEW_HOLD_S = 2.5;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** When the film of both cars ends. */
const filmEnd = (shown: BrakeFigures) => Math.max(endOf(shown.locked), endOf(shown.antilock));

/** The drive a check case asks for, over the reader's. */
function driveFrom(drive: Drive, setting: CheckSetting): Drive {
  return {
    speed_kmh: settingNumber(setting, "speed_kmh", drive.speed_kmh),
    steer_deg: settingNumber(setting, "steer_deg", drive.steer_deg),
    ahead_m: settingNumber(setting, "ahead_m", drive.ahead_m),
    road: ROAD_NAMES.find((road) => road === setting.road) ?? drive.road,
  };
}

/**
 * Braking without a skid (`experiments.stutterbrake`): two cars brake for the same obstacle and steer round it, one with locked
 * wheels, one with an antilock system, from the browser port (`simulate/stutterbrake.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StutterbrakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.stutterbrake as StutterbrakeRequest | undefined) ?? null;
  const [chosen, setDrive] = useState<Drive | null>(null);
  const drive = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="stutterbrake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stutterbrake.at.cars")}</p>
          <p>{t("experiments.stutterbrake.at.you")}</p>
          <p>{t("experiments.stutterbrake.at.no_advice")}</p>
        </>
      }
      whatHappens={<StutterbrakeModel />}
      computed={<StutterbrakeComputed />}
      sweetSpot={<StutterbrakeTrick drive={start} />}
    >
      {defaults.isPending || !drive ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StutterbrakePlay drive={drive} onDrive={setDrive} />
      )}
    </ExhibitFrame>
  );
}

/** Both cars braking for the obstacle, again and again, for the overview. */
export function StutterbrakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const drive = defaults.data?.stutterbrake as StutterbrakeRequest | undefined;
  const shown = useMemo(() => (drive ? figures(drive) : null), [drive]);
  const loop = shown ? filmEnd(shown) + PREVIEW_HOLD_S : 1;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % loop));
  return drive && shown ? <SceneView drive={drive} shown={shown} time={clock} /> : <PreviewPending />;
}

/** The speed, the angle steered and how far ahead the obstacle stands. */
function StutterbrakeSliders({ drive, onDrive }: { drive: Drive; onDrive: (next: Partial<Drive>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stutterbrake.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={drive.speed_kmh}
        min={SPEED_KMH.lowest}
        max={SPEED_KMH.highest}
        step={5}
        digits={0}
        marks={[50, 80]}
        hint={p("speed_hint")}
        onChange={(v) => onDrive({ speed_kmh: clamp(v, SPEED_KMH) })}
      />
      <SliderField
        label={p("steer")}
        unit="°"
        value={drive.steer_deg}
        min={STEER_DEG.lowest}
        max={STEER_DEG.highest}
        step={1}
        digits={0}
        hint={p("steer_hint")}
        onChange={(v) => onDrive({ steer_deg: clamp(v, STEER_DEG) })}
      />
      <SliderField
        label={p("ahead")}
        unit="m"
        value={drive.ahead_m}
        min={AHEAD_M.lowest}
        max={AHEAD_M.highest}
        step={1}
        digits={0}
        hint={p("ahead_hint")}
        onChange={(v) => onDrive({ ahead_m: clamp(v, AHEAD_M) })}
      />
    </>
  );
}

/** What became of both cars, and the figures, under the sliders. */
function StutterbrakeReadout({ shown, over }: { shown: BrakeFigures; over: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.stutterbrake.play.${key}`, o);
  const says = (car: "locked" | "antilock", run: Run) =>
    p(`status.${car}.${run.outcome}`, {
      side: formatNumber(run.side_m, 1, locale),
      way: formatNumber(run.stop_m, 1, locale),
      kmh: formatNumber(run.reach_kmh, 1, locale),
    });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {over ? `${says("locked", shown.locked)} ${says("antilock", shown.antilock)}` : p("status.drive")}
      </p>
      <Figures
        tiles={[
          { key: "locked_side", label: p("locked_side_tile"), value: shown.locked.side_m, digits: 1, unit: "m" },
          { key: "antilock_side", label: p("antilock_side_tile"), value: shown.antilock.side_m, digits: 1, unit: "m" },
          { key: "locked_way", label: p("locked_way_tile"), value: shown.locked.stop_m, digits: 1, unit: "m" },
          { key: "antilock_way", label: p("antilock_way_tile"), value: shown.antilock.stop_m, digits: 1, unit: "m" },
          { key: "lock", label: p("lock_tile"), value: shown.locked.lock_s, digits: 2, unit: "s" },
          { key: "rate", label: p("rate_tile"), value: shown.antilock.per_second, digits: 1, unit: "1/s" },
          { key: "longer", label: p("longer_tile"), value: shown.longer_pc, digits: 0, unit: "%" },
        ]}
      />
      <p className="text-caption text-muted">
        {p("note", {
          times: formatNumber(shown.antilock.releases, 0, locale),
          hold: formatNumber(shown.hold_nm, 0, locale),
        })}
      </p>
    </>
  );
}

function StutterbrakePlay({ drive, onDrive }: { drive: Drive; onDrive: (next: Drive) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = useMemo(() => figures(drive), [drive]);
  const end = filmEnd(shown);
  const over = clock >= end;

  useFrameLoop(running && !over, (dt) => setClock((c) => Math.min(end, c + dt * speed)));

  /** Run at the end begins again. */
  const run = (on: boolean) => {
    if (on && over) setClock(0);
    setRunning(on);
  };

  /** Any change sends both cars back to where the pedals go down. */
  const change = (next: Partial<Drive>) => {
    setClock(0);
    onDrive({ ...drive, ...next });
  };

  // A check case's "Set it up": its drive, driven to the end at once.
  useCheckSetting("stutterbrake", (setting) => {
    const next = driveFrom(drive, setting);
    onDrive(next);
    setClock(filmEnd(figures(next)));
    return true;
  });

  const p = (key: string) => t(`experiments.stutterbrake.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={clock > 0 && !over} />
          <RestartButton onClick={() => setClock(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("road")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={drive.road}
            onChange={(road: Road) => change({ road })}
            options={ROAD_NAMES.map((road) => ({ value: road, label: p(`roads.${road}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView drive={drive} shown={shown} time={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WheelChart drive={drive} shown={shown} time={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stutterbrake.chart.wheels_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StutterbrakeSliders drive={drive} onDrive={change} />
          <StutterbrakeReadout shown={shown} over={over} />
        </div>
      </div>
    </WidgetCard>
  );
}
