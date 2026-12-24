import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Undo2 } from "lucide-react";
import { ToggleGroup, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import type { BridgesRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BridgesColumn } from "./bridges-column";
import { BridgesView } from "./bridges-map";
import { BridgesComputed, BridgesModel, BridgesTrick } from "./bridges-sections";
import {
  advanced,
  canWalk,
  fromTheStart,
  isTown,
  opened,
  planned,
  setupFrom,
  steppedBack,
  tappedBridge,
  tappedPlace,
  type Setup,
} from "./bridges-state";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bridges";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { NETS, type NetName } from "./simulate/bridges";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's walk takes a bridge in so many seconds, and the town turns into its net in so many. */
const BEAT_S = 0.7;
const TURN_S = 0.9;
/** The overview's walk through Königsberg: six bridges, and the Honigbrücke is left over; then a rest. */
const PREVIEW_WALK = [0, 1, 5, 6, 2, 3] as const;
const PREVIEW_HOLD = 4;

/**
 * Seven bridges, one walk (`experiments.bridges`): a town or a net the reader
 * walks through, every bridge just once, builds and pulls down bridges in, or
 * has walked by the page, from the browser port (`simulate/bridges.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BridgesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bridges as BridgesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bridges"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bridges.at.town")}</p>
          <p>{t("experiments.bridges.at.page")}</p>
          <p>{t("experiments.bridges.at.history")}</p>
        </>
      }
      whatHappens={<BridgesModel />}
      computed={<BridgesComputed />}
      sweetSpot={<BridgesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BridgesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A walk that gets over six of the seven, again and again, for the overview. */
export function BridgesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bridges as BridgesRequest | undefined;
  return start ? <PreviewWalk start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewWalk({ start, paused }: { start: BridgesRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const first = useMemo(() => ({ ...opened(start.net), start: 0, plan: PREVIEW_WALK }), [start]);
  const steps = Math.floor(clock / BEAT_S) % (PREVIEW_WALK.length + PREVIEW_HOLD);
  return <BridgesView setup={advanced(first, steps)} net={0} />;
}

/** Holds the state itself: kept by the page, every step would set the text and its formulas anew. */
function BridgesPlay({ start }: { start: BridgesRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bridges.play.${key}`);
  const [setup, setSetup] = useState<Setup>(() => opened(start.net));
  const [waited, setWaited] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const active = running && setup.plan.length > 0;
  useFrameLoop(active, (dt) => {
    const steps = Math.floor((waited + dt) / BEAT_S);
    setWaited(waited + dt - steps * BEAT_S);
    if (steps) setSetup(advanced(setup, steps));
  });
  const [asNet, setAsNet] = useState(false);
  const [turn, setTurn] = useState(0);
  useFrameLoop(turn !== Number(asNet), (dt) => {
    const step = prefersReducedMotion(false) ? 1 : dt / TURN_S;
    setTurn(asNet ? Math.min(1, turn + step) : Math.max(0, turn - step));
  });
  /** Any change by hand halts the page's walk. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };
  useCheckSetting("bridges", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });
  const run = (on: boolean) => {
    setRunning(on);
    if (!on || setup.plan.length) return;
    // The first bridge at once.
    setWaited(0);
    setSetup(advanced(planned(setup), 1));
  };
  const begun = setup.start !== null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={active}
            onRunningChange={run}
            started={setup.plan.length > 0}
            disabled={!canWalk(setup)}
            labels={{ start: p("walk") }}
          />
          <RestartButton
            labels={{ restart: p("again") }}
            disabled={!begun}
            onClick={() => change(fromTheStart(setup))}
          />
          <IconAction
            icon={Undo2}
            variant="secondary"
            label={p("back")}
            disabled={!begun}
            onClick={() => change(steppedBack(setup))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("net")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.net}
            onChange={(net: NetName) => change(opened(net))}
            options={NETS.map((net) => ({ value: net, label: p(`nets.${net}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BridgesView
              setup={setup}
              // Smooth at both ends of the turn.
              net={isTown(setup.net) ? turn * turn * (3 - 2 * turn) : 1}
              onPlace={(place) => change(tappedPlace(setup, place))}
              onBridge={(site) => change(tappedBridge(setup, site))}
            />
            <figcaption className="text-center text-caption text-muted">
              {p(`captions.${setup.net}`)} {p("legend")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BridgesColumn
            setup={setup}
            asNet={asNet}
            onAsNet={setAsNet}
            onTap={(tap) => change({ ...setup, plan: [], from: null, note: null, tap })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
