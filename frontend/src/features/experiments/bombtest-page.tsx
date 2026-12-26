import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BombtestRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BombtestComputed, BombtestModel, BombtestTrick } from "./bombtest-sections";
import { ChainView, flightSeconds, REST_S, TallyView } from "./bombtest-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bombtest";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  fates,
  figures,
  LOSS_PCT,
  PHOTONS,
  SPLITTERS,
  WAYS,
  type BombtestFigures,
  type End,
  type Fate,
  type Setup,
  type Way,
} from "./simulate/bombtest";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The first draw: its first photons end in the sensor, at the dark detector and at the bright one, and its first hundred
 *  nearly as the model expects them (26, 25 and 49). */
const FIRST_SEED = 284;
/** So many photons at once with one press. */
const MANY = 100;
/** The preview begins with the second photon, which reaches the dark detector. */
const PREVIEW_FIRST = 1;

/** Where the run is: the photon under way, counted from naught, and the seconds since it set out. */
interface Run {
  photon: number;
  seconds: number;
}
const AT_START: Run = { photon: 0, seconds: 0 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The run `dt` seconds on: the next photon sets out once this one has ended and rested. */
function onward(run: Run, dt: number, photons: readonly Fate[], splitters: number): Run {
  const whole = flightSeconds(photons[run.photon], splitters) + REST_S;
  const seconds = run.seconds + dt;
  if (seconds < whole || run.photon + 1 >= photons.length) return { photon: run.photon, seconds };
  return { photon: run.photon + 1, seconds: 0 };
}

/** The page's words, and the reader's language. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.bombtest.play.${key}`, o),
    locale: useLocale(),
  };
}

/**
 * The sensor that noticed nothing (`experiments.bombtest`): photons one by one through a chain of beam splitters, a sensor in
 * the way or nothing, from the browser port (`simulate/bombtest.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function BombtestPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bombtest as BombtestRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bombtest"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bombtest.at.ways")}</p>
          <p>{t("experiments.bombtest.at.sensor")}</p>
          <p>{t("experiments.bombtest.at.guess")}</p>
        </>
      }
      whatHappens={<BombtestModel />}
      computed={<BombtestComputed />}
      sweetSpot={<BombtestTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BombtestPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Photons one by one from the second on, for the overview. */
export function BombtestPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bombtest as BombtestRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [run, setRun] = useState<Run>({ photon: PREVIEW_FIRST, seconds: 0 });
  const photons = useMemo(() => fates(start, FIRST_SEED), [start]);
  const way = useMemo(() => course(start), [start]);
  useFrameLoop(running, (dt) => setRun((was) => onward(was, dt, photons, start.splitters)));
  return <ChainView way={way} hasSensor={start.way === "sensor"} fate={photons[run.photon]} seconds={run.seconds} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    way: WAYS.find((way) => way === setting.way) ?? was.way,
    splitters: settingNumber(setting, "splitters", was.splitters),
    loss_pct: settingNumber(setting, "loss_pct", was.loss_pct),
  };
}

/** What stands in the way, how many splitters, how much is lost between them. */
function BombtestControls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(way: Way) => onChange({ way })}
        options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
      />
      <SliderField
        label={p("splitters")}
        unit=""
        value={setup.splitters}
        min={SPLITTERS[0]}
        max={SPLITTERS[1]}
        step={1}
        digits={0}
        log
        marks={[2, 6, 20, 50]}
        hint={p("splitters_hint")}
        onChange={(v) => onChange({ splitters: Math.round(clamp(v, SPLITTERS)) })}
      />
      <SliderField
        label={p("loss")}
        unit="%"
        value={setup.loss_pct}
        min={LOSS_PCT[0]}
        max={LOSS_PCT[1]}
        step={0.5}
        digits={1}
        hint={p("loss_hint")}
        onChange={(v) => onChange({ loss_pct: clamp(v, LOSS_PCT) })}
      />
    </>
  );
}

/** What the model expects. */
function BombtestTiles({ shown }: { shown: BombtestFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "dark", label: p("dark_tile"), value: 100 * shown.dark, digits: 1, unit: "%" },
        { key: "swallowed", label: p("swallowed_tile"), value: 100 * shown.swallowed, digits: 1, unit: "%" },
        {
          key: "efficiency",
          label: p("efficiency_tile"),
          value: shown.efficiency === null ? null : 100 * shown.efficiency,
          digits: 1,
          unit: "%",
        },
        { key: "crossing", label: p("crossing_tile"), value: 100 * shown.crossing, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** How the first `sent` photons ended. */
function tally(photons: readonly Fate[], sent: number): Record<End, number> {
  const counts: Record<End, number> = { dark: 0, bright: 0, swallowed: 0, lost: 0 };
  for (const { end } of photons.slice(0, sent)) counts[end] += 1;
  return counts;
}

/** The line that says what the clicks so far tell. */
function useStatus(setup: Setup, counts: Record<End, number>, sent: number): string {
  const { p, locale } = useWords();
  const n = (value: number) => formatNumber(value, 0, locale);
  if (sent === 0) return p("status.none");
  if (setup.way === "empty") return p("status.empty", { sent: n(sent) });
  if (counts.dark === 0) return p("status.quiet", { sent: n(sent) });
  return p("status.found", { sent: n(sent), dark: n(counts.dark) });
}

function BombtestPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [seed, setSeed] = useState(FIRST_SEED);
  const [run, setRun] = useState<Run>(AT_START);
  const photons = useMemo(() => fates(setup, seed), [setup, seed]);
  const way = useMemo(() => course(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);
  const fate = photons[run.photon];
  const ended = run.seconds >= flightSeconds(fate, setup.splitters);
  const sent = run.photon + (ended ? 1 : 0);
  const done = sent >= PHOTONS;
  const counts = useMemo(() => tally(photons, sent), [photons, sent]);
  const says = useStatus(setup, counts, sent);

  useFrameLoop(running && !done, (dt) => setRun((was) => onward(was, dt, photons, setup.splitters)));

  const go = (next: Setup) => {
    setSetup(next);
    setRun(AT_START);
  };
  /** A hundred more photons, at their ends at once; the last of them is drawn there. */
  const many = () => {
    const photon = Math.min(PHOTONS, sent + MANY) - 1;
    setRun({ photon, seconds: flightSeconds(photons[photon], setup.splitters) });
  };

  useCheckSetting("bombtest", (setting) => {
    go(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !done}
            started={run.photon > 0 || run.seconds > 0}
            disabled={done}
            onRunningChange={setRunning}
          />
          <RestartButton
            onClick={() => {
              setSeed(seed + 1);
              setRun(AT_START);
            }}
            onRunningChange={setRunning}
          />
          <Button size="sm" variant="secondary" disabled={done} aria-label={p("many")} onClick={many}>
            {`+${MANY}`}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ChainView way={way} hasSensor={setup.way === "sensor"} fate={fate} seconds={run.seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TallyView counts={counts} sent={sent} expected={shown} />
            <figcaption className="text-center text-caption text-muted">{p("tally_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <BombtestControls setup={setup} onChange={(change) => go({ ...setup, ...change })} />
          <BombtestTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
