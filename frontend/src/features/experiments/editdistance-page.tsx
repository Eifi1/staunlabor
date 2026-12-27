import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { EditdistanceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/editdistance";
import { EditdistanceComputed, EditdistanceModel, EditdistanceTrick } from "./editdistance-sections";
import { GuessView, TableView, written } from "./editdistance-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  KEYS,
  MOST_LETTERS,
  changeCost,
  cleanWord,
  figures,
  guess,
  lettersOf,
  path,
  table,
  type EditFigures,
  type Keys,
  type Setup,
  type Step,
} from "./simulate/editdistance";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.editdistance.play.status",
  widest: {
    box: { n: "00" },
  },
};

/** The table is filled in this many seconds, but no slower than this many boxes a second. */
const FILL_S = 12;
const LEAST_BOXES = 4;
/** The preview: whole for three seconds, then filled again in seven. */
const PREVIEW = { rest: 3, fill: 7 } as const;

/** Pairs worth a look, beside the reader's language's own. */
const EXAMPLES: readonly (readonly [string, string])[] = [
  ["KITTEN", "SITTING"],
  ["FLAW", "LAWN"],
  ["TEH", "THE"],
  ["ADRES", "ACRES"],
  ["ADRES", "ADDRESS"],
  ["ATCATCTTTGGTGTT", "ATCATTGGTGTT"],
];

/** The page's start as the port takes it: the defaults know the same names. */
const startOf = (data: unknown): Setup | null => (data as EditdistanceRequest | undefined) ?? null;

/**
 * How far one word is from another (`experiments.editdistance`): a table filled box by box finds the
 * fewest letters to change, drop or add, and the same table picks the nearest word of a short list, from
 * the browser port (`simulate/editdistance.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults, and what the reader types never leaves the page.
 */
export function EditdistancePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  // The words as they are typed: cleaned only for the reckoning, or an input method would be cut off.
  const [chosen, setTyped] = useState<Setup | null>(null);
  const typed = chosen ?? startOf(defaults.data?.editdistance);
  return (
    <ExhibitFrame
      exhibit="editdistance"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.editdistance.at.words")}</p>
          <p>{t("experiments.editdistance.at.table")}</p>
          <p>{t("experiments.editdistance.at.private")}</p>
        </>
      }
      whatHappens={<EditdistanceModel />}
      computed={<EditdistanceComputed />}
      sweetSpot={<EditdistanceTrick />}
    >
      {defaults.isPending || !typed ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <Cards typed={typed} onTyped={setTyped} />
      )}
    </ExhibitFrame>
  );
}

/** The table filled and read back, again and again, for the overview. */
export function EditdistancePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = startOf(defaults.data?.editdistance);
  return start ? <PreviewTable setup={start} paused={paused} /> : <PreviewPending />;
}

function PreviewTable({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (PREVIEW.rest + PREVIEW.fill)));
  const { d, steps, boxes } = useTable(setup);
  const built = clock < PREVIEW.rest ? boxes : Math.floor(((clock - PREVIEW.rest) / PREVIEW.fill) * boxes);
  return <TableView a={setup.a} b={setup.b} table={d} steps={steps} built={built} />;
}

/** The table of the two words, the way through it, and how many boxes there are to fill. */
function useTable({ a, b, keys }: Setup) {
  return useMemo(
    () => ({ d: table(a, b, keys), steps: path(a, b, keys), boxes: lettersOf(a).length * lettersOf(b).length }),
    [a, b, keys],
  );
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const { a, b, keys } = setting;
  return {
    ...current,
    a: typeof a === "string" ? a : current.a,
    b: typeof b === "string" ? b : current.b,
    keys: KEYS.find((k) => k === keys) ?? current.keys,
  };
}

function Cards({ typed, onTyped }: { typed: Setup; onTyped: (next: Setup) => void }) {
  const { a, b, keys, typed: slip } = typed;
  const setup = useMemo(() => ({ a: cleanWord(a), b: cleanWord(b), keys, typed: cleanWord(slip) }), [a, b, keys, slip]);
  const shown = useMemo(() => figures(setup), [setup]);
  return (
    <>
      <TableCard setup={setup} typed={typed} shown={shown} onTyped={onTyped} />
      <GuessCard setup={setup} typed={typed} shown={shown} onTyped={onTyped} />
    </>
  );
}

interface CardProps {
  /** The words as the port takes them. */
  setup: Setup;
  /** The words as they stand in the fields. */
  typed: Setup;
  shown: EditFigures;
  onTyped: (next: Setup) => void;
}

/** What a change counts: every one the same, or less between keys that touch. Both cards have it. */
function KeysToggle({ typed, onTyped }: Pick<CardProps, "typed" | "onTyped">) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.editdistance.play.keys")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={typed.keys}
      onChange={(keys: Keys) => onTyped({ ...typed, keys })}
      options={KEYS.map((keys) => ({
        value: keys,
        label: keys === "alike" ? t("experiments.editdistance.play.alike") : keys.toUpperCase(),
      }))}
    />
  );
}

/** The two words, or a pair ready to take. */
function WordFields({ typed, onTyped }: Pick<CardProps, "typed" | "onTyped">) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.editdistance.play.${key}`, values);
  const pairs = [[p("pair_a"), p("pair_b")] as const, ...EXAMPLES];
  const at = pairs.findIndex(([a, b]) => a === typed.a && b === typed.b);
  return (
    <div className="space-y-3">
      <Select
        label={p("example")}
        value={String(at)}
        onChange={(e) => {
          const pair = pairs[Number(e.target.value)];
          if (pair) onTyped({ ...typed, a: pair[0], b: pair[1] });
        }}
      >
        {at < 0 && <option value="-1">{p("own")}</option>}
        {pairs.map(([a, b], k) => (
          <option key={`${a} ${b}`} value={String(k)}>
            {`${a} → ${b}`}
          </option>
        ))}
      </Select>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input label={p("from")} value={typed.a} onChange={(e) => onTyped({ ...typed, a: e.target.value })} />
        <Input label={p("to")} value={typed.b} onChange={(e) => onTyped({ ...typed, b: e.target.value })} />
      </div>
      <p className="text-caption text-muted">{p("words_hint", { most: String(MOST_LETTERS) })}</p>
      <KeysToggle typed={typed} onTyped={onTyped} />
    </div>
  );
}

type Say = (key: string, values?: Record<string, string>) => string;

/** What the reader is told: the box just filled and what it was chosen from, or the whole distance. */
function statusOf(say: Say, setup: Setup, d: number[][], steps: Step[], built: number, locale: string): string {
  const a = lettersOf(setup.a);
  const b = lettersOf(setup.b);
  const boxes = a.length * b.length;
  const n = (v: number) => written(v, locale);
  if (a.length + b.length === 0) return say("empty");
  if (built >= boxes) {
    const count = (kind: Step["kind"]) => String(steps.filter((step) => step.kind === kind).length);
    const least = d[a.length][b.length];
    if (least === 0) return say("same");
    return say("whole", { d: n(least), change: count("change"), drop: count("drop"), add: count("add") });
  }
  if (built === 0) return say("start");
  const i = Math.floor((built - 1) / b.length) + 1;
  const j = ((built - 1) % b.length) + 1;
  return say("box", {
    n: String(built),
    all: String(boxes),
    slant: n(d[i - 1][j - 1]),
    cost: n(changeCost(a[i - 1], b[j - 1], setup.keys)),
    up: n(d[i - 1][j]),
    left: n(d[i][j - 1]),
    least: n(d[i][j]),
  });
}

/** The table's figures. */
function TableFigures({ shown }: { shown: EditFigures }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.editdistance.play.${key}`, values);
  return (
    <Figures
      tiles={[
        {
          key: "distance",
          label: p("distance_tile"),
          value: shown.distance,
          digits: Number.isInteger(shown.distance) ? 0 : 1,
        },
        { key: "place", label: p("place_tile"), value: shown.place_by_place, digits: 0, note: p("place_note") },
        { key: "boxes", label: p("boxes_tile"), value: shown.boxes, digits: 0 },
        {
          key: "ways",
          label: p("ways_tile"),
          value: shown.ways,
          digits: 0,
          note: p("ways_note", { n: String(shown.shortest) }),
        },
      ]}
    />
  );
}

/** The first card: the table of two words, filled box by box. */
function TableCard({ setup, typed, shown, onTyped }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.editdistance.play.${key}`, values);
  const { running, setRunning } = useRunning({ initially: false });
  /** How many boxes are filled, with a part of the next; `null` is all of them. */
  const [progress, setProgress] = useState<number | null>(null);
  const { d, steps, boxes } = useTable(setup);
  const built = progress === null ? boxes : Math.min(boxes, Math.floor(progress));

  /** `more` boxes further, from none if all were filled; whether some are left. */
  const go = (more: number): boolean => {
    const next = (built >= boxes ? 0 : (progress ?? 0)) + more;
    setProgress(next >= boxes ? null : next);
    return next < boxes;
  };
  /** The table filled as far as box `n`, held there. */
  const to = (n: number) => {
    setRunning(false);
    setProgress(n >= boxes ? null : n);
  };
  /** Other words or keys: their table whole. */
  const set = (next: Setup) => {
    to(Infinity);
    onTyped(next);
  };

  useFrameLoop(running, (dt) => {
    if (!go(dt * Math.max(LEAST_BOXES, boxes / FILL_S))) setRunning(false);
  });

  // A check case's "Set it up": its two words and what a change counts.
  useCheckSetting("editdistance", (setting) => {
    set(setupFrom(typed, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={built > 0 && built < boxes}
            disabled={boxes === 0}
          />
          <RestartButton labels={{ restart: p("empty_again") }} disabled={boxes === 0} onClick={() => to(0)} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("step")}
            disabled={boxes === 0}
            onClick={() => to(built >= boxes ? 1 : built + 1)}
          >
            +1
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <WordFields typed={typed} onTyped={set} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TableView a={setup.a} b={setup.b} table={d} steps={steps} built={built} onPick={to} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* Silent while it runs: several boxes a second would drown a screen reader. */}
          <StatusLine room={ROOM} aria-live={running ? "off" : "polite"}>
            {statusOf((key, values) => p(`status.${key}`, values), setup, d, steps, built, locale)}
          </StatusLine>
          <SliderField
            label={p("built")}
            unit=""
            value={built}
            min={0}
            max={Math.max(1, boxes)}
            step={1}
            digits={0}
            disabled={boxes === 0}
            onChange={(v) => to(Math.max(0, Math.round(v)))}
          />
          <TableFigures shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The second card: a word with a slip in it, and the words of the list nearest to it. */
function GuessCard({ setup, typed, shown, onTyped }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const g = (key: string, values?: Record<string, string>) => t(`experiments.editdistance.guess.${key}`, values);
  const ranked = useMemo(() => guess(setup.typed, setup.keys), [setup.typed, setup.keys]);
  const values = { words: shown.nearest.join(", "), d: written(shown.nearest_cost, locale) };
  const said =
    setup.typed === "" ? "empty" : shown.nearest_cost === 0 ? "known" : shown.nearest.length > 1 ? "several" : "one";
  return (
    <WidgetCard title={g("title")} hint={g("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Input
            label={g("typed")}
            value={typed.typed}
            onChange={(e) => onTyped({ ...typed, typed: e.target.value })}
          />
          <KeysToggle typed={typed} onTyped={onTyped} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <GuessView ranked={ranked} least={shown.nearest_cost} />
            <figcaption className="text-center text-caption text-muted">{g("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{g(`status.${said}`, values)}</StatusLine>
          <p className="text-sm text-secondary">{g("half")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}
