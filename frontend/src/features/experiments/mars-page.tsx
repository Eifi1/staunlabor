import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MarsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mars";
import { ExhibitFrame } from "./exhibit-frame";
import { MarsComputed, MarsModel, MarsTrick } from "./mars-sections";
import { GapChart, SceneView } from "./mars-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAYS,
  figures,
  LEAST_KM_S,
  nextLaunch,
  PUSHES_KM_S,
  WINDOW_D,
  type Launch,
  type MarsFigures,
} from "./simulate/mars";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Days of flight a second, and the rest at the end before the next launch, in s. */
const DAYS_A_SECOND = 32;
const REST_S = 3;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The next bus that is still on the slider: after its last one, its first again. */
function busAfter(shown: MarsFigures): number | null {
  if (shown.next_day === null || shown.lead_deg === null) return null;
  return shown.next_day <= DAYS[1] ? shown.next_day : nextLaunch(DAYS[0], shown.lead_deg);
}

/**
 * The bus to Mars (`experiments.mars`): the earth, Mars and a probe between them, launched on a day
 * and with a push the visitor sets, from the browser port (`simulate/mars.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MarsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mars as MarsRequest | undefined) ?? null;
  const [chosen, setLaunch] = useState<Launch | null>(null);
  const launch = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="mars"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mars.at.sun")}</p>
          <p>{t("experiments.mars.at.miss")}</p>
          <p>{t("experiments.mars.at.you")}</p>
        </>
      }
      whatHappens={<MarsModel />}
      computed={<MarsComputed />}
      sweetSpot={<MarsTrick />}
    >
      {defaults.isPending || !launch ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MarsPlay launch={launch} onLaunch={setLaunch} />
      )}
    </ExhibitFrame>
  );
}

/** The sparing flight on the right day, over and over, for the overview. */
export function MarsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mars as MarsRequest | undefined;
  if (!start) return <PreviewPending />;
  const day = busAfter(figures(start)) ?? start.day;
  return <MarsPlay launch={{ ...start, day }} preview paused={paused} />;
}

/** What comes of this launch, in words: too short, met, or missed with Mars late or early. */
function useStatus(launch: Launch, shown: MarsFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const p = (key: string, values: Record<string, string>) => t(`experiments.mars.play.status_${key}`, values);
  const { flight, gap_d, gap_mkm, next_day } = shown;
  if (!flight || gap_d === null || gap_mkm === null || next_day === null)
    return p("short", { far: n(shown.far_mkm, 1) });
  const until = next_day - launch.day;
  // "In 1.4 days", never "in 1 days".
  const values = { days: n(flight.days), next: n(until, until < 10 ? 1 : 0) };
  if (shown.met) return p("met", values);
  return p(gap_d < 0 ? "late" : "early", { ...values, gap: n(Math.abs(gap_d), 1), km: n(gap_mkm) });
}

function MarsSliders({ launch, onLaunch }: { launch: Launch; onLaunch: (next: Launch) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mars.play.${key}`);
  return (
    <>
      <SliderField
        label={p("day")}
        unit={p("day_unit")}
        value={launch.day}
        min={DAYS[0]}
        max={DAYS[1]}
        step={1}
        digits={0}
        marks={[0, 780]}
        hint={p("day_hint")}
        onChange={(v) => onLaunch({ ...launch, day: clamp(Math.round(v), DAYS) })}
      />
      <SliderField
        label={p("push")}
        unit="km/s"
        value={launch.push_km_s}
        min={PUSHES_KM_S[0]}
        max={PUSHES_KM_S[1]}
        step={0.05}
        digits={2}
        marks={[LEAST_KM_S]}
        hint={p("push_hint")}
        onChange={(v) => onLaunch({ ...launch, push_km_s: clamp(Math.round(v * 100) / 100, PUSHES_KM_S) })}
      />
    </>
  );
}

function MarsTiles({ shown }: { shown: MarsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.mars.play.${key}`, values);
  const days = p("day_unit");
  const lead = shown.lead_deg;
  return (
    <Figures
      tiles={[
        { key: "flight", label: p("flight_tile"), value: shown.flight?.days ?? null, digits: 0, unit: days },
        {
          key: "ahead",
          label: p("ahead_tile"),
          value: shown.ahead_deg,
          digits: 1,
          unit: "°",
          note: lead === null ? undefined : p("ahead_note", { lead: formatNumber(lead, 1, locale) }),
        },
        { key: "window", label: p("window_tile"), value: WINDOW_D, digits: 0, unit: days },
        { key: "orbit", label: p("orbit_tile"), value: shown.from_orbit_km_s, digits: 1, unit: "km/s" },
        {
          key: "differs",
          label: p("differs_tile"),
          value: shown.flight?.differs_km_s ?? null,
          digits: 1,
          unit: "km/s",
        },
        { key: "wait", label: p("wait_tile"), value: shown.wait_d, digits: 0, unit: days },
        { key: "trip", label: p("trip_tile"), value: shown.trip_d, digits: 0, unit: days },
      ]}
    />
  );
}

function MarsPlay({
  launch,
  onLaunch,
  preview = false,
  paused = false,
}: { launch: Launch; onLaunch?: (next: Launch) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const shown = useMemo(() => figures(launch), [launch]);
  const status = useStatus(launch, shown);
  // To Mars's circle, or, where the push is too small, once round and back to the earth's.
  const end = shown.flight?.days ?? shown.lap_d;
  const days = Math.min(end, (clock % (end / DAYS_A_SECOND + REST_S)) * DAYS_A_SECOND);

  /** Another launch starts from the earth again. */
  const send = (next: Launch) => {
    setClock(0);
    onLaunch?.(next);
  };

  // A check case's "Set it up": the day and the push.
  useCheckSetting("mars", (setting) => {
    if (preview || !onLaunch) return false;
    send({
      day: settingNumber(setting, "day", launch.day),
      push_km_s: settingNumber(setting, "push_km_s", launch.push_km_s),
    });
    return true;
  });

  const scene = <SceneView launch={launch} shown={shown} days={days} />;
  if (preview || !onLaunch) return scene;

  const p = (key: string) => t(`experiments.mars.play.${key}`);
  const bus = busAfter(shown);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button size="sm" disabled={bus === null} onClick={() => bus !== null && send({ ...launch, day: bus })}>
            {p("bus")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => send({ ...launch, day: 0 })}>
            {p("nearest")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => send({ ...launch, push_km_s: LEAST_KM_S })}>
            {p("sparing")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GapChart launch={launch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mars.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MarsSliders launch={launch} onLaunch={send} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MarsTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
