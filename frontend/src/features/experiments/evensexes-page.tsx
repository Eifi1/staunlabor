import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { StaticLegend, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { EvensexesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/evensexes";
import { EvensexesComputed, EvensexesModel, EvensexesTrick } from "./evensexes-sections";
import { CourseChart, HerdView, MALE_HUE } from "./evensexes-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { COST, course, FATHERS_PCT, GENERATIONS, prospects, START_PCT, type Prospects } from "./simulate/evensexes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a generation stands before the next, s. */
const GENERATION_S = 0.16;
/** The preview, in generations: from few males to the balance, then a rest, and again with other lots. */
const PREVIEW = { to: 70, rest: 25 } as const;
/** So near to each other, a son and a daughter bring about the same. */
const ALIKE = 0.1;

const whole = (value: number, [low, high]: readonly [number, number]) =>
  Math.min(high, Math.max(low, Math.round(value)));

/**
 * As many males as females (`experiments.evensexes`): a herd whose mothers have mostly daughters, and what becomes of the tendency
 * where sons bring more young. All from the browser port (`simulate/evensexes.ts`, held to the engine by `simulate.test.ts`). No route.
 */
export function EvensexesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.evensexes;
  const [here, setHere] = useState<EvensexesRequest | null>(null);
  const [generation, setGeneration] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const setup = here ?? data ?? null;
  /** Another herd: it begins at its first generation. */
  const begin = (next: EvensexesRequest, at = 0) => {
    setHere(next);
    setGeneration(at);
  };
  useCheckSetting("evensexes", (asked) => {
    if (!setup) return false;
    setRunning(false);
    begin(
      {
        start_pct: settingNumber(asked, "start_pct", setup.start_pct),
        cost: settingNumber(asked, "cost", setup.cost),
        fathers_pct: settingNumber(asked, "fathers_pct", setup.fathers_pct),
        seed: settingNumber(asked, "seed", setup.seed),
      },
      settingNumber(asked, "generation", 0),
    );
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="evensexes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.evensexes.at.herd")}</p>
          <p>{t("experiments.evensexes.at.try")}</p>
        </>
      }
      whatHappens={<EvensexesModel />}
      computed={<EvensexesComputed />}
      sweetSpot={setup ? <EvensexesTrick setup={setup} /> : null}
    >
      {!setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HerdCard
          setup={setup}
          generation={generation}
          running={running}
          onRunning={setRunning}
          onSetup={begin}
          onGeneration={setGeneration}
        />
      )}
    </ExhibitFrame>
  );
}

interface CardProps {
  setup: EvensexesRequest;
  generation: number;
  running: boolean;
  onRunning: (running: boolean) => void;
  onSetup: (next: EvensexesRequest) => void;
  onGeneration: (generation: number) => void;
}

/** The herd: a generation of it, its course so far, and what it begins with. */
function HerdCard({ setup, generation, running, onRunning, onSetup, onGeneration }: CardProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.evensexes.play.${key}`);
  const shares = useMemo(() => course(setup), [setup]);
  const over = generation >= GENERATIONS;
  const waited = useRef(0);
  useFrameLoop(running && !over, (dt) => {
    waited.current += dt;
    if (waited.current < GENERATION_S) return;
    waited.current = 0;
    onGeneration(generation + 1);
    if (generation + 1 >= GENERATIONS) onRunning(false);
  });
  const now = prospects(shares[generation], setup.cost, setup.fathers_pct);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={onRunning}
            started={generation > 0}
            disabled={over && !running}
          />
          <RestartButton onClick={() => onGeneration(0)} onRunningChange={onRunning} />
          <IconAction
            icon={Shuffle}
            label={p("other")}
            variant="secondary"
            onClick={() => onSetup({ ...setup, seed: (setup.seed + 1) >>> 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <HerdView share={shares[generation]} fathersPct={setup.fathers_pct} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <HerdStatus generation={generation} share={shares[generation]} now={now} running={running} />
          <figure className="space-y-1">
            <CourseChart shares={shares} generation={generation} balance={now.balance} />
            <CourseLegend />
          </figure>
        </div>
        <div className={SIDE.column}>
          <HerdSliders setup={setup} onSetup={onSetup} />
          {/* A number typed while the generations run would be overwritten by the next: the run stops. */}
          <div onFocusCapture={() => onRunning(false)}>
            <SliderField
              label={p("generation")}
              unit=""
              value={generation}
              min={0}
              max={GENERATIONS}
              step={1}
              digits={0}
              onChange={(value) => onGeneration(whole(value, [0, GENERATIONS]))}
            />
          </div>
          <HerdFigures now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the herd begins with; each change begins it anew. */
function HerdSliders({ setup, onSetup }: Pick<CardProps, "setup" | "onSetup">) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.evensexes.play.${key}`);
  return (
    <>
      <SliderField
        label={p("start_pct")}
        unit="%"
        value={setup.start_pct}
        min={START_PCT[0]}
        max={START_PCT[1]}
        step={1}
        digits={0}
        onChange={(value) => onSetup({ ...setup, start_pct: whole(value, START_PCT) })}
      />
      <SliderField
        label={p("fathers_pct")}
        unit="%"
        value={setup.fathers_pct}
        min={FATHERS_PCT[0]}
        max={FATHERS_PCT[1]}
        step={1}
        digits={0}
        hint={p("fathers_hint")}
        onChange={(value) => onSetup({ ...setup, fathers_pct: whole(value, FATHERS_PCT) })}
      />
      <SliderField
        label={p("cost")}
        unit=""
        value={setup.cost}
        min={COST[0]}
        max={COST[1]}
        step={0.1}
        digits={1}
        hint={p("cost_hint")}
        onChange={(value) => onSetup({ ...setup, cost: Math.min(COST[1], Math.max(COST[0], value)) })}
      />
    </>
  );
}

function CourseLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const l = (key: string) => t(`experiments.evensexes.legend.${key}`);
  const marker = "stroke" as const;
  return (
    <StaticLegend
      entries={[
        { key: "males", label: l("males"), color: hue(MALE_HUE), marker },
        { key: "balance", label: l("balance"), color: "currentColor", marker, dash: 1 },
      ]}
    />
  );
}

/** Which sex pays for the same means. */
function verdict(worth: number): "sons" | "daughters" | "alike" {
  if (Math.abs(worth - 1) <= ALIKE) return "alike";
  return worth > 1 ? "sons" : "daughters";
}

/** The generation in words: its males, what a son and a daughter bring, and which of the two pays. */
function HerdStatus({
  generation,
  share,
  now,
  running,
}: {
  generation: number;
  share: number;
  now: Prospects;
  running: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const line = (key: string, values?: Record<string, string>) => t(`experiments.evensexes.play.status.${key}`, values);
  const widest = { generation: n(200), males: n(88.8, 1), son: n(88.88, 2), daughter: n(88.88, 2) };
  return (
    <StatusLine
      aria-live={running ? "off" : "polite"}
      room={{ at: "experiments.evensexes.play.status", widest: { now: widest } }}
    >
      {[
        line("now", {
          generation: n(generation),
          males: n(100 * share, 1),
          son: n(now.son, 2),
          daughter: n(now.daughter, 2),
        }),
        " ",
        line(verdict(now.worth)),
      ]}
    </StatusLine>
  );
}

function HerdFigures({ now }: { now: Prospects }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit?: string) => ({
    key,
    label: t(`experiments.evensexes.figures.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("son", now.son, 2),
        tile("daughter", now.daughter, 2),
        tile("father", now.father, 1),
        tile("balance", 100 * now.balance, 1, "%"),
        tile("growth", now.growth, 2),
      ]}
    />
  );
}

/** A herd on its way to the balance, then another. */
export function EvensexesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.evensexes;
  const [{ at, turn }, setPlace] = useState({ at: 0, turn: 0 });
  const waited = useRef(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < GENERATION_S) return;
    waited.current = 0;
    setPlace(at >= PREVIEW.to + PREVIEW.rest ? { at: 0, turn: turn + 1 } : { at: at + 1, turn });
  });
  const shares = useMemo(() => (start ? course({ ...start, seed: (start.seed + turn) >>> 0 }) : null), [start, turn]);
  if (!start || !shares) return <PreviewPending />;
  return <HerdView share={shares[Math.min(at, PREVIEW.to)]} fathersPct={start.fathers_pct} />;
}
