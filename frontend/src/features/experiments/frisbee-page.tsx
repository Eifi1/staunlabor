import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FrisbeeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/frisbee";
import { ExhibitFrame } from "./exhibit-frame";
import { FrisbeeComputed, FrisbeeModel, FrisbeeTrick } from "./frisbee-sections";
import { AboveView, FlightView, TipChart } from "./frisbee-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BANK_DEG,
  bySpin,
  figures,
  flights,
  NOSE_DEG,
  PATH_DEG,
  SPEED_M_S,
  SPIN_HZ,
  type Flight,
  type FrisbeeFigures,
  type Throw,
} from "./simulate/frisbee";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the landed discs are shown before the same throw starts again, seconds. */
const REST_S = 2;
/** The page's speeds are in km/h, the engine's in m/s. */
const KMH = 3.6;
/** Real time, and a quarter of it to follow the disc's stand. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The disc that does not tip over (`experiments.frisbee`): a flying disc thrown with a spin and without, from the
 * browser port (`simulate/frisbee.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function FrisbeePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.frisbee as FrisbeeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="frisbee"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.frisbee.at.disc")}</p>
          <p>{t("experiments.frisbee.at.you")}</p>
        </>
      }
      whatHappens={<FrisbeeModel />}
      computed={<FrisbeeComputed />}
      sweetSpot={<FrisbeeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FrisbeePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's throw again and again, for the overview. */
export function FrisbeePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.frisbee as FrisbeeRequest | undefined;
  return start ? <FrisbeePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The two throws to compare, and how fast they are shown. */
function FrisbeeChoices({
  start,
  onChange,
  speed,
  onSpeed,
}: {
  start: Throw;
  onChange: (next: Partial<Throw>) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.frisbee.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange({ spin_hz: start.spin_hz })}>
          {p("with_spin")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange({ spin_hz: 0 })}>
          {p("no_spin")}
        </Button>
      </div>
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function FrisbeeSliders({ thrown, onChange }: { thrown: Throw; onChange: (next: Partial<Throw>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.frisbee.play.${key}`);
  return (
    <>
      <SliderField
        label={p("spin")}
        unit="1/s"
        value={thrown.spin_hz}
        min={SPIN_HZ[0]}
        max={SPIN_HZ[1]}
        step={0.5}
        digits={1}
        hint={p("spin_hint")}
        onChange={(v) => onChange({ spin_hz: clamp(v, SPIN_HZ) })}
      />
      <SliderField
        label={p("nose")}
        unit="°"
        value={thrown.nose_deg}
        min={NOSE_DEG[0]}
        max={NOSE_DEG[1]}
        step={1}
        digits={0}
        hint={p("nose_hint")}
        onChange={(v) => onChange({ nose_deg: clamp(v, NOSE_DEG) })}
      />
      <SliderField
        label={p("bank")}
        unit="°"
        value={thrown.bank_deg}
        min={BANK_DEG[0]}
        max={BANK_DEG[1]}
        step={1}
        digits={0}
        hint={p("bank_hint")}
        onChange={(v) => onChange({ bank_deg: clamp(v, BANK_DEG) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={thrown.speed_m_s * KMH}
        min={SPEED_M_S[0] * KMH}
        max={SPEED_M_S[1] * KMH}
        step={0.1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v / KMH, SPEED_M_S) })}
      />
      <SliderField
        label={p("path")}
        unit="°"
        value={thrown.path_deg}
        min={PATH_DEG[0]}
        max={PATH_DEG[1]}
        step={1}
        digits={0}
        hint={p("path_hint")}
        onChange={(v) => onChange({ path_deg: clamp(v, PATH_DEG) })}
      />
    </>
  );
}

/** Which sentence holds: with a spin; without one the nose went farther down from its launch, or farther up. The steps
 * are summed, for the pitch itself jumps from 180° to −180° where the disc rears up past upside down. */
function statusKind(thrown: Throw, { moments }: Flight): "spun" | "under" | "over" {
  if (thrown.spin_hz > 0) return "spun";
  let turned = 0;
  let up = 0;
  let down = 0;
  for (let i = 1; i < moments.length; i += 1) {
    const step = moments[i].pitch_deg - moments[i - 1].pitch_deg;
    turned += step - 360 * Math.round(step / 360);
    up = Math.max(up, turned);
    down = Math.max(down, -turned);
  }
  return down > up ? "under" : "over";
}

/** The page's numbers for the reader's throw. */
function FrisbeeTiles({ shown }: { shown: FrisbeeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.frisbee.play.${key}`);
  const roll = shown.roll_deg_s;
  return (
    <Figures
      tiles={[
        { key: "range", label: p("range"), value: shown.range_m, digits: 1, unit: "m" },
        { key: "still", label: p("still"), value: shown.still_range_m, digits: 1, unit: "m" },
        { key: "stone", label: p("stone"), value: shown.stone_range_m, digits: 1, unit: "m" },
        {
          key: "side",
          label: p("side"),
          value: Math.abs(shown.side_m),
          digits: 1,
          unit: "m",
          // Under half a decimetre it lands straight ahead, as the figure then says.
          note: Math.abs(shown.side_m) < 0.05 ? undefined : p(shown.side_m > 0 ? "side_right" : "side_left"),
        },
        { key: "top", label: p("top"), value: shown.top_m, digits: 1, unit: "m" },
        { key: "tip", label: p("tip"), value: shown.greatest_tip_deg, digits: 0, unit: "°" },
        {
          key: "still_tip",
          label: p("still_tip"),
          value: shown.still_tip_deg,
          digits: 0,
          unit: "°",
        },
        {
          key: "roll",
          label: p("roll"),
          value: roll === null ? null : Math.abs(roll),
          digits: 1,
          unit: "°/s",
          note: roll === null || roll === 0 ? undefined : p(roll > 0 ? "roll_right" : "roll_left"),
        },
        {
          key: "pitch",
          label: p("pitch"),
          value: Math.abs(shown.nose_deg_s2),
          digits: 0,
          unit: "°/s²",
          note: shown.nose_deg_s2 === 0 ? undefined : p(shown.nose_deg_s2 > 0 ? "pitch_up" : "pitch_down"),
        },
        { key: "level", label: p("level"), value: shown.level_m_s * KMH, digits: 1, unit: "km/h", note: p("at_start") },
        { key: "glide", label: p("glide"), value: shown.glide_deg, digits: 1, unit: "°", note: p("glide_note") },
      ]}
    />
  );
}

function FrisbeePlay({ start, preview = false, paused = false }: { start: FrisbeeRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [thrown, setThrown] = useState<Throw>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  const flown = useMemo(() => flights(thrown), [thrown]);
  const shown = useMemo(() => figures(thrown, flown), [thrown, flown]);
  // The chart's 16 flights do not hang on the reader's own spin, so moving that slider flies none of them again.
  const { speed_m_s, path_deg, nose_deg, bank_deg } = thrown;
  const curve = useMemo(
    () => (preview ? [] : bySpin({ speed_m_s, path_deg, nose_deg, bank_deg, spin_hz: 0 })),
    [preview, speed_m_s, path_deg, nose_deg, bank_deg],
  );
  const spun = thrown.spin_hz > 0;
  const lasts = Math.max(flown[0].time_s, flown[1].time_s);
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
  useCheckSetting("frisbee", (setting) => {
    if (preview) return false;
    change({
      speed_m_s: settingNumber(setting, "speed_m_s", thrown.speed_m_s),
      path_deg: settingNumber(setting, "path_deg", thrown.path_deg),
      nose_deg: settingNumber(setting, "nose_deg", thrown.nose_deg),
      bank_deg: settingNumber(setting, "bank_deg", thrown.bank_deg),
      spin_hz: settingNumber(setting, "spin_hz", thrown.spin_hz),
    });
    return true;
  });

  const scene = <FlightView flown={flown} spun={spun} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.frisbee.${key}`);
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
          <FrisbeeChoices start={start} onChange={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1">
              <AboveView flown={flown} spun={spun} now={now} />
              <figcaption className="text-center text-caption text-muted">{p("above.caption")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <TipChart curve={curve} spin={thrown.spin_hz} tip={shown.greatest_tip_deg} />
              <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <FrisbeeSliders thrown={thrown} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.frisbee.play.status.${statusKind(thrown, flown[0])}`, {
              m: formatNumber(shown.range_m, 1, locale),
              deg: formatNumber(shown.greatest_tip_deg, 0, locale),
            })}
          </p>
          <FrisbeeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
