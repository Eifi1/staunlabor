import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { KochislandRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/kochisland";
import { ExhibitFrame } from "./exhibit-frame";
import { length, written } from "./kochisland-format";
import { KochislandComputed, KochislandModel, KochislandTrick } from "./kochisland-sections";
import { DRAWN, IslandView } from "./kochisland-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BEND_DEG, figures, STEPS, ZOOM, type KochislandFigures, type Setup } from "./simulate/kochisland";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.kochisland",
  widest: {
    "scene.step": { n: "00" },
    "play.status.drawn": { edge: "00.0" },
    "play.status.fine": { n: "00", edge: "0.00", piece: "0.000" },
    "play.status.atom": { edge: "000'000", piece: "0.00000" },
  },
};

/** Steps a second: slow as long as the new bumps can be seen, then quick. */
const PACE = { seen: 0.8, unseen: 6 } as const;
/** The bumps stand after this share of a step's time, and rest for what is left of it. */
const RISE = 0.6;
/** The preview: a step takes so many seconds, then the lens goes deeper, then all over again; it opens with the drawn steps done. */
const PREVIEW = { step_s: 0.8, zoom_s: 1, deepest: 4, steps: 9 } as const;
const PREVIEW_OPENS_S = (DRAWN - 0.1) * PREVIEW.step_s;
const PREVIEW_ROUND_S = DRAWN * PREVIEW.step_s + PREVIEW.deepest * PREVIEW.zoom_s;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** How far the building has come, 2.4 for four tenths of the third step: the step at work, and how much of its bumps stands. */
function workOf(at: number): { steps: number; grown: number } {
  const steps = Math.ceil(at);
  return { steps, grown: steps === at ? 1 : Math.min(1, (at - steps + 1) / RISE) };
}

/**
 * The island with an endless shore (`experiments.kochisland`): every step sets bumps on its shore, which grows and grows while the
 * island stays on its stamp; from the browser port (`simulate/kochisland.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function KochislandPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.kochisland as KochislandRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="kochisland"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kochisland.at.rule")}</p>
          <p>{t("experiments.kochisland.at.here")}</p>
        </>
      }
      whatHappens={<KochislandModel />}
      computed={<KochislandComputed />}
      sweetSpot={<KochislandTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KochislandCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The island grows its bumps, then the lens goes down its tip, for the overview. */
export function KochislandPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_OPENS_S);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW_ROUND_S));
  const start = defaults.data?.kochisland as KochislandRequest | undefined;
  const at = clock / PREVIEW.step_s;
  const deep = Math.max(0, Math.floor((clock - DRAWN * PREVIEW.step_s) / PREVIEW.zoom_s));
  // While the lens goes down, the shore has more steps than are drawn, or its tip would come out smooth.
  const { steps, grown } = at < DRAWN ? workOf(at) : { steps: PREVIEW.steps, grown: 1 };
  const setup: Setup = { steps, bend_deg: start?.bend_deg ?? 0, zoom: 1 + deep };
  return start ? <IslandView setup={setup} shown={figures(setup)} grown={grown} /> : <PreviewPending />;
}

/** Which line tells what the shore does; its words are `experiments.kochisland.play.status.<key>`. */
function statusKey(setup: Setup, shown: KochislandFigures): string {
  if (setup.steps === 0) return "start";
  if (setup.bend_deg === 0) return "flat";
  if (setup.steps >= shown.atom_step) return "atom";
  return setup.steps > DRAWN ? "fine" : "drawn";
}

/** The line itself, how many steps, how steep the bumps, how deep the lens, and what follows. */
function Controls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  shown: KochislandFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.kochisland.play.${key}`);
  const values: Record<string, string> = {
    n: String(setup.steps),
    edge: written(shown.edge_mm, locale),
    piece: written(shown.piece_mm, locale),
    growth: formatSig(shown.growth_pct, locale, 3),
  };
  return (
    <>
      <StatusLine room={ROOM}>{t(`experiments.kochisland.play.status.${statusKey(setup, shown)}`, values)}</StatusLine>
      <SliderField
        label={p("steps")}
        unit=""
        value={setup.steps}
        min={STEPS[0]}
        max={STEPS[1]}
        step={1}
        digits={0}
        marks={[shown.atom_step]}
        hint={p("steps_hint")}
        onChange={(v) => onSetup({ steps: Math.round(clamp(v, STEPS)) })}
      />
      <SliderField
        label={p("bend")}
        unit="°"
        value={setup.bend_deg}
        min={BEND_DEG[0]}
        max={BEND_DEG[1]}
        step={1}
        digits={0}
        marks={[60]}
        hint={p("bend_hint")}
        onChange={(v) => onSetup({ bend_deg: Math.round(clamp(v, BEND_DEG)) })}
      />
      <SliderField
        label={p("zoom")}
        unit=""
        value={setup.zoom}
        min={ZOOM[0]}
        max={ZOOM[1]}
        step={1}
        digits={0}
        hint={p("zoom_hint")}
        onChange={(v) => onSetup({ zoom: Math.round(clamp(v, ZOOM)) })}
      />
      <Figures
        tiles={[
          { key: "edge", label: p("edge_tile"), ...length(shown.edge_mm) },
          { key: "area", label: p("area_tile"), value: shown.area_mm2, digits: 1, unit: "mm²" },
          { key: "area_end", label: p("area_end_tile"), value: shown.area_limit_mm2, digits: 1, unit: "mm²" },
          { key: "piece", label: p("piece_tile"), ...length(shown.piece_mm) },
          { key: "dimension", label: p("dimension_tile"), value: shown.dimension, digits: 3, unit: "" },
        ]}
      />
    </>
  );
}

function KochislandCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kochisland.play.${key}`);
  const [rule, setRule] = useState({ bend_deg: start.bend_deg, zoom: start.zoom });
  const [at, setAt] = useState<number>(start.steps);
  const { running, setRunning } = useRunning({ initially: false });
  const full = at >= STEPS[1];
  const { steps, grown } = workOf(at);
  const setup = useMemo<Setup>(() => ({ ...rule, steps }), [rule, steps]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running && !full, (dt) =>
    setAt((was) => Math.min(STEPS[1], was + dt * (was < DRAWN ? PACE.seen : PACE.unseen))),
  );

  const change = ({ steps: to, ...part }: Partial<Setup>) => {
    if (to !== undefined) {
      // Or the next frame would write over it.
      setRunning(false);
      setAt(to);
    }
    setRule((was) => ({ ...was, ...part }));
  };

  useCheckSetting("kochisland", (setting) => {
    change({
      steps: settingNumber(setting, "steps", start.steps),
      bend_deg: settingNumber(setting, "bend_deg", start.bend_deg),
      zoom: settingNumber(setting, "zoom", start.zoom),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !full} onRunningChange={setRunning} started={at > 0} disabled={full} />
          <RestartButton onClick={() => setAt(0)} onRunningChange={setRunning} />
          <Button
            size="sm"
            variant="secondary"
            disabled={full}
            // The next whole step; one that is still growing is finished.
            onClick={() => change({ steps: Math.floor(at) + 1 })}
          >
            {p("one")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <IslandView setup={setup} shown={shown} grown={grown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
