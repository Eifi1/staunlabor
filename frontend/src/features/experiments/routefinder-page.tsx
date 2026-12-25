import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RoutefinderRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/routefinder";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RoutefinderComputed, RoutefinderModel, RoutefinderTrick } from "./routefinder-sections";
import { PlanView } from "./routefinder-views";
import {
  COLUMNS,
  FAST_KMH,
  figures,
  METHODS,
  MOST_CLOSED,
  ROWS,
  search,
  SLOW_KMH,
  street,
  type Method,
  type RouteFigures,
  type Setup,
} from "./simulate/routefinder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So many crossings are looked at in a second, by every search alike. */
const PACE = 40;
/** The preview: faster, and each route stands for so many crossings of its clock. */
const PREVIEW_PACE = 60;
const PREVIEW_HOLD = 100;

type Say = (key: string, o?: Record<string, string>) => string;

function useWords(): Say {
  const { t } = useTranslation();
  return (key, o) => t(`experiments.routefinder.play.${key}`, o);
}

/**
 * How the satnav reckons (`experiments.routefinder`): the quickest way over a town's crossings, searched evenly outwards,
 * with an aim or with a hasty one, from the browser port (`simulate/routefinder.ts`, held to the engine by
 * `simulate.test.ts`). No route of the server's: the start comes with the defaults.
 */
export function RoutefinderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.routefinder as RoutefinderRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="routefinder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.routefinder.at.town")}</p>
          <p>{t("experiments.routefinder.at.try")}</p>
        </>
      }
      whatHappens={<RoutefinderModel />}
      computed={<RoutefinderComputed />}
      sweetSpot={<RoutefinderTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RoutefinderPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's trip searched evenly and with an aim in turn, for the overview; the first route stands at once. */
export function RoutefinderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.routefinder as RoutefinderRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused }: { start: Setup } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [even, aimed] = useMemo(
    () => (["even", "aimed"] as const).map((method) => search({ ...start, method })),
    [start],
  );
  const [first, second] = [even.looked.length + PREVIEW_HOLD, aimed.looked.length + PREVIEW_HOLD];
  const [clock, setClock] = useState(even.looked.length);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt * PREVIEW_PACE) % (first + second)));
  const run = clock < first ? even : aimed;
  const shown = Math.min(run.looked.length, Math.floor(clock < first ? clock : clock - first));
  return (
    <PlanView setup={start} looked={run.looked} shown={shown} route={shown === run.looked.length ? run.route : []} />
  );
}

/** What the reader is told of the route on the plan. */
function useStatus(
  { method, fast_kmh }: Setup,
  { found, trips, shortest_km }: RouteFigures,
  running: boolean,
  whole: boolean,
) {
  const p = useWords();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  if (running) return p("status.running");
  if (!whole) return p("status.waiting");
  if (!found) return p("status.none", { looked: n(trips[method].looked, 0) });
  const { looked, time_s, length_km } = trips[method];
  const quickest = trips.even.time_s;
  const says = p("status.found", { min: n(time_s / 60), km: n(length_km), looked: n(looked, 0) });
  if (time_s > quickest) return `${says} ${p("status.slower", { min: n(quickest / 60) })}`;
  // At 30 km/h everywhere the hasty guess is the aimed one: no luck in it.
  if (method === "hasty" && fast_kmh > SLOW_KMH) return `${says} ${p("status.lucky")}`;
  return length_km > shortest_km ? `${says} ${p("status.longer", { km: n(shortest_km) })}` : says;
}

/** The three searches of the same trip side by side. */
function SearchTable({ shown, method }: { shown: RouteFigures; method: Method }) {
  const p = useWords();
  const locale = useLocale();
  const n = (value: number, digits: number) => (shown.found ? formatNumber(value, digits, locale) : "–");
  return (
    <div>
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-caption text-muted">
          <tr>
            <th className="py-1 pr-2 font-normal">{p("table.search")}</th>
            <th className="py-1 pr-2 text-right font-normal">{p("table.looked")}</th>
            <th className="py-1 pr-2 text-right font-normal">{p("table.min")}</th>
            <th className="py-1 text-right font-normal">{p("table.km")}</th>
          </tr>
        </thead>
        <tbody>
          {METHODS.map((name) => {
            const { looked, time_s, length_km } = shown.trips[name];
            return (
              <tr key={name} className={`border-t border-subtle ${name === method ? "font-semibold" : ""}`}>
                <td className="py-1 pr-2">{p(`methods.${name}`)}</td>
                <td className="py-1 pr-2 text-right">{formatNumber(looked, 0, locale)}</td>
                <td className="py-1 pr-2 text-right">{n(time_s / 60, 1)}</td>
                <td className="py-1 text-right">{n(length_km, 1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-caption text-muted">{p("table.note", { all: String(COLUMNS * ROWS) })}</p>
    </div>
  );
}

/** The trip on the plan, and how far its search is shown. */
function usePlay(start: Setup) {
  const { running: wanted, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // Every search stands whole until it is run: more crossings than there are.
  const [steps, setSteps] = useState(Infinity);
  const run = useMemo(() => search(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);
  const length = run.looked.length;
  const whole = steps >= length;
  const running = wanted && !whole;
  useFrameLoop(running, (dt) => setSteps((was) => Math.min(length, was + dt * PACE)));
  return {
    setup,
    run,
    shown,
    whole,
    running,
    opened: Math.min(length, Math.floor(steps)),
    started: steps > 0 && !whole,
    setRunning,
    restart: () => setSteps(0),
    go: (next: boolean) => {
      if (next && whole) setSteps(0);
      setRunning(next);
    },
    /** Another trip, plan or search: its result at once. */
    choose: (change: Partial<Setup>) => {
      setSetup({ ...setup, ...change });
      setSteps(Infinity);
      setRunning(false);
    },
  };
}

/** Closes a street, or opens it again; no more than the engine takes. */
function toggled(closed: readonly number[], number: number): readonly number[] {
  if (closed.includes(number)) return closed.filter((other) => other !== number);
  return closed.length < MOST_CLOSED ? [...closed, number] : closed;
}

function PlanControls({ play }: { play: ReturnType<typeof usePlay> }) {
  const p = useWords();
  const { setup, run } = play;
  const middle = Math.floor(run.route.length / 2);
  return (
    <>
      <ToggleGroup
        label={p("fast")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.fast_kmh)}
        onChange={(v: string) => play.choose({ fast_kmh: Number(v) })}
        options={FAST_KMH.map((v) => ({ value: String(v), label: String(v) }))}
      />
      <Switch
        label={p("river")}
        description={p("river_hint")}
        checked={setup.river}
        onCheckedChange={(river) => play.choose({ river })}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={middle === 0 || setup.closed.length >= MOST_CLOSED}
          onClick={() =>
            play.choose({ closed: toggled(setup.closed, street(run.route[middle - 1], run.route[middle])) })
          }
        >
          {p("block")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={setup.closed.length === 0}
          onClick={() => play.choose({ closed: [] })}
        >
          {p("clear")}
        </Button>
      </div>
    </>
  );
}

function RoutefinderPlay({ start }: { start: Setup }) {
  const p = useWords();
  const play = usePlay(start);
  const { setup, run, shown, whole } = play;
  const status = useStatus(setup, shown, play.running, whole);

  useCheckSetting("routefinder", (setting) => {
    const closed = settingNumber(setting, "closed", -1);
    play.choose({
      start: settingNumber(setting, "start", setup.start),
      goal: settingNumber(setting, "goal", setup.goal),
      fast_kmh: settingNumber(setting, "fast_kmh", setup.fast_kmh),
      river: settingNumber(setting, "river", 1) === 1,
      method: METHODS.find((method) => method === setting.method) ?? setup.method,
      closed: closed < 0 ? [] : [closed],
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={play.running} started={play.started} onRunningChange={play.go} />
          <RestartButton onClick={play.restart} onRunningChange={play.setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("method")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.method}
            onChange={(method: Method) => play.choose({ method })}
            options={METHODS.map((value) => ({ value, label: p(`methods.${value}`) }))}
          />
          <p className="text-sm">{p(`rule.${setup.method}`)}</p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PlanView
              setup={setup}
              looked={run.looked}
              shown={play.opened}
              route={whole ? run.route : []}
              hands={{
                onMove: (end, cell) => play.choose(end === "start" ? { start: cell } : { goal: cell }),
                onStreet: (number) => play.choose({ closed: toggled(setup.closed, number) }),
              }}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SearchTable shown={shown} method={setup.method} />
          <PlanControls play={play} />
        </div>
      </div>
    </WidgetCard>
  );
}
