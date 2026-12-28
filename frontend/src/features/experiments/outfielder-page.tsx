import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OutfielderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/outfielder";
import { ExhibitFrame } from "./exhibit-frame";
import { BALLS } from "./outfielder-balls";
import { OutfielderComputed, OutfielderModel, OutfielderTrick } from "./outfielder-sections";
import { ImageChart, SceneView } from "./outfielder-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  flight,
  run,
  RUNNERS,
  STEPS_PER_S,
  type CatchFigures,
  type Runner,
  type Step,
  type Throw,
} from "./simulate/outfielder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];
/** Slower than this he stands, m/s: the status rounds to a tenth. */
const STANDS_M_S = 0.05;
/** The buttons' balls fly as the study has them: this steep, and in a cricket ball's air. */
const STUDY = { angle_deg: 45, drag_per_m: 0.007 } as const;
/** The preview: from where in the flight its clock starts, how fast it runs and how long the catch stands, s of the flight. */
const PREVIEW = { from: 1.75, speed: 0.6, rest: 0.9 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The throw a check case asks for, over the reader's. */
function setupFrom(current: Throw, setting: CheckSetting): Throw {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    speed_m_s: n("speed_m_s", current.speed_m_s),
    angle_deg: n("angle_deg", current.angle_deg),
    drag_per_m: n("drag_per_m", current.drag_per_m),
    top_m_s: n("top_m_s", current.top_m_s),
    wait_s: n("wait_s", current.wait_s),
    runner: RUNNERS.find((r) => r === setting.runner) ?? current.runner,
  };
}

type Say = (key: string, values?: Record<string, string>) => string;

/** How the catch ended: caught on the run or standing, or by how much the ball came down in front of him or behind. */
function endOf(say: Say, n: (v: number) => string, shown: CatchFigures): string {
  const t = n(shown.flight_s);
  if (!shown.caught) return say(shown.miss_m > 0 ? "front" : "behind", { t, miss: n(Math.abs(shown.miss_m)) });
  if (Math.abs(shown.end_m_s) < STANDS_M_S) return say("caught_still", { t });
  return say(shown.end_m_s < 0 ? "caught_forward" : "caught_back", { t, v: n(Math.abs(shown.end_m_s)) });
}

/** What the runner is doing now. */
function nowOf(say: Say, n: (v: number) => string, thrown: Throw, clock: number, step: Step): string {
  const t = n(clock);
  if (clock < thrown.wait_s) return say("look", { t });
  if (Math.abs(step.u) < STANDS_M_S) return say("still", { t });
  return say(step.u < 0 ? "forward" : "back", { t, v: n(Math.abs(step.u)) });
}

/**
 * Running until the ball rises evenly (`experiments.outfielder`): a ball thrown high towards a runner, who goes by the rule of the even
 * climb or by one of three others, from the browser port (`simulate/outfielder.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function OutfielderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.outfielder as OutfielderRequest | undefined) ?? null;
  const [chosen, setThrow] = useState<Throw | null>(null);
  const thrown = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="outfielder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.outfielder.at.ball")}</p>
          <p>{t("experiments.outfielder.at.rule")}</p>
          <p>{t("experiments.outfielder.at.others")}</p>
        </>
      }
      whatHappens={<OutfielderModel />}
      computed={<OutfielderComputed />}
      sweetSpot={<OutfielderTrick start={start} />}
    >
      {defaults.isPending || !thrown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OutfielderPlay thrown={thrown} onThrow={setThrow} />
      )}
    </ExhibitFrame>
  );
}

/** A throw and its catch, again and again, for the overview. */
export function OutfielderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.outfielder as OutfielderRequest | undefined;
  return start ? <OutfielderPlay thrown={start} preview paused={paused} /> : <PreviewPending />;
}

/** The ball and the runner's legs, what is happening and the figures, in the column beside the views. */
function OutfielderControls({
  thrown,
  onThrow,
  shown,
  status,
  widest,
}: {
  thrown: Throw;
  onThrow: (next: Throw) => void;
  shown: CatchFigures;
  status: string;
  widest: readonly string[];
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.outfielder.play.${key}`);
  const slider = (key: Exclude<keyof Throw, "runner">, unit: string, min: number, max: number) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min,
    max,
    value: thrown[key],
    onChange: (v: number) => onThrow({ ...thrown, [key]: clamp(v, min, max) }),
  });
  /** The image's rate in centimetres a second on a pane 1 m off. */
  const cm = (rate: number | null) => (rate === null ? null : 100 * rate);
  return (
    <>
      {/* Two lines kept free: the sentences differ in length, and the sliders below would jump. */}
      <StatusLine className="min-h-[2lh] text-sm font-medium text-primary" widest={widest}>
        {status}
      </StatusLine>
      <SliderField {...slider("speed_m_s", "m/s", 18, 30)} step={0.1} digits={1} marks={[24]} />
      <SliderField {...slider("angle_deg", "°", 30, 75)} step={1} digits={0} marks={[45]} />
      <SliderField {...slider("drag_per_m", "1/m", 0, 0.02)} step={0.001} digits={3} marks={[0.007]} />
      <SliderField {...slider("top_m_s", "m/s", 2, 10)} step={0.1} digits={1} />
      <SliderField {...slider("wait_s", "s", 0.2, 1.5)} step={0.1} digits={1} />
      <Figures
        tiles={[
          { key: "rate_start", label: p("rate_start"), value: cm(shown.rate_start), digits: 0, unit: "cm/s" },
          { key: "rate_end", label: p("rate_end"), value: cm(shown.rate_end), digits: 0, unit: "cm/s" },
          { key: "most", label: p("most"), value: shown.most_m_s, digits: 1, unit: "m/s" },
          { key: "land", label: p("land"), value: shown.land_m, digits: 1, unit: "m" },
          { key: "vacuum", label: p("vacuum"), value: shown.vacuum_m, digits: 1, unit: "m" },
        ]}
      />
    </>
  );
}

/** Which ball, by the study's three, and what the runner goes by. */
function OutfielderChoices({ thrown, onThrow }: { thrown: Throw; onThrow: (next: Throw) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.outfielder.play.${key}`);
  const choose = (runner: Runner) => onThrow({ ...thrown, runner });
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label={p("act")}>
        {RUNNERS.map((runner) => (
          <Button
            key={runner}
            size="sm"
            variant={thrown.runner === runner ? "default" : "secondary"}
            aria-pressed={thrown.runner === runner}
            onClick={() => choose(runner)}
          >
            {p(`runners.${runner}`)}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={p("which")}>
        {BALLS.map(([key, speed]) => (
          <Button
            key={key}
            size="sm"
            variant="secondary"
            onClick={() => onThrow({ ...thrown, ...STUDY, speed_m_s: speed })}
          >
            {p(`balls.${key}`)}
          </Button>
        ))}
      </div>
    </>
  );
}

/** A throw's flight, its runner, the same man had he stayed, and the page's figures. */
function useCatch(thrown: Throw) {
  return useMemo(() => {
    const balls = flight(thrown);
    const steps = run(thrown, balls);
    return { balls, steps, standing: run({ ...thrown, runner: "stand" }, balls), shown: figures(thrown, balls, steps) };
  }, [thrown]);
}

function OutfielderPlay({
  thrown,
  onThrow,
  preview = false,
  paused = false,
}: { thrown: Throw; onThrow?: (next: Throw) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? PREVIEW.from : null);
  const [speed, setSpeed] = useState<Speed>(1);
  const { balls, steps, standing, shown } = useCatch(thrown);
  const end = shown.flight_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % (end + PREVIEW.rest));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** From the thrower's hand; for a reader who asked for reduced motion, straight to the end. */
  const launch = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) launch();
    else setRunning(next);
  };
  /** Another ball or another runner: not thrown yet. */
  const change = (next: Throw) => {
    setRunning(false);
    setClock(null);
    onThrow?.(next);
  };

  // A check case's "Set it up": its ball and its runner.
  useCheckSetting("outfielder", (setting) => {
    if (preview || !onThrow) return false;
    change(setupFrom(thrown, setting));
    return true;
  });

  const now = clock ?? 0;
  const at = now >= end ? balls.length - 1 : Math.min(Math.floor(now * STEPS_PER_S), balls.length - 1);
  const scene = <SceneView balls={balls} steps={steps} shown={shown} at={at} />;
  if (preview || !onThrow) return scene;

  const p = (key: string) => t(`experiments.outfielder.play.${key}`);
  const n = (v: number) => formatNumber(v, 1, locale);
  const say: Say = (key, values) => t(`experiments.outfielder.play.status.${key}`, values);
  const status =
    clock === null ? say("ready") : clock >= end ? endOf(say, n, shown) : nowOf(say, n, thrown, clock, steps[at]);
  const most = { t: n(end), v: n(shown.most_m_s) };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={launch}>
            {p("throw")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <OutfielderChoices thrown={thrown} onThrow={change} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ImageChart balls={balls} steps={steps} standing={standing} shown={shown} at={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.outfielder.image.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OutfielderControls
            thrown={thrown}
            onThrow={change}
            shown={shown}
            status={status}
            widest={["forward", "back"].map((key) => say(key, most))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
