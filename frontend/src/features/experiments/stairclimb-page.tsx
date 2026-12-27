import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StairclimbRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stairclimb";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EFFICIENCY,
  figures,
  PACE_MIN,
  PERSON_KG,
  SQUARES,
  STEP_CM,
  type ClimbFigures,
  type Goal,
  type Setup,
} from "./simulate/stairclimb";
import { SIDE } from "./stage";
import { StairclimbComputed, StairclimbModel, StairclimbTrick } from "./stairclimb-sections";
import { ClimbView } from "./stairclimb-views";
import { useExperimentsDefaults } from "./use-experiments";

const GOAL_NAMES: readonly Goal[] = ["storey", "stairwell", "eiffel", "everest"];
/** The drawn way up takes so many seconds, whatever the height, but no bar of chocolate goes faster than two a second. */
const RISE_S = 6;
const BAR_S = 0.5;
/** The preview begins half way and rests at the top for half a way before the next climb. */
const PREVIEW_START = 0.5;
const PREVIEW_ROUND = 1.5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "person_kg" | "pace_min" | "step_cm" | "efficiency") => settingNumber(setting, key, current[key]);
  return {
    goal: GOAL_NAMES.find((name) => name === setting.goal) ?? current.goal,
    person_kg: n("person_kg"),
    pace_min: n("pace_min"),
    step_cm: n("step_cm"),
    efficiency: n("efficiency"),
  };
}

/**
 * Stairs on chocolate (`experiments.stairclimb`): what a climb costs in food and what the pace changes, from the browser port
 * (`simulate/stairclimb.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StairclimbPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stairclimb as StairclimbRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="stairclimb"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stairclimb.at.stairs")}</p>
          <p>{t("experiments.stairclimb.at.page")}</p>
        </>
      }
      whatHappens={<StairclimbModel />}
      computed={<StairclimbComputed />}
      sweetSpot={<StairclimbTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StairclimbPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The climber goes up the tower, again and again, for the overview. */
export function StairclimbPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stairclimb as StairclimbRequest | undefined;
  return start ? <StairclimbPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is about to happen, is happening or has happened. */
function useStatus(shown: ClimbFigures, progress: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = (value: number) => formatNumber(value, value < 10 ? 1 : 0, locale);
  const words: Record<string, string> = {
    height: formatNumber(shown.height_m, 0, locale),
    grams: number(shown.chocolate_g),
    food: number(shown.food_kj),
    work: number(shown.work_kj),
  };
  const moment = progress <= 0 ? "ready" : progress < 1 ? "going" : "done";
  return t(`experiments.stairclimb.play.status.${moment}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The pace first, then who climbs, on which stairs and with which muscles. */
function Controls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stairclimb.play.${key}`);
  return (
    <>
      <SliderField
        label={p("pace_min")}
        unit={p("per_minute")}
        value={setup.pace_min}
        min={PACE_MIN[0]}
        max={PACE_MIN[1]}
        step={1}
        digits={0}
        hint={p("pace_hint")}
        readoutClassName="w-44"
        onChange={(v) => onChange({ pace_min: clamp(v, PACE_MIN) })}
      />
      <SliderField
        label={p("person_kg")}
        unit="kg"
        value={setup.person_kg}
        min={PERSON_KG[0]}
        max={PERSON_KG[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ person_kg: clamp(v, PERSON_KG) })}
      />
      <SliderField
        label={p("step_cm")}
        unit="cm"
        value={setup.step_cm}
        min={STEP_CM[0]}
        max={STEP_CM[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ step_cm: clamp(v, STEP_CM) })}
      />
      <SliderField
        label={p("efficiency")}
        unit="%"
        value={100 * setup.efficiency}
        min={100 * EFFICIENCY[0]}
        max={100 * EFFICIENCY[1]}
        step={1}
        digits={0}
        hint={p("efficiency_hint")}
        onChange={(v) => onChange({ efficiency: clamp(v / 100, EFFICIENCY) })}
      />
    </>
  );
}

/** The chocolate, the energy, the time and the two powers. */
function ClimbTiles({ shown }: { shown: ClimbFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stairclimb.play.tiles.${key}`);
  const tile = (key: string, value: number, unit?: string, digits = value < 10 ? 1 : 0): Tile => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  const hours = shown.minutes >= 120;
  return (
    <Figures
      tiles={[
        tile("chocolate", shown.chocolate_g, "g"),
        tile("squares", shown.squares, undefined, shown.squares < 100 ? 1 : 0),
        tile("food", shown.food_kj, "kJ"),
        tile("kcal", shown.food_kcal, "kcal"),
        tile("time", hours ? shown.minutes / 60 : shown.minutes, hours ? "h" : "min"),
        tile("steps", shown.steps, undefined, 0),
        tile("work_w", shown.work_w, "W", 0),
        tile("food_w", shown.food_w, "W", 0),
        tile("square_storeys", shown.square_storeys, undefined, 1),
      ]}
    />
  );
}

function StairclimbPlay({ start, preview = false, paused = false }: { start: StairclimbRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The climber waits at the foot until the reader sets off: how much it takes is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [climbed, setClimbed] = useState(preview ? PREVIEW_START : 0);
  const progress = Math.min(1, climbed);
  const shown = figures(setup);
  const status = useStatus(shown, progress);

  useFrameLoop(running, (dt) => {
    const next = climbed + dt / Math.max(RISE_S, (BAR_S * shown.squares) / SQUARES);
    if (preview) {
      setClimbed(next % PREVIEW_ROUND);
      return;
    }
    // A hair short of the top is the top.
    setClimbed(next > 1 - 1e-9 ? 1 : next);
    if (next > 1 - 1e-9) setRunning(false);
  });

  /** Starts or stops; from the top it begins anew at the foot. */
  const run = (on: boolean) => {
    if (on && progress >= 1) setClimbed(0);
    setRunning(on);
  };

  // A check case's "Set it up": its climb, already done.
  useCheckSetting("stairclimb", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    setClimbed(1);
    return true;
  });

  const scene = <ClimbView setup={setup} shown={shown} progress={progress} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.stairclimb.play.${key}`);
  const change: Change = (next) => setSetup({ ...setup, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={climbed > 0 && progress < 1} onRunningChange={run} />
          <RestartButton onClick={() => setClimbed(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("goal")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.goal}
            onChange={(goal: Goal) => change({ goal })}
            options={GOAL_NAMES.map((name) => ({ value: name, label: t(`experiments.stairclimb.goals.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={change} />
          <ClimbTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
