import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { CellsizeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CellsizeComputed, CellsizeModel, CellsizeTrick } from "./cellsize-sections";
import { DepthChart, SceneView, shareText, useCellWords } from "./cellsize-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cellsize";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { DIAMETER_UM, figures, OUTSIDE_MMHG, USE, type Cell, type CellFigures, type Shape } from "./simulate/cellsize";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.cellsize.play.status",
  widest: {
    fed: { way: "000" },
    starved_ball: { way: "000", share: "0.00" },
  },
};

const SHAPES: readonly Shape[] = ["ball", "thread", "sheet"];
/** The growing cell gets this many times wider in a second: from a bacterium to a football in some nine. */
const WIDER_A_SECOND = 4;
/** How long the preview shows the football before it starts anew, s. */
const REST_S = 2;
/** Where the preview starts, and stands still where it may not move: a cell of a millimetre, a rim round a dark core. */
const STILL_S = 5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The cell a check case asks for, over the reader's. */
function setupFrom(current: Cell, setting: CheckSetting): Cell {
  const n = (key: "diameter_um" | "use" | "outside_mmhg") => settingNumber(setting, key, current[key]);
  return {
    shape: SHAPES.find((shape) => shape === setting.shape) ?? current.shape,
    diameter_um: n("diameter_um"),
    use: n("use"),
    outside_mmhg: n("outside_mmhg"),
  };
}

/**
 * Why cells are small (`experiments.cellsize`): a cell grows from a bacterium's width to a football's, and past half a
 * millimetre its oxygen is used up before it gets to the middle; from the browser port (`simulate/cellsize.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CellsizePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cellsize as CellsizeRequest | undefined) ?? null;
  const [chosen, setCell] = useState<Cell | null>(null);
  const cell = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cellsize"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cellsize.at.cells")}</p>
          <p>{t("experiments.cellsize.at.page")}</p>
        </>
      }
      whatHappens={<CellsizeModel />}
      computed={<CellsizeComputed />}
      sweetSpot={<CellsizeTrick cell={cell} />}
    >
      {defaults.isPending || !cell || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CellsizePlay cell={cell} first={start} onCell={setCell} />
      )}
    </ExhibitFrame>
  );
}

/** The cell growing from a bacterium to a football, again and again, for the overview. */
export function CellsizePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cellsize as CellsizeRequest | undefined;
  const [seconds, setSeconds] = useState(STILL_S);
  const whole = Math.log(DIAMETER_UM[1]) / Math.log(WIDER_A_SECOND) + REST_S;
  useFrameLoop(!paused, (dt) => setSeconds((s) => (s + dt) % whole));
  if (!start) return <PreviewPending />;
  const cell = { ...start, diameter_um: clamp(WIDER_A_SECOND ** seconds, DIAMETER_UM) };
  return <SceneView cell={cell} f={figures(cell)} />;
}

/** What the reader is told: whether the oxygen gets to the middle, and if not, how much of the cell has some. */
function useStatus(cell: Cell, f: CellFigures): string {
  const { say, locale, time, length } = useCellWords();
  const ratio = f.way_s / f.stock_s;
  const values = {
    way: time(f.way_s),
    stock: time(f.stock_s),
    rim: length(f.rim_um),
    share: shareText(f.fed, locale),
    widest: length(f.widest_um),
  };
  // Within a twentieth the two times read alike: "4.5 s, but 4.5 s" would say nothing.
  if (Math.abs(ratio - 1) < 0.05) return say("play.status.edge", values);
  return say(ratio < 1 ? "play.status.fed" : `play.status.starved_${cell.shape}`, values);
}

interface ControlsProps {
  cell: Cell;
  onCell: (next: Partial<Cell>) => void;
  /** The reader has gone to the field the run itself moves. */
  onHold: () => void;
  f: CellFigures;
}

/** Shape, width, use and the oxygen outside, what follows and the figures. */
function CellControls({ cell, onCell, onHold, f }: ControlsProps) {
  const { say } = useCellWords();
  const status = useStatus(cell, f);
  const p = (key: string) => say(`play.${key}`);
  const seconds = (value: number) => (value < 1 ? { value: value * 1000, unit: "ms" } : { value, unit: "s" });
  const stock = seconds(f.stock_s);
  const digits = (value: number) => (value > 0 && value < 10 ? 1 : 0);
  return (
    <>
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        value={cell.shape}
        onChange={(shape: Shape) => onCell({ shape })}
        options={SHAPES.map((value) => ({ value, label: p(value) }))}
      />
      {/* The run widens the cell: it stops when the reader goes to the field, or a typed width is written over. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("diameter")}
          unit="µm"
          value={cell.diameter_um}
          min={DIAMETER_UM[0]}
          max={DIAMETER_UM[1]}
          step={1}
          digits={cell.diameter_um < 100 ? 1 : 0}
          log
          marks={[14, f.widest_um]}
          hint={p("diameter_hint")}
          readoutClassName="w-40"
          onChange={(v) => onCell({ diameter_um: clamp(v, DIAMETER_UM) })}
        />
      </div>
      <SliderField
        label={p("use")}
        unit="×"
        value={cell.use}
        min={USE[0]}
        max={USE[1]}
        step={0.1}
        digits={2}
        log
        marks={[1]}
        hint={p("use_hint")}
        onChange={(v) => onCell({ use: clamp(v, USE) })}
      />
      <SliderField
        label={p("outside")}
        unit="mmHg"
        value={cell.outside_mmhg}
        min={OUTSIDE_MMHG[0]}
        max={OUTSIDE_MMHG[1]}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("outside_hint")}
        onChange={(v) => onCell({ outside_mmhg: clamp(v, OUTSIDE_MMHG) })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "widest", label: p("widest_tile"), value: f.widest_um, digits: 0, unit: "µm" },
          { key: "rim", label: p("rim_tile"), value: f.rim_um, digits: digits(f.rim_um), unit: "µm" },
          { key: "middle", label: p("middle_tile"), value: f.middle_mmhg, digits: 1, unit: "mmHg" },
          { key: "stock", label: p("stock_tile"), value: stock.value, digits: digits(stock.value), unit: stock.unit },
          {
            key: "surface",
            label: p("surface_tile"),
            value: f.surface_per_mm,
            digits: f.surface_per_mm < 1 ? 3 : digits(f.surface_per_mm),
            unit: "mm²/mm³",
          },
        ]}
      />
    </>
  );
}

function CellsizePlay({ cell, first, onCell }: { cell: Cell; first: Cell; onCell: (next: Cell) => void }) {
  const { say } = useCellWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [begun, setBegun] = useState(false);
  const f = useMemo(() => figures(cell), [cell]);
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running, (dt) => {
    const next = clamp(cell.diameter_um * WIDER_A_SECOND ** dt, DIAMETER_UM);
    onCell({ ...cell, diameter_um: next });
    if (next >= DIAMETER_UM[1]) setRunning(false);
  });

  /** The reader's hand stops the growing, so no frame writes over what was set. */
  const set = (next: Partial<Cell>) => {
    setRunning(false);
    onCell({ ...cell, ...next });
  };

  // A check case's "Set it up": its cell, at rest.
  useCheckSetting("cellsize", (setting) => {
    set(setupFrom(cell, setting));
    return true;
  });

  const smallest = () => onCell({ ...cell, diameter_um: DIAMETER_UM[0] });
  /** On from where it is; as wide as a football it starts from a bacterium again. */
  const go = (on: boolean) => {
    if (on && cell.diameter_um >= DIAMETER_UM[1]) smallest();
    if (on) setBegun(true);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={begun && cell.diameter_um < DIAMETER_UM[1]} />
          <RestartButton onClick={smallest} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set(first)}>
            {p("body")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ diameter_um: clamp(f.widest_um, DIAMETER_UM) })}>
            {p("widest")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ diameter_um: DIAMETER_UM[1] })}>
            {p("football")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView cell={cell} f={f} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <DepthChart cell={cell} f={f} />
            <figcaption className="text-center text-caption text-muted">{say("depth.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CellControls cell={cell} onCell={set} onHold={() => setRunning(false)} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
