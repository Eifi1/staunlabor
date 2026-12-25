import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HybridRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hybrid";
import { ExhibitFrame } from "./exhibit-frame";
import { HybridComputed, HybridModel, HybridTrick } from "./hybrid-sections";
import { EyeChart, SceneView } from "./hybrid-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DISTANCES_M,
  figures,
  HIGH_CUTS,
  LOW_CUTS,
  SHOWS,
  WIDTHS_CM,
  type HybridFigures,
  type Pair,
  type Setup,
  type Show,
} from "./simulate/hybrid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const PAIR_NAMES: readonly Pair[] = ["fish_cat", "scowl_laugh"];
/** From the nearest to the farthest place in so many seconds, each second the same factor further away. */
const WALK_S = 12;
/** While one walks the picture is drawn anew only every two per cent of the way: each takes some 10 ms. */
const STEP = 1.02;
/** The preview walks there and back, out to so many metres, in so many seconds. */
const PREVIEW = { far_m: 8, round_s: 10 } as const;

const [NEAREST, FARTHEST] = DISTANCES_M;
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A distance on the walk's own steps. */
const stepped = (metres: number) =>
  clamp(NEAREST * STEP ** Math.round(Math.log(metres / NEAREST) / Math.log(STEP)), DISTANCES_M);
const previewDistance = (seconds: number) =>
  NEAREST * (PREVIEW.far_m / NEAREST) ** ((1 - Math.cos((2 * Math.PI * seconds) / PREVIEW.round_s)) / 2);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "distance_m" | "width_cm" | "low_cut" | "high_cut") => settingNumber(setting, key, current[key]);
  return {
    pair: PAIR_NAMES.find((name) => name === setting.pair) ?? current.pair,
    distance_m: n("distance_m"),
    width_cm: n("width_cm"),
    low_cut: n("low_cut"),
    high_cut: n("high_cut"),
    show: SHOWS.find((name) => name === setting.show) ?? current.show,
  };
}

/**
 * The picture that changes with distance (`experiments.hybrid`): the broad patches of one drawing and
 * the fine lines of another in one picture, from the browser port (`simulate/hybrid.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HybridPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hybrid as HybridRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hybrid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hybrid.at.picture")}</p>
          <p>{t("experiments.hybrid.at.page")}</p>
        </>
      }
      whatHappens={<HybridModel />}
      computed={<HybridComputed />}
      sweetSpot={<HybridTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HybridPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Away from the picture and back again, for the overview. */
export function HybridPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hybrid as HybridRequest | undefined;
  return start ? <HybridPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the two pictures wins from here, and where it changes. */
function useStatus(setup: Setup, shown: HybridFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const metres = (value: number) => formatNumber(value, 2, locale);
  if (setup.show !== "both") return t(`experiments.hybrid.play.status.only_${setup.show}`);
  const winner = shown.near_share >= 0.5 ? "near" : "far";
  return t(`experiments.hybrid.play.status.${winner}_${setup.pair}`, {
    distance: metres(setup.distance_m),
    swap: metres(shown.swap_m),
  });
}

/** Which pair, and which of its layers, above the views. */
function HybridChoices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hybrid.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("pair")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.pair}
        onChange={(pair: Pair) => onChange({ pair })}
        options={PAIR_NAMES.map((name) => ({ value: name, label: p(`pairs.${name}`) }))}
      />
      <ToggleGroup
        label={p("show")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.show}
        onChange={(show: Show) => onChange({ show })}
        options={SHOWS.map((name) => ({ value: name, label: p(`shows.${name}`) }))}
      />
    </div>
  );
}

/** The distance, the picture's width and where each layer is cut. */
function HybridControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hybrid.play.${key}`);
  const cut = (key: "low_cut" | "high_cut", bounds: readonly [number, number]) => (
    <SliderField
      label={p(key)}
      unit=""
      value={setup[key]}
      min={bounds[0]}
      max={bounds[1]}
      step={1}
      digits={0}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: clamp(v, bounds) })}
    />
  );
  return (
    <>
      <SliderField
        label={p("distance")}
        unit="m"
        value={setup.distance_m}
        min={NEAREST}
        max={FARTHEST}
        step={0.1}
        digits={2}
        log
        onChange={(v) => onChange({ distance_m: clamp(v, DISTANCES_M) })}
      />
      <SliderField
        label={p("width")}
        unit="cm"
        value={setup.width_cm}
        min={WIDTHS_CM[0]}
        max={WIDTHS_CM[1]}
        step={0.5}
        digits={1}
        hint={p("width_hint")}
        onChange={(v) => onChange({ width_cm: clamp(v, WIDTHS_CM) })}
      />
      {cut("low_cut", LOW_CUTS)}
      {cut("high_cut", HIGH_CUTS)}
    </>
  );
}

/** The figures, the reader's own place of the change among them once it is set. */
function HybridTiles({ shown, mine }: { shown: HybridFigures; mine: number | null }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit?: string): Tile => ({
    key,
    label: t(`experiments.hybrid.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("swap", shown.swap_m, 2, "m"),
        ...(mine === null ? [] : [tile("mine", mine, 2, "m")]),
        tile("swap_angle", shown.swap_deg, 1, "°"),
        tile("angle", shown.angle_deg, 1, "°"),
        tile("share", 100 * shown.near_share, 0, "%"),
        tile("low", shown.low_cpd, 1),
        tile("high", shown.high_cpd, 1),
      ]}
    />
  );
}

function HybridPlay({ start, preview = false, paused = false }: { start: HybridRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The picture waits for the reader's start: close by, it first has to be seen as what it is there.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [chosen, setChosen] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const [mine, setMine] = useState<number | null>(null);
  const distance = preview ? previewDistance(clock) : chosen.distance_m;
  const setup: Setup = { ...chosen, distance_m: running || preview ? stepped(distance) : distance };
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((seconds) => seconds + dt);
      return;
    }
    const next = Math.min(FARTHEST, distance * (FARTHEST / NEAREST) ** (dt / WALK_S));
    setChosen({ ...chosen, distance_m: next });
    if (next >= FARTHEST) setRunning(false);
  });

  /** Walks or stops; started at the far end, the walk begins anew at the near one. */
  const run = (on: boolean) => {
    if (on && chosen.distance_m >= FARTHEST) setChosen({ ...chosen, distance_m: NEAREST });
    setRunning(on);
  };
  /** Another setup. A distance set by hand stops the walk; the reader's own mark holds for one picture only. */
  const change = (next: Partial<Setup>) => {
    if (next.distance_m !== undefined) setRunning(false);
    else if (next.show === undefined) setMine(null);
    setChosen({ ...chosen, ...next });
  };

  // A check case's "Set it up": its picture, seen from its distance.
  useCheckSetting("hybrid", (setting) => {
    if (preview) return false;
    setRunning(false);
    setMine(null);
    setChosen(setupFrom(chosen, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} mine={mine} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.hybrid.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={chosen.distance_m > NEAREST} onRunningChange={run} />
          <RestartButton onClick={() => setChosen({ ...chosen, distance_m: NEAREST })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setMine(setup.distance_m)}>
            {p("mine")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <HybridChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EyeChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hybrid.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HybridControls setup={setup} onChange={change} />
          <HybridTiles shown={shown} mine={mine} />
        </div>
      </div>
    </WidgetCard>
  );
}
