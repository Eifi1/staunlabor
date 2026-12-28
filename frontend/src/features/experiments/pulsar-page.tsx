import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PulsarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pulsar";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { PulsarComputed, PulsarModel, PulsarTrick } from "./pulsar-sections";
import { SceneView, SpinChart, digitsOf, kmText, periodText } from "./pulsar-views";
import {
  CORE_KM,
  CORE_S,
  CRAB_AGE_A,
  CRAB_CORE_S,
  MOST_AGE_A,
  STAR_KM,
  figures,
  type PulsarFigures,
  type Setup,
} from "./simulate/pulsar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.pulsar.play.status",
  widest: {
    shrinking: { km: "0'000", times: "00'000", period: "00" },
  },
};

/** How long the fall in is drawn, seconds, and how long the preview's star then turns. */
const FALL_S = 7;
const PREVIEW = { fall: 2.5, turns: 6 } as const;
/** The Crab pulsar as it was measured in July 1991. */
const CRAB: Setup = { core_s: CRAB_CORE_S, radius_km: STAR_KM, age_a: CRAB_AGE_A };

/** The setup, how far the drawn ball has turned, radians, and how long it has been a star, s. */
interface Play extends Setup {
  turned: number;
  held: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The drawn ball's turns a second: more the faster it really turns, by powers of ten, and never over one,
 *  so that its beam never flashes quickly. */
const drawnRate = (perS: number) => clamp(0.05 + (0.95 * (Math.log10(perS) + 3)) / 6, 0.05, 1);

/** The play `dt` seconds on: the core falls in by the same share every moment, `fall` seconds from end to end. */
function further(now: Play, dt: number, fall: number): Play {
  const shown = figures({ core_s: now.core_s, radius_km: now.radius_km, age_a: now.age_a });
  const turned = (now.turned + 2 * Math.PI * drawnRate(shown.per_s) * dt) % (2 * Math.PI);
  if (now.radius_km <= STAR_KM || shown.state === "hung") {
    return { ...now, radius_km: STAR_KM, turned, held: now.held + dt };
  }
  return { ...now, radius_km: Math.max(STAR_KM, now.radius_km * (STAR_KM / CORE_KM) ** (dt / fall)), turned };
}

/**
 * The star that becomes a top (`experiments.pulsar`): the core of a massive
 * star falls in and keeps its angular momentum, turns ever faster and ends as a
 * pulsar, from the browser port (`simulate/pulsar.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PulsarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pulsar as PulsarRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="pulsar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pulsar.at.star")}</p>
          <p>{t("experiments.pulsar.at.page")}</p>
        </>
      }
      whatHappens={<PulsarModel />}
      computed={<PulsarComputed />}
      sweetSpot={<PulsarTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PulsarPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The core falling in and turning as a pulsar, again and again, for the overview. */
export function PulsarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pulsar as PulsarRequest | undefined;
  return start ? <PulsarPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how large it is, how fast it turns, and what that makes it. */
function useStatus(setup: Setup, shown: PulsarFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = (v: number) => formatNumber(v, digitsOf(v), locale);
  return t(`experiments.pulsar.play.status.${shown.state}`, {
    km: kmText(shown.radius_km, locale),
    period: periodText(shown.period_s, locale),
    rate: number(shown.per_s),
    times: number(shown.times),
    age: formatNumber(setup.age_a, 0, locale),
  });
}

function PulsarSliders({
  now,
  shown,
  onChange,
}: {
  now: Setup;
  shown: PulsarFigures;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pulsar.play.${key}`);
  const formed = shown.state === "star" || shown.state === "braked";
  return (
    <>
      <SliderField
        label={p("core")}
        unit="s"
        value={now.core_s}
        min={CORE_S[0]}
        max={CORE_S[1]}
        step={0.1}
        digits={1}
        log
        marks={[50, 100, CRAB_CORE_S]}
        hint={p("core_hint")}
        onChange={(v) => onChange({ core_s: clamp(v, CORE_S[0], CORE_S[1]) })}
      />
      <SliderField
        label={p("radius")}
        unit="km"
        value={shown.radius_km}
        min={STAR_KM}
        max={CORE_KM}
        step={1}
        digits={shown.radius_km >= 100 ? 0 : 1}
        log
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_km: clamp(v, STAR_KM, CORE_KM), age_a: 0 })}
      />
      <SliderField
        label={p("age")}
        unit={p("years")}
        value={formed ? now.age_a : 0}
        min={0}
        max={MOST_AGE_A}
        step={1}
        digits={0}
        marks={[CRAB_AGE_A]}
        disabled={!formed}
        hint={p("age_hint")}
        onChange={(v) => onChange({ age_a: clamp(Math.round(v), 0, MOST_AGE_A) })}
      />
    </>
  );
}

function PulsarTiles({ shown }: { shown: PulsarFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pulsar.play.${key}`);
  const slow = shown.period_s >= 0.1;
  const share = 100 * shown.pull_share;
  return (
    <Figures
      tiles={[
        { key: "rate", label: p("rate_tile"), value: shown.per_s, digits: digitsOf(shown.per_s), unit: "1/s" },
        {
          key: "period",
          label: p("period_tile"),
          value: slow ? shown.period_s : 1000 * shown.period_s,
          digits: shown.period_s >= 10 ? 1 : 2,
          unit: slow ? "s" : "ms",
        },
        { key: "times", label: p("times_tile"), value: shown.times, digits: digitsOf(shown.times) },
        { key: "edge", label: p("edge_tile"), value: shown.edge_km_s, digits: 0, unit: "km/s" },
        { key: "share", label: p("share_tile"), value: share, digits: digitsOf(share), unit: "%" },
        {
          key: "limit",
          label: p("limit_tile"),
          value: shown.breakup_per_s,
          digits: digitsOf(shown.breakup_per_s),
          unit: "1/s",
        },
        { key: "longer", label: p("longer_tile"), value: shown.longer_ns_d, digits: 1, unit: p("ns_a_day") },
        {
          key: "brake",
          label: p("brake_tile"),
          value: shown.brake_age_a,
          digits: 0,
          unit: p("years"),
          note: shown.brake_age_a === null ? undefined : p("brake_note"),
        },
      ]}
    />
  );
}

function PulsarPlay({ start, preview = false, paused = false }: { start: PulsarRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is the core before its fall.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Play>(() => ({
    core_s: start.core_s,
    radius_km: start.radius_km,
    age_a: start.age_a,
    turned: 0.6,
    held: 0,
  }));
  const setup = useMemo(
    () => ({ core_s: now.core_s, radius_km: now.radius_km, age_a: now.age_a }),
    [now.core_s, now.radius_km, now.age_a],
  );
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = further(now, dt, preview ? PREVIEW.fall : FALL_S);
    setNow(preview && next.held > PREVIEW.turns ? { ...next, radius_km: CORE_KM, held: 0 } : next);
  });

  const set = (next: Partial<Setup>) => setNow({ ...now, ...next });
  /** Another radius by hand stops the fall; the other sliders let the ball turn on. */
  const change = (next: Partial<Setup>) => {
    if (next.radius_km !== undefined) setRunning(false);
    set(next);
  };

  // A check case's "Set it up": its core, fallen in, and the star's age.
  useCheckSetting("pulsar", (setting) => {
    if (preview) return false;
    set({
      core_s: settingNumber(setting, "core_s", now.core_s),
      radius_km: settingNumber(setting, "radius_km", now.radius_km),
      age_a: settingNumber(setting, "age_a", 0),
    });
    return true;
  });

  const scene = <SceneView shown={shown} turned={now.turned} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.pulsar.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => set({ radius_km: CORE_KM, age_a: 0 })} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              set(CRAB);
              if (startsRunning()) setRunning(true);
            }}
          >
            {p("crab")}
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
            <SpinChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pulsar.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PulsarSliders now={setup} shown={shown} onChange={change} />
          <StatusLine room={ROOM}>{status}</StatusLine>
          <PulsarTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
