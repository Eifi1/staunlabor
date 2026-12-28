import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SlipperyiceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/slipperyice";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  GLASS_FRICTION,
  LOAD_N,
  RADIUS_MM,
  TEMPERATURE_C,
  type IceFigures,
  type Setup,
} from "./simulate/slipperyice";
import { SlipperyiceComputed, SlipperyiceModel, SlipperyiceTrick } from "./slipperyice-sections";
import { FrictionChart, FrictionLegend, SceneView } from "./slipperyice-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The push is shown at a tenth of its pace: in life it is over in under half a second. */
const PACE = 0.1;
/** The balls of the measurements: Weber and others' of steel, Liefferink and others' two of silicon carbide. */
const BALLS = [
  ["steel", { radius_mm: 2.4, load_n: 1 }],
  ["small", { radius_mm: 0.75, load_n: 2.5 }],
  ["large", { radius_mm: 6, load_n: 2.5 }],
] as const;
/** Within this factor of the ball's least friction the status line calls the temperature its best. */
const NEAR_BEST = 1.02;
/** The preview: ice at the ball's best, a push every so many seconds of the overview's clock. */
const PREVIEW = { temperature_c: -7, loop: 5.5 } as const;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    temperature_c: settingNumber(setting, "temperature_c", current.temperature_c),
    radius_mm: settingNumber(setting, "radius_mm", current.radius_mm),
    load_n: settingNumber(setting, "load_n", current.load_n),
  };
}

/** What the push has brought: nothing yet, on its way, or both balls at rest, with what braked the one on the ice. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  shown: IceFigures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.slipperyice.play.status.${key}`, values);
  if (clock === null) return say("ready", { ice: n(shown.friction, 3), glass: n(GLASS_FRICTION, 1) });
  if (clock < shown.ice_s) return say("under_way", { glass: n(shown.glass_s, 2) });
  const slid = say("slid", { ice: n(shown.ice_mm, 1), glass: n(shown.glass_mm, 1) });
  if (shown.friction < NEAR_BEST * shown.best_friction) return `${slid} ${say("best")}`;
  if (shown.groove > shown.surface) return `${slid} ${say("groove", { width: n(shown.width_mm, 2) })}`;
  return `${slid} ${say("layer")}`;
}

/**
 * Why ice is slippery (`experiments.slipperyice`): the same push for a ball on ice and on glass, and the friction over the ice's
 * temperature, from the browser port (`simulate/slipperyice.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function SlipperyicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.slipperyice as SlipperyiceRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="slipperyice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.slipperyice.at.push")}</p>
          <p>{t("experiments.slipperyice.at.layer")}</p>
        </>
      }
      whatHappens={<SlipperyiceModel />}
      computed={<SlipperyiceComputed />}
      sweetSpot={<SlipperyiceTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SlipperyicePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A push on ice at −7 °C and on glass, again and again, for the overview. */
export function SlipperyicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.slipperyice as SlipperyiceRequest | undefined;
  if (!start) return <PreviewPending />;
  return <SlipperyicePlay setup={{ ...start, temperature_c: PREVIEW.temperature_c }} preview paused={paused} />;
}

/** The ice, the ball and its load, what happened and the figures, in the column beside the views. */
function SlipperyiceControls({
  setup,
  onSetup,
  status,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  status: string;
  shown: IceFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.slipperyice.play.${key}`);
  const slider = (key: keyof Setup, unit: string, range: readonly [number, number]) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range[0],
    max: range[1],
    value: setup[key],
    onChange: (v: number) => onSetup({ ...setup, [key]: clamp(v, range) }),
  });
  return (
    <>
      <SliderField {...slider("temperature_c", "°C", TEMPERATURE_C)} step={0.1} digits={1} marks={[-54.2, -7.4, -1]} />
      <SliderField {...slider("radius_mm", "mm", RADIUS_MM)} step={0.05} digits={2} marks={[2.4]} />
      <SliderField {...slider("load_n", "N", LOAD_N)} step={0.1} digits={1} />
      {/* Four lines kept free: the sentences before and on the way are shorter, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary">{status}</StatusLine>
      <Figures
        tiles={[
          { key: "friction", label: p("friction"), value: shown.friction, digits: 3 },
          { key: "best", label: p("best"), value: shown.best_c, digits: 1, unit: "°C" },
          { key: "hardness", label: p("hardness"), value: shown.hardness_mpa, digits: 1, unit: "MPa" },
          { key: "melting", label: p("melting"), value: shown.melting_mpa, digits: 1, unit: "MPa" },
        ]}
      />
    </>
  );
}

function SlipperyicePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const shown = figures(setup);
  const end = shown.ice_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PACE) % (PREVIEW.loop * PACE));
      return;
    }
    const next = (clock ?? 0) + dt * PACE;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** The push: the clock from naught; for a reader who asked for reduced motion both balls stand at once where they stop. */
  const push = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) push();
    else setRunning(next);
  };
  /** Any other ice or ball: nothing pushed yet. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its ice, ball and load.
  useCheckSetting("slipperyice", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} clock={clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.slipperyice.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={push}>
            {p("push")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {BALLS.map(([key, ball]) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...setup, ...ball })}>
              {p(`balls.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FrictionChart setup={setup} shown={shown} />
            <FrictionLegend setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.slipperyice.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SlipperyiceControls
            setup={setup}
            onSetup={change}
            status={statusOf(t, shown, clock, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
