import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RulerbuzzRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rulerbuzz";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RulerbuzzComputed, RulerbuzzModel, RulerbuzzTrick } from "./rulerbuzz-sections";
import { useRulers } from "./rulerbuzz-sound";
import { SceneView, TraceView } from "./rulerbuzz-views";
import {
  figures,
  GAP_CM,
  LENGTH_CM,
  MATERIALS,
  THICKNESS_MM,
  type Material,
  type Ruler,
  type RulerFigures,
} from "./simulate/rulerbuzz";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many times slowed the drawing may run: the first that shows the long ruler at most one swing a second. */
const SLOWED = [10, 20, 50, 100, 200, 500] as const;
/** After so many swings of the long ruler both are plucked again. */
const SWINGS = 40;
/** The lowest tone the ear hears, Hz (Wikipedia's "Hearing range"). */
const HEARD_HZ = 20;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The ruler on the table's edge (`experiments.rulerbuzz`): two rulers plucked together, one hanging over half as far as the
 * other, from the browser port (`simulate/rulerbuzz.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function RulerbuzzPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rulerbuzz as RulerbuzzRequest | undefined) ?? null;
  const [chosen, setRuler] = useState<Ruler | null>(null);
  const ruler = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rulerbuzz"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rulerbuzz.at.pluck")}</p>
          <p>{t("experiments.rulerbuzz.at.you")}</p>
        </>
      }
      whatHappens={<RulerbuzzModel />}
      computed={<RulerbuzzComputed />}
      sweetSpot={<RulerbuzzTrick />}
    >
      {defaults.isPending || !ruler ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RulerbuzzPlay ruler={ruler} onRuler={setRuler} />
      )}
    </ExhibitFrame>
  );
}

/** The two rulers swinging, slowed, for the overview. */
export function RulerbuzzPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rulerbuzz as RulerbuzzRequest | undefined;
  return start ? <RulerbuzzPlay ruler={start} preview paused={paused} /> : <PreviewPending />;
}

/** How far the ruler hangs over, where the finger is, how thick it is and of what. */
function RulerbuzzSliders({ ruler, onRuler }: { ruler: Ruler; onRuler: (next: Partial<Ruler>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rulerbuzz.play.${key}`);
  return (
    <>
      <SliderField
        label={p("length")}
        unit="cm"
        value={ruler.length_cm}
        min={LENGTH_CM[0]}
        max={LENGTH_CM[1]}
        step={0.5}
        digits={1}
        marks={[15]}
        hint={p("length_hint")}
        onChange={(v) => onRuler({ length_cm: clamp(v, LENGTH_CM) })}
      />
      <SliderField
        label={p("gap")}
        unit="cm"
        value={ruler.gap_cm}
        min={GAP_CM[0]}
        max={GAP_CM[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("gap_hint")}
        onChange={(v) => onRuler({ gap_cm: clamp(v, GAP_CM) })}
      />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={ruler.thickness_mm}
        min={THICKNESS_MM[0]}
        max={THICKNESS_MM[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("thickness_hint")}
        onChange={(v) => onRuler({ thickness_mm: clamp(v, THICKNESS_MM) })}
      />
      <ToggleGroup
        label={p("material")}
        labelPlacement="above"
        size="sm"
        value={ruler.material}
        onChange={(material: Material) => onRuler({ material })}
        options={(Object.keys(MATERIALS) as Material[]).map((value) => ({ value, label: p(value) }))}
      />
    </>
  );
}

/** What the two rulers do, in words and in numbers. */
function RulerbuzzReadout({ ruler, shown }: { ruler: Ruler; shown: RulerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.rulerbuzz.play.${key}`, o);
  const { whole, half, ratio } = shown;
  const heard = whole.tone_hz >= HEARD_HZ ? "both" : half.tone_hz >= HEARD_HZ ? "short" : "none";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(ruler.gap_cm === 0 ? "status.edge" : "status.behind", { ratio: formatNumber(ratio, 2, locale) })}{" "}
        {p(`heard.${heard}`)}
      </p>
      <Figures
        tiles={[
          { key: "whole", label: p("whole"), value: whole.tone_hz, digits: 1, unit: "Hz" },
          { key: "half", label: p("half"), value: half.tone_hz, digits: 1, unit: "Hz" },
          { key: "up", label: p("up"), value: whole.up_hz, digits: 1, unit: "Hz", note: p("up_note") },
          { key: "down", label: p("down"), value: whole.down_hz, digits: 1, unit: "Hz", note: p("down_note") },
          { key: "lost", label: p("lost"), value: 100 * (1 - whole.kept), digits: 2, unit: "%", note: p("lost_note") },
          {
            key: "lost_half",
            label: p("lost_half"),
            value: 100 * (1 - half.kept),
            digits: 2,
            unit: "%",
            note: p("lost_note"),
          },
        ]}
      />
    </>
  );
}

function RulerbuzzPlay({
  ruler,
  onRuler,
  preview = false,
  paused = false,
}: { ruler: Ruler; onRuler?: (next: Ruler) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(0);
  const [sound, setSound] = useState(false);
  const shown = useMemo(() => figures(ruler), [ruler]);
  const { available } = useRulers(sound && running, shown.whole, shown.half);
  const slowed = SLOWED.find((times) => shown.whole.tone_hz / times <= 1) ?? SLOWED[SLOWED.length - 1];

  useFrameLoop(running, (dt) => setSeconds((now) => (now + dt / slowed) % (SWINGS / shown.whole.tone_hz)));

  /** Another ruler is plucked anew. */
  const change = (next: Ruler) => {
    onRuler?.(next);
    setSeconds(0);
  };

  // A check case's "Set it up": its ruler, plucked anew.
  useCheckSetting("rulerbuzz", (setting) => {
    if (preview || !onRuler) return false;
    const { material } = setting;
    change({
      length_cm: settingNumber(setting, "length_cm", ruler.length_cm),
      thickness_mm: settingNumber(setting, "thickness_mm", ruler.thickness_mm),
      gap_cm: settingNumber(setting, "gap_cm", ruler.gap_cm),
      material: material === "steel" || material === "beech" || material === "polystyrene" ? material : ruler.material,
    });
    if (startsRunning()) setRunning(true);
    return true;
  });

  const scene = <SceneView ruler={ruler} shown={shown} t={seconds} />;
  if (preview || !onRuler) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.rulerbuzz.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSeconds(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { times: formatNumber(slowed, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TraceView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rulerbuzz.chart.trace_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RulerbuzzSliders ruler={ruler} onRuler={(next) => change({ ...ruler, ...next })} />
          <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
          <RulerbuzzReadout ruler={ruler} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
