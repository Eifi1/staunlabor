import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TwistRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twist";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  at,
  BACKS,
  dive,
  figures,
  FLIGHT_S,
  RATES,
  SWINGS_DEG,
  SWINGS_S,
  type Diver,
  type TwistFigures,
} from "./simulate/twist";
import { SIDE } from "./stage";
import { TwistComputed, TwistModel, TwistTrick } from "./twist-sections";
import { DiverView, TimeChart } from "./twist-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock against real time: the choices, the page's start and the preview's. */
const TEMPOS = [0.1, 0.25, 1] as const;
type Tempo = (typeof TEMPOS)[number];
const OPENS_AT: Tempo = 0.25;
const PREVIEW_TEMPO = 0.15;
/** Where a still dive opens, leaning and twisting, and the preview too, s; how long the preview rests at the water. */
const STILL_S = 0.5;
const PREVIEW_REST_S = 1;
/** Below this a tilt is none, degrees. */
const GONE_DEG = 0.05;
/** Below this the first swing has as good as not tilted the body, degrees. */
const BARELY_DEG = 1;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The dive a check case asks for, over the reader's. */
function diverFrom(current: Diver, setting: CheckSetting): Diver {
  return {
    rate_per_s: settingNumber(setting, "rate_per_s", current.rate_per_s),
    swing_deg: settingNumber(setting, "swing_deg", current.swing_deg),
    swing_s: settingNumber(setting, "swing_s", current.swing_s),
    back_twists: settingNumber(setting, "back_twists", current.back_twists),
  };
}

/** How the dive ends, as the status line's key. */
function endOf(f: TwistFigures): "barely" | "water" | "late" | "stopped" | "other_side" | "faster" | "leans" {
  const left = Math.abs(f.end_tilt_deg);
  if (f.back_s === null) return Math.abs(f.tilt_deg) < BARELY_DEG ? "barely" : "water";
  if (!f.finished) return "late";
  if (left < GONE_DEG) return "stopped";
  // Leaning to the other side, the body twists the other way round, however far it leans.
  if (f.end_tilt_deg * f.tilt_deg < 0) return "other_side";
  return left > Math.abs(f.tilt_deg) ? "faster" : "leans";
}

/**
 * Into a twist in mid-air (`experiments.twist`): a diver in a stretched somersault turns the arms like a steering
 * wheel, leans over and twists, until the arms go back, from the browser port (`simulate/twist.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TwistPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.twist as TwistRequest | undefined) ?? null;
  const [chosen, setDiver] = useState<Diver | null>(null);
  const diver = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="twist"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twist.at.dive")}</p>
          <p>{t("experiments.twist.at.you")}</p>
        </>
      }
      whatHappens={<TwistModel />}
      computed={<TwistComputed />}
      sweetSpot={<TwistTrick start={start} />}
    >
      {defaults.isPending || !diver ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TwistPlay diver={diver} onDiver={setDiver} />
      )}
    </ExhibitFrame>
  );
}

/** The page's dive again and again, for the overview. */
export function TwistPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twist as TwistRequest | undefined;
  return start ? <TwistPlay diver={start} preview paused={paused} /> : <PreviewPending />;
}

/** When the arms go back, how fast and how far they turn, and how fast the somersault is. */
function DiverControls({ diver, onDiver }: { diver: Diver; onDiver: (next: Partial<Diver>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twist.play.${key}`);
  return (
    <>
      <SliderField
        label={p("back")}
        unit={p("back_unit")}
        readoutClassName="w-40"
        value={diver.back_twists}
        min={BACKS[0]}
        max={BACKS[1]}
        step={0.25}
        digits={2}
        marks={[1, 2, 3]}
        hint={p("back_hint")}
        onChange={(v) => onDiver({ back_twists: clamp(v, BACKS) })}
      />
      <SliderField
        label={p("swing")}
        unit="s"
        value={diver.swing_s}
        min={SWINGS_S[0]}
        max={SWINGS_S[1]}
        step={0.01}
        digits={2}
        hint={p("swing_hint")}
        onChange={(v) => onDiver({ swing_s: clamp(v, SWINGS_S) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={diver.swing_deg}
        min={SWINGS_DEG[0]}
        max={SWINGS_DEG[1]}
        step={5}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onDiver({ swing_deg: clamp(v, SWINGS_DEG) })}
      />
      <SliderField
        label={p("rate")}
        unit="1/s"
        value={diver.rate_per_s}
        min={RATES[0]}
        max={RATES[1]}
        step={0.05}
        digits={2}
        hint={p("rate_hint")}
        onChange={(v) => onDiver({ rate_per_s: clamp(v, RATES) })}
      />
    </>
  );
}

/** How the dive ends in words, and its numbers. */
function DiverReadout({ shown }: { shown: TwistFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.twist.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${endOf(shown)}`, {
          twists: n(shown.twists, 1),
          before: n(Math.abs(shown.tilt_deg), 1),
          after: n(Math.abs(shown.end_tilt_deg), 1),
        })}
      </p>
      <Figures
        tiles={[
          { key: "tilt", label: p("tilt"), value: Math.abs(shown.tilt_deg), digits: 1, unit: "°" },
          { key: "per", label: p("per"), value: Math.abs(shown.per_somersault), digits: 1 },
          { key: "twists", label: p("twists"), value: shown.twists, digits: 2 },
          { key: "somersaults", label: p("somersaults"), value: shown.somersaults, digits: 2 },
          { key: "energy", label: p("energy"), value: shown.energy_j, digits: 0, unit: "J" },
          { key: "work", label: p("work"), value: shown.work_j, digits: 0, unit: "J" },
        ]}
      />
    </>
  );
}

function TwistPlay({
  diver,
  onDiver,
  preview = false,
  paused = false,
}: { diver: Diver; onDiver?: (next: Diver) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tempo, setTempo] = useState<Tempo>(OPENS_AT);
  /** Seconds since the take-off; at the end the dive stands at the water. */
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? STILL_S : 0));
  const [rested, setRested] = useState(0);
  const way = useMemo(() => dive(diver), [diver]);
  const shown = useMemo(() => figures(diver), [diver]);

  useFrameLoop(running, (dt) => {
    if (clock >= FLIGHT_S) {
      // Only the preview rests here: the page's clock stops at the water.
      const pause = rested + dt;
      setRested(pause < PREVIEW_REST_S ? pause : 0);
      if (pause >= PREVIEW_REST_S) setClock(0);
      return;
    }
    const next = Math.min(FLIGHT_S, clock + dt * (preview ? PREVIEW_TEMPO : tempo));
    setClock(next);
    if (next >= FLIGHT_S && !preview) setRunning(false);
  });

  /** Another dive, from the platform; for a reader who asked for reduced motion the clock stays where it is. */
  const show = (next: Diver) => {
    onDiver?.(next);
    if (!startsRunning()) return;
    setClock(0);
    setRunning(true);
  };

  // A check case's "Set it up": its dive, at the water, where its numbers stand.
  useCheckSetting("twist", (setting) => {
    if (preview || !onDiver) return false;
    onDiver(diverFrom(diver, setting));
    setClock(FLIGHT_S);
    setRunning(false);
    return true;
  });

  const scene = <DiverView now={at(way, clock)} />;
  if (preview || !onDiver) return scene;

  const p = (key: string) => t(`experiments.twist.play.${key}`);
  /** From the platform again where the dive is over. */
  const run = (on: boolean) => {
    if (on && clock >= FLIGHT_S) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0 && clock < FLIGHT_S} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={TEMPOS} value={tempo} onChange={setTempo} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeChart way={way} time={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twist.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DiverReadout shown={shown} />
          <DiverControls diver={diver} onDiver={(next) => show({ ...diver, ...next })} />
        </div>
      </div>
    </WidgetCard>
  );
}
