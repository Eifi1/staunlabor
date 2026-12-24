import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WeightlessRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/weightless";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CABINS,
  CLIMBS_M_S,
  EARTH_RADIUS_M,
  MOST_HEIGHT_KM,
  MOST_SPEED_KM_S,
  MOST_UP,
  PERSON_KG,
  figures,
  flightS,
  gravity,
  type Cabin,
  type CabinFigures,
  type Setup,
} from "./simulate/weightless";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WeightlessComputed, WeightlessModel, WeightlessTrick } from "./weightless-sections";
import { CabinView, ReadingChart, readingKg, type Clock } from "./weightless-views";

/** How many times faster than it is the cabin goes round the Earth on the page. */
const LAPSE = 400;
/** The preview: how long the cabin takes to the orbit's speed, and how long it then goes round, seconds. */
const PREVIEW = { faster: 4, afloat: 5 } as const;
/** Free fall as the lift's slider writes it: 9.82 m/s² stands for the engine's own 9.8203. */
const FREE_FALL = 9.82;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "cabin">) => settingNumber(setting, key, current[key]);
  return {
    cabin: CABINS.find((cabin) => cabin === setting.cabin) ?? current.cabin,
    accel_m_s2: n("accel_m_s2"),
    climb_m_s: n("climb_m_s"),
    second: n("second"),
    height_km: n("height_km"),
    speed_km_s: n("speed_km_s"),
  };
}

/**
 * To float is to fall (`experiments.weightless`): a person on a scale in a lift, in an aeroplane on
 * its arc and in a cabin on a rail round the Earth, from the browser port (`simulate/weightless.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WeightlessPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weightless as WeightlessRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="weightless"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.weightless.at.station")}</p>
          <p>{t("experiments.weightless.at.page")}</p>
        </>
      }
      whatHappens={<WeightlessModel />}
      computed={<WeightlessComputed />}
      sweetSpot={<WeightlessTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WeightlessPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cabin on the rail, faster and faster until the person floats, again and again, for the overview. */
export function WeightlessPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weightless as WeightlessRequest | undefined;
  return start ? <WeightlessPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence tells what the scale shows in this cabin now. */
function statusKey(setup: Setup, shown: CabinFigures): string {
  if (setup.cabin === "plane") return `plane_${shown.phase}`;
  if (shown.floats) return `${setup.cabin}_floats`;
  if (setup.cabin === "station") return shown.push < 0 ? "station_ceiling" : "station_rail";
  if (setup.accel_m_s2 === 0) return "lift_even";
  return setup.accel_m_s2 > 0 ? "lift_down" : "lift_up";
}

function useStatus(setup: Setup, shown: CabinFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return t(`experiments.weightless.play.status.${statusKey(setup, shown)}`, {
    kg: n(readingKg(shown), 1),
    person: n(PERSON_KG, 0),
    height: n(setup.height_km, 0),
    speed: n(setup.speed_km_s, 2),
    percent: n(100 * shown.gravity_share, 1),
    bent: n((100 * shown.falling) / shown.gravity, 1),
    accel: n(Math.abs(setup.accel_m_s2), 2),
    arc: n(shown.arc_s, 0),
  });
}

/** The sliders of the cabin chosen; the aeroplane's clock stands once the reader takes its second in hand. */
function CabinSliders({
  setup,
  shown,
  onChange,
  onHold,
}: {
  setup: Setup;
  shown: CabinFigures;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.weightless.play.${key}`);
  if (setup.cabin === "lift") {
    return (
      <SliderField
        label={p("accel")}
        unit="m/s²"
        value={setup.accel_m_s2}
        min={-MOST_UP}
        max={FREE_FALL}
        step={0.01}
        digits={2}
        marks={[0]}
        hint={p("accel_hint")}
        onChange={(v) => onChange({ accel_m_s2: v >= FREE_FALL ? gravity(0) : Math.max(-MOST_UP, v) })}
      />
    );
  }
  if (setup.cabin === "plane") {
    return (
      <>
        <SliderField
          label={p("climb")}
          unit="m/s"
          value={setup.climb_m_s}
          min={CLIMBS_M_S[0]}
          max={CLIMBS_M_S[1]}
          step={1}
          digits={0}
          marks={[104]}
          hint={p("climb_hint")}
          onChange={(v) => {
            const climb_m_s = clamp(v, CLIMBS_M_S[0], CLIMBS_M_S[1]);
            // The same moment of the flight, which is now shorter or longer.
            const second = Math.min(flightS(climb_m_s), (setup.second / shown.flight_s) * flightS(climb_m_s));
            onChange({ climb_m_s, second });
          }}
        />
        <div onFocus={onHold}>
          <SliderField
            label={p("second")}
            unit="s"
            value={setup.second}
            min={0}
            max={shown.flight_s}
            step={0.1}
            digits={1}
            hint={p("second_hint")}
            onChange={(v) => {
              onHold();
              onChange({ second: clamp(v, 0, shown.flight_s) });
            }}
          />
        </div>
      </>
    );
  }
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/s"
        value={setup.speed_km_s}
        min={0}
        max={MOST_SPEED_KM_S}
        step={0.01}
        digits={2}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_km_s: clamp(v, 0, MOST_SPEED_KM_S) })}
      />
      <SliderField
        label={p("height")}
        unit="km"
        value={setup.height_km}
        min={0}
        max={MOST_HEIGHT_KM}
        step={1}
        digits={0}
        marks={[400]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_km: clamp(v, 0, MOST_HEIGHT_KM) })}
      />
    </>
  );
}

/** The figures of the cabin chosen; the small rest only where the person floats on the rail. */
function CabinTiles({ setup, shown }: { setup: Setup; shown: CabinFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.weightless.play.${key}`);
  const overhead = !shown.floats && shown.push < 0;
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits,
    unit,
  });
  const own: Record<Cabin, Tile[]> = {
    lift: setup.accel_m_s2 > 0 ? [tile("fall", shown.fall_m, 2, "m")] : [],
    plane: [
      tile("arc", shown.arc_s, 1, "s"),
      tile("now", Math.max(0, shown.height_m), 0, "m"),
      tile("top", shown.top_m, 0, "m"),
    ],
    station: [
      tile("fall", shown.fall_m, 2, "m"),
      tile("circle", shown.circle_km_s, 2, "km/s"),
      tile("lap", shown.lap_min, 1, "min"),
      ...(shown.floats ? [tile("rest", shown.tide_ug, 2, "10⁻⁶ g"), tile("drift", shown.drift_mm, 1, "mm")] : []),
    ],
  };
  return (
    <Figures
      tiles={[
        { ...tile("scale", readingKg(shown), 1, "kg"), note: overhead ? p("tiles.ceiling") : undefined },
        tile("gravity", shown.gravity, 2, "m/s²"),
        tile("falling", shown.falling, 2, "m/s²"),
        ...own[setup.cabin],
      ]}
    />
  );
}

function WeightlessPlay({ start, preview = false, paused = false }: { start: WeightlessRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [chosen, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState<Clock>({ t: 0, angle: 0 });
  // The preview's speed is its clock's: up to the orbit's, then round and round, then from rest again.
  const share = Math.min(1, (clock.t % (PREVIEW.faster + PREVIEW.afloat)) / PREVIEW.faster);
  const setup = preview ? { ...chosen, speed_km_s: share * figures(chosen).circle_km_s } : chosen;
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const rail = EARTH_RADIUS_M / 1000 + setup.height_km;
    setClock({ t: clock.t + dt, angle: (clock.angle + (LAPSE * dt * setup.speed_km_s) / rail) % (2 * Math.PI) });
    if (setup.cabin === "plane") setSetup({ ...setup, second: (setup.second + dt) % shown.flight_s });
  });

  const change = (next: Partial<Setup>) => setSetup({ ...chosen, ...next });
  /** An action the reader wants to see move, unless he asked for less motion. */
  const show = (next: Partial<Setup>) => {
    change(next);
    if (startsRunning()) setRunning(true);
  };
  const restart = () => {
    setClock({ t: 0, angle: 0 });
    change({ second: 0 });
  };

  // A check case's "Set it up": its cabin as it is set, at rest at the moment asked.
  useCheckSetting("weightless", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(chosen, setting));
    return true;
  });

  const scene = <CabinView setup={setup} shown={shown} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.weightless.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          {setup.cabin === "station" && (
            <Button size="sm" onClick={() => show({ speed_km_s: shown.circle_km_s })}>
              {p("orbit")}
            </Button>
          )}
          {setup.cabin === "lift" && (
            <Button size="sm" onClick={() => show({ accel_m_s2: gravity(0) })}>
              {p("cut")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("cabin")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.cabin}
            onChange={(cabin: Cabin) => change({ cabin })}
            options={CABINS.map((cabin) => ({ value: cabin, label: p(`cabins.${cabin}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p(`caption.${setup.cabin}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ReadingChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.weightless.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CabinSliders setup={setup} shown={shown} onChange={change} onHold={() => setRunning(false)} />
          <CabinTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
