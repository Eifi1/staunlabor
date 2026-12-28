import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SuperheavyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { timeReading } from "./atomhop-units";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/superheavy";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  arrivals,
  BEAM,
  chain,
  CHAINS,
  DAYS,
  figures,
  MOST_SEED,
  type Element,
  type SearchFigures,
  type Setup,
} from "./simulate/superheavy";
import { SIDE } from "./stage";
import { SuperheavyComputed, SuperheavyModel, SuperheavyTrick } from "./superheavy-sections";
import { ChainView, SearchView } from "./superheavy-views";
import { useExperimentsDefaults } from "./use-experiments";

/** A search, however many days it has, goes by in so many seconds; the preview rests on a whole one, s. */
const RUN_S = 16;
const REST_S = 4;
/** Where the preview's first search is when it begins: most of its atoms are there, one is still to come. */
const PREVIEW_FROM_S = 9;
/** How long an atom stands in the detector, s of the drawing's clock. */
const SHOWN_S = 0.8;
const DAY_S = 86400;
const ELEMENTS: readonly Element[] = ["moscovium", "oganesson", "nihonium", "unknown"];

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));
const elementOf = (value: unknown): Element => ELEMENTS.find((element) => element === value) ?? "oganesson";

/** The days gone by when the drawing's clock stands at `clock`: at its end, all of them. */
const daysAt = (clock: number, days: number) => (clock >= RUN_S - 1e-9 ? days : (clock / RUN_S) * days);

/** The atoms seen by `passed`, whose `days` stand in their order. */
function seenBy(days: readonly number[], passed: number): number {
  const next = days.findIndex((day) => day > passed);
  return next < 0 ? days.length : next;
}

/** The page's words, a number, and a time in seconds with its unit, in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.superheavy.play.${key}`, o),
    n,
    time: (seconds: number) => {
      const { value, digits, unit } = timeReading(seconds);
      return `${n(value, digits)}\u00a0${unit}`;
    },
  };
}

/**
 * Elements for the blink of an eye (`experiments.superheavy`): days of beam until an atom of a superheavy element is seen, and
 * how soon it is gone, from the browser port (`simulate/superheavy.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function SuperheavyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.superheavy as SuperheavyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="superheavy"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.superheavy.at.lab")}</p>
          <p>{t("experiments.superheavy.at.page")}</p>
        </>
      }
      whatHappens={<SuperheavyModel />}
      computed={<SuperheavyComputed />}
      sweetSpot={<SuperheavyTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SuperheavyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One search after another, each drawn anew, for the overview. */
export function SuperheavyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.superheavy as SuperheavyRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The search as it stands when the drawing's clock shows `clock`. */
function Scene({ setup, seen, clock }: { setup: Setup; seen: readonly number[]; clock: number }) {
  const passed = daysAt(clock, setup.days);
  const many = seenBy(seen, passed);
  const since = many > 0 ? ((passed - seen[many - 1]) / setup.days) * RUN_S : Infinity;
  return (
    <SearchView
      element={setup.element}
      seen={seen}
      days={setup.days}
      passed={passed}
      clock={clock}
      fresh={since < SHOWN_S}
    />
  );
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_FROM_S);
  const round = RUN_S + REST_S;
  const searches = Math.floor(clock / round);
  const setup = useMemo(() => ({ ...start, seed: start.seed + searches }), [start, searches]);
  const seen = useMemo(() => arrivals(setup), [setup]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <Scene setup={setup} seen={seen} clock={Math.min(RUN_S, clock - searches * round)} />;
}

/** The ions and the days for one atom, and the half-life of what is made; for the unknown element, limits. */
function SuperheavyTiles({ element, shown }: { element: Element; shown: SearchFigures }) {
  const { p } = useWords();
  const ions = shown.ions_per_atom / 1e18;
  const unknown = element === "unknown";
  const halfLife = unknown ? null : timeReading(CHAINS[element][0][2]);
  return (
    <Figures
      tiles={[
        {
          key: "ions",
          label: p(unknown ? "ions_least" : "ions_tile"),
          value: ions,
          digits: ions < 1 ? 2 : 1,
          unit: "· 10¹⁸",
        },
        { key: "wait", label: p(unknown ? "wait_least" : "wait_tile"), ...timeReading(shown.wait_days * DAY_S) },
        {
          key: "half_life",
          label: p("half_life_tile"),
          value: halfLife?.value ?? null,
          digits: halfLife?.digits ?? 0,
          unit: halfLife?.unit,
        },
      ]}
    />
  );
}

interface LineProps {
  setup: Setup;
  passed: number;
  /** The atoms seen by now, and in the whole search. */
  many: number;
  all: number;
  /** How long the last one's nucleus lived, s. */
  life: number | null;
}

/** The line beside the drawing: the atoms seen so far beside those to be expected, or how often a search has none by now. */
function SearchLine({ setup, passed, many, all, life }: LineProps) {
  const { p, n, time } = useWords();
  const now = figures(setup, passed);
  const days = n(Math.floor(passed), 0);
  const share = 100 * now.none_share;
  const most = n(figures(setup, setup.days).expected, 1);
  const widest = { days: n(setup.days, 0), expected: most };
  let text: string;
  if (setup.element === "unknown") text = p("status.unknown", { days, expected: n(now.expected, 1) });
  else if (life !== null) {
    text = p("status.seen", { days, seen: n(many, 0), expected: n(now.expected, 1), life: time(life) });
  } else if (share < 0.05) text = p("status.hardly", { days });
  else text = p("status.none", { days, share: n(share, 1) });
  return (
    <StatusLine
      room={{
        at: "experiments.superheavy.play.status",
        widest: {
          unknown: widest,
          seen: { ...widest, seen: n(all, 0) },
          none: { days: widest.days, share: n(100, 1) },
        },
      }}
    >
      {text}
    </StatusLine>
  );
}

/** The beam and the days of the search. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("beam")}
        unit="· 10¹²/s"
        readoutClassName="w-36"
        value={setup.beam}
        min={BEAM[0]}
        max={BEAM[1]}
        step={0.5}
        digits={1}
        hint={p("beam_hint")}
        onChange={(v) => onChange({ beam: clamp(v, BEAM) })}
      />
      <SliderField
        label={p("days")}
        unit="d"
        value={setup.days}
        min={DAYS[0]}
        max={DAYS[1]}
        step={1}
        digits={0}
        hint={p("days_hint")}
        onChange={(v) => onChange({ days: clamp(Math.round(v), DAYS) })}
      />
    </>
  );
}

function SuperheavyPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The search stands complete at first, so that its atoms and its gaps are there to be seen.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState<number>(RUN_S);
  const seen = useMemo(() => arrivals(setup), [setup]);
  const passed = daysAt(clock, setup.days);
  const many = seenBy(seen, passed);
  const steps = useMemo(() => (many > 0 ? chain(setup, many - 1) : []), [setup, many]);
  const done = passed >= setup.days;

  useFrameLoop(running, (dt) => {
    const next = Math.min(RUN_S, clock + dt);
    setClock(next);
    if (next >= RUN_S) setRunning(false);
  });

  /** Another search, shown whole. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(RUN_S);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up": its search, complete.
  useCheckSetting("superheavy", (setting) => {
    change({
      element: elementOf(setting.element),
      beam: settingNumber(setting, "beam", setup.beam),
      days: settingNumber(setting, "days", setup.days),
      seed: settingNumber(setting, "seed", setup.seed),
    });
    return true;
  });

  /** Lets the days go by, from the first once they are over; all at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(RUN_S);
      return;
    }
    if (on && done) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("element")}
            labelPlacement="above"
            size="sm"
            value={setup.element}
            onChange={(element: Element) => change({ element })}
            options={ELEMENTS.map((element) => ({ value: element, label: p(`element_${element}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <Scene setup={setup} seen={seen} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.superheavy.lab.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <ChainView
              steps={steps}
              empty={t(`experiments.superheavy.chain.${setup.element === "unknown" ? "unknown" : "empty"}`)}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.superheavy.chain.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SearchLine
            setup={setup}
            passed={passed}
            many={many}
            all={seen.length}
            life={steps.length > 0 ? steps[0].life_s : null}
          />
          <Controls setup={setup} onChange={change} />
          <SuperheavyTiles element={setup.element} shown={figures(setup, passed)} />
        </div>
      </div>
    </WidgetCard>
  );
}
