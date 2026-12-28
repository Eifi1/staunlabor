import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FreereturnRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/freereturn";
import { ExhibitFrame } from "./exhibit-frame";
import { FreereturnComputed, FreereturnModel, FreereturnTrick } from "./freereturn-sections";
import { MissChart, SceneView, shipAt } from "./freereturn-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIM_KM,
  DISTANCE_KM,
  PUSH_H,
  PUSH_M_S,
  figures,
  type Course,
  type Flight,
  type FreereturnFigures,
  type Setup,
} from "./simulate/freereturn";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Hours a second far from both bodies; nearer than so many km slower in proportion, but never slower than the least. */
const PACE = { most: 14, least: 0.4, earth_km: 120_000, moon_km: 50_000 } as const;
/** The preview begins before the Moon, with the ship pushed home, and rests at the end for so many seconds. */
const PREVIEW = { from_h: 50, rest_s: 2 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The hour a frame later: the ship is drawn slowly where it is fast, or it would flit past the Moon. */
function onward(flight: Flight, distance_km: number, hour: number, dt: number): number {
  const [, x, y] = shipAt(flight.path, hour);
  const near = Math.min(1, Math.hypot(x, y) / PACE.earth_km, Math.hypot(x - distance_km, y) / PACE.moon_km);
  return hour + dt * Math.max(PACE.least, PACE.most * near);
}

const endOf = (flight: Flight) => flight.path[flight.path.length - 1][0];

/** The push that brings the ship home, as the field shows it. */
function rounded(needed: number | null): number | null {
  // `+ 0` for the free return, which needs no push: -0.0002 would round to a minus naught.
  return needed === null ? null : Math.round(100 * needed) / 100 + 0;
}

/**
 * Round the Moon and home by itself (`experiments.freereturn`): a ship on its way between Earth and Moon, the course for a landing that would
 * miss the Earth and the push that brings it home, from the browser port (`simulate/freereturn.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FreereturnPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.freereturn as FreereturnRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="freereturn"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.freereturn.at.apollo")}</p>
          <p>{t("experiments.freereturn.at.picture")}</p>
        </>
      }
      whatHappens={<FreereturnModel />}
      computed={<FreereturnComputed />}
      sweetSpot={<FreereturnTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FreereturnPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ship pushed home, round the Moon and back, over and over, for the overview. */
export function FreereturnPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.freereturn as FreereturnRequest | undefined;
  return start ? <FreereturnLoop start={start} paused={paused} /> : <PreviewPending />;
}

function FreereturnLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const setup = useMemo(() => ({ ...start, push_m_s: rounded(figures(start).needed_m_s) ?? 0 }), [start]);
  const { flight } = useMemo(() => figures(setup), [setup]);
  const [{ hour }, setClock] = useState({ hour: PREVIEW.from_h as number, rested: 0 });
  useFrameLoop(running, (dt) =>
    setClock((was) => {
      if (was.hour < endOf(flight)) return { hour: onward(flight, setup.distance_km, was.hour, dt), rested: 0 };
      return was.rested < PREVIEW.rest_s ? { ...was, rested: was.rested + dt } : { hour: PREVIEW.from_h, rested: 0 };
    }),
  );
  return <SceneView setup={setup} flight={flight} hour={hour} />;
}

/** What the reader is told: how the way ends. */
function useStatus({ outcome, home_h, angle_deg, earth_km }: Flight): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    hours: formatNumber(home_h, 1, locale),
    angle: formatNumber(angle_deg ?? 0, 2, locale),
    height: formatNumber(earth_km ?? 0, 0, locale),
  };
  return t(`experiments.freereturn.play.status.${outcome}`, values);
}

function FreereturnControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freereturn.play.${key}`);
  return (
    <>
      <SliderField
        label={p("push")}
        unit="m/s"
        value={setup.push_m_s}
        min={PUSH_M_S[0]}
        max={PUSH_M_S[1]}
        step={0.01}
        digits={2}
        marks={[0]}
        hint={p("push_hint")}
        onChange={(v) => onChange({ push_m_s: clamp(v, PUSH_M_S) })}
      />
      <SliderField
        label={p("push_at")}
        unit="h"
        value={setup.push_h}
        min={PUSH_H[0]}
        max={PUSH_H[1]}
        step={0.1}
        digits={1}
        marks={[58.8]}
        hint={p("push_at_hint")}
        onChange={(v) => onChange({ push_h: clamp(v, PUSH_H) })}
      />
      <SliderField
        label={p("distance")}
        unit="km"
        value={setup.distance_km}
        min={DISTANCE_KM[0]}
        max={DISTANCE_KM[1]}
        step={100}
        digits={0}
        marks={[384_400, 404_400]}
        hint={p("distance_hint")}
        readoutClassName="w-36"
        onChange={(v) => onChange({ distance_km: clamp(v, DISTANCE_KM) })}
      />
      <SliderField
        label={p("aim")}
        unit="km"
        value={setup.aim_km}
        min={AIM_KM[0]}
        max={AIM_KM[1]}
        step={10}
        digits={0}
        marks={[770]}
        hint={p("aim_hint")}
        onChange={(v) => onChange({ aim_km: clamp(v, AIM_KM) })}
      />
    </>
  );
}

function FreereturnTiles({ shown }: { shown: FreereturnFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freereturn.play.${key}`);
  const window = shown.window_m_s;
  return (
    <Figures
      tiles={[
        {
          key: "needed",
          label: p("needed_tile"),
          value: rounded(shown.needed_m_s),
          digits: 2,
          unit: "m/s",
          note: shown.needed_m_s === null ? p("needed_none") : undefined,
        },
        {
          key: "window",
          label: p("window_tile"),
          value: window === null ? null : 100 * window,
          digits: 1,
          unit: "cm/s",
        },
        { key: "flight", label: p("flight_tile"), value: shown.flight.home_h, digits: 1, unit: "h" },
        { key: "alone", label: p("alone_tile"), value: shown.without_moon_h, digits: 0, unit: "h" },
        { key: "launch", label: p("launch_tile"), value: shown.launch_km_s, digits: 3, unit: "km/s" },
      ]}
    />
  );
}

/** A case's setting taken over. */
function setupOf(setting: CheckSetting, now: Setup): Setup {
  return {
    course: setting.course === "free" ? "free" : "landing",
    distance_km: settingNumber(setting, "distance_km", now.distance_km),
    aim_km: settingNumber(setting, "aim_km", now.aim_km),
    push_m_s: settingNumber(setting, "push_m_s", now.push_m_s),
    push_h: settingNumber(setting, "push_h", now.push_h),
  };
}

function FreereturnPlay({ start }: { start: FreereturnRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freereturn.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(() => ({ ...start }));
  const [hour, setHour] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown.flight);
  const end = endOf(shown.flight);
  const home = rounded(shown.needed_m_s);

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, onward(shown.flight, setup.distance_km, hour, dt));
    setHour(next);
    if (next >= end) setRunning(false);
  });

  /** Another setup: the ship waits, before the push if it is past it, so that the new push still lies ahead. */
  const change = (next: Partial<Setup>) => {
    const now = { ...setup, ...next };
    setSetup(now);
    setRunning(false);
    setHour((was) => Math.min(was, now.push_h));
  };

  // A check case's "Set it up".
  useCheckSetting("freereturn", (setting) => {
    change(setupOf(setting, setup));
    return true;
  });

  /** Lets the ship fly on, from the start once the way is over. */
  const run = (on: boolean) => {
    if (on && hour >= end) setHour(0);
    setRunning(on);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={hour > 0 && hour < end} onRunningChange={run} />
          <RestartButton onClick={() => setHour(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={home === null || home === setup.push_m_s}
            onClick={() => {
              if (home !== null) change({ push_m_s: home });
              setRunning(true);
            }}
          >
            {p("home")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("course")}
            labelPlacement="above"
            size="sm"
            value={setup.course}
            onChange={(course: Course) => change({ course })}
            options={[
              { value: "landing", label: p("courses.landing") },
              { value: "free", label: p("courses.free") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} flight={shown.flight} hour={Math.min(hour, end)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.freereturn.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <MissChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.freereturn.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FreereturnControls setup={setup} onChange={change} />
          <FreereturnTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
