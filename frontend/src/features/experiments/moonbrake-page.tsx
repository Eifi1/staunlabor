import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MoonbrakeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moonbrake";
import { ExhibitFrame } from "./exhibit-frame";
import { MoonbrakeComputed, MoonbrakeModel, MoonbrakeTrick } from "./moonbrake-sections";
import { DistanceChart, SceneView, kmText, turnText } from "./moonbrake-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIRST_GA,
  FRICTION,
  LAST_GA,
  MOON_AGE_GA,
  ROCKS_FRICTION,
  ROCKS_GA,
  SUN_GA,
  TURN_S,
  earthRate,
  figures,
  moonRate,
  type MoonbrakeFigures,
  type Setup,
} from "./simulate/moonbrake";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Billions of years that pass a second, on the page and in the preview; where the preview starts. */
const GA_A_SECOND = 0.6;
const PREVIEW = { rate: 1.6, from: -1.5 } as const;
/** Billions of years in tenths, as the status line writes the Moon's age. */
const tenths = (ga: number) => Math.round(10 * ga);
/** How many turns a second the drawn earth makes while it turns as fast as today. */
const TURNS_A_SECOND = 0.2;
/** Today's friction, and the first hundredth of a billion years at which turn and month are equal by it. */
const TODAY = { at_ga: 0, friction: 1 } as const;
const meetingGa = () => Math.ceil(100 * figures(TODAY).lock_ga) / 100;

/** The setup, and how far the drawn earth has turned against the line to the Moon, radians. */
interface Play extends Setup {
  turned: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The play `dt` seconds on, `rate` billion years a second: the drawn earth turns by what it gains on the Moon. */
function further(now: Play, dt: number, rate: number): Play {
  const at_ga = Math.min(LAST_GA, now.at_ga + rate * dt);
  const a = figures({ at_ga, friction: now.friction }).distance_km * 1000;
  const gain = Math.max(0, earthRate(a) - moonRate(a)) * TURN_S;
  return { ...now, at_ga, turned: (now.turned + TURNS_A_SECOND * gain * dt) % (2 * Math.PI) };
}

/**
 * The Moon that brakes the day (`experiments.moonbrake`): the earth from above
 * its pole, its tide carried ahead of the Moon, and the Moon's distance and the
 * length of a turn over billions of years, from the browser port
 * (`simulate/moonbrake.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function MoonbrakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.moonbrake as MoonbrakeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="moonbrake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moonbrake.at.moon")}</p>
          <p>{t("experiments.moonbrake.at.page")}</p>
        </>
      }
      whatHappens={<MoonbrakeModel />}
      computed={<MoonbrakeComputed />}
      sweetSpot={<MoonbrakeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MoonbrakePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The Moon moving out from its closest, again and again, for the overview. */
export function MoonbrakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moonbrake as MoonbrakeRequest | undefined;
  return start ? <MoonbrakePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: when it is, how long a turn takes and how far the Moon is, and what to think of it. */
function useStatus(setup: Setup, shown: MoonbrakeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const met = shown.state === "contact" ? -shown.contact_ga : shown.lock_ga;
  const ga = shown.state === "contact" || shown.state === "locked" ? met : Math.abs(setup.at_ga);
  const s = (key: string) =>
    t(`experiments.moonbrake.play.status.${key}`, {
      ga: formatNumber(ga, 2, locale),
      share: formatNumber(100 * setup.friction, 1, locale),
      turn: turnText(shown.turn_h, t, locale),
      km: kmText(shown, locale),
    });
  if (shown.state === "contact" && tenths(met) >= tenths(MOON_AGE_GA)) return s("just");
  return shown.state === "future" && setup.at_ga >= SUN_GA ? `${s("future")} ${s("sun")}` : s(shown.state);
}

function MoonbrakeSliders({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.moonbrake.play.${key}`);
  return (
    <>
      <SliderField
        label={p("time")}
        unit={p("time_unit")}
        value={now.at_ga}
        min={FIRST_GA}
        max={LAST_GA}
        step={0.01}
        digits={2}
        marks={[-ROCKS_GA, 0, SUN_GA]}
        hint={p("time_hint")}
        readoutClassName="w-44"
        onChange={(v) => onChange({ ...now, at_ga: clamp(Math.round(100 * v) / 100, FIRST_GA, LAST_GA) })}
      />
      <SliderField
        label={p("friction")}
        unit="%"
        value={100 * now.friction}
        min={100 * FRICTION[0]}
        max={100 * FRICTION[1]}
        step={0.5}
        digits={1}
        marks={[100 * ROCKS_FRICTION, 100]}
        hint={p("friction_hint")}
        onChange={(v) => onChange({ ...now, friction: clamp(v / 100, FRICTION[0], FRICTION[1]) })}
      />
    </>
  );
}

function MoonbrakeTiles({ shown }: { shown: MoonbrakeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.moonbrake.play.${key}`);
  const hours = shown.turn_h < 100;
  return (
    <Figures
      tiles={[
        {
          key: "turn",
          label: p("turn_tile"),
          value: hours ? shown.turn_h : shown.turn_h / 24,
          digits: hours ? 2 : 1,
          unit: hours ? "h" : p("days"),
          note: p("turn_note"),
        },
        { key: "month", label: p("month_tile"), value: shown.month_d, digits: 1, unit: p("days") },
        { key: "year", label: p("year_tile"), value: shown.days_a_year, digits: 0 },
        { key: "recession", label: p("recession_tile"), value: shown.recession_cm_a, digits: 2, unit: p("cm_a_year") },
        { key: "longer", label: p("longer_tile"), value: shown.longer_ms_cy, digits: 1, unit: p("ms_a_century") },
        { key: "heat", label: p("heat_tile"), value: shown.heat_tw, digits: 1, unit: "TW" },
      ]}
    />
  );
}

function MoonbrakePlay({ start, preview = false, paused = false }: { start: MoonbrakeRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is today.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Play>(() => ({
    at_ga: preview ? PREVIEW.from : start.at_ga,
    friction: start.friction,
    turned: 0.5,
  }));
  const setup = useMemo(() => ({ at_ga: now.at_ga, friction: now.friction }), [now.at_ga, now.friction]);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = further(now, dt, preview ? PREVIEW.rate : GA_A_SECOND);
    if (next.at_ga < LAST_GA) setNow(next);
    else if (preview) setNow({ ...next, at_ga: PREVIEW.from });
    else {
      setNow(next);
      setRunning(false);
    }
  });

  /** Another time or friction: the clock stands. */
  const set = ({ at_ga, friction }: Setup) => {
    setRunning(false);
    setNow({ at_ga, friction, turned: now.turned });
  };

  // A check case's "Set it up": its time and friction.
  useCheckSetting("moonbrake", (setting) => {
    if (preview) return false;
    set({
      at_ga: settingNumber(setting, "at_ga", now.at_ga),
      friction: settingNumber(setting, "friction", now.friction),
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} turned={now.turned} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.moonbrake.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => setNow({ ...now, at_ga: Math.max(FIRST_GA, Math.floor(100 * shown.contact_ga) / 100) })}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={() => set({ at_ga: -ROCKS_GA, friction: ROCKS_FRICTION })}>
            {p("rocks")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ ...TODAY, at_ga: meetingGa() })}>
            {p("meeting")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DistanceChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moonbrake.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MoonbrakeSliders now={setup} onChange={set} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MoonbrakeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
