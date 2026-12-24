import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PhasesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/phases";
import { ExhibitFrame } from "./exhibit-frame";
import { PhasesComputed, PhasesModel, PhasesTrick } from "./phases-sections";
import { SceneView, YearChart } from "./phases-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_D,
  MOST_TILT_DEG,
  TILT_DEG,
  YEAR_D,
  eclipseYearD,
  figures,
  nextEclipse,
  synodicMonthD,
  type Orbit,
  type PhasesFigures,
} from "./simulate/phases";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many of the model's days pass in a second: one, or a week. */
const SPEEDS = [1, 7] as const;
type Speed = (typeof SPEEDS)[number];
/** The clock's last day: the figures still count a year ahead before the engine's end. */
const LAST_D = MOST_D - YEAR_D;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrap = (v: number, n: number) => ((v % n) + n) % n;

function orbitOf(start: PhasesRequest): Orbit {
  return { tilt_deg: start.tilt_deg, age_d: start.age_d, node_deg: start.node_deg };
}

/** The orbit a check case asks for, over the reader's. */
function orbitFrom(current: Orbit, setting: CheckSetting): Orbit {
  return {
    tilt_deg: settingNumber(setting, "tilt_deg", current.tilt_deg),
    age_d: settingNumber(setting, "age_d", current.age_d),
    node_deg: settingNumber(setting, "node_deg", current.node_deg),
  };
}

/**
 * The phases of the moon (`experiments.phases`): the sun, the earth and the
 * moon from above with the moon as seen from the earth, and the moon's
 * latitude over a year with the eclipses, from the browser port
 * (`simulate/phases.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function PhasesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.phases as PhasesRequest | undefined) ?? null;
  const [chosen, setOrbit] = useState<Orbit | null>(null);
  const orbit = chosen ?? (start ? orbitOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="phases"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.phases.at.moon")}</p>
          <p>{t("experiments.phases.at.half")}</p>
          <p>{t("experiments.phases.at.page")}</p>
        </>
      }
      whatHappens={<PhasesModel />}
      computed={<PhasesComputed />}
      sweetSpot={<PhasesTrick orbit={start ? orbitOf(start) : null} />}
    >
      {defaults.isPending || !orbit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PhasesPlay orbit={orbit} onOrbit={setOrbit} />
      )}
    </ExhibitFrame>
  );
}

/** The moon going round, a day a second, for the overview. */
export function PhasesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.phases as PhasesRequest | undefined;
  return start ? <PhasesPlay orbit={orbitOf(start)} preview paused={paused} /> : <PreviewPending />;
}

type Translate = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the phase and where it is seen, and the eclipse now or the next. */
function statusOf(t: Translate, shown: PhasesFigures, locale: string): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.phases.play.status.${key}`, o);
  const phase = s(shown.phase, { lit: formatNumber(100 * shown.lit, 1, locale) });
  if (shown.now) return `${phase} ${s("now", { kind: s(`kind.${shown.now}`) })}`;
  if (shown.next_d === null || shown.next_kind === null) return `${phase} ${s("none")}`;
  const days = formatNumber(shown.next_d, 1, locale);
  return `${phase} ${s("next", { kind: s(`kind.${shown.next_kind}`), days })}`;
}

/** The tilt, the moon's age and the sun past the node, the status and the figures. */
function PhasesControls({
  orbit,
  onOrbit,
  t: clock,
  shown,
}: {
  orbit: Orbit;
  onOrbit: (next: Orbit) => void;
  t: number;
  shown: PhasesFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.phases.play.${key}`, o);
  const month = synodicMonthD();
  const always = shown.solar_limit_deg >= 90;
  return (
    <>
      <SliderField
        label={p("age")}
        unit={p("days")}
        value={shown.age_d}
        min={0}
        max={month}
        step={0.05}
        digits={1}
        marks={[month / 4, month / 2, (3 * month) / 4]}
        hint={p("age_hint")}
        onChange={(v) => onOrbit({ ...orbit, age_d: wrap(clamp(v, 0, month) - clock, month) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={orbit.tilt_deg}
        min={0}
        max={MOST_TILT_DEG}
        step={0.005}
        digits={3}
        marks={[TILT_DEG]}
        hint={p("tilt_hint")}
        onChange={(v) => onOrbit({ ...orbit, tilt_deg: clamp(v, 0, MOST_TILT_DEG) })}
      />
      <SliderField
        label={p("node")}
        unit="°"
        value={shown.sun_node_deg}
        min={0}
        max={360}
        step={1}
        digits={0}
        marks={[180]}
        hint={p("node_hint")}
        onChange={(v) => onOrbit({ ...orbit, node_deg: wrap(clamp(v, 0, 360) - (360 * clock) / eclipseYearD(), 360) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "lit", label: p("lit_tile"), value: 100 * shown.lit, digits: 1, unit: "%" },
          { key: "age", label: p("age_tile"), value: shown.age_d, digits: 1, unit: p("days") },
          { key: "angle", label: p("angle_tile"), value: shown.elongation_deg, digits: 1, unit: "°" },
          { key: "latitude", label: p("latitude_tile"), value: shown.latitude_deg, digits: 2, unit: "°" },
          {
            key: "next",
            label: p("next_tile"),
            value: shown.next_d,
            digits: 1,
            unit: p("days"),
            note: shown.next_kind ? p(`status.kind.${shown.next_kind}`) : p("status.none"),
          },
          {
            key: "year",
            label: p("year_tile"),
            value: shown.solar_count + shown.lunar_count + shown.penumbral_count,
            digits: 0,
            note: p("year_note", {
              solar: formatNumber(shown.solar_count, 0, locale),
              lunar: formatNumber(shown.lunar_count + shown.penumbral_count, 0, locale),
            }),
          },
          {
            key: "limit",
            label: p("limit_tile"),
            value: shown.solar_limit_deg,
            digits: 1,
            unit: "°",
            note: always
              ? p("limit_always")
              : p("limit_note", { lunar: formatNumber(shown.lunar_limit_deg, 1, locale) }),
          },
          {
            key: "month",
            label: p("month_tile"),
            value: shown.synodic_d,
            digits: 2,
            unit: p("days"),
            note: p("month_note", { sidereal: formatNumber(shown.sidereal_d, 2, locale) }),
          },
        ]}
      />
    </>
  );
}

function PhasesPlay({
  orbit,
  onOrbit,
  preview = false,
  paused = false,
}: { orbit: Orbit; onOrbit?: (next: Orbit) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = figures(orbit, clock);

  useFrameLoop(running, (dt) => {
    setClock((c) => Math.min(LAST_D, c + dt * (preview ? 1 : speed)));
  });

  // A check case's "Set it up": its orbit, the clock at its day.
  useCheckSetting("phases", (setting) => {
    if (preview || !onOrbit) return false;
    onOrbit(orbitFrom(orbit, setting));
    setClock(clamp(settingNumber(setting, "t_d", 0), 0, LAST_D));
    return true;
  });

  const scene = <SceneView shown={shown} />;
  if (preview || !onOrbit) return scene;

  const p = (key: string) => t(`experiments.phases.play.${key}`);
  const toEclipse = () => {
    const coming = nextEclipse(orbit, clock);
    if (!coming || coming.t_d > LAST_D) return;
    setRunning(false);
    setClock(coming.t_d);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={toEclipse} disabled={shown.next_d === null}>
            {p("eclipse")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => p(s === 1 ? "speed_day" : "speed_week")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <YearChart orbit={orbit} t={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.phases.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PhasesControls orbit={orbit} onOrbit={onOrbit} t={clock} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
