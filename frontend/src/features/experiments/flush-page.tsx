import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlushRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flush";
import { ExhibitFrame } from "./exhibit-frame";
import { FlushComputed, FlushModel, FlushTrick, SLOW_MM } from "./flush-sections";
import { ToiletView } from "./flush-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  aboveEdgeM,
  advance,
  begin,
  BORE_MM,
  figures,
  isOver,
  LEVEL_MM,
  STEP_S,
  VALVE_MM,
  type Flush,
  type FlushFigures,
  type Moment,
} from "./simulate/flush";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The valve that tips the water in, mm; the slow one is the trick's. */
const QUICK_MM = 75;
/** How fast the run goes, s of the flush in one of the reader's: its first seconds and the siphon slowly, a slow pour, the tap. */
const PACE = { slowly: 0.5, first_s: 3, pour: 2, tap: 10 } as const;
/** A bowl this far short of the tube's edge when the tap shuts is said not to be full, mm. */
const SHORT_MM = 3;
/** The preview opens with the siphon running, so many steps in, and rests so long when all is done, s. */
const PREVIEW = { steps: 200, rest_s: 2 } as const;

/** A run: its moment, and what is left of a step. */
interface Run {
  now: Moment;
  rest: number;
}

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const fresh = (flush: Flush): Run => ({ now: begin(flush), rest: 0 });

function paceOf(now: Moment): number {
  if (now.siphon || now.seconds < PACE.first_s) return PACE.slowly;
  return now.valve_open ? PACE.pour : PACE.tap;
}

/** The run `dt` of the reader's seconds on: whole steps, the rest kept for the next frame. */
function later(flush: Flush, { now, rest }: Run, dt: number): Run {
  const due = rest + dt * paceOf(now);
  const steps = Math.floor(due / STEP_S);
  return { now: advance(flush, now, steps), rest: due - steps * STEP_S };
}

type Status = "ready" | "rising" | "siphon" | "broken" | "over" | "done_full" | "done_short" | "done_over";

function statusOf(now: Moment): Status {
  if (now.seconds === 0) return "ready";
  if (now.siphon) return "siphon";
  const ran = now.started_s !== null;
  if (!isOver(now)) {
    if (ran) return "broken";
    return now.valve_open ? "rising" : "over";
  }
  if (!ran) return "done_over";
  return 1000 * aboveEdgeM(now.bowl_m3) < -SHORT_MM ? "done_short" : "done_full";
}

/**
 * The flush that stops itself (`experiments.flush`): a tank, a bowl and the tube behind it that turns into a siphon if the water
 * comes quickly, from the browser port (`simulate/flush.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function FlushPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flush as FlushRequest | undefined) ?? null;
  const [chosen, setFlush] = useState<Flush | null>(null);
  const flush = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="flush"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flush.at.toilet")}</p>
          <p>{t("experiments.flush.at.page")}</p>
          <p>{t("experiments.flush.at.here")}</p>
        </>
      }
      whatHappens={<FlushModel />}
      computed={<FlushComputed />}
      sweetSpot={<FlushTrick start={start} />}
    >
      {defaults.isPending || !flush ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlushPlay flush={flush} onFlush={setFlush} />
      )}
    </ExhibitFrame>
  );
}

/** The flush again and again, for the overview. */
export function FlushPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flush as FlushRequest | undefined;
  return start ? <FlushLoop flush={start} paused={paused} /> : <PreviewPending />;
}

function FlushLoop({ flush, paused = false }: { flush: Flush } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [run, setRun] = useState<Run>(() => ({ now: advance(flush, begin(flush), PREVIEW.steps), rest: 0 }));
  useFrameLoop(running, (dt) =>
    setRun((r) => {
      if (!isOver(r.now)) return later(flush, r, dt);
      // Done: the rest counts the pause until the valve opens again.
      return r.rest < PREVIEW.rest_s ? { ...r, rest: r.rest + dt } : fresh(flush);
    }),
  );
  return <ToiletView flush={flush} now={run.now} />;
}

/** The valve, the tube and the float. */
function FlushSliders({ flush, onChange }: { flush: Flush; onChange: (part: Partial<Flush>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flush.play.${key}`);
  const sliders = [
    { key: "valve", field: "valve_mm", ends: VALVE_MM },
    { key: "bore", field: "bore_mm", ends: BORE_MM },
    { key: "level", field: "level_mm", ends: LEVEL_MM },
  ] as const;
  return sliders.map(({ key, field, ends }) => (
    <SliderField
      key={key}
      label={p(key)}
      unit="mm"
      value={flush[field]}
      min={ends[0]}
      max={ends[1]}
      step={1}
      digits={0}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [field]: Math.round(clamp(v, ends)) })}
    />
  ));
}

/** The whole flush's figures, as set. */
function FlushTiles({ whole }: { whole: FlushFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flush.play.${key}`);
  const ran = whole.started_s === null || whole.stopped_s === null ? null : whole.stopped_s - whole.started_s;
  return (
    <Figures
      tiles={[
        { key: "poured", label: p("poured"), value: whole.poured_l_s, digits: 1, unit: "l/s" },
        { key: "rule", label: p("rule"), value: whole.rule_l_s, digits: 1, unit: "l/s" },
        { key: "narrowest", label: p("narrowest"), value: whole.narrowest_mm, digits: 1, unit: "mm" },
        { key: "top", label: p("top"), value: whole.top_mm, digits: 1, unit: "mm" },
        { key: "ran", label: p("ran"), value: ran, digits: 1, unit: "s" },
        { key: "least", label: p("least"), value: whole.least_l, digits: 1, unit: "l" },
        { key: "tap", label: p("tap"), value: whole.tap_l, digits: 1, unit: "l" },
        { key: "shut", label: p("shut"), value: whole.shut_s, digits: 0, unit: "s" },
      ]}
    />
  );
}

function FlushPlay({ flush, onFlush }: { flush: Flush; onFlush: (next: Flush) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.flush.play.${key}`, values);
  const { running, setRunning } = useRunning({ initially: false });
  const [run, setRun] = useState<Run>(() => fresh(flush));
  const whole = useMemo(() => figures(flush), [flush]);
  const { now } = run;
  const ended = isOver(now);

  useFrameLoop(running && !ended, (dt) => setRun((r) => later(flush, r, dt)));

  /** Another toilet: its tank is full, its valve shut. */
  const change = (part: Partial<Flush>) => {
    const next = { ...flush, ...part };
    setRunning(false);
    onFlush(next);
    setRun(fresh(next));
  };
  /** The same water through another valve, at once. */
  const pour = (valve_mm: number) => {
    change({ valve_mm });
    setRunning(true);
  };
  const again = () => setRun(fresh(flush));
  const setRunningOrAgain = (on: boolean) => {
    if (on && ended) again();
    setRunning(on);
  };

  // A check case's "Set it up": its toilet, ready to flush.
  useCheckSetting("flush", (setting) => {
    change({
      valve_mm: settingNumber(setting, "valve_mm", flush.valve_mm),
      bore_mm: settingNumber(setting, "bore_mm", flush.bore_mm),
      level_mm: settingNumber(setting, "level_mm", flush.level_mm),
    });
    return true;
  });

  const above = 1000 * aboveEdgeM(now.bowl_m3);
  // Rounded down, so that water short of the tube's top is never said to reach it.
  const status = p(`status.${statusOf(now)}`, {
    above: formatNumber(Math.floor(Math.max(0, above)), 0, locale),
    bore: formatNumber(flush.bore_mm, Number.isInteger(flush.bore_mm) ? 0 : 1, locale),
    drain: formatNumber(1000 * now.drain_m3_s, 1, locale),
    top: formatNumber(Math.floor(10 * whole.top_mm) / 10, 1, locale),
    short: formatNumber(-above, 0, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            onRunningChange={setRunningOrAgain}
            started={now.seconds > 0 && !ended}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => pour(QUICK_MM)}>
            {p("quick")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => pour(SLOW_MM)}>
            {p("slow")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ToiletView flush={flush} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <div className="space-y-4">
            <FlushSliders flush={flush} onChange={change} />
          </div>
          <FlushTiles whole={whole} />
        </div>
      </div>
    </WidgetCard>
  );
}
