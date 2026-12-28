import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { GreenleafRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/greenleaf";
import { ExhibitFrame } from "./exhibit-frame";
import { GreenleafComputed, GreenleafModel, GreenleafTrick } from "./greenleaf-sections";
import { LeafView, SpectrumView } from "./greenleaf-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CAROTENOIDS, CHLOROPHYLL, figures, type GreenleafFigures, type Setup } from "./simulate/greenleaf";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The autumn's pace, µg/cm² of chlorophyll a second: the picture's, a tree takes days or weeks. */
const FADES_PER_S = 5;
/** For a reader who asked for reduced motion, one step of the autumn, µg/cm². */
const FADES_A_STEP = 10;
/** A preview's yellow leaf rests so long before it is green again, s. */
const REST_S = 2;

/** Four leaves to choose, the page's own choice but for the usual one. */
const LEAVES = [
  { key: "light", chlorophyll: 20, carotenoids: 5 },
  { key: "usual", chlorophyll: 40, carotenoids: 10 },
  { key: "dark", chlorophyll: 80, carotenoids: 20 },
  { key: "autumn", chlorophyll: 0, carotenoids: 10 },
] as const;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * Why leaves are green (`experiments.greenleaf`): what a leaf keeps, throws back and lets through of 100 blue, green and red
 * photons, and how it yellows as its chlorophyll goes. From the browser port (`simulate/greenleaf.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing is held back: the page's start is the answer.
 */
export function GreenleafPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.greenleaf as GreenleafRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="greenleaf"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.greenleaf.at.leaf")}</p>
          <p>{t("experiments.greenleaf.at.play")}</p>
          <p>{t("experiments.greenleaf.at.real")}</p>
        </>
      }
      whatHappens={<GreenleafModel />}
      computed={<GreenleafComputed />}
      sweetSpot={<GreenleafTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GreenleafPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The leaf yellowing over and over, for the overview. */
export function GreenleafPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.greenleaf as GreenleafRequest | undefined;
  return start ? <GreenleafLoop start={start} paused={paused} /> : <PreviewPending />;
}

function GreenleafLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  const whole = start.chlorophyll / FADES_PER_S + REST_S;
  useFrameLoop(running, (dt) => setSeconds((s) => (s >= whole ? 0 : s + dt)));
  const chlorophyll = Math.max(CHLOROPHYLL[0], start.chlorophyll - seconds * FADES_PER_S);
  return <LeafView shown={figures({ ...start, chlorophyll })} />;
}

/** What becomes of 100 green photons, and how the leaf looks. */
function Status({ shown, running }: { shown: GreenleafFigures; running: boolean }) {
  const { t } = useTranslation();
  const [back, through, kept] = shown.green.of_100;
  const wide = { kept: "88", back: "88", through: "88" };
  return (
    <StatusLine
      aria-live={running ? "off" : "polite"}
      room={{ at: "experiments.greenleaf.play.status", widest: { count: wide } }}
    >
      {[
        t("experiments.greenleaf.play.status.count", {
          kept: String(kept),
          back: String(back),
          through: String(through),
        }),
        " ",
        t(`experiments.greenleaf.play.status.${shown.name}`),
      ]}
    </StatusLine>
  );
}

function Tiles({ shown }: { shown: GreenleafFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, share: number) => ({
    key,
    label: t(`experiments.greenleaf.play.tiles.${key}`),
    value: 100 * share,
    digits: 0,
    unit: "%",
  });
  return (
    <Figures
      tiles={[
        tile("chlorophyll", shown.green.chlorophyll),
        tile("once", shown.green.straight),
        tile("of_back", shown.green.of_back),
        tile("middle", shown.middle_kept),
        tile("middle_once", shown.middle_straight),
      ]}
    />
  );
}

/** The play: the leaf in its light and its spectrum, four leaves to choose, both pigments, and the autumn that runs. */
function GreenleafPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.greenleaf.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const bare = setup.chlorophyll <= CHLOROPHYLL[0];

  useFrameLoop(running, (dt) => {
    const chlorophyll = Math.max(CHLOROPHYLL[0], setup.chlorophyll - dt * FADES_PER_S);
    setSetup({ ...setup, chlorophyll });
    if (chlorophyll <= CHLOROPHYLL[0]) setRunning(false);
  });

  /** Starts or stops the autumn; a leaf that has lost its chlorophyll begins green again. */
  const go = (on: boolean, from: Setup = bare ? { ...setup, chlorophyll: start.chlorophyll } : setup) => {
    if (on && !startsRunning()) {
      setSetup({ ...from, chlorophyll: Math.max(CHLOROPHYLL[0], from.chlorophyll - FADES_A_STEP) });
      return;
    }
    if (on) setSetup(from);
    setRunning(on);
  };
  /** A leaf of the reader's own: the autumn stops there. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its two pigments.
  useCheckSetting("greenleaf", (setting) => {
    change({
      chlorophyll: settingNumber(setting, "chlorophyll", setup.chlorophyll),
      carotenoids: settingNumber(setting, "carotenoids", setup.carotenoids),
    });
    return true;
  });

  const chosen = LEAVES.find((l) => l.chlorophyll === setup.chlorophyll && l.carotenoids === setup.carotenoids);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={!running && !bare && setup.chlorophyll !== start.chlorophyll}
            onRunningChange={(on) => go(on)}
          />
          <RestartButton onClick={() => setSetup(start)} onRunningChange={(on) => go(on, start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<string>
            label={p("leaf")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={chosen?.key ?? ""}
            onChange={(key) => {
              const one = LEAVES.find((l) => l.key === key);
              if (one) change({ chlorophyll: one.chlorophyll, carotenoids: one.carotenoids });
            }}
            options={LEAVES.map(({ key }) => ({ value: key, label: p(`leaves.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LeafView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpectrumView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("spectrum_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} running={running} />
          {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("chlorophyll")}
              unit="µg/cm²"
              value={setup.chlorophyll}
              min={CHLOROPHYLL[0]}
              max={CHLOROPHYLL[1]}
              step={1}
              digits={0}
              marks={[40]}
              hint={p("chlorophyll_hint")}
              onChange={(v) => change({ chlorophyll: clamp(v, CHLOROPHYLL) })}
            />
          </div>
          <SliderField
            label={p("carotenoids")}
            unit="µg/cm²"
            value={setup.carotenoids}
            min={CAROTENOIDS[0]}
            max={CAROTENOIDS[1]}
            step={1}
            digits={0}
            marks={[10]}
            hint={p("carotenoids_hint")}
            onChange={(v) => change({ carotenoids: clamp(v, CAROTENOIDS) })}
          />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
