import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WindturbineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/windturbine";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BEST_REST,
  CUT_IN,
  CUT_OUT,
  figures,
  givenShare,
  MACHINE_M,
  throughShare,
  type Wheel,
  type WindturbineFigures,
} from "./simulate/windturbine";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WindturbineComputed, WindturbineModel, WindturbineTrick } from "./windturbine-sections";
import { PowerChart, SceneView } from "./windturbine-views";

/** The sliders' ends; what is left of the wind in per cent. */
const REST = { lowest: 10, highest: 100 } as const;
const WIND = { lowest: 1, highest: 30 } as const;
const DIAMETER = { lowest: 10, highest: 250 } as const;
const MEAN = { lowest: 3, highest: 12 } as const;
/** How many of the wheel's radii the drawn air goes in a second for each m/s of wind. */
const PACE = 0.15;
/** The preview's braking: from none to hard and back in so many seconds. */
const PREVIEW = { middle: 0.55, swing: 0.45, loop: 12 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The wheel in the wind (`experiments.windturbine`): a wheel that brakes the air
 * going through it, the tube of air that widens behind it, and what it catches,
 * from the browser port (`simulate/windturbine.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WindturbinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.windturbine as WindturbineRequest | undefined) ?? null;
  const [chosen, setWheel] = useState<Wheel | null>(null);
  const wheel = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="windturbine"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.windturbine.at.wheel")}</p>
          <p>{t("experiments.windturbine.at.brake")}</p>
          <p>{t("experiments.windturbine.at.tube")}</p>
        </>
      }
      whatHappens={<WindturbineModel />}
      computed={<WindturbineComputed />}
      sweetSpot={<WindturbineTrick />}
    >
      {defaults.isPending || !wheel ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WindturbinePlay wheel={wheel} onWheel={setWheel} />
      )}
    </ExhibitFrame>
  );
}

/** The page's wheel braked harder and let go again, over and over, for the overview. */
export function WindturbinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.windturbine as WindturbineRequest | undefined;
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const rest = PREVIEW.middle + PREVIEW.swing * Math.cos((2 * Math.PI * clock) / PREVIEW.loop);
  return <SceneView wheel={{ ...start, rest }} way={clock * PACE * start.wind_m_s} />;
}

/** Which line the braking calls for: none, too gentle, the best, too hard. */
function statusKey(rest: number): "free" | "gentle" | "best" | "hard" {
  if (rest > 0.995) return "free";
  if (Math.abs(rest - BEST_REST) < 0.005) return "best";
  return rest > BEST_REST ? "gentle" : "hard";
}

/** The braking, the wind, the wheel and the year. */
function WindturbineSliders({ wheel, onWheel }: { wheel: Wheel; onWheel: (next: Wheel) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.windturbine.play.${key}`);
  const set = (next: Partial<Wheel>) => onWheel({ ...wheel, ...next });
  return (
    <>
      <SliderField
        label={p("rest")}
        unit="%"
        value={wheel.rest * 100}
        min={REST.lowest}
        max={REST.highest}
        step={1}
        digits={0}
        hint={p("rest_hint")}
        onChange={(v) => set({ rest: clamp(v, REST) / 100 })}
      />
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={wheel.wind_m_s}
        min={WIND.lowest}
        max={WIND.highest}
        step={0.5}
        digits={1}
        marks={[8, 16]}
        hint={p("wind_hint")}
        onChange={(v) => set({ wind_m_s: clamp(v, WIND) })}
      />
      <SliderField
        label={p("diameter")}
        unit="m"
        value={wheel.diameter_m}
        min={DIAMETER.lowest}
        max={DIAMETER.highest}
        step={1}
        digits={0}
        marks={[MACHINE_M]}
        hint={p("diameter_hint")}
        onChange={(v) => set({ diameter_m: clamp(v, DIAMETER) })}
      />
      <SliderField
        label={p("mean")}
        unit="m/s"
        value={wheel.mean_m_s}
        min={MEAN.lowest}
        max={MEAN.highest}
        step={0.1}
        digits={1}
        hint={p("mean_hint")}
        onChange={(v) => set({ mean_m_s: clamp(v, MEAN) })}
      />
    </>
  );
}

/** An amount in the unit that suits it: thousands in the larger one, small ones with two digits. */
function sized(value: number, small: string, large: string) {
  if (value >= 1000) return { value: value / 1000, digits: 2, unit: large };
  return { value, digits: value < 10 ? 2 : 0, unit: small };
}

function WindturbineTiles({ wheel, shown }: { wheel: Wheel; shown: WindturbineFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.windturbine.play.${key}`);
  const off = wheel.wind_m_s < CUT_IN || wheel.wind_m_s > CUT_OUT;
  return (
    <Figures
      tiles={[
        { key: "wind", label: p("wind_tile"), ...sized(shown.wind_kw, "kW", "MW") },
        { key: "caught", label: p("caught_tile"), ...sized(shown.caught_kw, "kW", "MW") },
        { key: "best", label: p("best_tile"), ...sized(shown.best_kw, "kW", "MW") },
        {
          key: "machine",
          label: p("machine_tile"),
          ...sized(shown.machine_kw, "kW", "MW"),
          note: off ? p("machine_off") : undefined,
        },
        { key: "year", label: p("year_tile"), ...sized(shown.year_mwh, "MWh", "GWh") },
        { key: "capacity", label: p("capacity_tile"), value: 100 * shown.capacity, digits: 1, unit: "%" },
        { key: "even", label: p("even_tile"), ...sized(shown.even_mwh, "MWh", "GWh") },
      ]}
    />
  );
}

function WindturbinePlay({ wheel, onWheel }: { wheel: Wheel; onWheel: (next: Wheel) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [way, setWay] = useState(0);
  const shown = figures(wheel);

  useFrameLoop(running, (dt) => setWay((w) => w + dt * PACE * wheel.wind_m_s));

  // A check case's "Set it up": its wind, wheel, braking and year.
  useCheckSetting("windturbine", (setting) => {
    const n = (key: keyof Wheel) => settingNumber(setting, key, wheel[key]);
    onWheel({ wind_m_s: n("wind_m_s"), diameter_m: n("diameter_m"), rest: n("rest"), mean_m_s: n("mean_m_s") });
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.windturbine.play.${key}`, o);
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  const status = p(`status.${statusKey(wheel.rest)}`, {
    through: percent(throughShare(wheel.rest)),
    round: percent(shown.round_share),
    given: percent(givenShare(wheel.rest)),
    caught: formatNumber(100 * shown.caught_share, 1, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={way > 0} />
          <Button
            variant="secondary"
            size="sm"
            disabled={wheel.rest === BEST_REST}
            onClick={() => onWheel({ ...wheel, rest: BEST_REST })}
          >
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView wheel={wheel} way={way} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PowerChart wheel={wheel} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.windturbine.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WindturbineSliders wheel={wheel} onWheel={onWheel} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <WindturbineTiles wheel={wheel} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
