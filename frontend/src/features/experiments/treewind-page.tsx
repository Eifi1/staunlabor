import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TreewindRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/treewind";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DIAMETER_CM, FOLDS_MS, HEIGHT_M, WIND_MS, figures, type Tree, type TreeFigures } from "./simulate/treewind";
import { SIDE } from "./stage";
import { TreewindComputed, TreewindModel, TreewindTrick } from "./treewind-sections";
import { SceneView } from "./treewind-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Kilometres an hour in a metre a second. */
const KMH = 3.6;
/** How fast the wind rises once started, m/s each second. */
const RISE = 4;
/** The preview's wind, m/s: from `from` up by `span` and again, first seen `ahead` in, the stiff tree down already. */
const PREVIEW = { from: 10, span: 30, ahead: 16 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The tree a check case asks for, over the reader's. */
function treeFrom(current: Tree, setting: CheckSetting): Tree {
  const n = (key: "height_m" | "diameter_cm" | "wind_ms") => settingNumber(setting, key, current[key]);
  return {
    species: setting.species === "spruce" ? "spruce" : "pine",
    roots: setting.roots === "deep" ? "deep" : "shallow",
    height_m: n("height_m"),
    diameter_cm: n("diameter_cm"),
    wind_ms: n("wind_ms"),
  };
}

/**
 * The tree in the wind (`experiments.treewind`): twice the same tree, once with a crown that stays stiff and once with
 * one that folds, and what trunk and roots hold. From the browser port (`simulate/treewind.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TreewindPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.treewind as TreewindRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="treewind"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.treewind.at.storm")}</p>
          <p>{t("experiments.treewind.at.page")}</p>
        </>
      }
      whatHappens={<TreewindModel />}
      computed={<TreewindComputed />}
      sweetSpot={<TreewindTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TreewindPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wind rising over the two trees again and again, for the overview. */
export function TreewindPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.treewind as TreewindRequest | undefined;
  return start ? <PreviewPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, preview = false, paused = false }: { start: Tree } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [risen, setRisen] = useState<number>(PREVIEW.ahead);
  useFrameLoop(running, (dt) => setRisen((r) => (r + RISE * dt) % PREVIEW.span));
  return <SceneView tree={{ ...start, wind_ms: PREVIEW.from + risen }} />;
}

/** The species and how deep it roots. */
function TreeChoices({ tree, onChange }: { tree: Tree; onChange: (next: Partial<Tree>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.treewind.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("species")}
        labelPlacement="above"
        size="sm"
        value={tree.species}
        onChange={(species: Tree["species"]) => onChange({ species })}
        options={(["pine", "spruce"] as const).map((value) => ({ value, label: p(value) }))}
      />
      <ToggleGroup
        label={p("roots")}
        labelPlacement="above"
        size="sm"
        value={tree.roots}
        onChange={(roots: Tree["roots"]) => onChange({ roots })}
        options={(["shallow", "deep"] as const).map((value) => ({ value, label: p(value) }))}
      />
    </div>
  );
}

function TreeSliders({
  tree,
  onWind,
  onChange,
}: {
  tree: Tree;
  onWind: (wind_ms: number) => void;
  onChange: (next: Partial<Tree>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.treewind.play.${key}`);
  return (
    <>
      <SliderField
        label={p("wind")}
        unit="km/h"
        value={KMH * tree.wind_ms}
        min={KMH * WIND_MS[0]}
        max={KMH * WIND_MS[1]}
        step={1}
        digits={0}
        hint={p("wind_hint")}
        onChange={(v) => onWind(clamp(v / KMH, WIND_MS))}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={tree.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT_M) })}
      />
      <SliderField
        label={p("diameter")}
        unit="cm"
        value={tree.diameter_cm}
        min={DIAMETER_CM[0]}
        max={DIAMETER_CM[1]}
        step={1}
        digits={0}
        hint={p("diameter_hint")}
        onChange={(v) => onChange({ diameter_cm: clamp(v, DIAMETER_CM) })}
      />
    </>
  );
}

/** How the two trees fare, in a sentence. */
function useStatus(): (tree: Tree, shown: TreeFigures) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.treewind.play.status.${key}`, o);
  return (tree, shown) => {
    if (tree.wind_ms === 0) return s("calm");
    const kmh = (ms: number) => formatNumber(KMH * ms, 0, locale);
    const [stiffDown, down] = [shown.stiff_load_nm, shown.load_nm].map((load) => load >= shown.limit_nm);
    if (down) {
      const thin = shown.stiff_stands_ms <= FOLDS_MS[0];
      return s(thin ? "thin" : "both_down", { stiff: kmh(shown.stiff_stands_ms), gives: kmh(shown.stands_ms) });
    }
    if (tree.wind_ms <= FOLDS_MS[0]) return s("same");
    const percent = formatNumber((100 * shown.load_nm) / shown.stiff_load_nm, 0, locale);
    return s(stiffDown ? "one_down" : "both_stand", { percent });
  };
}

function TreeTiles({ shown }: { shown: TreeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.treewind.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "stands", label: p("stands"), value: KMH * shown.stands_ms, digits: 0, unit: "km/h" },
        { key: "stiff", label: p("stiff_stands"), value: KMH * shown.stiff_stands_ms, digits: 0, unit: "km/h" },
        { key: "load", label: p("load"), value: shown.load_nm / 1000, digits: 1, unit: "kN m" },
        { key: "stiff_load", label: p("stiff_load"), value: shown.stiff_load_nm / 1000, digits: 1, unit: "kN m" },
        { key: "snap", label: p("snap"), value: shown.snap_nm / 1000, digits: 1, unit: "kN m" },
        { key: "uproot", label: p("uproot"), value: shown.uproot_nm / 1000, digits: 1, unit: "kN m" },
        { key: "push", label: p("push"), value: shown.push_n, digits: 0, unit: "N" },
        { key: "drag", label: p("drag"), value: shown.drag, digits: 2 },
        { key: "area", label: p("area"), value: shown.area_m2, digits: 1, unit: "m²" },
        { key: "stem", label: p("stem"), value: shown.stem_kg, digits: 0, unit: "kg" },
      ]}
    />
  );
}

function TreewindPlay({ start }: { start: TreewindRequest }) {
  const { t } = useTranslation();
  const statusOf = useStatus();
  // It waits for its button: a storm that rises by itself would run away with the slider.
  const { running, setRunning } = useRunning({ initially: false });
  const [tree, setTree] = useState<Tree>(start);
  /** Whether the storm has been let loose: the wind of the start is no storm paused. */
  const [begun, setBegun] = useState(false);
  const shown = useMemo(() => figures(tree), [tree]);
  const done = tree.wind_ms >= WIND_MS[1];

  useFrameLoop(running && !done, (dt) =>
    setTree((now) => ({ ...now, wind_ms: Math.min(WIND_MS[1], now.wind_ms + RISE * dt) })),
  );

  const change = (next: Partial<Tree>) => setTree((now) => ({ ...now, ...next }));
  /** Run at the strongest wind starts from calm. */
  const go = (on: boolean) => {
    if (on && done) change({ wind_ms: 0 });
    if (on) setBegun(true);
    setRunning(on);
  };

  // A check case's "Set it up": the case's tree in the case's wind, held there.
  useCheckSetting("treewind", (setting) => {
    setTree(treeFrom(tree, setting));
    setBegun(false);
    setRunning(false);
    return true;
  });

  const p = (key: string) => t(`experiments.treewind.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={go} started={begun && !done} />
          <RestartButton onClick={() => change({ wind_ms: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TreeChoices tree={tree} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView tree={tree} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(tree, shown)}
          </p>
          <TreeSliders
            tree={tree}
            onWind={(wind_ms) => {
              setRunning(false);
              change({ wind_ms });
            }}
            onChange={change}
          />
          <TreeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
