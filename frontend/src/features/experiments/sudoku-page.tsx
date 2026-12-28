import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, formatPowerOfTen, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SudokuRequest } from "@/shared/types/experiments";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sudoku";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  advance,
  CELLS,
  filled,
  fillings,
  fits,
  LEAP,
  leap,
  newSearch,
  PUZZLES,
  read,
  solutions,
  WAYS,
  type Puzzle,
  type Search,
  type Way,
} from "./simulate/sudoku";
import { SIDE } from "./stage";
import { SudokuComputed, SudokuModel, SudokuTrick } from "./sudoku-sections";
import { BoardView, TrailView } from "./sudoku-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds a step takes. */
const PACES = { slow: 0.45, fast: 0.04, full: 0.0005 } as const;
type Pace = keyof typeof PACES;

/** The overview's search: begun so many steps on, the first dead end thirteen steps after it, and how long a dead end and the solution stand. */
const PREVIEW = { from: 25, to: 120, step: 0.3, rest: 1.6 } as const;

const EMPTY = ".".repeat(CELLS);
type Choice = Puzzle | "empty";
const CHOICES: readonly (readonly [Choice, string])[] = [
  ...(Object.entries(PUZZLES) as [Puzzle, string][]),
  ["empty", EMPTY],
];

interface Setup extends SudokuRequest {
  search: Search | null;
  /** The cell the reader has chosen, or -1. */
  chosen: number;
}

/** The setup a check case asks for: its puzzle as it stands, or solved. */
function setupFrom(setup: Setup, setting: CheckSetting): Setup {
  const clues = typeof setting.clues === "string" ? setting.clues : setup.clues;
  const way = WAYS.find((one) => one === setting.way) ?? setup.way;
  const search = setting.until === "end" ? leap(newSearch({ clues, way })) : null;
  return { clues, way, search, chosen: settingNumber(setting, "cell", -1) };
}

/** The clues with another digit in one cell, 0 for none; a digit that does not fit there changes nothing. */
function withDigit(clues: string, cell: number, digit: number): string {
  if (digit && !fits(read(clues), cell).includes(digit)) return clues;
  return `${clues.slice(0, cell)}${digit || "."}${clues.slice(cell + 1)}`;
}

/**
 * Seventeen numbers are enough (`experiments.sudoku`): a Sudoku the reader chooses or sets, filled in step by step by a search that gets
 * stuck and steps back, from the browser port (`simulate/sudoku.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function SudokuPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sudoku as SudokuRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="sudoku"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sudoku.at.rule")}</p>
          <p>{t("experiments.sudoku.at.page")}</p>
          <p>{t("experiments.sudoku.at.history")}</p>
        </>
      }
      whatHappens={<SudokuModel />}
      computed={<SudokuComputed />}
      sweetSpot={<SudokuTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SudokuPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The search on its way to its first dead ends and back, for the overview. */
export function SudokuPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sudoku as SudokuRequest | undefined;
  return start ? <PreviewBoard start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewBoard({ start, paused }: { start: SudokuRequest; paused: boolean }) {
  const from = useMemo(() => advance(newSearch(start), PREVIEW.from), [start]);
  const clues = useMemo(() => read(start.clues), [start]);
  const [{ search, steps, waited }, setClock] = useState({ search: from, steps: PREVIEW.from as number, waited: 0 });
  useFrameLoop(!paused, (dt) => {
    const need = search.event.kind === "stuck" ? PREVIEW.rest : PREVIEW.step;
    if (waited + dt < need) setClock({ search, steps, waited: waited + dt });
    else if (steps >= PREVIEW.to) setClock({ search: from, steps: PREVIEW.from, waited: 0 });
    else setClock({ search: advance(search, 1), steps: steps + 1, waited: 0 });
  });
  return <BoardView clues={clues} search={search} />;
}

/** What the last step of the search did, or how it ended. */
function useSearchStatus() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.sudoku.play.status.${key}`, values);
  const whole = (value: number) => formatNumber(value, 0, locale);
  const unitOf = (unit: number) =>
    t(`experiments.sudoku.units.${["row", "column", "box"][Math.floor(unit / 9)]}`, { number: String((unit % 9) + 1) });
  return (search: Search): string => {
    const { kind, cell, digit, unit } = search.event;
    if (search.found) return say("solved", { sets: whole(search.sets), backs: whole(search.backs) });
    if (search.done) return say("none_found", { sets: whole(search.sets) });
    if (search.sets && search.sets % LEAP === 0) return say("long", { sets: whole(search.sets) });
    if (kind === "stuck" && unit >= 0) return say("stuck_unit", { unit: unitOf(unit), digit: String(digit) });
    const place = t("experiments.sudoku.place", {
      row: String(Math.floor(cell / 9) + 1),
      column: String((cell % 9) + 1),
    });
    const values = { place, digit: String(digit) };
    if (kind === "place") return say("place", { ...values, unit: unitOf(unit) });
    if (kind === "guess") return say("guess", { ...values, many: String(fits(search.grid, cell).length) });
    return say(kind, values);
  };
}

/** What can be said of the clues before any search: how many solutions they leave. */
function useCluesStatus(clues: string) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { count, ways } = useMemo(() => {
    const counted = solutions(clues);
    return { count: counted, ways: counted.found ? fillings(clues) : 0 };
  }, [clues]);
  const given = filled(read(clues));
  const say = (key: string, values?: Record<string, string>) => t(`experiments.sudoku.play.${key}`, values);
  const verdict = () => {
    if (given === CELLS) return "full";
    if (count.found === 0) return count.sure ? "none" : "open";
    if (count.found === 1) return count.sure ? "one" : "open";
    return given < 17 ? "several_few" : "several";
  };
  const written = ways < 10_000 ? formatNumber(ways, 0, locale) : formatPowerOfTen(ways, { locale });
  const left = ways > 1 ? say("ways_left", { ways: written }) : say("ways_none");
  return {
    status: say(`status.${verdict()}`, { given: String(given) }),
    /** Nothing to say of a full square or of one that cannot be filled. */
    left: ways && given < CELLS ? left : null,
  };
}

/** Nine digits and an eraser for the chosen cell; a digit that does not fit there is greyed out. */
function DigitPad({ clues, chosen, onType }: { clues: string; chosen: number; onType: (digit: number) => void }) {
  const { t } = useTranslation();
  const open = chosen >= 0 ? fits(read(clues), chosen) : [];
  return (
    <div role="group" aria-label={t("experiments.sudoku.play.pad")} className="grid grid-cols-5 gap-2">
      {Array.from({ length: 9 }, (_, k) => k + 1).map((digit) => (
        <Button
          key={digit}
          size="sm"
          variant="secondary"
          disabled={!open.includes(digit) || clues[chosen] === String(digit)}
          onClick={() => onType(digit)}
        >
          {String(digit)}
        </Button>
      ))}
      <Button
        size="sm"
        variant="secondary"
        aria-label={t("experiments.sudoku.play.erase")}
        disabled={chosen < 0 || clues[chosen] === "."}
        onClick={() => onType(0)}
      >
        ×
      </Button>
    </div>
  );
}

/** Beside the board: what is happening, the pace, the digits to set and the figures. */
function SudokuColumn({
  setup,
  active,
  pace,
  onPace,
  onType,
}: {
  setup: Setup;
  active: boolean;
  pace: Pace;
  onPace: (pace: Pace) => void;
  onType: (digit: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sudoku.play.${key}`);
  const { clues, search, chosen } = setup;
  const searchStatus = useSearchStatus();
  const { status, left } = useCluesStatus(clues);
  const tile = (key: string, value: number) => ({ key, label: p(key), value, digits: 0, note: p(`${key}_note`) });
  return (
    <>
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" aria-live={active ? "off" : "polite"}>
        {search ? searchStatus(search) : status}
      </StatusLine>
      <ToggleGroup
        label={p("pace")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pace}
        onChange={(next: Pace) => onPace(next)}
        options={(Object.keys(PACES) as Pace[]).map((key) => ({ value: key, label: p(`paces.${key}`) }))}
      />
      <div className="space-y-2">
        <p className="text-sm text-muted">{p("own")}</p>
        <DigitPad clues={clues} chosen={chosen} onType={onType} />
      </div>
      {search ? (
        <Figures tiles={[tile("sets", search.sets), tile("tries", search.tries), tile("backs", search.backs)]} />
      ) : (
        <>
          <Figures tiles={[tile("given", filled(read(clues)))]} />
          {left && <p className="text-sm">{left}</p>}
        </>
      )}
    </>
  );
}

/** The puzzle and the way the search takes. */
function SudokuChoices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const puzzle = CHOICES.find(([, clues]) => clues === setup.clues)?.[0] ?? null;
  const pick = (next: Choice | null) => {
    const clues = CHOICES.find(([key]) => key === next)?.[1];
    if (clues) onChange({ clues, chosen: -1 });
  };
  return (
    <div className="space-y-3">
      <ToggleGroup
        allowEmpty
        label={t("experiments.sudoku.play.puzzle")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={puzzle}
        onChange={pick}
        options={CHOICES.map(([key]) => ({ value: key, label: t(`experiments.sudoku.puzzles.${key}`) }))}
      />
      <ToggleGroup
        label={t("experiments.sudoku.play.way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(way: Way) => onChange({ way })}
        options={WAYS.map((way) => ({ value: way, label: t(`experiments.sudoku.ways.${way}`) }))}
      />
    </div>
  );
}

function SudokuPlay({ start }: { start: SudokuRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sudoku.play.${key}`);
  const [setup, setSetup] = useState<Setup>({ ...start, search: null, chosen: -1 });
  const [pace, setPace] = useState<Pace>("slow");
  const [waited, setWaited] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const { clues, way, search, chosen } = setup;
  const given = useMemo(() => read(clues), [clues]);
  const over = search !== null && (search.done || search.found > 0);
  const active = running && search !== null && !over;
  const full = !clues.includes(".");
  useFrameLoop(active, (dt) => {
    if (!search) return;
    const steps = Math.floor((waited + dt) / PACES[pace]);
    setWaited(waited + dt - steps * PACES[pace]);
    if (steps) setSetup({ ...setup, search: advance(search, steps) });
  });
  /** Another puzzle, another way or another clue: the search begins anew. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setSetup({ ...setup, search: null, ...next });
  };
  const type = (cell: number, digit: number) => {
    const next = withDigit(clues, cell, digit);
    if (next !== clues) change({ clues: next, chosen: cell });
  };
  useCheckSetting("sudoku", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });
  const run = (on: boolean) => {
    setWaited(0);
    setRunning(on);
    if (on && !search) setSetup({ ...setup, search: newSearch({ clues, way }), chosen: -1 });
  };
  const finish = () => {
    setRunning(false);
    setSetup({ ...setup, search: leap(search ?? newSearch({ clues, way })), chosen: -1 });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={active}
            onRunningChange={run}
            started={search !== null}
            disabled={over || full}
            labels={{ start: p("solve") }}
          />
          <RestartButton disabled={!search} labels={{ restart: p("clues_only") }} onClick={() => change({})} />
          <Button variant="secondary" size="sm" disabled={over || full} onClick={finish}>
            {p("finish")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SudokuChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BoardView
              clues={given}
              search={search}
              chosen={chosen}
              marks={!active || pace === "slow"}
              onChoose={(cell) => setSetup({ ...setup, chosen: cell === chosen ? -1 : cell })}
              onType={type}
            />
            <figcaption className="text-center text-caption text-muted">{p("board_caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <TrailView trail={search?.trail ?? [filled(given)]} clues={filled(given)} />
            <figcaption className="text-center text-caption text-muted">{p("trail_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SudokuColumn
            setup={setup}
            active={active}
            pace={pace}
            onPace={setPace}
            onType={(digit) => type(chosen, digit)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
