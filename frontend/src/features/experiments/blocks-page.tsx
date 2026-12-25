import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BlocksRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BlocksComputed, BlocksModel, BlocksTrick } from "./blocks-sections";
import { CircleView, nowOf, SceneView, type Now } from "./blocks-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/blocks";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST_HITS, run, type Blocks, type BlocksFigures, type BlocksRun } from "./simulate/blocks";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the mass ratio, the heavy block's push in m/s, the share of the speed a hit gives back. */
const RATIO = { lowest: 1, highest: 1e10 } as const;
const SPEED = { lowest: 0.1, highest: 2 } as const;
const RESTITUTION = { lowest: 0.8, highest: 1 } as const;
/** How fast the twin's clock runs: a tenth, a quarter of real time, real time. */
const SPEEDS = [0.1, 0.25, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** After the last hit the clock runs on until the heavy block has left the scene (m), at most this long (s). */
const SCENE_END_M = 1.75;
const MOST_TAIL_S = 4;
/** The preview's rest at the end before it pushes again, s. */
const PREVIEW_REST_S = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The blocks a check case asks for, over the reader's. */
function setupFrom(current: Blocks, setting: CheckSetting): Blocks {
  const n = (key: keyof Blocks) => settingNumber(setting, key, current[key]);
  return { ratio: n("ratio"), speed_m_s: n("speed_m_s"), restitution: n("restitution") };
}

/** Where the twin's clock stops: once the heavy block has left the scene after the last hit, or a
 *  second after the hits that never end were stopped. */
function endOf(course: BlocksRun): number {
  const last = course.times_s.length - 1;
  const done = course.times_s[last];
  const v = course.heavy_m_s[last];
  if (course.outcome !== "apart" || v <= 0) return done + 1;
  return done + Math.min(MOST_TAIL_S, Math.max(0.5, (SCENE_END_M - course.heavy_m[last]) / v));
}

/**
 * Two blocks count π (`experiments.blocks`): a light block between a wall and
 * a heavy one pushed towards it, every hit counted, from the browser port
 * (`simulate/blocks.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function BlocksPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.blocks as BlocksRequest | undefined) ?? null;
  const [chosen, setBlocks] = useState<Blocks | null>(null);
  const blocks = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="blocks"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.blocks.at.blocks")}</p>
          <p>{t("experiments.blocks.at.try")}</p>
        </>
      }
      whatHappens={<BlocksModel />}
      computed={<BlocksComputed />}
      sweetSpot={<BlocksTrick blocks={blocks} />}
    >
      {defaults.isPending || !blocks ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BlocksPlay blocks={blocks} onBlocks={setBlocks} />
      )}
    </ExhibitFrame>
  );
}

/** The page's blocks pushed again and again, for the overview. */
export function BlocksPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blocks as BlocksRequest | undefined;
  return start ? <BlocksPlay blocks={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the push coming, the hits so far, and how it ended. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  blocks: Blocks,
  shown: BlocksFigures,
  now: Now,
  done: boolean,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.blocks.play.status.${key}`, o);
  if (!done) return now.hits === 0 ? s("coming", { v: n(blocks.speed_m_s, 2) }) : s("hits", { n: n(now.hits, 0) });
  if (shown.outcome === "pinched") return s("pinched", { n: n(now.hits, 0), t: n(shown.last_s, 2) });
  if (shown.outcome === "beyond") return s("beyond", { n: n(MOST_HITS, 0) });
  const values = { n: n(now.hits, 0), v: n(shown.heavy_end_m_s, 3), u: n(shown.light_end_m_s, 3) };
  return s(Math.abs(shown.light_end_m_s) < 1e-9 ? "apart_rest" : "apart", values);
}

/** A quantity in the unit of its size: the value scaled, the unit, and the digits it keeps. */
function sized(value: number, units: readonly (readonly [number, string])[]): Pick<Tile, "value" | "unit" | "digits"> {
  const [factor, unit] = units.find(([f]) => Math.abs(value) >= f) ?? units[units.length - 1];
  const scaled = value / factor;
  return { value: scaled, unit, digits: Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2 };
}

const LENGTHS = [
  [1, "m"],
  [0.01, "cm"],
  [1e-3, "mm"],
  [1e-6, "µm"],
  [1e-9, "nm"],
] as const;
const TIMES = [
  [1, "s"],
  [1e-3, "ms"],
  [1e-6, "µs"],
  [1e-9, "ns"],
  [1e-12, "ps"],
] as const;
const SPEEDS_M_S = [
  [1000, "km/s"],
  [1, "m/s"],
] as const;

/** Decimals enough to show a small angle, or a threshold close to 1. */
const digitsFor = (small: number) => Math.max(2, Math.ceil(-Math.log10(Math.max(small, 1e-12))) + 1);

/** The figures beside the play. */
function BlocksFiguresTiles({ shown }: { shown: BlocksFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.blocks.play.${key}`);
  const degrees = (shown.angle_rad * 180) / Math.PI;
  const endless = shown.outcome === "pinched" ? p("endless") : shown.outcome === "beyond" ? p("too_many") : undefined;
  return (
    <Figures
      tiles={[
        { key: "hits", label: p("hits_tile"), value: shown.hits, digits: 0, note: endless },
        { key: "formula", label: p("formula_tile"), value: shown.formula_hits, digits: 0 },
        { key: "estimate", label: p("estimate_tile"), value: shown.estimate, digits: 2 },
        { key: "angle", label: p("angle_tile"), value: degrees, digits: digitsFor(degrees), unit: "°" },
        { key: "nearest", label: p("nearest_tile"), ...sized(shown.nearest_m, LENGTHS) },
        { key: "fastest", label: p("fastest_tile"), ...sized(shown.fastest_m_s, SPEEDS_M_S) },
        { key: "shortest", label: p("shortest_tile"), ...sized(shown.shortest_s, TIMES) },
        {
          key: "collapse",
          label: p("collapse_tile"),
          value: shown.collapse_below,
          digits: Math.max(3, digitsFor(1 - shown.collapse_below)),
        },
        { key: "kept", label: p("kept_tile"), value: 100 * shown.kept, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** The mass ratio, the push and the loss, what is happening and the figures, in the column beside the views. */
function BlocksControls({
  blocks,
  onBlocks,
  shown,
  status,
}: {
  blocks: Blocks;
  onBlocks: (next: Blocks) => void;
  shown: BlocksFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.blocks.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ratio")}
        unit=""
        value={blocks.ratio}
        min={RATIO.lowest}
        max={RATIO.highest}
        step={1}
        digits={0}
        log
        marks={[1, 100, 1e4, 1e6, 1e8, 1e10]}
        hint={p("ratio_hint")}
        readoutClassName="w-40"
        onChange={(v) => onBlocks({ ...blocks, ratio: clamp(v, RATIO.lowest, RATIO.highest) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={blocks.speed_m_s}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={0.05}
        digits={2}
        marks={[0.5]}
        hint={p("speed_hint")}
        onChange={(v) => onBlocks({ ...blocks, speed_m_s: clamp(v, SPEED.lowest, SPEED.highest) })}
      />
      <SliderField
        label={p("restitution")}
        unit=""
        value={blocks.restitution}
        min={RESTITUTION.lowest}
        max={RESTITUTION.highest}
        step={0.001}
        digits={3}
        marks={[0.9, 1]}
        hint={p("restitution_hint")}
        onChange={(v) => onBlocks({ ...blocks, restitution: clamp(v, RESTITUTION.lowest, RESTITUTION.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <BlocksFiguresTiles shown={shown} />
    </>
  );
}

function BlocksPlay({
  blocks,
  onBlocks,
  preview = false,
  paused = false,
}: { blocks: Blocks; onBlocks?: (next: Blocks) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const course = useMemo(() => run(blocks), [blocks]);
  const shown = useMemo(() => figures(blocks, course), [blocks, course]);
  const end = endOf(course);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt) % (end + PREVIEW_REST_S));
      return;
    }
    // The page's clock stops where the run ends: the heavy block gone, or the blocks pinched.
    const next = clock + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Any change pushes the heavy block afresh; for a reader who asked for reduced motion it goes
   *  straight to the end, every hit counted (`Infinity`: the end of whatever run the change makes). */
  const change = (next: Blocks) => {
    onBlocks?.(next);
    const moving = startsRunning();
    setClock(moving ? 0 : Infinity);
    setRunning(moving);
  };

  // A check case's "Set it up": its ratio, push and loss, the heavy block pushed afresh.
  useCheckSetting("blocks", (setting) => {
    if (preview || !onBlocks) return false;
    change(setupFrom(blocks, setting));
    return true;
  });

  const now = nowOf(blocks, course, Math.min(clock, end));
  const scene = <SceneView blocks={blocks} now={now} />;
  if (preview || !onBlocks) return scene;

  const p = (key: string) => t(`experiments.blocks.play.${key}`);
  /** Push again where the run has already ended. */
  const go = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };
  const status = statusOf(t, blocks, shown, now, clock >= end, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl space-y-3`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xs space-y-2">
            <CircleView blocks={blocks} course={course} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("circle_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BlocksControls blocks={blocks} onBlocks={change} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
