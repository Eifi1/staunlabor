import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChocolateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chocolate";
import { ChocolateComputed, ChocolateModel, ChocolateTrick } from "./chocolate-sections";
import { ChocolateView, CourseChart } from "./chocolate-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  figures,
  LOW_C,
  LOW_MIN,
  SEED,
  SET_C,
  WORK_C,
  WORK_MIN,
  type ChocolateFigures,
  type Method,
  type Recipe,
} from "./simulate/chocolate";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the whole course takes on the screen, and how long the preview rests on its end, in seconds. */
const PLAY_S = 14;
const REST_S = 3;
/** Above this share the chocolate is a mush as it is poured; under the next its seeds are few; under the last, gone. */
const THICK = 0.1;
const FEW = 0.01;
const GONE = 1e-5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The recipe a check case asks for, over the reader's. */
function recipeFrom(current: Recipe, setting: CheckSetting): Recipe {
  const n = (key: "low_c" | "low_min" | "work_c" | "work_min" | "seed" | "set_c") =>
    settingNumber(setting, key, current[key]);
  const asked = (["none", "temper", "seed"] as const).find((method) => method === setting.method);
  return {
    method: asked ?? current.method,
    low_c: n("low_c"),
    low_min: n("low_min"),
    work_c: n("work_c"),
    work_min: n("work_min"),
    seed: n("seed"),
    set_c: n("set_c"),
  };
}

/** Which of the status lines the outcome takes. */
function statusKey(recipe: Recipe, shown: ChocolateFigures): string {
  if (recipe.method === "none") return "none";
  if (shown.seeds + shown.quick_in > THICK) return "thick";
  if (shown.lasting === 1 && shown.seeds < GONE) return "lost";
  return shown.seeds < FEW ? "few" : "good";
}

/**
 * Chocolate that snaps (`experiments.chocolate`): melted chocolate taken through cold and warmth, the crystals in its
 * fat, and what became of them four days later, from the browser port (`simulate/chocolate.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChocolatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chocolate as ChocolateRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="chocolate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chocolate.at.bar")}</p>
          <p>{t("experiments.chocolate.at.you")}</p>
        </>
      }
      whatHappens={<ChocolateModel />}
      computed={<ChocolateComputed />}
      sweetSpot={<ChocolateTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChocolatePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The chocolate tempered and set, again and again, for the overview. */
export function ChocolatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chocolate as ChocolateRequest | undefined;
  return start ? <ChocolatePlay start={{ ...start, method: "temper" }} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the recipe comes out, whatever moment the drawing shows. */
function Status({ recipe, shown }: { recipe: Recipe; shown: ChocolateFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.chocolate.play.status.${statusKey(recipe, shown)}`, {
        seeds: n(100 * shown.seeds, 2),
        solid: n(100 * (shown.seeds + shown.quick_in), 0),
        five: n(100 * shown.five_set, 0),
        rebuilt: n(100 * shown.rebuilt, 0),
        work: n(recipe.work_c, 1),
      })}
    </p>
  );
}

/** The figures of the outcome; what is poured and what lasts only where something was done before. */
function Outcome({ recipe, shown }: { recipe: Recipe; shown: ChocolateFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chocolate.play.${key}`);
  const before: Tile[] = [
    { key: "seeds", label: p("seeds_in"), value: 100 * shown.seeds, digits: 2, unit: "%" },
    { key: "quick", label: p("quick_in"), value: 100 * shown.quick_in, digits: 2, unit: "%" },
    { key: "lasting", label: p("lasting"), value: shown.lasting, digits: 0, note: p("lasting_note") },
  ];
  return (
    <Figures
      tiles={[
        ...(recipe.method === "none" ? [] : before),
        { key: "half", label: p("half"), value: shown.half_min, digits: 0, unit: "min" },
        { key: "five", label: p("five_set"), value: 100 * shown.five_set, digits: 0, unit: "%" },
        { key: "rebuilt", label: p("rebuilt"), value: 100 * shown.rebuilt, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** One of the recipe's sliders, with its words, its bounds and its marks. */
function RecipeSlider({
  label,
  hint,
  unit,
  value,
  bounds,
  step,
  marks,
  onChange,
}: {
  label: string;
  hint: string;
  unit: string;
  value: number;
  bounds: readonly [number, number];
  step: number;
  marks: number[];
  onChange: (next: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <SliderField
      label={t(`experiments.chocolate.play.${label}`)}
      hint={t(`experiments.chocolate.play.${hint}`)}
      unit={unit}
      value={value}
      min={bounds[0]}
      max={bounds[1]}
      step={step}
      digits={step < 1 ? 1 : 0}
      marks={marks}
      onChange={(v) => onChange(clamp(v, bounds))}
    />
  );
}

/** The temperatures and times that this way of doing it has, in the column beside the views. */
function RecipeSliders({ recipe, onRecipe }: { recipe: Recipe; onRecipe: (next: Partial<Recipe>) => void }) {
  const { t } = useTranslation();
  const { method } = recipe;
  return (
    <>
      {method === "temper" && (
        <>
          <RecipeSlider
            label="low"
            hint="low_hint"
            unit="°C"
            value={recipe.low_c}
            bounds={LOW_C}
            step={0.5}
            marks={[27]}
            onChange={(low_c) => onRecipe({ low_c })}
          />
          <RecipeSlider
            label="low_min"
            hint="low_min_hint"
            unit="min"
            value={recipe.low_min}
            bounds={LOW_MIN}
            step={1}
            marks={[27]}
            onChange={(low_min) => onRecipe({ low_min })}
          />
        </>
      )}
      {method === "seed" && (
        <SliderField
          label={t("experiments.chocolate.play.seeds")}
          hint={t("experiments.chocolate.play.seeds_hint")}
          unit="%"
          value={100 * recipe.seed}
          min={100 * SEED[0]}
          max={100 * SEED[1]}
          step={0.01}
          digits={2}
          log
          marks={[1]}
          onChange={(v) => onRecipe({ seed: clamp(v / 100, SEED) })}
        />
      )}
      {method !== "none" && (
        <>
          <RecipeSlider
            label={method === "seed" ? "work_seed" : "work"}
            hint="work_hint"
            unit="°C"
            value={recipe.work_c}
            bounds={WORK_C}
            step={0.5}
            marks={[31, 34]}
            onChange={(work_c) => onRecipe({ work_c })}
          />
          <RecipeSlider
            label="work_min"
            hint="work_min_hint"
            unit="min"
            value={recipe.work_min}
            bounds={WORK_MIN}
            step={1}
            marks={[10]}
            onChange={(work_min) => onRecipe({ work_min })}
          />
        </>
      )}
      <RecipeSlider
        label="set"
        hint="set_hint"
        unit="°C"
        value={recipe.set_c}
        bounds={SET_C}
        step={1}
        marks={[18]}
        onChange={(set_c) => onRecipe({ set_c })}
      />
    </>
  );
}

function ChocolatePlay({ start, preview = false, paused = false }: { start: Recipe } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [recipe, setRecipe] = useState<Recipe>(start);
  /** How far through its course the drawing is, from 0 to 1; the preview runs on past it to rest on the end. A reader
   *  who asked for reduced motion begins at the end. */
  const [clock, setClock] = useState(() => (preview || startsRunning() ? 0 : 1));
  const points = useMemo(() => course(recipe), [recipe]);
  const shown = useMemo(() => figures(recipe, points), [recipe, points]);
  const over = clock >= 1;
  const now = points[Math.round(Math.min(1, clock) * (points.length - 1))];

  useFrameLoop(preview ? running : running && !over, (dt) => {
    if (preview) setClock((c) => (c + dt / PLAY_S) % (1 + REST_S / PLAY_S));
    else setClock((c) => Math.min(1, c + dt / PLAY_S));
  });

  /** A change of the recipe shows how it ends; Run plays it. */
  const change = (next: Partial<Recipe>) => {
    setRecipe((was) => ({ ...was, ...next }));
    setClock(1);
  };
  const run = (on: boolean) => {
    if (on && over) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its recipe, shown at its end.
  useCheckSetting("chocolate", (setting) => {
    if (preview) return false;
    change(recipeFrom(recipe, setting));
    return true;
  });

  if (preview) return <ChocolateView at={now} />;

  const p = (key: string) => t(`experiments.chocolate.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("method")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={recipe.method}
            onChange={(method: Method) => change({ method })}
            options={(["none", "temper", "seed"] as const).map((method) => ({ value: method, label: p(method) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ChocolateView at={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CourseChart points={points} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chocolate.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RecipeSliders recipe={recipe} onRecipe={change} />
          <Status recipe={recipe} shown={shown} />
          <Outcome recipe={recipe} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
