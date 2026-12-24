import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Zap } from "lucide-react";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { CircuitRequest } from "@/shared/types";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CircuitBuild, CircuitComputed, CircuitModel, CircuitTrick } from "./circuit-sections";
import { CAPACITOR_HUE, COIL_HUE, CircuitView, TwinView } from "./circuit-views";
import { CHECKS } from "./checks/circuit";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { energies, figures, state, type Circuit } from "./simulate/circuit";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and a quarter of it for a quick circuit whose needle would blur. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The preview charges for a moment, throws the switch and lets it ring out,
 *  over and over: this long a run, the first part of it charged. */
const PREVIEW_LOOP_S = 14;
const PREVIEW_CHARGED_S = 1.5;
const HEAT_HUE = 3;

/** The meter's full scale: the first round value (1, 2 or 5 a power of ten)
 *  over the strongest current, in mA. */
function meterRangeMa(peakA: number): number {
  const ma = peakA * 1000;
  const p = 10 ** Math.floor(Math.log10(ma));
  for (const m of [1, 2, 5]) if (m * p >= ma) return m * p;
  return 10 * p;
}

/**
 * The slow LC circuit (`experiments.circuit`): a capacitor thrown over to a
 * big coil, its exact charge and current from the browser port
 * (`simulate/circuit.ts`, held to the engine by `simulate.test.ts`), drawn as a
 * circuit with its meter and as the spring that obeys the same equation. No route.
 */
/** The build a check case's setting asks for, the rest as `circuit`. */
function circuitOf(circuit: Circuit, setting: CheckSetting): Circuit {
  return {
    ...circuit,
    inductance_h: settingNumber(setting, "inductance_h", circuit.inductance_h),
    capacitance_f: settingNumber(setting, "capacitance_f", circuit.capacitance_f),
    resistance_ohm: settingNumber(setting, "resistance_ohm", circuit.resistance_ohm),
    voltage_v: settingNumber(setting, "voltage_v", circuit.voltage_v),
  };
}

export function CircuitPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<CircuitRequest | null>(null);
  const circuit = build ?? defaults.data?.circuit ?? null;
  // A check case's "Set it up": the build here, which recharges the capacitor;
  // the play, built anew for it or already on it, throws the switch.
  useTakeCheckRequest("circuit", circuit, (setting, current) => {
    const next = circuitOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  return (
    <ExhibitFrame
      exhibit="circuit"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.circuit.at.build")}</p>
          <p>{t("experiments.circuit.at.swing")}</p>
          <p>{t("experiments.circuit.at.origin")}</p>
        </>
      }
      whatHappens={<CircuitModel />}
      computed={<CircuitComputed />}
      sweetSpot={
        circuit ? <CircuitTrick circuit={circuit} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !circuit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new build is a new charge: the run starts again with the switch on the battery. */}
          <CircuitPlay key={JSON.stringify(circuit)} circuit={circuit} />
          <CircuitBuild circuit={circuit} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit charged, thrown over and left to ring out, again and again. */
export function CircuitPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const circuit = defaults.data?.circuit;
  return circuit ? <CircuitPlay circuit={circuit} preview paused={paused} /> : <PreviewPending />;
}

/** Where the energy is: in the capacitor, in the coil, and what has turned into heat. */
function EnergyBar({ circuit, time }: { circuit: Circuit; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const total = figures(circuit).energy_j;
  const [inCapacitor, inCoil] = time < 0 ? [total, 0] : energies(circuit, time);
  const parts = [
    { key: "capacitor", share: inCapacitor / total, color: hue(CAPACITOR_HUE) },
    { key: "coil", share: inCoil / total, color: hue(COIL_HUE) },
    { key: "heat", share: Math.max(0, 1 - (inCapacitor + inCoil) / total), color: hue(HEAT_HUE) },
  ];
  const said = parts.map(
    (p) => `${t(`experiments.circuit.play.${p.key}`)} ${formatNumber(p.share * 100, 0, locale)} %`,
  );
  return (
    <div className="space-y-1">
      <p className="text-sm text-secondary">{t("experiments.circuit.play.energy")}</p>
      <div
        role="img"
        aria-label={`${t("experiments.circuit.play.energy")}: ${said.join(", ")}`}
        className="flex h-3 w-full overflow-hidden rounded-full border border-subtle bg-surface-2"
      >
        {parts.map((p) => (
          <div key={p.key} style={{ width: `${p.share * 100}%`, backgroundColor: p.color }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted">
        {parts.map((p, k) => (
          <li key={p.key} className="flex items-center gap-1">
            <span aria-hidden className="inline-block size-2 rounded-full" style={{ backgroundColor: p.color }} />
            {said[k]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CircuitPlay({ circuit, preview = false, paused = false }: { circuit: Circuit } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const [thrown, setThrown] = useState(false);
  const { running: on, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const running = preview ? on : thrown && on;
  const speed = preview ? 1 : speedHere;
  const peak = useMemo(() => figures(circuit).peak_current_a, [circuit]);
  // The case's run: charged, thrown over at once, the clock from naught.
  useCheckSetting("circuit", (setting) => {
    if (preview || !sameBuild(circuitOf(circuit, setting), circuit)) return false;
    clock.current = 0;
    setTime(0);
    setThrown(true);
    setRunning(true);
    return true;
  });
  const range = meterRangeMa(peak);

  useFrameLoop(running, (dt) => {
    clock.current += dt * speed;
    setTime(clock.current);
  });

  // The preview's run: charged for a moment, then thrown; a negative time is the charged capacitor.
  const runTime = preview ? (time % PREVIEW_LOOP_S) - PREVIEW_CHARGED_S : thrown ? time : -1;
  const [q, i] = state(circuit, runTime);
  const q0 = circuit.capacitance_f * circuit.voltage_v;
  const views = (
    <div className="space-y-2">
      <CircuitView charge={q / q0} needle={(i * 1000) / range} thrown={runTime >= 0} />
      <TwinView charge={q / q0} />
    </div>
  );
  if (preview) return views;

  const recharge = () => {
    clock.current = 0;
    setTime(0);
    setThrown(false);
    setRunning(false);
  };
  return (
    <WidgetCard
      title={t("experiments.circuit.play.title")}
      hint={t("experiments.circuit.play.hint")}
      actions={
        thrown ? (
          <>
            <RunPauseButton running={on} onRunningChange={setRunning} />
            <RestartButton onClick={recharge} labels={{ restart: t("experiments.circuit.play.recharge") }} />
          </>
        ) : (
          <Button
            size="sm"
            onClick={() => {
              setThrown(true);
              setRunning(true);
            }}
          >
            <Zap className="size-4" aria-hidden />
            {t("experiments.circuit.play.throw")}
          </Button>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.circuit.play.caption", { range: formatNumber(range, 0, locale) })}
            </figcaption>
          </figure>
          {!thrown && (
            <p className="text-sm text-secondary" role="status">
              {t("experiments.circuit.play.charged", { voltage: formatNumber(circuit.voltage_v, 0, locale) })}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <EnergyBar circuit={circuit} time={runTime} />
          <Figures
            tiles={[
              {
                key: "time",
                label: t("experiments.circuit.play.time"),
                value: Math.max(0, runTime),
                digits: 1,
                unit: "s",
              },
              { key: "current", label: t("experiments.circuit.play.current"), value: i * 1000, digits: 2, unit: "mA" },
              {
                key: "voltage",
                label: t("experiments.circuit.play.voltage"),
                value: q / circuit.capacitance_f,
                digits: 2,
                unit: "V",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
