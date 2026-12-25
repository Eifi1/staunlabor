import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { HalvingRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/halving";
import { ExhibitFrame } from "./exhibit-frame";
import { HalvingColumn } from "./halving-column";
import { HalvingComputed, HalvingModel, HalvingTrick } from "./halving-sections";
import { begun, cutOf, halved, questioned, setupFrom, undone, WHO, type Setup, type Who } from "./halving-state";
import { LineView, StairsView } from "./halving-views";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The overview's search: seconds a question, how long the number found stands, and how
 *  far apart the numbers of two searches lie, as a share of all. */
const PREVIEW = { step: 0.7, rest: 2.5, apart: 0.618 };

/**
 * A million in twenty questions (`experiments.halving`): the reader thinks of a
 * number and the page asks, or the reader asks and the page answers, for a number
 * of its own or for whatever leaves the most, from the browser port
 * (`simulate/halving.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function HalvingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.halving as HalvingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="halving"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.halving.at.number")}</p>
          <p>{t("experiments.halving.at.page")}</p>
          <p>{t("experiments.halving.at.history")}</p>
        </>
      }
      whatHappens={<HalvingModel />}
      computed={<HalvingComputed />}
      sweetSpot={<HalvingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HalvingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One search after another for the overview, each for a number of its own. */
export function HalvingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.halving as HalvingRequest | undefined;
  return start ? <PreviewLine start={start} paused={paused} /> : <PreviewPending />;
}

/** The search number `k` of the overview, at its start. */
function searchFor(start: HalvingRequest, k: number): Setup {
  const secret = 1 + Math.floor(((k * PREVIEW.apart) % 1) * start.numbers);
  return { ...halved(begun({ ...start, who: "page" })), secret };
}

function PreviewLine({ start, paused }: { start: HalvingRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [{ setup, search, waited }, setClock] = useState(() => ({ setup: searchFor(start, 1), search: 1, waited: 0 }));
  useFrameLoop(running, (dt) => {
    const found = cutOf(setup) === null;
    if (waited + dt < (found ? PREVIEW.rest : PREVIEW.step)) setClock({ setup, search, waited: waited + dt });
    else if (found) setClock({ setup: searchFor(start, search + 1), search: search + 1, waited: 0 });
    else setClock({ setup: questioned(setup), search, waited: 0 });
  });
  return <LineView numbers={setup.numbers} asked={setup.asked} cut={cutOf(setup)} />;
}

/** The row of buttons: the reader's yes or no, or the reader's own question. */
function Moves({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.halving.play.${key}`);
  const over = cutOf(setup) === null;
  const button = (key: string, next: () => Setup, disabled = over, plain = false) => (
    <Button size="sm" variant={plain ? "secondary" : "default"} disabled={disabled} onClick={() => onSetup(next())}>
      {p(key)}
    </Button>
  );
  return (
    <>
      {setup.who === "reader" ? (
        <>
          {button("yes", () => questioned(setup, true))}
          {button("no", () => questioned(setup, false))}
          {button("undo", () => undone(setup), setup.asked.length === 0, true)}
        </>
      ) : (
        <>
          {button("ask", () => questioned(setup))}
          {button("half", () => halved(setup), over, true)}
        </>
      )}
      <RestartButton
        labels={{ restart: p("restart") }}
        disabled={setup.asked.length === 0}
        onClick={() => onSetup(begun(setup))}
      />
    </>
  );
}

/** Holds the state itself: kept by the page, every answer would set the text and its formulas anew. */
function HalvingPlay({ start }: { start: HalvingRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.halving.play.${key}`);
  const [setup, setSetup] = useState<Setup>(() => begun({ ...start, who: "reader" }));
  useCheckSetting("halving", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });
  const { numbers, asked, who } = setup;
  return (
    <WidgetCard title={p("title")} hint={p("hint")} actions={<Moves setup={setup} onSetup={setSetup} />}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("who")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={who}
            onChange={(next: Who) => setSetup(begun({ ...setup, who: next }))}
            options={WHO.map((key) => ({ value: key, label: p(`whos.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <LineView numbers={numbers} asked={asked} cut={cutOf(setup)} />
            <figcaption className="text-center text-caption text-muted">{p("line_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <StairsView numbers={numbers} asked={asked} />
            <figcaption className="text-center text-caption text-muted">{p("stairs_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HalvingColumn setup={setup} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
