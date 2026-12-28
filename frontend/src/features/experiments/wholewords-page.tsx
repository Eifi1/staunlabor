import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WholewordsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wholewords";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CYCLES,
  FEEDBACK,
  MASK_AT,
  PLACE,
  RIGHT,
  SHOWN,
  WRONG,
  best,
  course,
  type Setup,
  type Shown,
} from "./simulate/wholewords";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WholewordsRun } from "./wholewords-run";
import { WholewordsComputed, WholewordsModel, WholewordsTrick } from "./wholewords-sections";
import { CurveView, NetView } from "./wholewords-views";

/** The page's clock: so many of the model's cycles a second. */
const CYCLES_PER_S = 8;
/** The preview: how long the wiped screen stands before the word comes again, in cycles. */
const REST = 8;

const KINDS = Object.keys(SHOWN) as Shown[];
const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The word that helps its letter (`experiments.wholewords`): four letters flash up and are masked, and one of them is asked
 * for; beside the visitor's own test McClelland and Rumelhart's model of letters and words, from the browser port
 * (`simulate/wholewords.ts`, held to the engine by `simulate.test.ts`). No route: the model's start comes with the
 * defaults; the visitor's answers stay on the page.
 */
export function WholewordsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wholewords as WholewordsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wholewords"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wholewords.at.flash")}</p>
          <p>{t("experiments.wholewords.at.private")}</p>
          <p>{t("experiments.wholewords.at.model")}</p>
        </>
      }
      whatHappens={<WholewordsModel />}
      computed={<WholewordsComputed />}
      sweetSpot={<WholewordsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WholewordsRun />
          <ModelCard start={start} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model's flash again and again, for the overview: no sudden flash there, its bars grow and fall. */
export function WholewordsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wholewords as WholewordsRequest | undefined;
  return start ? <PreviewNet setup={start} paused={paused} /> : <PreviewPending />;
}

function PreviewNet({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const moments = useMemo(() => course(setup), [setup]);
  useFrameLoop(running, (dt) => {
    const next = clock + dt * CYCLES_PER_S;
    setClock(next >= CYCLES + REST ? 0 : next);
  });
  const cycle = Math.min(CYCLES, Math.floor(clock));
  return <NetView setup={setup} cycle={cycle} moment={moments[cycle]} />;
}

const percent = (share: number) => Math.round(100 * share);

/** What the reader is told of the model at this setting. */
function useModelStatus(setup: Setup, right: number, alone: number): string {
  const { t } = useTranslation();
  const [here, there] = [percent(right), percent(alone)];
  const key = setup.kind === "alone" ? "alone" : setup.feedback === 0 ? "no_back" : here === there ? "hardly" : "helps";
  return t(`experiments.wholewords.play.status.${key}`, {
    text: SHOWN[setup.kind],
    letter: RIGHT,
    here: String(here),
    alone: String(there),
  });
}

/** What is shown, when the mask comes, and how strongly the words help their letters. */
function ModelControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wholewords.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.kind}
        onChange={(kind: Shown) => onSetup({ kind })}
        options={KINDS.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
      />
      <SliderField
        label={p("mask_at")}
        unit=""
        value={setup.mask_at}
        min={MASK_AT[0]}
        max={MASK_AT[1]}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("mask_hint")}
        onChange={(v) => onSetup({ mask_at: Math.round(clamp(v, MASK_AT)) })}
      />
      <SliderField
        label={p("feedback")}
        unit=""
        value={setup.feedback}
        min={0}
        max={FEEDBACK}
        step={0.05}
        digits={2}
        marks={[FEEDBACK]}
        hint={p("feedback_hint")}
        // The steps of a twentieth add up to 0.15000000000000002.
        onChange={(v) => onSetup({ feedback: Math.round(100 * clamp(v, [0, FEEDBACK])) / 100 })}
      />
    </>
  );
}

/** The model: the net at one moment, and its letter's activation over the cycles. */
function ModelCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wholewords.play.${key}`, values);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** The clock in cycles; `null` while it rests at the moment just before the mask. */
  const [clock, setClock] = useState<number | null>(null);
  const { mask_at } = setup;
  const moments = useMemo(() => course(setup), [setup]);
  const alone = useMemo(() => course({ kind: "alone", mask_at, feedback: 0 }), [mask_at]);
  const [here, there] = [best(moments, mask_at), best(alone, mask_at)];
  const status = useModelStatus(setup, here.right, there.right);
  const cycle = clock === null ? mask_at : Math.floor(clock);

  useFrameLoop(running, (dt) => {
    const next = Math.min(CYCLES, (clock ?? 0) + dt * CYCLES_PER_S);
    setClock(next);
    if (next >= CYCLES) setRunning(false);
  });

  const midway = clock !== null && clock > 0 && clock < CYCLES;
  const go = (on: boolean) => {
    if (on && !midway) setClock(0);
    setRunning(on);
  };
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(null);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up": the model's three settings, at rest.
  useCheckSetting("wholewords", (setting) => {
    const { kind } = setting;
    change({
      kind: typeof kind === "string" && kind in SHOWN ? (kind as Shown) : setup.kind,
      mask_at: settingNumber(setting, "mask_at", mask_at),
      feedback: settingNumber(setting, "feedback", setup.feedback),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={midway} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <NetView setup={setup} cycle={cycle} moment={moments[cycle]} />
            <figcaption className="text-center text-caption text-muted">{p("caption_net")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <CurveView setup={setup} course={moments} alone={alone} cycle={cycle} />
            <figcaption className="text-center text-caption text-muted">{p("caption_curve")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" data-testid="model-says">
            {status}
          </p>
          <ModelControls setup={setup} onSetup={change} />
          <Figures
            tiles={[
              { key: "right", label: p("right_tile"), value: 100 * here.right, digits: 0, unit: "%" },
              { key: "alone", label: p("alone_tile"), value: 100 * there.right, digits: 0, unit: "%" },
              { key: "cycle", label: p("cycle_tile"), value: cycle, digits: 0 },
              {
                key: "active",
                label: p("active_tile", { letter: RIGHT }),
                value: moments[cycle].letters[PLACE],
                digits: 2,
              },
            ]}
          />
          <p className="text-sm text-muted">{p("asked", { letter: RIGHT, other: WRONG })}</p>
        </div>
      </div>
    </WidgetCard>
  );
}
