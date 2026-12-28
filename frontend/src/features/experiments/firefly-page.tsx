import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FireflyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/firefly";
import { ExhibitFrame } from "./exhibit-frame";
import { FireflyComputed, FireflyModel, FireflyTrick } from "./firefly-sections";
import { FlashChart, MeadowView } from "./firefly-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  ALL_PCT,
  begin,
  figures,
  islands,
  LEAST_REACH_PCT,
  MOST_BEND,
  MOST_PUSH,
  ROUND_S,
  sights,
  type FireflyFigures,
  type Run,
  type Swarm,
} from "./simulate/firefly";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.firefly.play.status",
  widest: {
    crowd: { largest: "00", flashes: "000" },
  },
};

/** How many fireflies the reader can choose; a check case's own number is one of them. */
const COUNTS = [2, 10, 100, 1000] as const;
/** The button that skips the wait goes on by so many rounds. */
const SKIP = 5;
/** The preview starts here, in rounds: just after a flash of 826 of the page's thousand. */
const PREVIEW_FROM = 5.2;
const SEEDS = 2 ** 32;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const swarmOf = ({ count, push, bend, reach_pct }: FireflyRequest): Swarm => ({ count, push, bend, reach_pct });

/**
 * A thousand fireflies, one flash (`experiments.firefly`): each keeps her own time and is moved on a little by
 * every flash she sees, until all flash as one. From the browser port (`simulate/firefly.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FireflyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.firefly as FireflyRequest | undefined) ?? null;
  const [chosen, setSwarm] = useState<Swarm | null>(null);
  const swarm = chosen ?? (start && swarmOf(start));
  return (
    <ExhibitFrame
      exhibit="firefly"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.firefly.at.trees")}</p>
          <p>{t("experiments.firefly.at.play")}</p>
          <p>{t("experiments.firefly.at.pace")}</p>
        </>
      }
      whatHappens={<FireflyModel />}
      computed={<FireflyComputed />}
      // The trick's figures are the rule's alone: any run and any meadow of it gives them.
      sweetSpot={swarm && <FireflyTrick swarm={swarm} shown={figures(begin(swarm, 0), swarm, 1)} />}
    >
      {defaults.isPending || !start || !swarm ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FireflyPlay swarm={swarm} onSwarm={setSwarm} firstSeed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The page's thousand as they come together, for the overview. */
export function FireflyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.firefly as FireflyRequest | undefined;
  return start ? (
    <FireflyPlay swarm={swarmOf(start)} firstSeed={start.seed} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether they flash as one, and if not, how far they are and what stands in the way. */
function statusOf(say: Say, swarm: Swarm, run: Run, shown: FireflyFigures, locale: string): string {
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  if (run.together_at !== null) {
    return say(swarm.count === 2 ? "both" : "together", { all: n(swarm.count), rounds: n(run.together_at, 1) });
  }
  if (swarm.push === 0) return say("alone");
  if (shown.islands > 1) return say("parts", { parts: n(shown.islands), largest: n(100 * shown.largest) });
  if (run.time < 1) return say("start");
  if (swarm.count === 2) {
    const values = { second: n(100 * (run.second ?? 0)), still: n(100 * shown.standoff) };
    return say(swarm.bend === 0 ? "straight" : "pair", values);
  }
  return say("crowd", { largest: n(100 * shown.largest), flashes: n(shown.flashes) });
}

/** This moment's figures; for two fireflies the ones that say where the two are heading. */
function tilesOf(p: (key: string) => string, swarm: Swarm, run: Run, shown: FireflyFigures): Tile[] {
  const percent = { digits: 0, unit: "%" };
  const tiles: Tile[] = [
    { key: "time", label: p("time_tile"), value: run.time, digits: 1 },
    { key: "largest", label: p("largest_tile"), value: 100 * shown.largest, ...percent },
    { key: "flashes", label: p("flashes_tile"), value: shown.flashes, digits: 0 },
    {
      key: "together",
      label: p("together_tile"),
      value: shown.together_s,
      digits: 1,
      unit: "s",
      note: shown.together_s === null ? p("not_yet") : undefined,
    },
  ];
  if (swarm.count === 2) {
    tiles.push(
      { key: "second", label: p("second_tile"), value: run.second === null ? null : 100 * run.second, ...percent },
      { key: "standoff", label: p("standoff_tile"), value: 100 * shown.standoff, ...percent },
      { key: "growth", label: p("growth_tile"), value: shown.growth, digits: 1, unit: "×" },
    );
  }
  return tiles;
}

/** The push, the bend and the reach, what the fireflies do and the figures, in the column beside the views. */
function FireflyControls({
  swarm,
  onSwarm,
  run,
  shown,
}: {
  swarm: Swarm;
  onSwarm: (next: Swarm) => void;
  run: Run;
  shown: FireflyFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.firefly.play.${key}`);
  return (
    <>
      <SliderField
        label={p("push")}
        unit="%"
        value={100 * swarm.push}
        min={0}
        max={100 * MOST_PUSH}
        step={1}
        digits={0}
        hint={p("push_hint")}
        onChange={(v) => onSwarm({ ...swarm, push: Math.round(clamp(v, 0, 100 * MOST_PUSH)) / 100 })}
      />
      <SliderField
        label={p("bend")}
        unit=""
        value={swarm.bend}
        min={0}
        max={MOST_BEND}
        step={0.1}
        digits={1}
        hint={p("bend_hint")}
        onChange={(v) => onSwarm({ ...swarm, bend: Math.round(10 * clamp(v, 0, MOST_BEND)) / 10 })}
      />
      <SliderField
        label={p("reach")}
        unit="%"
        value={swarm.reach_pct}
        min={LEAST_REACH_PCT}
        max={ALL_PCT}
        step={1}
        digits={0}
        hint={p("reach_hint")}
        onChange={(v) => onSwarm({ ...swarm, reach_pct: Math.round(clamp(v, LEAST_REACH_PCT, ALL_PCT)) })}
      />
      <StatusLine room={ROOM}>
        {statusOf((key, o) => t(`experiments.firefly.play.status.${key}`, o), swarm, run, shown, locale)}
      </StatusLine>
      <Figures tiles={tilesOf(p, swarm, run, shown)} />
    </>
  );
}

function FireflyPlay({
  swarm,
  onSwarm,
  firstSeed,
  preview = false,
  paused = false,
}: { swarm: Swarm; onSwarm?: (next: Swarm) => void; firstSeed: number } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const { count, reach_pct } = swarm;
  // Who sees whom hangs on the number and the reach alone: a push or a bend leaves it.
  const seen = useMemo(() => sights({ count, reach_pct, push: 0, bend: 0 }), [count, reach_pct]);
  const parts = useMemo(() => islands(seen), [seen]);
  const [seed, setSeed] = useState(firstSeed);
  const [kept, setRun] = useState<Run>(() => {
    const first = begin(swarm, firstSeed);
    return preview ? advance(first, swarm, seen, PREVIEW_FROM) : first;
  });
  // Another number of fireflies is another meadow: it starts anew, whatever a frame on its way still sets.
  const run = kept.clocks.length === count ? kept : begin(swarm, seed);

  useFrameLoop(running, (dt) => setRun(advance(run, swarm, seen, dt / ROUND_S)));

  const restart = (next: Swarm, from: number) => {
    setSeed(from);
    setRun(begin(next, from));
  };

  // A check case's "Set it up": its fireflies from its own draw's start.
  useCheckSetting("firefly", (setting) => {
    if (preview || !onSwarm) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    const next: Swarm = {
      count: n("count", swarm.count),
      push: n("push", swarm.push),
      bend: n("bend", swarm.bend),
      reach_pct: n("reach_pct", swarm.reach_pct),
    };
    onSwarm(next);
    restart(next, n("seed", firstSeed));
    return true;
  });

  const scene = <MeadowView run={run} swarm={swarm} />;
  if (preview || !onSwarm) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.firefly.play.${key}`, o);
  const choose = (next: number) => {
    onSwarm({ ...swarm, count: next });
    restart({ ...swarm, count: next }, seed);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.time > 0} />
          <RestartButton onClick={() => restart(swarm, seed)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => restart(swarm, (seed + 1) % SEEDS)}
          />
          <Button variant="secondary" size="sm" onClick={() => setRun(advance(run, swarm, seen, SKIP))}>
            {p("skip", { rounds: formatNumber(SKIP, 0, locale) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("count")}
            labelPlacement="above"
            size="sm"
            value={String(swarm.count)}
            onChange={(v: string) => choose(Number(v))}
            options={COUNTS.map((many) => ({ value: String(many), label: formatNumber(many, 0, locale) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(swarm.count <= 10 ? "caption_few" : "caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FlashChart run={run} count={swarm.count} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.firefly.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FireflyControls swarm={swarm} onSwarm={onSwarm} run={run} shown={figures(run, swarm, parts)} />
        </div>
      </div>
    </WidgetCard>
  );
}
