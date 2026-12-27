import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { BuswaitRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { BuswaitComputed, BuswaitModel, BuswaitTrick } from "./buswait-sections";
import { SharesView, StopView } from "./buswait-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/buswait";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  EVERY_MIN,
  figures,
  fresh,
  join,
  MOST_SEED,
  SPREAD,
  WINDOW,
  type BusFigures,
  type Setup,
  type Stop,
} from "./simulate/buswait";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Mean gaps a second: slow enough to come to the stop oneself, or some twenty buses while one looks on. */
const SPEEDS = [0.4, 2] as const;
type Speed = (typeof SPEEDS)[number];
/** The time jump, in mean gaps: about as many buses. */
const JUMP = 10_000;

interface Play {
  setup: Setup;
  stop: Stop;
}

/** The stop once its first `span` mean gaps have gone by, so that the strip is full. */
const startOf = (setup: Setup, span = WINDOW): Play => ({ setup, stop: advance(fresh(setup), setup, span) });

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The bus is always late (`experiments.buswait`): buses at uneven gaps, the people who come during them and what they wait,
 * from the browser port (`simulate/buswait.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function BuswaitPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.buswait as BuswaitRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="buswait"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.buswait.at.stop")}</p>
          <p>{t("experiments.buswait.at.you")}</p>
        </>
      }
      whatHappens={<BuswaitModel />}
      computed={<BuswaitComputed />}
      sweetSpot={<BuswaitTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BuswaitPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The stop with its last buses, for the overview. */
export function BuswaitPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.buswait as BuswaitRequest | undefined;
  return start ? <BuswaitPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the setting comes to in the long run; nothing here changes while the stop runs, since a screen reader reads it out. */
function Status({ spread, now }: { spread: number; now: BusFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const uneven = spread === 1 ? "chance" : spread < 1 ? "uneven" : "together";
  const kind = spread === 0 ? "clock" : uneven;
  const values: Record<string, string> = {
    wait: formatNumber(now.wait_min, 1, locale),
    extra: formatNumber(now.extra_percent, 1, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.buswait.play.status.${kind}`, values)}
    </p>
  );
}

function Controls({ play, now, onPlay }: { play: Play; now: BusFigures; onPlay: (next: Play) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.buswait.play.${key}`, values);
  const { setup, stop } = play;
  return (
    <>
      <SliderField
        label={p("spread")}
        unit="%"
        value={Math.round(100 * setup.spread)}
        min={100 * SPREAD[0]}
        max={100 * SPREAD[1]}
        step={5}
        digits={0}
        marks={[0, 100]}
        hint={p("spread_hint")}
        // Other gaps: the means so far would mix two timetables, so the stop begins again.
        onChange={(v) => onPlay(startOf({ ...setup, spread: clamp(Math.round(v / 5) / 20, SPREAD) }))}
      />
      <SliderField
        label={p("every")}
        unit="min"
        value={setup.every_min}
        min={EVERY_MIN[0]}
        max={EVERY_MIN[1]}
        step={1}
        digits={1}
        marks={[10]}
        hint={p("every_hint")}
        // The same day in other units: nothing begins again.
        onChange={(v) => onPlay({ ...play, setup: { ...setup, every_min: clamp(v, EVERY_MIN) } })}
      />
      <Figures
        tiles={[
          { key: "half", label: p("half"), value: now.half_min, digits: 1, unit: "min" },
          { key: "wait", label: p("wait"), value: now.wait_min, digits: 1, unit: "min" },
          {
            key: "over",
            label: p("over", { m: formatNumber(setup.every_min, 1, locale) }),
            value: now.over_percent,
            digits: 0,
            unit: "%",
          },
          { key: "buses", label: p("buses"), value: stop.buses, digits: 0 },
          { key: "mean_gap", label: p("mean_gap"), value: now.mean_gap_min, digits: 1, unit: "min" },
          { key: "mean_wait", label: p("mean_wait"), value: now.mean_wait_min, digits: 1, unit: "min" },
          { key: "rides", label: p("rides"), value: stop.my_rides, digits: 0 },
          { key: "my_wait", label: p("my_wait"), value: now.my_wait_min, digits: 1, unit: "min" },
        ]}
      />
    </>
  );
}

function BuswaitPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(SPEEDS[0]);
  const [play, setPlay] = useState<Play>(() => startOf(start));
  const { setup, stop } = play;
  const now = figures(stop, setup);

  useFrameLoop(running, (dt) =>
    setPlay((current) => ({ ...current, stop: advance(current.stop, current.setup, dt * speed) })),
  );

  // A check case's "Set it up": its two sliders, and for the drawn one the stop run as long as the case says.
  useCheckSetting("buswait", (setting) => {
    if (preview) return false;
    const next = {
      every_min: clamp(settingNumber(setting, "every_min", setup.every_min), EVERY_MIN),
      spread: clamp(settingNumber(setting, "spread", setup.spread), SPREAD),
      seed: start.seed,
    };
    const span = settingNumber(setting, "span", 0);
    setPlay(startOf(next, span > 0 ? span : WINDOW));
    return true;
  });

  const scene = <StopView stop={stop} setup={setup} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.buswait.play.${key}`);
  const come = () => {
    setPlay({ ...play, stop: join(stop) });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={stop.time > WINDOW} />
          {/* Another day each time: the same buses again would teach nothing. */}
          <RestartButton
            onClick={() => setPlay(startOf({ ...setup, seed: (setup.seed + 1) % (MOST_SEED + 1) }))}
            onRunningChange={setRunning}
          />
          <Button size="sm" disabled={stop.mine !== null} onClick={come}>
            {p("come")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setPlay({ ...play, stop: advance(stop, setup, JUMP) })}>
            {p("jump")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => p(s === SPEEDS[0] ? "slow" : "fast")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <SharesView now={now} />
            <figcaption className="text-center text-caption text-muted">{p("shares_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status spread={setup.spread} now={now} />
          <Controls play={play} now={now} onPlay={setPlay} />
        </div>
      </div>
    </WidgetCard>
  );
}
