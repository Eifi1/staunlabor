import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LensingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lensing";
import { ExhibitFrame } from "./exhibit-frame";
import { LensingComputed, LensingModel, LensingTrick } from "./lensing-sections";
import { RaysView, ShiftChart, SkyView } from "./lensing-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LAWS,
  MOST_AWAY_AU,
  MOST_MASS,
  MOST_X,
  MOST_Y,
  SKIES,
  figures,
  type Law,
  type LensingFigures,
  type Setup,
  type Sky,
} from "./simulate/lensing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the star runs across the drawing, sun's radii a second. */
const SPEED = 1;
/** The preview: from 1000 AU, the thing behind the sun coming in from the left, a little above its middle. */
const PREVIEW = { x: -2.4, y: 0.1 } as const;
/** The "Ring" button's sky: far enough out, the star exactly behind the sun as it is. */
const RING = { sky: "far", law: "einstein", mass: 1, away_au: 1000, x: 0, y: 0 } as const satisfies Setup;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The star `dt` seconds on: further to the right, and in again from the left. */
function further(now: Setup, dt: number): Setup {
  const x = now.x + SPEED * dt;
  return { ...now, x: x > MOST_X ? -MOST_X : x };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  const n = (key: "mass" | "away_au" | "x" | "y") => settingNumber(setting, key, now[key]);
  return {
    sky: SKIES.find((sky) => sky === setting.sky) ?? now.sky,
    law: LAWS.find((law) => law === setting.law) ?? now.law,
    mass: n("mass"),
    away_au: n("away_au"),
    x: n("x"),
    y: n("y"),
  };
}

/**
 * The star that shifts (`experiments.lensing`): the sky round the sun as at
 * the eclipse of 1919, a star that gives way to it, and from far outside the
 * same star as two pictures and a ring, from the browser port
 * (`simulate/lensing.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function LensingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lensing as LensingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="lensing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lensing.at.eclipse")}</p>
          <p>{t("experiments.lensing.at.page")}</p>
        </>
      }
      whatHappens={<LensingModel />}
      computed={<LensingComputed />}
      sweetSpot={<LensingTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LensingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Something passing behind the sun, seen from 1000 AU: an arc, a ring, an arc, for the overview. */
export function LensingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lensing as LensingRequest | undefined;
  return start ? (
    <LensingPlay start={{ ...start, sky: "far", ...PREVIEW }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: how far the star is shifted, or what of it comes round the sun. */
function useStatus(setup: Setup, shown: LensingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) =>
    t(`experiments.lensing.play.status.${key}`, {
      r: formatNumber(shown.r, 2, locale),
      shift: formatNumber(shown.shift_arcsec, 2, locale),
      ring: formatNumber(shown.ring_arcsec, 2, locale),
      away: formatNumber(shown.from_au, 0, locale),
      focus: formatNumber(shown.focus_au ?? 0, 0, locale),
    });
  if (shown.focus_au === null) {
    if (shown.seen === "edge") return s("edge_straight");
    return s(shown.seen === "hidden" ? "hidden_straight" : "straight");
  }
  if (shown.seen !== "hidden") return s(setup.sky === "eclipse" ? "shifted" : shown.seen);
  return s(setup.sky === "far" && shown.from_au < shown.focus_au ? "too_near" : "hidden");
}

/** Where the star stands, the sun's mass and, far outside, from where one looks. */
function LensingSliders({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lensing.play.${key}`);
  return (
    <>
      {now.sky === "far" && (
        <SliderField
          label={p("away")}
          unit="au"
          value={now.away_au}
          min={1}
          max={MOST_AWAY_AU}
          step={1}
          digits={0}
          marks={[548]}
          hint={p("away_hint")}
          onChange={(v) => onChange({ ...now, away_au: clamp(v, 1, MOST_AWAY_AU) })}
        />
      )}
      <SliderField
        label={p("x")}
        unit="R☉"
        value={now.x}
        min={-MOST_X}
        max={MOST_X}
        step={0.05}
        digits={2}
        marks={[0]}
        hint={p("x_hint")}
        onChange={(v) => onChange({ ...now, x: clamp(v, -MOST_X, MOST_X) })}
      />
      <SliderField
        label={p("y")}
        unit="R☉"
        value={now.y}
        min={-MOST_Y}
        max={MOST_Y}
        step={0.05}
        digits={2}
        marks={[0]}
        onChange={(v) => onChange({ ...now, y: clamp(v, -MOST_Y, MOST_Y) })}
      />
      <SliderField
        label={p("mass")}
        unit="M☉"
        value={now.mass}
        min={0}
        max={MOST_MASS}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ ...now, mass: clamp(v, 0, MOST_MASS) })}
      />
    </>
  );
}

function LensingTiles({ shown }: { shown: LensingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lensing.play.${key}`);
  const edge = shown.seen === "edge";
  const hidden = shown.seen === "hidden" || edge;
  return (
    <Figures
      tiles={[
        {
          key: "shift",
          label: p("shift_tile"),
          value: hidden ? null : shown.shift_arcsec,
          digits: 2,
          unit: "″",
          note: hidden ? p(edge ? "edge_note" : "hidden_note") : undefined,
        },
        { key: "rim", label: p("rim_tile"), value: shown.rim_arcsec, digits: 2, unit: "″" },
        { key: "sun", label: p("sun_tile"), value: shown.sun_arcsec, digits: 2, unit: "″" },
        {
          key: "ring",
          label: p("ring_tile"),
          value: shown.ring_arcsec,
          digits: 2,
          unit: "″",
          note: p(shown.ring < 1 ? "ring_behind" : "ring_outside"),
        },
        {
          key: "focus",
          label: p("focus_tile"),
          value: shown.focus_au,
          digits: 0,
          unit: "au",
          note: shown.focus_au === null ? p("never") : undefined,
        },
      ]}
    />
  );
}

/** From where one looks, and by whose reckoning. */
function LensingChoices({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lensing.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("sky")}
        labelPlacement="above"
        size="sm"
        value={now.sky}
        onChange={(sky: Sky) => onChange({ ...now, sky })}
        options={SKIES.map((sky) => ({ value: sky, label: p(`sky_${sky}`) }))}
      />
      <ToggleGroup
        label={p("law")}
        labelPlacement="above"
        size="sm"
        value={now.law}
        onChange={(law: Law) => onChange({ ...now, law })}
        options={LAWS.map((law) => ({ value: law, label: p(`law_${law}`) }))}
      />
    </div>
  );
}

function LensingPlay({ start, preview = false, paused = false }: { start: LensingRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [now, setNow] = useState<Setup>(start);
  const shown = figures(now);
  const status = useStatus(now, shown);

  useFrameLoop(running, (dt) => setNow((was) => further(was, dt)));

  // A check case's "Set it up": its sky, reckoning and star, held there.
  useCheckSetting("lensing", (setting) => {
    if (preview) return false;
    setRunning(false);
    setNow(setupFrom(now, setting));
    return true;
  });

  if (preview) return <SkyView setup={now} shown={shown} />;

  const p = (key: string) => t(`experiments.lensing.play.${key}`);
  /** The star set by hand stays where it was put. */
  const place = (next: Setup) => {
    if (next.x !== now.x || next.y !== now.y) setRunning(false);
    setNow(next);
  };
  const toRing = () => {
    setRunning(false);
    setNow(RING);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setNow(start)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={toRing}>
            {p("ring")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <LensingChoices now={now} onChange={setNow} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <SkyView setup={now} shown={shown} onMove={(x, y) => place({ ...now, x, y })} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${now.sky}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            {now.sky === "eclipse" ? (
              <ShiftChart setup={now} shown={shown} />
            ) : (
              <RaysView setup={now} away={now.away_au} label={t("experiments.lensing.view_rays_here")} />
            )}
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.lensing.chart.caption_${now.sky}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LensingSliders now={now} onChange={place} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LensingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
