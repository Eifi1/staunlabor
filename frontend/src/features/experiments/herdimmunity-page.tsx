import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HerdimmunityRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/herdimmunity";
import { ExhibitFrame } from "./exhibit-frame";
import { HerdimmunityComputed, HerdimmunityModel, HerdimmunityTrick } from "./herdimmunity-sections";
import { HundredView, TownView } from "./herdimmunity-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FLU_R0,
  MEASLES_R0,
  MOST_VACCINATED,
  R0,
  RUNS,
  hundred,
  outbreak,
  reproduction,
  tenthOf,
  tenths,
  threshold,
  town,
  type Outbreak,
} from "./simulate/herdimmunity";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = HerdimmunityRequest;

/** A round of infections stands so many seconds. */
const ROUND_S = 0.7;
const MOST_PERCENT = Math.round(100 * MOST_VACCINATED);
const MEETINGS = ["neighbours", "anyone"] as const;

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const percentOf = (value: number, most: number) => within(Math.round(value), 0, most) / 100;

/** The town and one outbreak in it. */
function useOutbreak(setup: Setup, run: number) {
  const unprotected = useMemo(() => town(setup.vaccinated, setup.clustered), [setup.vaccinated, setup.clustered]);
  const wave = useMemo(() => outbreak(setup, unprotected, run), [setup, unprotected, run]);
  return { unprotected, wave };
}

/**
 * Protected without a jab (`experiments.herdimmunity`): a town of 1600, some of them vaccinated; one unprotected person falls ill, and
 * the chain of infections runs on or breaks off. From the browser port (`simulate/herdimmunity.ts`, held to the engine by
 * `simulate.test.ts`). No route; nothing stored or sent.
 */
export function HerdimmunityPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? defaults.data?.herdimmunity;
  return (
    <ExhibitFrame
      exhibit="herdimmunity"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.herdimmunity.at.town")}</p>
          <p>{t("experiments.herdimmunity.at.do")}</p>
        </>
      }
      whatHappens={<HerdimmunityModel />}
      computed={<HerdimmunityComputed />}
      sweetSpot={<HerdimmunityTrick setup={setup} />}
    >
      {setup ? (
        <HerdimmunityPlay setup={setup} onSetup={setChosen} />
      ) : (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      )}
    </ExhibitFrame>
  );
}

function HerdimmunityPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.herdimmunity.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [run, setRun] = useState(0);
  /** The round shown: 0 the first ill person alone; as many as there are rounds, everyone has had it. */
  const [round, setRound] = useState(0);
  const waited = useRef(0);
  const { unprotected, wave } = useOutbreak(setup, run);
  const last = wave.rounds.length;
  const over = round >= last;

  useFrameLoop(running && !over, (dt) => {
    waited.current += dt;
    if (waited.current < ROUND_S) return;
    waited.current = 0;
    setRound(round + 1);
    if (round + 1 >= last) setRunning(false);
  });

  /** Back to the first ill person, waiting. */
  const back = () => {
    waited.current = 0;
    setRunning(false);
    setRound(0);
  };
  const change = (some: Partial<Setup>) => {
    back();
    onSetup({ ...setup, ...some });
  };
  const go = (on: boolean) => {
    waited.current = 0;
    if (on && over) setRound(0);
    setRunning(on);
  };

  useCheckSetting("herdimmunity", (setting) => {
    change({
      r0: settingNumber(setting, "r0", setup.r0),
      vaccinated: settingNumber(setting, "vaccinated", setup.vaccinated),
      clustered: settingNumber(setting, "clustered", setup.clustered),
      meet: MEETINGS.find((name) => name === setting.meet) ?? "neighbours",
    });
    setRun(0);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} started={round > 0 && !over} onRunningChange={go} />
          <RestartButton onClick={() => setRound(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Dices}
            label={p("dice")}
            onClick={() => {
              back();
              setRun((was) => (was + 1) % RUNS);
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            onClick={() => {
              setRunning(false);
              setRound(last);
            }}
          >
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <TownView unprotected={unprotected} wave={wave} round={round} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Status setup={setup} unprotected={unprotected} wave={wave} round={round} />
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onChange={change} />
          <Hundred setup={setup} reached={over ? wave.ill.length : null} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The line under the town: whom an ill person meets at the start, the round now, or how it ended. */
function Status({
  setup,
  unprotected,
  wave,
  round,
}: {
  setup: Setup;
  unprotected: readonly number[];
  wave: Outbreak;
  round: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.herdimmunity.status.${key}`, values);
  const n = (value: number) => formatNumber(value, 0, locale);
  const met = useMemo(() => reproduction(setup, unprotected), [setup, unprotected]);
  const all = unprotected.length;
  const caught = wave.ill.length;
  const lines: string[] = [];
  if (round >= wave.rounds.length) {
    lines.push(
      caught === all ? s("all", { all: n(all) }) : s("over", { ill: n(caught), all: n(all), spared: n(all - caught) }),
    );
  } else if (round > 0) {
    const [before, now] = [wave.rounds[round - 1], wave.rounds[round]];
    lines.push(s("round", { round: n(round), fresh: n(now - before), sofar: n(now), all: n(all) }));
  } else {
    const shown = Math.round(100 * met);
    lines.push(s("start", { all: n(all), met: formatNumber(met, 2, locale) }));
    lines.push(s(shown < 100 ? "fades" : shown > 100 ? "grows" : "even"));
    // Enough by the simple formula, and still more than one: only where the unprotected live together.
    if (shown > 100 && setup.clustered > 0 && setup.vaccinated >= threshold(setup.r0)) lines.push(s("gap"));
  }
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {lines.join(" ")}
    </p>
  );
}

/** How contagious, how many vaccinated, how the unprotected live, and who meets whom. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.herdimmunity.play.${key}`);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => onChange({ r0: MEASLES_R0 })}>
          {p("measles")}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => onChange({ r0: FLU_R0 })}>
          {p("flu")}
        </Button>
      </div>
      <SliderField
        label={p("r0")}
        unit=""
        value={setup.r0}
        min={R0[0]}
        max={R0[1]}
        step={0.1}
        digits={1}
        marks={[FLU_R0, MEASLES_R0]}
        hint={p("r0_hint")}
        onChange={(v) => onChange({ r0: within(v, R0[0], R0[1]) })}
      />
      <SliderField
        label={p("vaccinated")}
        unit="%"
        value={Math.round(100 * setup.vaccinated)}
        min={0}
        max={MOST_PERCENT}
        step={1}
        digits={0}
        hint={p("vaccinated_hint")}
        onChange={(v) => onChange({ vaccinated: percentOf(v, MOST_PERCENT) })}
      />
      <SliderField
        label={p("clustered")}
        unit="%"
        value={Math.round(100 * setup.clustered)}
        min={0}
        max={100}
        step={5}
        digits={0}
        hint={p("clustered_hint")}
        onChange={(v) => onChange({ clustered: percentOf(v, 100) })}
      />
      <ToggleGroup
        label={p("meet")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.meet}
        onChange={(v: string) => onChange({ meet: MEETINGS.find((name) => name === v) ?? setup.meet })}
        options={MEETINGS.map((name) => ({ value: name, label: p(name) }))}
      />
    </>
  );
}

/** The same town a hundred times: the figures and the bars, the outbreak shown marked in them once it is over. */
function Hundred({ setup, reached }: { setup: Setup; reached: number | null }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.herdimmunity.figures.${key}`);
  // Some tenths of a second's work with nobody vaccinated: a slider being dragged goes first.
  const settled = useDeferredValue(setup);
  const { count, sizes } = useMemo(() => {
    const unprotected = town(settled.vaccinated, settled.clustered);
    return { count: unprotected.length, sizes: hundred(settled, unprotected) };
  }, [settled]);
  const mean = sizes.reduce((sum, size) => sum + size, 0) / (sizes.length * count);
  const bars = tenths(sizes, count);
  return (
    <>
      <Figures
        title={f("title")}
        tiles={[
          { key: "threshold", label: f("threshold"), value: 100 * threshold(setup.r0), digits: 1, unit: "%" },
          { key: "mean", label: f("mean"), value: 100 * mean, digits: 0, unit: "%" },
          { key: "small", label: f("small"), value: bars[0], digits: 0 },
        ]}
      />
      <figure className="mx-auto w-full max-w-md space-y-1">
        <HundredView bars={bars} marked={reached === null || settled !== setup ? null : tenthOf(reached, count)} />
        <figcaption className="text-center text-caption text-muted">{f("caption")}</figcaption>
      </figure>
    </>
  );
}

/** Measles in the town where eight in ten are vaccinated, again and again, for the overview. */
export function HerdimmunityPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.herdimmunity;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [round, setRound] = useState(0);
  const waited = useRef(0);
  const { unprotected, wave } = useOutbreak(start, 0);
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < ROUND_S) return;
    waited.current = 0;
    setRound((was) => (was + 1) % (wave.rounds.length + 1));
  });
  return <TownView unprotected={unprotected} wave={wave} round={round} />;
}
