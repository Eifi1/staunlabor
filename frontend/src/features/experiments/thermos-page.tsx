import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThermosRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/thermos";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_PA,
  course,
  figures,
  HOURS,
  losses,
  VACUUM_PA,
  type Flask,
  type FlaskFigures,
  type Losses,
} from "./simulate/thermos";
import { SIDE } from "./stage";
import { ThermosComputed, ThermosModel, ThermosTrick } from "./thermos-sections";
import { SceneView, temperatureAt } from "./thermos-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the drink and the room, °C, the gap's air, Pa, neck and stopper, mW/K. */
const DRINK = { lowest: 0, highest: 95 } as const;
const ROOM = { lowest: 0, highest: 40 } as const;
const PRESSURE = { lowest: VACUUM_PA, highest: AIR_PA } as const;
const NECK_MW = { lowest: 0, highest: 200 } as const;
/** The two fillings of the button: tea off the boil and water from the fridge, °C. */
const HOT_C = 95;
const COLD_C = 4;
/** The clock: hours a second on the page and in the preview; the page opens six hours after the filling. */
const RATE = 1.5;
const PREVIEW_RATE = 3;
const OPENS_H = 6;
/** Nearer to the room's temperature than this, K, nothing worth telling flows. */
const SAME_K = 0.05;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The digits a pressure is written with: 100 000, 12.3, 0.001. */
const pressureDigits = (pa: number) => (pa >= 100 ? 0 : pa >= 1 ? 1 : 3);

/** The flask a check case asks for, over the reader's. */
function flaskFrom(current: Flask, setting: CheckSetting): Flask {
  return {
    drink_c: settingNumber(setting, "drink_c", current.drink_c),
    room_c: settingNumber(setting, "room_c", current.room_c),
    pressure_pa: settingNumber(setting, "pressure_pa", current.pressure_pa),
    silvered: setting.silvered !== "no",
    neck_w_k: settingNumber(setting, "neck_w_k", current.neck_w_k),
  };
}

/**
 * Nothing keeps warm (`experiments.thermos`): a double-walled flask with its gap pumped empty or not,
 * silvered or not, and the drink's temperature over a day, from the browser port (`simulate/thermos.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ThermosPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.thermos as ThermosRequest | undefined) ?? null;
  const [chosen, setFlask] = useState<Flask | null>(null);
  const flask = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="thermos"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.thermos.at.flask")}</p>
          <p>{t("experiments.thermos.at.gap")}</p>
          <p>{t("experiments.thermos.at.you")}</p>
        </>
      }
      whatHappens={<ThermosModel />}
      computed={<ThermosComputed />}
      sweetSpot={<ThermosTrick flask={start} />}
    >
      {defaults.isPending || !flask ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ThermosPlay flask={flask} onFlask={setFlask} />
      )}
    </ExhibitFrame>
  );
}

/** The page's flask through its day, again and again, for the overview. */
export function ThermosPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.thermos as ThermosRequest | undefined;
  return start ? <ThermosPlay flask={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the way that lets the most heat through now, out or in, and its share. */
function statusOf(s: Say, now: Losses, apart: number, locale: string) {
  if (Math.abs(apart) < SAME_K) return s("same");
  const ways = [
    { key: "radiation", w: now.radiation_w },
    { key: "gas", w: now.gas_w },
    { key: "neck", w: now.neck_w },
  ];
  const most = ways.reduce((best, way) => (Math.abs(way.w) > Math.abs(best.w) ? way : best));
  const share = formatNumber((100 * most.w) / now.total_w, 0, locale);
  return s(`${apart > 0 ? "out" : "in"}.${most.key}`, { share });
}

/** The gap's two switches: its air and its silver. */
function GapSwitches({ flask, onFlask }: { flask: Flask; onFlask: (next: Partial<Flask>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thermos.play.${key}`);
  return (
    <>
      <Switch
        label={p("empty")}
        checked={flask.pressure_pa <= VACUUM_PA}
        onCheckedChange={(on: boolean) => onFlask({ pressure_pa: on ? VACUUM_PA : AIR_PA })}
      />
      <Switch
        label={p("silvered")}
        checked={flask.silvered}
        onCheckedChange={(on: boolean) => onFlask({ silvered: on })}
      />
    </>
  );
}

/** The four sliders. */
function FlaskSliders({ flask, onFlask }: { flask: Flask; onFlask: (next: Partial<Flask>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thermos.play.${key}`);
  return (
    <>
      <SliderField
        label={p("drink")}
        unit="°C"
        value={flask.drink_c}
        min={DRINK.lowest}
        max={DRINK.highest}
        step={1}
        digits={0}
        marks={[COLD_C, HOT_C]}
        hint={p("drink_hint")}
        onChange={(v) => onFlask({ drink_c: clamp(v, DRINK) })}
      />
      <SliderField
        label={p("room")}
        unit="°C"
        value={flask.room_c}
        min={ROOM.lowest}
        max={ROOM.highest}
        step={1}
        digits={0}
        marks={[20]}
        onChange={(v) => onFlask({ room_c: clamp(v, ROOM) })}
      />
      <SliderField
        label={p("pressure")}
        unit="Pa"
        value={flask.pressure_pa}
        min={PRESSURE.lowest}
        max={PRESSURE.highest}
        step={1}
        digits={pressureDigits(flask.pressure_pa)}
        log
        hint={p("pressure_hint")}
        onChange={(v) => onFlask({ pressure_pa: clamp(v, PRESSURE) })}
      />
      <SliderField
        label={p("neck")}
        unit="mW/K"
        value={flask.neck_w_k * 1000}
        min={NECK_MW.lowest}
        max={NECK_MW.highest}
        step={1}
        digits={0}
        marks={[35]}
        hint={p("neck_hint")}
        onChange={(v) => onFlask({ neck_w_k: clamp(v, NECK_MW) / 1000 })}
      />
    </>
  );
}

/** What is seen in words, and the numbers of this flask. */
function FlaskReadout({ flask, shown, now, temp }: { flask: Flask; shown: FlaskFigures; now: Losses; temp: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.thermos.play.${key}`);
  const watts = Math.abs(shown.start.total_w);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => t(`experiments.thermos.play.status.${key}`, o), now, temp - flask.room_c, locale)}
      </p>
      <Figures
        tiles={[
          { key: "six", label: p("six"), value: shown.six_c, digits: 1, unit: "°C" },
          { key: "day", label: p("day"), value: shown.day_c, digits: 1, unit: "°C" },
          { key: "flow", label: p("flow"), value: watts, digits: watts < 1 ? 2 : 1, unit: "W" },
          { key: "wall", label: p("wall"), value: shown.start.wall_c, digits: 1, unit: "°C" },
        ]}
      />
    </>
  );
}

function ThermosPlay({
  flask,
  onFlask,
  preview = false,
  paused = false,
}: { flask: Flask; onFlask?: (next: Flask) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(preview ? 0 : OPENS_H);
  const temps = useMemo(() => course(flask), [flask]);
  const shown = useMemo(() => figures(flask), [flask]);
  const temp = temperatureAt(temps, clock);
  const now = losses(flask, temp);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW_RATE) % HOURS);
      return;
    }
    // The clock stops a day after the filling.
    const next = clock + dt * RATE;
    setClock(Math.min(next, HOURS));
    if (next >= HOURS) setRunning(false);
  });

  // A check case's "Set it up": its flask, six hours after the filling.
  useCheckSetting("thermos", (setting) => {
    if (preview || !onFlask) return false;
    onFlask(flaskFrom(flask, setting));
    setRunning(false);
    setClock(OPENS_H);
    return true;
  });

  const scene = <SceneView flask={flask} temps={temps} now={now} clock={clock} />;
  if (preview || !onFlask) return scene;

  const p = (key: string) => t(`experiments.thermos.play.${key}`);
  const change = (next: Partial<Flask>) => onFlask({ ...flask, ...next });
  /** From the filling again where the day is over. */
  const run = (on: boolean) => {
    if (on && clock >= HOURS) setClock(0);
    setRunning(on);
  };
  const hot = flask.drink_c > flask.room_c;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => change({ drink_c: hot ? COLD_C : HOT_C })}>
            {p(hot ? "pour_cold" : "pour_hot")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <GapSwitches flask={flask} onFlask={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlaskReadout flask={flask} shown={shown} now={now} temp={temp} />
          <FlaskSliders flask={flask} onFlask={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
