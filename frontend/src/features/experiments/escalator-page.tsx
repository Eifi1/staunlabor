import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { EscalatorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/escalator";
import { EscalatorComputed, EscalatorModel, EscalatorTrick } from "./escalator-sections";
import { RaceView, ShareChart, useStairWords } from "./escalator-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BELT_M_S,
  figures,
  PEOPLE,
  RISE_M,
  STAND_STEPS,
  WALK_M_S,
  type EscalatorFigures,
  type Queue,
  type Setup,
} from "./simulate/escalator";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock runs ten times as fast as the escalators; the page says so. */
const FASTER = 10;
/** Where a check case's setting stands still, and the seconds between which the preview goes round. */
const CHECK_S = 60;
const PREVIEW_S = [60, 200] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The crowd and the escalator a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "queue">) => settingNumber(setting, key, current[key]);
  return {
    people: n("people"),
    share: n("share"),
    queue: setting.queue === "sorted" ? "sorted" : "mixed",
    rise_m: n("rise_m"),
    belt_m_s: n("belt_m_s"),
    walk_m_s: n("walk_m_s"),
    stand_steps: n("stand_steps"),
  };
}

/**
 * Stand on the right, walk on the left? (`experiments.escalator`): the same crowd before two escalators, one with a walking side, one on which
 * everyone stands, from the browser port (`simulate/escalator.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function EscalatorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.escalator as EscalatorRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="escalator"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.escalator.at.crowd")}</p>
          <p>{t("experiments.escalator.at.page")}</p>
        </>
      }
      whatHappens={<EscalatorModel />}
      computed={<EscalatorComputed />}
      sweetSpot={<EscalatorTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EscalatorPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Both crowds on their way up, again and again, for the overview; it starts with both escalators full. */
export function EscalatorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.escalator as EscalatorRequest | undefined;
  const [clock, setClock] = useState<number>(PREVIEW_S[0]);
  useFrameLoop(!paused, (dt) =>
    setClock((was) => (was + dt * FASTER > PREVIEW_S[1] ? PREVIEW_S[0] : was + dt * FASTER)),
  );
  return start ? <RaceView setup={start} time={clock} /> : <PreviewPending />;
}

/** What the reader is told: when each crowd is gone from the foot, and when one is up on average. */
function useStatus(f: EscalatorFigures): string {
  const { say, locale } = useStairWords();
  const n = (value: number) => formatNumber(value, 1, locale);
  const [keep, all, mean, standing] = [f.keep_s, f.all_s, f.mean_s, f.standing_s].map(n);
  const verdict = keep === all ? "same" : f.keep_s > f.all_s ? "all" : "keep";
  const crowd = say(`play.status.${verdict}`, { keep, all });
  return `${crowd} ${mean === standing ? say("play.status.mean_same", { mean }) : say("play.status.mean", { mean, standing })}`;
}

interface PartProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The crowd, the share that walks, the escalator and the people on it. */
function EscalatorSliders({ setup, onSetup }: PartProps) {
  const { say } = useStairWords();
  const slider = (
    key: Exclude<keyof Setup, "queue" | "share">,
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={say(`play.${key}`)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={say(`play.${key}_hint`)}
      onChange={(v) => onSetup({ [key]: clamp(key === "people" ? Math.round(v) : v, range) })}
    />
  );
  return (
    <>
      <SliderField
        label={say("play.share")}
        unit="%"
        value={100 * setup.share}
        min={0}
        max={100}
        step={1}
        digits={0}
        marks={[50]}
        hint={say("play.share_hint")}
        onChange={(v) => onSetup({ share: clamp(v, [0, 100]) / 100 })}
      />
      {slider("people", "", PEOPLE, 10, 0)}
      {slider("rise_m", "m", RISE_M, 1, 0)}
      {slider("stand_steps", "", STAND_STEPS, 0.1, 1)}
      {slider("walk_m_s", "m/s", WALK_M_S, 0.05, 2)}
      {slider("belt_m_s", "m/s", BELT_M_S, 0.01, 2)}
    </>
  );
}

function EscalatorTiles({ f }: { f: EscalatorFigures }) {
  const { say, locale } = useStairWords();
  const p = (key: string) => say(`play.${key}`);
  const n = (value: number) => formatNumber(value, 1, locale);
  const from = (key: "mean_from" | "walkers_from", none: string) => ({
    key,
    label: p(`${key}_tile`),
    // Rounded up: from the first whole person on.
    value: f[key] === null ? null : Math.ceil(f[key] - 1e-9),
    digits: 0,
    note: f[key] === null ? none : undefined,
  });
  return (
    <Figures
      tiles={[
        { key: "keep", label: p("keep_tile"), value: f.keep_min, digits: 1, unit: "1/min" },
        { key: "all", label: p("all_tile"), value: f.all_min, digits: 1, unit: "1/min" },
        {
          key: "stander",
          label: p("stander_tile"),
          value: f.stander_s,
          digits: 1,
          unit: "s",
          note: f.stander_s === null ? p("nobody") : undefined,
        },
        {
          key: "walker",
          label: p("walker_tile"),
          value: f.walker_s,
          digits: 1,
          unit: "s",
          note: f.walker_s === null ? p("nobody") : undefined,
        },
        { key: "standing", label: p("standing_tile"), value: f.standing_s, digits: 1, unit: "s" },
        from("mean_from", p("never")),
        from("walkers_from", f.walker_s === null ? p("nobody") : p("never")),
        {
          key: "own",
          label: p("own_tile"),
          value: f.own_m,
          digits: 1,
          unit: "m",
          note: say("play.own_note", { walk: n(f.walk_s), ride: n(f.ride_s) }),
        },
      ]}
    />
  );
}

function EscalatorPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { say } = useStairWords();
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(0);
  const f = useMemo(() => figures(setup), [setup]);
  const status = useStatus(f);
  const p = (key: string) => say(`play.${key}`);
  // Until the last of both crowds are up; a new setup may end sooner than the clock stands.
  const end = Math.ceil(Math.max(f.keep_s, f.all_s) + f.ride_s);
  const time = Math.min(clock, end);

  useFrameLoop(running, (dt) => {
    const next = time + dt * FASTER;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its crowd and escalator, a minute after the crowd came.
  useCheckSetting("escalator", (setting) => {
    onSetup(setupFrom(setup, setting));
    setRunning(false);
    setClock(CHECK_S);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={time > 0}
            disabled={time >= end && !running}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("queue")}
            labelPlacement="above"
            size="sm"
            value={setup.queue}
            onChange={(queue: Queue) => onSetup({ ...setup, queue })}
            options={[
              { value: "mixed", label: p("queue_mixed") },
              { value: "sorted", label: p("queue_sorted") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <RaceView setup={setup} time={time} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ShareChart setup={setup} f={f} />
            <figcaption className="text-center text-caption text-muted">{say("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {/* The clock stops once the reader is in the field: a running one would overwrite what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("time")}
              unit="s"
              value={time}
              min={0}
              max={end}
              step={1}
              digits={0}
              onChange={(v) => {
                setRunning(false);
                setClock(clamp(v, [0, end]));
              }}
            />
          </div>
          <EscalatorSliders setup={setup} onSetup={(next) => onSetup({ ...setup, ...next })} />
          <EscalatorTiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
