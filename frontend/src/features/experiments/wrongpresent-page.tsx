import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WrongpresentRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wrongpresent";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { draw, figures, GUESTS, MANY, MOST_SEED, own, rounds, type Setup } from "./simulate/wrongpresent";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WrongpresentComputed, WrongpresentModel, WrongpresentTrick } from "./wrongpresent-sections";
import { DrawView, isNumbered, OwnChart, OwnKey } from "./wrongpresent-views";

/** All guests have drawn after so many seconds, a few of them sooner: so many draw in a second at least. */
const DRAWING = { seconds: 5, least: 2 } as const;
/** The preview rests so long on a finished draw, s. */
const REST = 3;
/** A series of draws at one press. */
const SERIES = 100;

const pace = (guests: number) => Math.max(DRAWING.least, guests / DRAWING.seconds);
/** The guests who have drawn by a clock in guests; the last step counts as the end. */
const drawnBy = (clock: number, guests: number) => Math.min(guests, Math.floor(clock + 1e-9));

/** The guests a slider's place stands for. On a logarithmic track one press of an arrow key moves a small number by less than
 *  one guest, and rounding would give the same number for ever: such a step counts as a whole guest. */
function wholeGuests(next: number, was: number): number {
  const near = Math.round(next);
  const stuck = near === was && next !== was && Math.abs(next / was - 1) < 0.015;
  return Math.min(GUESTS[1], Math.max(GUESTS[0], stuck ? was + Math.sign(next - was) : near));
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.wrongpresent.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Names out of a hat (`experiments.wrongpresent`): every guest draws a name, and now and then somebody the own one, from the
 * browser port (`simulate/wrongpresent.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function WrongpresentPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wrongpresent as WrongpresentRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wrongpresent"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wrongpresent.at.hat")}</p>
          <p>{t("experiments.wrongpresent.at.try")}</p>
        </>
      }
      whatHappens={<WrongpresentModel />}
      computed={<WrongpresentComputed />}
      sweetSpot={<WrongpresentTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WrongpresentPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One draw after another, each anew, for the overview. */
export function WrongpresentPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wrongpresent as WrongpresentRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const round = start.guests / pace(start.guests) + REST;
  const draws = Math.floor(clock / round);
  const names = useMemo(() => draw({ ...start, seed: (start.seed + draws) % (MOST_SEED + 1) }), [start, draws]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <DrawView names={names} drawn={drawnBy((clock - draws * round) * pace(start.guests), start.guests)} />;
}

/** The draws made since the last change: how many ended with 0, 1 … `MANY` or more own names, and all own names together. */
interface Tally {
  counts: number[];
  own: number;
}
const NONE_YET: Tally = { counts: Array<number>(MANY + 1).fill(0), own: 0 };

function counted(tally: Tally, found: number[]): Tally {
  const counts = tally.counts.map((count, k) => count + found.filter((some) => Math.min(some, MANY) === k).length);
  return { counts, own: tally.own + found.reduce((sum, some) => sum + some, 0) };
}

/** The draw on the table: who draws whom, how far it is, and the draws counted so far. */
function usePlay(start: Setup) {
  // The draw stands whole until it is run, so that the picture has something to show at once.
  const { running: wanted, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(Infinity);
  const [tally, setTally] = useState(NONE_YET);
  const names = useMemo(() => draw(setup), [setup]);
  const drawn = drawnBy(clock, setup.guests);
  const over = drawn >= setup.guests;
  const running = wanted && !over;
  useFrameLoop(running, (dt) => setClock((was) => Math.min(setup.guests, was + dt * pace(setup.guests))));

  const show = (next: Setup) => {
    setSetup(next);
    setClock(Infinity);
    setRunning(false);
  };
  return {
    setup,
    names,
    drawn,
    over,
    running,
    tally,
    setRunning,
    restart: () => setClock(0),
    run: (next: boolean) => {
      if (next && over) setClock(0);
      setRunning(next);
    },
    /** Another number of guests: the count begins anew. */
    invite: (guests: number) => {
      show({ ...setup, guests });
      setTally(NONE_YET);
    },
    /** So many new draws, one after another; the last one stays on the table. */
    deal: (count: number) => {
      const from = { ...setup, seed: Math.floor(Math.random() * (MOST_SEED + 1)) };
      setTally(counted(tally, rounds(from, count)));
      show({ ...from, seed: (from.seed + count) % (MOST_SEED + 1) });
    },
  };
}

/** The line beside the drawing: how far the draw is, then whether it worked. */
function useStatus({ setup, drawn, over }: ReturnType<typeof usePlay>, themselves: number[]): string {
  const { p, n } = useWords();
  const guests = n(setup.guests, 0);
  const found = n(themselves.length, 0);
  if (!over) return p("status.running", { drawn: n(drawn, 0), guests, own: found });
  if (themselves.length === 0) return p("status.nobody", { guests });
  if (themselves.length === 1) return p("status.one", { guests, who: n(themselves[0], 0) });
  return p("status.several", { guests, own: found });
}

function DrawTiles({ guests }: { guests: number }) {
  const { p } = useWords();
  const shown = useMemo(() => figures(guests), [guests]);
  return (
    <Figures
      tiles={[
        { key: "nobody", label: p("nobody_tile"), value: shown.nobody_pct, digits: 2, unit: "%" },
        { key: "each", label: p("each_tile"), value: shown.each_pct, digits: 2, unit: "%" },
        { key: "average", label: p("average_tile"), value: shown.average, digits: 0, unit: "" },
        { key: "draws", label: p("draws_tile"), value: shown.draws, digits: 2, unit: "" },
      ]}
    />
  );
}

/** What the draws made on the page came to. */
function TallyLine({ tally }: { tally: Tally }) {
  const { p, n } = useWords();
  const made = tally.counts.reduce((sum, count) => sum + count, 0);
  if (made === 0) return null;
  return (
    <p className="text-sm text-muted">
      {p("tally", { worked: n(tally.counts[0], 0), made: n(made, 0), average: n(tally.own / made, 2) })}
    </p>
  );
}

function WrongpresentPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const play = usePlay(start);
  const { setup, names, drawn, over, tally } = play;
  const { guests } = setup;
  const themselves = useMemo(() => own(names), [names]);
  const says = useStatus(
    play,
    themselves.filter((guest) => guest <= drawn),
  );

  // A check case's "Set it up": its number of guests.
  useCheckSetting("wrongpresent", (setting) => {
    play.invite(settingNumber(setting, "guests", guests));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={play.running} started={drawn > 0 && !over} onRunningChange={play.run} />
          <RestartButton onClick={play.restart} onRunningChange={play.setRunning} />
          <IconAction icon={Shuffle} label={p("again")} variant="secondary" onClick={() => play.deal(1)} />
          <Button variant="secondary" size="sm" onClick={() => play.deal(SERIES)}>
            {p("series", { rounds: String(SERIES) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <DrawView names={names} drawn={drawn} />
            <figcaption className="text-center text-caption text-muted">
              {p(isNumbered(guests) ? "caption_numbers" : "caption_dots")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <OwnChart guests={guests} played={tally.counts} />
            <figcaption className="space-y-2">
              <OwnKey />
              <p className="text-center text-caption text-muted">{t("experiments.wrongpresent.chart.caption")}</p>
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine
            room={{
              at: "experiments.wrongpresent.play.status",
              widest: { running: { drawn: n(guests, 0), guests: n(guests, 0), own: n(themselves.length, 0) } },
            }}
          >
            {says}
          </StatusLine>
          <TallyLine tally={tally} />
          <SliderField
            label={p("guests")}
            unit=""
            value={guests}
            min={GUESTS[0]}
            max={GUESTS[1]}
            step={1}
            digits={0}
            log
            hint={p("guests_hint")}
            onChange={(next) => play.invite(wholeGuests(next, guests))}
          />
          <DrawTiles guests={guests} />
        </div>
      </div>
    </WidgetCard>
  );
}
