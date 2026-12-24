import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SurfaceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/surface";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { GRAIN_MM, MASS_KG, figures, type Setup, type SurfaceFigures } from "./simulate/surface";
import { SIDE } from "./stage";
import { SurfaceComputed, SurfaceModel, SurfaceTrick } from "./surface-sections";
import { BurnView, rough, timeParts, timeText, widthDigits, type Clock } from "./surface-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawing takes for the grains, then rests, then for what is left of the ball, in seconds. */
const GRAINS_S = 4;
const REST_S = 1;
const BALL_S = 5;
const END_S = GRAINS_S + REST_S + BALL_S;
/** How long the preview shows the end. */
const PREVIEW_REST_S = 1;
/** Under this share burnt the status says "not a thousandth", over it how much is left. */
const HARDLY = 0.001;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The drawn clock after `drawn` seconds: evenly to the grains' end, a rest, then evenly to the ball's. */
function clockAt(drawn: number, shown: SurfaceFigures): Clock {
  const ball = shown.lump_s - shown.burn_s;
  if (drawn <= GRAINS_S + REST_S) {
    return { seconds: shown.burn_s * Math.min(1, drawn / GRAINS_S), slower: GRAINS_S / shown.burn_s };
  }
  const share = Math.min(1, (drawn - GRAINS_S - REST_S) / BALL_S);
  // At its end the ball's own time, so that no rounding leaves a crumb of it.
  return { seconds: share === 1 ? shown.lump_s : shown.burn_s + share * ball, slower: BALL_S / ball };
}

/**
 * Flour that goes up in a flash (`experiments.surface`): the same flour as one ball and as grains, lit at the
 * same moment, from the browser port (`simulate/surface.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function SurfacePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.surface as SurfaceRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="surface"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.surface.at.flour")}</p>
          <p>{t("experiments.surface.at.page")}</p>
        </>
      }
      whatHappens={<SurfaceModel />}
      computed={<SurfaceComputed />}
      sweetSpot={<SurfaceTrick setup={setup ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SurfacePlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The grains gone in a flash and the ball after them, again and again, for the overview. */
export function SurfacePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.surface as SurfaceRequest | undefined;
  return start ? <SurfacePlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** How long each burns, and what is left of the ball when the grains are gone. */
function useStatus(shown: SurfaceFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values = { grain: timeText(shown.burn_s, locale), ball: timeText(shown.lump_s, locale) };
  if (1 - shown.lump_left < HARDLY) return t("experiments.surface.play.status.hardly", values);
  const left = formatNumber(100 * shown.lump_left, shown.lump_left > 0.01 && shown.lump_left < 0.99 ? 0 : 1, locale);
  return t("experiments.surface.play.status.left", { ...values, left });
}

function SurfaceSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.surface.play.${key}`);
  return (
    <>
      <SliderField
        label={p("grain")}
        unit="mm"
        value={setup.grain_mm}
        min={GRAIN_MM[0]}
        max={GRAIN_MM[1]}
        step={0.001}
        digits={widthDigits(setup.grain_mm)}
        log
        marks={[0.05]}
        hint={p("grain_hint")}
        onChange={(v) => onChange({ grain_mm: clamp(v, GRAIN_MM) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={setup.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={0.1}
        digits={setup.mass_kg < 10 ? 2 : 1}
        log
        marks={[1]}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: clamp(v, MASS_KG) })}
      />
    </>
  );
}

function SurfaceTiles({ shown }: { shown: SurfaceFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.surface.play.${key}`);
  const area = (value: number) => ({ value, digits: value < 1 ? 3 : value < 100 ? 1 : 0, unit: "m²" });
  const times = (value: number) => ({ value: rough(value), digits: value < 10 ? 1 : 0 });
  const coal = shown.coal_s === null ? { value: null, digits: 0, note: p("too_small") } : timeParts(shown.coal_s);
  return (
    <Figures
      tiles={[
        { key: "area", label: p("area"), ...area(shown.area_m2) },
        { key: "ball_area", label: p("ball_area"), ...area(shown.lump_area_m2) },
        { key: "more", label: p("more"), ...times(shown.more) },
        { key: "faster", label: p("faster"), ...times(shown.faster) },
        { key: "burn", label: p("burn"), ...timeParts(shown.burn_s) },
        { key: "ball_burn", label: p("ball_burn"), ...timeParts(shown.lump_s) },
        { key: "coal", label: p("coal"), ...coal },
      ]}
    />
  );
}

function SurfacePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [drawn, setDrawn] = useState(0);
  const shown = figures(setup);
  const status = useStatus(shown);
  const over = drawn >= END_S;

  useFrameLoop(running, (dt) => {
    if (preview) setDrawn((d) => (d >= END_S + PREVIEW_REST_S ? 0 : d + dt));
    else if (over) setRunning(false);
    else setDrawn(Math.min(END_S, drawn + dt));
  });

  /** Other grains or more flour: both are lit anew, unless the reader wants no motion. */
  const change = (next: Partial<Setup>) => {
    onSetup?.({ ...setup, ...next });
    setDrawn(0);
    setRunning(startsRunning());
  };
  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && over) setDrawn(0);
    setRunning(on);
  };

  // A check case's "Set it up": its grains and its flour.
  useCheckSetting("surface", (setting) => {
    if (preview) return false;
    change({
      grain_mm: settingNumber(setting, "grain_mm", setup.grain_mm),
      mass_kg: settingNumber(setting, "mass_kg", setup.mass_kg),
    });
    return true;
  });

  const scene = <BurnView setup={setup} shown={shown} clock={clockAt(drawn, shown)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.surface.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={drawn > 0 && !over} />
          <RestartButton onClick={() => setDrawn(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SurfaceSliders setup={setup} onChange={change} />
          <SurfaceTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
