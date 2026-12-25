import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StmRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stm";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLUMNS,
  figures,
  GAIN,
  LINES,
  MODES,
  PER_NM,
  SET_NA,
  WALL_EV,
  type Mode,
  type Setup,
  type StmFigures,
} from "./simulate/stm";
import { SIDE } from "./stage";
import { StmComputed, StmModel, StmTrick } from "./stm-sections";
import { ControlChart, SceneView } from "./stm-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The picture's points, and how many the drawing writes in a second: three lines. */
const POINTS = COLUMNS * LINES;
const POINTS_A_SECOND = 3 * COLUMNS;
/** The preview starts with this many lines written, so the atoms are there to see. */
const PREVIEW_LINES = 28;

/** From more corrections than this on, the needle is told to lag behind the surface. */
const TIMID = 10;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const whole = (v: number, many: number) => Math.round(clamp(v, [0, many - 1]));

/** The needle's place after so many points of the picture. */
function placeAt(points: number): Pick<Setup, "line" | "column"> {
  const at = Math.min(POINTS - 1, Math.floor(points));
  return { line: Math.floor(at / COLUMNS), column: at % COLUMNS };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "set_na" | "wall_ev" | "gain" | "line" | "column") => settingNumber(setting, key, current[key]);
  return {
    mode: MODES.find((mode) => mode === setting.mode) ?? current.mode,
    set_na: n("set_na"),
    wall_ev: n("wall_ev"),
    gain: n("gain"),
    line: whole(n("line"), LINES),
    column: whole(n("column"), COLUMNS),
  };
}

/**
 * Feeling out atoms (`experiments.stm`): a needle over copper, the current across the gap and the
 * picture written line by line, from the browser port (`simulate/stm.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StmPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stm as StmRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="stm"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stm.at.needle")}</p>
          <p>{t("experiments.stm.at.page")}</p>
        </>
      }
      whatHappens={<StmModel />}
      computed={<StmComputed />}
      sweetSpot={<StmTrick wallEv={start?.wall_ev ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StmPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The picture growing line by line, again and again, for the overview. */
export function StmPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stm as StmRequest | undefined;
  return start ? <StmPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the control's manners the reader sees. */
function mannerOf(setup: Setup, shown: StmFigures): string {
  if (setup.mode === "height") return "height";
  if (shown.touches > 0) return "hits";
  if (setup.gain > 2) return "grows";
  if (setup.gain === 2) return "endless";
  if (setup.gain > 1) return "overshoots";
  if (setup.gain === 1) return "at_once";
  return (shown.settle ?? 0) > TIMID ? "lags" : "follows";
}

/** What the needle does with these settings, on the line it is on. */
function useStatus(setup: Setup, shown: StmFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.stm.play.status.${mannerOf(setup, shown)}`, {
    gap: formatNumber(shown.set_gap_nm, 2, locale),
    times: formatNumber(shown.layer_times, 0, locale),
    atom: formatNumber(shown.atom_times, 1, locale),
    n: String(shown.settle ?? 0),
    touches: String(shown.touches),
  });
}

/** The needle's place, the set current, the wall and the control's share. */
function StmControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stm.play.${key}`);
  return (
    <>
      <SliderField
        label={p("column")}
        unit="nm"
        value={setup.column / PER_NM}
        min={0}
        max={(COLUMNS - 1) / PER_NM}
        step={1 / PER_NM}
        digits={2}
        hint={p("column_hint")}
        onChange={(v) => onChange({ column: whole(v * PER_NM, COLUMNS) })}
      />
      <SliderField
        label={p("line")}
        unit=""
        value={setup.line + 1}
        min={1}
        max={LINES}
        step={1}
        digits={0}
        onChange={(v) => onChange({ line: whole(v - 1, LINES) })}
      />
      <SliderField
        label={p("gain")}
        unit=""
        value={setup.gain}
        min={GAIN[0]}
        max={GAIN[1]}
        step={0.05}
        digits={2}
        marks={[1, 2]}
        disabled={setup.mode === "height"}
        hint={p("gain_hint")}
        // In hundredths: 1 and 2 are cases of their own, and a slider's sum can miss them by a hair.
        onChange={(v) => onChange({ gain: Math.round(100 * clamp(v, GAIN)) / 100 })}
      />
      <SliderField
        label={p("set")}
        unit="nA"
        value={setup.set_na}
        min={SET_NA[0]}
        max={SET_NA[1]}
        step={0.01}
        digits={2}
        log
        hint={p("set_hint")}
        onChange={(v) => onChange({ set_na: clamp(v, SET_NA) })}
      />
      <SliderField
        label={p("wall")}
        unit="eV"
        value={setup.wall_ev}
        min={WALL_EV[0]}
        max={WALL_EV[1]}
        step={0.1}
        digits={1}
        marks={[5]}
        hint={p("wall_hint")}
        onChange={(v) => onChange({ wall_ev: clamp(v, WALL_EV) })}
      />
    </>
  );
}

/** The figures: where the needle is, what a gap does to the current, how the control fares. */
function StmTiles({ setup, shown }: { setup: Setup; shown: StmFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stm.play.tiles.${key}`);
  const tile = (key: string, value: number | null, digits: number, unit?: string, note?: string): Tile => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
    note,
  });
  const controlled = setup.mode === "current";
  return (
    <Figures
      tiles={[
        tile("set_gap", shown.set_gap_nm, 2, "nm"),
        tile("tenfold", shown.tenfold, 1),
        tile("atom", shown.atom_times, 2),
        tile("layer", shown.layer_times, 0),
        ...(controlled
          ? [
              tile("settle", shown.settle, 0, undefined, shown.settle === null ? p("never") : undefined),
              tile("off", shown.off_nm === null ? null : 1000 * shown.off_nm, 0, "pm"),
            ]
          : []),
      ]}
    />
  );
}

function StmPlay({ start, preview = false, paused = false }: { start: StmRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [chosen, setChosen] = useState<Setup>(start);
  // A reader who asked for reduced motion finds the picture written.
  const [points, setPoints] = useState(() => {
    if (preview) return PREVIEW_LINES * COLUMNS;
    return startsRunning() ? 0 : POINTS;
  });
  const scanning = preview || running;
  const setup: Setup = scanning ? { ...chosen, ...placeAt(points) } : chosen;
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = points + dt * POINTS_A_SECOND;
    if (next < POINTS) setPoints(next);
    else if (preview) setPoints(0);
    else {
      // Written to the end, the needle goes back to the line the page starts on, through the missing atom.
      setPoints(POINTS);
      setChosen({ ...chosen, line: start.line, column: start.column });
      setRunning(false);
    }
  });

  /** Runs or stops; stopped, the needle stays where it is, and a finished picture begins anew. */
  const run = (on: boolean) => {
    if (on && points >= POINTS) setPoints(0);
    if (!on) setChosen(setup);
    setRunning(on);
  };
  /** Another setting. Set by hand, the needle's place stops the writing. */
  const change = (next: Partial<Setup>) => {
    if (next.line !== undefined || next.column !== undefined) setRunning(false);
    setChosen({ ...setup, ...next });
  };
  const finish = (next: Setup) => {
    setRunning(false);
    setPoints(POINTS);
    setChosen(next);
  };

  // A check case's "Set it up": the picture written with its setting, the needle at its place.
  useCheckSetting("stm", (setting) => {
    if (preview) return false;
    finish(setupFrom(chosen, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} points={Math.floor(points)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.stm.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={points > 0 && points < POINTS} onRunningChange={run} />
          <RestartButton onClick={() => setPoints(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={points >= POINTS}
            onClick={() => finish({ ...chosen, line: start.line, column: start.column })}
          >
            {p("finish")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.mode}
            onChange={(mode: Mode) => change({ mode })}
            options={MODES.map((mode) => ({ value: mode, label: p(`modes.${mode}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          {setup.mode === "current" && (
            <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
              <ControlChart gain={setup.gain} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.stm.control.caption")}
              </figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <StmControls setup={setup} onChange={change} />
          <StmTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
