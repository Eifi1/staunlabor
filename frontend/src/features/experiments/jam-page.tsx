import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { JamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/jam";
import { ExhibitFrame } from "./exhibit-frame";
import { advance, begin, standingOf, type Run } from "./jam-run";
import { JamComputed, JamModel, JamTrick } from "./jam-sections";
import { RingView, TimeView } from "./jam-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  calmCars,
  calmSpeedKmh,
  jamKmh,
  KMH_PER_CELL,
  LEAST_CARS,
  longRun,
  MOST_CARS,
  MOST_DAWDLE,
  MOST_TOP,
  type LongRun,
  type Road,
} from "./simulate/jam";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many of the road's seconds pass in a second. */
const SPEEDS = [1, 4, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview starts here, where a jam has formed. */
const PREVIEW_FROM_S = 60;
/** Fewer cars than this on average, and the page says that hardly any stands. */
const HARDLY = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const roadOf = ({ cars, dawdle, top }: JamRequest): Road => ({ cars, dawdle, top });

/**
 * The jam out of nothing (`experiments.jam`): cars on a ring road that brake only
 * for the one ahead, and a jam all the same, because each brakes a little too much
 * now and then. From the browser port (`simulate/jam.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function JamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.jam as JamRequest | undefined) ?? null;
  const [chosen, setRoad] = useState<Road | null>(null);
  const road = chosen ?? (start && roadOf(start));
  return (
    <ExhibitFrame
      exhibit="jam"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.jam.at.ring")}</p>
          <p>{t("experiments.jam.at.play")}</p>
          <p>{t("experiments.jam.at.real")}</p>
        </>
      }
      whatHappens={<JamModel />}
      computed={<JamComputed />}
      sweetSpot={road && <JamTrick road={road} />}
    >
      {defaults.isPending || !start || !road ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <JamPlay road={road} onRoad={setRoad} firstSeed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The page's ring from the second minute on, for the overview. */
export function JamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jam as JamRequest | undefined;
  return start ? <JamPlay road={roadOf(start)} firstSeed={start.seed} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what this road comes to in the long run, and why. */
function statusOf(say: Say, { cars, dawdle, top }: Road, long: LongRun, locale: string): string {
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const calm = n(calmSpeedKmh(cars, top));
  if (dawdle === 0) {
    return cars <= calmCars(top)
      ? say("calm", { speed: calm })
      : say("tight", { speed: calm, top: n(top * KMH_PER_CELL) });
  }
  if (long.standing < HARDLY) return say("fluid", { speed: n(long.speed_kmh) });
  return say("jam", { standing: n(long.standing, 1), cars: n(cars), calm });
}

/** This second's figures and the long run's. */
function tilesOf(p: (key: string) => string, { cars, dawdle, top }: Road, run: Run, long: LongRun): Tile[] {
  const tiles: Tile[] = [
    { key: "standing", label: p("standing_tile"), value: standingOf(run.now), digits: 0 },
    {
      key: "first",
      label: p("first_tile"),
      value: run.first,
      digits: 0,
      unit: "s",
      note: run.first === null ? p("none_yet") : undefined,
    },
    { key: "speed", label: p("speed_tile"), value: long.speed_kmh, digits: 0, unit: "km/h" },
    { key: "flow", label: p("flow_tile"), value: long.per_hour, digits: 0, unit: "/h" },
    { key: "back", label: p("back_tile"), value: jamKmh(dawdle), digits: 1, unit: "km/h" },
  ];
  // Without dawdling the first would say naught beside a car that was made to stop and stands
  // for ever, the second the same speed twice.
  if (dawdle > 0)
    tiles.push(
      { key: "long_standing", label: p("long_standing_tile"), value: long.standing, digits: 1 },
      { key: "calm", label: p("calm_tile"), value: calmSpeedKmh(cars, top), digits: 0, unit: "km/h" },
    );
  return tiles;
}

/** The cars and their drivers, what the road comes to and its figures, in the column beside the views. */
function JamControls({ road, onRoad, run }: { road: Road; onRoad: (next: Road) => void; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.jam.play.${key}`);
  const long = useMemo(() => longRun(road), [road]);
  return (
    <>
      <SliderField
        label={p("cars")}
        unit=""
        value={road.cars}
        min={LEAST_CARS}
        max={MOST_CARS}
        step={1}
        digits={0}
        marks={[calmCars(road.top)]}
        hint={p("cars_hint")}
        onChange={(v) => onRoad({ ...road, cars: Math.round(clamp(v, LEAST_CARS, MOST_CARS)) })}
      />
      <SliderField
        label={p("dawdle")}
        unit="%"
        value={100 * road.dawdle}
        min={0}
        max={100 * MOST_DAWDLE}
        step={5}
        digits={0}
        hint={p("dawdle_hint")}
        onChange={(v) => onRoad({ ...road, dawdle: Math.round(clamp(v, 0, 100 * MOST_DAWDLE)) / 100 })}
      />
      <SliderField
        label={p("top")}
        unit="km/h"
        value={road.top * KMH_PER_CELL}
        min={KMH_PER_CELL}
        max={MOST_TOP * KMH_PER_CELL}
        step={KMH_PER_CELL}
        digits={0}
        hint={p("top_hint")}
        onChange={(v) => onRoad({ ...road, top: Math.round(clamp(v / KMH_PER_CELL, 1, MOST_TOP)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.jam.play.status.${key}`, o), road, long, locale)}
      </p>
      <Figures tiles={tilesOf(p, road, run, long)} />
    </>
  );
}

/** The run and how much of its second is over: over at the start, so the first one begins at once. */
interface Clock {
  run: Run;
  part: number;
}

function JamPlay({
  road,
  onRoad,
  firstSeed,
  preview = false,
  paused = false,
}: { road: Road; onRoad?: (next: Road) => void; firstSeed: number } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(4);
  const [{ run, part }, setClock] = useState<Clock>(() => {
    const first = begin(road, firstSeed);
    return { run: preview ? advance(first, road, PREVIEW_FROM_S) : first, part: 1 };
  });

  useFrameLoop(running, (dt) => {
    const now = part + dt * speed;
    const seconds = Math.ceil(now) - 1;
    setClock({ run: seconds > 0 ? advance(run, road, seconds) : run, part: now - seconds });
  });

  const restart = (on: Road, seed: number, brakes = false) => setClock({ run: begin(on, seed, brakes), part: 1 });
  /** Other cars begin anew; other drivers take over the traffic as it is. */
  const change = (next: Road) => {
    onRoad?.(next);
    if (next.cars !== road.cars) restart(next, run.seed);
  };

  // A check case's "Set it up": its road from the start, and the one stop where the case has one.
  useCheckSetting("jam", (setting) => {
    if (preview || !onRoad) return false;
    const next = {
      cars: settingNumber(setting, "cars", road.cars),
      dawdle: settingNumber(setting, "dawdle_percent", 100 * road.dawdle) / 100,
      top: settingNumber(setting, "top", road.top),
    };
    onRoad(next);
    restart(next, firstSeed, setting.brakes === "yes");
    return true;
  });

  const scene = <RingView traffic={run.now} part={part} />;
  if (preview || !onRoad) return scene;

  const p = (key: string) => t(`experiments.jam.play.${key}`);
  const brake = () => {
    setClock({ run: { ...run, brakes: true }, part });
    setRunning(true);
  };
  /** The same road with other luck. */
  const another = () => {
    restart(road, (run.seed + 1) >>> 0);
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.now.second > 0} />
          <RestartButton onClick={() => restart(road, run.seed)} onRunningChange={setRunning} />
          <IconAction icon={Shuffle} label={p("another")} disabled={road.dawdle === 0} onClick={another} />
          <Button variant="secondary" size="sm" onClick={brake}>
            {p("brake")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeView past={run.past} dawdle={road.dawdle} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.jam.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <JamControls road={road} onRoad={change} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
