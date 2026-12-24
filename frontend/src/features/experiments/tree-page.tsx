import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TreeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tree";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, suctionM, type Tree, type TreeFigures } from "./simulate/tree";
import { SIDE } from "./stage";
import { TreeComputed, TreeModel, TreeTrick } from "./tree-sections";
import { PullChart, SceneView } from "./tree-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the height in m, the evaporation in % of a redwood's noon, the soil's pull in bar,
 *  the narrowest tube in µm, the pore in nm. */
const HEIGHT_M = { lowest: 5, highest: 200 } as const;
const EVAPORATION = { lowest: 0, highest: 200 } as const;
const SOIL_BAR = { lowest: 0, highest: 15 } as const;
const TIP_UM = { lowest: 3, highest: 12 } as const;
const PORE_NM = { lowest: 2, highest: 200 } as const;
/** The film: a drop's whole way in twelve seconds at a redwood's noon, slower or faster as it evaporates. */
const FILM_S = 12;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * How the water gets up the tree (`experiments.tree`): a redwood whose leaves
 * pull at threads of water, the pull up its trunk and at every height, and where
 * the threads give. From the browser port (`simulate/tree.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TreePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tree as TreeRequest | undefined) ?? null;
  const [chosen, setTree] = useState<Tree | null>(null);
  const tree = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="tree"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tree.at.tree")}</p>
          <p>{t("experiments.tree.at.try")}</p>
          <p>{t("experiments.tree.at.thread")}</p>
        </>
      }
      whatHappens={<TreeModel />}
      computed={<TreeComputed />}
      sweetSpot={<TreeTrick tree={start} />}
    >
      {defaults.isPending || !tree ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TreePlay tree={tree} onTree={setTree} />
      )}
    </ExhibitFrame>
  );
}

/** The page's tree at noon, its drops on their way up, for the overview. */
export function TreePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tree as TreeRequest | undefined;
  return start ? <TreePlay tree={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the threads hang still, pull, slip from their pores or tear. */
function statusOf(say: Say, tree: Tree, f: TreeFigures, locale: string): string {
  const n = (v: number) => formatNumber(v, 1, locale);
  const pulls = { top: n(f.top_bar), bears: n(f.bears_bar), weight: n(f.weight_bar) };
  if (f.state === "slips") return say("slips", pulls);
  if (f.state === "tears") return say(tree.evaporation > 0 ? "tears_day" : "tears_night", pulls);
  const held = say(tree.evaporation > 0 ? "pulls" : "still", pulls);
  // What a pump could do: as much as the weight of the water it lifts at most.
  return f.top_bar > (suctionM() * 9.81) / 100 ? `${held} ${say("no_pump")}` : held;
}

function tilesOf(p: (key: string) => string, f: TreeFigures): Tile[] {
  return [
    { key: "top", label: p("top_tile"), value: f.top_bar, digits: 1, unit: "bar" },
    { key: "weight", label: p("weight_tile"), value: f.weight_bar, digits: 1, unit: "bar" },
    { key: "friction", label: p("friction_tile"), value: f.friction_bar, digits: 1, unit: "bar" },
    { key: "night", label: p("night_tile"), value: f.night_bar, digits: 1, unit: "bar" },
    {
      key: "limit",
      label: p("limit_tile"),
      // Rounded down: at the next metre the threads give.
      value: f.limit_m === null ? null : Math.floor(f.limit_m),
      digits: 0,
      unit: "m",
      note: f.limit_m === null ? p("no_limit") : undefined,
    },
    {
      key: "climb",
      label: p("climb_tile"),
      value: f.climb_days,
      digits: f.climb_days !== null && f.climb_days < 10 ? 1 : 0,
      unit: p("days"),
      note: f.climb_days === null ? p("still_note") : undefined,
    },
    { key: "foot", label: p("foot_tile"), value: f.base_um, digits: 0, unit: "µm" },
    { key: "narrow", label: p("narrow_tile"), value: f.narrow_cm, digits: 1, unit: "cm" },
  ];
}

/** The tree, the day, the soil and the wood, what is seen and the figures, in the column beside the views. */
function TreeControls({ tree, onTree, f }: { tree: Tree; onTree: (next: Tree) => void; f: TreeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.tree.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={tree.height_m}
        min={HEIGHT_M.lowest}
        max={HEIGHT_M.highest}
        step={1}
        digits={0}
        marks={[10, 116]}
        hint={p("height_hint")}
        onChange={(v) => onTree({ ...tree, height_m: clamp(v, HEIGHT_M.lowest, HEIGHT_M.highest) })}
      />
      <SliderField
        label={p("evaporation")}
        unit="%"
        value={tree.evaporation * 100}
        min={EVAPORATION.lowest}
        max={EVAPORATION.highest}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("evaporation_hint")}
        onChange={(v) => onTree({ ...tree, evaporation: clamp(v, EVAPORATION.lowest, EVAPORATION.highest) / 100 })}
      />
      <SliderField
        label={p("soil")}
        unit="bar"
        value={tree.soil_bar}
        min={SOIL_BAR.lowest}
        max={SOIL_BAR.highest}
        step={0.5}
        digits={1}
        marks={[3]}
        hint={p("soil_hint")}
        onChange={(v) => onTree({ ...tree, soil_bar: clamp(v, SOIL_BAR.lowest, SOIL_BAR.highest) })}
      />
      <SliderField
        label={p("tip")}
        unit="µm"
        value={tree.tip_um}
        min={TIP_UM.lowest}
        max={TIP_UM.highest}
        step={0.02}
        digits={2}
        marks={[5.62]}
        hint={p("tip_hint")}
        onChange={(v) => onTree({ ...tree, tip_um: clamp(v, TIP_UM.lowest, TIP_UM.highest) })}
      />
      <SliderField
        label={p("pore")}
        unit="nm"
        value={tree.pore_nm}
        min={PORE_NM.lowest}
        max={PORE_NM.highest}
        step={1}
        digits={0}
        log
        marks={[10]}
        hint={p("pore_hint")}
        onChange={(v) => onTree({ ...tree, pore_nm: clamp(v, PORE_NM.lowest, PORE_NM.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.tree.play.status.${key}`, o), tree, f, locale)}
      </p>
      <Figures tiles={tilesOf(p, f)} />
    </>
  );
}

function TreePlay({
  tree,
  onTree,
  preview = false,
  paused = false,
}: { tree: Tree; onTree?: (next: Tree) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // How many of a drop's ways the film has shown, the trunk's drops and both lenses drawn from it.
  const [phase, setPhase] = useState(0);
  const f = useMemo(() => figures(tree), [tree]);
  const flows = f.state === "holds" && tree.evaporation > 0;

  useFrameLoop(running && flows, (dt) => setPhase((now) => now + (dt * tree.evaporation) / FILM_S));

  // A check case's "Set it up": its tree, day, soil and wood.
  useCheckSetting("tree", (setting) => {
    if (preview || !onTree) return false;
    const n = (key: keyof Tree) => settingNumber(setting, key, tree[key]);
    onTree({
      height_m: n("height_m"),
      evaporation: n("evaporation"),
      soil_bar: n("soil_bar"),
      tip_um: n("tip_um"),
      pore_nm: n("pore_nm"),
    });
    return true;
  });

  const scene = <SceneView tree={tree} shown={f} phase={phase} />;
  if (preview || !onTree) return scene;

  const p = (key: string) => t(`experiments.tree.play.${key}`);
  const limit = f.limit_m;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={phase > 0} />
          <Button variant="secondary" size="sm" onClick={() => onTree({ ...tree, evaporation: 0 })}>
            {p("night")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onTree({ ...tree, evaporation: 1 })}>
            {p("noon")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={limit === null || limit < HEIGHT_M.lowest}
            onClick={() => limit !== null && onTree({ ...tree, height_m: Math.floor(limit) })}
          >
            {p("to_limit")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PullChart tree={tree} shown={f} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tree.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TreeControls tree={tree} onTree={onTree} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
