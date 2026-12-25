import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlockRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flock";
import { ExhibitFrame } from "./exhibit-frame";
import { advance, begin, MARKED, startle, type Run } from "./flock-run";
import { FlockComputed, FlockModel, FlockTrick } from "./flock-sections";
import { FlockView, OrderView } from "./flock-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ceiling,
  chanceOrder,
  LEAST_SPACING,
  longRun,
  MOST_ERROR_DEG,
  MOST_SPACING,
  order,
  seenWithin,
  watched,
  type Flock,
  type Sight,
} from "./simulate/flock";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many steps the flock takes in a second, at the usual speed and three times as fast. */
const STEPS_PER_S = 20;
const SPEEDS = [1, 3] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview starts here, where the birds begin to agree. */
const PREVIEW_FROM = 120;
/** From these orders on, in the long run, the page speaks of one flock, of a loose one, and of groups. */
const ONE = 0.8;
const LOOSE = 0.5;
const GROUPS = 0.15;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const flockOf = ({ error_deg, spacing, sight }: FlockRequest): Flock => ({ error_deg, spacing, sight });

/**
 * The flock without a leader (`experiments.flock`): four hundred birds that each take
 * over the mean heading of their neighbours, a little wrongly, and so agree on one
 * that nobody chose. From the browser port (`simulate/flock.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FlockPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flock as FlockRequest | undefined) ?? null;
  const [chosen, setFlock] = useState<Flock | null>(null);
  const flock = chosen ?? (start && flockOf(start));
  return (
    <ExhibitFrame
      exhibit="flock"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flock.at.roost")}</p>
          <p>{t("experiments.flock.at.play")}</p>
          <p>{t("experiments.flock.at.real")}</p>
        </>
      }
      whatHappens={<FlockModel />}
      computed={<FlockComputed />}
      sweetSpot={flock && <FlockTrick flock={flock} />}
    >
      {defaults.isPending || !start || !flock ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlockPlay flock={flock} onFlock={setFlock} firstSeed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The page's flock as it agrees, for the overview. */
export function FlockPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flock as FlockRequest | undefined;
  return start ? (
    <FlockPlay flock={flockOf(start)} firstSeed={start.seed} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what this flock comes to in the long run, and why. */
function statusOf(say: Say, flock: Flock, locale: string): string {
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const long = longRun(flock);
  const close = longRun({ ...flock, spacing: LEAST_SPACING });
  const values = { order: n(100 * long) };
  if (flock.error_deg === 0) return say("still");
  if (long >= ONE) return say("one", values);
  if (long >= LOOSE) return say("loose", values);
  // Within a distance only: close together the same birds would agree.
  if (close >= LOOSE)
    return say("apart", {
      ...values,
      seen: n(seenWithin(flock.spacing), 1),
      close: n(100 * close),
      spacing: n(LEAST_SPACING, 1),
    });
  if (long >= GROUPS) return say("groups", values);
  return say("none", { ...values, chance: n(100 * chanceOrder()) });
}

/** This step's figures and the long run's. */
function tilesOf(p: (key: string) => string, flock: Flock, { now }: Run): Tile[] {
  const percent = { digits: 0, unit: "%" };
  const tiles: Tile[] = [
    { key: "order", label: p("order_tile"), value: 100 * order(now), ...percent },
    { key: "long", label: p("long_tile"), value: 100 * longRun(flock), ...percent },
    { key: "ceiling", label: p("ceiling_tile"), value: 100 * ceiling(flock.error_deg), ...percent },
    { key: "watched", label: p("watched_tile"), value: watched(flock, now, MARKED).length, digits: 0 },
  ];
  if (flock.sight === "distance")
    tiles.push({ key: "seen", label: p("seen_tile"), value: seenWithin(flock.spacing), digits: 1 });
  return tiles;
}

/** The error and the spacing, what the flock comes to and its figures, in the column beside the views. */
function FlockControls({ flock, onFlock, run }: { flock: Flock; onFlock: (next: Flock) => void; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.flock.play.${key}`);
  return (
    <>
      <SliderField
        label={p("error")}
        unit="°"
        value={flock.error_deg}
        min={0}
        max={MOST_ERROR_DEG}
        step={10}
        digits={0}
        hint={p("error_hint")}
        onChange={(v) => onFlock({ ...flock, error_deg: 10 * Math.round(clamp(v, 0, MOST_ERROR_DEG) / 10) })}
      />
      <SliderField
        label={p("spacing")}
        unit={p("spacing_unit")}
        value={flock.spacing}
        min={LEAST_SPACING}
        max={MOST_SPACING}
        step={0.5}
        digits={1}
        hint={p("spacing_hint")}
        onChange={(v) => onFlock({ ...flock, spacing: Math.round(2 * clamp(v, LEAST_SPACING, MOST_SPACING)) / 2 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.flock.play.status.${key}`, o), flock, locale)}
      </p>
      <Figures tiles={tilesOf(p, flock, run)} />
    </>
  );
}

/** Whom a bird watches and how fast the flock flies, above the views. */
function TopRow(props: { sight: Sight; onSight: (s: Sight) => void; speed: Speed; onSpeed: (s: Speed) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flock.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("sight")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={props.sight}
        onChange={(v: string) => props.onSight(v === "distance" ? "distance" : "seven")}
        options={[
          { value: "seven", label: p("sight_seven") },
          { value: "distance", label: p("sight_distance") },
        ]}
      />
      <SpeedToggle
        speeds={SPEEDS}
        value={props.speed}
        onChange={props.onSpeed}
        labelOf={(s) => p(s === 1 ? "speed_usual" : "speed_fast")}
      />
    </div>
  );
}

/** The run and how much of its step is over: over at the start, so the first one begins at once. */
interface Clock {
  run: Run;
  part: number;
}

function FlockPlay({
  flock,
  onFlock,
  firstSeed,
  preview = false,
  paused = false,
}: { flock: Flock; onFlock?: (next: Flock) => void; firstSeed: number } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [{ run, part }, setClock] = useState<Clock>(() => {
    const first = begin(firstSeed);
    return { run: preview ? advance(first, flock, PREVIEW_FROM) : first, part: 1 };
  });

  useFrameLoop(running, (dt) => {
    const now = part + dt * STEPS_PER_S * speed;
    const steps = Math.ceil(now) - 1;
    setClock({ run: steps > 0 ? advance(run, flock, steps) : run, part: now - steps });
  });

  // A check case's "Set it up": its flock from the start, or one step after all flew the same way.
  useCheckSetting("flock", (setting) => {
    if (preview || !onFlock) return false;
    const next: Flock = {
      error_deg: settingNumber(setting, "error_deg", flock.error_deg),
      spacing: settingNumber(setting, "spacing", flock.spacing),
      sight: setting.sight === "distance" ? "distance" : "seven",
    };
    onFlock(next);
    const same = setting.begins === "same";
    if (same) setRunning(false);
    setClock({ run: same ? advance(begin(firstSeed, true), next, 1) : begin(firstSeed), part: 1 });
    return true;
  });

  const scene = <FlockView flock={flock} birds={run.now} part={part} />;
  if (preview || !onFlock) return scene;

  const p = (key: string) => t(`experiments.flock.play.${key}`);
  const scare = () => {
    setClock({ run: startle(run), part: 1 });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.now.steps > 0} />
          <RestartButton onClick={() => setClock({ run: begin(firstSeed), part: 1 })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={scare}>
            {p("startle")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <TopRow
            sight={flock.sight}
            onSight={(sight) => onFlock({ ...flock, sight })}
            speed={speed}
            onSpeed={setSpeed}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <OrderView past={run.past} steps={run.now.steps} long={longRun(flock)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.flock.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlockControls flock={flock} onFlock={onFlock} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
