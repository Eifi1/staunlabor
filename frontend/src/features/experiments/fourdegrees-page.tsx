import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FourdegreesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fourdegrees";
import { ExhibitFrame } from "./exhibit-frame";
import { FourdegreesComputed, FourdegreesModel, FourdegreesTrick } from "./fourdegrees-sections";
import { FlaskView, LevelChart } from "./fourdegrees-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DENSEST_C } from "./simulate/lakefreeze";
import { TEMP_C, VESSELS, figures, type FourdegreesFigures, type Setup, type Vessel } from "./simulate/fourdegrees";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.fourdegrees.play.status",
  widest: {
    contracts: { above: "00.0" },
    swells: { above: "00.0" },
    freezing: { above: "000" },
    over: { share: "000.0" },
  },
};

/** The run: so many degrees a second; then this share of ice a second, faster once the tube has long run over. */
const COOLING_K_S = 1.5;
const FREEZING = { slow: 0.01, fast: 0.15, until: 0.04 } as const;
/** The preview ends its round at this share of ice. */
const PREVIEW_FROZEN = 0.035;
/** Closer to the lowest level than this, in mm, the page writes 0.0. */
const LEVEL_MM = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The flask `dt` seconds on: cooled down to 0 °C, then freezing until all is ice. */
function cooled(setup: Setup, dt: number): Setup {
  if (setup.temp_c > 0) return { ...setup, temp_c: Math.max(0, setup.temp_c - COOLING_K_S * dt) };
  const speed = setup.frozen < FREEZING.until ? FREEZING.slow : FREEZING.fast;
  return { ...setup, frozen: Math.min(1, setup.frozen + speed * dt) };
}

/**
 * Colder, and yet bigger (`experiments.fourdegrees`): a flask of water with a riser tube, cooled past four degrees and
 * frozen, from the browser port (`simulate/fourdegrees.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function FourdegreesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fourdegrees as FourdegreesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="fourdegrees"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fourdegrees.at.flask")}</p>
          <p>{t("experiments.fourdegrees.at.cool")}</p>
        </>
      }
      whatHappens={<FourdegreesModel />}
      computed={<FourdegreesComputed />}
      sweetSpot={<FourdegreesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FourdegreesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The flask cooled until its tube runs over, again and again, for the overview. */
export function FourdegreesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fourdegrees as FourdegreesRequest | undefined;
  return start ? <FourdegreesLoop start={start} paused={paused} /> : <PreviewPending />;
}

function FourdegreesLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [setup, setSetup] = useState<Setup>(start);
  useFrameLoop(running, (dt) => setSetup((was) => (was.frozen >= PREVIEW_FROZEN ? start : cooled(was, dt))));
  return <FlaskView setup={setup} shown={figures(setup)} />;
}

/** What the water does if it is cooled on from here, in a sentence that holds at every setting. */
function useStatus(setup: Setup, shown: FourdegreesFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o: Record<string, string>) => t(`experiments.fourdegrees.play.status.${key}`, o);
  if (setup.frozen === 1) return s("solid", { metres: n(shown.level_mm / 1000, 1), spilled: n(shown.spilled_ml, 1) });
  const share = n(100 * setup.frozen, 1);
  if (shown.spilled_ml > 0) return s("over", { share });
  if (setup.frozen > 0) return s("freezing", { share, above: n(shown.above_mm, 0) });
  const above = n(shown.above_mm, 1);
  if (shown.above_mm < LEVEL_MM) return s("lowest", { lowest: n(shown.lowest_c, 1) });
  if (setup.temp_c > shown.lowest_c) return s("contracts", { above });
  return s(setup.temp_c > DENSEST_C ? "vessel" : "swells", { above });
}

function FourdegreesSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fourdegrees.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={setup.temp_c}
        min={TEMP_C[0]}
        max={TEMP_C[1]}
        step={0.1}
        digits={1}
        onChange={(v) => {
          const temp = clamp(v, ...TEMP_C);
          onSetup({ ...setup, temp_c: temp, frozen: temp > 0 ? 0 : setup.frozen });
        }}
      />
      <SliderField
        label={p("frozen")}
        unit="%"
        value={100 * setup.frozen}
        min={0}
        max={100}
        step={0.5}
        digits={1}
        hint={p("frozen_hint")}
        onChange={(v) => {
          const frozen = clamp(v, 0, 100) / 100;
          onSetup({ ...setup, frozen, temp_c: frozen > 0 ? 0 : setup.temp_c });
        }}
      />
    </>
  );
}

function FourdegreesTiles({ shown }: { shown: FourdegreesFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fourdegrees.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "density", label: p("density"), value: shown.density_kg_m3, digits: 2, unit: "kg/m³" },
        { key: "swollen", label: p("swollen"), value: shown.swollen_ml, digits: 3, unit: "mL" },
        { key: "above", label: p("above"), value: shown.above_mm, digits: 1, unit: "mm" },
        {
          key: "reading",
          label: p("reading"),
          value: shown.reading_mm,
          digits: 1,
          unit: "mm",
          note: shown.reading_mm === null ? p("no_reading") : undefined,
        },
        { key: "lowest", label: p("lowest"), value: shown.lowest_c, digits: 2, unit: "°C" },
        { key: "spilled", label: p("spilled"), value: shown.spilled_ml, digits: 2, unit: "mL" },
      ]}
    />
  );
}

function FourdegreesPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fourdegrees.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);
  const over = setup.frozen === 1;

  useFrameLoop(running, (dt) => {
    const next = cooled(setup, dt);
    setSetup(next);
    if (next.frozen === 1) setRunning(false);
  });

  /** A setting by hand holds the run. */
  const set = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };
  const warm = () => setSetup((was) => ({ ...start, vessel: was.vessel }));

  // A check case's "Set it up": its flask, temperature and ice.
  useCheckSetting("fourdegrees", (setting) => {
    set({
      vessel: VESSELS.find((v) => v === setting.vessel) ?? setup.vessel,
      temp_c: settingNumber(setting, "temp_c", setup.temp_c),
      frozen: settingNumber(setting, "frozen", setup.frozen),
    });
    return true;
  });

  const run = (on: boolean) => {
    if (on && over) warm();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.temp_c < start.temp_c && !over} onRunningChange={run} />
          <RestartButton onClick={warm} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("vessel")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.vessel}
            onChange={(vessel: Vessel) => setSetup((was) => ({ ...was, vessel }))}
            options={VESSELS.map((v) => ({ value: v, label: p(`vessels.${v}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <FlaskView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <LevelChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fourdegrees.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <FourdegreesSliders setup={setup} onSetup={set} />
          </div>
          <FourdegreesTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
