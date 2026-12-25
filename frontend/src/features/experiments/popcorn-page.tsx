import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PopcornRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/popcorn";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PopcornComputed, PopcornModel, PopcornTrick } from "./popcorn-sections";
import { KernelView, PressureChart } from "./popcorn-views";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  AIR_C,
  BAR_PA,
  figures,
  HOLDS_BAR,
  LONGEST_S,
  MOISTURE_PCT,
  type Hull,
  type Kernel,
  type KernelFigures,
} from "./simulate/popcorn";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds of heating a second on the page shows. */
const RATE = 10;
/** Over how many of the heating's seconds the flake opens on the page (a tenth of a second in truth), and how long the
 *  heating runs on after the pop. */
const OPENS_S = 4;
const AFTER_S = 8;
/** The driest kernels whose flakes were measured, water in %. */
const MEASURED_FROM_PCT = 7;
/** How long the preview rests on the flake, s. */
const REST_S = 3;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The moment the heating stops: a little after the pop, or after five minutes. */
const endOf = (shown: KernelFigures) =>
  shown.pops_s === null ? LONGEST_S : Math.min(LONGEST_S, shown.pops_s + AFTER_S);

/** How far the flake has opened, from 0 to 1. */
const openAt = (seconds: number, shown: KernelFigures) =>
  shown.pops_s === null ? 0 : clamp((seconds - shown.pops_s) / OPENS_S, [0, 1]);

/** The kernel a check case asks for, over the reader's. */
function kernelFrom(current: Kernel, setting: CheckSetting): Kernel {
  const n = (key: "moisture_pct" | "air_c" | "hull_bar" | "seconds") => settingNumber(setting, key, current[key]);
  return {
    moisture_pct: n("moisture_pct"),
    air_c: n("air_c"),
    hull_bar: n("hull_bar"),
    hull: setting.hull === "cracked" ? "cracked" : setting.hull === "whole" ? "whole" : current.hull,
    seconds: n("seconds"),
  };
}

/**
 * The kernel as a boiler (`experiments.popcorn`): one kernel of popcorn cut open in hot air, its water held back by the
 * hull until that gives way, from the browser port (`simulate/popcorn.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function PopcornPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.popcorn as PopcornRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="popcorn"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.popcorn.at.kernel")}</p>
          <p>{t("experiments.popcorn.at.play")}</p>
        </>
      }
      whatHappens={<PopcornModel />}
      computed={<PopcornComputed />}
      sweetSpot={<PopcornTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PopcornPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The popped flake, then a cold kernel heated until it pops, again and again, for the overview. */
export function PopcornPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((s) => s + dt));
  const start = defaults.data?.popcorn as PopcornRequest | undefined;
  if (!start) return <PreviewPending />;
  const end = endOf(figures(start));
  const into = (time % (REST_S + end / RATE)) - REST_S;
  const kernel = { ...start, seconds: into < 0 ? end : Math.min(end, into * RATE) };
  const shown = figures(kernel);
  return <KernelView kernel={kernel} shown={shown} share={openAt(kernel.seconds, shown)} />;
}

/** What the reader is told: cold still, held back, popped, too little pressure, or a crack. */
function statusOf(p: Say, kernel: Kernel, shown: KernelFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (kernel.hull === "cracked") return p(shown.temp_c < 100 ? "status.cracked" : "status.leaks");
  if (shown.popped) {
    const [temp, seconds] = [n(shown.temp_c, 0), n(shown.pops_s ?? 0, 0)];
    const dry = kernel.moisture_pct < MEASURED_FROM_PCT;
    return p(dry ? "status.popped_dry" : "status.popped", { temp, seconds, times: n(shown.flake_growth, 0) });
  }
  if (kernel.seconds >= LONGEST_S) return p("status.shut", { air: n(kernel.air_c, 0) });
  return p(shown.load_bar > 0 ? "status.holds" : "status.cold");
}

function PopcornTiles({ shown, whole }: { shown: KernelFigures; whole: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.popcorn.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "inside", label: p("inside_tile"), value: shown.inside_pa / BAR_PA, digits: 1, unit: "bar" },
        { key: "free", label: p("free_tile"), value: shown.water_pa / BAR_PA, digits: 1, unit: "bar" },
        { key: "pops", label: p("pops_tile"), value: whole ? shown.pops_c : null, digits: 0, unit: "°C" },
        {
          key: "when",
          label: p("when_tile"),
          value: shown.pops_s,
          digits: 0,
          unit: "s",
          note: shown.pops_s === null ? p("never") : undefined,
        },
        { key: "water", label: p("water_tile"), value: shown.water_mg, digits: 1, unit: "mg" },
        { key: "bound", label: p("bound_tile"), value: 100 * shown.activity, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The time in the heat, the water, the air and the hull. */
function PopcornSliders({
  kernel,
  onKernel,
  onSeconds,
}: {
  kernel: Kernel;
  onKernel: (next: Partial<Kernel>) => void;
  onSeconds: (seconds: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.popcorn.play.${key}`);
  return (
    <>
      <SliderField
        label={p("seconds")}
        unit="s"
        value={Math.round(kernel.seconds)}
        min={0}
        max={LONGEST_S}
        step={1}
        digits={0}
        onChange={(v) => onSeconds(clamp(v, [0, LONGEST_S]))}
      />
      <SliderField
        label={p("moisture")}
        hint={p("moisture_hint")}
        unit="%"
        value={kernel.moisture_pct}
        min={MOISTURE_PCT[0]}
        max={MOISTURE_PCT[1]}
        step={0.1}
        digits={1}
        marks={[13.5]}
        onChange={(v) => onKernel({ moisture_pct: clamp(v, MOISTURE_PCT) })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={kernel.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        marks={[200]}
        onChange={(v) => onKernel({ air_c: clamp(v, AIR_C) })}
      />
      {kernel.hull === "whole" && (
        <SliderField
          label={p("holds")}
          hint={p("holds_hint")}
          unit="bar"
          value={kernel.hull_bar}
          min={HOLDS_BAR[0]}
          max={HOLDS_BAR[1]}
          step={0.1}
          digits={1}
          marks={[8.8]}
          onChange={(v) => onKernel({ hull_bar: clamp(v, HOLDS_BAR) })}
        />
      )}
    </>
  );
}

function PopcornPlay({ start }: { start: Kernel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [kernel, setKernel] = useState<Kernel>(start);
  const shown = figures(kernel);
  const end = endOf(shown);
  const over = kernel.seconds >= end;
  const to = (seconds: number) => setKernel((was) => ({ ...was, seconds }));

  useFrameLoop(running && !over, (dt) =>
    setKernel((was) => ({ ...was, seconds: Math.min(end, was.seconds + dt * RATE) })),
  );

  /** Another kernel, or other air: cold again, and heated as the page opened. */
  const change = (next: Partial<Kernel>) => {
    setKernel((was) => ({ ...was, ...next, seconds: 0 }));
    setRunning(startsRunning());
  };
  const run = (on: boolean) => {
    if (on && over) to(0);
    setRunning(on);
  };

  // A check case's "Set it up": its whole kernel, at its moment.
  useCheckSetting("popcorn", (setting) => {
    setRunning(false);
    setKernel(kernelFrom(kernel, setting));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.popcorn.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={kernel.seconds > 0} />
          <RestartButton onClick={() => to(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.pops_s === null || kernel.seconds >= end}
            onClick={() => to(end)}
          >
            {p("skip")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("hull")}
            labelPlacement="above"
            size="sm"
            value={kernel.hull}
            onChange={(hull: Hull) => change({ hull })}
            options={(["whole", "cracked"] as const).map((hull) => ({ value: hull, label: p(hull) }))}
          />
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {statusOf(p, kernel, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <KernelView kernel={kernel} shown={shown} share={openAt(kernel.seconds, shown)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PressureChart kernel={kernel} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.popcorn.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PopcornSliders
            kernel={kernel}
            onKernel={change}
            onSeconds={(seconds) => {
              setRunning(false);
              to(seconds);
            }}
          />
          <PopcornTiles shown={shown} whole={kernel.hull === "whole"} />
        </div>
      </div>
    </WidgetCard>
  );
}
