import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ElectrolysisRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ElectrolysisComputed, ElectrolysisModel, ElectrolysisTrick } from "./electrolysis-sections";
import { EnergyView, TubesView } from "./electrolysis-views";
import { CHECKS } from "./checks/electrolysis";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  figures,
  fullC,
  LEAST_V,
  THERMO_V,
  type Cell,
  type ElectrolysisFigures,
  type Run,
} from "./simulate/electrolysis";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const NUMBER_ROOM: Room = {
  at: "experiments.electrolysis.play.status",
  widest: {
    going: { hydrogen: "00.0", oxygen: "00.0" },
  },
};

/** The sliders' ends: the current in amperes, the voltage, the room in °C. */
const CURRENT = { lowest: 0.05, highest: 2 } as const;
const VOLTS = { lowest: 1, highest: 3 } as const;
const ROOM = { lowest: 0, highest: 40 } as const;
/** How many seconds of the cell pass in one. */
const SPEEDS = [10, 60, 300] as const;
type Speed = (typeof SPEEDS)[number];
/** Longer than any tube takes: "to the full tube" is one step of it. */
const A_DAY_S = 86_400;
/** How long the preview shows the full tube before it begins anew, seconds. */
const PREVIEW_REST_S = 2;
/** From how much hydrogen on the status line states the two volumes: their ratio shows in one decimal. */
const SEEN_ML = 1;
/** Both tubes full of water. */
const FRESH: Run = { clock_s: 0, charge_c: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const cellOf = ({ current_a, volts, room_c }: ElectrolysisRequest): Cell => ({ current_a, volts, room_c });

/** The cell a check case asks for, over the reader's. */
function cellFrom(current: Cell, setting: CheckSetting): Cell {
  return {
    current_a: settingNumber(setting, "current_a", current.current_a),
    volts: settingNumber(setting, "volts", current.volts),
    room_c: settingNumber(setting, "room_c", current.room_c),
  };
}

/**
 * Water taken apart into two gases (`experiments.electrolysis`): two tubes over two
 * wires, a battery, and twice as much gas over one of them, from the browser port
 * (`simulate/electrolysis.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function ElectrolysisPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.electrolysis as ElectrolysisRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="electrolysis"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.electrolysis.at.tubes")}</p>
          <p>{t("experiments.electrolysis.at.bubbles")}</p>
          <p>{t("experiments.electrolysis.at.play")}</p>
        </>
      }
      whatHappens={<ElectrolysisModel />}
      computed={<ElectrolysisComputed />}
      sweetSpot={<ElectrolysisTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ElectrolysisPlay start={cellOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The two tubes filling, again and again, for the overview. */
export function ElectrolysisPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electrolysis as ElectrolysisRequest | undefined;
  return start ? <ElectrolysisPlay start={cellOf(start)} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how far the tubes are, and where the current's work goes. */
function statusOf(s: Say, cell: Cell, run: Run, shown: ElectrolysisFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (!shown.splits || shown.stored === null) return s("idle", { volts: n(cell.volts, 2), least: n(LEAST_V, 2) });
  const gases = { hydrogen: n(shown.hydrogen_ml, 1), oxygen: n(shown.oxygen_ml, 1) };
  // Under a millilitre the two rounded figures need not read as twice: no ratio to state yet.
  const going = shown.hydrogen_ml < SEEN_ML ? "first" : "going";
  const filled = shown.full ? "full" : run.charge_c > 0 ? going : "fresh";
  const share = Math.round(100 * shown.stored);
  const work = share > 100 ? "cool" : share === 100 ? "even" : "warm";
  return `${s(filled, { ...gases, minutes: n(run.clock_s / 60, 1) })} ${s(work, {
    volts: n(cell.volts, 2),
    share: n(share, 0),
  })}`;
}

/** The current, the voltage and the room, what is seen and the figures, beside the views. */
function ElectrolysisControls({
  cell,
  onCell,
  run,
  shown,
}: {
  cell: Cell;
  onCell: (next: Cell) => void;
  run: Run;
  shown: ElectrolysisFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.electrolysis.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={cell.current_a}
        min={CURRENT.lowest}
        max={CURRENT.highest}
        step={0.01}
        digits={2}
        log
        marks={[0.5]}
        hint={p("current_hint")}
        onChange={(v) => onCell({ ...cell, current_a: clamp(v, CURRENT.lowest, CURRENT.highest) })}
      />
      <SliderField
        label={p("volts")}
        unit="V"
        value={cell.volts}
        min={VOLTS.lowest}
        max={VOLTS.highest}
        step={0.01}
        digits={2}
        marks={[LEAST_V, THERMO_V, 1.9]}
        hint={p("volts_hint")}
        onChange={(v) => onCell({ ...cell, volts: clamp(v, VOLTS.lowest, VOLTS.highest) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={cell.room_c}
        min={ROOM.lowest}
        max={ROOM.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("room_hint")}
        onChange={(v) => onCell({ ...cell, room_c: clamp(v, ROOM.lowest, ROOM.highest) })}
      />
      <StatusLine room={NUMBER_ROOM}>
        {statusOf((key, o) => p(`status.${key}`, o), cell, run, shown, locale)}
      </StatusLine>
      <Figures
        tiles={[
          {
            key: "hydrogen",
            label: t("experiments.electrolysis.hydrogen"),
            value: shown.hydrogen_ml,
            digits: 1,
            unit: "mL",
          },
          { key: "oxygen", label: t("experiments.electrolysis.oxygen"), value: shown.oxygen_ml, digits: 1, unit: "mL" },
          { key: "clock", label: p("clock_tile"), value: run.clock_s / 60, digits: 1, unit: "min" },
          { key: "charge", label: p("charge_tile"), value: run.charge_c, digits: 0, unit: "C" },
          { key: "electrons", label: p("electrons_tile"), value: shown.electrons / 1e21, digits: 2, unit: "· 10²¹" },
          { key: "water", label: p("water_tile"), value: shown.water_mg, digits: 0, unit: "mg" },
          { key: "work", label: p("work_tile"), value: shown.kwh_per_kg, digits: 1, unit: "kWh/kg" },
          {
            key: "stored",
            label: p("stored_tile"),
            value: shown.stored === null ? null : 100 * shown.stored,
            digits: 0,
            unit: "%",
          },
        ]}
      />
    </>
  );
}

/** The tubes' run: the cell, what has flowed, and the clock's speed. */
function useCell(start: Cell, { preview, paused }: Required<PreviewMode>) {
  const { running, setRunning } = useRunning({ preview, paused });
  const [cell, setCell] = useState(start);
  const [run, setRun] = useState(FRESH);
  const [speed, setSpeed] = useState<Speed>(60);
  const [rested, setRested] = useState(0);
  const shown = figures(cell, run.charge_c);

  useFrameLoop(running, (dt) => {
    if (preview && shown.full) {
      const waited = rested + dt;
      setRested(waited < PREVIEW_REST_S ? waited : 0);
      if (waited >= PREVIEW_REST_S) setRun(FRESH);
      return;
    }
    const next = advance(cell, run, dt * speed);
    setRun(next);
    if (!preview && figures(cell, next.charge_c).full) setRunning(false);
  });

  /** Another cell: the gas made so far stays, but for what a warmer tube has no room for. */
  const change = (next: Cell) => {
    setCell(next);
    setRun((r) => ({ ...r, charge_c: Math.min(r.charge_c, fullC(next.room_c)) }));
  };
  return { cell, change, setCell, run, setRun, shown, speed, setSpeed, running, setRunning };
}

function ElectrolysisPlay({ start, preview = false, paused = false }: { start: Cell } & PreviewMode) {
  const { t } = useTranslation();
  const play = useCell(start, { preview, paused });
  const { cell, run, shown, setRun, setRunning } = play;

  // A check case's "Set it up": its cell, stopped where the case's charge has flowed.
  useCheckSetting("electrolysis", (setting) => {
    if (preview) return false;
    const next = cellFrom(cell, setting);
    const charge = settingNumber(setting, "charge_c", 0);
    play.setCell(next);
    setRun(advance(next, FRESH, charge / next.current_a));
    setRunning(false);
    return true;
  });

  const scene = <TubesView cell={cell} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.electrolysis.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={play.running}
            onRunningChange={(on) => {
              // The tube is full: the run begins anew.
              if (on && shown.full) setRun(FRESH);
              setRunning(on);
            }}
            started={run.clock_s > 0}
          />
          <RestartButton onClick={() => setRun(FRESH)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={!shown.splits || shown.full}
            onClick={() => {
              setRun(advance(cell, run, A_DAY_S));
              setRunning(false);
            }}
          >
            {p("fill")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={play.speed} onChange={play.setSpeed} labelOf={(s) => p(`speeds.${s}`)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyView cell={cell} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.electrolysis.energy.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ElectrolysisControls cell={cell} onCell={play.change} run={run} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
