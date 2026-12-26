import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { LookbackRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lookback";
import { ExhibitFrame } from "./exhibit-frame";
import { LookbackComputed, LookbackModel, LookbackTrick } from "./lookback-sections";
import { LookView, useAmounts, WayView } from "./lookback-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, TARGETS, type Look, type LookbackFigures } from "./simulate/lookback";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** However old the light, its way takes this many seconds on the page. */
const RUN_S = 8;
/** The things a button looks at, by their place in `TARGETS`. */
const PRESETS = ["moon", "andromeda", "young", "glow"] as const;
/** The preview looks at each of these for so many seconds. */
const PREVIEW = {
  targets: ["moon", "alpha", "andromeda", "quasar", "young", "glow"],
  each_s: 2.5,
};

const placeOf = (name: string) => TARGETS.findIndex(([key]) => key === name);
const clamp = (v: number, least: number, most: number) => Math.min(most, Math.max(least, v));

/** The play's words. */
function useWords() {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.lookback.play.${key}`, values);
}

/**
 * The telescope looks into the past (`experiments.lookback`): fifteen things in the sky, how old their light is, and that
 * light's way through growing space, from the browser port (`simulate/lookback.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LookbackPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lookback as LookbackRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="lookback"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lookback.at.light")}</p>
          <p>{t("experiments.lookback.at.play")}</p>
        </>
      }
      whatHappens={<LookbackModel />}
      computed={<LookbackComputed />}
      sweetSpot={<LookbackTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LookbackPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** From the Moon to the oldest light, one after the other, for the overview. */
export function LookbackPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.lookback ? <LookbackTour paused={paused} /> : <PreviewPending />;
}

function LookbackTour({ paused = false }: PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const { targets, each_s } = PREVIEW;
  return <LookView target={placeOf(targets[Math.floor(clock / each_s) % targets.length])} />;
}

/** Arrived; on its way and still being carried off; on its way and coming nearer. */
function useStatus({ target, way_pct }: Look, { now, travel_yr, turned_yr }: LookbackFigures): string {
  const p = useWords();
  const { t } = useTranslation();
  const { words } = useAmounts();
  if (way_pct >= 100) {
    const name = t(`experiments.lookback.targets.${TARGETS[target][0]}`);
    return p("status.arrived", { name, travel: words("time", travel_yr) });
  }
  const values = { elapsed: words("time", now.elapsed_yr), light: words("way", now.light_ly) };
  return p(now.elapsed_yr < turned_yr ? "status.recedes" : "status.nears", values);
}

/** Which thing, and how much of its light's time has passed. Whoever is in the second field stops the clock, or the next
 *  frame would write over what he types. */
function LookbackControls({
  look,
  onTarget,
  onWay,
  onHold,
}: {
  look: Look;
  onTarget: (target: number) => void;
  onWay: (way_pct: number) => void;
  onHold: () => void;
}) {
  const p = useWords();
  return (
    <>
      <SliderField
        label={p("target")}
        unit=""
        value={look.target + 1}
        min={1}
        max={TARGETS.length}
        step={1}
        digits={0}
        hint={p("target_hint")}
        onChange={(v) => onTarget(clamp(Math.round(v), 1, TARGETS.length) - 1)}
      />
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("way")}
          unit="%"
          value={look.way_pct}
          min={0}
          max={100}
          step={0.1}
          digits={1}
          hint={p("way_hint")}
          onChange={(v) => onWay(clamp(v, 0, 100))}
        />
      </div>
    </>
  );
}

function LookbackTiles({ shown }: { shown: LookbackFigures }) {
  const p = useWords();
  const { amount } = useAmounts();
  const grown = shown.stretch >= 100 ? 0 : 2;
  return (
    <Figures
      tiles={[
        { key: "travel", label: p("travel_tile"), ...amount("time", shown.travel_yr) },
        { key: "today", label: p("today_tile"), ...amount("way", shown.distance_ly) },
        { key: "then", label: p("then_tile"), ...amount("way", shown.then_ly) },
        { key: "stretch", label: p("stretch_tile"), value: shown.stretch, digits: grown },
        { key: "age", label: p("age_tile"), ...amount("time", shown.age_then_yr) },
        { key: "farthest", label: p("farthest_tile"), ...amount("way", shown.farthest_ly) },
      ]}
    />
  );
}

function LookbackPlay({ start }: { start: Look }) {
  const { t } = useTranslation();
  const p = useWords();
  const [look, setLook] = useState<Look>(start);
  // The light stands arrived until the reader lets it fly.
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(look), [look]);
  const says = useStatus(look, shown);

  useFrameLoop(running, (dt) => {
    const next = Math.min(100, look.way_pct + (100 * dt) / RUN_S);
    setLook({ ...look, way_pct: next });
    if (next >= 100) setRunning(false);
  });

  /** Another thing, its light arrived; or the light moved by hand: the clock stops. */
  const change = (next: Look) => {
    setLook(next);
    setRunning(false);
  };
  const lookAt = (target: number) => change({ target, way_pct: 100 });
  const again = () => {
    setLook({ ...look, way_pct: 0 });
    setRunning(startsRunning());
  };
  const run = (on: boolean) => {
    if (on && look.way_pct >= 100) setLook({ ...look, way_pct: 0 });
    setRunning(on);
  };

  // A check case's "Set it up": its thing and moment, the clock stopped.
  useCheckSetting("lookback", (setting) => {
    change({
      target: settingNumber(setting, "target", look.target),
      way_pct: settingNumber(setting, "way_pct", look.way_pct),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={look.way_pct > 0 && look.way_pct < 100} onRunningChange={run} />
          <RestartButton onClick={again} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <LookView target={look.target} onTarget={lookAt} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <WayView target={look.target} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("way_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((name) => (
              <Button key={name} size="sm" variant="secondary" onClick={() => lookAt(placeOf(name))}>
                {t(`experiments.lookback.targets.${name}`)}
              </Button>
            ))}
          </div>
          <LookbackControls
            look={look}
            onTarget={lookAt}
            onWay={(way_pct) => change({ ...look, way_pct })}
            onHold={() => setRunning(false)}
          />
          <LookbackTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
