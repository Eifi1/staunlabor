import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, PencilOff } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EpicyclesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { EpicyclesComputed, EpicyclesModel, EpicyclesTrick } from "./epicycles-sections";
import { digitsOf, DrawingBoard, MissChart, percent, SceneView } from "./epicycles-views";
import { CHECKS } from "./checks/epicycles";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  corners,
  drawing,
  figures,
  MOST_CIRCLES,
  SHAPES,
  type EpicycleFigures,
  type Point,
  type Shape,
} from "./simulate/epicycles";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One of the page's lines, or the reader's own. */
type Choice = Shape | "own";

/** One round of the pen, s, and where the preview starts in it: past half, most of the square drawn. */
const ROUND_S = 12;
const PREVIEW_FROM = 0.58;

const whole = (v: number) => Math.min(MOST_CIRCLES, Math.max(1, Math.round(v)));

/**
 * Circles riding on circles (`experiments.epicycles`): a line, one of four or the reader's own, taken apart into
 * circles that draw it again, as many of them as the reader allows, from the browser port (`simulate/epicycles.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults, and the reader's line never
 * leaves the page.
 */
export function EpicyclesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.epicycles as EpicyclesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="epicycles"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.epicycles.at.machine")}</p>
          <p>{t("experiments.epicycles.at.page")}</p>
        </>
      }
      whatHappens={<EpicyclesModel />}
      computed={<EpicyclesComputed />}
      sweetSpot={<EpicyclesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EpicyclesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The start's circles drawing the square, round after round, for the overview. */
export function EpicyclesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.epicycles as EpicyclesRequest | undefined;
  return start ? <PreviewPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, preview = false, paused = false }: { start: EpicyclesRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [rounds, setRounds] = useState(PREVIEW_FROM);
  const line = useMemo(() => corners(start.shape), [start.shape]);
  const taken = useMemo(() => drawing(line), [line]);
  useFrameLoop(running, (dt) => setRounds((r) => r + dt / ROUND_S));
  // Each round draws anew: past the first, the scene would keep the whole line.
  return <SceneView line={line} drawing={taken} count={start.circles} rounds={rounds % 1} />;
}

/** What the reader is told: how far off the pen is at most, and what the percentage is of. */
function useStatus(): (count: number, shown: EpicycleFigures) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  return (count, shown) => {
    const far = percent(shown.furthest, locale);
    const n = formatNumber(count, 0, locale);
    const off = t(`experiments.epicycles.play.status.${count === 1 ? "one" : "many"}`, { n, far });
    return `${off} ${t("experiments.epicycles.play.status.scale")}`;
  };
}

function EpicyclesTiles({ shown }: { shown: EpicycleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.epicycles.play.${key}`);
  const share = (key: string, value: number) => ({
    key,
    label: p(key),
    value: 100 * value,
    digits: digitsOf(100 * value),
    unit: "%",
  });
  return (
    <Figures
      tiles={[
        share("furthest", shown.furthest),
        share("typical", shown.typical),
        {
          key: "needed",
          label: p("needed"),
          value: shown.needed,
          digits: 0,
          note: shown.needed === null ? p("needed_none") : undefined,
        },
        share("first", shown.first_radius),
        share("last", shown.last_radius),
        {
          key: "turns",
          label: p("turns"),
          value: Math.abs(shown.last_turns),
          digits: 0,
          note: p(shown.last_turns > 0 ? "with" : "against"),
        },
      ]}
    />
  );
}

/** Which line, above the views; the reader's own once there is one. */
function LineChoice({ value, own, onPick }: { value: Choice; own: boolean; onPick: (next: Choice) => void }) {
  const { t } = useTranslation();
  const choices: Choice[] = own ? [...SHAPES, "own"] : [...SHAPES];
  return (
    <ToggleGroup
      label={t("experiments.epicycles.play.line")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={value}
      onChange={onPick}
      options={choices.map((choice) => ({ value: choice, label: t(`experiments.epicycles.play.shape_${choice}`) }))}
    />
  );
}

function EpicyclesPlay({ start }: { start: EpicyclesRequest }) {
  const { t } = useTranslation();
  const statusOf = useStatus();
  const { running, setRunning } = useRunning({});
  const [choice, setChoice] = useState<Choice>(start.shape);
  const [own, setOwn] = useState<readonly Point[] | null>(null);
  const [count, setCount] = useState(start.circles);
  const [rounds, setRounds] = useState(0);
  const [board, setBoard] = useState(false);
  const line = useMemo(
    () => (choice === "own" ? (own ?? corners(start.shape)) : corners(choice)),
    [choice, own, start.shape],
  );
  const taken = useMemo(() => drawing(line), [line]);
  const square = useMemo(() => drawing(corners("square")), []);
  const shown = figures(taken, count);

  useFrameLoop(running && !board, (dt) => setRounds((r) => r + dt / ROUND_S));

  /** Another line: the board away, and the pen at its start. */
  const pick = (next: Choice) => {
    setChoice(next);
    setBoard(false);
    setRounds(0);
  };

  // A check case's "Set it up": its line and its number of circles.
  useCheckSetting("epicycles", (setting) => {
    pick(SHAPES.find((shape) => shape === setting.shape) ?? "square");
    setCount(whole(settingNumber(setting, "circles", count)));
    return true;
  });

  const p = (key: string) => t(`experiments.epicycles.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setRounds(0)} onRunningChange={setRunning} />
          <IconAction
            icon={board ? PencilOff : Pencil}
            label={p(board ? "cancel" : "draw")}
            variant="secondary"
            onClick={() => setBoard(!board)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <LineChoice value={choice} own={own !== null} onPick={pick} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {board ? (
              <DrawingBoard
                onLine={(drawn) => {
                  setOwn(drawn);
                  pick("own");
                }}
              />
            ) : (
              <SceneView line={line} drawing={taken} count={count} rounds={rounds} />
            )}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <MissChart drawing={taken} square={choice === "square" ? null : square} count={count} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.epicycles.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {board ? p("status.draw") : statusOf(count, shown)}
          </p>
          <SliderField
            label={p("circles")}
            unit=""
            value={count}
            min={1}
            max={MOST_CIRCLES}
            step={1}
            digits={0}
            log
            marks={shown.needed === null ? undefined : [shown.needed]}
            hint={p("circles_hint")}
            onChange={(v) => setCount(whole(v))}
          />
          <EpicyclesTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
