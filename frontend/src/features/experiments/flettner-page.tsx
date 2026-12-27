import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlettnerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flettner";
import { ExhibitFrame } from "./exhibit-frame";
import { FlettnerComputed, FlettnerModel, FlettnerTrick } from "./flettner-sections";
import { PowerChart, ShipView } from "./flettner-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HP_W,
  LARGEST_RATIO,
  ROTOR_TRIAL_HP,
  TURNS_MIN,
  WIND_DEG,
  WIND_M_S,
  type FlettnerFigures,
  type Trip,
} from "./simulate/flettner";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Kilometres an hour in a knot. */
const KMH = 1.852;
/** The wind almost from ahead: the ship still sails, but a propeller would do it for less. */
const CLOSE = { wind_m_s: 6, wind_deg: 20, turns_min: 120 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The ship that sails with cylinders (`experiments.flettner`): the ship from above with its two turning drums, the wind and the
 * forces, and what the drums' motor takes beside what a propeller would need, from the browser port (`simulate/flettner.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FlettnerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flettner as FlettnerRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="flettner"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flettner.at.ship")}</p>
          <p>{t("experiments.flettner.at.force")}</p>
          <p>{t("experiments.flettner.at.you")}</p>
        </>
      }
      whatHappens={<FlettnerModel />}
      computed={<FlettnerComputed />}
      sweetSpot={<FlettnerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlettnerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ship in its side wind, for the overview. */
export function FlettnerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flettner as FlettnerRequest | undefined;
  return start ? <FlettnerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

interface Setting {
  trip: Trip;
  onChange: (next: Partial<Trip>) => void;
}

/** Three trips to compare: the page's, the one set now with its drums turned the other way, and close to the wind. */
function FlettnerChoices({ start, trip, onChange }: Setting & { start: Trip }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flettner.play.${key}`);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => onChange(start)}>
        {p("side_wind")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onChange({ turns_min: 0 - trip.turns_min })}>
        {p("reverse")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onChange(CLOSE)}>
        {p("close")}
      </Button>
    </div>
  );
}

function FlettnerSliders({ trip, onChange }: Setting) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flettner.play.${key}`);
  return (
    <>
      <SliderField
        label={p("turns")}
        unit="1/min"
        value={trip.turns_min}
        min={TURNS_MIN[0]}
        max={TURNS_MIN[1]}
        step={5}
        digits={0}
        hint={p("turns_hint")}
        onChange={(v) => onChange({ turns_min: clamp(v, TURNS_MIN) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={trip.wind_deg}
        min={WIND_DEG[0]}
        max={WIND_DEG[1]}
        step={1}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ wind_deg: clamp(v, WIND_DEG) })}
      />
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={trip.wind_m_s}
        min={WIND_M_S[0]}
        max={WIND_M_S[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ wind_m_s: clamp(v, WIND_M_S) })}
      />
    </>
  );
}

/** Kilowatts as the page prints them. */
const kw = (watts: number) => Math.round(watts / 100) / 10;

/** Which sentence tells what the ship does, and why it does not move where it does not. */
function statusKey(trip: Trip, shown: FlettnerFigures): string {
  if (shown.state === "held") {
    if (trip.turns_min > 0) return "ahead";
    return trip.turns_min < 0 ? "backwards" : "still";
  }
  if (shown.state === "drag") return "drag";
  return kw(shown.propeller_w) < kw(shown.motor_w) ? "dearer" : "cheaper";
}

function useStatus(trip: Trip, shown: FlettnerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 1, locale);
  const values: Record<string, string> = {
    kn: n(shown.speed_kn),
    motor: n(kw(shown.motor_w)),
    propeller: n(kw(shown.propeller_w)),
    deg: n(shown.least_deg ?? 0),
  };
  return t(`experiments.flettner.play.status.${statusKey(trip, shown)}`, values);
}

function FlettnerTiles({ trip, shown }: { trip: Trip; shown: FlettnerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.flettner.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { push } = shown;
  const sails = shown.state !== "held";
  const ratio = push.ratio ?? 0;
  const least = shown.least_deg;
  // A push that prints as 0.0 is none: at rest in a side wind it is a rounding error, and may be a negative one.
  const thrust = Math.abs(push.thrust_n) < 50 ? 0 : push.thrust_n / 1000;
  const speeds = { skin: n(Math.abs(shown.surface_m_s), 1), felt: n(push.felt_m_s, 1) };
  return (
    <Figures
      tiles={[
        {
          key: "speed",
          label: p("speed_tile"),
          value: shown.speed_kn,
          digits: 1,
          unit: p("knots"),
          note: p("speed_note", { kmh: n(shown.speed_kn * KMH, 0) }),
        },
        {
          key: "motor",
          label: p("motor_tile"),
          value: shown.motor_w / 1000,
          digits: 1,
          unit: "kW",
          note: p("motor_note", { trial: n((ROTOR_TRIAL_HP * HP_W) / 1000, 1) }),
        },
        {
          key: "propeller",
          label: p("propeller_tile"),
          value: sails ? shown.propeller_w / 1000 : null,
          digits: 1,
          unit: "kW",
          note: sails ? p("propeller_note") : p("propeller_none"),
        },
        {
          key: "thrust",
          label: p("thrust_tile"),
          value: thrust,
          digits: 1,
          unit: "kN",
          note: p(thrust < 0 ? "thrust_back" : "thrust_note", { side: n(Math.abs(push.side_n) / 1000, 1) }),
        },
        {
          key: "ratio",
          label: p("ratio_tile"),
          value: ratio,
          digits: 1,
          unit: "",
          note: p(ratio > LARGEST_RATIO ? "ratio_beyond" : "ratio_note", speeds),
        },
        {
          key: "least",
          label: p("least_tile"),
          value: least,
          digits: 1,
          unit: "°",
          note: least === null ? p("least_none") : p("least_note", { now: n(trip.wind_deg, 0) }),
        },
      ]}
    />
  );
}

function FlettnerPlay({ start, preview = false, paused = false }: { start: Trip } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [trip, setTrip] = useState<Trip>(start);
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(trip), [trip]);
  const status = useStatus(trip, shown);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));

  const change = (next: Partial<Trip>) => setTrip({ ...trip, ...next });

  // A check case's "Set it up": its wind and its turns.
  useCheckSetting("flettner", (setting) => {
    if (preview) return false;
    const n = (key: keyof Trip) => settingNumber(setting, key, trip[key]);
    change({ wind_m_s: n("wind_m_s"), wind_deg: n("wind_deg"), turns_min: n("turns_min") });
    return true;
  });

  const scene = <ShipView trip={trip} shown={shown} now={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.flettner.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <FlettnerChoices start={start} trip={trip} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PowerChart trip={trip} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.flettner.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlettnerSliders trip={trip} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FlettnerTiles trip={trip} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
