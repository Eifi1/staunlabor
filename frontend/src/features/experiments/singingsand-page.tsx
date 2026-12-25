import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SingingsandRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/singingsand";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { beat, DRY_M, figures, FLOW_MM, GRAIN_MM, sizes, type Dune, type DuneFigures } from "./simulate/singingsand";
import { SingingsandComputed, SingingsandModel, SingingsandTrick } from "./singingsand-sections";
import { DuneView, SLOWER } from "./singingsand-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The overtones one hears with each layer's beat, the first being 1: strong ones, since a small loudspeaker has little
 *  at 100 Hz (the page says so). */
const OVERTONES = [1, 0.6, 0.35, 0.2] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The dune a check case asks for, over the reader's. */
function duneFrom(current: Dune, setting: CheckSetting): Dune {
  const n = (key: "grain_mm" | "flow_mm" | "dry_m") => settingNumber(setting, key, current[key]);
  return {
    sand: setting.sand === "mixed" ? "mixed" : "even",
    grain_mm: n("grain_mm"),
    flow_mm: n("flow_mm"),
    dry_m: n("dry_m"),
  };
}

/**
 * The dune that hums (`experiments.singingsand`): grains that fall over one another, in step or not, and the tone that
 * makes, beside the other account of it. From the browser port (`simulate/singingsand.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SingingsandPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.singingsand as SingingsandRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="singingsand"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.singingsand.at.slope")}</p>
          <p>{t("experiments.singingsand.at.page")}</p>
        </>
      }
      whatHappens={<SingingsandModel />}
      computed={<SingingsandComputed />}
      sweetSpot={<SingingsandTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SingingsandPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The slope singing, silently, for the overview. */
export function SingingsandPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.singingsand as SingingsandRequest | undefined;
  return start ? <PreviewPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, preview = false, paused = false }: { start: Dune } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((s) => s + dt / SLOWER));
  return <DuneView dune={start} seconds={seconds} />;
}

/** The switch, silent until asked: nothing out of step, one tone of an even sand, the six layers' tones of a mixed one. */
function DuneSound({ dune, shown }: { dune: Dune; shown: DuneFigures }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  // Always as many voices, so nothing is built anew while a slider moves. An even sand sounds with one layer's alone:
  // six equal tones that began at different moments could cancel one another.
  const voices = useMemo<Voice[]>(
    () =>
      sizes(dune).flatMap((size, k) =>
        OVERTONES.map((level, n) => ({
          hz: (n + 1) * beat(size),
          level: shown.in_step && (dune.sand === "mixed" || k === 0) ? level : 0,
        })),
      ),
    [dune, shown],
  );
  const { available } = useSlidingTones(on, voices);
  return (
    <SoundSwitch
      checked={on}
      onChange={setOn}
      available={available}
      hint={t("experiments.singingsand.play.sound_hint")}
    />
  );
}

function DuneSliders({ dune, onChange }: { dune: Dune; onChange: (next: Partial<Dune>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.singingsand.play.${key}`);
  return (
    <>
      <SliderField
        label={p("grain")}
        unit="mm"
        value={dune.grain_mm}
        min={GRAIN_MM[0]}
        max={GRAIN_MM[1]}
        step={0.01}
        digits={2}
        onChange={(v) => onChange({ grain_mm: clamp(v, GRAIN_MM) })}
      />
      <SliderField
        label={p("flow")}
        unit="mm"
        value={dune.flow_mm}
        min={FLOW_MM[0]}
        max={FLOW_MM[1]}
        step={0.1}
        digits={1}
        hint={p("flow_hint")}
        onChange={(v) => onChange({ flow_mm: clamp(v, FLOW_MM) })}
      />
      <SliderField
        label={p("dry")}
        unit="m"
        value={dune.dry_m}
        min={DRY_M[0]}
        max={DRY_M[1]}
        step={0.1}
        digits={1}
        hint={p("dry_hint")}
        onChange={(v) => onChange({ dry_m: clamp(v, DRY_M) })}
      />
    </>
  );
}

/** What one hears of the slope, in a sentence. */
function useStatus(dune: Dune, shown: DuneFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const key = shown.in_step ? dune.sand : "thin";
  return t(`experiments.singingsand.play.status.${key}`, {
    hz: formatNumber(shown.tone_hz, 0, locale),
    low: formatNumber(shown.low_hz, 0, locale),
    high: formatNumber(shown.high_hz, 0, locale),
    speed: formatNumber(shown.surface_ms, 2, locale),
  });
}

function DuneTiles({ shown }: { shown: DuneFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.singingsand.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "tone", label: p("tone"), value: shown.tone_hz, digits: 0, unit: "Hz" },
        { key: "layer", label: p("layer_tone"), value: shown.layer_hz, digits: 0, unit: "Hz" },
        { key: "speed", label: p("speed"), value: shown.surface_ms, digits: 2, unit: "m/s" },
        { key: "least", label: p("least"), value: shown.least_mm, digits: 2, unit: "mm" },
        { key: "grains", label: p("grains"), value: shown.grains, digits: 0 },
      ]}
    />
  );
}

function SingingsandPlay({ start }: { start: SingingsandRequest }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [dune, setDune] = useState<Dune>(start);
  const [seconds, setSeconds] = useState(0);
  const shown = useMemo(() => figures(dune), [dune]);
  const status = useStatus(dune, shown);
  useFrameLoop(running, (dt) => setSeconds((s) => s + dt / SLOWER));

  /** Another dune starts anew: at a later moment its layers would jump by many grains. */
  const change = (next: Partial<Dune>) => {
    setDune((now) => ({ ...now, ...next }));
    if (!("dry_m" in next)) setSeconds(0);
  };

  // A check case's "Set it up": the case's sand, grain and layers.
  useCheckSetting("singingsand", (setting) => {
    setDune(duneFrom(dune, setting));
    setSeconds(0);
    return true;
  });

  const p = (key: string) => t(`experiments.singingsand.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("sand")}
            labelPlacement="above"
            size="sm"
            value={dune.sand}
            onChange={(sand: Dune["sand"]) => change({ sand })}
            options={(["even", "mixed"] as const).map((value) => ({ value, label: p(value) }))}
          />
          <DuneSound dune={dune} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <DuneView dune={dune} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DuneSliders dune={dune} onChange={change} />
          <DuneTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
