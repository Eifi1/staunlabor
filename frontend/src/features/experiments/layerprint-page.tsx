import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LayerprintRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/layerprint";
import { ExhibitFrame } from "./exhibit-frame";
import { LayerprintComputed, LayerprintModel, LayerprintTrick } from "./layerprint-sections";
import { Legend, SectionView, ThreadView } from "./layerprint-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DIAMETER_MM,
  figures,
  LAYER_MM,
  rims,
  WALL_MM,
  WAYS,
  WIDTH_MM,
  type LayerprintFigures,
  type Setup,
  type Support,
} from "./simulate/layerprint";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.layerprint.play.status",
  widest: {
    carried: { n: "000" },
    holds: { n: "000" },
    resting: { n: "000" },
  },
};

/** A print runs through in so many seconds, however long the printer would take. */
const RUN_S = 16;
/** The preview: a ball every so many seconds, printed in the first of them; it starts with a ball half done. */
const PREVIEW = { round_s: 11, print_s: 8, start_s: 4 } as const;
const SUPPORTS: readonly Support[] = ["on", "off"];
/** A step under this rounds to 0.00 mm: the thread lies as good as wholly on the one beneath. */
const HARDLY_MM = 0.005;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** Two digits that say something, for weights from milligrams to a hundred grams. */
function gramDigits(grams: number): number {
  if (grams === 0) return 0;
  if (grams >= 10) return 1;
  return grams >= 0.1 ? 2 : 4;
}

/**
 * The hollow ball from a 3D printer (`experiments.layerprint`): a ball grows layer by layer, and the page tells which threads find
 * nothing beneath them; from the browser port (`simulate/layerprint.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function LayerprintPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.layerprint as LayerprintRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="layerprint"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.layerprint.at.printer")}</p>
          <p>{t("experiments.layerprint.at.here")}</p>
        </>
      }
      whatHappens={<LayerprintModel />}
      computed={<LayerprintComputed />}
      sweetSpot={<LayerprintTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LayerprintCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ball grows, whole and then in halves, for the overview. */
export function LayerprintPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState<number>(PREVIEW.start_s);
  const defaults = useExperimentsDefaults();
  useFrameLoop(running, (dt) => setTime((before) => before + dt));
  const start = (defaults.data?.layerprint as LayerprintRequest | undefined) ?? null;
  const way = WAYS[Math.floor(time / PREVIEW.round_s) % WAYS.length];
  const layers = useMemo(() => (start ? rims({ ...start, way }) : []), [start, way]);
  if (!start) return <PreviewPending />;
  const done_pct = Math.min(100, (100 * (time % PREVIEW.round_s)) / PREVIEW.print_s);
  const setup: Setup = { ...start, way, done_pct };
  return <SectionView setup={setup} shown={figures(setup)} rims={layers} />;
}

/** Which line tells what the last layer does; its words are `experiments.layerprint.play.status.<key>`. */
function statusKey(setup: Setup, shown: LayerprintFigures): string {
  const step = shown.step_mm ?? 0;
  if (shown.printed === 0) return "start";
  if (shown.printed === shown.layers) return setup.support === "off" ? "done_off" : `done_${setup.way}`;
  if (shown.printed === 1) return "first";
  if ((shown.held ?? 1) < 0.5) return setup.support === "on" ? "carried" : "sags";
  return step < HARDLY_MM ? "resting" : "holds";
}

/** The line itself and what the print comes to. */
function Outcome({ setup, shown }: { setup: Setup; shown: LayerprintFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.layerprint.play.${key}`);
  const support = shown.outside_g + shown.inside_g;
  const values: Record<string, string> = {
    n: formatNumber(shown.printed, 0, locale),
    all: formatNumber(shown.layers, 0, locale),
    step: formatNumber(shown.step_mm ?? 0, 2, locale),
    hung: formatNumber(shown.hung, 0, locale),
    inside: formatNumber(shown.inside_g, gramDigits(shown.inside_g), locale),
  };
  return (
    <>
      <StatusLine room={ROOM}>{t(`experiments.layerprint.play.status.${statusKey(setup, shown)}`, values)}</StatusLine>
      <Figures
        tiles={[
          {
            key: "held",
            label: p("tiles.held"),
            value: shown.held === null ? null : 100 * shown.held,
            digits: 0,
            unit: "%",
          },
          { key: "ridge", label: p("tiles.ridge"), value: shown.ridge_mm, digits: 2, unit: "mm" },
          { key: "limit", label: p("tiles.limit"), value: shown.limit_deg, digits: 1, unit: "°" },
          { key: "hanging", label: p("tiles.hanging"), value: shown.hanging, digits: 0, unit: "" },
          { key: "wall", label: p("tiles.wall"), value: shown.wall_g, digits: 1, unit: "g" },
          { key: "support", label: p("tiles.support"), value: support, digits: gramDigits(support), unit: "g" },
          { key: "filament", label: p("tiles.filament"), value: shown.filament_m, digits: 1, unit: "m" },
          { key: "minutes", label: p("tiles.minutes"), value: shown.minutes, digits: 0, unit: "min" },
        ]}
      />
    </>
  );
}

/** How far the print has come, the layers and the thread, the ball and its wall. */
function Sliders({
  setup,
  onSetup,
  onHold,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.layerprint.play.${key}`);
  return (
    <>
      {/* Whoever is in this field stops the print, or the next frame would write over what he types. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("done")}
          unit="%"
          value={setup.done_pct}
          min={0}
          max={100}
          step={0.5}
          digits={1}
          hint={p("done_hint")}
          onChange={(v) => onSetup({ done_pct: clamp(v, [0, 100]) })}
        />
      </div>
      <SliderField
        label={p("layer")}
        unit="mm"
        value={setup.layer_mm}
        min={LAYER_MM[0]}
        max={LAYER_MM[1]}
        step={0.01}
        digits={2}
        hint={p("layer_hint")}
        onChange={(v) => onSetup({ layer_mm: clamp(v, LAYER_MM) })}
      />
      <SliderField
        label={p("width")}
        unit="mm"
        value={setup.width_mm}
        min={WIDTH_MM[0]}
        max={WIDTH_MM[1]}
        step={0.01}
        digits={2}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ width_mm: clamp(v, WIDTH_MM) })}
      />
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={setup.diameter_mm}
        min={DIAMETER_MM[0]}
        max={DIAMETER_MM[1]}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ diameter_mm: clamp(v, DIAMETER_MM) })}
      />
      <SliderField
        label={p("wall")}
        unit="mm"
        value={setup.wall_mm}
        min={WALL_MM[0]}
        max={WALL_MM[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onSetup({ wall_mm: clamp(v, WALL_MM) })}
      />
    </>
  );
}

function LayerprintCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.layerprint.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const { running, setRunning } = useRunning({ initially: false });
  const { done_pct, ...build } = setup;
  const full = done_pct >= 100;
  const { way, diameter_mm, wall_mm, layer_mm, width_mm, support } = build;
  const layers = useMemo(
    () => rims({ way, diameter_mm, wall_mm, layer_mm, width_mm, support, done_pct: 0 }),
    [way, diameter_mm, wall_mm, layer_mm, width_mm, support],
  );
  const shown = figures(setup);

  useFrameLoop(running && !full, (dt) =>
    setSetup((before) => ({ ...before, done_pct: Math.min(100, before.done_pct + (100 * dt) / RUN_S) })),
  );

  const change = (part: Partial<Setup>) => {
    // Or the next frame would write over it.
    if (part.done_pct !== undefined) setRunning(false);
    setSetup((before) => ({ ...before, ...part }));
  };

  useCheckSetting("layerprint", (setting) => {
    change({
      way: WAYS.find((one) => one === setting.way) ?? start.way,
      diameter_mm: settingNumber(setting, "diameter_mm", start.diameter_mm),
      wall_mm: settingNumber(setting, "wall_mm", start.wall_mm),
      layer_mm: settingNumber(setting, "layer_mm", start.layer_mm),
      width_mm: settingNumber(setting, "width_mm", start.width_mm),
      support: SUPPORTS.find((one) => one === setting.support) ?? start.support,
      done_pct: settingNumber(setting, "done_pct", start.done_pct),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !full}
            onRunningChange={setRunning}
            started={done_pct > 0}
            disabled={full}
          />
          <RestartButton
            onClick={() => setSetup((before) => ({ ...before, done_pct: 0 }))}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={way}
            onChange={(v: string) => {
              const next = WAYS.find((one) => one === v);
              if (next) change({ way: next });
            }}
            options={WAYS.map((one) => ({ value: one, label: p(`ways.${one}`) }))}
          />
          <ToggleGroup
            label={p("support")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={support}
            onChange={(v: string) => {
              const next = SUPPORTS.find((one) => one === v);
              if (next) change({ support: next });
            }}
            options={SUPPORTS.map((one) => ({ value: one, label: p(`supports.${one}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <SectionView setup={setup} shown={shown} rims={layers} />
            <figcaption className="text-center text-caption text-muted">{p("caption_section")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ThreadView setup={setup} shown={shown} rims={layers} />
            <figcaption className="text-center text-caption text-muted">{p("caption_threads")}</figcaption>
          </figure>
          <Legend />
        </div>
        <div className={SIDE.column}>
          <Outcome setup={setup} shown={shown} />
          <Sliders setup={setup} onSetup={change} onHold={() => setRunning(false)} />
        </div>
      </div>
    </WidgetCard>
  );
}
