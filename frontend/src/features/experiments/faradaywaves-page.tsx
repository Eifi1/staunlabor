import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FaradaywavesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/faradaywaves";
import { ExhibitFrame } from "./exhibit-frame";
import { FaradaywavesComputed, FaradaywavesModel, FaradaywavesTrick } from "./faradaywaves-sections";
import { SceneView, ThresholdView, TracesView } from "./faradaywaves-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { REST, figures, swell, type Liquid, type RippleFigures, type Setup } from "./simulate/faradaywaves";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const LIQUIDS: readonly Liquid[] = ["water", "thin", "thick"];
const HZ = [20, 100] as const;
const DEPTH_MM = [2, 10] as const;
const SHAKE_G = [0.05, 15] as const;
/** The slow motion: shakes drawn a second. In the preview, which begins with the ripples at their fullest, half as many. */
const PACE = 2;
const PREVIEW = { pace: 1, start: 0.75 } as const;
/** What the button skips, and how far above the threshold the other one shakes. */
const SKIP = 20;
const JUST_ABOVE = 1.2;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The run: shakes so far, and how high the ripples swing as a share of the page's highest. */
interface Motion {
  shakes: number;
  height: number;
}
const STILL: Motion = { shakes: 0, height: REST };

/** The setup a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  return {
    liquid: LIQUIDS.find((liquid) => liquid === setting.liquid) ?? s.liquid,
    hz: clamp(settingNumber(setting, "hz", s.hz), HZ),
    depth_mm: clamp(settingNumber(setting, "depth_mm", s.depth_mm), DEPTH_MM),
    shake_g: clamp(settingNumber(setting, "shake_g", s.shake_g), SHAKE_G),
  };
}

type Phase = "ready" | "growing" | "full" | "fading" | "flat";

function phaseOf(shown: RippleFigures, { shakes, height }: Motion): Phase {
  if (shakes === 0) return "ready";
  if (shown.growth_s > 0) return height < 1 ? "growing" : "full";
  return height > REST ? "fading" : "flat";
}

/** An acceleration in g as the page writes it: finer where it is small. */
const digitsOf = (g: number) => (g < 1 ? 3 : 2);

/** What is seen after so many shakes, and what the ripples do. */
function useStatus(shown: RippleFigures, motion: Motion): { now: string; widest: string } {
  const { t } = useTranslation();
  const locale = useLocale();
  const phase = phaseOf(shown, motion);
  const double = shown.double_shakes ?? 0;
  const say = (shakes: number) =>
    t(`experiments.faradaywaves.play.status.${phase}`, {
      shakes: formatNumber(Math.floor(shakes), 0, locale),
      swings: formatNumber(Math.floor(shakes / 2), 0, locale),
      double: formatNumber(double, double < 100 ? 1 : 0, locale),
      limit: formatNumber(shown.threshold_g, digitsOf(shown.threshold_g), locale),
    });
  return { now: say(motion.shakes), widest: say(999) };
}

/**
 * Faraday's waves (`experiments.faradaywaves`): a dish of liquid shaken up and down, and the ripples that swing at half its beat, from the
 * browser port (`simulate/faradaywaves.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FaradaywavesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.faradaywaves as FaradaywavesRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="faradaywaves"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.faradaywaves.at.dish")}</p>
          <p>{t("experiments.faradaywaves.at.slow")}</p>
          <p>{t("experiments.faradaywaves.at.glass")}</p>
        </>
      }
      whatHappens={<FaradaywavesModel />}
      computed={<FaradaywavesComputed />}
      sweetSpot={<FaradaywavesTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FaradaywavesPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The ripples at their fullest, turning over with every shake, for the overview. */
export function FaradaywavesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.faradaywaves as FaradaywavesRequest | undefined;
  return start ? <FaradaywavesPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The liquid, and a shaking just above its threshold, above the views. */
function Choices({
  setup,
  shown,
  onLiquid,
  onChange,
}: {
  setup: Setup;
  shown: RippleFigures;
  onLiquid: (liquid: Liquid) => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.faradaywaves.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("liquid")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.liquid}
        onChange={onLiquid}
        options={LIQUIDS.map((liquid) => ({ value: liquid, label: p(`liquids.${liquid}`) }))}
      />
      <Button
        size="sm"
        variant="secondary"
        onClick={() => onChange({ shake_g: clamp(JUST_ABOVE * shown.threshold_g, SHAKE_G) })}
      >
        {p("just")}
      </Button>
    </div>
  );
}

/** The shaking and the depth, what the ripples do, and the figures, in the column beside the views. */
function Controls({
  setup,
  shown,
  motion,
  onChange,
}: {
  setup: Setup;
  shown: RippleFigures;
  motion: Motion;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.faradaywaves.play.${key}`);
  const { now, widest } = useStatus(shown, motion);
  return (
    <>
      <SliderField
        label={p("shake")}
        hint={p("shake_hint")}
        unit="g"
        log
        min={SHAKE_G[0]}
        max={SHAKE_G[1]}
        step={0.01}
        digits={2}
        value={setup.shake_g}
        onChange={(v) => onChange({ shake_g: clamp(v, SHAKE_G) })}
      />
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" widest={[widest]}>
        {now}
      </StatusLine>
      <SliderField
        label={p("hz")}
        hint={p("hz_hint")}
        unit="Hz"
        min={HZ[0]}
        max={HZ[1]}
        step={1}
        digits={0}
        value={setup.hz}
        onChange={(v) => onChange({ hz: clamp(v, HZ) })}
      />
      <SliderField
        label={p("depth")}
        hint={p("depth_hint")}
        unit="mm"
        min={DEPTH_MM[0]}
        max={DEPTH_MM[1]}
        step={0.1}
        digits={1}
        value={setup.depth_mm}
        onChange={(v) => onChange({ depth_mm: clamp(v, DEPTH_MM) })}
      />
      <Figures
        tiles={[
          { key: "ripple", label: p("ripple"), value: shown.ripple_hz, digits: 1, unit: "Hz" },
          { key: "wave", label: p("wave"), value: shown.wave_mm, digits: 1, unit: "mm" },
          {
            key: "limit",
            label: p("limit"),
            value: shown.threshold_g,
            digits: digitsOf(shown.threshold_g),
            unit: "g",
          },
          { key: "stroke", label: p("stroke"), value: shown.stroke_mm, digits: 2, unit: "mm" },
          { key: "damping", label: p("damping"), value: Math.LN2 / shown.damping_s, digits: 3, unit: "s" },
        ]}
      />
    </>
  );
}

function FaradaywavesPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [motion, setMotion] = useState<Motion>(preview ? { shakes: PREVIEW.start, height: 1 } : STILL);
  const shown = useMemo(() => figures(setup), [setup]);

  /** So many shakes on, the ripples growing or fading by what is set now. */
  const goOn = (shakes: number) =>
    setMotion((m) => ({ shakes: m.shakes + shakes, height: swell(setup, shown.growth_s, m.height, shakes) }));
  useFrameLoop(running, (dt) => goOn(dt * (preview ? PREVIEW.pace : PACE)));

  /** The shaking or the depth changed on the way: the ripples go on from where they are. */
  const change = (next: Partial<Setup>) => onSetup?.({ ...setup, ...next });

  // A check case's "Set it up": its dish, from the start.
  useCheckSetting("faradaywaves", (setting) => {
    if (preview || !onSetup) return false;
    setMotion(STILL);
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} height={motion.height} shakes={motion.shakes} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.faradaywaves.play.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => goOn(SKIP)}>
            {p("skip", { shakes: n(SKIP) })}
          </Button>
          <RunPauseButton running={running} started={motion.shakes > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setMotion(STILL)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices
            setup={setup}
            shown={shown}
            onLiquid={(liquid) => {
              setMotion(STILL);
              change({ liquid });
            }}
            onChange={change}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { pace: n(PACE), hz: n(setup.hz) })} {p(`patterns.${setup.liquid}_${shown.pattern}`)}
            </figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1" data-no-dock>
              <TracesView shakes={motion.shakes} />
              <figcaption className="text-center text-caption text-muted">{p("traces_caption")}</figcaption>
            </figure>
            <figure className="space-y-1" data-no-dock>
              <ThresholdView setup={setup} />
              <figcaption className="text-center text-caption text-muted">
                {p("limit_caption")}
                {setup.liquid === "thin" && setup.depth_mm === 3 && ` ${p("limit_measured")}`}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} shown={shown} motion={motion} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
