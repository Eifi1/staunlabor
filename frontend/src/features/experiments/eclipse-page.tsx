import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EclipseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { EclipseComputed, EclipseModel, EclipseTrick } from "./eclipse-sections";
import { GammaChart, SceneView, dateText } from "./eclipse-views";
import { CHECKS } from "./checks/eclipse";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIRST_MOON,
  LAST_MOON,
  MOST_TILT_DEG,
  TILT_DEG,
  calendar,
  figures,
  passing,
  type EclipseFigures,
  type Setup,
} from "./simulate/eclipse";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a new moon's shadow takes across the drawing, seconds: past the earth, and over it. */
const MISS_S = 2;
const HIT_S = 6;
const SPEEDS = [1, 4] as const;
type Speed = (typeof SPEEDS)[number];
const FIRST_YEAR = 2001;
const LAST_YEAR = 2100;
/** The preview's first new moon, 4 July 2027: the next one brings the total eclipse of 2 August. */
const PREVIEW_MOON = 340;

/** The new moon and tilt set, and how far its shadow is on its way, 0 to 1; at 0.5 it is nearest the earth. */
interface Play extends Setup {
  at: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The new moons of a calendar year, by Meeus's count (12.3685 a year from January 2000 on). */
function moonsOf(year: number): number[] {
  const near = Math.floor((year - 2000) * 12.3685);
  return Array.from({ length: 17 }, (_, i) => near - 2 + i).filter(
    (k) => k >= FIRST_MOON && k <= LAST_MOON && calendar(passing(k).jde)[0] === year,
  );
}

/** The play `dt` seconds on: the shadow further on its way, or the next new moon's at its start. The century's
 *  last one stays at its end. */
function further(now: Play, dt: number): Play {
  const at = now.at + dt / (passing(now.moon, now.tilt_deg).kind ? HIT_S : MISS_S);
  if (at < 1) return { ...now, at };
  return now.moon < LAST_MOON ? { ...now, moon: now.moon + 1, at: 0 } : { ...now, at: 1 };
}

/**
 * Not an eclipse every month (`experiments.eclipse`): the earth seen from the
 * sun and the moon's shadow going past it at every new moon of the century,
 * and where it passes over two years, from the browser port
 * (`simulate/eclipse.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function EclipsePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.eclipse as EclipseRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="eclipse"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eclipse.at.moon")}</p>
          <p>{t("experiments.eclipse.at.page")}</p>
          <p>{t("experiments.eclipse.at.eyes")}</p>
        </>
      }
      whatHappens={<EclipseModel />}
      computed={<EclipseComputed />}
      sweetSpot={<EclipseTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EclipsePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The shadow passing the earth at the new moon of July 2027 and crossing it at the next, for the overview. */
export function EclipsePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.eclipse as EclipseRequest | undefined;
  return start ? <EclipsePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the new moon's date, and what its shadow brings. */
function useStatus({ passing: p }: EclipseFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) =>
    t(`experiments.eclipse.play.status.${key}`, {
      date: dateText(p.jde, locale),
      radii: formatNumber(Math.abs(p.gamma), 2, locale),
    });
  return s(p.kind ?? (p.gamma > 0 ? "north" : "south"));
}

/** The year, the new moon in it and the tilt. */
function EclipseSliders({ now, year, onChange }: { now: Play; year: number; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eclipse.play.${key}`);
  const moons = moonsOf(year);
  const place = moons.indexOf(now.moon);
  const setYear = (v: number) => {
    const chosen = moonsOf(Math.round(clamp(v, FIRST_YEAR, LAST_YEAR)));
    onChange({ ...now, moon: chosen[Math.min(place, chosen.length - 1)] });
  };
  return (
    <>
      <SliderField
        label={p("year")}
        unit=""
        value={year}
        min={FIRST_YEAR}
        max={LAST_YEAR}
        step={1}
        digits={0}
        onChange={setYear}
      />
      <SliderField
        label={p("moon")}
        unit=""
        value={place + 1}
        min={1}
        max={moons.length}
        step={1}
        digits={0}
        hint={p("moon_hint")}
        onChange={(v) => onChange({ ...now, moon: moons[Math.round(clamp(v, 1, moons.length)) - 1] })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={now.tilt_deg}
        min={0}
        max={MOST_TILT_DEG}
        step={0.005}
        digits={3}
        marks={[TILT_DEG]}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ ...now, tilt_deg: clamp(v, 0, MOST_TILT_DEG) })}
      />
    </>
  );
}

function EclipseTiles({ shown, tilt }: { shown: EclipseFigures; tilt: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.eclipse.play.${key}`, o);
  const { gamma } = shown.passing;
  const next = shown.next_moon === null ? null : passing(shown.next_moon, tilt);
  const all = LAST_MOON - FIRST_MOON + 1;
  return (
    <Figures
      tiles={[
        {
          key: "offset",
          label: p("offset_tile"),
          value: Math.abs(gamma),
          digits: 2,
          unit: p("radii"),
          note: gamma === 0 ? p("middle") : p(gamma > 0 ? "north" : "south"),
        },
        // The short series are good to some 20 km here, so hundreds.
        { key: "gap", label: p("gap_tile"), value: 100 * Math.round(shown.gap_km / 100), digits: 0, unit: "km" },
        { key: "hours", label: p("hours_tile"), value: shown.hours, digits: 1, unit: "h" },
        {
          key: "ground",
          label: p("ground_tile"),
          value: shown.ground_km === null ? null : 10 * Math.round(shown.ground_km / 10),
          digits: 0,
          unit: "km",
        },
        {
          key: "next",
          label: p("next_tile"),
          value: shown.next_d,
          digits: 0,
          unit: p("days"),
          note: next?.kind
            ? p("next_note", { date: dateText(next.jde, locale), kind: p(`kind.${next.kind}`) })
            : p("next_none"),
        },
        { key: "year", label: p("year_tile"), value: shown.year_count, digits: 0, note: String(shown.year) },
        {
          key: "century",
          label: p("century_tile"),
          value: shown.century_count,
          digits: 0,
          note: p("century_note", {
            all: formatNumber(all, 0, locale),
            share: formatNumber((100 * shown.century_count) / all, 1, locale),
          }),
        },
      ]}
    />
  );
}

function EclipsePlay({ start, preview = false, paused = false }: { start: EclipseRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [now, setNow] = useState<Play>(() => ({
    moon: preview ? PREVIEW_MOON : start.moon,
    tilt_deg: start.tilt_deg,
    at: 0.5,
  }));
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = useMemo(() => figures({ moon: now.moon, tilt_deg: now.tilt_deg }), [now.moon, now.tilt_deg]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => setNow((was) => further(was, dt * speed)));

  /** Another new moon or tilt: its shadow where it is nearest the earth. */
  const set = ({ moon, tilt_deg }: Setup) => setNow({ moon, tilt_deg, at: 0.5 });

  // A check case's "Set it up": its new moon and tilt, held where the shadow is nearest.
  useCheckSetting("eclipse", (setting) => {
    if (preview) return false;
    setRunning(false);
    set({
      moon: settingNumber(setting, "moon", now.moon),
      tilt_deg: settingNumber(setting, "tilt_deg", now.tilt_deg),
    });
    return true;
  });

  const scene = <SceneView shown={shown} tilt={now.tilt_deg} at={now.at} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.eclipse.play.${key}`);
  const toNext = () => {
    if (shown.next_moon === null) return;
    setRunning(false);
    set({ moon: shown.next_moon, tilt_deg: now.tilt_deg });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => setNow({ moon: start.moon, tilt_deg: now.tilt_deg, at: 0 })}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={toNext} disabled={shown.next_moon === null}>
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
            labelOf={(s) => p(s === 1 ? "speed_slow" : "speed_fast")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GammaChart moon={now.moon} tilt={now.tilt_deg} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.eclipse.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EclipseSliders now={now} year={shown.year} onChange={set} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <EclipseTiles shown={shown} tilt={now.tilt_deg} />
        </div>
      </div>
    </WidgetCard>
  );
}
