import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StillRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/still";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MOST_TIMES, PAIRS, START_PCT, figures, type Pair, type Still, type StillFigures } from "./simulate/still";
import { SIDE } from "./stage";
import { StillComputed, StillModel, StillTrick } from "./still-sections";
import { SceneView, type Window } from "./still-views";
import { useExperimentsDefaults } from "./use-experiments";

/** A boiling takes so many seconds while it runs; the slider's ends, per cent by weight. */
const BOILING_S = 1.2;
const POT_PCT = { lowest: 1, highest: 99 } as const;
/** What the status line calls stuck: less than this many percentage points from the next boiling. */
const STUCK = 0.15;
/** The preview boils so often, then begins again. */
const PREVIEW_TIMES = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The still a check case asks for, over the reader's. */
function stillFrom(current: Still, setting: CheckSetting): Still {
  const pair = setting.pair;
  return {
    pair: typeof pair === "string" && pair in PAIRS ? (pair as Pair) : current.pair,
    start_pct: clamp(settingNumber(setting, "start_pct", current.start_pct), ...START_PCT),
    times: Math.round(clamp(settingNumber(setting, "times", current.times), 0, MOST_TIMES)),
  };
}

/**
 * Two liquids boiled apart (`experiments.still`): the vapour over a boiling mixture
 * caught and boiled again, a plate and a step of the staircase each time, until at
 * some 96 per cent alcohol and water boil over together. From the browser port
 * (`simulate/still.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function StillPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.still as StillRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="still"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.still.at.pot")}</p>
          <p>{t("experiments.still.at.again")}</p>
          <p>{t("experiments.still.at.law")}</p>
        </>
      }
      whatHappens={<StillModel />}
      computed={<StillComputed />}
      sweetSpot={<StillTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StillPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Eight boilings, one after the other, again and again, for the overview. */
export function StillPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.still as StillRequest | undefined;
  return start ? <StillPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how strong the liquid is and what one more boiling does to it. */
function statusOf(s: Say, still: Still, f: StillFigures, locale: string) {
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const said = { n: n(still.times, 0), w: n(f.liquid_pct), next: n(f.vapour_pct), gain: n(Math.abs(f.gain), 2) };
  if (f.stop_pct === null) {
    // The toluene runs out: its rest to as many digits as it needs.
    const rest = (v: number) => (v < 0.01 ? "< 0.01" : n(v, v < 1 ? 2 : 1));
    return s(still.times === 0 ? "alike_start" : "alike", {
      ...said,
      rest: rest(f.other_pct),
      then: rest(100 - f.vapour_pct),
    });
  }
  const stop = n(f.stop_pct);
  if (Math.abs(f.gain) < STUCK) return s(f.gain < 0 ? "stuck_above" : "stuck", { ...said, stop });
  if (still.times === 0) return s("start", { ...said, t: n(f.boils_c) });
  return s("richer", { ...said, t: n(f.boils_c) });
}

/** How strong the pot is and how often it is boiled, what comes of it and the figures, beside the view. */
function StillControls({
  still,
  shown,
  onStill,
}: {
  still: Still;
  shown: StillFigures;
  onStill: (next: Still) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.still.play.${key}`, o);
  const other = t(`experiments.still.scene.${still.pair}_second`);
  // Shown as 100.0 and 0.00 though a little of the second is always left.
  const rounded = shown.other_pct < 0.05 ? p("rounded") : undefined;
  return (
    <>
      <SliderField
        label={p("times")}
        unit=""
        value={still.times}
        min={0}
        max={MOST_TIMES}
        step={1}
        digits={0}
        hint={p("times_hint")}
        onChange={(v) => onStill({ ...still, times: Math.round(clamp(v, 0, MOST_TIMES)) })}
      />
      <SliderField
        label={p(`start_${still.pair}`)}
        unit="%"
        value={still.start_pct}
        min={POT_PCT.lowest}
        max={POT_PCT.highest}
        step={1}
        digits={0}
        marks={[10]}
        hint={p(`start_hint_${still.pair}`)}
        onChange={(v) => onStill({ ...still, start_pct: clamp(v, POT_PCT.lowest, POT_PCT.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), still, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "liquid", label: p("liquid_tile"), value: shown.liquid_pct, digits: 1, unit: "%", note: rounded },
          { key: "vapour", label: p("vapour_tile"), value: shown.vapour_pct, digits: 1, unit: "%" },
          { key: "boils", label: p("boils_tile"), value: shown.boils_c, digits: 1, unit: "°C" },
          {
            key: "other",
            label: p("other_tile", { name: other }),
            value: shown.other_pct,
            digits: 2,
            unit: "%",
            note: rounded,
          },
          { key: "ease", label: p("ease_tile"), value: shown.ease, digits: 2, unit: "×" },
          {
            key: "stop",
            label: p("stop_tile"),
            value: shown.stop_pct,
            digits: 1,
            unit: "%",
            note: shown.stop_pct === null ? p("no_stop") : p("stop_note"),
          },
        ]}
      />
    </>
  );
}

function StillPlay({ start, preview = false, paused = false }: { start: Still } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [pot, setPot] = useState<Omit<Still, "times">>({ pair: start.pair, start_pct: start.start_pct });
  /** The boilings done and, behind the point, how far the next one is. */
  const [boiled, setBoiled] = useState<number>(start.times);
  const [view, setView] = useState<Window>("whole");
  const most = preview ? PREVIEW_TIMES : MOST_TIMES;
  const times = Math.min(Math.floor(boiled), most);
  const still: Still = { ...pot, times };
  const shown = figures(still);

  useFrameLoop(running, (dt) => {
    const next = boiled + dt / BOILING_S;
    if (next < most) return setBoiled(next);
    // The preview stays a moment at its last plate and begins again.
    if (preview) return setBoiled(next > most + 1 ? 0 : next);
    setBoiled(most);
    setRunning(false);
  });

  const change = (next: Still) => {
    setPot({ pair: next.pair, start_pct: next.start_pct });
    setBoiled(next.times);
  };
  /** By hand: the run stops, and the vapour on its way is let go. */
  const byHand = (next: Still) => {
    setRunning(false);
    change(next);
  };

  // A check case's "Set it up": its pot, boiled as often as it says.
  useCheckSetting("still", (setting) => {
    if (preview) return false;
    byHand(stillFrom(still, setting));
    return true;
  });

  const scene = <SceneView still={still} shown={shown} part={times < most ? boiled - times : 0} view={view} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.still.play.${key}`);
  const run = (on: boolean) => {
    if (on && times >= most) setBoiled(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={boiled > 0} />
          <RestartButton onClick={() => setBoiled(0)} onRunningChange={setRunning} />
          <Button size="sm" disabled={times >= most} onClick={() => byHand({ ...still, times: times + 1 })}>
            {p("once")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("pair")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={still.pair}
            onChange={(pair: Pair) => byHand({ ...still, pair })}
            options={(Object.keys(PAIRS) as Pair[]).map((pair) => ({ value: pair, label: p(`pairs.${pair}`) }))}
          />
          <ToggleGroup
            label={p("view")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={view}
            onChange={setView}
            options={(["whole", "end"] as const).map((window) => ({ value: window, label: p(`views.${window}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p(`caption_${still.pair}`)}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StillControls still={still} shown={shown} onStill={byHand} />
        </div>
      </div>
    </WidgetCard>
  );
}
