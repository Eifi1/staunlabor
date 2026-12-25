import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GravitypendulumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures as FigureTiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gravitypendulum";
import { ExhibitFrame } from "./exhibit-frame";
import { GravitypendulumComputed, GravitypendulumModel, GravitypendulumTrick } from "./gravitypendulum-sections";
import { ClocksView, duration, PartsChart } from "./gravitypendulum-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEIGHT_M,
  LATITUDE_DEG,
  ROCK_PCT,
  WARMER_C,
  type Figures,
  type Trip,
} from "./simulate/gravitypendulum";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film: its days, how many pass a second, and where the preview opens. */
const DAYS = 30;
const DAYS_A_SECOND = 3;
const PREVIEW_FROM_DAY = 20;
/** Richer's journey of 1672 and the longest one by latitude, at sea level. */
const CAYENNE: Trip = { home_deg: 49, home_m: 0, there_deg: 5, there_m: 0, rock_pct: 0, warmer_c: 0 };
const POLE: Trip = { home_deg: 0, home_m: 0, there_deg: 90, there_m: 0, rock_pct: 0, warmer_c: 0 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** Naught where it would print as "-0.0". */
const tidy = (v: number, digits: number) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v);

/**
 * The pendulum clock on a journey (`experiments.gravitypendulum`): a clock set right at one place and carried to another,
 * its hands compared at noon for thirty days, from the browser port (`simulate/gravitypendulum.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GravitypendulumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gravitypendulum as GravitypendulumRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gravitypendulum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gravitypendulum.at.clock")}</p>
          <p>{t("experiments.gravitypendulum.at.you")}</p>
        </>
      }
      whatHappens={<GravitypendulumModel />}
      computed={<GravitypendulumComputed />}
      sweetSpot={<GravitypendulumTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GravitypendulumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The clock on the Zugspitze falling behind day by day, for the overview. */
export function GravitypendulumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gravitypendulum as GravitypendulumRequest | undefined;
  return start ? <GravitypendulumPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function Status({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const kind = Math.abs(shown.gain_s) < 0.05 ? "right" : shown.gain_s < 0 ? "slow" : "fast";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.gravitypendulum.play.status.${kind}`, {
        s: formatNumber(Math.abs(shown.gain_s), 1, locale),
        time: duration(DAYS * shown.gain_s),
      })}
    </p>
  );
}

/** Four journeys, and the clock set right where it stands. */
function Choices({ start, trip, onTrip }: { start: Trip; trip: Trip; onTrip: (next: Trip) => void }) {
  const { t } = useTranslation();
  const journeys: [string, Trip][] = [
    ["zugspitze", start],
    ["balloon", { ...start, rock_pct: 0 }],
    ["cayenne", CAYENNE],
    ["pole", POLE],
    ["set_here", { ...trip, home_deg: trip.there_deg, home_m: trip.there_m, warmer_c: 0 }],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {journeys.map(([key, journey]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onTrip(journey)}>
          {t(`experiments.gravitypendulum.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

/** The day of the film, then the new place, the rock, the warmth and where the clock was set right. */
function Sliders({
  start,
  trip,
  day,
  onTrip,
  onDay,
}: {
  start: Trip;
  trip: Trip;
  day: number;
  onTrip: (next: Trip) => void;
  onDay: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gravitypendulum.play.${key}`);
  const sliders = [
    { key: "there_deg", of: "there_deg", unit: "°", ends: LATITUDE_DEG, step: 0.01, digits: 2 },
    { key: "there_m", of: "there_m", unit: "m", ends: HEIGHT_M, step: 1, digits: 0 },
    { key: "rock", of: "rock_pct", unit: "%", ends: ROCK_PCT, step: 1, digits: 0 },
    { key: "warmer", of: "warmer_c", unit: "°C", ends: WARMER_C, step: 0.1, digits: 1 },
    { key: "home_deg", of: "home_deg", unit: "°", ends: LATITUDE_DEG, step: 0.01, digits: 2 },
    { key: "home_m", of: "home_m", unit: "m", ends: HEIGHT_M, step: 1, digits: 0 },
  ] as const;
  return (
    <>
      <SliderField
        label={p("days")}
        unit=""
        value={Math.floor(day)}
        min={0}
        max={DAYS}
        step={1}
        digits={0}
        hint={p("days_hint")}
        onChange={(v) => onDay(clamp(v, [0, DAYS]))}
      />
      {sliders.map(({ key, of, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={trip[of]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          marks={[start[of]]}
          hint={p(`${key}_hint`)}
          onChange={(v) => onTrip({ ...trip, [of]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

function Tiles({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.gravitypendulum.play.${key}`, o);
  return (
    <FigureTiles
      tiles={[
        { key: "gain", label: p("gain"), value: tidy(shown.gain_s, 1), digits: 1, unit: "s", note: p("gain_note") },
        {
          key: "gravity",
          label: p("gravity"),
          value: shown.there_g,
          digits: 4,
          unit: "m/s²",
          note: p("gravity_note", { g: formatNumber(shown.home_g, 4, locale) }),
        },
        { key: "kilo", label: p("kilo"), value: shown.kilo_g, digits: 1, unit: "g", note: p("kilo_note") },
        {
          key: "screw",
          label: p("screw"),
          value: tidy(shown.screw_mm, 2),
          digits: 2,
          unit: "mm",
          note: p("screw_note"),
        },
      ]}
    />
  );
}

function GravitypendulumPlay({ start, preview = false, paused = false }: { start: Trip } & PreviewMode) {
  const { t } = useTranslation();
  const [trip, setTrip] = useState<Trip>(start);
  const [day, setDay] = useState(preview ? PREVIEW_FROM_DAY : 0);
  const [swings, setSwings] = useState(0);
  const { running, setRunning } = useRunning({ preview, paused });
  const shown = figures(trip);
  const over = day >= DAYS;

  useFrameLoop(running && (preview || !over), (dt) => {
    setSwings((was) => was + dt);
    setDay((was) => (preview && was >= DAYS ? 0 : Math.min(DAYS, was + dt * DAYS_A_SECOND)));
  });

  // A check case's "Set it up": its whole journey.
  useCheckSetting("gravitypendulum", (setting) => {
    if (preview) return false;
    const n = (key: keyof Trip) => settingNumber(setting, key, trip[key]);
    setTrip({
      home_deg: n("home_deg"),
      home_m: n("home_m"),
      there_deg: n("there_deg"),
      there_m: n("there_m"),
      rock_pct: n("rock_pct"),
      warmer_c: n("warmer_c"),
    });
    return true;
  });

  const scene = <ClocksView trip={trip} shown={shown} day={day} swings={swings} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.gravitypendulum.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setDay(0);
              setRunning(on);
            }}
            started={day > 0 && !over}
          />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices start={start} trip={trip} onTrip={setTrip} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PartsChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gravitypendulum.parts.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} />
          <Sliders start={start} trip={trip} day={day} onTrip={setTrip} onDay={setDay} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
