import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CompostRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CompostComputed, CompostModel, CompostTrick } from "./compost-sections";
import { SceneView, nowOf } from "./compost-views";
import { CHECKS } from "./checks/compost";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DAYS, HOT_C, MOST_TURNS, T_MIN_C, run, type CompostRun, type Heap } from "./simulate/compost";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the heap in m³, the air in °C, the food in % of the dry matter. */
const VOLUME = { lowest: 0.1, highest: 5 } as const;
const AIR = { lowest: -10, highest: 35 } as const;
const FOOD = { lowest: 10, highest: 80 } as const;
/** How fast the twin's clock runs: one, three and seven days a second. */
const SPEEDS = [1, 3, 7] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, days a second: the page's heap, in a loop over its twelve weeks. */
const PREVIEW_RATE = 10;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The heap a check case asks for, over the reader's. */
function setupFrom(current: Heap, setting: CheckSetting): Heap {
  const n = (key: keyof Heap) => settingNumber(setting, key, current[key]);
  return { volume_m3: n("volume_m3"), air_c: n("air_c"), food: n("food") };
}

/**
 * The compost heap (`experiments.compost`): microbes eat a heap of grass and
 * leaves, their work turns to heat, the core warms to where they slow down and
 * cools as the food runs out; turning mixes the cool rim's food into the core.
 * From the browser port (`simulate/compost.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CompostPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.compost as CompostRequest | undefined) ?? null;
  const [chosen, setHeap] = useState<Heap | null>(null);
  const heap = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="compost"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.compost.at.heap")}</p>
          <p>{t("experiments.compost.at.heat")}</p>
          <p>{t("experiments.compost.at.turn")}</p>
        </>
      }
      whatHappens={<CompostModel />}
      computed={<CompostComputed />}
      sweetSpot={<CompostTrick heap={start} />}
    >
      {defaults.isPending || !heap ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CompostPlay heap={heap} onHeap={setHeap} />
      )}
    </ExhibitFrame>
  );
}

/** The page's heap warming and cooling over its twelve weeks, again and again, for the overview. */
export function CompostPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.compost as CompostRequest | undefined;
  return start ? <CompostPlay heap={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the heap's state at `day`. */
function statusOf(s: Say, heap: Heap, course: CompostRun, day: number, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const now = nowOf(course, day);
  const t = n(now.temp_c, 1);
  if (heap.air_c <= T_MIN_C) return s("cold", { air: n(heap.air_c, 0), least: n(T_MIN_C, 0) });
  if (day <= 0) return s("built", { t });
  if (day >= DAYS) {
    const f = course.figures;
    return s("done", { eaten: n(100 * f.eaten, 0), heat: n(f.heat_j / 3.6e6, 0) });
  }
  if (course.turns.some((d) => day >= d && day - d < 1)) return s("turned", { t });
  if (now.temp_c >= HOT_C) return s("hot", { t });
  const rising = nowOf(course, day - 0.25).temp_c < now.temp_c;
  return rising ? s("heating", { t }) : s("cooling", { t, food: n(100 * now.food_left, 0) });
}

/** The heap's size, the air and the food, what is seen and the figures, in the column beside the views. */
function CompostControls({
  heap,
  onHeap,
  course,
  day,
}: {
  heap: Heap;
  onHeap: (next: Heap) => void;
  course: CompostRun;
  day: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.compost.play.${key}`);
  const f = course.figures;
  return (
    <>
      <SliderField
        label={p("volume")}
        unit="m³"
        value={heap.volume_m3}
        min={VOLUME.lowest}
        max={VOLUME.highest}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("volume_hint")}
        onChange={(v) => onHeap({ ...heap, volume_m3: clamp(v, VOLUME.lowest, VOLUME.highest) })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={heap.air_c}
        min={AIR.lowest}
        max={AIR.highest}
        step={1}
        digits={0}
        marks={[5, 15]}
        hint={p("air_hint")}
        onChange={(v) => onHeap({ ...heap, air_c: clamp(v, AIR.lowest, AIR.highest) })}
      />
      <SliderField
        label={p("food")}
        unit="%"
        value={100 * heap.food}
        min={FOOD.lowest}
        max={FOOD.highest}
        step={5}
        digits={0}
        marks={[50]}
        hint={p("food_hint")}
        onChange={(v) => onHeap({ ...heap, food: clamp(v, FOOD.lowest, FOOD.highest) / 100 })}
      />
      <StatusLine>
        {statusOf((key, o) => t(`experiments.compost.play.status.${key}`, o), heap, course, day, locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "peak", label: p("peak_tile"), value: f.peak_c, digits: 1, unit: "°C" },
          { key: "peak_day", label: p("peak_day_tile"), value: f.peak_d, digits: 1, unit: "d" },
          { key: "warm", label: p("warm_tile"), value: f.warm_d, digits: 1, unit: "d" },
          { key: "hot", label: p("hot_tile"), value: f.hot_d, digits: 1, unit: "d" },
          { key: "most", label: p("most_tile"), value: f.most_w, digits: 0, unit: "W" },
          { key: "eaten", label: p("eaten_tile"), value: 100 * f.eaten, digits: 0, unit: "%" },
          { key: "heat", label: p("heat_tile"), value: f.heat_j / 3.6e6, digits: 0, unit: "kWh" },
        ]}
      />
    </>
  );
}

function CompostPlay({
  heap,
  onHeap,
  preview = false,
  paused = false,
}: { heap: Heap; onHeap?: (next: Heap) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [day, setDay] = useState(0);
  const [speed, setSpeed] = useState<Speed>(3);
  const [turns, setTurns] = useState<number[]>([]);
  const course = useMemo(() => run(heap, turns), [heap, turns]);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setDay((d) => (d + dt * PREVIEW_RATE) % DAYS);
      return;
    }
    // The clock stops at the end of the twelve weeks.
    const next = day + dt * speed;
    setDay(Math.min(next, DAYS));
    if (next >= DAYS) setRunning(false);
  });

  /** Back to the start: the heap built afresh, at the air's temperature, never turned. */
  const restart = () => {
    setDay(0);
    setTurns([]);
  };

  // A check case's "Set it up": its heap, built afresh, the clock running.
  useCheckSetting("compost", (setting) => {
    if (preview || !onHeap) return false;
    onHeap(setupFrom(heap, setting));
    restart();
    setRunning(true);
    return true;
  });

  const scene = <SceneView heap={heap} course={course} day={day} />;
  if (preview || !onHeap) return scene;

  const p = (key: string) => t(`experiments.compost.play.${key}`);
  /** Turned at the clock's hour: the rim's food mixed into the core. */
  const turn = () => {
    setTurns([...turns, Math.round(day * 24) / 24]);
    setRunning(true);
  };
  /** Run from the start again where the twelve weeks are over. */
  const go = (on: boolean) => {
    if (on && day >= DAYS) restart();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={day > 0} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={turn}
            disabled={day <= 0 || day >= DAYS || turns.length >= MOST_TURNS}
          >
            {p("turn")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.compost.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CompostControls heap={heap} onHeap={onHeap} course={course} day={day} />
        </div>
      </div>
    </WidgetCard>
  );
}
