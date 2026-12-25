import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SamegreyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/samegrey";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SamegreyComputed, SamegreyModel, SamegreyTrick } from "./samegrey-sections";
import { RampView, SceneView } from "./samegrey-views";
import { figures, ROUNDS, type SamegreyFigures, type Scene, type SceneKind } from "./simulate/samegrey";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, within the engine's; the two grounds' never meet. */
const PATCH = { lowest: 40, highest: 220 } as const;
const DARK = { lowest: 0, highest: 110 } as const;
const LIGHT = { lowest: 150, highest: 255 } as const;
const WEIGHT_PCT = { lowest: 0, highest: 100 } as const;
const SPREAD = { lowest: 0.2, highest: 4 } as const;
const HEIGHT = { lowest: 0.5, highest: 4 } as const;
/** The preview: open for so long, then covered, a slide between, in seconds. */
const PREVIEW = { open: 4, slide: 0.6, covered: 1.8 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** Free: everything told. Matching: the left patch's grey is kept back. Judged: the match is told. */
type Phase = "free" | "matching" | "judged";

/**
 * The same grey twice (`experiments.samegrey`): two equal patches in different surroundings, a
 * sheet that covers the surroundings, and a match the visitor makes by eye, told afterwards beside
 * what a simple filter would ask for, from the browser port (`simulate/samegrey.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults; the match stays on
 * the page.
 */
export function SamegreyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.samegrey as SamegreyRequest | undefined) ?? null;
  const [chosen, setScene] = useState<Scene | null>(null);
  const scene = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="samegrey"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.samegrey.at.patches")}</p>
          <p>{t("experiments.samegrey.at.match")}</p>
          <p>{t("experiments.samegrey.at.history")}</p>
        </>
      }
      whatHappens={<SamegreyModel />}
      computed={<SamegreyComputed />}
      sweetSpot={<SamegreyTrick scene={start} />}
    >
      {defaults.isPending || !scene ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SamegreyPlay scene={scene} onScene={setScene} />
      )}
    </ExhibitFrame>
  );
}

/** The two patches, now and then covered but for themselves, for the overview. */
export function SamegreyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.samegrey as SamegreyRequest | undefined;
  return start ? <PreviewRun scene={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ scene, paused }: { scene: Scene; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const { open, slide, covered } = PREVIEW;
  const at = clock % (open + covered + 2 * slide);
  const rising = clamp((at - open) / slide, { lowest: 0, highest: 1 });
  const falling = clamp((at - open - slide - covered) / slide, { lowest: 0, highest: 1 });
  return <SceneView scene={scene} covered={rising - falling} />;
}

/** The scene a check case asks for, over the reader's. */
function sceneFrom(current: Scene, setting: CheckSetting): Scene {
  const n = (key: "dark" | "light" | "left" | "right" | "weight" | "spread" | "height") =>
    settingNumber(setting, key, current[key]);
  return {
    scene: setting.scene === "stripes" ? "stripes" : setting.scene === "grounds" ? "grounds" : current.scene,
    dark: n("dark"),
    light: n("light"),
    left: n("left"),
    right: n("right"),
    weight: n("weight"),
    spread: n("spread"),
    height: n("height"),
  };
}

/** What the reader is told: both greys, or that the left one is kept back, or how the match came out. */
function useStatus(scene: Scene, shown: SamegreyFigures, phase: Phase, covered: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.samegrey.play.status.${key}`, values);
  if (phase === "matching") return s("matching");
  const values = {
    left: formatNumber(scene.left, 0, locale),
    right: formatNumber(scene.right, 0, locale),
    d: formatNumber(Math.abs(shown.difference), 1, locale),
  };
  const way = shown.difference === 0 ? "same" : shown.difference > 0 ? "lighter" : "darker";
  if (phase === "free") return s(`${covered ? "covered" : "open"}_${way}`, values);
  const found = s(`judged_${way}`, values);
  if (shown.weight_for === null) return `${found} ${s("no_weight")}`;
  if (way === "same") return found;
  return `${found} ${s("weight", { w: formatNumber(100 * shown.weight_for, 1, locale) })}`;
}

/** The surroundings and the filter, in the column beside the views. */
function SamegreySliders({
  scene,
  onScene,
  onRight,
}: {
  scene: Scene;
  onScene: (next: Partial<Scene>) => void;
  onRight: (level: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.samegrey.play.${key}`);
  return (
    <>
      <SliderField
        label={p("right")}
        unit=""
        value={scene.right}
        min={PATCH.lowest}
        max={PATCH.highest}
        step={1}
        digits={0}
        hint={p("right_hint")}
        onChange={(v) => onRight(Math.round(clamp(v, PATCH)))}
      />
      <SliderField
        label={p("dark")}
        unit=""
        value={scene.dark}
        min={DARK.lowest}
        max={DARK.highest}
        step={1}
        digits={0}
        marks={[38]}
        onChange={(v) => onScene({ dark: Math.round(clamp(v, DARK)) })}
      />
      <SliderField
        label={p("light")}
        unit=""
        value={scene.light}
        min={LIGHT.lowest}
        max={LIGHT.highest}
        step={1}
        digits={0}
        marks={[242]}
        onChange={(v) => onScene({ light: Math.round(clamp(v, LIGHT)) })}
      />
      <SliderField
        label={p("height")}
        unit=""
        value={scene.height}
        min={HEIGHT.lowest}
        max={HEIGHT.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("height_hint")}
        disabled={scene.scene === "grounds"}
        onChange={(v) => onScene({ height: clamp(v, HEIGHT) })}
      />
      <SliderField
        label={p("weight")}
        unit="%"
        value={scene.weight * 100}
        min={WEIGHT_PCT.lowest}
        max={WEIGHT_PCT.highest}
        step={0.2}
        digits={1}
        marks={[9.2]}
        hint={p("weight_hint")}
        onChange={(v) => onScene({ weight: clamp(v, WEIGHT_PCT) / 100 })}
      />
      <SliderField
        label={p("spread")}
        unit=""
        value={scene.spread}
        min={SPREAD.lowest}
        max={SPREAD.highest}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("spread_hint")}
        onChange={(v) => onScene({ spread: clamp(v, SPREAD) })}
      />
    </>
  );
}

/** The two greys, how far apart they are, and the grey the filter would ask for on the right. */
function SamegreyTiles({ scene, shown, hidden }: { scene: Scene; shown: SamegreyFigures; hidden: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.samegrey.play.${key}`, o);
  const later = hidden ? p("later") : undefined;
  const d = formatNumber(Math.abs(shown.shift), 1, locale);
  const way = Math.abs(shown.shift) < 0.05 ? "none" : shown.shift > 0 ? "lighter" : "darker";
  const asked = shown.match_level === null ? p("beyond") : p(`filter_${way}`, { d });
  return (
    <Figures
      tiles={[
        { key: "left", label: p("left_tile"), value: hidden ? null : scene.left, digits: 0, note: later },
        { key: "right", label: p("right_tile"), value: scene.right, digits: 0 },
        {
          key: "difference",
          label: p("difference_tile"),
          value: hidden ? null : shown.difference,
          digits: 1,
          note: later ?? p("difference_note"),
        },
        {
          key: "filter",
          label: p("filter_tile"),
          value: hidden ? null : shown.match_level,
          digits: 0,
          note: later ?? asked,
        },
      ]}
    />
  );
}

function SamegreyPlay({ scene, onScene }: { scene: Scene; onScene: (next: Scene) => void }) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>("free");
  const [covered, setCovered] = useState(false);
  const [round, setRound] = useState(0);
  const shown = figures(scene);
  const matching = phase === "matching";
  const status = useStatus(scene, shown, phase, covered);

  /** Any change; a match that was told is over with it, one that is on goes on. */
  const change = (next: Partial<Scene>) => {
    if (phase === "judged") setPhase("free");
    onScene({ ...scene, ...next });
  };
  const begin = () => {
    const [left, right] = ROUNDS[round % ROUNDS.length];
    setRound(round + 1);
    setCovered(false);
    setPhase("matching");
    onScene({ ...scene, left, right });
  };

  // A check case's "Set it up": its surroundings, patches and filter, everything told.
  useCheckSetting("samegrey", (setting) => {
    setPhase("free");
    setCovered(false);
    onScene(sceneFrom(scene, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.samegrey.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction icon={Shuffle} variant={matching ? "secondary" : "default"} label={p("round")} onClick={begin} />
          <Button size="sm" disabled={!matching} onClick={() => setPhase("judged")}>
            {p("match")}
          </Button>
          <Button variant="secondary" size="sm" disabled={matching} onClick={() => setCovered(!covered)}>
            {p(covered ? "uncover" : "cover")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={matching || scene.left === scene.right}
            onClick={() => change({ right: scene.left })}
          >
            {p("equal")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("scene")}
            labelPlacement="above"
            size="sm"
            value={scene.scene}
            onChange={(v: SceneKind) => change({ scene: v })}
            options={[
              { value: "grounds", label: p("scene_grounds") },
              { value: "stripes", label: p("scene_stripes") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView scene={scene} covered={covered ? 1 : 0} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${scene.scene}`)}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RampView scene={scene} match={shown.match_level} hidden={matching} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.samegrey.ramp.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SamegreySliders scene={scene} onScene={change} onRight={(right) => change({ right })} />
          <SamegreyTiles scene={scene} shown={shown} hidden={matching} />
        </div>
      </div>
    </WidgetCard>
  );
}
