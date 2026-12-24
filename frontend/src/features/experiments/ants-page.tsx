import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AntsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AntsComputed, AntsModel, AntsTrick } from "./ants-sections";
import { BridgeView, MinutesView, RunsView } from "./ants-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ants";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EXHIBIT_EXPONENT,
  EXHIBIT_SEED,
  EXPONENTS,
  GOSS_BINS,
  LATE_MIN,
  NEST,
  SHORT,
  SHORT_CM,
  TICKS_PER_MIN,
  binOf,
  choice,
  figures,
  many,
  marksAt,
  run,
  type AntFigures,
  type AntRun,
  type Bridge,
} from "./simulate/ants";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the long branch (cm, Goss et al.'s 25 marked) and the ants a minute. */
const LONG = { lowest: SHORT_CM, highest: 37.5 } as const;
const RATE = { lowest: 5, highest: 120 } as const;
/** How fast the minutes run: ten, thirty and 120 times. */
const SPEEDS = [10, 30, 120] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's speed, in a loop over the page's first ten minutes. */
const PREVIEW = { speed: 20, loop: 10 * TICKS_PER_MIN } as const;

/** Goss et al.'s runs with the short branch at four fifths or more, in per cent: 13 of 14. */
const GOSS_SHARE = (100 * GOSS_BINS[GOSS_BINS.length - 1]) / GOSS_BINS.reduce((a, b) => a + b, 0);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The bridge a check case asks for, over the reader's. */
function setupFrom(current: Bridge, setting: CheckSetting): Bridge {
  const n = (key: "long_cm" | "ants_per_min" | "exponent" | "seed") => settingNumber(setting, key, current[key]);
  const late = setting.late === "on" ? true : setting.late === "off" ? false : current.late;
  return { long_cm: n("long_cm"), ants_per_min: n("ants_per_min"), exponent: n("exponent"), late, seed: n("seed") };
}

/**
 * The ants on two bridges (`experiments.ants`): a colony between its nest and
 * its food over a bridge that forks into a short and a long branch, every ant
 * choosing by the marks of those before it; within minutes nearly all take
 * the short one, though none compares them. From the browser port
 * (`simulate/ants.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function AntsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ants as AntsRequest | undefined) ?? null;
  const [chosen, setBridge] = useState<Bridge | null>(null);
  const bridge = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ants"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ants.at.bridge")}</p>
          <p>{t("experiments.ants.at.play")}</p>
          <p>{t("experiments.ants.at.end")}</p>
        </>
      }
      whatHappens={<AntsModel />}
      computed={<AntsComputed />}
      sweetSpot={<AntsTrick exponent={bridge?.exponent ?? EXHIBIT_EXPONENT} />}
    >
      {defaults.isPending || !bridge ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AntsPlay bridge={bridge} onBridge={setBridge} />
      )}
    </ExhibitFrame>
  );
}

/** The page's colony over its first ten minutes, again and again, for the overview. */
export function AntsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ants as AntsRequest | undefined;
  return start ? <AntsPlay bridge={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the bridge before the first ant, the minute's state, or how the run ended. */
function statusOf(say: Say, r: AntRun, f: AntFigures, tick: number, locale: string) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const arm = say(r.bridge.long_cm === SHORT_CM ? "arm_left" : "arm_short");
  const end = r.minutes * TICKS_PER_MIN;
  if (tick >= end) {
    const values = { arm, share: n(100 * f.share, 1), d: n(f.decided_min ?? 0) };
    if (r.bridge.late) return say("trapped", values);
    if (f.decided_min === null) return say("undecided", values);
    return say(f.short_wins ? "won" : "lost", values);
  }
  if (tick <= 0) return say("start", { arm });
  if (r.bridge.late && tick < LATE_MIN * TICKS_PER_MIN)
    return say("waiting", { m: n(Math.floor(tick / TICKS_PER_MIN)) });
  const minute = Math.floor(tick / TICKS_PER_MIN);
  const m = marksAt(r, Math.floor(tick))[NEST];
  const p = n(100 * choice(m[SHORT], m[1], r.bridge.exponent));
  const shown = r.total[minute] ? n((100 * r.short[minute]) / r.total[minute]) : "–";
  return say("walking", { m: n(minute), arm, share: shown, p });
}

/** The short branch late or not, `n` and the speed, above the views. */
function TopRow(props: {
  bridge: Bridge;
  onBridge: (next: Bridge) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ants.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("late")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={props.bridge.late ? "on" : "off"}
        onChange={(v: string) => props.onBridge({ ...props.bridge, late: v === "on" })}
        options={[
          { value: "off", label: p("late_off") },
          { value: "on", label: p("late_on") },
        ]}
      />
      <ToggleGroup
        label={p("exponent")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(props.bridge.exponent)}
        onChange={(v: string) => props.onBridge({ ...props.bridge, exponent: Number(v) })}
        options={EXPONENTS.map((e) => ({ value: String(e), label: `n = ${e}` }))}
      />
      <SpeedToggle
        speeds={SPEEDS}
        value={props.speed}
        onChange={props.onSpeed}
        labelOf={(s) => t(`experiments.ants.play.speeds.${s}`)}
      />
    </div>
  );
}

/** The long branch and the ants a minute, the status and the figures, beside the views. */
function AntsControls(props: {
  bridge: Bridge;
  onBridge: (next: Bridge) => void;
  f: AntFigures;
  won: number;
  status: string;
}) {
  const { t } = useTranslation();
  const { bridge, onBridge, f } = props;
  const p = (key: string) => t(`experiments.ants.play.${key}`);
  return (
    <>
      <SliderField
        label={p("long")}
        unit="cm"
        value={bridge.long_cm}
        min={LONG.lowest}
        max={LONG.highest}
        step={0.5}
        digits={1}
        marks={[SHORT_CM, 2 * SHORT_CM]}
        hint={p("long_hint")}
        onChange={(v) => onBridge({ ...bridge, long_cm: Math.round(2 * clamp(v, LONG.lowest, LONG.highest)) / 2 })}
      />
      <SliderField
        label={p("rate")}
        unit={p("rate_unit")}
        value={bridge.ants_per_min}
        min={RATE.lowest}
        max={RATE.highest}
        step={5}
        digits={0}
        marks={[60]}
        hint={p("rate_hint")}
        onChange={(v) => onBridge({ ...bridge, ants_per_min: clamp(v, RATE.lowest, RATE.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {props.status}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share_tile"), value: 100 * f.share, digits: 1, unit: "%" },
          { key: "decided", label: p("decided_tile"), value: f.decided_min, digits: 0, unit: p("minute_unit") },
          { key: "lead", label: p("lead_tile"), value: f.lead_s, digits: 2, unit: "s" },
          { key: "ratio", label: p("ratio_tile"), value: f.ratio, digits: 1 },
          { key: "won", label: p("won_tile"), value: props.won, digits: 0 },
          { key: "goss", label: p("goss_tile"), value: GOSS_SHARE, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function AntsPlay({
  bridge,
  onBridge,
  preview = false,
  paused = false,
}: { bridge: Bridge; onBridge?: (next: Bridge) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [tick, setTick] = useState(0);
  const [speed, setSpeed] = useState<Speed>(10);
  const r = useMemo(() => run(bridge), [bridge]);
  const f = figures(bridge, r);
  const { long_cm, ants_per_min, exponent, late } = bridge;
  // The hundred runs take some tens of milliseconds: counted for the bridge the
  // sliders settle on, not for every step they pass; the same for every new run.
  const colony = useMemo(
    () => ({ long_cm, ants_per_min, exponent, late, seed: EXHIBIT_SEED }),
    [long_cm, ants_per_min, exponent, late],
  );
  const settled = useDeferredValue(colony);
  const hundred = useMemo(() => (preview ? null : many(settled)), [preview, settled]);
  const end = r.minutes * TICKS_PER_MIN;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setTick((k) => (k + dt * PREVIEW.speed * 4) % PREVIEW.loop);
      return;
    }
    // Four ticks a second of the colony's time; the clock stops at the run's end.
    const next = tick + dt * speed * 4;
    setTick(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** A new bridge or a new run starts again at naught, waiting. */
  const change = (next: Bridge) => {
    onBridge?.(next);
    setTick(0);
    setRunning(false);
  };

  // A check case's "Set it up": its bridge and run, from the first ant, running.
  useCheckSetting("ants", (setting) => {
    if (preview || !onBridge) return false;
    onBridge(setupFrom(bridge, setting));
    setTick(0);
    setRunning(true);
    return true;
  });

  const view = <BridgeView r={r} tick={tick} />;
  if (preview || !onBridge || !hundred) return view;

  const p = (key: string) => t(`experiments.ants.play.${key}`);
  const done = tick >= end;
  const go = (on: boolean) => {
    if (on && done) setTick(0);
    setRunning(on);
  };
  const again = () => {
    onBridge({ ...bridge, seed: (bridge.seed + 1) >>> 0 });
    setTick(0);
    setRunning(true);
  };
  /** Straight to the run's end, the clock stopped there. */
  const toEnd = () => {
    setRunning(false);
    setTick(end);
  };
  const say: Say = (key, o) => t(`experiments.ants.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={tick > 0} />
          <RestartButton onClick={() => setTick(0)} onRunningChange={setRunning} />
          <IconAction icon={Shuffle} label={p("again")} variant="secondary" onClick={again} />
          <Button variant="secondary" size="sm" disabled={done} onClick={toEnd}>
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TopRow bridge={bridge} onBridge={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ants.play.caption", { n: formatNumber(bridge.seed - EXHIBIT_SEED + 1, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <MinutesView r={r} tick={tick} />
            <figcaption className="text-center text-caption text-muted">{p("caption_minutes")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <RunsView many={hundred} bridge={settled} finished={done ? binOf(f.share) : null} />
            <figcaption className="text-center text-caption text-muted">{p("caption_runs")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AntsControls
            bridge={bridge}
            onBridge={change}
            f={f}
            won={hundred.bins[hundred.bins.length - 1]}
            status={statusOf(say, r, f, tick, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
