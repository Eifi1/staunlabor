import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { DecafRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/decaf";
import { DecafComputed, DecafModel, DecafTrick } from "./decaf-sections";
import { PlantView, TimeChart } from "./decaf-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CRITICAL_BAR, figures, FLOW_KG, MOST_H, PRESSURE_BAR, type DecafFigures, type Tank } from "./simulate/decaf";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's pace: hours of the tank's clock a second. */
const PACE = 2;
/** The preview begins with some of the caffeine out already, and starts anew after a day. */
const PREVIEW_FROM_H = 1.5;

const within = ([low, high]: readonly [number, number], v: number) => Math.min(high, Math.max(low, v));
const tankOf = ({ pressure_bar, flow_kg }: DecafRequest): Tank => ({ pressure_bar, flow_kg });

/**
 * Coffee without caffeine (`experiments.decaf`): green beans in squeezed carbon dioxide that goes round through a wash tower,
 * from the browser port (`simulate/decaf.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function DecafPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.decaf as DecafRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="decaf"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.decaf.at.plant")}</p>
          <p>{t("experiments.decaf.at.play")}</p>
        </>
      }
      whatHappens={<DecafModel />}
      computed={<DecafComputed />}
      sweetSpot={<DecafTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DecafPlay start={tankOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The beans emptying, again and again, for the overview. */
export function DecafPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.decaf as DecafRequest | undefined;
  return start ? <DecafPlay start={tankOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how long this tank takes, and below the critical pressure that its gas is a thin one. */
function statusOf(tank: Tank, shown: DecafFigures): "gas" | "slow" | "done" {
  if (tank.pressure_bar < CRITICAL_BAR) return "gas";
  return shown.goal_h > MOST_H ? "slow" : "done";
}

function tilesOf(p: (key: string) => string, shown: DecafFigures): Tile[] {
  const long = shown.goal_h > MOST_H;
  return [
    { key: "density", label: p("density_tile"), value: shown.density_kg_m3, digits: 0, unit: "kg/m³" },
    { key: "most", label: p("most_tile"), value: shown.most_ppm, digits: shown.most_ppm < 10 ? 2 : 0, unit: "mg/kg" },
    { key: "half", label: p("half_tile"), value: shown.half_h, digits: long ? 0 : 1, unit: "h" },
    { key: "goal", label: p("goal_tile"), value: shown.goal_h, digits: long ? 0 : 1, unit: "h" },
    { key: "goal_kg", label: p("goal_kg_tile"), value: shown.goal_kg, digits: 0, unit: "kg", note: p("per_coffee") },
    {
      key: "counter_kg",
      label: p("counter_tile"),
      value: shown.counter_kg,
      digits: 0,
      unit: "kg",
      note: p("per_coffee"),
    },
  ];
}

/** The pressure and the stream, how long it takes in words, and the figures, beside the views. */
function DecafControls({ tank, shown, onTank }: { tank: Tank; shown: DecafFigures; onTank: (tank: Tank) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.decaf.play.${key}`, o);
  const status = statusOf(tank, shown);
  const hours = status === "done" ? formatNumber(shown.goal_h, 1, locale) : formatSig(shown.goal_h, locale, 2);
  return (
    <>
      <SliderField
        label={p("pressure")}
        unit="bar"
        value={tank.pressure_bar}
        min={PRESSURE_BAR[0]}
        max={PRESSURE_BAR[1]}
        step={5}
        digits={0}
        hint={p("pressure_hint")}
        onChange={(v) => onTank({ ...tank, pressure_bar: within(PRESSURE_BAR, v) })}
      />
      <SliderField
        label={p("flow")}
        unit="kg/h"
        value={tank.flow_kg}
        min={FLOW_KG[0]}
        max={FLOW_KG[1]}
        step={1}
        digits={0}
        hint={p("flow_hint")}
        onChange={(v) => onTank({ ...tank, flow_kg: within(FLOW_KG, v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${status}`, { hours })}
      </p>
      <Figures tiles={tilesOf((key) => p(key), shown)} />
    </>
  );
}

function DecafPlay({ start, preview = false, paused = false }: { start: Tank } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tank, setTank] = useState(start);
  const [hours, setHours] = useState(preview ? PREVIEW_FROM_H : 0);
  const shown = figures(tank);

  useFrameLoop(running, (dt) => {
    const next = hours + dt * PACE;
    if (preview) {
      setHours(next < MOST_H ? next : 0);
      return;
    }
    setHours(Math.min(next, MOST_H));
    if (next >= MOST_H) setRunning(false);
  });

  // A check case's "Set it up": its tank after the whole day.
  useCheckSetting("decaf", (setting) => {
    if (preview) return false;
    setTank({
      pressure_bar: within(PRESSURE_BAR, settingNumber(setting, "pressure_bar", tank.pressure_bar)),
      flow_kg: within(FLOW_KG, settingNumber(setting, "flow_kg", tank.flow_kg)),
    });
    setHours(MOST_H);
    setRunning(false);
    return true;
  });

  const scene = <PlantView tank={tank} shown={shown} hours={hours} />;
  if (preview) return scene;

  // Another tank starts with fresh beans; for a reader who asked for reduced motion the day has passed at once.
  const refill = (next: Tank) => {
    const moves = startsRunning();
    setTank(next);
    setHours(moves ? 0 : MOST_H);
    setRunning(moves);
  };
  const p = (key: string) => t(`experiments.decaf.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The day is over: fresh beans.
              if (on && hours >= MOST_H) setHours(0);
              setRunning(on);
            }}
            started={hours > 0}
          />
          <RestartButton onClick={() => setHours(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeChart tank={tank} hours={hours} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.decaf.chart.time_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DecafControls tank={tank} shown={shown} onTank={refill} />
        </div>
      </div>
    </WidgetCard>
  );
}
