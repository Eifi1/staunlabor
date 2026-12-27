import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PollingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/polling";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PollingComputed, PollingModel, PollingTrick } from "./polling-sections";
import { PollsView, ROWS } from "./polling-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ASKED, EAGER, PEOPLE, SHARE, gather, margin, outlook, poll } from "./simulate/polling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.polling.status",
  widest: {
    hits: { hits: "0'000", polls: "00'000" },
  },
};

type Setup = PollingRequest;

/** While it runs, polls pass every so many seconds: one at first, later about a tenth of those already gone. */
const STEP_S = 0.8;
const MOST_POLLS = 10_000;

/** The Literary Digest's poll of 1936, Roosevelt and Landon alone: the votes, the ballots that came back, and the eagerness that
 *  brings out what they said (`checks/polling.py`, the case `digest`). */
const DIGEST = { share: 0.6246, people: 44_427_179, asked: 2_266_566, eager: 2.314 } as const;

/** Whether the reader has 1936 before him, by the button or by the check case. */
const isDigest = (setup: Setup) =>
  setup.share === DIGEST.share &&
  setup.people === DIGEST.people &&
  setup.asked === DIGEST.asked &&
  setup.eager === DIGEST.eager;

const further = (polls: number) => Math.min(MOST_POLLS, polls + Math.max(1, Math.floor(polls / 10)));
const within = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));
/** A number of people as a slider gives it: whole, and to four digits, "7 943 000" instead of "7 943 282". */
const heads = (value: number, bounds: readonly [number, number]) =>
  within(Math.round(Number(value.toPrecision(4))), bounds);
const truthOf = ({ share, people }: Setup) => Math.floor(share * people + 0.5) / people;

/** The country as the reader set it, the polls so far with how many hit, and how often it was begun anew: every beginning has polls of
 *  its own. */
interface Play {
  setup: Setup;
  round: number;
  polls: number;
  hits: number;
}

/** A country with its first polls, as many as the drawing holds. */
const opened = (setup: Setup, round = 0): Play => ({
  setup,
  round,
  polls: ROWS,
  hits: gather(setup, round * MOST_POLLS, ROWS),
});

/** The same country some polls later. */
const later = (play: Play, polls: number): Play => ({
  ...play,
  polls,
  hits: play.hits + gather(play.setup, play.round * MOST_POLLS + play.polls, polls - play.polls),
});

/** The latest polls, the last one first. */
function useLatest({ setup, round, polls }: Omit<Play, "hits">) {
  return useMemo(
    () => Array.from({ length: ROWS }, (_, i) => poll(setup, round * MOST_POLLS + polls - 1 - i)),
    [setup, round, polls],
  );
}

/**
 * A thousand for eight million (`experiments.polling`): polls of one country, each with its margin of error, one after another; the
 * reader changes the country's size, how many are asked, the true share and how much more readily one side answers. From the browser
 * port (`simulate/polling.ts`, held to the engine by `simulate.test.ts`). No route; nothing stored or sent.
 */
export function PollingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.polling;
  return (
    <ExhibitFrame
      exhibit="polling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.polling.at.country")}</p>
          <p>{t("experiments.polling.at.do")}</p>
        </>
      }
      whatHappens={<PollingModel />}
      computed={<PollingComputed />}
      sweetSpot={<PollingTrick />}
    >
      {start ? <PollingPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

function PollingPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.polling.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [play, setPlay] = useState(() => opened(start));
  const waited = useRef(0);
  const latest = useLatest(play);
  const { setup, polls, hits } = play;
  const done = polls >= MOST_POLLS;

  useFrameLoop(running && !done, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    const next = further(polls);
    setPlay((was) => later(was, next));
    if (next >= MOST_POLLS) setRunning(false);
  });

  /** A change of the country or the poll begins the polls again, and stops the run, so that no frame overwrites a number being typed. */
  const open = (some: Partial<Setup>) => {
    setRunning(false);
    setPlay((was) => {
      const next = { ...was.setup, ...some };
      return opened({ ...next, asked: Math.min(next.asked, next.people) });
    });
  };

  useCheckSetting("polling", ({ share, people, asked, eager }) => {
    open({ share: Number(share), people: Number(people), asked: Number(asked), eager: Number(eager) });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !done}
            started={polls > ROWS}
            disabled={done}
            onRunningChange={setRunning}
          />
          <RestartButton
            onClick={() => setPlay((was) => opened(was.setup, was.round + 1))}
            onRunningChange={setRunning}
          />
          <IconAction
            icon={Dices}
            label={p("next")}
            disabled={done}
            onClick={() => {
              setRunning(false);
              setPlay((was) => later(was, Math.min(MOST_POLLS, was.polls + 1)));
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <PollsView polls={latest} truth={truthOf(setup)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Status play={play} />
        </div>
        {/* A run would overwrite a number being typed. */}
        <div className={SIDE.column} onFocusCapture={() => setRunning(false)}>
          <CountryControls setup={setup} onOpen={open} />
          <Button size="sm" variant="secondary" onClick={() => open(DIGEST)}>
            {p("digest")}
          </Button>
          {isDigest(setup) && <p className="text-sm text-secondary">{p("digest_note")}</p>}
          <PollTiles setup={setup} />
          <SoFarTiles polls={polls} hits={hits} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Per cent with one digit, or with as many as it takes for the three rounded figures to say what the exact ones do. */
function digitsFor(result: number, wide: number, truth: number, hit: boolean): number {
  const agrees = (digits: number) => {
    const whole = (share: number) => Math.round(100 * share * 10 ** digits);
    return Math.abs(whole(result) - whole(truth)) <= whole(wide) === hit;
  };
  return [1, 2, 3].find(agrees) ?? 4;
}

/** The line under the drawing: the latest poll beside the country's true share, then how many polls hit so far. */
function Status({ play: { setup, round, polls, hits } }: { play: Play }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.polling.status.${key}`, values);
  const last = poll(setup, round * MOST_POLLS + polls - 1);
  const truth = truthOf(setup);
  const digits = digitsFor(last.result, last.margin, truth, last.hit);
  const percent = (share: number) => formatNumber(100 * share, digits, locale);
  const lines =
    setup.asked === setup.people
      ? [s("everyone", { result: percent(last.result) })]
      : [
          s("latest", { result: percent(last.result), margin: percent(last.margin), truth: percent(truth) }),
          s(last.hit ? "hit" : "miss"),
          s("hits", { hits: formatNumber(hits, 0, locale), polls: formatNumber(polls, 0, locale) }),
        ];
  return <StatusLine room={ROOM}>{lines.join(" ")}</StatusLine>;
}

/** The country and the poll: how many live there, how many are asked, how many would say yes, and who answers more readily. */
function CountryControls({ setup, onOpen }: { setup: Setup; onOpen: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.polling.play.${key}`);
  const most = Math.min(ASKED[1], setup.people);
  return (
    <>
      <SliderField
        label={p("people")}
        unit=""
        value={setup.people}
        min={PEOPLE[0]}
        max={PEOPLE[1]}
        step={1}
        digits={0}
        log
        readoutClassName="w-40"
        hint={p("people_hint")}
        onChange={(v) => onOpen({ people: heads(v, PEOPLE) })}
      />
      <SliderField
        label={p("asked")}
        unit=""
        value={setup.asked}
        min={ASKED[0]}
        max={most}
        step={1}
        digits={0}
        log
        readoutClassName="w-40"
        hint={p("asked_hint")}
        onChange={(v) => onOpen({ asked: heads(v, [ASKED[0], most]) })}
      />
      <SliderField
        label={p("eager")}
        unit="×"
        value={setup.eager}
        min={EAGER[0]}
        max={EAGER[1]}
        step={0.05}
        digits={2}
        hint={p("eager_hint")}
        onChange={(v) => onOpen({ eager: within(v, EAGER) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={100 * setup.share}
        min={100 * SHARE[0]}
        max={100 * SHARE[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onOpen({ share: within(v / 100, SHARE) })}
      />
    </>
  );
}

/** What such polls do in the long run: the margin at the true share, how far they lean, and how few drawn by lot err as much. */
function PollTiles({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.polling.figures.${key}`);
  const { lean, worth } = useMemo(() => outlook(setup), [setup]);
  const wide = 100 * margin(truthOf(setup), setup.asked, setup.people);
  return (
    <Figures
      title={f("poll_title")}
      tiles={[
        { key: "margin", label: f("margin"), value: wide, digits: 2, unit: f("points") },
        // Rounded here, so that no "−0.0" stands for a poll that leans nowhere.
        { key: "lean", label: f("lean"), value: Math.round(1000 * lean) / 10 || 0, digits: 1, unit: f("points") },
        { key: "worth", label: f("worth"), value: worth, digits: 0 },
      ]}
    />
  );
}

/** How many polls were made, and how many of a hundred have the true share within their margin. */
function SoFarTiles({ polls, hits }: { polls: number; hits: number }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.polling.figures.${key}`);
  return (
    <Figures
      title={f("so_far_title")}
      tiles={[
        { key: "polls", label: f("polls"), value: polls, digits: 0 },
        { key: "hits", label: f("hits"), value: (100 * hits) / polls, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** Poll after poll, for the overview. */
export function PollingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.polling;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The preview goes through so many polls and begins again. */
const PREVIEW_POLLS = 60;

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [polls, setPolls] = useState(ROWS);
  const waited = useRef(0);
  const latest = useLatest({ setup: start, round: 0, polls });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    // Slower than the page's: a reader of the overview sees one poll before the next.
    if (waited.current < 1.5 * STEP_S) return;
    waited.current = 0;
    setPolls((was) => (was < PREVIEW_POLLS ? was + 1 : ROWS));
  });
  return <PollsView polls={latest} truth={truthOf(start)} />;
}
