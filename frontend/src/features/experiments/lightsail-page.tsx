import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LightsailRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lightsail";
import { ExhibitFrame } from "./exhibit-frame";
import { LightsailComputed, LightsailModel, LightsailTrick } from "./lightsail-sections";
import { DistanceChart, SailView } from "./lightsail-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EDGE_M,
  figures,
  fly,
  MASS_KG,
  SHARE,
  SHOWN_Y,
  TILT_DEG,
  type Flight,
  type Sail,
  type SailFigures,
} from "./simulate/lightsail";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A year's length on the screen, seconds, and how long a flight rests at its end, in the flight's years. */
const YEAR_ON_SCREEN_S = 5;
const REST_Y = 0.4;
/** Where a flight stands that does not start by itself, years. */
const STILL_Y = 1.8;
/** How far, au, a flight may leave the span from its start to its end and still be told as drifting. */
const DRIFT_AU = 0.05;
/** The buttons' tilts and JAXA's IKAROS: 14 m, 310 kg, 63 % of a perfect mirror's push at 1 au. */
const TILTS = { out: 35, flat: 0, in: -35 } as const;
const IKAROS = { edge_m: 14, mass_kg: 310, share: 0.63 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Light that pushes (`experiments.lightsail`): a sail of foil flies round the Sun for three years,
 * pushed by sunlight alone, from the browser port (`simulate/lightsail.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LightsailPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lightsail as LightsailRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="lightsail"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lightsail.at.push")}</p>
          <p>{t("experiments.lightsail.at.ikaros")}</p>
          <p>{t("experiments.lightsail.at.you")}</p>
        </>
      }
      whatHappens={<LightsailModel />}
      computed={<LightsailComputed />}
      sweetSpot={<LightsailTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LightsailPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The start's flight again and again, for the overview. */
export function LightsailPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightsail as LightsailRequest | undefined;
  return start ? <LightsailPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the sail gets to in its three years. */
function useStatus(sail: Sail, flight: Flight): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.lightsail.play.status.${key}`, values);
  const months = (years: number) => formatNumber(12 * years, 1, locale);
  const au = (distance: number) => formatNumber(distance, 2, locale);
  const last = flight.places[flight.places.length - 1];
  if (Math.abs(sail.tilt_deg) === TILT_DEG[1]) return s("edge");
  if (flight.end === "far") return s("far", { months: months(last.t_y) });
  if (flight.end === "near") return s("near", { months: months(last.t_y) });
  if (sail.tilt_deg === 0) return s("flat", { far: au(flight.furthest_au) });
  if (flight.mars_y !== null) return s("mars", { months: months(flight.mars_y) });
  if (flight.venus_y !== null) return s("venus", { months: months(flight.venus_y) });
  // A small tilt mostly sends it out and back on an oval: its last place alone would tell a slow drift.
  const ends = Math.hypot(last.x_au, last.y_au);
  const strays = Math.max(flight.furthest_au - Math.max(1, ends), Math.min(1, ends) - flight.nearest_au);
  if (strays > DRIFT_AU) return s("swings", { near: au(flight.nearest_au), far: au(flight.furthest_au) });
  return s("slow", { far: au(ends) });
}

/** The sail's tilt, its size, the craft's mass and how good a mirror it is. */
function LightsailSliders({ sail, onChange }: { sail: Sail; onChange: (next: Sail) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightsail.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={sail.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={1}
        digits={0}
        marks={[TILTS.in, TILTS.flat, TILTS.out]}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ ...sail, tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("edge")}
        unit="m"
        value={sail.edge_m}
        min={EDGE_M[0]}
        max={EDGE_M[1]}
        step={1}
        digits={0}
        hint={p("edge_hint")}
        onChange={(v) => onChange({ ...sail, edge_m: clamp(v, EDGE_M) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={sail.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ ...sail, mass_kg: clamp(v, MASS_KG) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={100 * sail.share}
        min={100 * SHARE[0]}
        max={100 * SHARE[1]}
        step={1}
        digits={0}
        marks={[50, 63, 90]}
        hint={p("share_hint")}
        onChange={(v) => onChange({ ...sail, share: clamp(v / 100, SHARE) })}
      />
    </>
  );
}

function LightsailTiles({ shown }: { shown: SailFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightsail.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "push", label: p("push_tile"), value: 1000 * shown.push_n, digits: 2, unit: "mN", note: p("push_note") },
        { key: "weight", label: p("weight_tile"), value: shown.weight_g, digits: 2, unit: "g" },
        { key: "day", label: p("day_tile"), value: shown.day_m_s, digits: 2, unit: "m/s", note: p("push_note") },
        { key: "loading", label: p("loading_tile"), value: shown.loading_g_m2, digits: 1, unit: "g/m²" },
        {
          key: "lightness",
          label: p("lightness_tile"),
          value: 100 * shown.lightness,
          digits: 2,
          unit: "%",
          note: p("lightness_note"),
        },
      ]}
    />
  );
}

function LightsailPlay({ start, preview = false, paused = false }: { start: LightsailRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [sail, setSail] = useState<Sail>(start);
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? STILL_Y : 0));
  const flight = useMemo(() => fly(sail), [sail]);
  const shown = useMemo(() => figures(sail), [sail]);
  const status = useStatus(sail, flight);
  const years = Math.min(SHOWN_Y, clock);
  const over = flight.places[flight.places.length - 1].t_y + REST_Y;

  useFrameLoop(running, (dt) => setClock((was) => (was >= over ? 0 : was + dt / YEAR_ON_SCREEN_S)));

  // A check case's "Set it up": its sail and tilt.
  useCheckSetting("lightsail", (setting) => {
    if (preview) return false;
    setSail({
      edge_m: settingNumber(setting, "edge_m", sail.edge_m),
      mass_kg: settingNumber(setting, "mass_kg", sail.mass_kg),
      share: settingNumber(setting, "share", sail.share),
      tilt_deg: settingNumber(setting, "tilt_deg", sail.tilt_deg),
    });
    return true;
  });

  const scene = <SailView flight={flight} shown={shown} tilt={sail.tilt_deg} t={years} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.lightsail.play.${key}`);
  const choices = [
    { key: "out", next: { ...sail, tilt_deg: TILTS.out } },
    { key: "in", next: { ...sail, tilt_deg: TILTS.in } },
    { key: "ikaros", next: { ...IKAROS, tilt_deg: TILTS.out } },
    { key: "light", next: { ...start } },
  ];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          {choices.slice(0, 2).map(({ key, next }) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => setSail(next)}>
              {p(key)}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {choices.slice(2).map(({ key, next }) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => setSail(next)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DistanceChart flight={flight} t={years} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lightsail.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LightsailSliders sail={sail} onChange={setSail} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LightsailTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
