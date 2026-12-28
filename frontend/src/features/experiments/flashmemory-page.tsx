import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlashmemoryRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flashmemory";
import { ExhibitFrame } from "./exhibit-frame";
import { FlashmemoryComputed, FlashmemoryModel, FlashmemoryTrick } from "./flashmemory-sections";
import { SceneView, timeParts, timeText } from "./flashmemory-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  crossings,
  figures,
  SIZE_NM,
  VOLTS,
  WALL_NM,
  YEAR_S,
  type Cell,
  type FlashmemoryFigures,
  type Phase,
} from "./simulate/flashmemory";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What each phase takes on the screen, s, however long it lasts. */
const PLAY_S: Record<Phase, number> = { write: 4, rest: 8, erase: 3 };
/** The time at rest runs from a thousandth of a second to a thousand years. */
const REST_S = [1e-3, 1000 * YEAR_S] as const;
/** How long the preview shows the full and the empty island, s. */
const HOLD_S = 2;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
const BITS = [1, 2, 3, 4] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** One phase under way: from how many electrons, when each is through, s, and the screen's seconds since it began. */
interface Act {
  phase: Phase;
  start: number;
  times: readonly number[];
  played: number;
}

const begin = (cell: Cell, phase: Phase, start: number, played = 0): Act => ({
  phase,
  start,
  times: crossings(cell, phase, start),
  played,
});

/** The phase's time now, s: it runs in powers of ten, from before the first electron to the end. */
function clockS({ phase, times, played }: Act): number {
  const [from, to] = phase === "rest" ? REST_S : [0.3 * times[0], times[times.length - 1]];
  const share = played / PLAY_S[phase];
  return share >= 1 ? to : from * (to / from) ** share;
}

/** The electrons on the island now. */
function heldNow(act: Act | null): number {
  if (!act) return 0;
  const seconds = clockS(act);
  const through = act.times.filter((t) => t <= seconds).length;
  return act.phase === "write" ? act.start + through : act.start - through;
}

/** The level the cell is read as: the nearest one. */
const levelOf = (held: number, shown: FlashmemoryFigures) => Math.floor(held / shown.step_electrons + 0.5);

/** The setup a check case asks for, over the reader's. */
const cellFrom = (cell: Cell, setting: CheckSetting): Cell => ({
  wall_nm: settingNumber(setting, "wall_nm", cell.wall_nm),
  size_nm: settingNumber(setting, "size_nm", cell.size_nm),
  volts: settingNumber(setting, "volts", cell.volts),
  bits: settingNumber(setting, "bits", cell.bits),
});

/**
 * Trapped electrons (`experiments.flashmemory`): one cell of a flash chip, filled through its wall, left without a voltage and
 * emptied, from the browser port (`simulate/flashmemory.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function FlashmemoryPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flashmemory as FlashmemoryRequest | undefined) ?? null;
  const [chosen, setCell] = useState<Cell | null>(null);
  const cell = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="flashmemory"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flashmemory.at.cell")}</p>
          <p>{t("experiments.flashmemory.at.you")}</p>
        </>
      }
      whatHappens={<FlashmemoryModel />}
      computed={<FlashmemoryComputed />}
      sweetSpot={<FlashmemoryTrick start={start} />}
    >
      {defaults.isPending || !cell ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlashmemoryPlay cell={cell} onCell={setCell} />
      )}
    </ExhibitFrame>
  );
}

/** The island filled and emptied, over and over, for the overview. */
export function FlashmemoryPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flashmemory as FlashmemoryRequest | undefined;
  return start ? <FlashmemoryPlay cell={start} preview paused={paused} /> : <PreviewPending />;
}

/** The wall, the voltage that writes and the island's size. */
function CellSliders({ cell, onCell }: { cell: Cell; onCell: (next: Partial<Cell>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flashmemory.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wall")}
        unit="nm"
        value={cell.wall_nm}
        min={WALL_NM[0]}
        max={WALL_NM[1]}
        step={0.1}
        digits={1}
        marks={[4.5, 8]}
        hint={p("wall_hint")}
        onChange={(v) => onCell({ wall_nm: clamp(v, WALL_NM) })}
      />
      <SliderField
        label={p("volts")}
        unit="V"
        value={cell.volts}
        min={VOLTS[0]}
        max={VOLTS[1]}
        step={0.5}
        digits={1}
        hint={p("volts_hint")}
        onChange={(v) => onCell({ volts: clamp(v, VOLTS) })}
      />
      <SliderField
        label={p("size")}
        unit="nm"
        value={cell.size_nm}
        min={SIZE_NM[0]}
        max={SIZE_NM[1]}
        step={1}
        digits={0}
        marks={[30, 90]}
        hint={p("size_hint")}
        onChange={(v) => onCell({ size_nm: clamp(v, SIZE_NM) })}
      />
    </>
  );
}

/** Which line says how it stands. */
function statusKey(act: Act | null, done: boolean, held: number, right: boolean, most: number): string {
  if (!act) return "empty";
  if (act.phase === "write") return done ? "written" : "writing";
  if (act.phase === "erase") return done ? "erased" : "erasing";
  if (!done) return right ? "resting" : "resting_wrong";
  if (held === most) return "kept";
  return right ? "rested" : "forgotten";
}

/** How it stands, in words, and the cell's numbers. */
function Readout({ cell, shown, act, done, held }: CellState) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.flashmemory.play.${key}`, o);
  const whole = (v: number) => formatNumber(v, 0, locale);
  const top = 2 ** cell.bits - 1;
  const level = levelOf(held, shown);
  const time = (seconds: number) => timeText(seconds, locale, t);
  const tile = (key: string, seconds: number) => ({ key, label: p(key), ...timeParts(seconds, t) });
  return (
    <>
      <StatusLine>
        {p(`status.${statusKey(act, done, held, level === top, shown.electrons)}`, {
          time: act ? time(clockS(act)) : "",
          held: whole(held),
          most: whole(shown.electrons),
          level: whole(level),
          top: whole(top),
        })}
      </StatusLine>
      <Figures
        tiles={[
          { key: "electrons", label: p("electrons"), value: shown.electrons, digits: 0 },
          { key: "step", label: p("step"), value: shown.step_electrons, digits: 1 },
          tile("written_in", shown.write_s),
          tile("erased_in", shown.erase_s),
          tile("first_out", shown.out_s),
          tile("misread", shown.misread_s),
          { key: "kept", label: p("kept"), value: shown.kept, digits: 0 },
          { key: "shift", label: p("shift"), value: shown.shift_mv, digits: 0, unit: "mV" },
        ]}
      />
    </>
  );
}

interface CellState {
  cell: Cell;
  shown: FlashmemoryFigures;
  act: Act | null;
  done: boolean;
  held: number;
}

/** The preview's next act once one has stood long enough: full, then empty, then full. */
function previewNext(cell: Cell, act: Act, most: number): Act {
  if (act.played <= PLAY_S[act.phase] + HOLD_S) return act;
  return act.phase === "write" ? begin(cell, "erase", most) : begin(cell, "write", 0);
}

function FlashmemoryPlay({
  cell,
  onCell,
  preview = false,
  paused = false,
}: { cell: Cell; onCell?: (next: Cell) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [act, setAct] = useState<Act | null>(() => (preview ? begin(cell, "write", 0) : null));
  const shown = useMemo(() => figures(cell), [cell]);
  const done = act !== null && act.played >= PLAY_S[act.phase];
  const held = heldNow(act);

  useFrameLoop(running && act !== null && (preview || !done), (dt) => {
    if (!act) return;
    const next = { ...act, played: act.played + Math.min(dt, MOST_FRAME_S) };
    setAct(preview ? previewNext(cell, next, shown.electrons) : next);
  });

  /** Begins a phase: in motion, or for reduced motion at its end at once. */
  const play = (of: Cell, phase: Phase, from: number) => {
    const moves = startsRunning();
    setAct(begin(of, phase, from, moves ? 0 : PLAY_S[phase]));
    if (moves) setRunning(true);
  };
  /** Another wall, voltage, size or number of bits is another cell: empty. */
  const change = (part: Partial<Cell>) => {
    setAct(null);
    onCell?.({ ...cell, ...part });
  };

  useCheckSetting("flashmemory", (setting) => {
    if (preview || !onCell) return false;
    const next = cellFrom(cell, setting);
    onCell(next);
    play(next, "write", 0);
    return true;
  });

  const scene = (
    <SceneView
      cell={cell}
      most={shown.electrons}
      held={held}
      level={levelOf(held, shown)}
      phase={act?.phase ?? null}
      moving={act !== null && !done}
      clock={act ? timeText(clockS(act), locale, t) : ""}
    />
  );
  if (preview || !onCell) return scene;

  const p = (key: string) => t(`experiments.flashmemory.play.${key}`);
  const busy = act !== null && !done;
  const rested = done && act.phase === "rest";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={busy || held === shown.electrons} onClick={() => play(cell, "write", held)}>
            {p("write")}
          </Button>
          <Button size="sm" disabled={busy || held === 0 || rested} onClick={() => play(cell, "rest", held)}>
            {p("rest")}
          </Button>
          <Button size="sm" disabled={busy || held === 0} onClick={() => play(cell, "erase", held)}>
            {p("erase")}
          </Button>
          <RunPauseButton running={running && busy} disabled={!busy} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("bits")}
            labelPlacement="above"
            size="sm"
            value={String(cell.bits)}
            onChange={(v: string) => change({ bits: Number(v) })}
            options={BITS.map((bits) => ({ value: String(bits), label: String(bits) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CellSliders cell={cell} onCell={change} />
          <Readout cell={cell} shown={shown} act={act} done={done} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}
