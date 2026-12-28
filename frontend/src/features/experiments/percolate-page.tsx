import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PercolateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/percolate";
import { ExhibitFrame } from "./exhibit-frame";
import { PercolateComputed, PercolateModel, PercolateTrick } from "./percolate-sections";
import { LayerKey, LayerView } from "./percolate-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, layer, MOST_SEED, SIDE as CELLS, soak, stream, type Setup } from "./simulate/percolate";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A layer takes the water it takes in about `fill` s, at no fewer than `least` steps a second; the preview's rest on it, s. */
const PACE = { fill: 6, least: 6, rest: 4 } as const;
/** The preview's share of pores: most of its layers let water through, by many ways. */
const PREVIEW_OPEN = 0.65;

/** How many steps of the water's way are shown a second. */
const pace = (steps: number) => Math.max(PACE.least, steps / PACE.fill);

const within = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.percolate.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** A layer with its water: the cells, the way in, the steady flow and the tiles. */
function useLayer(setup: Setup) {
  return useMemo(() => {
    const cells = layer(setup);
    const wet = soak(setup.side, cells);
    const flow = stream(setup.side, cells);
    return { cells, wet, flow, whole: figures(setup.side, cells, wet, flow) };
  }, [setup]);
}

/**
 * When the water gets through (`experiments.percolate`): a layer of grains and pores mixed by chance, the water pressed onto it
 * and how much of it flows out below, from the browser port (`simulate/percolate.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function PercolatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.percolate as PercolateRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="percolate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.percolate.at.layer")}</p>
          <p>{t("experiments.percolate.at.try")}</p>
        </>
      }
      whatHappens={<PercolateModel />}
      computed={<PercolateComputed />}
      sweetSpot={<PercolateTrick seed={start?.seed} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PercolatePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One layer after another taking its water, each drawn anew, for the overview. */
export function PercolatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.percolate as PercolateRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const round = PACE.fill + PACE.rest;
  const layers = Math.floor(clock / round);
  const setup = useMemo(() => ({ ...start, open: PREVIEW_OPEN, seed: start.seed + layers }), [start, layers]);
  const { cells, wet, flow } = useLayer(setup);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const steps = Math.floor((clock - layers * round) * pace(wet.steps));
  return <LayerView side={setup.side} cells={cells} wet={wet} steps={steps} flow={steps >= wet.steps ? flow : null} />;
}

/** The pores' share and the cells along a side. */
function PercolateSliders({ setup, change }: { setup: Setup; change: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("open")}
        unit="%"
        value={Math.round(setup.open * 1000) / 10}
        min={0}
        max={100}
        step={0.5}
        digits={1}
        hint={p("open_hint")}
        onChange={(v) => change({ open: within(v / 100, [0, 1]) })}
      />
      <SliderField
        label={p("side")}
        unit=""
        value={setup.side}
        min={CELLS[0]}
        max={CELLS[1]}
        step={1}
        digits={0}
        hint={p("side_hint")}
        onChange={(v) => change({ side: within(Math.round(v), CELLS) })}
      />
    </>
  );
}

function PercolatePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The water has had its time at first, so that where it got to is there to be seen.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // In steps; past any layer's last the flow is steady.
  const [clock, setClock] = useState(Infinity);
  const { cells, wet, flow, whole } = useLayer(setup);
  const steps = Math.floor(clock + 1e-9);
  const done = steps >= wet.steps;
  const pores = cells.filter(Boolean).length;
  const reached = wet.times.filter((time) => time >= 0 && time < steps).length;

  useFrameLoop(running, (dt) => {
    const next = Math.min(wet.steps, clock + dt * pace(wet.steps));
    setClock(next);
    if (next >= wet.steps) setRunning(false);
  });

  /** Another layer, shown with all the water it takes. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(Infinity);
    setSetup((was) => ({ ...was, ...next }));
  };

  // A check case's "Set it up": its layer, or the first of those it averages.
  useCheckSetting("percolate", (setting) => {
    change({
      open: settingNumber(setting, "open", setup.open),
      side: settingNumber(setting, "side", setup.side),
      seed: settingNumber(setting, "seed", setup.seed),
    });
    return true;
  });

  /** Lets the water in, afresh once it is through; all at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(Infinity);
      return;
    }
    if (on && done) setClock(0);
    setRunning(on);
  };

  const status = () => {
    const counts = { wet: n(reached, 0), pores: n(pores, 0) };
    if (!done) return steps === 0 ? p("status.dry") : p("status.soaking", { step: n(steps, 0), wet: counts.wet });
    if (whole.depth === 0) return p("status.shut");
    if (!wet.through) return p("status.stuck", { ...counts, depth: n(whole.depth, 0), side: n(setup.side, 0) });
    const flowing = n(Math.round(whole.flowing * pores), 0);
    return p("status.through", { ...counts, flowing, outflow: n(100 * whole.outflow, 1) });
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={run} />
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
            <LayerView side={setup.side} cells={cells} wet={wet} steps={steps} flow={done ? flow : null} />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <LayerKey />
              <p>{t("experiments.percolate.key.caption")}</p>
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine
            room={{
              at: "experiments.percolate.play.status",
              widest: { soaking: { step: n(wet.steps, 0), wet: n(Math.round(whole.wet * pores), 0) } },
            }}
          >
            {status()}
          </StatusLine>
          <PercolateSliders setup={setup} change={change} />
          <Figures
            tiles={[
              { key: "pores", label: p("pores_tile"), value: 100 * whole.pores, digits: 1, unit: "%" },
              { key: "wet", label: p("wet_tile"), value: pores ? (100 * reached) / pores : 0, digits: 1, unit: "%" },
              { key: "flowing", label: p("flowing_tile"), value: done ? 100 * whole.flowing : 0, digits: 1, unit: "%" },
              { key: "outflow", label: p("outflow_tile"), value: done ? 100 * whole.outflow : 0, digits: 1, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
