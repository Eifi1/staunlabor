import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PoissonrainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/poissonrain";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PoissonrainComputed, PoissonrainModel, PoissonrainTrick } from "./poissonrain-sections";
import { TallyChart, YearView } from "./poissonrain-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ACCIDENTS,
  figures,
  MOST_SEED,
  WEEKS,
  year,
  type Setup,
  type Way,
  type YearFigures,
} from "./simulate/poissonrain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Weeks a second, and how long the preview rests on a full year, s. */
const PACE = { page: 5, preview: 13, rest: 4 } as const;

/** The whole weeks a clock in weeks has let go by. */
const wholeWeeks = (clock: number) => Math.min(WEEKS, Math.floor(clock + 1e-9));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.poissonrain.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Chance comes in clumps (`experiments.poissonrain`): a year's accidents, drawn without any tie between them, crowd into some
 * weeks and leave others empty, from the browser port (`simulate/poissonrain.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function PoissonrainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.poissonrain as PoissonrainRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="poissonrain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.poissonrain.at.year")}</p>
          <p>{t("experiments.poissonrain.at.compare")}</p>
        </>
      }
      whatHappens={<PoissonrainModel />}
      computed={<PoissonrainComputed />}
      sweetSpot={<PoissonrainTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PoissonrainPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One year after another going by, each drawn anew, for the overview. */
export function PoissonrainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.poissonrain as PoissonrainRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const round = WEEKS / PACE.preview + PACE.rest;
  const years = Math.floor(clock / round);
  const weeks = useMemo(() => year({ ...start, seed: start.seed + years }), [start, years]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <YearView weeks={weeks} passed={wholeWeeks((clock - years * round) * PACE.preview)} />;
}

/** What the weeks gone by hold, and how many crowded ones chance gives on average. */
function PoissonrainTiles({ shown }: { shown: YearFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "empty", label: p("empty_tile"), value: shown.empty, digits: 0, unit: "" },
        { key: "busiest", label: p("busiest_tile"), value: shown.busiest, digits: 0, unit: "" },
        { key: "triples", label: p("triples_tile"), value: shown.triples, digits: 0, unit: "" },
        { key: "expected", label: p("expected_tile"), value: shown.expected_triples, digits: 1, unit: "" },
      ]}
    />
  );
}

/** The line beside the drawing: the year so far, and how often chance alone fills a week as much. */
function useStatus(setup: Setup, shown: YearFigures, passed: number): string {
  const { p, n } = useWords();
  const so = p("status.year", {
    week: n(passed, 0),
    accidents: n(shown.accidents, 0),
    empty: n(shown.empty, 0),
    busiest: n(shown.busiest, 0),
  });
  if (setup.way === "spread") return `${so} ${p("status.spread")}`;
  if (shown.busiest === 0) return so;
  // With so many accidents some week must hold that many, however they fall.
  if ((shown.busiest - 1) * WEEKS < setup.accidents) return `${so} ${p("status.always")}`;
  if (shown.share > 0.999) return `${so} ${p("status.nearly")}`;
  if (shown.share < 0.001) return `${so} ${p("status.hardly")}`;
  return `${so} ${p("status.share", { share: n(100 * shown.share, 1) })}`;
}

function PoissonrainPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The year stands complete at first, so that its clumps are there to be seen.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState<number>(WEEKS);
  const passed = wholeWeeks(clock);
  const weeks = useMemo(() => year(setup), [setup]);
  const shown = useMemo(() => figures(setup, weeks, passed), [setup, weeks, passed]);
  const whole = useMemo(() => figures(setup, weeks, WEEKS), [setup, weeks]);
  const says = useStatus(setup, shown, passed);
  const done = passed >= WEEKS;

  useFrameLoop(running, (dt) => {
    const next = Math.min(WEEKS, clock + dt * PACE.page);
    setClock(next);
    if (next >= WEEKS) setRunning(false);
  });

  /** Another year, shown whole. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(WEEKS);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up": its accidents, way and draw, the year complete.
  useCheckSetting("poissonrain", (setting) => {
    change({
      accidents: settingNumber(setting, "accidents", setup.accidents),
      way: setting.way === "spread" ? "spread" : "chance",
      seed: settingNumber(setting, "seed", setup.seed),
    });
    return true;
  });

  /** Lets the year go by, from its beginning once it is over; whole at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(WEEKS);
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
          {/* For reduced motion the year stands at its beginning until Run shows it whole. */}
          <RestartButton onClick={() => setClock(0)} onRunningChange={(on) => setRunning(on && startsRunning())} />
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
            label={p("way")}
            labelPlacement="above"
            size="sm"
            value={setup.way}
            onChange={(way: Way) => change({ way })}
            options={[
              { value: "chance", label: p("way_chance") },
              { value: "spread", label: p("way_spread") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <YearView weeks={weeks} passed={passed} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.poissonrain.year.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <TallyChart shown={shown} whole={whole} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.poissonrain.tally.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine
            room={{
              at: "experiments.poissonrain.play.status",
              widest: {
                year: {
                  week: n(WEEKS, 0),
                  accidents: n(setup.accidents, 0),
                  empty: n(Math.max(whole.empty, 10), 0),
                  busiest: n(whole.busiest, 0),
                },
              },
            }}
          >
            {says}
          </StatusLine>
          <SliderField
            label={p("accidents")}
            unit=""
            value={setup.accidents}
            min={ACCIDENTS[0]}
            max={ACCIDENTS[1]}
            step={1}
            digits={0}
            hint={p("accidents_hint")}
            onChange={(v) => change({ accidents: Math.min(ACCIDENTS[1], Math.max(ACCIDENTS[0], Math.round(v))) })}
          />
          <PoissonrainTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
