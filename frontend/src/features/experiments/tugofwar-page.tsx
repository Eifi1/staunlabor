import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TugofwarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tugofwar";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FLOORS,
  GAPS_M,
  HAULERS,
  MASSES_KG,
  PULLS_N,
  figures,
  type Floor,
  type Hauler,
  type PullFigures,
  type Setup,
} from "./simulate/tugofwar";
import { SIDE } from "./stage";
import { TugofwarComputed, TugofwarModel, TugofwarTrick } from "./tugofwar-sections";
import { IceView, WayChart } from "./tugofwar-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the preview shows the two together before they start anew, seconds. */
const PREVIEW_REST_S = 1.5;
const FLOOR_NAMES = Object.keys(FLOORS) as Floor[];
const HAULER_NAMES = Object.keys(HAULERS) as Hauler[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "left_kg" | "right_kg" | "gap_m" | "pull_n") => settingNumber(setting, key, current[key]);
  const floor = (key: "floor_left" | "floor_right") =>
    FLOOR_NAMES.find((name) => name === setting[key]) ?? current[key];
  return {
    left_kg: n("left_kg"),
    right_kg: n("right_kg"),
    gap_m: n("gap_m"),
    pull_n: n("pull_n"),
    hauler: HAULER_NAMES.find((name) => name === setting.hauler) ?? current.hauler,
    floor_left: floor("floor_left"),
    floor_right: floor("floor_right"),
  };
}

/**
 * Two on the ice and a rope (`experiments.tugofwar`): one of two people hauls in the rope that
 * joins them, and both slide, from the browser port (`simulate/tugofwar.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TugofwarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tugofwar as TugofwarRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="tugofwar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tugofwar.at.ice")}</p>
          <p>{t("experiments.tugofwar.at.page")}</p>
        </>
      }
      whatHappens={<TugofwarModel />}
      computed={<TugofwarComputed />}
      sweetSpot={<TugofwarTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TugofwarPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two drawn together, again and again, for the overview. */
export function TugofwarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tugofwar as TugofwarRequest | undefined;
  return start ? <TugofwarPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence tells what goes on: who hauls, who slides, or where they have met. */
function statusKey(setup: Setup, shown: PullFigures, seconds: number): string {
  if (shown.meet_s === null) return "stuck";
  if (seconds === 0) return `ready_${setup.hauler}`;
  const slides = shown.accel_right === 0 ? "left" : shown.accel_left === 0 ? "right" : "both";
  if (seconds < shown.meet_s) return `slide_${slides}`;
  if (slides !== "both") return `met_${slides}`;
  return setup.floor_left === "smooth" && setup.floor_right === "smooth" ? "met_smooth" : "met_ground";
}

function useStatus(setup: Setup, shown: PullFigures, seconds: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return t(`experiments.tugofwar.play.status.${statusKey(setup, shown, seconds)}`, {
    pull: n(setup.pull_n, 0),
    gap: n(setup.gap_m, 1),
    left: n(shown.path_left_m, 2),
    right: n(shown.path_right_m, 2),
    center: n(shown.center_m, 2),
    hold_left: n(shown.hold_left_n, 0),
    hold_right: n(shown.hold_right_n, 0),
  });
}

/** Who hauls, the pull, the two masses, what each stands on, and the rope's length. */
function PullControls({
  setup,
  shown,
  onChange,
}: {
  setup: Setup;
  shown: PullFigures;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tugofwar.play.${key}`);
  const floor = (key: "floor_left" | "floor_right") => (
    <Select label={p(key)} value={setup[key]} onChange={(e) => onChange({ [key]: e.target.value as Floor })}>
      {FLOOR_NAMES.map((name) => (
        <option key={name} value={name}>
          {t(`experiments.tugofwar.floors.${name}`)}
        </option>
      ))}
    </Select>
  );
  const mass = (key: "left_kg" | "right_kg") => (
    <SliderField
      label={p(key)}
      unit="kg"
      value={setup[key]}
      min={MASSES_KG[0]}
      max={MASSES_KG[1]}
      step={1}
      digits={0}
      onChange={(v) => onChange({ [key]: clamp(v, MASSES_KG) })}
    />
  );
  return (
    <>
      <SliderField
        label={p("pull")}
        unit="N"
        value={setup.pull_n}
        min={PULLS_N[0]}
        max={PULLS_N[1]}
        step={1}
        digits={0}
        hint={p("pull_hint")}
        onChange={(v) => onChange({ pull_n: clamp(v, PULLS_N) })}
      />
      {shown.meet_s === null && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChange({ pull_n: clamp(Math.floor(shown.slips_n) + 1, PULLS_N) })}
        >
          {p("slip")}
        </Button>
      )}
      {mass("left_kg")}
      {mass("right_kg")}
      {floor("floor_left")}
      {floor("floor_right")}
      <SliderField
        label={p("gap")}
        unit="m"
        value={setup.gap_m}
        min={GAPS_M[0]}
        max={GAPS_M[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ gap_m: clamp(v, GAPS_M) })}
      />
    </>
  );
}

/** The figures as the two meet; how strong a pull the feet hold only where the ground holds at all. */
function PullTiles({ setup, shown }: { setup: Setup; shown: PullFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.tugofwar.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  const holds = setup.floor_left !== "smooth" || setup.floor_right !== "smooth";
  return (
    <Figures
      tiles={[
        tile("time", shown.meet_s, 2, "s"),
        tile("center", shown.center_m, 2, "m"),
        tile("speed_left", shown.speed_left, 2, "m/s"),
        tile("speed_right", shown.speed_right, 2, "m/s"),
        tile("energy_left", shown.energy_left_j, 0, "J"),
        tile("energy_right", shown.energy_right_j, 0, "J"),
        tile("work_left", shown.work_left_j, 0, "J"),
        tile("work_right", shown.work_right_j, 0, "J"),
        ...(holds
          ? [
              tile("heat", shown.heat_j, 0, "J"),
              tile("hold_left", shown.hold_left_n, 0, "N"),
              tile("hold_right", shown.hold_right_n, 0, "N"),
            ]
          : []),
      ]}
    />
  );
}

function TugofwarPlay({ start, preview = false, paused = false }: { start: TugofwarRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The two wait for the reader's start: where they will meet is worth a guess.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const shown = figures(setup);
  const meet = shown.meet_s;
  const status = useStatus(setup, shown, seconds);

  useFrameLoop(running && meet !== null, (dt) => {
    const next = seconds + dt;
    if (meet === null) return;
    if (preview) {
      setSeconds(next % (meet + PREVIEW_REST_S));
      return;
    }
    setSeconds(Math.min(next, meet));
    if (next >= meet) setRunning(false);
  });

  /** Runs or pauses; started once they have met, they begin anew; where nobody slides there is nothing to run. */
  const run = (on: boolean) => {
    if (on && meet !== null && seconds >= meet) setSeconds(0);
    setRunning(on && meet !== null);
  };
  /** Another setup: the two back at their places. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setSeconds(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its two people, rope and ground, at the start.
  useCheckSetting("tugofwar", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <IceView setup={setup} shown={shown} seconds={seconds} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.tugofwar.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={run} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={run} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("hauler")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.hauler}
            onChange={(hauler: Hauler) => change({ hauler })}
            options={HAULER_NAMES.map((name) => ({ value: name, label: p(`haulers.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WayChart setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tugofwar.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PullControls setup={setup} shown={shown} onChange={change} />
          <PullTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
