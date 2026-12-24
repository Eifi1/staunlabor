import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LoopRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/loop";
import { ExhibitFrame } from "./exhibit-frame";
import { LoopComputed, LoopModel, LoopTrick } from "./loop-sections";
import { PushView, SceneView } from "./loop-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BODIES, figures, moment, run, type Body, type Loop, type LoopFigures } from "./simulate/loop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the start and the loop in cm, the ball in cm, the rails at most this share of the ball. */
const START_CM = { lowest: 5, highest: 100 } as const;
const LOOP_CM = { lowest: 12.5, highest: 30 } as const;
const BALL_CM = { lowest: 1, highest: 5 } as const;
const MOST_GAP_SHARE = 0.8;
/** How fast the twin's clock runs: a tenth, a quarter of real time, real time. */
const SPEEDS = [0.1, 0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, times real time, and how long it rests at the end, in the run's seconds. */
const PREVIEW = { rate: 0.25, rest: 0.3 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The loop a check case asks for, over the reader's. */
function setupFrom(current: Loop, setting: CheckSetting): Loop {
  const n = (key: keyof Loop) => settingNumber(setting, key, current[key] as number);
  const body = BODIES.find((b) => b === setting.body) ?? current.body;
  return { loop_m: n("loop_m"), ball_m: n("ball_m"), gap_m: n("gap_m"), body, start_m: n("start_m") };
}

/**
 * The ball in the loop (`experiments.loop`): a ball let go on a ramp runs
 * round a loop, or falls off near its top, or rolls back, from the browser
 * port (`simulate/loop.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function LoopPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.loop as LoopRequest | undefined) ?? null;
  const [chosen, setLoop] = useState<Loop | null>(null);
  const loop = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="loop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.loop.at.track")}</p>
          <p>{t("experiments.loop.at.try")}</p>
        </>
      }
      whatHappens={<LoopModel />}
      computed={<LoopComputed />}
      sweetSpot={<LoopTrick loop={loop} />}
    >
      {defaults.isPending || !loop ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LoopPlay loop={loop} onLoop={setLoop} />
      )}
    </ExhibitFrame>
  );
}

/** The page's ball let go again and again, for the overview. */
export function LoopPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.loop as LoopRequest | undefined;
  return start ? <LoopPlay loop={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: through, off at an angle and where it lands, or back. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: LoopFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o: Record<string, string>) => t(`experiments.loop.play.status.${key}`, o);
  const least = n(100 * shown.least_m, 1);
  if (shown.outcome === "through")
    return s("through", { v: n(shown.top_m_s ?? 0, 2), g: n(shown.top_g ?? 0, 2), least });
  if (shown.outcome === "falls")
    return s("falls", {
      phi: n(shown.leave_deg ?? 0, 1),
      h: n(100 * (shown.leave_m ?? 0), 1),
      land: n(shown.land_deg ?? 0, 1),
      least,
    });
  return s("back", { phi: n(shown.turn_deg ?? 0, 1), least });
}

/** The start, the rails, the ball and the loop, what is seen and the figures, in the column beside the views. */
function LoopControls({ loop, onLoop, shown }: { loop: Loop; onLoop: (next: Loop) => void; shown: LoopFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.loop.play.${key}`);
  const ballCm = 100 * loop.ball_m;
  const mostGapMm = MOST_GAP_SHARE * 10 * ballCm;
  /** A new ball keeps the rails, as far apart as it allows. */
  const ball = (cm: number) => {
    const d = clamp(cm, BALL_CM.lowest, BALL_CM.highest) / 100;
    onLoop({ ...loop, ball_m: d, gap_m: Math.min(loop.gap_m, MOST_GAP_SHARE * d) });
  };
  return (
    <>
      <SliderField
        label={p("start")}
        unit="cm"
        value={100 * loop.start_m}
        min={START_CM.lowest}
        max={START_CM.highest}
        step={0.5}
        digits={1}
        hint={p("start_hint")}
        onChange={(v) => onLoop({ ...loop, start_m: clamp(v, START_CM.lowest, START_CM.highest) / 100 })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={1000 * loop.gap_m}
        min={0}
        max={mostGapMm}
        step={0.1}
        digits={1}
        marks={[(10 * ballCm) / Math.SQRT2]}
        disabled={loop.body === "block"}
        hint={p("gap_hint")}
        onChange={(v) => onLoop({ ...loop, gap_m: clamp(v, 0, mostGapMm) / 1000 })}
      />
      <SliderField
        label={p("ball")}
        unit="cm"
        value={ballCm}
        min={BALL_CM.lowest}
        max={BALL_CM.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("ball_hint")}
        onChange={ball}
      />
      <SliderField
        label={p("radius")}
        unit="cm"
        value={100 * loop.loop_m}
        min={LOOP_CM.lowest}
        max={LOOP_CM.highest}
        step={0.5}
        digits={1}
        marks={[15]}
        hint={p("radius_hint")}
        onChange={(v) => onLoop({ ...loop, loop_m: clamp(v, LOOP_CM.lowest, LOOP_CM.highest) / 100 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "least", label: p("least_tile"), value: 100 * shown.least_m, digits: 1, unit: "cm" },
          { key: "ratio", label: p("ratio_tile"), value: shown.least_ratio, digits: 2, unit: "ρ" },
          { key: "path", label: p("path_tile"), value: 100 * shown.path_m, digits: 2, unit: "cm" },
          { key: "spin", label: p("spin_tile"), value: 100 * shown.spin_share, digits: 1, unit: "%" },
          { key: "foot", label: p("foot_tile"), value: shown.foot_g, digits: 2, unit: "g" },
          {
            key: "top",
            label: p("top_tile"),
            value: shown.top_g,
            digits: 2,
            unit: "g",
            note: shown.top_g === null ? p("not_reached") : undefined,
          },
          { key: "speed", label: p("speed_tile"), value: shown.foot_m_s, digits: 2, unit: "m/s" },
          { key: "leave", label: p("leave_tile"), value: shown.leave_deg, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

/** The body and the clock's speed, above the views. */
function LoopChoices({
  loop,
  onLoop,
  speed,
  onSpeed,
}: {
  loop: Loop;
  onLoop: (next: Loop) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={t("experiments.loop.play.body")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={loop.body}
        onChange={(v: Body) => onLoop({ ...loop, body: v })}
        options={BODIES.map((b) => ({ value: b, label: t(`experiments.loop.play.${b}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function LoopPlay({
  loop,
  onLoop,
  preview = false,
  paused = false,
}: { loop: Loop; onLoop?: (next: Loop) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const shown = figures(loop);
  const course = useMemo(() => run(loop), [loop]);
  const end = course.end_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW.rate) % (end + PREVIEW.rest));
      return;
    }
    // The page's clock stops where the run ends: through, landed, or back at the start.
    const next = clock + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its loop and start, the ball let go afresh.
  useCheckSetting("loop", (setting) => {
    if (preview || !onLoop) return false;
    onLoop(setupFrom(loop, setting));
    setClock(0);
    setRunning(true);
    return true;
  });

  const now = moment(loop, course, clock);
  const scene = <SceneView loop={loop} shown={shown} course={course} now={now} />;
  if (preview || !onLoop) return scene;

  const p = (key: string) => t(`experiments.loop.play.${key}`);
  /** Let go again where the run has already ended. */
  const go = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };
  /** Any change lets the ball go afresh. */
  const change = (next: Loop) => {
    onLoop(next);
    setClock(0);
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => change({ ...loop, start_m: shown.least_m })}>
            {p("just_enough")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <LoopChoices loop={loop} onLoop={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl space-y-3`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PushView loop={loop} shown={shown} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("push_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LoopControls loop={loop} onLoop={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
