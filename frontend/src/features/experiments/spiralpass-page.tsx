import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpiralpassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spiralpass";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bySpin,
  figures,
  flights,
  LAUNCH_DEG,
  SPEED_M_S,
  SPIN_RPM,
  TILT_DEG,
  type SpiralpassFigures,
  type Throw,
} from "./simulate/spiralpass";
import { SpiralpassComputed, SpiralpassModel, SpiralpassTrick } from "./spiralpass-sections";
import { FlightView, NoseView, RangeChart } from "./spiralpass-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the landed balls are shown before the same throw starts again, seconds. */
const REST_S = 2;
/** The slider's speed is in km/h, the engine's in m/s. */
const KMH = 3.6;
/** Real time, and a quarter of it to follow the nose. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** Up to here off its way the nose counts as ahead, and from here on, with too little spin, as tumbling, degrees. */
const AHEAD_DEG = 30;
const BROADSIDE_DEG = 90;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The ball that does not tumble (`experiments.spiralpass`): a football thrown with a spin and without, in the air and
 * without it, from the browser port (`simulate/spiralpass.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function SpiralpassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spiralpass as SpiralpassRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="spiralpass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spiralpass.at.ball")}</p>
          <p>{t("experiments.spiralpass.at.you")}</p>
        </>
      }
      whatHappens={<SpiralpassModel />}
      computed={<SpiralpassComputed />}
      sweetSpot={<SpiralpassTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpiralpassPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's throw again and again, for the overview. */
export function SpiralpassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spiralpass as SpiralpassRequest | undefined;
  return start ? <SpiralpassPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The two throws to compare, the air, and how fast it is shown. */
function SpiralpassChoices({
  start,
  thrown,
  onChange,
  speed,
  onSpeed,
}: {
  start: Throw;
  thrown: Throw;
  onChange: (next: Partial<Throw>) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spiralpass.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange({ spin_rpm: start.spin_rpm })}>
          {p("with_spin")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange({ spin_rpm: 0 })}>
          {p("no_spin")}
        </Button>
      </div>
      <ToggleGroup
        label={p("air")}
        labelPlacement="above"
        size="sm"
        value={thrown.air ? "air" : "none"}
        onChange={(v: "air" | "none") => onChange({ air: v === "air" })}
        options={[
          { value: "air", label: p("with_air") },
          { value: "none", label: p("without_air") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function SpiralpassSliders({ thrown, onChange }: { thrown: Throw; onChange: (next: Partial<Throw>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spiralpass.play.${key}`);
  return (
    <>
      <SliderField
        label={p("spin")}
        unit="1/min"
        value={thrown.spin_rpm}
        min={SPIN_RPM[0]}
        max={SPIN_RPM[1]}
        step={10}
        digits={0}
        hint={p("spin_hint")}
        readoutClassName="w-36"
        onChange={(v) => onChange({ spin_rpm: clamp(v, SPIN_RPM) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={thrown.speed_m_s * KMH}
        min={SPEED_M_S[0] * KMH}
        max={SPEED_M_S[1] * KMH}
        step={1}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v / KMH, SPEED_M_S) })}
      />
      <SliderField
        label={p("launch")}
        unit="°"
        value={thrown.launch_deg}
        min={LAUNCH_DEG[0]}
        max={LAUNCH_DEG[1]}
        step={1}
        digits={0}
        hint={p("launch_hint")}
        onChange={(v) => onChange({ launch_deg: clamp(v, LAUNCH_DEG) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={thrown.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: clamp(v, TILT_DEG) })}
      />
    </>
  );
}

/** Which of the four sentences holds: without air; the nose stays ahead; it tumbles; it strays. A spin over the
 *  least one that strays past broadside does not tumble: the ball is too stiff to follow a steep way. */
function statusKind(thrown: Throw, shown: SpiralpassFigures): "airless" | "ahead" | "tumbles" | "strays" {
  if (!thrown.air) return "airless";
  if (shown.greatest_deg <= AHEAD_DEG) return "ahead";
  const steady = shown.needed_rpm !== null && thrown.spin_rpm > shown.needed_rpm;
  return shown.greatest_deg > BROADSIDE_DEG && !steady ? "tumbles" : "strays";
}

/** What the reader is told: what the nose did, and how far the ball went. */
function useStatus(thrown: Throw, shown: SpiralpassFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.spiralpass.play.status.${statusKind(thrown, shown)}`, {
    m: formatNumber(shown.range_m, 1, locale),
    deg: formatNumber(shown.greatest_deg, 0, locale),
    landing: formatNumber(shown.landing_deg, 0, locale),
  });
}

function SpiralpassTiles({ shown }: { shown: SpiralpassFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spiralpass.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "range", label: p("range"), value: shown.range_m, digits: 1, unit: "m" },
        { key: "still", label: p("still"), value: shown.still_range_m, digits: 1, unit: "m" },
        { key: "greatest", label: p("greatest"), value: shown.greatest_deg, digits: 0, unit: "°" },
        {
          key: "needed",
          label: p("needed"),
          value: shown.needed_rpm,
          digits: 0,
          unit: "1/min",
          note: p("needed_note"),
        },
        { key: "slow", label: p("slow"), value: shown.slow_hz, digits: 2, unit: "1/s", note: p("slow_note") },
        { key: "lean", label: p("lean"), value: shown.lean_deg, digits: 1, unit: "°", note: p("slow_note") },
        {
          key: "nose_drag",
          label: p("nose_drag"),
          value: shown.nose_drag_n,
          digits: 2,
          unit: "N",
          note: p("at_start"),
        },
        {
          key: "side_drag",
          label: p("side_drag"),
          value: shown.side_drag_n,
          digits: 2,
          unit: "N",
          note: p("at_start"),
        },
      ]}
    />
  );
}

function SpiralpassPlay({ start, preview = false, paused = false }: { start: SpiralpassRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [thrown, setThrown] = useState<Throw>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  const flown = useMemo(() => flights(thrown), [thrown]);
  const shown = useMemo(() => figures(thrown, flown), [thrown, flown]);
  // The chart's 21 flights do not hang on the reader's own spin, so moving that slider flies none of them again.
  const { speed_m_s, launch_deg, tilt_deg, air } = thrown;
  const curve = useMemo(
    () => (preview ? [] : bySpin({ speed_m_s, launch_deg, tilt_deg, air, spin_rpm: 0 })),
    [preview, speed_m_s, launch_deg, tilt_deg, air],
  );
  const status = useStatus(thrown, shown);
  const spun = thrown.spin_rpm > 0;
  const lasts = air && spun ? Math.max(shown.time_s, flown[1].time_s) : shown.time_s;
  // Past the end the throw stands complete: so it starts as a still preview, and for a reader who asked for
  // reduced motion.
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? Infinity : 0));
  const now = Math.min(clock, lasts);

  useFrameLoop(running, (dt) => setClock((was) => (was >= lasts + REST_S * speed ? 0 : was + dt * speed)));

  /** A new throw is seen from the hand on; while nothing runs, it stands complete. */
  const change = (next: Partial<Throw>) => {
    setThrown({ ...thrown, ...next });
    setClock(running ? 0 : Infinity);
  };

  // A check case's "Set it up": its throw.
  useCheckSetting("spiralpass", (setting) => {
    if (preview) return false;
    change({
      speed_m_s: settingNumber(setting, "speed_m_s", thrown.speed_m_s),
      launch_deg: settingNumber(setting, "launch_deg", thrown.launch_deg),
      spin_rpm: settingNumber(setting, "spin_rpm", thrown.spin_rpm),
      tilt_deg: settingNumber(setting, "tilt_deg", thrown.tilt_deg),
      air: setting.air !== "none",
    });
    return true;
  });

  const scene = <FlightView flown={flown} spun={spun} air={air} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.spiralpass.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpiralpassChoices start={start} thrown={thrown} onChange={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1">
              <NoseView flight={flown[0]} now={now} />
              <figcaption className="text-center text-caption text-muted">{p("nose.caption")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <RangeChart curve={curve} spin={thrown.spin_rpm} range={shown.range_m} needed={shown.needed_rpm} />
              <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <SpiralpassSliders thrown={thrown} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SpiralpassTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
