import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FriendsfriendsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/friendsfriends";
import { ExhibitFrame } from "./exhibit-frame";
import { FriendsfriendsComputed, FriendsfriendsModel, FriendsfriendsTrick } from "./friendsfriends-sections";
import { NetView, type Scene } from "./friendsfriends-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FEWEST_LINKS,
  MOST_LINKS,
  PEOPLE,
  befriend,
  circle,
  compare,
  draws,
  friendsMean,
  lists,
  type Link,
  type Means,
  type NetName,
} from "./simulate/friendsfriends";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = FriendsfriendsRequest;

/** While it runs, people are drawn every so many seconds: one at first, later about a tenth of those already drawn. */
const STEP_S = 0.6;
const MOST_DRAWS = 1000;
/** The preview draws so many pairs in the town and begins again. */
const PREVIEW_DRAWS = 30;

const NETS = Object.keys(PEOPLE) as NetName[];
const further = (drawn: number) => Math.min(MOST_DRAWS, drawn + Math.max(1, Math.floor(drawn / 10)));
const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));
/** The draws have dice of their own, others after every restart, so that they do not repeat the town's. */
const diceOf = (seed: number, round: number) => (seed * 1000 + round + 500) >>> 0;

/** What the reader has done: the net asked for, the friendships changed in it, the two people chosen, and how many were drawn. */
interface Play {
  setup: Setup;
  changes: readonly Link[];
  person: number;
  other: number;
  drawn: number;
  round: number;
}

/** A net as it starts: the first person chosen and a second one, nothing changed, nobody drawn. */
const opened = (setup: Setup): Play => ({ setup, changes: [], person: 0, other: 1, drawn: 0, round: 0 });

/** The net of a play: its friendships, everyone's friends and the means over them. */
function useNet({ setup, changes }: Pick<Play, "setup" | "changes">) {
  return useMemo(() => {
    const links = changes.reduce((was, [a, b]) => befriend(was, a, b), circle(setup));
    const known = lists(links, PEOPLE[setup.net]);
    return { links, known, means: compare(known) };
  }, [setup, changes]);
}

/**
 * Your friends have more friends than you (`experiments.friendsfriends`): people and their friendships, everyone set beside the mean
 * of their friends; the reader makes and ends friendships and draws people and their friends. From the browser port
 * (`simulate/friendsfriends.ts`, held to the engine by `simulate.test.ts`). No route; nothing stored or sent.
 */
export function FriendsfriendsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.friendsfriends;
  return (
    <ExhibitFrame
      exhibit="friendsfriends"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.friendsfriends.at.class")}</p>
          <p>{t("experiments.friendsfriends.at.do")}</p>
        </>
      }
      whatHappens={<FriendsfriendsModel />}
      computed={<FriendsfriendsComputed />}
      sweetSpot={<FriendsfriendsTrick />}
    >
      {start ? (
        <FriendsfriendsPlay start={start} />
      ) : (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      )}
    </ExhibitFrame>
  );
}

function FriendsfriendsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.friendsfriends.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [play, setPlay] = useState(() => opened(start));
  const waited = useRef(0);
  const { setup, person, other, drawn, round } = play;
  const { links, known, means } = useNet(play);
  const pairs = useMemo(() => draws(known, diceOf(setup.seed, round), MOST_DRAWS), [known, setup.seed, round]);
  const done = drawn >= MOST_DRAWS;

  useFrameLoop(running && !done, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    const next = further(drawn);
    const [one, friend] = pairs[next - 1];
    setPlay((was) => ({ ...was, drawn: next, person: one, other: friend }));
    if (next >= MOST_DRAWS) setRunning(false);
  });

  /** A change by hand stops the run, so that no frame overwrites it. */
  const change = (some: Partial<Play>) => {
    setRunning(false);
    setPlay((was) => ({ ...was, ...some }));
  };
  const open = (some: Partial<Setup>) => {
    setRunning(false);
    setPlay((was) => opened({ ...was.setup, ...some }));
  };

  useCheckSetting("friendsfriends", ({ net }) => {
    const asked = NETS.find((name) => name === net);
    if (asked) open({ net: asked });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} started={drawn > 0} disabled={done} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => setPlay((was) => ({ ...was, drawn: 0, round: was.round + 1 }))}
            onRunningChange={setRunning}
          />
          <IconAction
            icon={Dices}
            label={p("dice")}
            disabled={setup.net !== "town"}
            onClick={() => open({ seed: (setup.seed + 1) >>> 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <NetView
              scene={{ net: setup.net, links, known, person, other }}
              onPick={(next) => change(next === person ? {} : { person: next, other: person })}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Status own={known[person].length} theirs={friendsMean(known, person)} means={means} />
        </div>
        <div className={SIDE.column}>
          <NetControls setup={setup} onOpen={open} />
          {/* A run would overwrite a number being typed. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <PairControls play={play} links={links} onChange={change} />
          </div>
          <MeanTiles means={means} />
          <Drawn drawn={pairs.slice(0, drawn)} friends={known} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The line under the drawing: the chosen person beside their friends, then how many have fewer friends than theirs. */
function Status({ own, theirs, means }: { own: number; theirs: number; means: Means }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.friendsfriends.status.${key}`, values);
  const { fewer, more, same, alone, spread } = means;
  const people = String(fewer + more + same);
  const crowd =
    spread === 0
      ? s("equal")
      : s("crowd", { people, fewer: String(fewer), more: String(more), same: String(same) }) +
        (more > fewer ? ` ${s("exception")}` : "");
  const lines = [
    own > 0 ? s("chosen", { own: String(own), theirs: formatNumber(theirs, 1, locale) }) : s("nobody"),
    crowd,
    ...(alone > 0 ? [s("alone", { alone: String(alone) })] : []),
  ];
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {lines.join(" ")}
    </p>
  );
}

/** Which net, and for the town how its friendships fall. */
function NetControls({ setup, onOpen }: { setup: Setup; onOpen: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.friendsfriends.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("net")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.net}
        onChange={(v: string) => onOpen({ net: NETS.find((name) => name === v) ?? setup.net })}
        options={NETS.map((name) => ({ value: name, label: t(`experiments.friendsfriends.nets.${name}`) }))}
      />
      {setup.net === "town" && (
        <>
          <SliderField
            label={p("uneven")}
            unit="%"
            value={Math.round(100 * setup.uneven)}
            min={0}
            max={100}
            step={5}
            digits={0}
            hint={p("uneven_hint")}
            onChange={(v) => onOpen({ uneven: whole(v, 0, 100) / 100 })}
          />
          <SliderField
            label={p("links")}
            unit=""
            value={setup.links}
            min={FEWEST_LINKS}
            max={MOST_LINKS}
            step={1}
            digits={0}
            onChange={(v) => onOpen({ links: whole(v, FEWEST_LINKS, MOST_LINKS) })}
          />
        </>
      )}
    </>
  );
}

/** The two people chosen, and the friendship between them made or ended. */
function PairControls({
  play: { setup, changes, person, other },
  links,
  onChange,
}: {
  play: Play;
  links: readonly Link[];
  onChange: (some: Partial<Play>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.friendsfriends.play.${key}`);
  const people = PEOPLE[setup.net];
  const friends = links.some(([a, b]) => (a === person && b === other) || (a === other && b === person));
  const rewire = (next: readonly Link[]) => onChange({ changes: next, drawn: 0 });
  const chooser = (key: "person" | "other", value: number) => (
    <SliderField
      label={p(key)}
      unit=""
      value={value + 1}
      min={1}
      max={people}
      step={1}
      digits={0}
      onChange={(v) => onChange({ [key]: whole(v, 1, people) - 1 })}
    />
  );
  return (
    <>
      {chooser("person", person)}
      {chooser("other", other)}
      <div className="flex flex-wrap gap-2">
        {/* The last friendship stays: without one there is nothing to compare. */}
        <Button
          size="sm"
          disabled={person === other || (friends && links.length === 1)}
          onClick={() => rewire([...changes, [person, other]])}
        >
          {p(friends ? "end" : "make")}
        </Button>
        <Button size="sm" variant="secondary" disabled={changes.length === 0} onClick={() => rewire([])}>
          {p("undo")}
        </Button>
      </div>
    </>
  );
}

/** The three means of the net. */
function MeanTiles({ means }: { means: Means }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.friendsfriends.figures.${key}`);
  return (
    <Figures
      title={f("title")}
      tiles={[
        { key: "mean", label: f("mean"), value: means.mean, digits: 2 },
        { key: "listed", label: f("listed"), value: means.listed, digits: 2 },
        { key: "each", label: f("each"), value: means.each, digits: 2 },
      ]}
    />
  );
}

/** What the draws have given so far: the mean number of friends of the people drawn, and of the friends drawn with them. */
function Drawn({ drawn, friends }: { drawn: readonly Link[]; friends: Scene["known"] }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.friendsfriends.figures.${key}`);
  const mean = (side: 0 | 1) =>
    drawn.length > 0 ? drawn.reduce((sum, pair) => sum + friends[pair[side]].length, 0) / drawn.length : null;
  return (
    <Figures
      title={f("drawn_title")}
      tiles={[
        { key: "drawn", label: f("drawn"), value: drawn.length, digits: 0 },
        { key: "people", label: f("drawn_people"), value: mean(0), digits: 2 },
        { key: "friends", label: f("drawn_friends"), value: mean(1), digits: 2 },
      ]}
    />
  );
}

/** The town, a person and one of that person's friends drawn again and again, for the overview. */
export function FriendsfriendsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.friendsfriends;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

const UNCHANGED: readonly Link[] = [];

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [at, setAt] = useState(0);
  const waited = useRef(0);
  const setup = useMemo((): Setup => ({ ...start, net: "town" }), [start]);
  const { links, known } = useNet({ setup, changes: UNCHANGED });
  const pairs = useMemo(() => draws(known, diceOf(setup.seed, 0), PREVIEW_DRAWS), [known, setup.seed]);
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    // Slower than the page's: a reader of the overview sees one pair before the next.
    if (waited.current < 2 * STEP_S) return;
    waited.current = 0;
    setAt((was) => (was + 1) % PREVIEW_DRAWS);
  });
  const [person, other] = pairs[at];
  return <NetView scene={{ net: "town", links, known, person, other }} />;
}
