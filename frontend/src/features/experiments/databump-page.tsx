import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DatabumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/databump";
import { DatabumpComputed, DatabumpModel, DatabumpTrick } from "./databump-sections";
import { CountsView, SigmaChart } from "./databump-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  collect,
  DATA,
  DISCOVERY,
  emptySearches,
  figures,
  HINT,
  look,
  MASS_GEV,
  MOST_SEED,
  SEARCHES,
  SLICES_PER_DATA,
  STRENGTH,
  type BumpFigures,
  type Setup,
} from "./simulate/databump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How much data a second brings, in summers of 2012, and how long the preview rests at the end, s. */
const PACE = { page: 0.8, preview: 1.6, rest: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The data come in tenths. */
const toSlice = (data: number) => clamp(Math.floor(data * SLICES_PER_DATA + 0.5) / SLICES_PER_DATA, DATA);
/** Sigma to a tenth, never rounded up: 4.96 is not yet 5. */
const sigmaDown = (sigma: number) => Math.floor(sigma * 10 + 1e-9) / 10;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.databump.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The bump in the data (`experiments.databump`): pairs of light flashes are counted over their mass, the ground falls, and with
 * enough of them a particle stands out, from the browser port (`simulate/databump.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DatabumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.databump as DatabumpRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="databump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.databump.at.flashes")}</p>
          <p>{t("experiments.databump.at.guess")}</p>
        </>
      }
      whatHappens={<DatabumpModel />}
      computed={<DatabumpComputed />}
      sweetSpot={<DatabumpTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DatabumpPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The data growing to ten times those of 2012, again and again, for the overview. */
export function DatabumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.databump as DatabumpRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const runs = useMemo(() => collect(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (DATA[1] / PACE.preview + PACE.rest)));
  const data = toSlice(clock * PACE.preview);
  const counts = runs[Math.round(data * SLICES_PER_DATA) - 1];
  return <CountsView counts={counts} data={data} best={look(counts, data)} />;
}

/** The particle: how often it comes up, and where it hides. */
function ParticleSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("strength")}
        unit="×"
        value={setup.strength}
        min={STRENGTH[0]}
        max={STRENGTH[1]}
        step={0.1}
        digits={1}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength: clamp(v, STRENGTH) })}
      />
      <SliderField
        label={p("mass")}
        unit="GeV"
        value={setup.mass_gev}
        min={MASS_GEV[0]}
        max={MASS_GEV[1]}
        step={0.5}
        digits={1}
        hint={p("mass_hint")}
        disabled={setup.strength === 0}
        onChange={(v) => onChange({ mass_gev: clamp(v, MASS_GEV) })}
      />
    </>
  );
}

/** What was counted, how strong the strongest bump is, and what one expects. */
function DatabumpTiles({ shown }: { shown: BumpFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "sigma", label: p("sigma_tile"), value: sigmaDown(shown.best.sigma), digits: 1, unit: "σ" },
        { key: "alike", label: p("alike_tile", { all: n(SEARCHES, 0) }), value: shown.alike, digits: 0, unit: "" },
        { key: "pairs", label: p("pairs_tile"), value: shown.pairs, digits: 0, unit: "" },
        { key: "extra", label: p("extra_tile"), value: shown.extra, digits: 0, unit: "" },
        { key: "expected", label: p("expected_tile"), value: shown.expected_sigma, digits: 1, unit: "σ" },
        { key: "needed", label: p("needed_tile"), value: shown.needed_data, digits: 1, unit: "×" },
      ]}
    />
  );
}

/** The line beside the drawing: the strongest bump, what it counts for and, once the reader has tried, whether the particle is there. */
function useStatus(setup: Setup, { best, there }: BumpFigures, tried: boolean): string {
  const { p, n } = useWords();
  const level = best.sigma >= DISCOVERY ? "found" : best.sigma >= HINT ? "hint" : "weak";
  const truth = setup.strength === 0 ? "none" : there ? "there" : "elsewhere";
  const bump = p("status.bump", { at: n(best.at_gev, 1), sigma: n(sigmaDown(best.sigma), 1) });
  if (!tried) return `${bump} ${p("status.guess")}`;
  return [bump, p(`status.${level}`), p(`status.${truth}`, { mass: n(setup.mass_gev, 1) })].join(" ");
}

function DatabumpPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The first summer's data wait, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const { strength, mass_gev, seed } = setup;
  const runs = useMemo(() => collect({ data: DATA[1], strength, mass_gev, seed }), [strength, mass_gev, seed]);
  const path = useMemo(() => runs.map((counts, i) => look(counts, (i + 1) / SLICES_PER_DATA).sigma), [runs]);
  /** The data so far, finer than a tenth while they come in. */
  const [gathered, setGathered] = useState(start.data);
  const data = toSlice(gathered);
  /** Whether the reader has done anything yet: until then the line asks and does not say where the particle is. */
  const [tried, setTried] = useState(false);
  const now = { ...setup, data };
  const shown = figures(now, runs, emptySearches());
  const says = useStatus(now, shown, tried);
  const done = data >= DATA[1];

  useFrameLoop(running, (dt) => {
    const next = Math.min(DATA[1], gathered + dt * PACE.page);
    setGathered(next);
    if (next >= DATA[1]) setRunning(false);
  });

  // A check case's "Set it up": its data, particle and draw, at rest.
  useCheckSetting("databump", (setting) => {
    setRunning(false);
    setTried(true);
    setSetup({
      data: start.data,
      strength: settingNumber(setting, "strength", strength),
      mass_gev: settingNumber(setting, "mass_gev", mass_gev),
      seed: settingNumber(setting, "seed", seed),
    });
    setGathered(settingNumber(setting, "data", data));
    return true;
  });

  /** Another particle or another draw, with as much data as before. */
  const change = (next: Partial<Setup>) => {
    setTried(true);
    setSetup((was) => ({ ...was, ...next }));
  };

  const restart = () => {
    setTried(true);
    setGathered(DATA[0]);
  };

  /** Lets the data come in, from the beginning again once all are there; at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    setTried(true);
    if (on && !startsRunning()) {
      setGathered(DATA[1]);
      return;
    }
    if (on && done) setGathered(DATA[0]);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={tried && data > DATA[0] && !done} onRunningChange={run} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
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
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <CountsView counts={runs[Math.round(data * SLICES_PER_DATA) - 1]} data={data} best={shown.best} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.databump.counts.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <SigmaChart path={path} data={data} expected={shown.expected_sigma * Math.sqrt(DATA[1] / data)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.databump.sigma.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          {/* The data stop coming in once the reader is in their field, or the next frame would undo what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("data")}
              unit="×"
              value={data}
              min={DATA[0]}
              max={DATA[1]}
              step={0.1}
              digits={1}
              hint={p("data_hint")}
              onChange={(v) => {
                setRunning(false);
                setTried(true);
                setGathered(toSlice(v));
              }}
            />
          </div>
          <ParticleSliders setup={setup} onChange={change} />
          <DatabumpTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
