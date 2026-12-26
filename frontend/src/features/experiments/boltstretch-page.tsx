import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { BoltstretchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BoltstretchComputed, BoltstretchModel, BoltstretchTrick } from "./boltstretch-sections";
import { SceneView, useBoltWords } from "./boltstretch-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/boltstretch";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  FRICTION,
  GRADES,
  HAND_N,
  LOAD_KN,
  PITCH_MM,
  SPANNER_CM,
  type BoltFigures,
  type Grade,
  type Setup,
  type Size,
} from "./simulate/boltstretch";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's hands and spanners, one after another, each for so long, s: snapped with a pipe, too loose, right, stretched for good. */
const PREVIEW_PULLS = [
  { hand_n: 150, spanner_cm: 50 },
  { hand_n: 60, spanner_cm: 15 },
  { hand_n: 150, spanner_cm: 15 },
  { hand_n: 150, spanner_cm: 19 },
];
const PREVIEW_S = 2;

const SIZES = Object.keys(PITCH_MM) as `${Size}`[];
/** Written out: an object's keys would do, but the order is the strength's. */
const CLASSES: Grade[] = ["4.6", "8.8", "10.9"];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The bolt a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const grade = String(setting.grade);
  return {
    size: settingNumber(setting, "size", current.size) as Size,
    grade: grade in GRADES ? (grade as Grade) : current.grade,
    friction: settingNumber(setting, "friction", current.friction),
    hand_n: settingNumber(setting, "hand_n", current.hand_n),
    spanner_cm: settingNumber(setting, "spanner_cm", current.spanner_cm),
    load_kn: settingNumber(setting, "load_kn", current.load_kn),
  };
}

/**
 * The long spanner (`experiments.boltstretch`): what a hand on a spanner presses two plates together with, when a load opens them and when
 * the bolt gives or snaps, from the browser port (`simulate/boltstretch.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function BoltstretchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.boltstretch as BoltstretchRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  const f = useMemo(() => (setup ? figures(setup) : null), [setup]);
  return (
    <ExhibitFrame
      exhibit="boltstretch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.boltstretch.at.nut")}</p>
          <p>{t("experiments.boltstretch.at.page")}</p>
        </>
      }
      whatHappens={<BoltstretchModel />}
      computed={<BoltstretchComputed />}
      sweetSpot={<BoltstretchTrick setup={setup} />}
    >
      {defaults.isPending || !setup || !f ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BoltstretchPlay setup={setup} f={f} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A pipe on the spanner and the bolt snaps; then too loose, right and too tight, for the overview. */
export function BoltstretchPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boltstretch as BoltstretchRequest | undefined;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % (PREVIEW_S * PREVIEW_PULLS.length)));
  if (!start) return <PreviewPending />;
  const now = Math.min(PREVIEW_PULLS.length - 1, Math.floor(clock / PREVIEW_S));
  const setup: Setup = { ...start, ...PREVIEW_PULLS[now] };
  return <SceneView setup={setup} f={figures(setup)} />;
}

/** As many decimals as it takes to tell the torque from the limits it is compared with. */
function torqueDigits(f: BoltFigures): number {
  const alike = (digits: number) =>
    [f.least_nm, f.give_nm, f.snap_nm].some((limit) => limit.toFixed(digits) === f.torque_nm.toFixed(digits)) ||
    f.least_nm.toFixed(digits) === f.give_nm.toFixed(digits);
  return [1, 2].find((digits) => !alike(digits)) ?? 3;
}

/** What the reader is told: whether the joint holds, and if not, by which torque it misses. */
function useStatus(f: BoltFigures, load: number): string {
  const { say, locale } = useBoltWords();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const digits = torqueDigits(f);
  return say(`play.status.${f.verdict}`, {
    clamp: n(f.clamp_kn, 1),
    tonnes: n(f.clamp_t, f.clamp_t < 1 ? 2 : 1),
    joint: n(f.joint_kn, 1),
    load: n(load, 1),
    nm: n(f.torque_nm, digits),
    least: n(f.least_nm, digits),
    give: n(f.give_nm, digits),
    snap: n(f.snap_nm, digits),
  });
}

interface PartProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The bolt's size and its property class. */
function BoltSwitches({ setup, onSetup }: PartProps) {
  const { say } = useBoltWords();
  return (
    <div className={`${SIDE.top} flex flex-wrap items-end gap-2`}>
      <ToggleGroup
        label={say("play.size")}
        labelPlacement="above"
        size="sm"
        value={`${setup.size}` as `${Size}`}
        onChange={(size: `${Size}`) => onSetup({ size: Number(size) as Size })}
        options={SIZES.map((size) => ({ value: size, label: `M${size}` }))}
      />
      <ToggleGroup
        label={say("play.grade")}
        labelPlacement="above"
        size="sm"
        value={setup.grade}
        onChange={(grade: Grade) => onSetup({ grade })}
        options={CLASSES.map((grade) => ({ value: grade, label: grade }))}
      />
    </div>
  );
}

/** The spanner, the hand, the load and the friction. */
function BoltSliders({ setup, onSetup }: PartProps) {
  const { say } = useBoltWords();
  const slider = (
    key: "spanner_cm" | "hand_n" | "load_kn" | "friction",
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
      onChange={(v) => onSetup({ [key]: clamp(digits === 0 ? Math.round(v) : v, range) })}
    />
  );
  return (
    <>
      {slider("spanner_cm", "cm", SPANNER_CM, 1, 0)}
      {slider("hand_n", "N", HAND_N, 5, 0)}
      {slider("load_kn", "kN", LOAD_KN, 0.5, 1)}
      {slider("friction", "", FRICTION, 0.01, 2)}
    </>
  );
}

function BoltTiles({ f }: { f: BoltFigures }) {
  const { say } = useBoltWords();
  const p = (key: string) => say(`play.${key}`);
  const snapped = f.bolt_kn === 0 ? p("snapped") : undefined;
  return (
    <Figures
      tiles={[
        { key: "clamp", label: p("clamp_tile"), value: f.clamp_kn, digits: 1, unit: "kN", note: snapped },
        { key: "open", label: p("open_tile"), value: f.open_kn, digits: 1, unit: "kN" },
        { key: "stretch", label: p("stretch_tile"), value: f.stretch_mm, digits: 3, unit: "mm" },
        { key: "used", label: p("used_tile"), value: 100 * f.used, digits: 0, unit: "%" },
        { key: "share", label: p("share_tile"), value: 100 * f.share, digits: 0, unit: "%" },
        { key: "least", label: p("least_tile"), value: f.least_nm, digits: 1, unit: "N·m" },
        { key: "give", label: p("give_tile"), value: f.give_nm, digits: 1, unit: "N·m" },
        { key: "snap", label: p("snap_tile"), value: f.snap_nm, digits: 1, unit: "N·m" },
      ]}
    />
  );
}

function BoltstretchPlay({ setup, f, onSetup }: { setup: Setup; f: BoltFigures; onSetup: (next: Setup) => void }) {
  const { say } = useBoltWords();
  const status = useStatus(f, setup.load_kn);
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  useCheckSetting("boltstretch", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard title={say("play.title")} hint={say("play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <BoltSwitches setup={setup} onSetup={set} />
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} f={f} />
            <figcaption className="text-center text-caption text-muted">{say("play.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BoltSliders setup={setup} onSetup={set} />
          <BoltTiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
