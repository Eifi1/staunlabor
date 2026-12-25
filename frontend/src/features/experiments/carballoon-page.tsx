import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CarballoonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CarballoonComputed, CarballoonModel, CarballoonTrick } from "./carballoon-sections";
import { CarView, SwingChart } from "./carballoon-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/carballoon";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { AFTER_S, figures, track, type CarballoonFigures, type Drive } from "./simulate/carballoon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Drives one press sets, by their acceleration, m/s². */
const DRIVES = { gentle: 1.2, brisk: 3, brake: -6, steady: 0 } as const;
type DriveName = keyof typeof DRIVES;
const DRIVE_NAMES = Object.keys(DRIVES) as DriveName[];

/** The sliders' ends: m/s², seconds, metres. */
const ACCEL = [-6, 6] as const;
const PUSH = [1, 10] as const;
const STRING = [0.4, 0.7] as const;
const DIAMETER = [0.24, 0.4] as const;
const SPEEDS = [1, 0.25] as const;
/** The preview: a stronger push, so that the card shows it. */
const PREVIEW_MS2 = 4;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * The balloon that leans forwards (`experiments.carballoon`): a helium balloon and a hanging ball in a car that speeds up
 * or brakes, from the browser port (`simulate/carballoon.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function CarballoonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.carballoon as CarballoonRequest | undefined;
  const shown = useMemo(() => (start ? figures(start) : null), [start]);
  return (
    <ExhibitFrame
      exhibit="carballoon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.carballoon.at.seat")}</p>
          <p>{t("experiments.carballoon.at.balloon")}</p>
          <p>{t("experiments.carballoon.at.you")}</p>
        </>
      }
      whatHappens={<CarballoonModel />}
      computed={<CarballoonComputed />}
      sweetSpot={<CarballoonTrick start={start} shown={shown} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CarballoonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The car setting off, again and again, for the overview. */
export function CarballoonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.carballoon as CarballoonRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Drive } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const drive = useMemo(() => ({ ...start, accel_ms2: PREVIEW_MS2 }), [start]);
  const shown = useMemo(() => figures(drive), [drive]);
  const swung = useMemo(() => track(drive), [drive]);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (drive.push_s + AFTER_S)));
  return <CarView drive={drive} shown={shown} swung={swung} clock={clock} />;
}

/** The acceleration, how long it lasts, the strings and the balloon. */
function DriveSliders({ drive, onChange }: { drive: Drive; onChange: (change: Partial<Drive>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.carballoon.play.${key}`);
  return (
    <>
      <SliderField
        label={p("accel")}
        unit="m/s²"
        value={drive.accel_ms2}
        min={ACCEL[0]}
        max={ACCEL[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("accel_hint")}
        onChange={(v) => onChange({ accel_ms2: clamp(v, ACCEL) })}
      />
      <SliderField
        label={p("push")}
        unit="s"
        value={drive.push_s}
        min={PUSH[0]}
        max={PUSH[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ push_s: clamp(v, PUSH) })}
      />
      <SliderField
        label={p("string")}
        unit="m"
        value={drive.string_m}
        min={STRING[0]}
        max={STRING[1]}
        step={0.05}
        digits={2}
        hint={p("string_hint")}
        onChange={(v) => onChange({ string_m: clamp(v, STRING) })}
      />
      <SliderField
        label={p("diameter")}
        unit="m"
        value={drive.diameter_m}
        min={DIAMETER[0]}
        max={DIAMETER[1]}
        step={0.01}
        digits={2}
        hint={p("diameter_hint")}
        onChange={(v) => onChange({ diameter_m: clamp(v, DIAMETER) })}
      />
    </>
  );
}

function DriveTiles({ shown }: { shown: CarballoonFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.carballoon.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "lean", label: p("lean_tile"), value: shown.lean_deg, digits: 1, unit: "°" },
        { key: "balloon", label: p("balloon_tile"), value: shown.balloon_peak_deg, digits: 1, unit: "°" },
        { key: "ball", label: p("ball_tile"), value: shown.ball_peak_deg, digits: 1, unit: "°" },
        { key: "pressure", label: p("pressure_tile"), value: shown.pressure_pa, digits: 1, unit: "Pa" },
        { key: "slope", label: p("slope_tile"), value: shown.slope_percent, digits: 0, unit: "%" },
        { key: "bend", label: p("bend_tile"), value: shown.bend_m, digits: 0, unit: "m" },
        { key: "period", label: p("period_tile"), value: shown.period_s, digits: 2, unit: "s" },
        { key: "lift", label: p("lift_tile"), value: shown.lift_g, digits: 1, unit: "g" },
      ]}
    />
  );
}

/** The drive a check case asks for, over the reader's. */
function driveFrom(was: Drive, setting: CheckSetting): Drive {
  const n = (key: keyof Drive) => settingNumber(setting, key, was[key]);
  return { accel_ms2: n("accel_ms2"), push_s: n("push_s"), string_m: n("string_m"), diameter_m: n("diameter_m") };
}

function CarballoonPlay({ start }: { start: Drive }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.carballoon.play.${key}`, o);
  const { running, setRunning } = useRunning({ initially: false });
  const [drive, setDrive] = useState<Drive>(start);
  // None before a run and after a change: then the picture shows where both come to rest.
  const [clock, setClock] = useState<number | null>(null);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(drive), [drive]);
  const swung = useMemo(() => track(drive), [drive]);
  const end = drive.push_s + AFTER_S;
  const a = drive.accel_ms2;
  const lean = formatNumber(Math.abs(shown.lean_deg), 1, locale);
  const over = clock !== null && clock >= drive.push_s;
  const moving = over ? p("status.over") : p(a > 0 ? "status.faster" : "status.slower", { lean });
  const status = a === 0 ? p("status.steady") : moving;

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  const change = (next: Partial<Drive>) => {
    setDrive({ ...drive, ...next });
    setClock(null);
    setRunning(false);
  };
  const go = (on: boolean) => {
    if (on && (clock === null || clock >= end)) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its drive, from the start unless the reader asked for less motion.
  useCheckSetting("carballoon", (setting) => {
    change(driveFrom(drive, setting));
    if (startsRunning()) {
      setClock(0);
      setRunning(true);
    }
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock !== null && clock > 0 && clock < end} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={p("drive")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={DRIVE_NAMES.find((name) => DRIVES[name] === a) ?? ""}
            onChange={(v: string) => {
              const name = DRIVE_NAMES.find((one) => one === v);
              if (name) change({ accel_ms2: DRIVES[name] });
            }}
            options={DRIVE_NAMES.map((name) => ({ value: name, label: p(`drives.${name}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CarView drive={drive} shown={shown} swung={swung} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SwingChart drive={drive} shown={shown} swung={swung} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DriveSliders drive={drive} onChange={change} />
          <DriveTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
