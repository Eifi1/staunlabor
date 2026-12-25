import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DescentRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DescentComputed, DescentModel, DescentTrick } from "./descent-sections";
import { DataView, HeightChart, MapView } from "./descent-views";
import { CHECKS } from "./checks/descent";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import type { PreviewMode, PreviewProps } from "./preview-mode";
import {
  FLAT,
  MOMENTA,
  STEPS,
  STRETCHES,
  WINDOWS,
  figures,
  height,
  slope,
  walk,
  type DescentFigures,
  type Land,
  type Point,
  type Setup,
} from "./simulate/descent";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the walk begins on a land just chosen, and its steps there. */
const STARTS: Record<Land, Pick<Setup, "step" | "momentum" | "x" | "y">> = {
  valley: { step: 0.05, momentum: 0, x: -3.5, y: 2 },
  hills: { step: 0.1, momentum: 0, x: -3.5, y: 2 },
  line: { step: 0.1, momentum: 0, x: 0, y: 0 },
};
/** The finest change of the start: on the line's land whole kilograms, elsewhere a twentieth. */
const FINE: Record<Land, number> = { valley: 0.05, hills: 0.05, line: 1 };
/** Steps a second: so many at the start, then more with every step done, up to a most. */
const PACE = { first: 3, more: 0.25, most: 60 } as const;
/** The preview's walk, its steps a second, and how long it rests at the end. */
const PREVIEW = { pace: 32, rest: 2.5 } as const;
const PREVIEWED: Setup = { land: "hills", step: 0.1, momentum: 0.9, stretch: 10, x: -3.5, y: 2 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** `v` on the land's grid of starts. */
const snapped = (land: Land, v: number) => Number((Math.round(v / FINE[land]) * FINE[land]).toFixed(2));
/** The digits a height or slope is written with: large ones whole, small ones to the thousandth. */
const digitsOf = (v: number) => (Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 3);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const { land } = setting;
  return {
    land: land === "valley" || land === "hills" || land === "line" ? land : current.land,
    step: settingNumber(setting, "step", current.step),
    momentum: settingNumber(setting, "momentum", current.momentum),
    stretch: settingNumber(setting, "stretch", current.stretch),
    x: settingNumber(setting, "x", current.x),
    y: settingNumber(setting, "y", current.y),
  };
}

/**
 * Down to the valley in fog (`experiments.descent`): a walk that feels only
 * the slope underfoot, on a stretched valley, on hills with two hollows, and
 * on the error of a line through fifteen points, from the browser port
 * (`simulate/descent.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function DescentPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.descent as DescentRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="descent"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.descent.at.fog")}</p>
          <p>{t("experiments.descent.at.machine")}</p>
        </>
      }
      whatHappens={<DescentModel />}
      computed={<DescentComputed />}
      sweetSpot={<DescentTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DescentPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The walk with momentum through the shallow hollow into the deep one, again and again, for the overview. */
export function DescentPreview({ paused }: PreviewProps) {
  return <DescentPlay start={PREVIEWED} preview paused={paused} />;
}

/** What the reader is told: how high and steep it is here, and in the end where the walk has led. */
function useStatus(setup: Setup, shown: DescentFigures, at: Point, steps: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.descent.play.status.${key}`, values);
  const { land, stretch } = setup;
  const line = land === "line";
  const [x, y] = at;
  const steep = Math.hypot(...slope(land, stretch, x, y));
  const high = height(land, stretch, x, y);
  const here = {
    n: n(steps, 0),
    height: n(high, digitsOf(high)),
    slope: n(steep, digitsOf(steep)),
    mass: n(x, 2),
    more: n(y, 2),
  };
  if (steps < shown.steps) {
    if (steps === 0) return s(line ? "start_line" : "start", here);
    const [cx, cy, half] = WINDOWS[land];
    const outside = Math.abs(x - cx) > half || Math.abs(y - cy) > FLAT * half;
    if (outside) return s("outside", here);
    return s(line ? "walking_line" : "walking", here);
  }
  if (shown.state !== "arrived") return s(shown.state, here);
  if (shown.bottom === null) return s("level", here);
  if (land === "hills") return s(shown.bottom === 0 ? "deep" : "shallow", here);
  return s(line ? "line" : "valley", here);
}

/** The land and the fog, above the views. */
function DescentChoices({
  land,
  onLand,
  fog,
  onFog,
}: {
  land: Land;
  onLand: (next: Land) => void;
  fog: boolean;
  onFog: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.descent.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("land")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={land}
        onChange={onLand}
        options={(["valley", "hills", "line"] as const).map((value) => ({ value, label: p(`lands.${value}`) }))}
      />
      <Switch label={p("fog")} description={p("fog_note")} checked={fog} onCheckedChange={onFog} />
    </div>
  );
}

/** The step size, the momentum, the valley's stretch and the start's two numbers. */
function DescentSliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.descent.play.${key}`);
  const { land } = setup;
  const line = land === "line";
  const [cx, cy, half] = WINDOWS[land];
  const wide = [cx - half, cx + half] as const;
  const tall = [cy - FLAT * half, cy + FLAT * half] as const;
  const startAt = { step: FINE[land], digits: line ? 0 : 2, unit: line ? "kg" : "" };
  return (
    <>
      <SliderField
        label={p("step")}
        unit=""
        value={setup.step}
        min={STEPS[0]}
        max={STEPS[1]}
        step={0.001}
        digits={3}
        log
        hint={p("step_hint")}
        onChange={(v) => onChange({ ...setup, step: clamp(v, STEPS[0], STEPS[1]) })}
      />
      <SliderField
        label={p("momentum")}
        unit=""
        value={setup.momentum}
        min={MOMENTA[0]}
        max={MOMENTA[1]}
        step={0.01}
        digits={2}
        hint={p("momentum_hint")}
        onChange={(v) => onChange({ ...setup, momentum: clamp(v, MOMENTA[0], MOMENTA[1]) })}
      />
      {land === "valley" && (
        <SliderField
          label={p("stretch")}
          unit=""
          value={setup.stretch}
          min={STRETCHES[0]}
          max={STRETCHES[1]}
          step={0.5}
          digits={1}
          hint={p("stretch_hint")}
          onChange={(v) => onChange({ ...setup, stretch: clamp(v, STRETCHES[0], STRETCHES[1]) })}
        />
      )}
      <SliderField
        {...startAt}
        label={p(line ? "start_mass" : "start_x")}
        value={setup.x}
        min={wide[0]}
        max={wide[1]}
        hint={p(line ? "start_mass_hint" : "start_hint")}
        onChange={(v) => onChange({ ...setup, x: clamp(v, ...wide) })}
      />
      <SliderField
        {...startAt}
        label={p(line ? "start_more" : "start_y")}
        value={setup.y}
        min={tall[0]}
        max={tall[1]}
        hint={p(line ? "start_more_hint" : "start_hint")}
        onChange={(v) => onChange({ ...setup, y: clamp(v, ...tall) })}
      />
    </>
  );
}

function DescentTiles({ setup, shown, at, steps }: { setup: Setup; shown: DescentFigures; at: Point; steps: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.descent.play.${key}`);
  const { land, stretch } = setup;
  const line = land === "line";
  const high = height(land, stretch, ...at);
  const steep = Math.hypot(...slope(land, stretch, ...at));
  const deeper = land === "hills" ? p("deeper") : undefined;
  // A walk that begins on the valley's axis never feels the curvature across, and its limit with it.
  const where = land === "valley" ? p("across") : deeper;
  return (
    <Figures
      tiles={[
        { key: "steps", label: p("steps_tile"), value: steps, digits: 0 },
        {
          key: "height",
          label: p(line ? "error_tile" : "height_tile"),
          value: high,
          digits: digitsOf(high),
          unit: line ? "kg²" : undefined,
        },
        { key: "slope", label: p("slope_tile"), value: steep, digits: digitsOf(steep), unit: line ? "kg" : undefined },
        { key: "curve", label: p("curve_tile"), value: shown.strongest, digits: 2, note: deeper },
        { key: "limit", label: p("limit_tile"), value: shown.limit, digits: 3, note: where },
        { key: "best", label: p("best_tile"), value: shown.best, digits: 3, note: deeper },
      ]}
    />
  );
}

/** The chart under the map: the points and the line of the moment, or the height over the steps. */
function Below({ setup, path, steps }: { setup: Setup; path: readonly Point[]; steps: number }) {
  const { t } = useTranslation();
  const line = setup.land === "line";
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      {line ? <DataView at={path[steps]} /> : <HeightChart setup={setup} path={path} shown={steps} />}
      <figcaption className="text-center text-caption text-muted">
        {t(`experiments.descent.chart.${line ? "data" : "height"}`)}
      </figcaption>
    </figure>
  );
}

function DescentPlay({ start, preview = false, paused = false }: { start: DescentRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // Waits for Run: the first thing a reader sees is the fog.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [walked, setWalked] = useState(0);
  const [fog, setFog] = useState(true);
  const done = useMemo(() => walk(setup), [setup]);
  const shown = useMemo(() => figures(setup, done), [setup, done]);
  const steps = Math.min(Math.floor(walked), shown.steps);
  const at = done.path[steps];
  const over = steps >= shown.steps;
  const status = useStatus(setup, shown, at, steps);

  useFrameLoop(running, (dt) => {
    if (preview) {
      // At rest in the hollow for a while, then again from the start.
      const next = walked + dt * PREVIEW.pace;
      setWalked(next > shown.steps + PREVIEW.rest * PREVIEW.pace ? 0 : next);
    } else if (over) setRunning(false);
    else setWalked(walked + dt * Math.min(PACE.most, PACE.first + PACE.more * walked));
  });

  /** Another land, step or start: back to the start, and the clock stands. */
  const set = (next: Setup) => {
    setRunning(false);
    setWalked(0);
    setSetup(next);
  };
  /** Run after the end walks again from the start. */
  const run = (on: boolean) => {
    if (on && over) setWalked(0);
    setRunning(on);
  };
  const place = (x: number, y: number) => {
    const [cx, cy, half] = WINDOWS[setup.land];
    set({
      ...setup,
      x: clamp(snapped(setup.land, x), cx - half, cx + half),
      y: clamp(snapped(setup.land, y), cy - FLAT * half, cy + FLAT * half),
    });
  };

  // A check case's "Set it up": its land, steps and start.
  useCheckSetting("descent", (setting) => {
    if (preview) return false;
    set(setupFrom(setup, setting));
    return true;
  });

  if (preview) return <MapView setup={setup} path={done.path} shown={steps} fog={false} />;

  const p = (key: string) => t(`experiments.descent.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            aria-label={p("one_step")}
            onClick={() => {
              setRunning(false);
              setWalked(steps + 1);
            }}
          >
            +{formatNumber(1, 0, locale)}
          </Button>
          <RestartButton onClick={() => setWalked(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <DescentChoices
            land={setup.land}
            onLand={(land) => set({ ...setup, ...STARTS[land], land })}
            fog={fog}
            onFog={setFog}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <MapView setup={setup} path={done.path} shown={steps} fog={fog} onPlace={place} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption")} {p(`captions.${setup.land}`)}
            </figcaption>
          </figure>
          <Below setup={setup} path={done.path} steps={steps} />
        </div>
        <div className={SIDE.column}>
          <DescentSliders setup={setup} onChange={set} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DescentTiles setup={setup} shown={shown} at={at} steps={steps} />
        </div>
      </div>
    </WidgetCard>
  );
}
