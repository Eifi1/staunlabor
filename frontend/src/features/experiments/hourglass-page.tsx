import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HourglassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hourglass";
import { ExhibitFrame } from "./exhibit-frame";
import { HourglassComputed, HourglassModel, HourglassTrick } from "./hourglass-sections";
import { CLOCK, momentAt, ScaleChart, scaleText, SceneView } from "./hourglass-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BRONZE_KG_M3, figures, G0, SAND_KG_M3, TIMER, type Glass, type HourglassFigures } from "./simulate/hourglass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const RUN_S = { lowest: 1, highest: 300 } as const;
const HEIGHT_CM = { lowest: 5, highest: 30 } as const;
const FILL_PCT = { lowest: 10, highest: 80 } as const;
/** How many seconds the page's clock takes for the whole run, however long the glass runs. */
const PLAYED_S = 18;
/** Where on the page's clock the preview begins. */
const PREVIEW_FROM = 0.3;
/** The page's clock for the moments the check cases are about. */
const AT: Record<string, number> = {
  landing: CLOCK.first - 1e-6,
  flow: (CLOCK.first + CLOCK.empty) / 2,
  end: CLOCK.over - 1e-6,
};

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The glass a check case asks for, over the reader's. */
function glassFrom(glass: Glass, setting: CheckSetting): Glass {
  const n = (key: keyof Glass) => settingNumber(setting, key, glass[key]);
  return {
    radius_m: n("radius_m"),
    height_m: n("height_m"),
    fill: n("fill"),
    density: n("density"),
    run_s: n("run_s"),
  };
}

/**
 * Does falling sand weigh? (`experiments.hourglass`): an hourglass runs on a scale,
 * which shows a little too little, a hair too much and a little too much, from the
 * browser port (`simulate/hourglass.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function HourglassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hourglass as HourglassRequest | undefined) ?? null;
  const [chosen, setGlass] = useState<Glass | null>(null);
  const glass = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hourglass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hourglass.at.scale")}</p>
          <p>{t("experiments.hourglass.at.air")}</p>
          <p>{t("experiments.hourglass.at.lab")}</p>
        </>
      }
      whatHappens={<HourglassModel />}
      computed={<HourglassComputed />}
      sweetSpot={<HourglassTrick glass={glass} />}
    >
      {defaults.isPending || !glass || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HourglassPlay glass={glass} lab={start} onGlass={setGlass} />
      )}
    </ExhibitFrame>
  );
}

/** The laboratory's glass running through, again and again, for the overview; its first frame, all a held
 *  preview shows, has the first grains about to land. */
export function HourglassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hourglass as HourglassRequest | undefined;
  const [clock, setClock] = useState(PREVIEW_FROM);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt / PLAYED_S) % 1));
  return start ? <SceneView glass={start} clock={clock} /> : <PreviewPending />;
}

/** Which glass stands on the scale, and what runs in it. */
function GlassChoice({ glass, lab, onGlass }: { glass: Glass; lab: Glass; onGlass: (next: Glass) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hourglass.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("powder")}
        labelPlacement="above"
        size="sm"
        value={glass.density === SAND_KG_M3 ? "sand" : "bronze"}
        onChange={(v: string) => onGlass({ ...glass, density: v === "sand" ? SAND_KG_M3 : BRONZE_KG_M3 })}
        options={[
          { value: "bronze", label: p("bronze") },
          { value: "sand", label: p("sand") },
        ]}
      />
      <Button variant="secondary" size="sm" onClick={() => onGlass(lab)}>
        {p("lab")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onGlass(TIMER)}>
        {p("timer")}
      </Button>
    </div>
  );
}

/** How long the glass runs, how far the sand falls, how much of it there is, and the moment shown. */
function HourglassSliders({
  glass,
  clock,
  onGlass,
  onClock,
}: {
  glass: Glass;
  clock: number;
  onGlass: (next: Glass) => void;
  onClock: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hourglass.play.${key}`);
  return (
    <>
      <SliderField
        label={p("run")}
        unit="s"
        value={glass.run_s}
        min={RUN_S.lowest}
        max={RUN_S.highest}
        step={0.01}
        digits={2}
        log
        marks={[1.16, 180]}
        hint={p("run_hint")}
        onChange={(v) => onGlass({ ...glass, run_s: clamp(v, RUN_S) })}
      />
      <SliderField
        label={p("height")}
        unit="cm"
        value={100 * glass.height_m}
        min={HEIGHT_CM.lowest}
        max={HEIGHT_CM.highest}
        step={0.5}
        digits={1}
        marks={[5, 21.5]}
        hint={p("height_hint")}
        onChange={(v) => onGlass({ ...glass, height_m: clamp(v, HEIGHT_CM) / 100 })}
      />
      <SliderField
        label={p("fill")}
        unit="%"
        value={100 * glass.fill}
        min={FILL_PCT.lowest}
        max={FILL_PCT.highest}
        step={5}
        digits={0}
        marks={[30, 50]}
        hint={p("fill_hint")}
        onChange={(v) => onGlass({ ...glass, fill: clamp(v, FILL_PCT) / 100 })}
      />
      <SliderField
        label={p("moment")}
        unit="%"
        value={100 * clock}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("moment_hint")}
        onChange={(v) => onClock(clamp(v, { lowest: 0, highest: 100 }) / 100)}
      />
    </>
  );
}

/** What the scale does in this stage, and the run's figures, under the sliders. */
function HourglassReadout({ glass, shown, clock }: { glass: Glass; shown: HourglassFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.hourglass.play.${key}`, o);
  const midway = momentAt(glass, shown, AT.flow);
  const grams = (kg: number) => 1000 * kg;
  // A thing's own mass on a scale: as many digits as its size needs.
  const digits = grams(shown.air_kg) < 1 ? 3 : 1;
  return (
    <>
      {/* The words change with the stage only: a reading that ran on would be read out without end. */}
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${momentAt(glass, shown, clock).stage}`, {
          sand: scaleText(shown.sand_kg * G0, locale),
          dip: scaleText(shown.dip_n, locale),
          air: scaleText(midway.air_n, locale),
          flow: scaleText(shown.flow_n, locale),
          peak: scaleText(shown.peak_n, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "sand", label: p("sand_tile"), value: grams(shown.sand_kg), digits: 1, unit: "g" },
          { key: "rate", label: p("rate_tile"), value: grams(shown.flow_kg_s), digits, unit: "g/s" },
          { key: "air", label: p("air_tile"), value: grams(shown.air_kg), digits, unit: "g" },
          { key: "hole", label: p("hole_tile"), value: 1000 * shown.hole_m, digits: 1, unit: "mm" },
          { key: "first", label: p("first_tile"), value: shown.first_s, digits: 2, unit: "s" },
          { key: "land", label: p("land_tile"), value: shown.land_m_s, digits: 2, unit: "m/s" },
        ]}
      />
      <p className="text-caption text-muted">
        {p("share", { ppm: formatNumber((1e6 * shown.flow_n) / (shown.sand_kg * G0), 1, locale) })}
      </p>
    </>
  );
}

function HourglassPlay({ glass, lab, onGlass }: { glass: Glass; lab: Glass; onGlass: (next: Glass) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(0);
  const shown = figures(glass);
  const over = clock >= 1;

  useFrameLoop(running && !over, (dt) => setClock((c) => Math.min(1, c + dt / PLAYED_S)));

  /** Any change turns the glass over again. */
  const change = (next: Glass) => {
    setClock(0);
    onGlass(next);
  };

  // A check case's "Set it up": its glass, stopped at the moment the case is about.
  useCheckSetting("hourglass", (setting) => {
    onGlass(glassFrom(glass, setting));
    setRunning(false);
    setClock(AT[String(setting.at)] ?? 0);
    return true;
  });

  const p = (key: string) => t(`experiments.hourglass.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(next) => {
              if (over) setClock(0);
              setRunning(next);
            }}
            started={clock > 0 && !over}
          />
          <RestartButton
            onClick={() => {
              setClock(0);
              setRunning(startsRunning());
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <GlassChoice glass={glass} lab={lab} onGlass={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView glass={glass} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ScaleChart glass={glass} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hourglass.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HourglassSliders
            glass={glass}
            clock={clock}
            onGlass={change}
            onClock={(next) => {
              setRunning(false);
              setClock(next);
            }}
          />
          <HourglassReadout glass={glass} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
