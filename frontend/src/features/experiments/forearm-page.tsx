import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ForearmRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/forearm";
import { ExhibitFrame } from "./exhibit-frame";
import { ForearmComputed, ForearmModel, ForearmTrick } from "./forearm-sections";
import { ArmView, TrickView } from "./forearm-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLES,
  ARMS_KG,
  ATTACHES_CM,
  FIBRE_CM,
  LOADS_KG,
  REACHES_CM,
  figures,
  type ArmFigures,
  type Setup,
} from "./simulate/forearm";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Up and down once, s: slow, since the page reckons an arm held still. */
const SWING_S = 8;
const MIDDLE = (ANGLES[0] + ANGLES[1]) / 2;
const HALF = (ANGLES[1] - ANGLES[0]) / 2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The arm as it stands, and whether it is on its way up. */
interface Motion {
  setup: Setup;
  up: boolean;
}

/** The arm `dt` seconds on, swinging gently between the two ends from wherever it is. */
function swing({ setup, up }: Motion, dt: number): Motion {
  const reached = Math.acos((setup.angle_deg - MIDDLE) / HALF);
  const phase = (up ? reached : 2 * Math.PI - reached) + (2 * Math.PI * dt) / SWING_S;
  const angle = MIDDLE + HALF * Math.cos(phase);
  return { setup: { ...setup, angle_deg: clamp(angle, ANGLES) }, up: Math.sin(phase) >= 0 };
}

/**
 * Ten kilos in the hand, over a hundred in the arm (`experiments.forearm`): the forearm as a lever, how hard the muscle
 * has to pull beside the elbow and what it saves in way, from the browser port (`simulate/forearm.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ForearmPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.forearm as ForearmRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="forearm"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.forearm.at.bag")}</p>
          <p>{t("experiments.forearm.at.page")}</p>
        </>
      }
      whatHappens={<ForearmModel />}
      computed={<ForearmComputed />}
      sweetSpot={<ForearmTrick>{start && <TrickView setup={start} />}</ForearmTrick>}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ForearmPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The arm going up and down with its ten kilos, for the overview. */
export function ForearmPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.forearm as ForearmRequest | undefined;
  return start ? <ForearmPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the pull and the push in the joint, and whether a biceps' fibres could go that way. */
function useStatus(shown: ArmFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.forearm.play.status.${key}`, values);
  const pull =
    shown.muscle_n === 0
      ? s("nothing")
      : s("pull", {
          force: formatNumber(shown.muscle_n, 0, locale),
          mass: formatNumber(shown.muscle_kg, 0, locale),
          joint: formatNumber(shown.joint_n, 0, locale),
        });
  if (shown.shorten_cm <= FIBRE_CM) return pull;
  const way = formatNumber(shown.shorten_cm, 1, locale);
  return `${pull} ${s("too_far", { way, fibre: formatNumber(FIBRE_CM, 1, locale) })}`;
}

interface ArmControls {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
}

/** What hangs where, how the elbow is bent, and where the muscle is hooked on. */
function ArmSliders({ setup, onChange }: ArmControls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.forearm.play.${key}`);
  return (
    <>
      <SliderField
        label={p("load")}
        unit="kg"
        value={setup.load_kg}
        min={LOADS_KG[0]}
        max={LOADS_KG[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ load_kg: clamp(v, LOADS_KG) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLES[0]}
        max={ANGLES[1]}
        step={1}
        digits={0}
        marks={[90]}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLES) })}
      />
      <SliderField
        label={p("reach")}
        unit="cm"
        value={setup.reach_cm}
        min={REACHES_CM[0]}
        max={REACHES_CM[1]}
        step={1}
        digits={0}
        marks={[38]}
        hint={p("reach_hint")}
        onChange={(v) => onChange({ reach_cm: clamp(v, REACHES_CM) })}
      />
      <SliderField
        label={p("attach")}
        unit="cm"
        value={setup.attach_cm}
        min={ATTACHES_CM[0]}
        max={ATTACHES_CM[1]}
        step={0.5}
        digits={1}
        marks={[4]}
        hint={p("attach_hint")}
        onChange={(v) => onChange({ attach_cm: clamp(v, ATTACHES_CM) })}
      />
      <SliderField
        label={p("arm")}
        unit="kg"
        value={setup.arm_kg}
        min={ARMS_KG[0]}
        max={ARMS_KG[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ arm_kg: clamp(v, ARMS_KG) })}
      />
    </>
  );
}

/** The status line and the figures the drawing does not name. */
function ArmReadout({ shown }: { shown: ArmFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.forearm.play.${key}`);
  const status = useStatus(shown);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "lever", label: p("lever"), value: shown.lever_cm, digits: 1, unit: "cm" },
          { key: "load_lever", label: p("load_lever"), value: shown.load_lever_cm, digits: 1, unit: "cm" },
          { key: "torque", label: p("torque"), value: shown.torque_nm, digits: 1, unit: "N·m" },
          { key: "shorten", label: p("shorten"), value: shown.shorten_cm, digits: 1, unit: "cm" },
          { key: "path", label: p("path"), value: shown.path_cm, digits: 1, unit: "cm" },
          { key: "work", label: p("work"), value: shown.work_j, digits: 1, unit: "J" },
        ]}
      />
    </>
  );
}

function ForearmPlay({ start, preview = false, paused = false }: { start: ForearmRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [motion, setMotion] = useState<Motion>({ setup: start, up: true });
  const { setup } = motion;
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setMotion((m) => swing(m, dt)));

  const change = (next: Partial<Setup>) => {
    // A hand on the angle takes the arm; the other settings may change while it swings.
    if (next.angle_deg !== undefined) setRunning(false);
    setMotion((m) => ({ setup: { ...m.setup, ...next }, up: true }));
  };

  // A check case's "Set it up": its load, its places and its angle.
  useCheckSetting("forearm", (setting) => {
    if (preview) return false;
    const taken = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    change({
      load_kg: taken("load_kg"),
      reach_cm: taken("reach_cm"),
      attach_cm: taken("attach_cm"),
      arm_kg: taken("arm_kg"),
      angle_deg: taken("angle_deg"),
    });
    return true;
  });

  const scene = <ArmView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.forearm.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setMotion({ setup: start, up: true })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ArmSliders setup={setup} onChange={change} />
          <ArmReadout shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
