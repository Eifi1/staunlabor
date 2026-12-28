import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RandomparkingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/randomparking";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RandomparkingComputed, RandomparkingModel, RandomparkingTrick } from "./randomparking-sections";
import { GapsChart, StreetView } from "./randomparking-views";
import {
  BAY,
  figures,
  MOST_SEED,
  park,
  STREET,
  type Setup,
  type StreetFigures,
  type Way,
} from "./simulate/randomparking";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A street fills in about `fill` s, but at no fewer than `least` cars a second; how long the preview rests on a full one, s. */
const PACE = { fill: 8, least: 1.5, rest: 4 } as const;

/** How many seconds a street of so many cars takes to fill. */
const filling = (cars: number) => Math.min(PACE.fill, cars / PACE.least);

/** The cars that stand once the clock, in cars, has come so far. */
const parkedAt = (clock: number, cars: number) => Math.min(cars, Math.floor(clock + 1e-9));

const within = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/** A gap as the page writes it: cut off, not rounded, so that one of 0.998 does not read as a whole car length. */
const cut = (gap: number) => Math.floor(gap * 100 + 1e-9) / 100;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.randomparking.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Full with a quarter still free (`experiments.randomparking`): cars park along a kerb wherever they happen to stop, until no
 * gap takes another, from the browser port (`simulate/randomparking.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function RandomparkingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.randomparking as RandomparkingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="randomparking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.randomparking.at.street")}</p>
          <p>{t("experiments.randomparking.at.compare")}</p>
        </>
      }
      whatHappens={<RandomparkingModel />}
      computed={<RandomparkingComputed />}
      sweetSpot={<RandomparkingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RandomparkingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One street after another filling up, each drawn anew, for the overview. */
export function RandomparkingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.randomparking as RandomparkingRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const round = PACE.fill + PACE.rest;
  const streets = Math.floor(clock / round);
  const setup = useMemo(() => ({ ...start, seed: start.seed + streets }), [start, streets]);
  const cars = useMemo(() => park(setup), [setup]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const come = ((clock - streets * round) * cars.length) / filling(cars.length);
  return <StreetView setup={setup} cars={cars} parked={parkedAt(come, cars.length)} />;
}

/** What stands there, what chance gives on average, the longest gap and who found nothing. */
function RandomparkingTiles({ shown }: { shown: StreetFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "cars", label: p("cars_tile"), value: shown.cars, digits: 0, unit: "" },
        { key: "average", label: p("average_tile"), value: shown.average, digits: 1, unit: "" },
        { key: "longest", label: p("longest_tile"), value: cut(shown.gaps[0]), digits: 2, unit: "" },
        { key: "away", label: p("away_tile"), value: shown.away, digits: 0, unit: "" },
      ]}
    />
  );
}

/** The line beside the drawing: how full the street is, and whether another car finds a place. */
function useStatus(way: Way, shown: StreetFigures, full: boolean): string {
  const { p, n } = useWords();
  if (shown.cars === 0) return p("status.empty");
  const so = p("status.so", { cars: n(shown.cars, 0), covered: n(100 * shown.covered, 1) });
  if (way === "close") return `${so} ${p(full ? "status.close_full" : "status.close")}`;
  if (way === "bays") {
    return `${so} ${full ? p("status.bays_full", { average: n(shown.average, 1) }) : p("status.bays", { open: n(shown.open, 0) })}`;
  }
  return `${so} ${
    full
      ? p("status.full", { away: n(shown.away, 0), gap: n(cut(shown.gaps[0]), 2) })
      : p("status.looking", { away: n(shown.away, 0), open: n(shown.open, 0) })
  }`;
}

/** The street's length and, where bays are painted, theirs. */
function RandomparkingSliders({ setup, change }: { setup: Setup; change: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("street")}
        unit=""
        value={setup.street}
        min={STREET[0]}
        max={STREET[1]}
        step={1}
        digits={0}
        hint={p("street_hint")}
        onChange={(v) => change({ street: within(Math.round(v), STREET) })}
      />
      {setup.way === "bays" && (
        <SliderField
          label={p("bay")}
          unit=""
          value={setup.bay}
          min={BAY[0]}
          max={BAY[1]}
          step={0.05}
          digits={2}
          hint={p("bay_hint")}
          onChange={(v) => change({ bay: within(v, BAY) })}
        />
      )}
    </>
  );
}

function RandomparkingPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The street stands full at first, so that its gaps are there to be seen.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // In cars; past any street's most the street is full.
  const [clock, setClock] = useState(Infinity);
  const cars = useMemo(() => park(setup), [setup]);
  const parked = parkedAt(clock, cars.length);
  const shown = useMemo(() => figures(setup, cars, parked), [setup, cars, parked]);
  const whole = useMemo(() => figures(setup, cars, cars.length), [setup, cars]);
  const full = parked >= cars.length;
  const says = useStatus(setup.way, shown, full);

  useFrameLoop(running, (dt) => {
    const next = Math.min(cars.length, clock + (dt * cars.length) / filling(cars.length));
    setClock(next);
    if (next >= cars.length) setRunning(false);
  });

  /** Another street, shown full. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(Infinity);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up": its street and draw, all cars there.
  useCheckSetting("randomparking", (setting) => {
    change({
      street: settingNumber(setting, "street", setup.street),
      way: "random",
      bay: settingNumber(setting, "bay", setup.bay),
      seed: settingNumber(setting, "seed", setup.seed),
    });
    return true;
  });

  /** Lets the cars come, onto an empty street once it is full; all at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(Infinity);
      return;
    }
    if (on && full) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && !full} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={run} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            value={setup.way}
            onChange={(way: Way) => change({ way })}
            options={[
              { value: "random", label: p("way_random") },
              { value: "close", label: p("way_close") },
              { value: "bays", label: p("way_bays") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <StreetView setup={setup} cars={cars} parked={parked} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.randomparking.street.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <GapsChart gaps={shown.gaps} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.randomparking.gaps.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine
            room={{
              at: "experiments.randomparking.play.status",
              widest: {
                so: { cars: n(whole.cars, 0), covered: n(100 * whole.covered, 1) },
                looking: { away: n(whole.away, 0), open: n(10, 0) },
                bays: { open: n(whole.cars, 0) },
              },
            }}
          >
            {says}
          </StatusLine>
          <RandomparkingSliders setup={setup} change={change} />
          <RandomparkingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
