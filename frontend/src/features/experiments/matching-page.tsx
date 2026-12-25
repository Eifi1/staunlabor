import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import type { MatchingRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/matching";
import { ExhibitFrame } from "./exhibit-frame";
import { MatchingColumn } from "./matching-column";
import { PeopleView, PlacingsView } from "./matching-people";
import { MatchingComputed, MatchingModel, MatchingTrick } from "./matching-sections";
import {
  emptied,
  halfOn,
  isDone,
  placingNow,
  preferred,
  redrawn,
  roundOn,
  setupFrom,
  startOf,
  tapped,
  type Setup,
} from "./matching-state";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { NOBODY, SIDES, type Side } from "./simulate/matching";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds a half of a round stands: the questions, or the answers. */
const HALF_S = 1.3;
/** How long the overview shows the end. */
const PREVIEW_REST_S = 3;

/**
 * Who goes with whom (`experiments.matching`): apprentices and firms with a
 * list of wishes each, placed by hand or by the round of asking and putting off
 * that Gale and Shapley wrote down, from the browser port
 * (`simulate/matching.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function MatchingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.matching as MatchingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="matching"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.matching.at.table")}</p>
          <p>{t("experiments.matching.at.page")}</p>
          <p>{t("experiments.matching.at.history")}</p>
        </>
      }
      whatHappens={<MatchingModel />}
      computed={<MatchingComputed />}
      sweetSpot={<MatchingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MatchingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The round of asking on the page's lists, again and again, for the overview. */
export function MatchingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.matching as MatchingRequest | undefined;
  return start ? <PreviewRound start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRound({ start, paused }: { start: MatchingRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const from = useMemo(() => halfOn(startOf(start)), [start]);
  const [[setup, waited], setClock] = useState<[Setup, number]>([from, 0]);
  useFrameLoop(running, (dt) => {
    const now = waited + dt;
    const due = now >= (isDone(setup) ? PREVIEW_REST_S : HALF_S);
    setClock(due ? [halfOn(setup), 0] : [setup, now]);
  });
  return <PeopleView setup={setup} />;
}

/** Holds the state itself: kept by the page, every step of a round would set the text and its formulas anew. */
function MatchingPlay({ start }: { start: MatchingRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.matching.play.${key}`);
  const [setup, setSetup] = useState<Setup>(() => startOf(start));
  const [waited, setWaited] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const { ask, asking } = setup;
  const under = asking !== null && !isDone(setup);
  const active = running && under;
  useFrameLoop(active, (dt) => {
    if (waited + dt < HALF_S) return setWaited(waited + dt);
    setWaited(0);
    setSetup(halfOn(setup));
  });
  /** Any change by hand halts the round. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };
  useCheckSetting("matching", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });
  const run = (on: boolean) => {
    setWaited(0);
    setRunning(on);
    if (on && !under) setSetup(halfOn(setup));
  };
  const empty = !asking && placingNow(setup).every((firm) => firm === NOBODY);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={active} onRunningChange={run} started={under} labels={{ start: p("run") }} />
          <RestartButton labels={{ restart: p("clear") }} disabled={empty} onClick={() => change(emptied(setup))} />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("redraw")}
            onClick={() => change(redrawn(setup, setup.seed + 1))}
          />
          <Button variant="secondary" size="sm" onClick={() => change(roundOn(setup))}>
            {p("round")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("ask")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={ask}
            onChange={(side: Side) => change({ ...emptied(setup), ask: side })}
            options={SIDES.map((side) => ({ value: side, label: p(`sides.${side}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PeopleView setup={setup} onTap={(side, who) => change(tapped(setup, side, who))} />
            <figcaption className="text-center text-caption text-muted">{p("people_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <PlacingsView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("placings_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MatchingColumn
            setup={setup}
            onSize={(n) => change(redrawn(setup, setup.seed, n))}
            onPrefer={(someone, other) => change(preferred(setup, someone, other))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
