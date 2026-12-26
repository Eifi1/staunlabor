import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GyrocarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gyrocar";
import { ExhibitFrame } from "./exhibit-frame";
import { GyrocarComputed, GyrocarModel, GyrocarTrick } from "./gyrocar-sections";
import { SceneView, TRACK_S, TraceChart, type Moment } from "./gyrocar-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BRAKES_NMS,
  CENTRES_NM,
  LOADS_KG,
  PUSHES_NM,
  SPINS_RPM,
  STEP_S,
  advance,
  end,
  figures,
  start as setUp,
  type Car,
  type Drive,
  type DriveFigures,
  type End,
  type Frame,
} from "./simulate/gyrocar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How often the chart keeps the car, in seconds. */
const KEEP_S = 0.05;
/** The preview: somebody on the running board, and all begins again after this long. */
const PREVIEW_LOAD_KG = 150;
const PREVIEW_END_S = 24;
/** Below this the car counts as upright and as still, and the wheel as upright, degrees. */
const STILL_DEG = 0.1;
const TIPPED_DEG = 0.5;

const DEG = 180 / Math.PI;
const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The car, its track for the chart, and the part of a step the last frame left over. */
interface Ride {
  car: Car;
  track: Moment[];
  rest: number;
}

const moment = ({ t, lean, tip }: Car): Moment => ({ t, lean, tip });

/** The car let go, leaning a little. */
function setOff(): Ride {
  const car = setUp();
  return { car, track: [moment(car)], rest: 0 };
}

/** The car that many seconds later, or lying on a side wheel, the track kept twenty times a second. */
function ride(drive: Drive, { car, track, rest }: Ride, seconds: number): Ride {
  let steps = Math.floor((rest + seconds) / STEP_S);
  const left = rest + seconds - steps * STEP_S;
  const kept = [...track];
  const most = Math.round(KEEP_S / STEP_S);
  let now = car;
  while (steps > 0 && !now.down) {
    const due = Math.max(1, most - Math.round((now.t - kept[kept.length - 1].t) / STEP_S));
    const taken = Math.min(steps, due);
    now = advance(drive, now, taken);
    if (taken === due || now.down) kept.push(moment(now));
    steps -= taken;
  }
  return { car: now, track: kept.filter((m) => m.t >= now.t - TRACK_S), rest: left };
}

/**
 * The car on two wheels (`experiments.gyrocar`): the car from behind and the heavy wheel in it, its frame held
 * fast, let go or pushed by a motor, from the browser port (`simulate/gyrocar.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GyrocarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gyrocar as GyrocarRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gyrocar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gyrocar.at.car")}</p>
          <p>{t("experiments.gyrocar.at.frame")}</p>
          <p>{t("experiments.gyrocar.at.real")}</p>
        </>
      }
      whatHappens={<GyrocarModel />}
      computed={<GyrocarComputed />}
      sweetSpot={<GyrocarTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GyrocarPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The car standing with its motor, somebody on the running board, for the overview. */
export function GyrocarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gyrocar as GyrocarRequest | undefined;
  return start ? (
    <GyrocarPlay start={{ ...start, load_kg: PREVIEW_LOAD_KG }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: how the car ends from its start, as it is set now. */
function useStatus({ frame, spin_rpm }: Drive, found: End): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.gyrocar.play.status.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (found.fell_s !== null) {
    const how = spin_rpm === 0 ? "still" : frame;
    return s(`falls_${how}`, { s: n(found.fell_s, found.fell_s < 10 ? 1 : 0) });
  }
  const [low, high] = found.lean.map((lean) => lean * DEG);
  const lean = Math.max(Math.abs(low), Math.abs(high));
  if (high - low > STILL_DEG) return s("sways", { deg: n(lean, 1) });
  const tip = Math.max(...found.tip.map(Math.abs)) * DEG;
  if (lean > STILL_DEG) return s("leans", { deg: n(lean, 1), tip: n(tip, 1) });
  return tip > TIPPED_DEG ? s("tipped", { tip: n(tip, 1) }) : s("stands");
}

/** The motor's two pushes: they do nothing while the frame is held or free. */
function MotorSliders({ drive, onChange }: { drive: Drive; onChange: (next: Partial<Drive>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gyrocar.play.${key}`);
  const off = drive.frame !== "driven";
  return (
    <>
      <SliderField
        label={p("push")}
        unit="N·m/°"
        value={drive.push_nm_deg}
        min={PUSHES_NM[0]}
        max={PUSHES_NM[1]}
        step={10}
        digits={0}
        hint={p("push_hint")}
        disabled={off}
        onChange={(v) => onChange({ push_nm_deg: clamp(v, PUSHES_NM) })}
      />
      <SliderField
        label={p("centre")}
        unit="N·m/°"
        value={drive.centre_nm_deg}
        min={CENTRES_NM[0]}
        max={CENTRES_NM[1]}
        step={10}
        digits={0}
        marks={[0]}
        hint={p("centre_hint")}
        readoutClassName="w-36"
        disabled={off}
        onChange={(v) => onChange({ centre_nm_deg: clamp(v, CENTRES_NM) })}
      />
    </>
  );
}

function GyrocarSliders({ drive, onChange }: { drive: Drive; onChange: (next: Partial<Drive>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gyrocar.play.${key}`);
  return (
    <>
      <SliderField
        label={p("load")}
        unit="kg"
        value={drive.load_kg}
        min={LOADS_KG[0]}
        max={LOADS_KG[1]}
        step={25}
        digits={0}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_kg: clamp(v, LOADS_KG) })}
      />
      <MotorSliders drive={drive} onChange={onChange} />
      <SliderField
        label={p("spin")}
        unit={p("rpm")}
        value={drive.spin_rpm}
        min={SPINS_RPM[0]}
        max={SPINS_RPM[1]}
        step={50}
        digits={0}
        hint={p("spin_hint")}
        readoutClassName="w-36"
        onChange={(v) => onChange({ spin_rpm: clamp(v, SPINS_RPM) })}
      />
      <SliderField
        label={p("brake")}
        unit="N·m·s"
        value={drive.brake_nms}
        min={BRAKES_NMS[0]}
        max={BRAKES_NMS[1]}
        step={50}
        digits={0}
        hint={p("brake_hint")}
        readoutClassName="w-36"
        disabled={drive.frame === "locked"}
        onChange={(v) => onChange({ brake_nms: clamp(v, BRAKES_NMS) })}
      />
    </>
  );
}

function GyrocarTiles({ shown }: { shown: DriveFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gyrocar.play.${key}`);
  const degrees = (value: number | null) => (value === null ? null : value * DEG);
  const none = (value: number | null) => (value === null ? p("none") : undefined);
  return (
    <Figures
      tiles={[
        { key: "momentum", label: p("momentum_tile"), value: shown.momentum_nms / 1000, digits: 1, unit: "kN·m·s" },
        { key: "topples", label: p("topples_tile"), value: shown.topples_nm, digits: 0, unit: "N·m" },
        {
          key: "yields",
          label: p("yields_tile"),
          value: degrees(shown.yields_rad_s),
          digits: 1,
          unit: "°/s",
          note: none(shown.yields_rad_s),
        },
        {
          key: "least_push",
          label: p("least_push_tile"),
          value: shown.least_push_nm_deg,
          digits: 1,
          unit: "N·m/°",
          note: none(shown.least_push_nm_deg),
        },
        {
          key: "least_rpm",
          label: p("least_rpm_tile"),
          value: shown.least_rpm,
          digits: 0,
          unit: p("rpm"),
          note: none(shown.least_rpm),
        },
        {
          key: "turn",
          label: p("turn_tile"),
          value: degrees(shown.turn_rad_s),
          digits: 1,
          unit: "°/s",
          note: none(shown.turn_rad_s),
        },
      ]}
    />
  );
}

function GyrocarPlay({ start, preview = false, paused = false }: { start: GyrocarRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [drive, setDrive] = useState<Drive>(start);
  const [moving, setMoving] = useState<Ride>(setOff);
  const shown = useMemo(() => figures(drive), [drive]);
  const found = useMemo(() => end(drive), [drive]);
  const status = useStatus(drive, found);
  const { car } = moving;

  useFrameLoop(running, (dt) => {
    const next = preview && car.t > PREVIEW_END_S ? setOff() : ride(drive, moving, dt);
    setMoving(next);
    if (next.car.down) setRunning(false);
  });
  // A car that lies stands up again for the next try.
  const change = (next: Partial<Drive>) => {
    setDrive({ ...drive, ...next });
    if (car.down) setMoving(setOff());
  };
  const run = (next: boolean) => {
    if (next && car.down) setMoving(setOff());
    setRunning(next);
  };

  // A check case's "Set it up": its frame, its motor, its wheel and its load, the car let go from its start.
  useCheckSetting("gyrocar", (setting) => {
    if (preview) return false;
    setDrive({
      frame: "driven",
      spin_rpm: settingNumber(setting, "spin_rpm", drive.spin_rpm),
      push_nm_deg: settingNumber(setting, "push_nm_deg", drive.push_nm_deg),
      centre_nm_deg: settingNumber(setting, "centre_nm_deg", drive.centre_nm_deg),
      brake_nms: settingNumber(setting, "brake_nms", drive.brake_nms),
      load_kg: settingNumber(setting, "load_kg", drive.load_kg),
    });
    setMoving(setOff());
    return true;
  });

  const scene = <SceneView drive={drive} car={car} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.gyrocar.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setMoving(setOff())} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TraceChart track={moving.track} />
            <figcaption className="text-center text-caption text-muted">{p("trace.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ToggleGroup
            label={p("play.frame")}
            labelPlacement="above"
            size="sm"
            value={drive.frame}
            onChange={(frame: Frame) => {
              setDrive({ ...drive, frame });
              setMoving(setOff());
            }}
            options={[
              { value: "locked", label: p("play.locked") },
              { value: "free", label: p("play.free") },
              { value: "driven", label: p("play.driven") },
            ]}
          />
          <GyrocarSliders drive={drive} onChange={change} />
          <GyrocarTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
