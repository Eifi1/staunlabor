import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { ScrewthreadRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/screwthread";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ScrewthreadComputed, ScrewthreadModel, ScrewthreadTrick } from "./screwthread-sections";
import { SceneView, useScrewWords, verdictOf } from "./screwthread-views";
import {
  figures,
  FRICTION,
  PITCH_MM,
  STARTS,
  TORQUE_NM,
  type Head,
  type Joint,
  type ScrewFigures,
  type Setup,
  type Size,
} from "./simulate/screwthread";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's threads, one setting after another, each for so long, s: with a head that rolls, three and four turn back. */
const PREVIEW_STARTS = [3, 1, 2, 4];
const PREVIEW_S = 1.5;

const SIZES = Object.keys(PITCH_MM) as `${Size}`[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The screw a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    size: settingNumber(setting, "size", current.size) as Size,
    starts: settingNumber(setting, "starts", current.starts),
    friction: settingNumber(setting, "friction", current.friction),
    torque_nm: settingNumber(setting, "torque_nm", current.torque_nm),
    head: setting.head === "rolls" ? "rolls" : "rubs",
    joint: setting.joint === "slides" ? "slides" : "still",
  };
}

/**
 * The screw is a ramp (`experiments.screwthread`): one turn of a thread unrolled, what the screw presses with and what keeps it from turning
 * back, from the browser port (`simulate/screwthread.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ScrewthreadPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.screwthread as ScrewthreadRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  const f = useMemo(() => (setup ? figures(setup) : null), [setup]);
  return (
    <ExhibitFrame
      exhibit="screwthread"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.screwthread.at.screw")}</p>
          <p>{t("experiments.screwthread.at.page")}</p>
        </>
      }
      whatHappens={<ScrewthreadModel />}
      computed={<ScrewthreadComputed />}
      sweetSpot={<ScrewthreadTrick f={f} />}
    >
      {defaults.isPending || !setup || !f ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ScrewthreadPlay setup={setup} f={f} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Threads added and taken away on a head that rolls, for the overview: three and more turn back. */
export function ScrewthreadPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.screwthread as ScrewthreadRequest | undefined;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % (PREVIEW_S * PREVIEW_STARTS.length)));
  if (!start) return <PreviewPending />;
  const now = Math.min(PREVIEW_STARTS.length - 1, Math.floor(clock / PREVIEW_S));
  const setup: Setup = { ...start, starts: PREVIEW_STARTS[now], head: "rolls" };
  return <SceneView setup={setup} f={figures(setup)} />;
}

/** What the reader is told: how hard the screw presses, whether it holds, and by what. */
function useStatus(f: ScrewFigures, joint: Joint): string {
  const { say, locale } = useScrewWords();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return say(`play.status.${verdictOf(f, joint)}`, {
    newton: n(f.clamp_n, 0),
    kg: n(f.clamp_kg, f.clamp_kg < 10 ? 1 : 0),
    nm: n(Math.abs(f.loosen_nm), 3),
    ramp: n(f.ramp_deg, 1),
    rough: n(f.friction_deg, 1),
  });
}

interface PartProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The screw's size, what its head runs on, and whether the joint slides. */
function ScrewSwitches({ setup, onSetup }: PartProps) {
  const { say } = useScrewWords();
  const p = (key: string) => say(`play.${key}`);
  return (
    <div className={`${SIDE.top} flex flex-wrap items-end gap-2`}>
      <ToggleGroup
        label={p("size")}
        labelPlacement="above"
        size="sm"
        value={`${setup.size}` as `${Size}`}
        onChange={(size: `${Size}`) => onSetup({ size: Number(size) as Size })}
        options={SIZES.map((size) => ({ value: size, label: `M${size}` }))}
      />
      <ToggleGroup
        label={p("head")}
        labelPlacement="above"
        size="sm"
        value={setup.head}
        onChange={(head: Head) => onSetup({ head })}
        options={[
          { value: "rubs", label: p("head_rubs") },
          { value: "rolls", label: p("head_rolls") },
        ]}
      />
      <ToggleGroup
        label={p("joint")}
        labelPlacement="above"
        size="sm"
        value={setup.joint}
        onChange={(joint: Joint) => onSetup({ joint })}
        options={[
          { value: "still", label: p("joint_still") },
          { value: "slides", label: p("joint_slides") },
        ]}
      />
    </div>
  );
}

/** The fingers' torque, the threads side by side, and the friction. */
function ScrewSliders({ setup, onSetup }: PartProps) {
  const { say } = useScrewWords();
  const slider = (
    key: "starts" | "friction" | "torque_nm",
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={say(`play.${key}`)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={say(`play.${key}_hint`)}
      onChange={(v) => onSetup({ [key]: clamp(key === "starts" ? Math.round(v) : v, range) })}
    />
  );
  return (
    <>
      {slider("torque_nm", "N·m", TORQUE_NM, 0.05, 2)}
      {slider("starts", "", STARTS, 1, 0)}
      {slider("friction", "", FRICTION, 0.01, 2)}
    </>
  );
}

function ScrewTiles({ f }: { f: ScrewFigures }) {
  const { say } = useScrewWords();
  const p = (key: string) => say(`play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "clamp", label: p("clamp_tile"), value: f.clamp_n, digits: 0, unit: "N" },
        { key: "kg", label: p("kg_tile"), value: f.clamp_kg, digits: f.clamp_kg < 10 ? 1 : 0, unit: "kg" },
        {
          key: "loosen",
          label: p("loosen_tile"),
          value: Math.max(0, f.loosen_nm),
          digits: 3,
          unit: "N·m",
          note: f.loosen_nm < 0 ? p("loosen_none") : undefined,
        },
        { key: "ramp", label: p("ramp_tile"), value: f.ramp_deg, digits: 2, unit: "°" },
        { key: "share", label: p("share_tile"), value: 100 * f.share, digits: 1, unit: "%" },
        { key: "least", label: p("least_tile"), value: f.least_friction, digits: 3 },
      ]}
    />
  );
}

function ScrewthreadPlay({ setup, f, onSetup }: { setup: Setup; f: ScrewFigures; onSetup: (next: Setup) => void }) {
  const { say } = useScrewWords();
  const status = useStatus(f, setup.joint);
  const p = (key: string) => say(`play.${key}`);
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  useCheckSetting("screwthread", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <ScrewSwitches setup={setup} onSetup={set} />
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} f={f} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ScrewSliders setup={setup} onSetup={set} />
          <ScrewTiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
