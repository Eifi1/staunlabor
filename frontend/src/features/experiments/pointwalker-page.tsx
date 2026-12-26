import { useMemo, useState } from "react";
import { Dices } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PointwalkerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pointwalker";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PointwalkerComputed, PointwalkerModel, PointwalkerTrick } from "./pointwalker-sections";
import { LeftChart, linesOf, WalkerView } from "./pointwalker-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHOICES,
  CYCLE_S,
  figures,
  MOST_SEEDS,
  pairsLeft,
  type Dots,
  type PointwalkerFigures,
  type Show,
} from "./simulate/pointwalker";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const CHOICE_NAMES = Object.keys(CHOICES) as Dots[];

const clampCycle = (v: number) => Math.min(CYCLE_S[1], Math.max(CYCLE_S[0], v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.pointwalker.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Eleven dots, one person (`experiments.pointwalker`): a walker of whom only the joints are seen, from the browser port
 * (`simulate/pointwalker.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PointwalkerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pointwalker as PointwalkerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="pointwalker"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pointwalker.at.dark")}</p>
          <p>{t("experiments.pointwalker.at.guess")}</p>
        </>
      }
      whatHappens={<PointwalkerModel />}
      computed={<PointwalkerComputed />}
      sweetSpot={<PointwalkerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PointwalkerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The walker with the lines between the joints, for the overview: a still picture of dots alone would show nobody. */
export function PointwalkerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pointwalker as PointwalkerRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Show } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  return <WalkerView show={start} seconds={seconds} lines />;
}

/** What a check case asks for, over the reader's. */
function showFrom(was: Show, setting: CheckSetting): Show {
  const on = (key: "upside_down" | "scattered") => settingNumber(setting, key, was[key] ? 1 : 0) === 1;
  return {
    dots: CHOICE_NAMES.find((name) => name === setting.dots) ?? was.dots,
    upside_down: on("upside_down"),
    scattered: on("scattered"),
    seed: settingNumber(setting, "seed", was.seed),
    cycle_s: settingNumber(setting, "cycle_s", was.cycle_s),
  };
}

/** How the dots are shown: on their heads, scattered, joined up, and how fast they walk. */
function PointwalkerControls({
  show,
  lines,
  onChange,
  onLines,
}: {
  show: Show;
  lines: boolean;
  onChange: (change: Partial<Show>) => void;
  onLines: (on: boolean) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-1">
        <Switch
          label={p("upside_down")}
          checked={show.upside_down}
          onCheckedChange={(on: boolean) => onChange({ upside_down: on })}
        />
        <Switch
          label={p("scattered")}
          description={p("scattered_hint")}
          checked={show.scattered}
          onCheckedChange={(on: boolean) => onChange({ scattered: on })}
        />
        <Switch
          label={p("lines")}
          description={p("lines_hint")}
          checked={lines && linesOf(show.dots).length > 0}
          disabled={linesOf(show.dots).length === 0}
          onCheckedChange={onLines}
        />
      </div>
      <SliderField
        label={p("cycle")}
        unit="s"
        value={show.cycle_s}
        min={CYCLE_S[0]}
        max={CYCLE_S[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("cycle_hint")}
        onChange={(v) => onChange({ cycle_s: clampCycle(v) })}
      />
    </>
  );
}

function PointwalkerTiles({ shown }: { shown: PointwalkerFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "dots", label: p("dots_tile"), value: shown.dots, digits: 0 },
        { key: "pairs", label: p("pairs_tile"), value: shown.pairs, digits: 0 },
        { key: "look", label: p("look_tile"), value: shown.after_look, digits: 0 },
        { key: "cycle", label: p("cycle_tile"), value: shown.after_cycle, digits: 0 },
      ]}
    />
  );
}

function PointwalkerPlay({ start }: { start: Show }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The dots stand still at first: that is half of what the page shows.
  const { running, setRunning } = useRunning({ initially: false });
  const [show, setShow] = useState<Show>(start);
  const [lines, setLines] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const left = useMemo(() => pairsLeft(show), [show]);
  const shown = useMemo(() => figures(show, left), [show, left]);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));

  /** A new pace keeps the walker where he is in his step. */
  const change = (next: Partial<Show>) => {
    if (next.cycle_s) setSeconds((seconds * next.cycle_s) / show.cycle_s);
    setShow({ ...show, ...next });
  };

  // A check case's "Set it up": its dots from the start, and off they walk.
  useCheckSetting("pointwalker", (setting) => {
    setShow(showFrom(show, setting));
    setSeconds(0);
    setRunning(startsRunning());
    return true;
  });

  const still = !running && seconds === 0;
  // The start is the moment at which arms and legs pass: only eight of the eleven dots are seen then.
  const covered = still && !show.scattered && show.dots !== "ankles";
  const pairs = n(shown.pairs, 0);
  const says = [
    still ? p("status.still", { all: pairs, pairs }) : p("status.moving", { kept: n(shown.after_cycle, 0), pairs }),
    ...(covered ? [p("status.covered")] : []),
    ...(still || shown.turn === 0 ? [] : [p(shown.turn > 0 ? "status.clockwise" : "status.counter")]),
  ].join(" ");
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Dices}
            label={p("again")}
            variant="secondary"
            disabled={!show.scattered}
            onClick={() => change({ seed: (show.seed % MOST_SEEDS) + 1 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("which")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={show.dots}
            onChange={(v: string) => {
              const next = CHOICE_NAMES.find((name) => name === v);
              if (next) change({ dots: next });
            }}
            options={CHOICE_NAMES.map((name) => ({ value: name as string, label: p(`choices.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WalkerView show={show} seconds={seconds} lines={lines} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LeftChart left={left} shown={shown} cycle_s={show.cycle_s} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pointwalker.left.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <PointwalkerControls show={show} lines={lines} onChange={change} onLines={setLines} />
          <PointwalkerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
