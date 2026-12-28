import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CausalityRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CausalityComputed, CausalityModel, CausalityTrick } from "./causality-sections";
import { FilmView, ShareChart } from "./causality-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/causality";
import { ExhibitFrame } from "./exhibit-frame";
import type { PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  figures,
  GROUPS,
  ownLimit,
  places,
  WAIT_MS,
  WAITS_MS,
  type Answer,
  type LaunchFigures,
  type OwnLimit,
  type Setup,
} from "./simulate/causality";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Both balls rest so long before the blue one starts, and stand so long at the end, s. */
const LEAD_S = 0.4;
const REST_S = 0.3;
/** The run: the study's seven waits, each so many times. */
const TIMES = 3;
const ALL = TIMES * WAITS_MS.length;
/** The preview's three films in turn: a push, a wait too long, a push that bends. */
const PREVIEW: readonly Setup[] = [
  { wait_ms: 0, angle_deg: 0, group: 2 },
  { wait_ms: 267, angle_deg: 0, group: 2 },
  { wait_ms: 0, angle_deg: 45, group: 2 },
];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const lasts = (film: Setup) => LEAD_S + figures(film).film_s + REST_S;

/**
 * Did it push (`experiments.causality`): a blue ball runs up to a red one, which sets off after a wait and at an angle; how many people of a study
 * said "it pushed", and at which wait the reader's own judgement tips, from the browser port (`simulate/causality.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. A film runs only when asked for; the reader's answers stay in the page's state.
 */
export function CausalityPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.causality as CausalityRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="causality"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.causality.at.look")}</p>
          <p>{t("experiments.causality.at.do")}</p>
          <p>{t("experiments.causality.at.private")}</p>
        </>
      }
      whatHappens={<CausalityModel />}
      computed={<CausalityComputed />}
      sweetSpot={<CausalityTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CausalityPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Three films in turn, for the overview. */
export function CausalityPreview({ paused }: PreviewProps) {
  // From the first film's touch on, so that a held picture shows the red ball on its way.
  const [clock, setClock] = useState({ film: 0, at: LEAD_S + 0.75 });
  useFrameLoop(!paused, (dt) =>
    setClock(({ film, at }) =>
      at + dt < lasts(PREVIEW[film]) ? { film, at: at + dt } : { film: (film + 1) % PREVIEW.length, at: 0 },
    ),
  );
  const film = PREVIEW[clock.film];
  return <FilmView places={places(film, clock.at - LEAD_S)} path={null} />;
}

/** The film under way: started on demand, it runs once and its last picture stays until the next or until something is set. */
function useFilm() {
  const [film, setFilm] = useState<Setup | null>(null);
  const [at, setAt] = useState(0);
  const running = film !== null && at < lasts(film);
  useFrameLoop(running, (dt) => setAt((was) => was + dt));
  return {
    film,
    running,
    seconds: at - LEAD_S,
    show: (next: Setup) => {
      setAt(0);
      setFilm(next);
    },
    clear: () => setFilm(null),
  };
}

/** A run: its waits in their order and the answers so far. */
interface Run {
  waits: readonly number[];
  answers: readonly Answer[];
}

/** Every wait so many times, in a random order (Fisher and Yates). */
function shuffled(): number[] {
  const waits: number[] = WAITS_MS.flatMap((ms) => Array.from({ length: TIMES }, () => ms));
  for (let i = waits.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [waits[i], waits[j]] = [waits[j], waits[i]];
  }
  return waits;
}

/** The reader as judge: a film, his answer, the next film; at the end his answers stay for the chart. */
function useJudge(show: (film: Setup) => void, showing: boolean) {
  const [run, setRun] = useState<Run | null>(null);
  const [own, setOwn] = useState<readonly Answer[] | null>(null);
  const asked = run !== null && !showing;
  const next = (now: Run) => {
    setRun(now);
    show({ wait_ms: now.waits[now.answers.length], angle_deg: 0, group: GROUPS[0] });
  };
  return {
    run,
    own,
    asked,
    start: () => {
      setOwn(null);
      next({ waits: shuffled(), answers: [] });
    },
    stop: () => setRun(null),
    answer: (pushed: boolean) => {
      if (!run || !asked) return;
      const answers = [...run.answers, { wait_ms: run.waits[run.answers.length], pushed }];
      if (answers.length < run.waits.length) {
        next({ ...run, answers });
        return;
      }
      setOwn(answers);
      setRun(null);
    },
  };
}
type Judge = ReturnType<typeof useJudge>;

/** Which sentence tells the reader's own limit: none where guessing fits as well too often, so "never" and "over" need nearly all answers alike. */
function ownPhase({ above_ms, below_ms, clear }: OwnLimit): string {
  if (!clear) return "unclear";
  if (below_ms === null) return "over";
  if (above_ms !== null) return "between";
  return below_ms === 0 ? "never" : "under";
}

/** What the reader is told: what to do in the run, what came out of it, or what the model says of the film set. */
function useStatus(setup: Setup, shown: LaunchFigures, judge: Judge, told: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number | null) => (value === null ? "" : formatNumber(value, 0, locale));
  const s = (key: string, values: Record<string, string>) => t(`experiments.causality.play.status.${key}`, values);
  const { run, own, asked } = judge;
  if (run) return s(asked ? "ask" : "look", { film: String(run.answers.length + 1), all: String(ALL) });
  if (told && own) {
    const limit = ownLimit(own);
    return s(ownPhase(limit), {
      above: n(limit.above_ms),
      below: n(limit.below_ms),
      fitting: String(limit.fitting),
      guessed: n(100 * limit.guessed),
      all: String(ALL),
    });
  }
  const values = { wait: n(setup.wait_ms), share: n(100 * shown.share), limit: n(shown.limit_ms) };
  return s(shown.limit_ms === null ? "no_limit" : "limit", values);
}

/** The two answers. Not `disabled` while a film runs: a button that greys and comes back loses the focus. */
function Answers({ judge }: { judge: Judge }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.causality.play.${key}`);
  return (
    <div role="group" aria-label={p("answers")} className="grid grid-cols-2 gap-2">
      <Button variant="secondary" aria-disabled={!judge.asked} onClick={() => judge.answer(true)}>
        {p("pushed")}
      </Button>
      <Button variant="secondary" aria-disabled={!judge.asked} onClick={() => judge.answer(false)}>
        {p("alone")}
      </Button>
    </div>
  );
}

/** The wait, the angle, and which group judges. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.causality.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wait")}
        unit="ms"
        value={setup.wait_ms}
        min={WAIT_MS[0]}
        max={WAIT_MS[1]}
        step={1}
        digits={0}
        marks={WAITS_MS}
        hint={p("wait_hint")}
        onChange={(v) => onChange({ wait_ms: clamp(v, WAIT_MS) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={7.5}
        digits={1}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <ToggleGroup
        label={p("group")}
        labelPlacement="above"
        size="sm"
        value={String(setup.group)}
        onChange={(v: string) => onChange({ group: Number(v) })}
        options={GROUPS.map((group) => ({ value: String(group), label: `${group}\u00a0%` }))}
      />
      <p className="text-sm text-muted">{p("group_note")}</p>
    </>
  );
}

function CausalityTiles({ shown }: { shown: LaunchFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: t(`experiments.causality.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("share", 100 * shown.share, 0, "%"),
        tile("judged", shown.judged === null ? null : 100 * shown.judged, 0, "%"),
        tile("limit", shown.limit_ms, 0, "ms"),
        tile("behind", shown.behind_cm, 1, "cm"),
        tile("lacking", 100 * shown.lacking, 0, "%"),
      ]}
    />
  );
}

/** Show the film, or judge a run of them; while either is on, only a way out. */
function Actions({ busy, onShow, onJudge, onStop }: ActionsProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.causality.play.${key}`);
  if (busy) {
    return (
      <Button size="sm" variant="secondary" onClick={onStop}>
        {p("stop")}
      </Button>
    );
  }
  return (
    <>
      <Button size="sm" onClick={onShow}>
        {p("show")}
      </Button>
      <Button size="sm" variant="secondary" onClick={onJudge}>
        {p("judge")}
      </Button>
    </>
  );
}
interface ActionsProps {
  busy: boolean;
  onShow: () => void;
  onJudge: () => void;
  onStop: () => void;
}

function CausalityPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.causality.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  // Whether the line beside the drawing tells the reader's result: until he sets or shows something.
  const [told, setTold] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);
  const film = useFilm();
  const judge = useJudge(film.show, film.running);
  const status = useStatus(setup, shown, judge, told);

  /** Another film: what runs or stands is cleared, a run is over. */
  const change = (next: Partial<Setup>) => {
    judge.stop();
    film.clear();
    setTold(false);
    setSetup((was) => ({ ...was, ...next }));
  };
  // A check case's "Set it up": the wait, the angle and the group.
  useCheckSetting("causality", (setting) => {
    change({
      wait_ms: settingNumber(setting, "wait_ms", setup.wait_ms),
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      group: settingNumber(setting, "group", setup.group),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Actions
          busy={judge.run !== null || film.running}
          onShow={() => {
            setTold(false);
            film.show(setup);
          }}
          onJudge={() => {
            setTold(true);
            judge.start();
          }}
          onStop={() => {
            judge.stop();
            film.clear();
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FilmView
              places={film.film ? places(film.film, film.seconds) : places(setup, 0)}
              path={film.film ? null : setup.angle_deg}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ShareChart setup={setup} shown={shown} own={judge.own} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {judge.run && <Answers judge={judge} />}
          <p className="text-sm font-medium text-primary" role="status" data-testid="line">
            {status}
          </p>
          {!judge.run && <Controls setup={setup} onChange={change} />}
          {!judge.run && <CausalityTiles shown={shown} />}
        </div>
      </div>
    </WidgetCard>
  );
}
