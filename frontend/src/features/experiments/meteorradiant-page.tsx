import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MeteorradiantRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/meteorradiant";
import { ExhibitFrame } from "./exhibit-frame";
import { MeteorradiantComputed, MeteorradiantModel, MeteorradiantTrick } from "./meteorradiant-sections";
import { clockOf, SideView, SkyView } from "./meteorradiant-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FLIGHTS,
  HOURS,
  LIMIT_MAG,
  LOOK_DEG,
  type Flight,
  type RadiantFigures,
  type Setup,
} from "./simulate/meteorradiant";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the hour takes on the page and in the preview, s, and where in it the preview begins and how long it rests at the end. */
const HOUR_S = { page: 40, preview: 12 } as const;
const PREVIEW_FROM = 0.5;
const REST = 0.3;

const SLIDERS: readonly {
  key: "hours" | "look_deg" | "limit_mag";
  unit: string;
  range: readonly [number, number];
  step: number;
  digits: number;
  marks: readonly number[];
}[] = [
  { key: "hours", unit: "h", range: HOURS, step: 0.25, digits: 2, marks: [0] },
  { key: "look_deg", unit: "°", range: LOOK_DEG, step: 5, digits: 0, marks: [0, 90, 180, 270, 360] },
  { key: "limit_mag", unit: "", range: LIMIT_MAG, step: 0.1, digits: 1, marks: [] },
];

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * Shooting stars from one point (`experiments.meteorradiant`): an hour of Perseids in a camera's picture and from the side, from the browser
 * port (`simulate/meteorradiant.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults. It opens with
 * the whole hour standing still; Run lets it pass.
 */
export function MeteorradiantPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.meteorradiant as MeteorradiantRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="meteorradiant"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.meteorradiant.at.night")}</p>
          <p>{t("experiments.meteorradiant.at.page")}</p>
        </>
      }
      whatHappens={<MeteorradiantModel />}
      computed={<MeteorradiantComputed />}
      sweetSpot={<MeteorradiantTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MeteorradiantPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The hour's meteors, one after another, each drawn on backwards to the common point, for the overview. */
export function MeteorradiantPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.meteorradiant as MeteorradiantRequest | undefined;
  return start ? <MeteorradiantTour start={start} preview paused={paused} /> : <PreviewPending />;
}

function MeteorradiantTour({ start, preview, paused }: { start: MeteorradiantRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(PREVIEW_FROM);
  useFrameLoop(running, (dt) => setClock((now) => (now >= 1 + REST ? 0 : now + dt / HOUR_S.preview)));
  return <SkyView setup={start} clock={clock} seconds={HOUR_S.preview} lines />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    hours: settingNumber(setting, "hours", current.hours),
    look_deg: settingNumber(setting, "look_deg", current.look_deg),
    limit_mag: settingNumber(setting, "limit_mag", current.limit_mag),
    flight: FLIGHTS.find((flight) => flight === setting.flight) ?? current.flight,
  };
}

/** How the meteors fly, whether their paths are drawn on backwards, and the night. */
function Controls({
  setup,
  onChange,
  lines,
  onLines,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  lines: boolean;
  onLines: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.meteorradiant.play.${key}`);
  return (
    <>
      <Switch label={p("lines")} description={p("lines_hint")} checked={lines} onCheckedChange={onLines} />
      <ToggleGroup
        label={p("flight")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.flight}
        onChange={(flight: Flight) => onChange({ flight })}
        options={FLIGHTS.map((flight) => ({ value: flight, label: p(`flights.${flight}`) }))}
      />
      {SLIDERS.map(({ key, unit, range, step, digits, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={range[0]}
          max={range[1]}
          step={step}
          digits={digits}
          marks={marks}
          hint={p(`${key}_hint`)}
          onChange={(v) => onChange({ [key]: Number(clamp(v, range).toFixed(digits)) })}
        />
      ))}
    </>
  );
}

function Tiles({ setup, shown }: { setup: Setup; shown: RadiantFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.meteorradiant.play.tiles.${key}`);
  // Flying each its own way they have neither a common point nor one length.
  const own = setup.flight === "any";
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value: own ? null : value,
    digits,
    unit,
    note: own ? p("own") : undefined,
  });
  return (
    <Figures
      tiles={[
        { key: "rate", label: p("rate"), value: shown.count, digits: 0 },
        tile("height", shown.height_deg, 0, "°"),
        tile("trail", shown.trail_km, 0, "km"),
        tile("flight", shown.flight_s, 2, "s"),
      ]}
    />
  );
}

function MeteorradiantPlay({ start }: { start: MeteorradiantRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [lines, setLines] = useState(false);
  /** The share of the hour gone by: the page opens with all of it in the picture. */
  const [clock, setClock] = useState(1);
  const shown = figures(setup);

  useFrameLoop(running, (dt) => {
    const next = Math.min(1, clock + dt / HOUR_S.page);
    setClock(next);
    if (next >= 1) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. For a reader who asked for reduced motion the whole hour stands there at once. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(1);
      return;
    }
    if (on && clock >= 1) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its night, the whole hour, every path drawn on backwards.
  useCheckSetting("meteorradiant", (setting) => {
    setRunning(false);
    setClock(1);
    setLines(true);
    setSetup((now) => setupFrom(now, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.meteorradiant.play.${key}`);
  const words: Record<string, string> = {
    clock: clockOf(setup.hours),
    height: formatNumber(shown.height_deg, 0, locale),
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < 1} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SkyView setup={setup} clock={clock} seconds={HOUR_S.page} lines={lines} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SideView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("side_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.meteorradiant.play.status.${setup.flight === "any" ? "any" : shown.where}`, words)}
          </p>
          <Controls
            setup={setup}
            onChange={(next) => setSetup((now) => ({ ...now, ...next }))}
            lines={lines}
            onLines={setLines}
          />
          <Tiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
