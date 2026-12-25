import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeatpackRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heatpack";
import { ExhibitFrame } from "./exhibit-frame";
import { HeatpackComputed, HeatpackModel, HeatpackTrick } from "./heatpack-sections";
import { SceneView, courseOf, nowOf, type Course } from "./heatpack-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOIL_C, MELT_C, figures, type HeatPackFigures, type Moment, type Pad } from "./simulate/heatpack";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the filling in g, the air in °C, the wool in mm. */
const MASS_G = { lowest: 50, highest: 500 } as const;
const AIR = { lowest: -15, highest: 35 } as const;
const WRAP = { lowest: 0, highest: 10 } as const;
/** How fast the twin's clock runs: one, five and fifteen minutes a second. */
const SPEEDS = [60, 300, 900] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, times real time: the page's pad clicked, in a loop to its settling. */
const PREVIEW_RATE = 600;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The pad a check case asks for, over the reader's. */
function setupFrom(current: Pad, setting: CheckSetting): Pad {
  const n = (key: keyof Pad) => settingNumber(setting, key, current[key]);
  return { mass_kg: n("mass_kg"), start_c: n("start_c"), air_c: n("air_c"), wrap_mm: n("wrap_mm") };
}

/**
 * The heat pad with the click (`experiments.heatpack`): a pouch of supercooled
 * sodium acetate trihydrate set off by a click, holding 58 °C while it
 * crystallises, then cooling; recharged in boiling water. From the browser port
 * (`simulate/heatpack.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function HeatpackPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.heatpack as HeatpackRequest | undefined) ?? null;
  const [chosen, setPad] = useState<Pad | null>(null);
  const pad = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="heatpack"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heatpack.at.pad")}</p>
          <p>{t("experiments.heatpack.at.click")}</p>
          <p>{t("experiments.heatpack.at.recharge")}</p>
        </>
      }
      whatHappens={<HeatpackModel />}
      computed={<HeatpackComputed />}
      sweetSpot={<HeatpackTrick pad={start} />}
    >
      {defaults.isPending || !pad ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeatpackPlay pad={pad} onPad={setPad} />
      )}
    </ExhibitFrame>
  );
}

/** The page's pad clicked and crystallising, again and again, for the overview. */
export function HeatpackPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heatpack as HeatpackRequest | undefined;
  return start ? <HeatpackPlay pad={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the pad's state now and what a click does or did. */
function statusOf(s: Say, course: Course, now: Moment, shown: HeatPackFigures, dud: boolean, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const temp = n(now.temp_c, 1);
  if (dud && now.temp_c >= MELT_C) return s("dud", { t: temp });
  if (!course.done) {
    if (now.temp_c >= MELT_C) return s("hot", { t: temp });
    return s("supercooled", { t: temp, under: n(MELT_C - now.temp_c, 1), share: n(100 * shown.share, 0) });
  }
  if (now.solid < 1) return s("plateau", { share: n(100 * shown.share, 0), plateau: n(shown.plateau_s / 60, 1) });
  if (now.temp_c - (course.clicked?.air_c ?? now.temp_c) > 1) return s("cooling", { t: temp });
  return s("settled");
}

/** The filling, the air and the wool, what is seen and the figures, in the column beside the views. */
function HeatpackControls({
  pad,
  onPad,
  course,
  now,
  shown,
  dud,
}: {
  pad: Pad;
  onPad: (next: Pad) => void;
  course: Course;
  now: Moment;
  shown: HeatPackFigures;
  dud: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.heatpack.play.${key}`);
  const kj = (j: number) => j / 1000;
  return (
    <>
      <SliderField
        label={p("mass")}
        unit="g"
        value={pad.mass_kg * 1000}
        min={MASS_G.lowest}
        max={MASS_G.highest}
        step={10}
        digits={0}
        marks={[150]}
        hint={p("mass_hint")}
        onChange={(v) => onPad({ ...pad, mass_kg: clamp(v, MASS_G.lowest, MASS_G.highest) / 1000 })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={pad.air_c}
        min={AIR.lowest}
        max={AIR.highest}
        step={1}
        digits={0}
        marks={[0, 20]}
        hint={p("air_hint")}
        onChange={(v) => {
          const air = clamp(v, AIR.lowest, AIR.highest);
          onPad({ ...pad, air_c: air, start_c: air });
        }}
      />
      <SliderField
        label={p("wrap")}
        unit="mm"
        value={pad.wrap_mm}
        min={WRAP.lowest}
        max={WRAP.highest}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("wrap_hint")}
        onChange={(v) => onPad({ ...pad, wrap_mm: clamp(v, WRAP.lowest, WRAP.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.heatpack.play.status.${key}`, o), course, now, shown, dud, locale)}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
          { key: "plateau", label: p("plateau_tile"), value: shown.plateau_s / 60, digits: 1, unit: "min" },
          { key: "warm", label: p("warm_tile"), value: shown.warm_s / 60, digits: 1, unit: "min" },
          { key: "loss", label: p("loss_tile"), value: shown.loss_w_k, digits: 3, unit: "W/K" },
          { key: "click", label: p("click_tile"), value: kj(shown.at_click_j), digits: 1, unit: "kJ" },
          { key: "out", label: p("out_tile"), value: kj(shown.heat_out_j), digits: 1, unit: "kJ" },
          { key: "recharge", label: p("recharge_tile"), value: kj(shown.recharge_j), digits: 1, unit: "kJ" },
        ]}
      />
    </>
  );
}

function HeatpackPlay({
  pad,
  onPad,
  preview = false,
  paused = false,
}: { pad: Pad; onPad?: (next: Pad) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(300);
  const [hot, setHot] = useState(false);
  const [clickAt, setClickAt] = useState<number | null>(preview ? 0 : null);
  const [dud, setDud] = useState(false);
  const course = courseOf(pad, hot, clickAt);
  const now = nowOf(course, pad, clock);
  // The figures of the click the pad had, or of a click now.
  const shown = figures(
    course.done && course.clicked ? course.clicked : { ...pad, start_c: Math.min(now.temp_c, BOIL_C) },
  );

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW_RATE) % course.end);
      return;
    }
    // The clock stops where the pad is back at the air's temperature.
    const next = clock + dt * speed;
    setClock(Math.min(next, course.end));
    if (next >= course.end) setRunning(false);
  });

  /** Back to the page's start: liquid at the air's temperature, the clock at naught. */
  const restart = () => {
    setHot(false);
    setClickAt(null);
    setDud(false);
    setClock(0);
  };

  // A check case's "Set it up": its pad, liquid at its start, clicked at once.
  useCheckSetting("heatpack", (setting) => {
    if (preview || !onPad) return false;
    onPad(setupFrom(pad, setting));
    restart();
    setClickAt(0);
    setRunning(true);
    return true;
  });

  const scene = <SceneView pad={pad} course={course} clock={clock} />;
  if (preview || !onPad) return scene;

  const p = (key: string) => t(`experiments.heatpack.play.${key}`);
  /** The disc flexed: crystals if the liquid is below the melting point, else nothing. */
  const click = () => {
    if (now.temp_c >= MELT_C) {
      setDud(true);
      return;
    }
    setDud(false);
    setClickAt(clock);
    setRunning(true);
  };
  /** Into boiling water: liquid at 100 °C, cooling from the clock's naught. */
  const recharge = () => {
    setHot(true);
    setClickAt(null);
    setDud(false);
    setClock(0);
    setRunning(true);
  };
  /** Run from the start again where the pad has settled; at rest, the run is the click. */
  const run = (on: boolean) => {
    if (on && clock >= course.end) restart();
    if (on && !course.done && !hot) setClickAt(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={click} disabled={course.done}>
            {p("click")}
          </Button>
          <Button variant="secondary" size="sm" onClick={recharge}>
            {p("recharge")}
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
            labelOf={(s) => t(`experiments.heatpack.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HeatpackControls pad={pad} onPad={onPad} course={course} now={now} shown={shown} dud={dud} />
        </div>
      </div>
    </WidgetCard>
  );
}
