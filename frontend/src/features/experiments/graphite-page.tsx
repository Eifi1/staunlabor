import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GraphiteRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/graphite";
import { ExhibitFrame } from "./exhibit-frame";
import { GraphiteComputed, GraphiteModel, GraphiteTrick } from "./graphite-sections";
import { BoxView, ExhibitView, ForcesChart, RestsChart, type Scene } from "./graphite-views";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  EDGE_MAX_M,
  EDGE_MIN_M,
  FLOOR_NAMES,
  RING_HIGH_M,
  RING_LOW_M,
  figures,
  rest,
  window as floatWindow,
  type Floor,
  type GraphiteFigures,
  type Levitator,
} from "./simulate/graphite";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The reader's exhibit: the cube, the floor, the ring's height; whether the
 *  cube clings to the lid; whether it has floated yet. */
interface Play {
  setup: GraphiteRequest;
  stuck: boolean;
  floated: boolean;
}

/** "1 mm lower" and "1 mm higher". */
const NUDGE_M = 0.001;
/** The preview's ring sweeps through the window and past it: its middle, its reach, m; one sweep, s. */
const SWEEP = { middle: 0.118, reach: 0.0095, period: 10 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const levitatorOf = (s: GraphiteRequest): Levitator => ({ edge_m: s.edge_m, floor: s.floor });
const sceneOf = (s: GraphiteRequest, stuck: boolean): Scene => ({
  lev: levitatorOf(s),
  ringM: s.ring_m,
  f: figures(levitatorOf(s), s.ring_m, stuck),
});

/** The play `next` leads to: stuck to the lid while the ring still holds it there. */
function moved(play: Play, setup: GraphiteRequest): Play {
  const state = rest(levitatorOf(setup), setup.ring_m, play.stuck).state;
  return { setup, stuck: state === "sticks", floated: play.floated || state === "floats" };
}

/** The setup a check case asks for, over the reader's; its cube starts loose. */
function setupFrom(current: GraphiteRequest, setting: CheckSetting): GraphiteRequest {
  const floor = FLOOR_NAMES.find((name) => name === setting.floor) ?? current.floor;
  return {
    edge_m: settingNumber(setting, "edge_m", current.edge_m),
    floor,
    ring_m: settingNumber(setting, "ring_m", current.ring_m),
  };
}

/**
 * Floating over graphite (`experiments.graphite`): a magnet cube in a box with
 * a graphite floor under a ring magnet lies, floats or sticks to the lid as the
 * ring comes down, from the browser port (`simulate/graphite.ts`, held to the
 * engine by `simulate.test.ts`). No route: the exhibit comes with the defaults.
 */
export function GraphitePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.graphite ?? null;
  const [chosen, setChosen] = useState<Play | null>(null);
  const held = useHeld();
  const play = chosen ?? (start ? { setup: start, stuck: false, floated: false } : null);
  const change = (setup: GraphiteRequest, loose = false) => {
    if (!play) return;
    const next = moved(loose ? { ...play, stuck: false } : play, setup);
    // Tried: it has floated, and the ring has taken it out of the window again.
    if (next.floated && rest(levitatorOf(setup), setup.ring_m, next.stuck).state !== "floats") held.show();
    setChosen(next);
  };
  useCheckSetting("graphite", (setting) => {
    if (!play) return false;
    change(setupFrom(play.setup, setting), true);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="graphite"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.graphite.at.box")}</p>
          <p>{t("experiments.graphite.at.ring")}</p>
          <p>{t("experiments.graphite.at.why")}</p>
        </>
      }
      whatHappens={<GraphiteModel />}
      computed={<GraphiteComputed />}
      sweetSpot={play ? <GraphiteTrick scene={sceneOf(play.setup, play.stuck)} /> : null}
    >
      {defaults.isPending || !play ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <GraphitePlay play={play} onSetup={change} held={held} />
          <WidgetCard title={t("experiments.graphite.forces.title")} hint={t("experiments.graphite.forces.hint")}>
            <ForcesChart scene={sceneOf(play.setup, play.stuck)} />
          </WidgetCard>
        </>
      )}
    </ExhibitFrame>
  );
}

/** The box as the ring sweeps through the window and past it, again and again, for the overview. */
export function GraphitePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.graphite;
  return start ? <SweptBox start={start} paused={paused} /> : <PreviewPending />;
}

function SweptBox({ start, paused }: { start: GraphiteRequest; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [sweep, setSweep] = useState({ clock: 0, stuck: false });
  useFrameLoop(running, (dt) =>
    setSweep((s) => {
      const clock = s.clock + dt;
      const ring = SWEEP.middle + SWEEP.reach * Math.cos((2 * Math.PI * clock) / SWEEP.period);
      return { clock, stuck: rest(levitatorOf(start), ring, s.stuck).state === "sticks" };
    }),
  );
  const ring = SWEEP.middle + SWEEP.reach * Math.cos((2 * Math.PI * sweep.clock) / SWEEP.period);
  const scene = sceneOf({ ...start, ring_m: ring }, sweep.stuck);
  const label = useLabeller();
  return <BoxView scene={scene} label={label(scene, "label_box")} />;
}

/** The drawings' names: where the ring stands and what the cube does. */
function useLabeller(): (scene: Scene, key: "label_whole" | "label_box") => string {
  const { t } = useTranslation();
  const locale = useLocale();
  return (scene, key) =>
    t(`experiments.graphite.view.${key}`, {
      ring: formatNumber(scene.ringM * 1000, 1, locale),
      gap: formatNumber(scene.f.gap_m * 1000, 2, locale),
      state: t(`experiments.graphite.view.states.${scene.f.state}`),
    });
}

function GraphitePlay({ play, onSetup, held }: { play: Play; onSetup: (next: GraphiteRequest) => void; held: Held }) {
  const { t } = useTranslation();
  const label = useLabeller();
  const scene = sceneOf(play.setup, play.stuck);
  const p = (key: string) => t(`experiments.graphite.play.${key}`);
  const nudge = (by: number) =>
    onSetup({
      ...play.setup,
      ring_m: clamp(Math.round((play.setup.ring_m + by) * 1e4) / 1e4, RING_LOW_M, RING_HIGH_M),
    });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => nudge(-NUDGE_M)}
            disabled={play.setup.ring_m <= RING_LOW_M}
          >
            <ChevronDown className="size-4" aria-hidden />
            {p("lower")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => nudge(NUDGE_M)}
            disabled={play.setup.ring_m >= RING_HIGH_M}
          >
            <ChevronUp className="size-4" aria-hidden />
            {p("higher")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("floor")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={play.setup.floor}
            onChange={(v: Floor) => onSetup({ ...play.setup, floor: v })}
            options={FLOOR_NAMES.map((name) => ({ value: name, label: p(`floors.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {/* The whole sticks on a phone, the box docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <ExhibitView scene={scene} label={label(scene, "label_whole")} />
              <BoxView scene={scene} label={label(scene, "label_box")} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PlaySliders setup={play.setup} onSetup={onSetup} />
          <Status f={scene.f} />
          <PlayFigures f={scene.f} />
        </div>
      </div>
      <HeldAnswer held={held}>
        <WindowAnswer scene={scene} />
      </HeldAnswer>
    </WidgetCard>
  );
}

/** The ring's height and the cube's edge. */
function PlaySliders({ setup, onSetup }: { setup: GraphiteRequest; onSetup: (next: GraphiteRequest) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.graphite.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ring")}
        unit="mm"
        value={setup.ring_m * 1000}
        min={RING_LOW_M * 1000}
        max={RING_HIGH_M * 1000}
        step={0.1}
        digits={1}
        marks={[160]}
        hint={p("ring_hint")}
        onChange={(mm) => onSetup({ ...setup, ring_m: clamp(mm, RING_LOW_M * 1000, RING_HIGH_M * 1000) / 1000 })}
      />
      <SliderField
        label={p("edge")}
        unit="mm"
        value={setup.edge_m * 1000}
        min={EDGE_MIN_M * 1000}
        max={EDGE_MAX_M * 1000}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("edge_hint")}
        onChange={(mm) => onSetup({ ...setup, edge_m: clamp(mm, EDGE_MIN_M * 1000, EDGE_MAX_M * 1000) / 1000 })}
      />
    </>
  );
}

/** What the cube does, in words. */
function Status({ f }: { f: GraphiteFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const mN = (v: number) => formatNumber(v * 1000, 2, locale);
  const words = t(`experiments.graphite.play.status.${f.state}`, {
    gap: formatNumber(f.gap_m * 1000, 2, locale),
    pull: mN(f.pull_n),
    push: mN(f.push_n),
    weight: mN(f.weight_n),
  });
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {words}
    </p>
  );
}

/** The play's figures: the gap, the three forces, the field, the two bounces. */
function PlayFigures({ f }: { f: GraphiteFigures }) {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.graphite.figures.${key}`);
  const tiles: Tile[] = [
    { key: "gap", label: n("gap"), value: f.gap_m * 1000, digits: 2, unit: "mm" },
    { key: "pull", label: n("pull"), value: f.pull_n * 1000, digits: 2, unit: "mN" },
    { key: "push", label: n("push"), value: f.push_n * 1000, digits: 2, unit: "mN" },
    { key: "weight", label: n("weight"), value: f.weight_n * 1000, digits: 2, unit: "mN" },
    { key: "field", label: n("field"), value: f.field_t * 1000, digits: 2, unit: "mT" },
    { key: "vertical", label: n("vertical"), value: f.vertical_hz, digits: 1, unit: "Hz" },
    { key: "sideways", label: n("sideways"), value: f.sideways_hz, digits: 2, unit: "Hz" },
  ];
  return <Figures tiles={tiles} />;
}

/** The answer: the ring's heights where the cube floats, how high it gets, where a stuck one lets go; the chart. */
function WindowAnswer({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const w = floatWindow(scene.lev);
  const n = (key: string) => t(`experiments.graphite.window.${key}`);
  const tiles: Tile[] = [
    { key: "width", label: n("width"), value: w.width_m * 1000, digits: 2, unit: "mm" },
    { key: "lift", label: n("lift"), value: w.lift_m * 1000, digits: 2, unit: "mm" },
    { key: "jump", label: n("jump"), value: w.jump_m * 1000, digits: 2, unit: "mm" },
    { key: "top", label: n("top"), value: (w.top_m - scene.lev.edge_m / 2) * 1000, digits: 2, unit: "mm" },
    { key: "release", label: n("release"), value: w.release_m * 1000, digits: 2, unit: "mm" },
  ];
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-secondary">{n("says")}</p>
      <Figures tiles={tiles} />
      <figure className="space-y-1">
        <RestsChart scene={scene} state={scene.f.state} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.graphite.rests.caption")}
        </figcaption>
      </figure>
    </div>
  );
}
