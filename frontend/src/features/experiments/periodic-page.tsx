import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PeriodicRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/periodic";
import { ExhibitFrame } from "./exhibit-frame";
import { PeriodicComputed, PeriodicModel, PeriodicTrick } from "./periodic-sections";
import { EnergyChart, seatingOf, SeatsView, TableView } from "./periodic-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BRACKETED, closings, figures, mostOf, type Order, type ShellFigures, type State } from "./simulate/periodic";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const ORDERS: readonly Order[] = ["rule", "measured", "levels"];
/** The noble gases as far as NIST lists ground states: what the rows' ends are compared with. */
const NOBLE = [2, 10, 18, 36, 54, 86];
/** So long an electron takes to be put in, s; the preview's pace, and where it begins again. */
const EACH_S = 0.7;
const PREVIEW = { each: 0.5, most: 20, rest: 4 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));

/** The state as asked for, its electrons kept to what the order can seat. */
const allowed = (electrons: number, order: Order): State => ({ order, electrons: clamp(electrons, 1, mostOf(order)) });

function stateFrom(state: State, setting: CheckSetting): State {
  const order = ORDERS.find((name) => name === setting.order) ?? state.order;
  return allowed(settingNumber(setting, "electrons", state.electrons), order);
}

/**
 * Why the table has such gaps (`experiments.periodic`): electrons put in one by one, the rooms
 * they sit in, the table lighting up and what it costs to take one away, from the browser port
 * (`simulate/periodic.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function PeriodicPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.periodic as PeriodicRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="periodic"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.periodic.at.seats")}</p>
          <p>{t("experiments.periodic.at.play")}</p>
          <p>{t("experiments.periodic.at.real")}</p>
        </>
      }
      whatHappens={<PeriodicModel />}
      computed={<PeriodicComputed />}
      sweetSpot={<PeriodicTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PeriodicPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The first two rows and the beginning of the third filling, again and again, for the overview. */
export function PeriodicPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.periodic ? <PeriodicShow paused={paused} /> : <PreviewPending />;
}

function PeriodicShow({ paused }: PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => now + dt));
  const step = Math.floor(clock / PREVIEW.each) % (PREVIEW.most + PREVIEW.rest);
  const state: State = { electrons: clamp(step + 1, 1, PREVIEW.most), order: "rule" };
  return <SeatsView state={state} shown={figures(state)} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What filling level by level says of the element, and what it is. */
function levelsStatus(s: Say, name: string, state: State, shown: ShellFigures): string {
  const noble = NOBLE.includes(state.electrons);
  const said = { name, n: String(shown.row), free: String(shown.free) };
  if (shown.free === 0) return s(noble ? "level_noble" : "level_metal", said);
  if (noble) return s("level_open_noble", said);
  return s(shown.free === 1 ? "level_open_one" : "level_open", said);
}

/** How full the row is, what the first electron costs, and where the rule and the measurement part. */
function rowStatus(s: Say, name: string, state: State, shown: ShellFigures, ev: string): string {
  const { electrons, order } = state;
  const full = shown.free === 0;
  const opens = shown.free === shown.row_seats - 1;
  const said = [
    full
      ? s("full", { name })
      : opens
        ? s("opens", { name })
        : s(shown.free === 1 ? "open_one" : "open", { name, free: String(shown.free) }),
  ];
  if (shown.energy_ev === null) said.push(s("unknown"));
  else said.push(s(full ? "most" : opens ? "least" : BRACKETED.includes(electrons) ? "about" : "costs", { ev }));
  if (shown.agrees === false) {
    const other = order === "measured" ? "rule" : "measured";
    said.push(s(order === "measured" ? "by_rule" : "by_nist", { seating: seatingOf({ electrons, order: other }) }));
  }
  return said.join(" ");
}

/** The order the rooms fill in, above the views. */
function PeriodicOrder({ state, onState }: { state: State; onState: (next: State) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.periodic.play.${key}`);
  return (
    <div className="space-y-2">
      <ToggleGroup<Order>
        label={p("order")}
        labelPlacement="above"
        size="sm"
        value={state.order}
        onChange={(order) => onState(allowed(state.electrons, order))}
        options={ORDERS.map((order) => ({ value: order, label: p(`orders.${order}`) }))}
      />
      <p className="text-caption text-muted">{p(`order_notes.${state.order}`)}</p>
    </div>
  );
}

/** How many electrons, what is seen and the figures. */
function PeriodicControls({
  state,
  onState,
  shown,
}: {
  state: State;
  onState: (next: State) => void;
  shown: ShellFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.periodic.play.${key}`, o);
  const s: Say = (key, o) => p(`status.${key}`, o);
  const name = t(`experiments.periodic.elements.${shown.symbol}`);
  const ev = shown.energy_ev === null ? "" : formatNumber(shown.energy_ev, 2, locale);
  const levels = state.order === "levels";
  const estimate =
    shown.estimate_ev === null ? undefined : p("energy_note", { ev: formatNumber(shown.estimate_ev, 1, locale) });
  return (
    <>
      <SliderField
        label={p("electrons")}
        unit=""
        value={state.electrons}
        min={1}
        max={mostOf(state.order)}
        step={1}
        digits={0}
        marks={[...NOBLE]}
        hint={p("electrons_hint")}
        onChange={(v) => onState(allowed(v, state.order))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {levels ? levelsStatus(s, name, state, shown) : rowStatus(s, name, state, shown, ev)}
      </p>
      <Figures
        tiles={[
          {
            ...{ key: "free", label: p(levels ? "free_level" : "free_row"), value: shown.free, digits: 0 },
            note: p("free_note", { n: String(shown.row_seats) }),
          },
          {
            ...{ key: "energy", label: p("energy"), value: shown.energy_ev, digits: 2, unit: "eV" },
            note: BRACKETED.includes(state.electrons) ? p("bracketed") : estimate,
          },
          {
            ...{ key: "felt", label: p("felt"), value: shown.felt, digits: 2 },
            note: p("felt_note", { z: String(state.electrons) }),
          },
        ]}
      />
    </>
  );
}

function PeriodicPlay({ start }: { start: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [state, setState] = useState<State>({ electrons: start.electrons, order: start.order });
  const [due, setDue] = useState(0);
  // The page waits: the electrons are the reader's to put in.
  const { running, setRunning } = useRunning({ initially: false });
  const { electrons, order } = state;
  const most = mostOf(order);
  const full = electrons >= most;
  const shown = figures(state);
  const nextEnd = Math.min(most, closings(order).find((end) => end > electrons) ?? most);

  useFrameLoop(running && !full, (dt) => {
    const waited = due + dt;
    if (waited < EACH_S) return setDue(waited);
    setDue(0);
    setState(allowed(electrons + 1, order));
  });

  /** So many electrons, put in by hand: the clock stops. */
  const put = (count: number) => {
    setRunning(false);
    setDue(0);
    setState(allowed(count, order));
  };

  // A check case's "Set it up": its electrons and its order.
  useCheckSetting("periodic", (setting) => {
    setRunning(false);
    setState(stateFrom(state, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.periodic.play.${key}`);
  const one = formatNumber(1, 0, locale);
  const ends = order === "levels" ? "levels" : "rows";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !full}
            onRunningChange={(next) => {
              if (next && full) setState(allowed(1, order));
              setRunning(next);
            }}
            started={electrons > 1 && !full}
          />
          <RestartButton onClick={() => put(1)} disabled={electrons === 1} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("less")}
            disabled={electrons === 1}
            onClick={() => put(electrons - 1)}
          >
            −{one}
          </Button>
          <Button size="sm" aria-label={p("more")} disabled={full} onClick={() => put(electrons + 1)}>
            +{one}
          </Button>
          <Button variant="secondary" size="sm" disabled={full} onClick={() => put(nextEnd)}>
            {p("fill")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <PeriodicOrder state={state} onState={setState} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SeatsView state={state} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p(`captions.${order}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            <TableView state={state} shown={shown} onElectrons={put} />
            <figcaption className="text-center text-caption text-muted">{p(`table_captions.${ends}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            <EnergyChart state={state} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.periodic.chart.captions.${ends}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PeriodicControls state={state} onState={setState} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
