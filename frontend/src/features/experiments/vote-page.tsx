import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VoteRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vote";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BATCH,
  cyclesDrawn,
  cycleShare,
  figures,
  LIMIT,
  MOST_BALLOTS,
  MOST_ELECTIONS,
  MOST_VOTERS,
  ORDERS,
  type Setup,
  type VoteFigures,
} from "./simulate/vote";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VoteComputed, VoteModel, VoteTrick } from "./vote-sections";
import { BallotsView, CirclesChart, CountsView, useNames } from "./vote-views";

/** A check case's names for the six orders. */
const KEYS = ["abc", "acb", "bac", "bca", "cab", "cba"] as const;
/** A third each of three orders that go round, and Condorcet's own example of 1785. */
const CIRCLE = [7, 0, 0, 7, 7, 0];
const YEAR_1785 = [30, 1, 29, 10, 10, 1];
/** So many batches of elections at once: a thousand elections. */
const MORE = 1000 / BATCH;
/** The preview: a panel after the other, all four at its start, seconds. */
const PREVIEW = { panel_s: 1.2, round_s: 12, start_s: 3.6 } as const;

/**
 * Three counts, three winners (`experiments.vote`): 21 invented ballots with three destinations in
 * order, counted by most votes, by a run-off and by points, and each destination against each other
 * one; then elections by lot, to see how often the duels go round in a circle. From the browser port
 * (`simulate/vote.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function VotePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.vote as VoteRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="vote"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vote.at.ballots")}</p>
          <p>{t("experiments.vote.at.do")}</p>
        </>
      }
      whatHappens={<VoteModel />}
      computed={<VoteComputed />}
      sweetSpot={start && <VoteTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VotePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The counts coming up one after the other, for the overview. */
export function VotePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vote as VoteRequest | undefined;
  return start ? <PreviewCounts start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewCounts({ start, paused }: { start: Setup } & Pick<PreviewProps, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start_s);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.round_s));
  const shown = useMemo(() => figures(start), [start]);
  return <CountsView shown={shown} count={Math.min(4, 1 + Math.floor(clock / PREVIEW.panel_s))} />;
}

/** Holds both cards' state: a check case sets either the ballots or the elections by lot. */
function VotePlay({ start }: { start: Setup }) {
  const [setup, setSetup] = useState<Setup>(start);
  const [batches, setBatches] = useState(MORE);
  const setVoters = (voters: number) => {
    setSetup({ ...setup, voters });
    setBatches(MORE);
  };
  useCheckSetting("vote", (setting) => {
    setSetup({
      votes: KEYS.map((key, k) => settingNumber(setting, key, setup.votes[k])),
      voters: settingNumber(setting, "voters", setup.voters),
    });
    setBatches(MORE);
    return true;
  });
  return (
    <>
      <CountCard setup={setup} start={start} onVotes={(votes) => setSetup({ ...setup, votes })} />
      <LotsCard voters={setup.voters} batches={batches} onVoters={setVoters} onBatches={setBatches} />
    </>
  );
}

/** The counts' outcome in words: how many winners, and what the duels say. */
function useStatus(f: VoteFigures): string {
  const { t } = useTranslation();
  const names = useNames();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.vote.play.status.${key}`, values);
  const winners = [f.by_most, f.by_runoff, f.by_points];
  const different = new Set(winners).size;
  const counts = winners.includes(null)
    ? s("tied")
    : different === 1
      ? s("one", { name: names[winners[0] ?? 0] })
      : s(different === 2 ? "two" : "three");
  const [a, b, c] = f.circle === 1 ? names : [...names].reverse();
  const duels =
    f.champion !== null
      ? s("champion", { name: names[f.champion] })
      : f.circle === 0
        ? s("nobody")
        : s("circle", { a, b, c });
  return `${counts} ${duels}`;
}

/** `votes` with `n` ballots of one order; the last ballot of all stays in the box. */
function withOrder(votes: readonly number[], order: number, n: number): number[] {
  const next = votes.map((v, k) => (k === order ? Math.min(MOST_BALLOTS, Math.max(0, Math.round(n))) : v));
  if (!next.some((v) => v > 0)) next[order] = 1;
  return next;
}

/** The ballots, the three counts and the duels. */
function CountCard({ setup, start, onVotes }: { setup: Setup; start: Setup; onVotes: (votes: number[]) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vote.play.${key}`);
  const names = useNames();
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onVotes(CIRCLE)}>
            {p("circle")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onVotes(YEAR_1785)}>
            {p("year")}
          </Button>
          <RestartButton disabled={setup.votes === start.votes} onClick={() => onVotes(start.votes)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <CountsView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("counts_caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <BallotsView votes={setup.votes} />
            <figcaption className="text-center text-caption text-muted">{p("ballots_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {ORDERS.map((order, k) => (
            <SliderField
              key={k}
              label={order.map((choice) => names[choice]).join(" – ")}
              unit=""
              value={setup.votes[k]}
              min={0}
              max={MOST_BALLOTS}
              step={1}
              digits={0}
              onChange={(n) => onVotes(withOrder(setup.votes, k, n))}
            />
          ))}
          <Figures
            tiles={[
              { key: "ballots", label: p("ballots_tile"), value: shown.ballots, digits: 0 },
              {
                key: "turns",
                label: p("turns_tile"),
                value: shown.turns_at,
                digits: 2,
                note: p(shown.turns_at === null ? "turns_never" : "turns_note"),
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

interface LotsProps {
  voters: number;
  batches: number;
  onVoters: (voters: number) => void;
  onBatches: (batches: number) => void;
}

/** Elections whose voters draw their order by lot: how many of them go round in a circle. */
function LotsCard({ voters, batches, onVoters, onBatches }: LotsProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.vote.lots.${key}`, values);
  const expected = useMemo(() => cycleShare(voters), [voters]);
  const rows = useMemo(() => {
    const all: { elections: number; circles: number; share: number }[] = [];
    let circles = 0;
    for (let k = 0; k < batches; k++) {
      circles += cyclesDrawn(voters, k);
      const elections = (k + 1) * BATCH;
      all.push({ elections, circles, share: (100 * circles) / elections });
    }
    return all;
  }, [voters, batches]);
  const { circles, elections, share } = rows[rows.length - 1];
  const said = {
    circles: formatNumber(circles, 0, locale),
    elections: formatNumber(elections, 0, locale),
    share: formatNumber(share, 1, locale),
    expected: formatNumber(100 * expected, 1, locale),
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={elections >= MOST_ELECTIONS} onClick={() => onBatches(batches + MORE)}>
            {p("more")}
          </Button>
          <RestartButton disabled={batches === MORE} onClick={() => onBatches(MORE)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1" data-no-dock>
            <CirclesChart rows={rows} expected={100 * expected} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p("status", said)}
          </p>
          <SliderField
            label={p("voters")}
            unit=""
            value={voters}
            min={3}
            max={MOST_VOTERS}
            step={2}
            digits={0}
            hint={p("voters_hint")}
            onChange={(n) => onVoters(Math.min(MOST_VOTERS, Math.max(3, 2 * Math.floor(n / 2) + 1)))}
          />
          <Figures
            tiles={[
              { key: "drawn", label: p("drawn_tile"), value: share, digits: 1, unit: "%" },
              { key: "expected", label: p("expected_tile"), value: 100 * expected, digits: 2, unit: "%" },
              { key: "limit", label: p("limit_tile"), value: 100 * LIMIT, digits: 2, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
