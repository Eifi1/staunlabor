import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KrakatoaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/krakatoa";
import { ExhibitFrame } from "./exhibit-frame";
import { KrakatoaComputed, KrakatoaModel, KrakatoaTrick } from "./krakatoa-sections";
import { PassagesChart, WorldView } from "./krakatoa-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EARTH_KM,
  END_H,
  figures,
  fit,
  PASSAGES,
  records,
  ringKm,
  SPEED_M_S,
  STATIONS,
  VOLCANOES,
  WIND_M_S,
  type PulseFigures,
  type Setup,
  type Station,
  type Volcano,
} from "./simulate/krakatoa";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.krakatoa.play.status",
  widest: {
    out: { km: "000'000" },
    home: { km: "000'000" },
  },
};

const VOLCANO_NAMES = Object.keys(VOLCANOES) as Volcano[];
const STATION_NAMES = Object.keys(STATIONS) as Station[];
/** The barometer taken with a volcano if the one shown did not read its wave. */
const READ_AT: Record<Volcano, Station> = { krakatau: "kew", hunga: "hohenpeissenberg" };
/** How fast the film runs: hours in a second; the preview's loop, two times round the earth, in hours. */
const HOURS_PER_S = 4;
const PREVIEW_H = 71;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(v * 10) / 10;

/**
 * The bang round the world (`experiments.krakatoa`): a volcano's pressure wave running round the globe and over a barometer,
 * from the browser port (`simulate/krakatoa.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function KrakatoaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.krakatoa as KrakatoaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="krakatoa"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.krakatoa.at.bang")}</p>
          <p>{t("experiments.krakatoa.at.barometers")}</p>
          <p>{t("experiments.krakatoa.at.page")}</p>
        </>
      }
      whatHappens={<KrakatoaModel />}
      computed={<KrakatoaComputed />}
      sweetSpot={<KrakatoaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KrakatoaPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ring running out from the volcano to the antipode and back, again and again, for the overview. */
export function KrakatoaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.krakatoa as KrakatoaRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <WorldView setup={start} shown={figures(start)} hours={(clock * HOURS_PER_S) % PREVIEW_H} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    volcano: VOLCANO_NAMES.find((name) => name === setting.volcano) ?? was.volcano,
    station: STATION_NAMES.find((name) => name === setting.station) ?? was.station,
    speed_m_s: settingNumber(setting, "speed_m_s", was.speed_m_s),
    wind_m_s: settingNumber(setting, "wind_m_s", was.wind_m_s),
  };
}

type Change = (change: Partial<Setup>) => void;

/** Which volcano, and where the barometer stands. */
function KrakatoaChoices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.krakatoa.play.${key}`);
  const erupt = (volcano: Volcano) =>
    onChange({ volcano, station: records({ ...setup, volcano }).length ? setup.station : READ_AT[volcano] });
  return (
    <>
      <ToggleGroup
        label={p("volcano")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.volcano as string}
        onChange={(v: string) => {
          const next = VOLCANO_NAMES.find((name) => name === v);
          if (next) erupt(next);
        }}
        options={VOLCANO_NAMES.map((name) => ({ value: name as string, label: p(`volcanoes.${name}`) }))}
      />
      <ToggleGroup
        label={p("station")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.station as string}
        onChange={(v: string) => {
          const next = STATION_NAMES.find((name) => name === v);
          if (next) onChange({ station: next });
        }}
        options={STATION_NAMES.map((name) => ({
          value: name as string,
          label: t(`experiments.krakatoa.stations.${name}`),
        }))}
      />
    </>
  );
}

/** The clock, the wave's speed and the wind along the way, and the button that reads both off the barometer. */
function KrakatoaSliders({
  setup,
  hours,
  onChange,
  onHours,
}: {
  setup: Setup;
  hours: number;
  onChange: Change;
  onHours: (h: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.krakatoa.play.${key}`);
  const best = fit(setup);
  return (
    <>
      <SliderField
        label={p("clock")}
        unit="h"
        value={hours}
        min={0}
        max={END_H}
        step={0.5}
        digits={1}
        hint={p("clock_hint")}
        onChange={(v) => onHours(clamp(v, [0, END_H]))}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED_M_S) })}
      />
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={setup.wind_m_s}
        min={WIND_M_S[0]}
        max={WIND_M_S[1]}
        step={0.5}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind_m_s: clamp(v, WIND_M_S) })}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={!best}
        onClick={() => best && onChange({ speed_m_s: tenth(best[0]), wind_m_s: tenth(best[1]) })}
      >
        {p("fit")}
      </Button>
    </>
  );
}

function KrakatoaTiles({ shown, wayKm }: { shown: PulseFigures; wayKm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.krakatoa.play.${key}`, o);
  const round = { deg: formatNumber(shown.away_deg, 2, locale), km: formatNumber(shown.back_km, 0, locale) };
  return (
    <Figures
      tiles={[
        { key: "way", label: p("way_tile"), value: wayKm, digits: 0, unit: "km" },
        { key: "ring", label: p("ring_tile"), value: ringKm(wayKm), digits: 0, unit: "km" },
        { key: "first", label: p("first_tile"), value: shown.passages_h[0], digits: 1, unit: "h" },
        { key: "out", label: p("out_tile"), value: shown.round_out_h, digits: 1, unit: "h" },
        { key: "back", label: p("back_tile"), value: shown.round_back_h, digits: 1, unit: "h" },
        {
          key: "miss",
          label: p("miss_tile"),
          value: shown.miss_h === null ? null : shown.miss_h * 60,
          digits: 0,
          unit: "min",
          note: shown.miss_h === null ? p("no_record") : undefined,
        },
        {
          key: "away",
          label: p("away_tile"),
          value: shown.away_km,
          digits: 0,
          unit: "km",
          note: p("away_note", round),
        },
        { key: "air", label: p("air_tile"), value: shown.air_c, digits: 0, unit: "°C" },
      ]}
    />
  );
}

/** What the wave is doing now, as the catalogue's key: not yet away, running away, coming back, or past for the last time. */
function phaseOf(hours: number, wayKm: number, passed: number): "ready" | "out" | "home" | "done" {
  if (hours <= 0) return "ready";
  if (passed === PASSAGES) return "done";
  return Math.floor(wayKm / (Math.PI * EARTH_KM)) % 2 === 0 ? "out" : "home";
}

function KrakatoaPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [hours, setHours] = useState(0);
  const change: Change = (next) => setSetup((was) => ({ ...was, ...next }));
  const shown = figures(setup);
  const wayKm = 3.6 * hours * setup.speed_m_s;
  const passed = shown.passages_h.filter((h) => h <= hours).length;

  useFrameLoop(running, (dt) => {
    const next = Math.min(END_H, hours + dt * HOURS_PER_S);
    setHours(next);
    if (next >= END_H) setRunning(false);
  });

  // A check case's "Set it up": its volcano, barometer, speed and wind, the clock standing at its hour.
  useCheckSetting("krakatoa", (setting) => {
    setSetup(setupFrom(setup, setting));
    setHours(clamp(settingNumber(setting, "hours", 0), [0, END_H]));
    setRunning(false);
    return true;
  });

  /** From the bang again where the six days are over. */
  const go = (on: boolean) => {
    if (on && hours >= END_H) setHours(0);
    setRunning(on);
  };
  const p = (key: string, o?: Record<string, string>) => t(`experiments.krakatoa.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={hours > 0 && hours < END_H} />
          <RestartButton onClick={() => setHours(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <KrakatoaChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <WorldView setup={setup} shown={shown} hours={hours} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PassagesChart shown={shown} seen={records(setup)} hours={hours} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.krakatoa.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>
            {p(`status.${phaseOf(hours, wayKm, passed)}`, {
              h: n(hours, 1),
              km: n(wayKm, 0),
              rounds: n(wayKm / (2 * Math.PI * EARTH_KM), 1),
              passed: n(passed, 0),
              all: n(PASSAGES, 0),
              last: n(Math.max(...shown.passages_h), 1),
              place: t(`experiments.krakatoa.stations.${setup.station}`),
            })}
          </StatusLine>
          <KrakatoaSliders setup={setup} hours={hours} onChange={change} onHours={setHours} />
          <KrakatoaTiles shown={shown} wayKm={wayKm} />
        </div>
      </div>
    </WidgetCard>
  );
}
