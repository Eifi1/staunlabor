import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WaterfallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/waterfall";
import { ExhibitFrame } from "./exhibit-frame";
import { IconAction, RunPauseButton } from "./play-controls";
import type { PreviewProps } from "./preview-mode";
import { figures, type Look, type LookFigures } from "./simulate/waterfall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WaterfallComputed, WaterfallModel, WaterfallTrick } from "./waterfall-sections";
import { CellsChart, DurationChart, SceneView, type OwnTime } from "./waterfall-views";

/** The sliders' ends: the water falling and climbing, how fast the cells tire, seconds; the least difference, percent. */
const DOWN = { lowest: 2, highest: 120 } as const;
const UP = { lowest: 0, highest: 60 } as const;
const TIRE = { lowest: 5, highest: 40 } as const;
const NOTICE = { lowest: 5, highest: 60 } as const;
/** So long the page waits for "it stands"; a run nobody ends counts for nothing. */
const PATIENCE_S = 60;
/** The preview: the water falls, then the rock stands; seconds. */
const PREVIEW: Look & { stands: number } = { down_s: 5, up_s: 0, tire_s: 15, notice: 0.25, stands: 2 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A run under way: seconds since the water began, and the last frame's own clock, ms. */
interface Run {
  t: number;
  last: number | null;
}

/** What the reader pressed, beside what the model gave for the same look. */
interface Outcome {
  own_s: number;
  model_s: number;
}

/**
 * The rock that seems to climb (`experiments.waterfall`): water falls for as long as the
 * reader sets, then rock stands in its place, and he presses when it stops climbing; beside
 * it two crowds of cells that tire, and how long their balance stays tipped. From the browser
 * port (`simulate/waterfall.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults. Nothing moves until the reader starts it, whatever his
 * browser says of motion; his times stay in the page's state and are gone with it.
 */
export function WaterfallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.waterfall as WaterfallRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="waterfall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.waterfall.at.look")}</p>
          <p>{t("experiments.waterfall.at.find")}</p>
          <p>{t("experiments.waterfall.at.eye")}</p>
        </>
      }
      whatHappens={<WaterfallModel />}
      computed={<WaterfallComputed />}
      sweetSpot={<WaterfallTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WaterfallPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The water falling, then the rock standing, for the overview: the page's own scene on a short loop. */
export function WaterfallPreview({ paused }: PreviewProps) {
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(!paused, (dt) => setSeconds((s) => (s + dt) % (PREVIEW.down_s + PREVIEW.stands)));
  return <SceneView look={PREVIEW} at={seconds} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what to do while the picture runs, else his time, else what the model expects. */
function statusOf(s: Say, look: Look, shown: LookFigures, run: Run | null, outcome: Outcome | null, locale: string) {
  const seconds = (v: number) => formatNumber(v, 1, locale);
  if (run) {
    if (run.t < look.down_s) return s("falls");
    return s(run.t < look.down_s + look.up_s ? "climbs" : "stands");
  }
  if (outcome) return s("yours", { own: seconds(outcome.own_s), model: seconds(outcome.model_s) });
  if (shown.way === "none") return s("none");
  return s(shown.way === "up" ? "up" : "down", { s: seconds(shown.lasts_s) });
}

/** How long the water falls and climbs, and the model's two numbers. */
function WaterfallSliders({ look, onLook }: { look: Look; onLook: (next: Look) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.waterfall.play.${key}`);
  return (
    <>
      <SliderField
        label={p("down")}
        unit="s"
        value={look.down_s}
        min={DOWN.lowest}
        max={DOWN.highest}
        step={1}
        digits={0}
        marks={[5, 10, 20, 30]}
        hint={p("down_hint")}
        onChange={(v) => onLook({ ...look, down_s: clamp(v, DOWN.lowest, DOWN.highest) })}
      />
      <SliderField
        label={p("up")}
        unit="s"
        value={look.up_s}
        min={UP.lowest}
        max={UP.highest}
        step={1}
        digits={0}
        marks={[10]}
        hint={p("up_hint")}
        onChange={(v) => onLook({ ...look, up_s: clamp(v, UP.lowest, UP.highest) })}
      />
      <SliderField
        label={p("tire")}
        unit="s"
        value={look.tire_s}
        min={TIRE.lowest}
        max={TIRE.highest}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("tire_hint")}
        onChange={(v) => onLook({ ...look, tire_s: clamp(v, TIRE.lowest, TIRE.highest) })}
      />
      <SliderField
        label={p("notice")}
        unit="%"
        value={100 * look.notice}
        min={NOTICE.lowest}
        max={NOTICE.highest}
        step={1}
        digits={0}
        marks={[25]}
        hint={p("notice_hint")}
        onChange={(v) => onLook({ ...look, notice: Math.round(clamp(v, NOTICE.lowest, NOTICE.highest)) / 100 })}
      />
    </>
  );
}

/** The model's figures, and the reader's last time. */
function WaterfallTiles({ shown, own }: { shown: LookFigures; own: number | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.waterfall.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "own", label: p("own_tile"), value: own, digits: 1, unit: "s" },
        { key: "lasts", label: p("lasts_tile"), value: shown.lasts_s, digits: 1, unit: "s" },
        { key: "down", label: p("down_tile"), value: 100 * shown.down, digits: 0, unit: "%" },
        { key: "up", label: p("up_tile"), value: 100 * shown.up, digits: 0, unit: "%" },
        { key: "least", label: p("least_tile"), value: shown.least_look_s, digits: 1, unit: "s" },
        { key: "most", label: p("most_tile"), value: shown.most_s, digits: 1, unit: "s" },
      ]}
    />
  );
}

/** The run: its clock, what a press measures, and the times measured so far. */
function useRuns(look: Look, model_s: number) {
  const stands = look.down_s + look.up_s;
  const [run, setRun] = useState<Run | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [own, setOwn] = useState<readonly OwnTime[]>([]);
  // The frames' own clock, not the loop's step: that one is capped, and a stop-watch on a
  // slow machine would run behind.
  useFrameLoop(run !== null, (_dt, now) =>
    setRun((r) => {
      if (!r) return null;
      const t = r.t + (r.last === null ? 0 : Math.max(0, now - r.last) / 1000);
      return t > stands + PATIENCE_S ? null : { t, last: now };
    }),
  );
  const clear = () => {
    setRun(null);
    setOutcome(null);
  };
  return {
    run,
    outcome,
    own,
    clear,
    set: (on: boolean) => {
      setRun(on ? { t: 0, last: null } : null);
      setOutcome(null);
    },
    press: () => {
      if (!run || run.t < stands) return;
      const own_s = run.t - stands;
      setOutcome({ own_s, model_s });
      // The chart is the plain waterfall's: a run that also went up has no place in it.
      if (look.up_s === 0) setOwn((all) => [...all, { down_s: look.down_s, lasts_s: own_s }]);
      setRun(null);
    },
    forget: () => {
      setOwn([]);
      setOutcome(null);
    },
  };
}

function WaterfallPlay({ start }: { start: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [look, setLook] = useState<Look>(start);
  const shown = figures(look);
  const { run, outcome, own, clear, set, press, forget } = useRuns(look, shown.lasts_s);
  const at = run ? run.t : null;
  const stands = look.down_s + look.up_s;

  /** Another look: what runs or was measured belonged to the last one. */
  const change = (next: Look) => {
    setLook(next);
    clear();
  };

  // A check case's "Set it up": its look and the model's two numbers.
  useCheckSetting("waterfall", (setting) => {
    change({
      down_s: settingNumber(setting, "down_s", look.down_s),
      up_s: settingNumber(setting, "up_s", look.up_s),
      tire_s: settingNumber(setting, "tire_s", look.tire_s),
      notice: settingNumber(setting, "notice", look.notice),
    });
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.waterfall.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={run !== null}
            onRunningChange={set}
            started={false}
            labels={{ start: p("start"), pause: p("stop") }}
          />
          <Button variant="accent" size="sm" disabled={at === null || at < stands} onClick={press}>
            {p("press")}
          </Button>
          {own.length > 0 && <IconAction icon={Eraser} label={p("forget")} variant="secondary" onClick={forget} />}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView look={look} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CellsChart look={look} shown={shown} at={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.waterfall.cells.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <DurationChart look={look} longest={DOWN.highest} own={own} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.waterfall.duration.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf((key, o) => p(`status.${key}`, o), look, shown, run, outcome, locale)}
          </p>
          {/* The seconds left stand apart from the status, which a screen reader would read out every second. */}
          <p className="text-sm text-muted" aria-hidden={at !== null}>
            {at !== null && at < stands
              ? p("left", { s: formatNumber(Math.ceil(stands - at), 0, locale) })
              : p("safety")}
          </p>
          <WaterfallSliders look={look} onLook={change} />
          <WaterfallTiles shown={shown} own={outcome ? outcome.own_s : null} />
        </div>
      </div>
    </WidgetCard>
  );
}
