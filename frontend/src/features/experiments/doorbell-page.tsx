import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DoorbellRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/doorbell";
import { DoorbellComputed, DoorbellModel, DoorbellTrick } from "./doorbell-sections";
import { useDoorbell } from "./doorbell-sound";
import { LoopChart, SceneView } from "./doorbell-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  BATTERY_V,
  figures,
  GONG_MM,
  INDUCTANCE_MH,
  SPRING_N_M,
  START,
  type Bell,
  type BellFigures,
  type State,
} from "./simulate/doorbell";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's pace: at some twenty strokes a second the eye would see a blur, and the spark would flash. */
const SLOWED = 0.05;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
/** The preview begins with the bell already ringing, s after the press. */
const PREVIEW_S = 0.1;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The bell that switches itself off (`experiments.doorbell`): a magnet pulls a springy arm towards a gong, and the arm opens
 * the contact that feeds the magnet, from the browser port (`simulate/doorbell.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DoorbellPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.doorbell as DoorbellRequest | undefined) ?? null;
  const [chosen, setBell] = useState<Bell | null>(null);
  const bell = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="doorbell"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.doorbell.at.press")}</p>
          <p>{t("experiments.doorbell.at.contact")}</p>
          <p>{t("experiments.doorbell.at.you")}</p>
        </>
      }
      whatHappens={<DoorbellModel />}
      computed={<DoorbellComputed />}
      sweetSpot={<DoorbellTrick start={start} />}
    >
      {defaults.isPending || !bell ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DoorbellPlay bell={bell} onBell={setBell} />
      )}
    </ExhibitFrame>
  );
}

/** The bell ringing, slowed, for the overview. */
export function DoorbellPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.doorbell as DoorbellRequest | undefined;
  return start ? <DoorbellPlay bell={start} preview paused={paused} /> : <PreviewPending />;
}

/** The battery, the spring, the coil's inductance and the gong's distance. */
function DoorbellSliders({ bell, onBell }: { bell: Bell; onBell: (next: Partial<Bell>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.doorbell.play.${key}`);
  return (
    <>
      <SliderField
        label={p("inductance")}
        unit="mH"
        value={bell.inductance_mh}
        min={INDUCTANCE_MH[0]}
        max={INDUCTANCE_MH[1]}
        step={1}
        digits={0}
        marks={[40]}
        hint={p("inductance_hint")}
        onChange={(v) => onBell({ inductance_mh: Math.round(clamp(v, INDUCTANCE_MH)) })}
      />
      <SliderField
        label={p("battery")}
        unit="V"
        value={bell.battery_v}
        min={BATTERY_V[0]}
        max={BATTERY_V[1]}
        step={0.1}
        digits={1}
        marks={[6]}
        hint={p("battery_hint")}
        onChange={(v) => onBell({ battery_v: clamp(v, BATTERY_V) })}
      />
      <SliderField
        label={p("spring")}
        unit="N/m"
        value={bell.spring_n_m}
        min={SPRING_N_M[0]}
        max={SPRING_N_M[1]}
        step={5}
        digits={0}
        marks={[60]}
        hint={p("spring_hint")}
        onChange={(v) => onBell({ spring_n_m: clamp(v, SPRING_N_M) })}
      />
      <SliderField
        label={p("gong")}
        unit="mm"
        value={bell.gong_mm}
        min={GONG_MM[0]}
        max={GONG_MM[1]}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("gong_hint")}
        onChange={(v) => onBell({ gong_mm: clamp(v, GONG_MM) })}
      />
    </>
  );
}

/** What this bell does once it has run in, in words and in numbers. */
function DoorbellReadout({ bell, shown }: { bell: Bell; shown: BellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.doorbell.play.${key}`, o);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${shown.outcome}`, {
          rate: formatNumber(shown.strikes_hz, 1, locale),
          swings: formatNumber(shown.breaks_hz, 1, locale),
          // An arm that turns 4 µm before the gong has not come 3.00 mm far: cut, not rounded.
          reach: formatNumber(
            shown.outcome === "hums" ? Math.floor(100 * shown.reach_mm) / 100 : shown.reach_mm,
            2,
            locale,
          ),
          gong: formatNumber(bell.gong_mm, 1, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "strikes", label: p("strikes"), value: shown.strikes_hz, digits: 1, unit: "/s" },
          { key: "breaks", label: p("breaks"), value: shown.breaks_hz, digits: 1, unit: "/s" },
          { key: "own", label: p("own"), value: shown.own_hz, digits: 1, unit: "/s", note: p("own_note") },
          { key: "lag", label: p("lag"), value: shown.lag_ms, digits: 1, unit: "ms", note: p("lag_note") },
          { key: "gain", label: p("gain"), value: shown.gain_mj, digits: 3, unit: "mJ", note: p("gain_note") },
          { key: "spark", label: p("spark"), value: shown.spark_mj, digits: 1, unit: "mJ" },
        ]}
      />
    </>
  );
}

function DoorbellPlay({
  bell,
  onBell,
  preview = false,
  paused = false,
}: { bell: Bell; onBell?: (next: Bell) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [state, setState] = useState<State>(() => (preview ? advance(bell, START, PREVIEW_S) : START));
  const [sound, setSound] = useState(false);
  const shown = useMemo(() => figures(bell), [bell]);
  const { available } = useDoorbell(sound && running, shown.strikes_hz);

  useFrameLoop(running, (dt) => setState((now) => advance(bell, now, Math.min(dt, MOST_FRAME_S) * SLOWED)));

  /** Another bell is pressed anew, from rest: between some 2.1 and 2.3 V an arm that already swings goes on where one at rest
   *  never opens the contact, and the status and the figures are those of a press from rest. */
  const change = (next: Bell) => {
    onBell?.(next);
    setState(START);
  };

  // A check case's "Set it up": its bell, pressed anew.
  useCheckSetting("doorbell", (setting) => {
    if (preview || !onBell) return false;
    change({
      battery_v: settingNumber(setting, "battery_v", bell.battery_v),
      spring_n_m: settingNumber(setting, "spring_n_m", bell.spring_n_m),
      inductance_mh: settingNumber(setting, "inductance_mh", bell.inductance_mh),
      gong_mm: settingNumber(setting, "gong_mm", bell.gong_mm),
    });
    if (startsRunning()) setRunning(true);
    return true;
  });

  const scene = <SceneView bell={bell} state={state} shown={shown} />;
  if (preview || !onBell) return scene;

  const p = (key: string) => t(`experiments.doorbell.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={state.t > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setState(START)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LoopChart bell={bell} state={state} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.doorbell.chart.loop_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DoorbellSliders bell={bell} onBell={(next) => change({ ...bell, ...next })} />
          <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
          <DoorbellReadout bell={bell} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
