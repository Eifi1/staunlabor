import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser, Pencil, PencilOff } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WritingdollRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/writingdoll";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  SHAPES,
  SHORTEST_MM,
  word,
  work,
  type Machine,
  type Shape,
  type Strokes,
  type WriterFigures,
} from "./simulate/writingdoll";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WritingdollComputed, WritingdollModel, WritingdollTrick } from "./writingdoll-sections";
import { RiseChart, SceneView, WritingBoard } from "./writingdoll-views";

/** One of the page's words, or the reader's own. */
type Choice = Shape | "own";

/** The sliders' ends, as the engine's bounds. */
const BASE_MM = { lowest: 15, highest: 60 } as const;
const TIP_MM = { lowest: 0.2, highest: 2 } as const;
const PIECES = { lowest: 1, highest: 40 } as const;
/** The pen writes the piece in so many seconds; the finished word stands until the clock has run on by this share. */
const ROUND_S = 11;
const REST = 0.18;
/** Where the overview's preview starts: past the first letter. */
const PREVIEW_FROM = 0.6;
/** Under this the hand is told to be where it should, mm. */
const TRUE_MM = 0.1;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));
const machineOf = ({ base_mm, tip_mm, pieces }: Machine): Machine => ({ base_mm, tip_mm, pieces });
/** Whether a drawing is worth a disc: there and back from its first point, the way is long enough for the engine. */
const longEnough = (strokes: Strokes) => {
  const points = strokes.flat();
  return points.some(([x, y]) => Math.hypot(x - points[0][0], y - points[0][1]) >= SHORTEST_MM / 2);
};

/**
 * The machine that writes (`experiments.writingdoll`): a word, one of three or the reader's own, cut into three discs and written by
 * them, from the browser port (`simulate/writingdoll.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults, and what the reader writes never leaves the page.
 */
export function WritingdollPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.writingdoll as WritingdollRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="writingdoll"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.writingdoll.at.doll")}</p>
          <p>{t("experiments.writingdoll.at.discs")}</p>
          <p>{t("experiments.writingdoll.at.page")}</p>
        </>
      }
      whatHappens={<WritingdollModel />}
      computed={<WritingdollComputed />}
      sweetSpot={<WritingdollTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WritingdollPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The start's word being written, again and again, for the overview. */
export function WritingdollPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.writingdoll as WritingdollRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The clock one frame on: past the finished word's rest it begins anew. */
const ticked = (clock: number, dt: number) => (clock >= 1 + REST ? 0 : clock + dt / ROUND_S);

function PreviewPlay({ start, paused = false }: { start: WritingdollRequest; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_FROM);
  const done = useMemo(() => work(word(start.shape), machineOf(start)), [start]);
  useFrameLoop(running, (dt) => setClock((c) => ticked(c, dt)));
  return <SceneView work={done} machine={start} share={Math.min(1, clock)} />;
}

/** What the reader is told: how near the hand keeps to the word, and whether the pen comes off the paper between the strokes. */
function useStatus(): (shown: WriterFigures) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  return ({ furthest_mm, dragged }) => {
    const say = (key: string, values?: Record<string, string>) =>
      t(`experiments.writingdoll.play.status.${key}`, values);
    const far = formatNumber(furthest_mm, 1, locale);
    if (dragged === 1) return say("never", { far });
    // Neither "0 %" nor "100 %" for a part of the way.
    if (dragged > 0) {
      return say("drags", { far, share: formatNumber(Math.min(99, Math.max(1, 100 * dragged)), 0, locale) });
    }
    return furthest_mm < TRUE_MM ? say("true") : say("rounded", { far });
  };
}

/** The discs' size, the tip and how full a disc is, what comes of it, and the figures. */
function WritingdollControls({
  machine,
  onMachine,
  status,
  shown,
}: {
  machine: Machine;
  onMachine: (next: Machine) => void;
  status: string;
  shown: WriterFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.writingdoll.play.${key}`);
  return (
    <>
      <p className="min-h-[3lh] text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <SliderField
        label={p("pieces")}
        hint={p("pieces_hint")}
        unit=""
        value={machine.pieces}
        min={PIECES.lowest}
        max={PIECES.highest}
        step={1}
        digits={0}
        log
        marks={[8]}
        onChange={(v) => onMachine({ ...machine, pieces: Math.round(clamp(v, PIECES)) })}
      />
      <SliderField
        label={p("base_mm")}
        hint={p("base_hint")}
        unit="mm"
        value={machine.base_mm}
        min={BASE_MM.lowest}
        max={BASE_MM.highest}
        step={1}
        digits={0}
        marks={[30]}
        onChange={(v) => onMachine({ ...machine, base_mm: clamp(v, BASE_MM) })}
      />
      <SliderField
        label={p("tip_mm")}
        hint={p("tip_hint")}
        unit="mm"
        value={machine.tip_mm}
        min={TIP_MM.lowest}
        max={TIP_MM.highest}
        step={0.1}
        digits={1}
        marks={[1]}
        onChange={(v) => onMachine({ ...machine, tip_mm: clamp(v, TIP_MM) })}
      />
      <Figures
        tiles={[
          { key: "furthest", label: p("furthest"), value: shown.furthest_mm, digits: 1, unit: "mm" },
          { key: "dragged", label: p("dragged"), value: 100 * shown.dragged, digits: 0, unit: "%" },
          { key: "steepest", label: p("steepest"), value: shown.steepest_deg, digits: 0, unit: "°" },
          { key: "room", label: p("room"), value: shown.room_mm, digits: 1, unit: "mm" },
          { key: "largest", label: p("largest"), value: shown.largest_mm, digits: 1, unit: "mm" },
          { key: "way", label: p("way"), value: shown.way_mm, digits: 0, unit: "mm" },
        ]}
      />
    </>
  );
}

/** Which word, above the views; the reader's own once there is one. */
function WordChoice({ value, own, onPick }: { value: Choice; own: boolean; onPick: (next: Choice) => void }) {
  const { t } = useTranslation();
  const choices: Choice[] = own ? [...SHAPES, "own"] : [...SHAPES];
  return (
    <ToggleGroup
      label={t("experiments.writingdoll.play.word")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={value}
      onChange={onPick}
      options={choices.map((choice) => ({ value: choice, label: t(`experiments.writingdoll.play.shape_${choice}`) }))}
    />
  );
}

/** The row of buttons while the board is open: cut the discs, wipe the sheet, put it away. */
function BoardActions({
  sheet,
  onCut,
  onWipe,
  onCancel,
}: {
  sheet: Strokes;
  onCut: () => void;
  onWipe: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.writingdoll.play.${key}`);
  return (
    <>
      <Button size="sm" disabled={!longEnough(sheet)} onClick={onCut}>
        {p("cut")}
      </Button>
      <IconAction icon={Eraser} label={p("wipe")} variant="secondary" disabled={sheet.length === 0} onClick={onWipe} />
      <IconAction icon={PencilOff} label={p("cancel")} variant="secondary" onClick={onCancel} />
    </>
  );
}

function WritingdollPlay({ start }: { start: WritingdollRequest }) {
  const { t } = useTranslation();
  const statusOf = useStatus();
  const { running, setRunning } = useRunning({});
  const [choice, setChoice] = useState<Choice>(start.shape);
  const [own, setOwn] = useState<Strokes | null>(null);
  const [machine, setMachine] = useState<Machine>(() => machineOf(start));
  // A reader who asked for reduced motion finds the word written.
  const [clock, setClock] = useState(() => (startsRunning() ? 0 : 1));
  // The strokes on the open board; null while it is put away.
  const [sheet, setSheet] = useState<Strokes | null>(null);
  const strokes = useMemo(
    () => (choice === "own" ? (own ?? word(start.shape)) : word(choice)),
    [choice, own, start.shape],
  );
  const done = useMemo(() => work(strokes, machine), [strokes, machine]);
  const shown = useMemo(() => figures(machine, done), [machine, done]);

  useFrameLoop(running && sheet === null, (dt) => setClock((c) => ticked(c, dt)));

  /** Another word: the board away, and the pen at its start, or, standing still, at its end. */
  const pick = (next: Choice) => {
    setChoice(next);
    setSheet(null);
    setClock(running ? 0 : 1);
  };

  // A check case's "Set it up": its word and its machine.
  useCheckSetting("writingdoll", (setting) => {
    pick(SHAPES.find((shape) => shape === setting.shape) ?? start.shape);
    setMachine({
      base_mm: settingNumber(setting, "base_mm", machine.base_mm),
      tip_mm: settingNumber(setting, "tip_mm", machine.tip_mm),
      pieces: settingNumber(setting, "pieces", machine.pieces),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.writingdoll.play.${key}`);
  const share = Math.min(1, clock);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        sheet ? (
          <BoardActions
            sheet={sheet}
            onCut={() => {
              setOwn(sheet);
              pick("own");
            }}
            onWipe={() => setSheet([])}
            onCancel={() => setSheet(null)}
          />
        ) : (
          <>
            <RunPauseButton running={running} onRunningChange={setRunning} />
            <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
            <IconAction icon={Pencil} label={p("draw")} variant="secondary" onClick={() => setSheet([])} />
          </>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <WordChoice value={choice} own={own !== null} onPick={pick} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {sheet ? (
              <WritingBoard strokes={sheet} onStroke={(stroke) => setSheet((now) => [...(now ?? []), stroke])} />
            ) : (
              <SceneView work={done} machine={machine} share={share} />
            )}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <RiseChart work={done} machine={machine} share={share} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.writingdoll.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WritingdollControls
            machine={machine}
            onMachine={setMachine}
            status={sheet ? p("status.draw") : statusOf(shown)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
