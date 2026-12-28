import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HairraiserRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hairraiser";
import { ExhibitFrame } from "./exhibit-frame";
import { HairraiserComputed, HairraiserModel, HairraiserTrick } from "./hairraiser-sections";
import { ClimbChart, MachineView } from "./hairraiser-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, figures, type Machine, type MachineFigures } from "./simulate/hairraiser";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's clock runs so many times slower than the machine's. */
const SLOWER = 5;
/** The belt's way in the drawing's units, for each metre a second of its speed, in a second. */
const BELT_WAY = 12;
/** How long a spark stays drawn, s. */
const SPARK_S = 0.3;
/** A ball this near to its last voltage has reached it. */
const NEAR = 0.995;
/** The sliders' ends: the engine's bounds, the belt's charge to one digit below what the air allows. */
const SLIDERS = [
  { key: "charge_uc", unit: "µC/m²", lowest: 5, highest: 26.5, step: 0.5, digits: 1, marks: [20], log: false },
  { key: "speed_m_s", unit: "m/s", lowest: 1, highest: 10, step: 0.1, digits: 1, marks: [5], log: false },
  { key: "leak_gohm", unit: "GΩ", lowest: 1, highest: 300, step: 1, digits: 0, marks: [20, 90], log: true },
  { key: "radius_cm", unit: "cm", lowest: 10, highest: 50, step: 1, digits: 0, marks: [15], log: false },
  { key: "hairs_cm2", unit: "1/cm²", lowest: 1, highest: 200, step: 1, digits: 0, marks: [5, 200], log: true },
  { key: "hair_cm", unit: "cm", lowest: 5, highest: 50, step: 1, digits: 0, marks: [20], log: false },
] as const;
/** The buttons: the leak of the start's air, of damp and of dry air, GΩ. */
const AIRS = [
  ["start", 20],
  ["damp", 5],
  ["dry", 300],
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The machine a check case asks for, over the reader's. */
function machineFrom(current: Machine, setting: CheckSetting): Machine {
  const n = (key: keyof Machine) => settingNumber(setting, key, current[key]);
  return {
    radius_cm: n("radius_cm"),
    speed_m_s: n("speed_m_s"),
    charge_uc: n("charge_uc"),
    leak_gohm: n("leak_gohm"),
    hairs_cm2: n("hairs_cm2"),
    hair_cm: n("hair_cm"),
  };
}

/** What the ball is doing: empty, climbing to the leak's limit or to a spark, there, or falling back after a change. */
function stateOf(shown: MachineFigures, kv: number): "empty" | "climb" | "steady" | "to_spark" | "spark" | "falls" {
  if (kv === 0) return "empty";
  if (kv >= shown.spark_kv) return "spark";
  if (shown.spark_s !== null) return "to_spark";
  if (kv > shown.leak_kv * (2 - NEAR)) return "falls";
  return kv >= shown.leak_kv * NEAR ? "steady" : "climb";
}

/**
 * The hair-raising ball (`experiments.hairraiser`): a belt that charges a hollow ball until the leak takes all it brings or a spark falls, and
 * the hair on the ball, from the browser port (`simulate/hairraiser.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function HairraiserPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hairraiser as HairraiserRequest | undefined) ?? null;
  const [chosen, setMachine] = useState<Machine | null>(null);
  const machine = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hairraiser"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hairraiser.at.ball")}</p>
          <p>{t("experiments.hairraiser.at.belt")}</p>
          <p>{t("experiments.hairraiser.at.first")}</p>
        </>
      }
      whatHappens={<HairraiserModel />}
      computed={<HairraiserComputed />}
      sweetSpot={<HairraiserTrick />}
    >
      {defaults.isPending || !machine ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HairraiserPlay machine={machine} onMachine={setMachine} />
      )}
    </ExhibitFrame>
  );
}

/** The ball being charged from empty, its hair rising, for the overview. */
export function HairraiserPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hairraiser as HairraiserRequest | undefined;
  return start ? <HairraiserPlay machine={start} preview paused={paused} /> : <PreviewPending />;
}

/** The sliders, what the ball and the hair do, and the figures, in the column beside the views. */
function HairraiserControls({
  machine,
  onMachine,
  shown,
  kv,
}: {
  machine: Machine;
  onMachine: (next: Machine) => void;
  shown: MachineFigures;
  kv: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.hairraiser.play.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const most = n(Math.max(shown.full_kv, kv), 0);
  const status = p(`status.${stateOf(shown, kv)}`, { kv: n(kv, 0), end: n(shown.full_kv, 0) });
  return (
    <>
      {SLIDERS.map(({ key, lowest, highest, marks, ...rest }) => (
        <SliderField
          key={key}
          {...rest}
          label={p(key)}
          hint={p(`${key}_hint`)}
          value={machine[key]}
          min={lowest}
          max={highest}
          marks={[...marks]}
          onChange={(v) => onMachine({ ...machine, [key]: clamp(v, lowest, highest) })}
        />
      ))}
      <StatusLine
        className="min-h-[4lh] text-sm font-medium text-primary"
        room={{
          at: "experiments.hairraiser.play.status",
          widest: { climb: { kv: most }, falls: { kv: most }, to_spark: { kv: most } },
        }}
      >
        {`${status} ${p(shown.lift > 1 ? "hair.up" : "hair.down")}`}
      </StatusLine>
      <Figures
        tiles={[
          { key: "current", label: p("current"), value: shown.current_ua, digits: 1, unit: "µA" },
          { key: "leak", label: p("leak"), value: shown.leak_kv, digits: 0, unit: "kV" },
          { key: "spark", label: p("spark"), value: shown.spark_kv, digits: 0, unit: "kV" },
          { key: "hair", label: p("hair_from"), value: shown.hair_kv, digits: 0, unit: "kV" },
          { key: "lift", label: p("lift"), value: shown.lift, digits: 1 },
          { key: "charge", label: p("ball_charge"), value: shown.ball_uc, digits: 2, unit: "µC" },
          { key: "energy", label: p("energy"), value: shown.energy_j, digits: 2, unit: "J" },
          {
            key: "drag",
            label: p("drag"),
            value: shown.drag_n,
            digits: 2,
            unit: "N",
            note: p("drag_note", { w: n(shown.power_w, 2) }),
          },
        ]}
      />
    </>
  );
}

function HairraiserPlay({
  machine,
  onMachine,
  preview = false,
  paused = false,
}: { machine: Machine; onMachine?: (next: Machine) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // The ball's voltage, the belt's way in the drawing, and how much longer the last spark is drawn.
  const [now, setNow] = useState({ kv: 0, way: 0, spark: 0 });
  const shown = figures(machine, now.kv);

  useFrameLoop(running, (dt) => {
    const [kv, sparks] = advance(machine, now.kv, dt / SLOWER);
    setNow({
      kv,
      way: now.way + dt * BELT_WAY * machine.speed_m_s,
      spark: sparks > 0 ? SPARK_S : Math.max(0, now.spark - dt),
    });
  });

  /** The ball at `kv`, standing still. */
  const stop = (kv: number) => {
    setRunning(false);
    setNow({ ...now, kv, spark: 0 });
  };
  /** Another machine: the ball keeps its voltage; one that stands still and full is full again, as is one with more than it can hold. */
  const change = (next: Machine) => {
    const { full_kv, spark_kv } = figures(next, 0);
    const full = now.kv > 0 && now.kv >= NEAR * shown.full_kv;
    if (!running && (full || now.kv > spark_kv)) stop(full_kv);
    onMachine?.(next);
  };

  // A check case's "Set it up": its machine, the ball at the case's voltage or full.
  useCheckSetting("hairraiser", (setting) => {
    if (preview || !onMachine) return false;
    const next = machineFrom(machine, setting);
    onMachine(next);
    stop(settingNumber(setting, "kv", figures(next, 0).full_kv));
    return true;
  });

  const scene = <MachineView machine={machine} shown={shown} kv={now.kv} way={now.way} spark={now.spark > 0} />;
  if (preview || !onMachine) return scene;

  const p = (key: string) => t(`experiments.hairraiser.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={now.kv > 0} />
          <RestartButton onClick={() => setNow({ kv: 0, way: 0, spark: 0 })} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => stop(shown.full_kv)}>
            {p("full")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {AIRS.map(([key, leak_gohm]) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...machine, leak_gohm })}>
              {p(`airs.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ClimbChart machine={machine} shown={shown} kv={now.kv} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hairraiser.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HairraiserControls machine={machine} onMachine={change} shown={shown} kv={now.kv} />
        </div>
      </div>
    </WidgetCard>
  );
}
