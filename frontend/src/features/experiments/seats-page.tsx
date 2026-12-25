import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { SeatsRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/seats";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SeatsColumn } from "./seats-column";
import { HouseView, SizesView } from "./seats-house";
import { SeatsComputed, SeatsModel, SeatsTrick } from "./seats-sections";
import { nextLoss, setupFrom, withSeats, withVotes, type Setup } from "./seats-state";
import { METHODS, MOST_SEATS, sizes, type Method } from "./simulate/seats";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The overview's council grows by a seat at a time, the 21st, which costs a list one, among them. */
const PREVIEW = { from: 15, to: 34, seconds: 0.8 } as const;

/**
 * There are no half seats (`experiments.seats`): the votes of four invented lists
 * shared out as the seats of a council by three rules, from the browser port
 * (`simulate/seats.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function SeatsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seats as SeatsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="seats"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.seats.at.share")}</p>
          <p>{t("experiments.seats.at.page")}</p>
          <p>{t("experiments.seats.at.history")}</p>
        </>
      }
      whatHappens={<SeatsModel />}
      computed={<SeatsComputed />}
      sweetSpot={<SeatsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SeatsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The council growing seat by seat, for the overview. */
export function SeatsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seats as SeatsRequest | undefined;
  return start ? <PreviewHouse start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewHouse({ start, paused }: { start: SeatsRequest } & Pick<PreviewProps, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime(time + dt));
  const all = useMemo(() => sizes(start.method, start.votes), [start]);
  const seats = PREVIEW.from + (Math.floor(time / PREVIEW.seconds) % (PREVIEW.to - PREVIEW.from + 1));
  return <HouseView size={all[seats - 1]} seats={seats} />;
}

/** Holds the state itself: kept by the page, every move of a slider would set the text and its formulas anew. */
function SeatsPlay({ start }: { start: SeatsRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.seats.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const { votes, seats, method } = setup;
  const all = useMemo(() => sizes(method, votes), [method, votes]);
  useCheckSetting("seats", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });
  const loss = nextLoss(all, seats);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={seats >= MOST_SEATS} onClick={() => setSetup(withSeats(setup, seats + 1))}>
            {p("more")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={loss === null}
            onClick={() => loss && setSetup(withSeats(setup, loss))}
          >
            {p("next_loss")}
          </Button>
          <RestartButton disabled={setup === start} onClick={() => setSetup(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("method")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={method}
            onChange={(next: Method) => setSetup({ ...setup, method: next })}
            options={METHODS.map((key) => ({ value: key, label: t(`experiments.seats.methods.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <HouseView size={all[seats - 1]} seats={seats} />
            <figcaption className="text-center text-caption text-muted">{p("house_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SizesView all={all} seats={seats} />
            <figcaption className="text-center text-caption text-muted">{p("sizes_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SeatsColumn
            setup={setup}
            all={all}
            onSeats={(next) => setSetup(withSeats(setup, next))}
            onVotes={(list, next) => setSetup(withVotes(setup, list, next))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
