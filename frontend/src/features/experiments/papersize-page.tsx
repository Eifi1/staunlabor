import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PapersizeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/papersize";
import { ExhibitFrame } from "./exhibit-frame";
import { PapersizeComputed, PapersizeModel, PapersizeTrick } from "./papersize-sections";
import { SheetView, ShapeView } from "./papersize-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST_CUTS, RATIO, SHEETS, type Setup, type Sheet, type SheetFigures } from "./simulate/papersize";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long one cut takes while it runs, s. */
const CUT_S = 1.2;
/** How far the scissors have come through the sheet: for the first half of `CUT_S` they wait, so that the piece's name can be read. */
const scissors = (seconds: number) => Math.max(0, (2 * seconds) / CUT_S - 1);
/** After how many cuts the preview begins again: the pieces are still large enough to see. */
const PREVIEW_CUTS = 6;
/** The cuts that make an A4 of an A0. */
const TO_A4 = 4;
/** The widest numbers of the sentence that runs with the cuts; the other sheets' have as many digits throughout. */
const ROOM: Room = {
  at: "experiments.papersize.play.status",
  widest: { same: { n: "00", short: "000", long: "000" } },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    sheet: SHEETS.find((name) => name === setting.sheet) ?? current.sheet,
    ratio: settingNumber(setting, "ratio", current.ratio),
    cuts: settingNumber(setting, "cuts", current.cuts),
  };
}

/**
 * The sheet that keeps its shape (`experiments.papersize`): a sheet halved again and again, and what its shape is good for, from the browser port
 * (`simulate/papersize.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PapersizePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.papersize as PapersizeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="papersize"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.papersize.at.task")}</p>
          <p>{t("experiments.papersize.at.page")}</p>
        </>
      }
      whatHappens={<PapersizeModel />}
      computed={<PapersizeComputed />}
      sweetSpot={<PapersizeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PapersizePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** An A0 halved again and again, for the overview. */
export function PapersizePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.papersize as PapersizeRequest | undefined;
  return start ? <PapersizePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits the sheet just now. */
function phaseOf({ sheet, cuts }: Setup): string {
  if (sheet === "a") {
    if (cuts === 0) return "metre";
    return cuts === TO_A4 ? "four" : "same";
  }
  if (cuts === 0) return "start";
  return cuts % 2 ? "other" : "back";
}

/** What the last cut has done to the sheet's shape. */
function useStatus(setup: Setup, shown: SheetFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const words: Record<string, string> = {
    n: String(setup.cuts),
    short: formatNumber(shown.short_mm, 0, locale),
    long: formatNumber(shown.long_mm, 0, locale),
    ratio: formatNumber(shown.ratio, 3, locale),
    before: formatNumber(shown.start_ratio, 3, locale),
  };
  return t(`experiments.papersize.play.status.${phaseOf(setup)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** How often the sheet is halved, and its shape before that. */
function Controls({ setup, shown, onChange }: { setup: Setup; shown: SheetFigures; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.papersize.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cuts")}
        unit=""
        value={setup.cuts}
        min={0}
        max={MOST_CUTS}
        step={1}
        digits={0}
        onChange={(v) => onChange({ cuts: clamp(Math.round(v), 0, MOST_CUTS) })}
      />
      <SliderField
        label={p("ratio")}
        unit=""
        value={shown.start_ratio}
        min={RATIO[0]}
        max={RATIO[1]}
        step={0.01}
        digits={2}
        hint={p("ratio_hint")}
        onChange={(v) => onChange({ sheet: "own", ratio: clamp(Math.round(v * 100) / 100, RATIO[0], RATIO[1]) })}
      />
    </>
  );
}

/** The sheet's sides, its shape, and what two of its pages leave empty on one. */
function PapersizeTiles({ shown }: { shown: SheetFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit?: string): Tile => ({
    key,
    label: t(`experiments.papersize.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("short", shown.short_mm, 0, "mm"),
        tile("long", shown.long_mm, 0, "mm"),
        tile("ratio", shown.ratio, 3),
        tile("blank", 100 * shown.blank, 1, "%"),
      ]}
    />
  );
}

function PapersizePlay({ start, preview = false, paused = false }: { start: PapersizeRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The sheet waits whole: what becomes of its shape is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // How long the next cut has been under way, s.
  const [cutting, setCutting] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const done = setup.cuts === MOST_CUTS;

  useFrameLoop(running, (dt) => {
    if (done) {
      setRunning(false);
      return;
    }
    if (cutting + dt < CUT_S) {
      setCutting(cutting + dt);
      return;
    }
    setCutting(0);
    const next = setup.cuts + 1;
    setSetup({ ...setup, cuts: preview && next > PREVIEW_CUTS ? 0 : next });
    if (next === MOST_CUTS) setRunning(false);
  });

  /** Cuts on or stops; the smallest sheet begins again as the whole one. */
  const run = (on: boolean) => {
    if (on && done) setSetup({ ...setup, cuts: 0 });
    setRunning(on);
  };
  const restart = () => {
    setCutting(0);
    setSetup({ ...setup, cuts: 0 });
  };
  /** What the reader sets stops the scissors, or the next cut would overwrite it. */
  const change: Change = (next) => {
    setRunning(false);
    setCutting(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its sheet, after its cuts.
  useCheckSetting("papersize", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SheetView setup={setup} shown={shown} cutting={scissors(cutting)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.papersize.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.cuts > 0 || cutting > 0} onRunningChange={run} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("sheet")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.sheet}
            onChange={(sheet: Sheet) => change({ sheet })}
            options={SHEETS.map((name) => ({ value: name, label: p(`sheets.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ShapeView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("shape_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          {/* The scissors stop for a reader at the sliders, or the next cut would type over him. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <Controls setup={setup} shown={shown} onChange={change} />
          </div>
          <PapersizeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
