import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChairoplaneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ChairoplaneComputed, ChairoplaneModel, ChairoplaneTrick } from "./chairoplane-sections";
import { ForceView, RideView } from "./chairoplane-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chairoplane";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Setup, type SwingFigures } from "./simulate/chairoplane";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders: their ends, step, digits and unit; at 14 turns with the longest arm and chain the seats just stay in the drawing. */
const SLIDERS = [
  { key: "turns_min", unit: "1/min", min: 0, max: 14, step: 0.5, digits: 1, marks: [11] },
  { key: "arm_m", unit: "m", min: 0, max: 8, step: 0.5, digits: 1, marks: [5] },
  { key: "chain_m", unit: "m", min: 2, max: 8, step: 0.5, digits: 1, marks: [5.5] },
  { key: "child_kg", unit: "kg", min: 10, max: 60, step: 1, digits: 0, marks: [30] },
  { key: "adult_kg", unit: "kg", min: 40, max: 120, step: 1, digits: 0, marks: [90] },
] as const;

const TURN = 2 * Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The ride a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    turns_min: n("turns_min"),
    arm_m: n("arm_m"),
    chain_m: n("chain_m"),
    child_kg: n("child_kg"),
    adult_kg: n("adult_kg"),
  };
}

/** What is to be seen, by the angle as it is written: no line says "lean by 0.0°". */
function useStatus(setup: Setup, shown: SwingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (setup.turns_min === 0) return t("experiments.chairoplane.play.status.still");
  if (n(shown.angle_deg, 1) === n(0, 1)) return t("experiments.chairoplane.play.status.straight");
  return t("experiments.chairoplane.play.status.lean", {
    angle: n(shown.angle_deg, 1),
    child: n(setup.child_kg, 0),
    adult: n(setup.adult_kg, 0),
  });
}

/**
 * The swing ride (`experiments.chairoplane`): a child and a grown-up opposite one another on their chains, from the browser port
 * (`simulate/chairoplane.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ChairoplanePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.chairoplane as ChairoplaneRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="chairoplane"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chairoplane.at.ride")}</p>
          <p>{t("experiments.chairoplane.at.riders")}</p>
        </>
      }
      whatHappens={<ChairoplaneModel />}
      computed={<ChairoplaneComputed />}
      sweetSpot={<ChairoplaneTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChairoplanePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The ride turning, for the overview. */
export function ChairoplanePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chairoplane as ChairoplaneRequest | undefined;
  return start ? <ChairoplanePlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The sliders, what is to be seen and the figures, in the column beside the views. */
function ChairoplaneControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SwingFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chairoplane.play.${key}`);
  const status = useStatus(setup, shown);
  return (
    <>
      {SLIDERS.map(({ key, min, max, marks, ...rest }) => (
        <SliderField
          key={key}
          {...rest}
          label={p(key)}
          hint={p(`${key}_hint`)}
          min={min}
          max={max}
          marks={[...marks]}
          value={setup[key]}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, min, max) })}
        />
      ))}
      <p className="min-h-[3lh] text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "angle", label: p("angle"), value: shown.angle_deg, digits: 1, unit: "°" },
          { key: "turn", label: p("turn"), value: setup.turns_min > 0 ? shown.turn_s : null, digits: 1, unit: "s" },
          { key: "speed", label: p("speed"), value: shown.speed_kmh, digits: 0, unit: "km/h" },
          { key: "felt", label: p("felt"), value: shown.felt_g, digits: 2, unit: "g" },
          { key: "child_pull", label: p("child_pull"), value: shown.child_pull_n, digits: 0, unit: "N" },
          { key: "adult_pull", label: p("adult_pull"), value: shown.adult_pull_n, digits: 0, unit: "N" },
        ]}
      />
    </>
  );
}

function ChairoplanePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** How far the ride has turned since the start, radians, within one turn: the start has both riders at the drawing's sides. */
  const [turned, setTurned] = useState(0);
  const [started, setStarted] = useState(running);
  const shown = figures(setup);

  useFrameLoop(running, (dt) => setTurned((a) => (a + (TURN * setup.turns_min * dt) / 60) % TURN));

  // A check case's "Set it up": its ride and its riders.
  useCheckSetting("chairoplane", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <RideView setup={setup} shown={shown} turned={turned} />;
  if (preview || !onSetup) return scene;

  const run = (on: boolean) => {
    setRunning(on);
    if (on) setStarted(true);
  };
  const p = (key: string) => t(`experiments.chairoplane.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={started} />
          <RestartButton onClick={() => setTurned(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForceView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.chairoplane.forces.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ChairoplaneControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
