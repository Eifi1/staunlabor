import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SmallvillagesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/smallvillages";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHANCE,
  DIFFER,
  GROUP,
  PICKED,
  SCHOOLS,
  SMALLEST,
  extremes,
  gather,
  league,
  spread,
  year,
  type Tally,
} from "./simulate/smallvillages";
import { SmallvillagesComputed, SmallvillagesModel, SmallvillagesTrick } from "./smallvillages-sections";
import { FifthsView, LeagueView, type Scene } from "./smallvillages-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = SmallvillagesRequest;

/** While it runs, years pass every so many seconds: one at first, later about a tenth of those already gone. */
const STEP_S = 0.8;
const MOST_YEARS = 1000;

const further = (years: number) => Math.min(MOST_YEARS, years + Math.max(1, Math.floor(years / 10)));
const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));

/** The league as the reader set it, the school chosen, the years gone by with what they gave, and how often it was begun anew:
 *  every beginning has years of its own. */
interface Play {
  setup: Setup;
  chosen: number;
  round: number;
  years: number;
  tally: Tally;
}

/** A league in its first year. */
const opened = (setup: Setup, round = 0, chosen = 0): Play => ({
  setup,
  chosen,
  round,
  years: 1,
  tally: gather(setup, round * MOST_YEARS, 1),
});

const add = (one: readonly number[], other: readonly number[]) => one.map((value, i) => value + other[i]);

/** The same league some years later. */
function later(play: Play, years: number): Play {
  const { setup, round, tally: was } = play;
  const more = gather(setup, round * MOST_YEARS + play.years, years - play.years);
  const tally = {
    best: add(was.best, more.best),
    worst: add(was.worst, more.worst),
    outside: was.outside + more.outside,
  };
  return { ...play, years, tally };
}

/** The league's schools and its latest year. */
function useScene({ setup, chosen, round, years }: Omit<Play, "tally">): Scene {
  const schools = useMemo(() => league(setup), [setup]);
  const now = useMemo(() => year(setup, schools, round * MOST_YEARS + years - 1), [setup, schools, round, years]);
  return { setup, schools, now, chosen };
}

/**
 * The best schools are small, and the worst too (`experiments.smallvillages`): a hundred schools whose pupils all pass a test with
 * the same chance, ranked year after year; the reader changes the sizes, the chance and how much the schools really differ. From the
 * browser port (`simulate/smallvillages.ts`, held to the engine by `simulate.test.ts`). No route; nothing stored or sent.
 */
export function SmallvillagesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.smallvillages;
  return (
    <ExhibitFrame
      exhibit="smallvillages"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.smallvillages.at.league")}</p>
          <p>{t("experiments.smallvillages.at.do")}</p>
        </>
      }
      whatHappens={<SmallvillagesModel />}
      computed={<SmallvillagesComputed />}
      sweetSpot={<SmallvillagesTrick />}
    >
      {start ? (
        <SmallvillagesPlay start={start} />
      ) : (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      )}
    </ExhibitFrame>
  );
}

function SmallvillagesPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.smallvillages.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [play, setPlay] = useState(() => opened(start));
  const waited = useRef(0);
  const scene = useScene(play);
  const { setup, chosen, years, tally } = play;
  const done = years >= MOST_YEARS;

  useFrameLoop(running && !done, (dt) => {
    waited.current += dt;
    if (waited.current < STEP_S) return;
    waited.current = 0;
    const next = further(years);
    setPlay((was) => later(was, next));
    if (next >= MOST_YEARS) setRunning(false);
  });

  const choose = (school: number) => setPlay((was) => ({ ...was, chosen: school }));
  /** A change of the league begins its years again, and stops the run, so that no frame overwrites a number being typed. */
  const open = (some: Partial<Setup>) => {
    setRunning(false);
    setPlay((was) => opened({ ...was.setup, ...some }, 0, was.chosen));
  };

  useCheckSetting("smallvillages", ({ chance, smallest }) => {
    setRunning(false);
    setPlay(opened({ ...start, chance: Number(chance), smallest: Number(smallest) }));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} started={years > 1} disabled={done} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => setPlay((was) => opened(was.setup, was.round + 1, was.chosen))}
            onRunningChange={setRunning}
          />
          <IconAction
            icon={Dices}
            label={p("next")}
            disabled={done}
            onClick={() => {
              setRunning(false);
              setPlay((was) => later(was, Math.min(MOST_YEARS, was.years + 1)));
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <LeagueView scene={scene} onPick={choose} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Status scene={scene} years={years} />
          <FifthsView schools={scene.schools} tally={tally} years={years} />
        </div>
        {/* A run would overwrite a number being typed. */}
        <div className={SIDE.column} onFocusCapture={() => setRunning(false)}>
          <LeagueControls setup={setup} onOpen={open} />
          <SliderField
            label={p("chosen")}
            unit=""
            value={chosen + 1}
            min={1}
            max={SCHOOLS}
            step={1}
            digits={0}
            hint={p("chosen_hint")}
            onChange={(v) => choose(whole(v, 1, SCHOOLS) - 1)}
          />
          <SchoolTiles pupils={scene.schools[chosen].size} chance={setup.chance} />
          <YearTiles years={years} outside={tally.outside} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The line under the drawing: the chosen school's year, then how many of the best and of the worst are small. */
function Status({ scene: { schools, now, chosen }, years }: { scene: Scene; years: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.smallvillages.status.${key}`, values);
  const small = (ends: readonly number[]) => String(ends.filter((i) => i < GROUP).length);
  const [size, passed] = [schools[chosen].size, now.passed[chosen]];
  // The smallest fifth is told apart only where the next school is larger.
  const mixed = schools[GROUP - 1].size < schools[GROUP].size;
  const lines = [
    s("year", { year: formatNumber(years, 0, locale) }),
    s("school", {
      size: formatNumber(size, 0, locale),
      passed: formatNumber(passed, 0, locale),
      share: formatNumber((100 * passed) / size, 1, locale),
      place: String(now.ranking.indexOf(chosen) + 1),
    }),
    mixed
      ? s("ends", { best: small(now.ranking.slice(0, PICKED)), worst: small(now.ranking.slice(-PICKED)) })
      : s("equal"),
  ];
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {lines.join(" ")}
    </p>
  );
}

/** The league itself: the smallest school, everyone's chance, and how much the schools really differ. */
function LeagueControls({ setup, onOpen }: { setup: Setup; onOpen: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.smallvillages.play.${key}`);
  const percent = ([low, high]: readonly [number, number]) => ({
    min: Math.round(100 * low),
    max: Math.round(100 * high),
  });
  const [chance, differ] = [percent(CHANCE), percent(DIFFER)];
  return (
    <>
      <SliderField
        label={p("smallest")}
        unit={p("pupils")}
        value={setup.smallest}
        min={SMALLEST[0]}
        max={SMALLEST[1]}
        step={1}
        digits={0}
        log
        hint={p("smallest_hint")}
        onChange={(v) => onOpen({ smallest: whole(v, ...SMALLEST) })}
      />
      <SliderField
        label={p("differ")}
        unit={p("points")}
        value={Math.round(100 * setup.differ)}
        {...differ}
        step={1}
        digits={0}
        hint={p("differ_hint")}
        onChange={(v) => onOpen({ differ: whole(v, differ.min, differ.max) / 100 })}
      />
      <SliderField
        label={p("chance")}
        unit="%"
        value={Math.round(100 * setup.chance)}
        {...chance}
        step={1}
        digits={0}
        onChange={(v) => onOpen({ chance: whole(v, chance.min, chance.max) / 100 })}
      />
    </>
  );
}

/** What chance alone does to a school of the chosen one's size. */
function SchoolTiles({ pupils, chance }: { pupils: number; chance: number }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.smallvillages.figures.${key}`);
  const [below, above] = extremes(pupils, chance);
  return (
    <Figures
      title={f("school_title")}
      tiles={[
        { key: "spread", label: f("spread"), value: 100 * spread(pupils, chance), digits: 1, unit: f("points") },
        { key: "above", label: f("above"), value: 100 * above, digits: 1, unit: "%" },
        { key: "below", label: f("below"), value: 100 * below, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** How many years have gone by, and how many schools lay outside the funnel in a year, on average. */
function YearTiles({ years, outside }: { years: number; outside: number }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.smallvillages.figures.${key}`);
  return (
    <Figures
      title={f("years_title")}
      tiles={[
        { key: "years", label: f("years"), value: years, digits: 0 },
        { key: "outside", label: f("outside"), value: outside / years, digits: 2 },
      ]}
    />
  );
}

/** The league, a year after a year, for the overview. */
export function SmallvillagesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.smallvillages;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The preview goes through so many years and begins again. */
const PREVIEW_YEARS = 30;

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [years, setYears] = useState(1);
  const waited = useRef(0);
  const scene = useScene({ setup: start, chosen: 0, round: 0, years });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    // Slower than the page's: a reader of the overview sees one year before the next.
    if (waited.current < 2 * STEP_S) return;
    waited.current = 0;
    setYears((was) => (was % PREVIEW_YEARS) + 1);
  });
  return <LeagueView scene={scene} />;
}
