import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RoastRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures as Tiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/roast";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RoastComputed, RoastModel, RoastTrick } from "./roast-sections";
import { CourseChart, SceneView, hottestOf } from "./roast-views";
import { figures, run, type Figures, type Roast, type Run } from "./simulate/roast";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Minutes of the roast in a second. */
type Speed = 5 | 20;
const SPEEDS: readonly Speed[] = [5, 20];
/** The sliders' ends, the engine's bounds. */
const RANGES = { mass_kg: [0.2, 5], oven_c: [120, 240], pull_c: [45, 65] } as const;
/** The buttons' ovens: a gentle, the page's and a hot one, °C. */
const OVENS = [
  ["gentle", 120],
  ["usual", 180],
  ["hot", 240],
] as const;
/** The preview: the rest, from the door to its end, every so many seconds. */
const PREVIEW_LOOP_S = 9;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

type Say = (key: string, values?: Record<string, string>) => string;

/** What the moment is: in the oven, at its door, the middle still climbing, at its hottest, or cooling. */
function statusOf(say: Say, course: Run, shown: Figures, at: number, locale: string): string {
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const frame = course.frames[at];
  const middle = n(frame[0]);
  const minutes = (steps: number) => n((steps * course.step_s) / 60, 0);
  if (at < course.out) return say("oven", { min: minutes(at), middle, surface: n(frame[frame.length - 1]) });
  if (at === course.out) return say("door", { middle, hottest: n(hottestOf(frame).c) });
  const rise = n(frame[0] - course.frames[course.out][0]);
  if (at < course.peak) return say("climbing", { min: minutes(at - course.out), middle, rise });
  const climb = n(shown.climb_s / 60, 0);
  if (at === course.peak) return say("peak", { min: climb, middle, rise });
  return say("after", { climb, peak: n(shown.peak_c), min: minutes(at - course.out), middle });
}

/** The running sentences with this roast's widest numbers, so that their line breaks stay from the start on. */
function widestOf(say: Say, course: Run, shown: Figures, locale: string): string[] {
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const [middle, climb] = [n(shown.peak_c), n(shown.climb_s / 60, 0)];
  const last = n(((course.frames.length - 1 - course.out) * course.step_s) / 60, 0);
  return [
    say("oven", { min: n(shown.oven_s / 60, 0), middle, surface: n(shown.door_surface_c) }),
    say("climbing", { min: climb, middle, rise: n(shown.rise_k) }),
    say("after", { climb, peak: middle, min: last, middle }),
  ];
}

/**
 * The roast that goes on cooking (`experiments.roast`): a ball of beef through the oven and on the table, from the browser port
 * (`simulate/roast.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RoastPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.roast as RoastRequest | undefined) ?? null;
  const [chosen, setRoast] = useState<Roast | null>(null);
  const roast = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="roast"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.roast.at.thermometer")}</p>
          <p>{t("experiments.roast.at.page")}</p>
        </>
      }
      whatHappens={<RoastModel />}
      computed={<RoastComputed />}
      sweetSpot={<RoastTrick roast={start} />}
    >
      {defaults.isPending || !roast ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RoastPlay roast={roast} onRoast={setRoast} />
      )}
    </ExhibitFrame>
  );
}

/** The rest on the table, again and again, for the overview. */
export function RoastPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.roast as RoastRequest | undefined;
  return start ? <RoastPlay roast={start} preview paused={paused} /> : <PreviewPending />;
}

/** The joint, the oven and when it comes out, what is happening, and the figures. */
function RoastControls({
  roast,
  onRoast,
  status,
  widest,
  shown,
}: {
  roast: Roast;
  onRoast: (next: Roast) => void;
  status: string;
  widest: readonly string[];
  shown: Figures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.roast.play.${key}`);
  const slider = (key: keyof Roast, unit: string) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: RANGES[key][0],
    max: RANGES[key][1],
    value: roast[key],
    onChange: (v: number) => onRoast({ ...roast, [key]: clamp(v, RANGES[key]) }),
  });
  return (
    <>
      <SliderField {...slider("mass_kg", "kg")} step={0.05} digits={2} marks={[1.5]} />
      <SliderField {...slider("oven_c", "°C")} step={5} digits={0} marks={[180]} />
      <SliderField {...slider("pull_c", "°C")} step={1} digits={0} marks={[50]} />
      {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" widest={widest}>
        {status}
      </StatusLine>
      <Tiles
        tiles={[
          { key: "rise", label: p("tiles.rise"), value: shown.rise_k, digits: 1, unit: "°C" },
          { key: "climb", label: p("tiles.climb"), value: shown.climb_s / 60, digits: 0, unit: "min" },
          { key: "peak", label: p("tiles.peak"), value: shown.peak_c, digits: 1, unit: "°C" },
          { key: "oven", label: p("tiles.oven"), value: shown.oven_s / 60, digits: 0, unit: "min" },
          { key: "mean", label: p("tiles.mean"), value: shown.door_mean_c, digits: 1, unit: "°C" },
          { key: "diameter", label: p("tiles.diameter"), value: 100 * shown.diameter_m, digits: 1, unit: "cm" },
        ]}
      />
    </>
  );
}

function RoastPlay({
  roast,
  onRoast,
  preview = false,
  paused = false,
}: { roast: Roast; onRoast?: (next: Roast) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const course = useMemo(() => run(roast), [roast]);
  const shown = useMemo(() => figures(roast, course), [roast, course]);
  /** Seconds since the oven's door closed on the joint; null: not started, just out of the oven. */
  const [clock, setClock] = useState<number | null>(null);
  const [speed, setSpeed] = useState<Speed>(5);
  const last = course.frames.length - 1;
  const end = last * course.step_s;
  const now = clock ?? shown.oven_s;
  const at = Math.min(last, Math.round(now / course.step_s));

  useFrameLoop(running, (dt) => {
    if (preview) {
      const rest = end - shown.oven_s;
      setClock(shown.oven_s + ((now - shown.oven_s + (dt * rest) / PREVIEW_LOOP_S) % rest));
      return;
    }
    const next = now + 60 * speed * dt;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** From a moment on; for a reader who asked for reduced motion straight to where it leads. */
  const from = (begin: number, leadsTo: number) => {
    const moving = startsRunning();
    setClock(moving ? begin : leadsTo);
    setRunning(moving);
  };
  const intoOven = () => from(0, shown.oven_s);
  const outOfOven = () => from(shown.oven_s, course.peak * course.step_s);
  const toggle = (next: boolean) => {
    if (next && now >= end) outOfOven();
    else setRunning(next);
  };
  /** Another joint or another oven: just out again, at rest. */
  const change = (next: Roast) => {
    setRunning(false);
    setClock(null);
    onRoast?.(next);
  };

  // A check case's "Set it up": its joint and its oven, just out.
  useCheckSetting("roast", (setting) => {
    if (preview || !onRoast) return false;
    const n = (key: keyof Roast) => clamp(settingNumber(setting, key, roast[key]), RANGES[key]);
    change({ mass_kg: n("mass_kg"), oven_c: n("oven_c"), pull_c: n("pull_c") });
    return true;
  });

  const scene = <SceneView roast={roast} course={course} shown={shown} at={at} />;
  if (preview || !onRoast) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.roast.play.${key}`, values);
  const say: Say = (key, values) => p(`status.${key}`, values);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={outOfOven}>
            {p("take_out")}
          </Button>
          <RunPauseButton running={running} onRunningChange={toggle} started={clock !== null && now < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(v) => p("speed", { minutes: String(v) })}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={intoOven}>
              {p("put_in")}
            </Button>
            {OVENS.map(([key, oven_c]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...roast, oven_c })}>
                {p(`ovens.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CourseChart course={course} at={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.roast.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RoastControls
            roast={roast}
            onRoast={change}
            status={statusOf(say, course, shown, at, locale)}
            widest={widestOf(say, course, shown, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
