/**
 * The visitor's own search on the missing window's page: two pictures take turns, with the blink or
 * without it, until he points at the window that comes and goes, gives up or a minute is over; or the
 * model searches in his place, its few windows framed.
 *
 * Apart from `changeblind-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Nothing
 * takes turns before the visitor starts it, Stop is always there, and once the window is ringed the
 * pictures come to rest by themselves. His times stay in the page's state: nothing is stored or sent.
 */

import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Cpu } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { StreetView, type Shown } from "./changeblind-views";
import { IconAction } from "./play-controls";
import {
  LIMIT_S,
  alternationMs,
  sitting,
  street,
  type Search,
  type SearchFigures,
  type Street,
} from "./simulate/changeblind";
import { median } from "./simulate/stroop";
import { SIDE } from "./stage";

/** One of the visitor's finds: with the blink or without, after how many alternations and seconds. */
export interface Find {
  blink: boolean;
  alternations: number;
  seconds: number;
}

/** How long the pictures go on taking turns once the window is ringed, ms. */
const REVEAL_MS = 8000;

/** A search: whose it is, how far it has come, and how it ended. */
interface Run {
  phase: "idle" | "on" | "found" | "late" | "shown";
  by: "you" | "model";
  /** The pictures take turns; false once they have come to rest. */
  turning: boolean;
  /** The frame of the first picture, and how long ago that is, ms. */
  began: number | null;
  into_ms: number;
  /** When the search ended, ms. */
  ended_ms: number;
  /** The last place pointed at was not the one. */
  missed: boolean;
}

const IDLE: Run = { phase: "idle", by: "you", turning: false, began: null, into_ms: 0, ended_ms: 0, missed: false };

/** What stands on the screen `into_ms` after the start: the picture, the other picture, or the blink. */
export function shownAt(into_ms: number, search: Search, blink: boolean): Shown {
  const pace = alternationMs(search);
  const turn = Math.floor(into_ms / pace);
  return { blank: blink && into_ms - turn * pace >= search.shown_ms, changed: turn % 2 === 1 };
}

/** The search at the frame `now`: the model finds after `finds_ms`, the visitor has a minute. */
function stepped(run: Run, now: number, finds_ms: number): Run {
  if (!run.turning) return run;
  if (run.began === null) return { ...run, began: now };
  const next = { ...run, into_ms: now - run.began };
  if (run.phase !== "on") return next.into_ms >= run.ended_ms + REVEAL_MS ? { ...next, turning: false } : next;
  if (run.by === "model" && next.into_ms >= finds_ms) return { ...next, phase: "found", ended_ms: finds_ms };
  if (next.into_ms >= LIMIT_S * 1000) return { ...next, phase: "late", ended_ms: LIMIT_S * 1000 };
  return next;
}

/** The search's clock and what one can do to it. */
function useSearch(finds_ms: number) {
  const [run, setRun] = useState<Run>(IDLE);
  useFrameLoop(run.turning, (_dt, now) => setRun((r) => stepped(r, now, finds_ms)));
  return {
    run,
    start: (by: Run["by"]) => setRun({ ...IDLE, phase: "on", by, turning: true }),
    stop: () => setRun((r) => (r.phase === "on" ? IDLE : { ...r, turning: false })),
    show: () => setRun((r) => ({ ...r, phase: "shown", ended_ms: r.into_ms })),
    miss: () => setRun((r) => ({ ...r, missed: true })),
    find: (ms: number) => setRun((r) => ({ ...r, phase: "found", ended_ms: ms })),
    reset: () => setRun(IDLE),
  };
}

/** What the reader is told: how to begin, that the search is on, or how it ended. */
function useStatus(run: Run, blink: boolean, shown: SearchFigures, looked: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.changeblind.run.status.${key}`, values);
  if (run.phase === "on") {
    if (run.by === "model") return s(blink ? "model_on" : "model_flash");
    return s(run.missed ? "missed" : "running");
  }
  if (run.phase !== "found") return s(run.phase);
  const values = {
    seconds: formatNumber(run.ended_ms / 1000, 1, locale),
    alternations: formatNumber(run.ended_ms / shown.alternation_ms, 1, locale),
    mean: formatNumber(shown.mean, 1, locale),
    looked: formatNumber(looked, 0, locale),
  };
  if (run.by === "model") return s(blink ? "model_found" : "model_flashed", values);
  return s(blink ? "found" : "flashed", values);
}

/** The middle times of the visitor's finds, with the blink and without. */
function Found({ finds }: { finds: readonly Find[] }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.changeblind.run.${key}`, values);
  const tile = (blink: boolean) => {
    const times = finds.filter((find) => find.blink === blink).map((find) => find.seconds);
    return {
      key: blink ? "with" : "without",
      label: p(blink ? "with_tile" : "without_tile"),
      value: times.length > 0 ? median(times) : null,
      digits: 1,
      unit: "s",
      note: p("finds", { n: String(times.length) }),
    };
  };
  return <Figures tiles={[tile(true), tile(false)]} />;
}

/** The buttons: while a search is on to give up or to stop, otherwise to start or to let the model search. */
function Actions({
  run,
  onStart,
  onModel,
  onShow,
  onStop,
}: {
  run: Run;
  onStart: () => void;
  onModel: () => void;
  onShow: () => void;
  onStop: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.changeblind.run.${key}`);
  const on = run.phase === "on";
  return (
    <>
      {on && run.by === "you" && (
        <Button size="sm" onClick={onShow}>
          {p("show")}
        </Button>
      )}
      {!on && (
        <>
          <Button size="sm" onClick={onStart}>
            {p("start")}
          </Button>
          <IconAction icon={Cpu} variant="secondary" label={p("model")} onClick={onModel} />
        </>
      )}
      {run.turning && (
        <Button size="sm" variant="secondary" onClick={onStop}>
          {p("stop")}
        </Button>
      )}
    </>
  );
}

/** Which windows the model frames now and which it has done with; none in a visitor's search. */
function marksOf(run: Run, blink: boolean, groups: number[][], pace: number) {
  if (run.by !== "model" || run.phase === "idle" || !blink) return { held: [], done: [] };
  const at = Math.min(groups.length - 1, Math.floor(run.into_ms / pace));
  return { held: run.phase === "on" ? groups[at] : [], done: groups.slice(0, at).flat() };
}

/** The card with the search. A new `seed` for every start, so that no street comes twice in a row. */
export function ChangeblindRun({
  search,
  shown,
  seed,
  onSeed,
  finds,
  onFind,
}: {
  search: Search;
  shown: SearchFigures;
  seed: number;
  onSeed: (seed: number) => void;
  finds: readonly Find[];
  onFind: (find: Find) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.changeblind.run.${key}`);
  const [blink, setBlink] = useState(true);
  const view = useRef<SVGSVGElement>(null);
  const town: Street = useMemo(() => street(search, seed), [search, seed]);
  const groups = useMemo(() => sitting(search, seed), [search, seed]);
  const pace = shown.alternation_ms;
  // Without the blink the flash calls the model at the first alternation.
  const { run, start, stop, show, miss, find, reset } = useSearch((blink ? groups.length : 1) * pace);
  const status = useStatus(run, blink, shown, groups.flat().length);

  const begin = (by: Run["by"]) => {
    onSeed(seed + 1);
    start(by);
    // The arrow keys and Enter answer on the drawing itself.
    if (by === "you") view.current?.focus({ preventScroll: true });
  };
  const pick = (place: number) => {
    if (run.began === null) return;
    if (place !== town.places[town.missing]) {
      miss();
      return;
    }
    const ms = Math.max(0, performance.now() - run.began);
    find(ms);
    onFind({ blink, seconds: ms / 1000, alternations: ms / pace });
  };

  const known = run.phase === "found" || run.phase === "late" || run.phase === "shown";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Actions run={run} onStart={() => begin("you")} onModel={() => begin("model")} onShow={show} onStop={stop} />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("between")}
            labelPlacement="above"
            size="sm"
            value={blink ? "blink" : "none"}
            onChange={(v: string) => {
              setBlink(v === "blink");
              reset();
            }}
            options={[
              { value: "blink", label: p("blink") },
              { value: "none", label: p("no_blink") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <StreetView
              ref={view}
              street={town}
              shown={shownAt(run.into_ms, search, blink)}
              ring={known}
              {...marksOf(run, blink, groups, pace)}
              onPick={run.phase === "on" && run.by === "you" ? pick : undefined}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Found finds={finds} />
        </div>
      </div>
    </WidgetCard>
  );
}
