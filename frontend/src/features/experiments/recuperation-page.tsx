import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RecuperationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/recuperation";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RecuperationComputed, RecuperationModel, RecuperationTrick } from "./recuperation-sections";
import { BalanceView, PassView } from "./recuperation-views";
import {
  GRADES_PCT,
  HEIGHTS_M,
  LIMITS_KW,
  MASSES_KG,
  SPEEDS_KM_H,
  figures,
  type Pass,
  type PassFigures,
} from "./simulate/recuperation";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drive over the pass and how long the car then stands in the valley, seconds. */
const DRIVE_S = 12;
const REST_S = 2;
/** What the two buttons let the battery take, kW: as the page starts, and nothing. */
const BATTERIES = { room: 60, full: 0 } as const;
type Battery = keyof typeof BATTERIES;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The pass a check case asks for, over the reader's. */
function passFrom(current: Pass, setting: CheckSetting): Pass {
  const n = (key: keyof Pass) => settingNumber(setting, key, current[key]);
  return {
    height_m: n("height_m"),
    grade_pct: n("grade_pct"),
    speed_km_h: n("speed_km_h"),
    mass_kg: n("mass_kg"),
    limit_kw: n("limit_kw"),
  };
}

/**
 * Braking fills the battery (`experiments.recuperation`): an electric car over a pass, what the climb costs and what the
 * way down gives back, from the browser port (`simulate/recuperation.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function RecuperationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.recuperation as RecuperationRequest | undefined) ?? null;
  const [chosen, setTrip] = useState<Pass | null>(null);
  const trip = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="recuperation"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.recuperation.at.car")}</p>
          <p>{t("experiments.recuperation.at.page")}</p>
        </>
      }
      whatHappens={<RecuperationModel />}
      computed={<RecuperationComputed />}
      sweetSpot={<RecuperationTrick />}
    >
      {defaults.isPending || !trip ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RecuperationPlay trip={trip} onTrip={setTrip} />
      )}
    </ExhibitFrame>
  );
}

/** The car going over the page's pass, for the overview. */
export function RecuperationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.recuperation as RecuperationRequest | undefined;
  return start ? <RecuperationPlay trip={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what the pass costs and gives back, or why it gives nothing. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  trip: Pass,
  shown: PassFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.recuperation.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const up = n(shown.up_kwh, 1);
  if (shown.wheels_kw <= 0) return s("flat", { up });
  if (trip.limit_kw === 0) return s("full", { up });
  const normal = s("normal", { up, down: n(shown.down_kwh, 1), pct: n(100 * shown.share, 0) });
  return shown.friction_kwh > 0 ? `${normal} ${s("limited", { limit: n(trip.limit_kw, 1) })}` : normal;
}

/** The pass, the speed, the car and what its battery takes. */
function PassSliders({ trip, onTrip }: { trip: Pass; onTrip: (next: Pass) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.recuperation.play.${key}`);
  return (
    <>
      <SliderField
        label={p("grade")}
        unit="%"
        value={trip.grade_pct}
        min={GRADES_PCT[0]}
        max={GRADES_PCT[1]}
        step={0.5}
        digits={1}
        marks={[4, 8, 12]}
        hint={p("grade_hint")}
        onChange={(v) => onTrip({ ...trip, grade_pct: clamp(v, GRADES_PCT) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={trip.height_m}
        min={HEIGHTS_M[0]}
        max={HEIGHTS_M[1]}
        step={10}
        digits={0}
        marks={[1000]}
        hint={p("height_hint")}
        onChange={(v) => onTrip({ ...trip, height_m: clamp(v, HEIGHTS_M) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={trip.speed_km_h}
        min={SPEEDS_KM_H[0]}
        max={SPEEDS_KM_H[1]}
        step={1}
        digits={0}
        marks={[60]}
        hint={p("speed_hint")}
        onChange={(v) => onTrip({ ...trip, speed_km_h: clamp(v, SPEEDS_KM_H) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={trip.mass_kg}
        min={MASSES_KG[0]}
        max={MASSES_KG[1]}
        step={10}
        digits={0}
        marks={[1800]}
        hint={p("mass_hint")}
        onChange={(v) => onTrip({ ...trip, mass_kg: clamp(v, MASSES_KG) })}
      />
      <SliderField
        label={p("limit")}
        unit="kW"
        value={trip.limit_kw}
        min={LIMITS_KW[0]}
        max={LIMITS_KW[1]}
        step={0.5}
        digits={1}
        marks={[BATTERIES.room]}
        hint={p("limit_hint")}
        onChange={(v) => onTrip({ ...trip, limit_kw: clamp(v, LIMITS_KW) })}
      />
    </>
  );
}

/** The climb, the descent and what is left of one after the other. */
function PassTiles({ shown }: { shown: PassFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.recuperation.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <Figures
      tiles={[
        { key: "up", label: p("up"), value: shown.up_kwh, digits: 1, unit: "kWh" },
        { key: "down", label: p("down"), value: shown.down_kwh, digits: 1, unit: "kWh" },
        { key: "net", label: p("net"), value: shown.net_kwh, digits: 1, unit: "kWh" },
        {
          key: "share",
          label: p("share"),
          value: 100 * shown.share,
          digits: 0,
          unit: "%",
          note: p("share_note", { m: n(shown.again_m, 0) }),
        },
        {
          key: "wheels",
          label: p("wheels"),
          value: shown.wheels_kw,
          digits: 1,
          unit: "kW",
          note: p("wheels_note", { kw: n(Math.max(shown.battery_kw, 0), 1) }),
        },
        {
          key: "way",
          label: p("way"),
          value: shown.way_km,
          digits: 1,
          unit: "km",
          note: p("way_note", { min: n(shown.minutes, 0) }),
        },
      ]}
    />
  );
}

function RecuperationPlay({
  trip,
  onTrip,
  preview = false,
  paused = false,
}: { trip: Pass; onTrip?: (next: Pass) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(trip), [trip]);

  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (DRIVE_S + REST_S)));

  // A check case's "Set it up": its pass, its car and its battery.
  useCheckSetting("recuperation", (setting) => {
    if (preview || !onTrip) return false;
    onTrip(passFrom(trip, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.recuperation.play.${key}`);
  const scene = <PassView trip={trip} shown={shown} place={Math.min(1, clock / DRIVE_S)} />;
  if (preview || !onTrip) return scene;

  const battery = (Object.keys(BATTERIES) as Battery[]).find((key) => BATTERIES[key] === trip.limit_kw);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("battery")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={battery ?? ""}
            onChange={(v: string) => onTrip({ ...trip, limit_kw: BATTERIES[v as Battery] })}
            options={(Object.keys(BATTERIES) as Battery[]).map((key) => ({ value: key, label: p(`battery_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BalanceView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.recuperation.balance.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PassSliders trip={trip} onTrip={onTrip} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, trip, shown, locale)}
          </p>
          <PassTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
