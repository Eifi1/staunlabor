import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IslandsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/islands";
import { ExhibitFrame } from "./exhibit-frame";
import { IslandsComputed, IslandsModel, IslandsTrick } from "./islands-sections";
import { CurvesView, MapView, TimeView } from "./islands-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FARTHEST_KM,
  LARGEST_KM2,
  MOST_YEARS,
  SMALLEST_KM2,
  begin,
  figures,
  live,
  type Island,
  type IslandFigures,
  type Run,
} from "./simulate/islands";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.islands.play.status",
  widest: {
    filling: { y: "00", n: "00" },
    steady: { y: "000" },
  },
};

/** Years a second. */
const SPEEDS = [2, 10, 50] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview starts in this year, and another island's story begins after so many. */
const PREVIEW = { speed: 3, from: 80, years: 240 } as const;
/** How many years the chart shows: the first of these that holds the run. */
const SPANS = [50, 100, 200, 500, 1000, MOST_YEARS] as const;
const SEEDS = 2 ** 32;
/** Within this share of the balance the mean of many islands counts as there. */
const NEAR = 0.05;

/** The island's story, and the part of a year the clock is into the next. */
interface Story {
  run: Run;
  due: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clampArea = (km2: number) => clamp(km2, SMALLEST_KM2, LARGEST_KM2);

/** The story gone on by `dt` seconds at `speed` years a second. */
function goOn(island: Island, story: Story, dt: number, speed: number): Story {
  const due = story.due + dt * speed;
  const whole = Math.floor(due);
  return whole === 0 ? { ...story, due } : { run: live(island, story.run, whole), due: due - whole };
}

/**
 * How many kinds live on an island (`experiments.islands`): kinds of the mainland arrive, others vanish, and where
 * the two balance the number stays. From the browser port (`simulate/islands.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function IslandsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.islands as IslandsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="islands"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.islands.at.island")}</p>
          <p>{t("experiments.islands.at.play")}</p>
        </>
      }
      whatHappens={<IslandsModel />}
      computed={<IslandsComputed />}
      sweetSpot={<IslandsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IslandsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** An island with its comers and goers, for the overview. */
export function IslandsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.islands as IslandsRequest | undefined;
  return start ? <IslandsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the year, the number, and which way it goes on the average. */
function useStatus(run: Run, shown: IslandFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const year = run.counts.length - 1;
  const mean = run.means[year];
  const { balance } = shown;
  const values = { y: n(year), n: n(run.counts[year]), b: n(balance, balance < 1 ? 2 : 1) };
  const s = (key: string) => t(`experiments.islands.play.status.${key}`, values);
  if (year === 0) return s("start");
  if (year >= MOST_YEARS) return s("capped");
  if (balance < 1 && mean < 1) return s("bare");
  if (mean < (1 - NEAR) * balance) return s("filling");
  if (mean > (1 + NEAR) * balance) return s("losing");
  return s("steady");
}

function IslandsSliders({ island, onChange }: { island: Island; onChange: (next: Island) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.islands.play.${key}`);
  return (
    <>
      <SliderField
        label={p("area")}
        unit="km²"
        value={island.area_km2}
        min={SMALLEST_KM2}
        max={LARGEST_KM2}
        step={0.1}
        digits={island.area_km2 < 1 ? 2 : island.area_km2 < 100 ? 1 : 0}
        log
        hint={p("area_hint")}
        onChange={(v) => onChange({ ...island, area_km2: clampArea(v) })}
      />
      <SliderField
        label={p("distance")}
        unit="km"
        value={island.distance_km}
        min={0}
        max={FARTHEST_KM}
        step={5}
        digits={0}
        hint={p("distance_hint")}
        onChange={(v) => onChange({ ...island, distance_km: clamp(v, 0, FARTHEST_KM) })}
      />
    </>
  );
}

function IslandsTiles({ shown }: { shown: IslandFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.islands.play.${key}`);
  /** Small islands far off get a new kind once in decades: three digits, or the tile would say naught. */
  const digits = shown.turnover < 0.1 ? 3 : 2;
  return (
    <Figures
      tiles={[
        { key: "balance", label: p("balance_tile"), value: shown.balance, digits: shown.balance < 1 ? 2 : 1 },
        { key: "tenfold", label: p("tenfold_tile"), value: shown.tenfold, digits: 1, unit: p("times") },
        { key: "turnover", label: p("turnover_tile"), value: shown.turnover, digits },
        { key: "scatter", label: p("scatter_tile"), value: shown.scatter, digits: 1 },
        { key: "ninety", label: p("ninety_tile"), value: shown.ninety_years, digits: 0, unit: p("years") },
      ]}
    />
  );
}

function IslandsPlay({ start, preview = false, paused = false }: { start: IslandsRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [island, setIsland] = useState<Island>({ area_km2: start.area_km2, distance_km: start.distance_km });
  /** An empty island with the dice from `seed`; the preview's is already settled. */
  const fresh = (seed: number): Story => ({
    run: preview ? live(island, begin(seed), PREVIEW.from) : begin(seed),
    due: 0,
  });
  const [story, setStory] = useState(() => fresh(start.seed));
  const [speed, setSpeed] = useState<Speed>(2);
  const { run } = story;
  const year = run.counts.length - 1;
  const over = year >= MOST_YEARS;
  const nextSeed = (run.seed + 1) % SEEDS;

  useFrameLoop(running && (preview || !over), (dt) => {
    if (preview && year > PREVIEW.years) setStory(fresh(nextSeed));
    else setStory(goOn(island, story, dt, preview ? PREVIEW.speed : speed));
  });

  // A check case's "Set it up": its island from empty, stopped in the year the case names.
  useCheckSetting("islands", (setting) => {
    if (preview) return false;
    const next = {
      area_km2: settingNumber(setting, "area_km2", island.area_km2),
      distance_km: settingNumber(setting, "distance_km", island.distance_km),
    };
    const seed = settingNumber(setting, "seed", start.seed);
    setIsland(next);
    setStory({ run: live(next, begin(seed), settingNumber(setting, "years", 0)), due: 0 });
    setRunning(false);
    return true;
  });

  const shown = figures(island);
  const status = useStatus(run, shown);
  const map = <MapView island={island} run={run} />;
  if (preview) return map;

  const p = (key: string) => t(`experiments.islands.play.${key}`);
  /** Run in the last year starts from an empty island again. */
  const go = (on: boolean) => {
    if (on && over) setStory(fresh(run.seed));
    setRunning(on);
  };
  const resize = (factor: number) => setIsland({ ...island, area_km2: clampArea(factor * island.area_km2) });
  const figure = (view: ReactNode, caption: string, first = false) => (
    <figure className="space-y-1" data-no-dock={first ? undefined : true}>
      {view}
      <figcaption className="text-center text-caption text-muted">{p(caption)}</figcaption>
    </figure>
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={go} started={year > 0} />
          <RestartButton onClick={() => setStory(fresh(run.seed))} onRunningChange={setRunning} />
          <IconAction icon={Shuffle} variant="secondary" label={p("again")} onClick={() => setStory(fresh(nextSeed))} />
          <Button variant="secondary" size="sm" disabled={island.area_km2 >= LARGEST_KM2} onClick={() => resize(10)}>
            {p("ten")}
          </Button>
          <Button variant="secondary" size="sm" disabled={island.area_km2 <= SMALLEST_KM2} onClick={() => resize(0.5)}>
            {p("half")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            label={p("speed")}
            labelOf={(s) => String(s)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          {figure(map, "caption_map", true)}
          {figure(<CurvesView island={island} now={run.counts[year]} />, "caption_curves")}
          {figure(<TimeView run={run} span={SPANS.find((s) => s >= year) ?? MOST_YEARS} />, "caption_time")}
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <IslandsSliders island={island} onChange={setIsland} />
          <IslandsTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
