import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { InvisibleinkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/invisibleink";
import { ExhibitFrame } from "./exhibit-frame";
import { InvisibleinkComputed, InvisibleinkModel, InvisibleinkTrick } from "./invisibleink-sections";
import { LAST_S, PaceChart, SheetView, inUnits } from "./invisibleink-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SEEN, figures, type InvisibleinkFigures, type Sheet } from "./simulate/invisibleink";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the page's clock begins, s: its axis goes in powers of ten and has no naught. */
const FIRST_S = 1;
/** The run: every second on the page makes the time so many powers of ten longer. */
const DECADES_PER_S = 0.4;
/** The sliders' ends. */
const TEMPERATURES_C = [100, 220] as const;
const HEAD_STARTS = [1, 300] as const;
/** The preview: from which power of ten of the time to which, and how fast. */
const PREVIEW = { from: 2.8, first: 0.5, to: 4.6, per_s: 0.35 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The sheet `dt` seconds of the run later, at the clock's end at the latest. */
const later = (sheet: Sheet, dt: number): Sheet => ({
  ...sheet,
  seconds: Math.min(LAST_S, Math.max(FIRST_S, sheet.seconds) * 10 ** (DECADES_PER_S * dt)),
});

/** The sheet a check case asks for, over the reader's. */
const sheetFrom = (setting: CheckSetting, now: Sheet): Sheet => ({
  temperature_c: settingNumber(setting, "temperature_c", now.temperature_c),
  head_start: settingNumber(setting, "head_start", now.head_start),
  seconds: settingNumber(setting, "seconds", now.seconds),
});

/**
 * Writing that shows when warmed (`experiments.invisibleink`): lemon juice browns about a hundred times as fast as the paper
 * under it, from the browser port (`simulate/invisibleink.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function InvisibleinkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.invisibleink as InvisibleinkRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Sheet | null>(null);
  const sheet = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="invisibleink"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.invisibleink.at.sheet")}</p>
          <p>{t("experiments.invisibleink.at.page")}</p>
        </>
      }
      whatHappens={<InvisibleinkModel />}
      computed={<InvisibleinkComputed />}
      sweetSpot={<InvisibleinkTrick sheet={sheet} />}
    >
      {defaults.isPending || !sheet ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <InvisibleinkPlay sheet={sheet} onSheet={(step) => setChosen((now) => step(now ?? sheet))} />
      )}
    </ExhibitFrame>
  );
}

/** The writing coming out on the sheet, for the overview. */
export function InvisibleinkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.invisibleink as InvisibleinkRequest | undefined;
  return start ? <InvisibleinkLoop sheet={start} paused={paused} /> : <PreviewPending />;
}

function InvisibleinkLoop({ sheet, paused = false }: { sheet: Sheet } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const span = PREVIEW.to - PREVIEW.first;
  const power = PREVIEW.first + ((PREVIEW.from - PREVIEW.first + PREVIEW.per_s * clock) % span);
  const now = { ...sheet, seconds: 10 ** power };
  return <SheetView sheet={now} shown={figures(now)} />;
}

/** What there is to read: whether the writing differs from the sheet, and whether the sheet itself has turned. */
function statusOf({ apart, paper_delta: paper }: InvisibleinkFigures): "blank" | "clear" | "browned" | "lost" {
  if (paper < SEEN) return apart < SEEN ? "blank" : "clear";
  return apart < SEEN ? "lost" : "browned";
}

function InvisibleinkSliders({ sheet, onChange }: { sheet: Sheet; onChange: (part: Partial<Sheet>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.invisibleink.play.${key}`);
  const [coolest, hottest] = TEMPERATURES_C;
  const [slowest, fastest] = HEAD_STARTS;
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={sheet.temperature_c}
        min={coolest}
        max={hottest}
        step={1}
        digits={0}
        hint={p("temperature_hint")}
        onChange={(v) => onChange({ temperature_c: Math.round(clamp(v, coolest, hottest)) })}
      />
      <SliderField
        label={p("head_start")}
        unit=""
        log
        value={sheet.head_start}
        min={slowest}
        max={fastest}
        step={1}
        digits={0}
        hint={p("head_start_hint")}
        onChange={(v) => onChange({ head_start: Math.round(clamp(v, slowest, fastest)) })}
      />
      <SliderField
        label={p("time")}
        unit="s"
        log
        value={sheet.seconds}
        min={FIRST_S}
        max={LAST_S}
        step={1}
        digits={0}
        readoutClassName="w-40"
        hint={p("time_hint")}
        onChange={(v) => onChange({ seconds: Math.round(clamp(v, FIRST_S, LAST_S)) })}
      />
    </>
  );
}

function InvisibleinkTiles({ shown }: { shown: InvisibleinkFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.invisibleink.play.${key}`);
  const time = (key: string, seconds: number) => {
    const { value, digits, unit } = inUnits(seconds);
    return { key, label: p(key), value, digits, unit: t(unit) };
  };
  return (
    <Figures
      tiles={[
        time("ink_turns", shown.ink_turns_s),
        time("paper_turns", shown.paper_turns_s),
        { key: "ink_delta", label: p("ink_delta"), value: shown.ink_delta, digits: 1 },
        { key: "paper_delta", label: p("paper_delta"), value: shown.paper_delta, digits: 1 },
        { key: "ink_then", label: p("ink_then"), value: shown.ink_then, digits: 0 },
        { key: "matching", label: p("matching"), value: shown.matching_c, digits: 0, unit: "°C" },
      ]}
    />
  );
}

function InvisibleinkPlay({ sheet, onSheet }: { sheet: Sheet; onSheet: (step: (now: Sheet) => Sheet) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.invisibleink.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(sheet);
  const ended = sheet.seconds >= LAST_S;

  useFrameLoop(running && !ended, (dt) => onSheet((now) => later(now, dt)));

  // A check case's "Set it up": its sheet at the moment its figure is read.
  useCheckSetting("invisibleink", (setting) => {
    setRunning(false);
    onSheet((now) => sheetFrom(setting, now));
    return true;
  });

  const afresh = () => onSheet((now) => ({ ...now, seconds: FIRST_S }));
  const setRunningOrAgain = (on: boolean) => {
    if (on && ended) afresh();
    setRunning(on);
  };
  /** A slider moved: the clock stands still, so that no frame writes over what is typed. */
  const change = (part: Partial<Sheet>) => {
    setRunning(false);
    onSheet((now) => ({ ...now, ...part }));
  };
  const water = sheet.head_start === 1;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            onRunningChange={setRunningOrAgain}
            started={sheet.seconds > FIRST_S && !ended}
          />
          <RestartButton onClick={afresh} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSheet((now) => ({ ...now, head_start: water ? 100 : 1 }))}
          >
            {p(water ? "juice" : "water")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SheetView sheet={sheet} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PaceChart sheet={sheet} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusOf(shown)}`)}
          </p>
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <InvisibleinkSliders sheet={sheet} onChange={change} />
          </div>
          <InvisibleinkTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
