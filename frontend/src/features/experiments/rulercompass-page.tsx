import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RulercompassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rulercompass";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RulercompassComputed, RulercompassModel, RulercompassTrick } from "./rulercompass-sections";
import { ApproachView, HalveView, PaperView, RulerView } from "./rulercompass-views";
import {
  ANGLE_DEG,
  CORNER_CM,
  figures,
  MARK_CM,
  RADIUS_CM,
  STEPS,
  type RulercompassFigures,
  type Setup,
  type Way,
} from "./simulate/rulercompass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A halving every so many seconds, and how fast mark and corner slide, centimetres a second. */
const HALVE_S = 1;
const MARK_CM_S = 1.5;
const CORNER_CM_S = 2.5;
const WAYS = ["halve", "ruler", "paper"] as const satisfies readonly Way[];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const wayOf = (name: unknown) => WAYS.find((one) => one === name);

/** The setting, and how long ago the last halving was. */
interface Play {
  setup: Setup;
  waited: number;
}

/** Whether a run has got where it goes: the last halving, or the place that fits. */
function arrived(setup: Setup): boolean {
  if (setup.way === "halve") return setup.steps >= STEPS[1];
  const { mark_fit_cm, corner_fit_cm } = figures(setup);
  return setup.way === "ruler" ? setup.mark_cm === mark_fit_cm : setup.corner_cm === corner_fit_cm;
}

/** Towards a place by at most so much, and exactly to it at the end. */
const towards = (now: number, goal: number, most: number) =>
  Math.abs(goal - now) <= most ? goal : now + Math.sign(goal - now) * most;

/** The run after so long: one halving more, or ruler or paper a little nearer to where they fit. */
function advance({ setup, waited }: Play, dt: number): Play {
  if (arrived(setup)) return { setup, waited: 0 };
  if (setup.way === "halve") {
    const wait = waited + dt;
    return wait < HALVE_S ? { setup, waited: wait } : { setup: { ...setup, steps: setup.steps + 1 }, waited: 0 };
  }
  const { mark_fit_cm, corner_fit_cm } = figures(setup);
  if (setup.way === "ruler")
    return { setup: { ...setup, mark_cm: towards(setup.mark_cm, mark_fit_cm, dt * MARK_CM_S) }, waited: 0 };
  return { setup: { ...setup, corner_cm: towards(setup.corner_cm, corner_fit_cm, dt * CORNER_CM_S) }, waited: 0 };
}

/**
 * What ruler and compass cannot do (`experiments.rulercompass`): an angle halved again and again, a ruler with two marks and a folded
 * sheet, each looking for a third of it; from the browser port (`simulate/rulercompass.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function RulercompassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rulercompass as RulercompassRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="rulercompass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rulercompass.at.tools")}</p>
          <p>{t("experiments.rulercompass.at.here")}</p>
        </>
      }
      whatHappens={<RulercompassModel />}
      computed={<RulercompassComputed />}
      sweetSpot={<RulercompassTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RulercompassCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The marked ruler sliding to where it fits, waiting there, and beginning again, for the overview. */
export function RulercompassPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const defaults = useExperimentsDefaults();
  const [{ setup }, setPlay] = useState<Play>({
    setup: { way: "ruler", angle_deg: 60, steps: 1, mark_cm: 13, corner_cm: 12 },
    waited: 0,
  });
  useFrameLoop(running, (dt) =>
    setPlay((now) => {
      if (!arrived(now.setup)) return advance(now, dt);
      if (now.waited < 3) return { ...now, waited: now.waited + dt };
      return { setup: { ...now.setup, mark_cm: 13 }, waited: 0 };
    }),
  );
  if (!defaults.data?.rulercompass) return <PreviewPending />;
  return <RulerView setup={setup} />;
}

/** The line itself, the angle, and what the chosen way lets the reader set. */
function Controls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  shown: RulercompassFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.rulercompass.play.${key}`);
  const { way, angle_deg } = setup;
  // Halving never arrives, so its figures keep the two decimals that show it.
  const digits = way === "halve" ? 2 : 1;
  const says: Record<string, string> = {
    angle: formatNumber(angle_deg, 0, locale),
    steps: formatNumber(setup.steps, 0, locale),
    found: formatNumber(shown.found_deg, digits, locale),
    third: formatNumber(shown.third_deg, digits, locale),
    off: formatNumber(Math.abs(shown.miss_cm) * (way === "halve" ? 10 : 1), 2, locale),
    between: formatNumber(RADIUS_CM + shown.miss_cm, 2, locale),
  };
  const status = way === "halve" ? "halve" : `${way}_${shown.fits ? "fits" : "misses"}`;
  return (
    <>
      <StatusLine>
        {t(`experiments.rulercompass.play.status.${status}`, says)}{" "}
        {t(`experiments.rulercompass.play.status.${shown.exact ? "can" : "cannot"}`, says)}
      </StatusLine>
      <SliderField
        label={p("angle")}
        unit="°"
        value={angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        marks={[45, 60]}
        hint={p("angle_hint")}
        onChange={(v) => onSetup({ angle_deg: Math.round(clamp(v, ANGLE_DEG)) })}
      />
      {way === "halve" && (
        <SliderField
          label={p("steps")}
          unit=""
          value={setup.steps}
          min={STEPS[0]}
          max={STEPS[1]}
          step={1}
          digits={0}
          hint={p("steps_hint")}
          onChange={(v) => onSetup({ steps: Math.round(clamp(v, STEPS)) })}
        />
      )}
      {way === "ruler" && (
        <SliderField
          label={p("mark")}
          unit="cm"
          value={setup.mark_cm}
          min={MARK_CM[0]}
          max={MARK_CM[1]}
          step={0.01}
          digits={2}
          hint={p("mark_hint")}
          onChange={(v) => onSetup({ mark_cm: clamp(v, MARK_CM) })}
        />
      )}
      {way === "paper" && (
        <SliderField
          label={p("corner")}
          unit="cm"
          value={setup.corner_cm}
          min={CORNER_CM[0]}
          max={CORNER_CM[1]}
          step={0.01}
          digits={2}
          hint={p("corner_hint")}
          onChange={(v) => onSetup({ corner_cm: clamp(v, CORNER_CM) })}
        />
      )}
    </>
  );
}

function RulercompassCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rulercompass.play.${key}`);
  const [{ setup }, setPlay] = useState<Play>({ setup: start, waited: 0 });
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);
  const moving = running && !arrived(setup);
  useFrameLoop(moving, (dt) => setPlay((now) => advance(now, dt)));

  /** Every setting by hand ends a run, or the next frame would write over it. */
  const change = (part: Partial<Setup>) => {
    setRunning(false);
    setPlay((now) => ({ setup: { ...now.setup, ...part }, waited: 0 }));
  };

  /** Runs on from here; from the start again if it has arrived. */
  const run = () => {
    if (arrived(setup))
      setPlay({ setup: { ...setup, steps: STEPS[0], mark_cm: start.mark_cm, corner_cm: start.corner_cm }, waited: 0 });
    setRunning(true);
  };

  useCheckSetting("rulercompass", (setting) => {
    change({
      way: wayOf(setting.way) ?? setup.way,
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      steps: settingNumber(setting, "steps", setup.steps),
      mark_cm: settingNumber(setting, "mark_cm", setup.mark_cm),
      corner_cm: settingNumber(setting, "corner_cm", setup.corner_cm),
    });
    return true;
  });

  const { way } = setup;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton
          running={moving}
          onRunningChange={(on) => (on ? run() : setRunning(false))}
          started={false}
          labels={{ start: p(`start_${way}`) }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={way}
            onChange={(v: string) => {
              const next = wayOf(v);
              if (next) change({ way: next });
            }}
            options={WAYS.map((name) => ({ value: name, label: p(`ways.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {way === "halve" && <HalveView setup={setup} />}
            {way === "ruler" && <RulerView setup={setup} />}
            {way === "paper" && <PaperView setup={setup} />}
            <figcaption className="text-center text-caption text-muted">{p(`caption_${way}`)}</figcaption>
          </figure>
          {way === "halve" && (
            <figure className="space-y-1">
              <ApproachView setup={setup} />
              <figcaption className="text-center text-caption text-muted">{p("caption_approach")}</figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
