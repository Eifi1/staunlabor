import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser, Shuffle, Undo2 } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/runs";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RunsComputed, RunsModel, RunsTrick } from "./runs-sections";
import { RowsView, StandingCharts } from "./runs-views";
import {
  HEADS,
  MOST_ROWS,
  PAGE_TOSSES,
  PEOPLE_SWITCH,
  ROWS_A_PRESS,
  RULE_RUN,
  TAILS,
  longestBelow,
  meanLongest,
  measure,
  standing,
  tally,
  throwRow,
} from "./simulate/runs";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the rows' length, the thrown row's seed, the
 *  reader's own row, a thrown row a check case brings (else the seed's), and
 *  the thrown rows counted. Nothing of it is kept beyond the page. */
interface Setup {
  tosses: number;
  seed: number;
  mine: string;
  thrown: string | null;
  rows: number;
}

/** The preview: tosses a second, and the full row held this long before the next. */
const PREVIEW_RATE = 15;
const PREVIEW_HOLD_S = 2;

const clampTosses = (v: number) => Math.min(PAGE_TOSSES[1], Math.max(PAGE_TOSSES[0], Math.round(v)));

/** The thrown row on show: a case's, as long as it reaches the length, else the seed's. */
function thrownOf(setup: Setup): string {
  if (setup.thrown !== null && setup.thrown.length >= setup.tosses) return setup.thrown.slice(0, setup.tosses);
  return throwRow(setup.seed, setup.tosses);
}

/** A case's "Set it up": its length, seed and thrown rows, and its rows themselves where it brings them. */
function setupFrom(current: Setup, asked: CheckSetting): Setup {
  const tosses = clampTosses(settingNumber(asked, "tosses", current.tosses));
  return {
    tosses,
    seed: settingNumber(asked, "seed", current.seed),
    mine: (typeof asked.mine === "string" ? asked.mine : "").slice(0, tosses),
    thrown: typeof asked.thrown === "string" ? asked.thrown : null,
    rows: Math.round(settingNumber(asked, "rows", 0)),
  };
}

/**
 * Thrown or made up? (`experiments.runs`): the reader writes a row of heads and
 * tails as if thrown, the page throws one beside it with the seeded generator
 * of the browser port (`simulate/runs.ts`, held to the engine by
 * `simulate.test.ts`), and both are measured, by their longest run and their
 * switches, against the exact chances for thrown rows. No route; nothing the
 * reader writes is kept. Held (the rule of 2026-12-15): the rows' measures and
 * the verdict, until the reader's row is full or the answer is asked for.
 */
export function RunsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.runs;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { tosses: start.tosses, seed: start.seed, mine: "", thrown: null, rows: 0 } : null);
  const held = useHeld();
  useCheckSetting("runs", (asked: CheckSetting) => {
    if (!setup) return false;
    const next = setupFrom(setup, asked);
    setSetup(next);
    if (next.mine.length > 0 && next.mine.length === next.tosses) held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="runs"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.runs.at.rows")}</p>
          <p>{t("experiments.runs.at.guess")}</p>
          <p>{t("experiments.runs.at.class")}</p>
        </>
      }
      whatHappens={<RunsModel />}
      computed={<RunsComputed />}
      sweetSpot={<RunsTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RowsCard setup={setup} onSetup={setSetup} held={held} />
          <StandCard setup={setup} onSetup={setSetup} held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The two buttons that write the reader's row, wide enough for a thumb. */
function Pad({ setup, onSetup, held }: { setup: Setup; onSetup: (next: Setup) => void; held: Held }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.runs.play.${key}`);
  const full = setup.mine.length >= setup.tosses;
  const write = (face: string) => {
    const mine = setup.mine + face;
    onSetup({ ...setup, mine });
    if (mine.length === setup.tosses) held.show();
  };
  return (
    <div className="flex gap-2">
      <Button className="flex-1" disabled={full} onClick={() => write(HEADS)}>
        {p("heads")}
      </Button>
      <Button className="flex-1" disabled={full} onClick={() => write(TAILS)}>
        {p("tails")}
      </Button>
    </div>
  );
}

/** What the rule and the switches say of the reader's row and of the thrown one. */
function Verdict({ setup, thrown }: { setup: Setup; thrown: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, values?: Record<string, unknown>) => t(`experiments.runs.play.verdict.${key}`, values);
  const mine = measure(setup.mine);
  const other = measure(thrown);
  const n = (x: number, digits = 0) => formatNumber(x, digits, locale);
  const misses = 100 * longestBelow(setup.tosses, RULE_RUN - 1);
  return (
    <div className="space-y-1 text-sm text-secondary">
      <p>
        {mine.tosses === 0
          ? v("empty")
          : v(mine.longest >= RULE_RUN ? "mine_thrown" : "mine_made", { run: n(mine.longest) })}
      </p>
      <p>
        {v(other.longest >= RULE_RUN ? "thrown_thrown" : "thrown_made", {
          run: n(other.longest),
          chance: n(misses, 1),
          tosses: n(setup.tosses),
        })}
      </p>
      {mine.tosses > 1 && (
        <p>
          {v("switches", {
            switches: n(mine.switches),
            pairs: n(mine.tosses - 1),
            share: n((100 * mine.switches) / (mine.tosses - 1)),
            person: n(100 * PEOPLE_SWITCH),
          })}
        </p>
      )}
    </div>
  );
}

/** The card's buttons: take the last toss back, start the row again, throw a new row. */
function RowActions({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.runs.play.${key}`);
  return (
    <>
      <IconAction
        icon={Undo2}
        label={p("undo")}
        variant="secondary"
        disabled={setup.mine.length === 0}
        onClick={() => onSetup({ ...setup, mine: setup.mine.slice(0, -1) })}
      />
      <IconAction
        icon={Eraser}
        label={p("clear")}
        variant="secondary"
        disabled={setup.mine.length === 0}
        onClick={() => onSetup({ ...setup, mine: "" })}
      />
      <IconAction
        icon={Shuffle}
        label={p("new_throw")}
        variant="secondary"
        onClick={() => onSetup({ ...setup, seed: (setup.seed + 1) >>> 0, thrown: null })}
      />
    </>
  );
}

/** The rows: the reader's and the thrown one, the pad, the length and the figures. */
function RowsCard({ setup, onSetup, held }: { setup: Setup; onSetup: (next: Setup) => void; held: Held }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, unknown>) => t(`experiments.runs.play.${key}`, values);
  const f = (key: string) => t(`experiments.runs.play.figures.${key}`);
  const locale = useLocale();
  const thrown = useMemo(() => thrownOf(setup), [setup]);
  const mine = measure(setup.mine);
  const other = measure(thrown);
  const stand = mine.tosses > 0 ? standing(mine.tosses, mine.longest, mine.switches) : null;
  const hidden = !held.shown;
  const left = setup.tosses - setup.mine.length;
  return (
    <WidgetCard title={p("title")} hint={p("hint")} actions={<RowActions setup={setup} onSetup={onSetup} />}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RowsView
              tosses={setup.tosses}
              blocks={[
                { row: setup.mine, tosses: setup.tosses, label: p("mine"), framed: held.shown },
                { row: thrown, tosses: setup.tosses, label: p("thrown"), framed: held.shown },
              ]}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {left > 0
              ? p("left", { left: formatNumber(left, 0, locale), tosses: formatNumber(setup.tosses, 0, locale) })
              : p("full")}
          </p>
        </div>
        <div className={SIDE.column}>
          <Pad setup={setup} onSetup={onSetup} held={held} />
          <Figures
            tiles={[
              { key: "mine_longest", label: f("mine_longest"), value: mine.longest, digits: 0, held: hidden },
              { key: "mine_switches", label: f("mine_switches"), value: mine.switches, digits: 0, held: hidden },
              { key: "thrown_longest", label: f("thrown_longest"), value: other.longest, digits: 0, held: hidden },
              { key: "thrown_switches", label: f("thrown_switches"), value: other.switches, digits: 0, held: hidden },
              {
                key: "longer",
                label: f("longer"),
                value: stand && 100 * stand.longer,
                digits: 1,
                unit: "%",
                held: hidden,
              },
              {
                key: "as_many",
                label: f("as_many"),
                value: stand && 100 * stand.as_many,
                digits: 1,
                unit: "%",
                held: hidden,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <Verdict setup={setup} thrown={thrown} />
          </HeldAnswer>
          <SliderField
            label={p("tosses")}
            unit=""
            value={setup.tosses}
            min={PAGE_TOSSES[0]}
            max={PAGE_TOSSES[1]}
            step={1}
            digits={0}
            hint={p("tosses_hint")}
            onChange={(v) => {
              const tosses = clampTosses(v);
              onSetup({ ...setup, tosses, mine: setup.mine.slice(0, tosses) });
            }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Thrown rows of the length: the chances of every longest run and every count
 *  of switches, a person's beside them once the answer is out, the rows the
 *  page has thrown counted, and where the two rows stand. */
function StandCard({ setup, onSetup, held }: { setup: Setup; onSetup: (next: Setup) => void; held: Held }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.runs.stand.${key}`);
  const { tosses, seed, rows } = setup;
  const counted = useMemo(() => (rows > 0 ? tally(seed, rows, tosses) : null), [seed, rows, tosses]);
  const thrown = useMemo(() => measure(thrownOf(setup)), [setup]);
  const mine = measure(setup.mine);
  const full = held.shown && mine.tosses === tosses;
  const six = (counts: readonly number[]) => counts.slice(RULE_RUN).reduce((a, b) => a + b, 0);
  const meanOf = (counts: readonly number[]) => counts.reduce((a, c, x) => a + c * x, 0) / Math.max(1, rows);
  return (
    <WidgetCard
      title={s("title")}
      hint={s("hint")}
      actions={
        <Button
          size="sm"
          disabled={rows >= MOST_ROWS}
          onClick={() => onSetup({ ...setup, rows: Math.min(MOST_ROWS, rows + ROWS_A_PRESS) })}
        >
          {s("run")}
        </Button>
      }
    >
      <div className="space-y-3">
        <StandingCharts
          tosses={tosses}
          tally={counted}
          person={held.shown}
          longest={{ mine: full ? mine.longest : null, thrown: held.shown ? thrown.longest : null }}
          switches={{ mine: full ? mine.switches : null, thrown: held.shown ? thrown.switches : null }}
        />
        <Figures
          tiles={[
            {
              key: "six",
              label: s("six"),
              value: 100 * (1 - longestBelow(tosses, RULE_RUN - 1)),
              digits: 1,
              unit: "%",
            },
            {
              key: "six_person",
              label: s("six_person"),
              value: 100 * (1 - longestBelow(tosses, RULE_RUN - 1, PEOPLE_SWITCH)),
              digits: 1,
              unit: "%",
              held: !held.shown,
            },
            { key: "mean", label: s("mean"), value: meanLongest(tosses), digits: 2 },
            ...(counted
              ? [
                  { key: "count", label: s("count"), value: rows, digits: 0 },
                  {
                    key: "six_rows",
                    label: s("six_rows"),
                    value: (100 * six(counted.longest)) / rows,
                    digits: 1,
                    unit: "%",
                  },
                  { key: "mean_rows", label: s("mean_rows"), value: meanOf(counted.longest), digits: 2 },
                ]
              : []),
          ]}
        />
      </div>
    </WidgetCard>
  );
}

/** A thrown row written toss by toss, its longest run framed as it grows, held a moment when full, then the next. */
export function RunsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.runs;
  return start ? <RunsPreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function RunsPreviewPlay({ start, paused }: { start: { tosses: number; seed: number }; paused: boolean }) {
  const { t } = useTranslation();
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const span = start.tosses / PREVIEW_RATE + PREVIEW_HOLD_S;
  const round = Math.floor(time / span);
  const written = Math.min(start.tosses, Math.floor((time - round * span) * PREVIEW_RATE));
  const row = throwRow((start.seed + round) >>> 0, start.tosses).slice(0, written);
  return (
    <RowsView
      tosses={start.tosses}
      blocks={[{ row, tosses: start.tosses, label: t("experiments.runs.play.thrown"), framed: true }]}
    />
  );
}
