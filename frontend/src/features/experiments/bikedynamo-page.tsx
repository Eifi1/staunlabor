import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BikedynamoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BikedynamoComputed, BikedynamoModel, BikedynamoTrick } from "./bikedynamo-sections";
import { HubView, VoltChart } from "./bikedynamo-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bikedynamo";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COILS_MH,
  COIL_MH,
  LOADS_OHM,
  RADIUS_M,
  SPEEDS_KM_H,
  figures,
  type DynamoFigures,
  type Ride,
} from "./simulate/bikedynamo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The magnets are drawn this many times slower than they run: at 50 km/h two pairs of poles pass a second. */
const SLOWER = 40;
/** The lamps the buttons set, by their resistance, ohms: 6 V at 0.5, 0.4 and 0.1 A. */
const LAMPS = { both: 12, front: 15, rear: 60 } as const;
type Lamps = keyof typeof LAMPS;
/** Above this a lamp for 6 V is said to suffer: the most the German test allowed a dynamo up to 30 km/h. */
const MUCH_V = 7.5;
/** The preview's ride: between these speeds and back in so many seconds. */
const PREVIEW = { slow: 5, fast: 45, loop_s: 12 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The ride a check case asks for, over the reader's. */
function rideFrom(current: Ride, setting: CheckSetting): Ride {
  const n = (key: keyof Ride) => settingNumber(setting, key, current[key]);
  return { speed_km_h: n("speed_km_h"), load_ohm: n("load_ohm"), coil_mh: n("coil_mh") };
}

/** The preview's speed at `clock`: it starts halfway, getting faster. */
function previewSpeed(clock: number): number {
  const middle = (PREVIEW.slow + PREVIEW.fast) / 2;
  return middle + ((PREVIEW.fast - PREVIEW.slow) / 2) * Math.sin((2 * Math.PI * clock) / PREVIEW.loop_s);
}

/**
 * Light from the wheel (`experiments.bikedynamo`): a bicycle's hub dynamo and its lamp at any speed, from the browser
 * port (`simulate/bikedynamo.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BikedynamoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bikedynamo as BikedynamoRequest | undefined) ?? null;
  const [chosen, setRide] = useState<Ride | null>(null);
  const ride = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bikedynamo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bikedynamo.at.hub")}</p>
          <p>{t("experiments.bikedynamo.at.page")}</p>
        </>
      }
      whatHappens={<BikedynamoModel />}
      computed={<BikedynamoComputed />}
      sweetSpot={<BikedynamoTrick />}
    >
      {defaults.isPending || !ride ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BikedynamoPlay ride={ride} onRide={setRide} />
      )}
    </ExhibitFrame>
  );
}

/** A ride that gets faster and slower, for the overview. */
export function BikedynamoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bikedynamo as BikedynamoRequest | undefined;
  return start ? <BikedynamoPlay ride={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the lamp's voltage and what it can become, or why there is none. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  ride: Ride,
  shown: DynamoFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.bikedynamo.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (ride.speed_km_h === 0) return s("still");
  if (ride.load_ohm === 0) return s("shorted", { i: n(shown.lamp_a, 2) });
  const u = n(shown.lamp_v, 1);
  const now = shown.limit_v === null ? s("free", { u }) : s("limited", { u, limit: n(shown.limit_v, 1) });
  return shown.lamp_v > MUCH_V ? `${now} ${s("much")}` : now;
}

/** Speed, coil and lamps. */
function RideSliders({ ride, onRide }: { ride: Ride; onRide: (next: Ride) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bikedynamo.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={ride.speed_km_h}
        min={SPEEDS_KM_H[0]}
        max={SPEEDS_KM_H[1]}
        step={0.5}
        digits={1}
        marks={[15, 30]}
        hint={p("speed_hint")}
        onChange={(v) => onRide({ ...ride, speed_km_h: clamp(v, SPEEDS_KM_H) })}
      />
      <SliderField
        label={p("coil")}
        unit="mH"
        value={ride.coil_mh}
        min={COILS_MH[0]}
        max={COILS_MH[1]}
        step={0.1}
        digits={1}
        marks={[COIL_MH]}
        hint={p("coil_hint")}
        onChange={(v) => onRide({ ...ride, coil_mh: clamp(v, COILS_MH) })}
      />
      <SliderField
        label={p("load")}
        unit="Ω"
        value={ride.load_ohm}
        min={LOADS_OHM[0]}
        max={LOADS_OHM[1]}
        step={0.5}
        digits={1}
        marks={[LAMPS.both, LAMPS.front, LAMPS.rear]}
        hint={p("load_hint")}
        onChange={(v) => onRide({ ...ride, load_ohm: clamp(v, LOADS_OHM) })}
      />
    </>
  );
}

/** The lamp's figures, the coil's and the rider's. */
function RideFigures({ shown }: { shown: DynamoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bikedynamo.play.${key}`, o);
  return (
    <Figures
      tiles={[
        { key: "lamp_v", label: p("lamp_v"), value: shown.lamp_v, digits: 1, unit: "V" },
        { key: "lamp_w", label: p("lamp_w"), value: shown.lamp_w, digits: 1, unit: "W" },
        { key: "source", label: p("source"), value: shown.source_v, digits: 1, unit: "V" },
        { key: "reactance", label: p("reactance"), value: shown.reactance_ohm, digits: 1, unit: "Ω" },
        { key: "bare", label: p("bare"), value: shown.bare_v, digits: 1, unit: "V" },
        { key: "open", label: p("open"), value: shown.open_v, digits: 1, unit: "V" },
        { key: "hz", label: p("hz"), value: shown.hz, digits: 0, unit: "Hz" },
        {
          key: "taken",
          label: p("taken"),
          value: shown.taken_w,
          digits: 1,
          unit: "W",
          note: p("share", { pct: formatNumber(100 * shown.share, 0, locale) }),
        },
        {
          key: "brake",
          label: p("brake"),
          value: shown.brake_n,
          digits: 2,
          unit: "N",
          note: p("torque", { m: formatNumber(shown.torque_nm, 2, locale) }),
        },
      ]}
    />
  );
}

function BikedynamoPlay({
  ride,
  onRide,
  preview = false,
  paused = false,
}: { ride: Ride; onRide?: (next: Ride) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [turn, setTurn] = useState(0);
  const speed_km_h = preview ? previewSpeed(clock) : ride.speed_km_h;
  const now = useMemo(() => ({ ...ride, speed_km_h }), [ride, speed_km_h]);
  const shown = useMemo(() => figures(now), [now]);

  useFrameLoop(running, (dt) => {
    setClock((c) => c + dt);
    const degrees = ((speed_km_h / 3.6 / RADIUS_M) * 180) / Math.PI;
    setTurn((a) => (a + (degrees * dt) / SLOWER) % 360);
  });

  // A check case's "Set it up": its speed, coil and lamps.
  useCheckSetting("bikedynamo", (setting) => {
    if (preview || !onRide) return false;
    onRide(rideFrom(ride, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.bikedynamo.play.${key}`);
  const scene = <HubView ride={now} shown={shown} turn={turn} />;
  if (preview || !onRide) return scene;

  const lamps = (Object.keys(LAMPS) as Lamps[]).find((key) => LAMPS[key] === ride.load_ohm);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("lamps")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={lamps ?? ""}
            onChange={(v: string) => onRide({ ...ride, load_ohm: LAMPS[v as Lamps] })}
            options={(Object.keys(LAMPS) as Lamps[]).map((key) => ({ value: key, label: p(`lamps_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <VoltChart ride={ride} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bikedynamo.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RideSliders ride={ride} onRide={onRide} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, ride, shown, locale)}
          </p>
          <RideFigures shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
