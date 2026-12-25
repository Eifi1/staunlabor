import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CandlesyncRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CandlesyncComputed, CandlesyncModel, CandlesyncTrick } from "./candlesync-sections";
import { CandlesView, TraceChart, WINDOW_S, type Sample } from "./candlesync-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/candlesync";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  aloneHz,
  begin,
  breath,
  CANDLES,
  DISTANCE_CM,
  LAG,
  reading,
  type Reading,
  type Run,
  type Setup,
} from "./simulate/candlesync";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Slow motion only: at a tenth of the time even the quickest flame rises twice a second, under the three flashes a
 *  second a page may show (WCAG 2.3.1). */
const SPEEDS = [0.1, 0.05] as const;
type Speed = (typeof SPEEDS)[number];
/** The two buttons' distances: where any start ends together, and where any ends in turn. */
const NEAR_CM = 2.2;
const FAR_CM = 4;
/** The button that skips the wait goes on by so many seconds; a check case by as many as the engine's run. */
const SKIP_S = 2;
const CHECK_S = 8;
const PREVIEW_S = 3;
/** The chart's samples stand this far apart, in seconds. */
const SAMPLE_S = 0.002;
/** Nearer than this share of a pulse they flicker together, further than that in turn. */
const TOGETHER = 0.1;
const IN_TURN = 0.4;

/** What is set, both flames now, and the last moments for the chart. */
interface Play {
  setup: Setup;
  run: Run;
  trace: readonly Sample[];
}

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

function sampleOf(run: Run, setup: Setup): Sample {
  const { heat, heat_second } = reading(run, setup);
  return [run.time_s, heat, heat_second];
}

function startOf(setup: Setup): Play {
  const run = begin(setup);
  return { setup, run, trace: [sampleOf(run, setup)] };
}

/** `play` after `seconds` more, in pieces fine enough for the chart. */
function onward(play: Play, seconds: number): Play {
  const { setup } = play;
  const pieces = Math.max(1, Math.ceil(seconds / SAMPLE_S));
  const fresh: Sample[] = [];
  let { run } = play;
  for (let k = 0; k < pieces; k++) {
    run = advance(run, setup, seconds / pieces);
    fresh.push(sampleOf(run, setup));
  }
  const trace = [...play.trace, ...fresh].filter(([time]) => time >= run.time_s - WINDOW_S);
  return { setup, run, trace };
}

/**
 * The candles that flicker in time (`experiments.candlesync`): one bundle whose flame pulses by itself, or two that find
 * a common rhythm, from the browser port (`simulate/candlesync.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function CandlesyncPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.candlesync as CandlesyncRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="candlesync"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.candlesync.at.bundle")}</p>
          <p>{t("experiments.candlesync.at.pair")}</p>
          <p>{t("experiments.candlesync.at.slow")}</p>
        </>
      }
      whatHappens={<CandlesyncModel />}
      computed={<CandlesyncComputed />}
      sweetSpot={<CandlesyncTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CandlesyncPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Two bundles 4 cm apart, one flame up while the other is down, for the overview. */
export function CandlesyncPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.candlesync as CandlesyncRequest | undefined;
  return start ? (
    <CandlesyncPlay start={{ ...start, distance_cm: FAR_CM }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: whether the flame flickers, or how the two bundles stand to one another. */
function statusOf(
  say: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  now: Reading,
  locale: string,
): string {
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (setup.bundles === 1) {
    const rate = aloneHz(setup);
    if (rate === null) return say(setup.candles === 1 ? "one_still" : "two_still");
    return say("flickers", { candles: n(setup.candles, 0), hz: n(rate, 1) });
  }
  if (now.hz === null || now.lag === null) return say("start");
  const values = { lag: n(100 * now.lag, 0), hz: n(now.hz, 1) };
  if (!setup.coupled) return say("uncoupled", values);
  if (now.lag <= TOGETHER) return say("together", values);
  return say(now.lag >= IN_TURN ? "in_turn" : "between", values);
}

function tilesOf(p: (key: string) => string, setup: Setup, now: Reading): Tile[] {
  const lone = aloneHz(setup);
  const heat: Tile = { key: "heat", label: p("heat_tile"), value: now.heat, digits: 1, unit: "×" };
  if (setup.bundles === 1) {
    const note = lone === null ? p("still_note") : undefined;
    return [{ key: "hz", label: p("hz_tile"), value: lone, digits: 1, unit: "Hz", note }, heat];
  }
  return [
    { key: "hz", label: p("hz_tile"), value: now.hz, digits: 1, unit: "Hz" },
    { key: "lag", label: p("lag_tile"), value: now.lag === null ? null : 100 * now.lag, digits: 0, unit: "%" },
    { key: "alone", label: p("alone_tile"), value: lone, digits: 1, unit: "Hz" },
    heat,
  ];
}

/** The candles of one bundle, or the distance and the start of two; what they do and the figures, beside the views. */
function CandlesyncControls({
  setup,
  now,
  onRestart,
  onMove,
}: {
  setup: Setup;
  now: Reading;
  onRestart: (next: Setup) => void;
  onMove: (distance_cm: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.candlesync.play.${key}`);
  return (
    <>
      {setup.bundles === 1 ? (
        <SliderField
          label={p("candles")}
          unit=""
          value={setup.candles}
          min={CANDLES[0]}
          max={CANDLES[1]}
          step={1}
          digits={0}
          hint={p("candles_hint")}
          onChange={(v) => onRestart({ ...setup, candles: Math.round(clamp(v, CANDLES)) })}
        />
      ) : (
        <>
          <SliderField
            label={p("distance")}
            unit="cm"
            value={setup.distance_cm}
            min={DISTANCE_CM[0]}
            max={DISTANCE_CM[1]}
            step={0.1}
            digits={1}
            hint={p("distance_hint")}
            onChange={(v) => onMove(Math.round(10 * clamp(v, DISTANCE_CM)) / 10)}
          />
          <SliderField
            label={p("lag")}
            unit="%"
            value={100 * setup.lag}
            min={100 * LAG[0]}
            max={100 * LAG[1]}
            step={1}
            digits={0}
            hint={p("lag_hint")}
            onChange={(v) => onRestart({ ...setup, lag: clamp(Math.round(v) / 100, LAG) })}
          />
          <Switch
            label={p("coupled")}
            description={p("coupled_hint")}
            checked={setup.coupled}
            onCheckedChange={(coupled) => onRestart({ ...setup, coupled })}
          />
        </>
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.candlesync.play.status.${key}`, o), setup, now, locale)}
      </p>
      <Figures tiles={tilesOf(p, setup, now)} />
    </>
  );
}

/** One bundle or two, how slowly, and the two distances worth a button, above the views. */
function CandlesyncChoices({
  setup,
  speed,
  onSpeed,
  onRestart,
  onMove,
}: {
  setup: Setup;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
  onRestart: (next: Setup) => void;
  onMove: (distance_cm: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.candlesync.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("bundles")}
        labelPlacement="above"
        size="sm"
        value={String(setup.bundles)}
        onChange={(v: string) => onRestart({ ...setup, bundles: Number(v) })}
        options={[
          { value: "1", label: p("one") },
          { value: "2", label: p("two") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
      {setup.bundles === 2 && (
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => onMove(NEAR_CM)}>
            {p("near")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onMove(FAR_CM)}>
            {p("far")}
          </Button>
        </div>
      )}
    </div>
  );
}

function CandlesyncPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(SPEEDS[0]);
  const [play, setPlay] = useState<Play>(() => (preview ? onward(startOf(start), PREVIEW_S) : startOf(start)));
  const { setup, run, trace } = play;
  const now = reading(run, setup);

  useFrameLoop(running, (dt) => setPlay((current) => onward(current, dt * speed)));

  const restart = (next: Setup) => setPlay(startOf(next));
  // Moved while they burn, with a breath of air: two flames in step to the last digit would never part.
  const move = (distance_cm: number) =>
    setPlay((current) => ({ ...current, setup: { ...current.setup, distance_cm }, run: breath(current.run) }));

  // A check case's "Set it up": its candles from the start, as long as the engine's run.
  useCheckSetting("candlesync", (setting) => {
    if (preview) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    const next: Setup = {
      bundles: n("bundles", setup.bundles),
      candles: n("candles", setup.candles),
      distance_cm: n("distance_cm", setup.distance_cm),
      lag: n("lag", setup.lag),
      coupled: true,
    };
    setPlay(onward(startOf(next), CHECK_S));
    return true;
  });

  const scene = <CandlesView setup={setup} now={now} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.candlesync.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.time_s > 0} />
          <RestartButton onClick={() => restart(setup)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setPlay((current) => onward(current, SKIP_S))}>
            {p("skip", { seconds: formatNumber(SKIP_S, 0, locale) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <CandlesyncChoices setup={setup} speed={speed} onSpeed={setSpeed} onRestart={restart} onMove={move} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TraceChart trace={trace} pair={setup.bundles === 2} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.candlesync.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CandlesyncControls setup={setup} now={now} onRestart={restart} onMove={move} />
        </div>
      </div>
    </WidgetCard>
  );
}
