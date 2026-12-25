import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RocheRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/roche";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RocheComputed, RocheModel, RocheTrick } from "./roche-sections";
import { DensityChart, SceneView } from "./roche-views";
import {
  DENSITIES,
  DISTANCES,
  RADII_KM,
  RADIUS_KM,
  figures,
  type Body,
  type Planet,
  type RocheFigures,
  type Setup,
} from "./simulate/roche";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How far the moon is drawn inwards a second, in planet's radii, on the page and in the preview; where that starts. */
const INWARDS = 0.25;
const PREVIEW = { inwards: 0.4, faster: 1.6, from: 2.7, rest: 2 } as const;
/** How long the pieces take to close the ring on the screen, seconds, whatever it takes them round the planet. */
const RING_S = 12;

/** Three that are there, or were: Pan in Saturn's rings, Mimas outside them, and the comet at Jupiter in 1992. */
const EXAMPLES: Record<"pan" | "mimas" | "comet", Setup> = {
  pan: { planet: "saturn", body: "firm", distance: 133_583 / RADIUS_KM.saturn, density: 420, radius_km: 14 },
  mimas: { planet: "saturn", body: "loose", distance: 185_520 / RADIUS_KM.saturn, density: 1150, radius_km: 198 },
  comet: { planet: "jupiter", body: "loose", distance: 111_492 / RADIUS_KM.jupiter, density: 500, radius_km: 1 },
};

/** The setup, where the moon starts its way in, and for how many seconds its pieces have been flying. */
interface Play {
  setup: Setup;
  home: number;
  flown: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const kmOf = (km: number, locale: string) => formatNumber(100 * Math.round(km / 100), 0, locale);
/** One digit after the point under ten, none above. */
const roughly = (v: number, locale: string) => formatNumber(v, v < 10 ? 1 : 0, locale);

function strengthText(pa: number, locale: string): string {
  if (pa < 1e3) return `${roughly(pa, locale)} Pa`;
  return pa < 1e6 ? `${roughly(pa / 1e3, locale)} kPa` : `${roughly(pa / 1e6, locale)} MPa`;
}

/** The rounds the pieces have flown after so many seconds on the screen: slowly at first, while they leave
 *  each other, then ever faster, so that a ring of ten rounds and one of ten thousand both close in time. */
function roundsAfter(seconds: number, close: number): number {
  const grow = Math.log(1 + 2 * close) / RING_S;
  return Math.min(close, (Math.exp(grow * seconds) - 1) / 2);
}

/** The play `dt` seconds on: a moon that holds comes nearer, one that does not flies apart. */
function further(now: Play, dt: number, torn: boolean, inwards: number, faster: number): Play {
  if (torn) return { ...now, flown: now.flown + dt * faster };
  const distance = Math.max(DISTANCES[0], now.setup.distance - inwards * dt);
  return { ...now, setup: { ...now.setup, distance } };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const { planet, body } = setting;
  return {
    planet: planet === "saturn" || planet === "jupiter" || planet === "earth" ? planet : current.planet,
    body: body === "loose" || body === "firm" ? body : current.body,
    distance: settingNumber(setting, "distance", current.distance),
    density: settingNumber(setting, "density", current.density),
    radius_km: settingNumber(setting, "radius_km", current.radius_km),
  };
}

/**
 * Too close to Saturn (`experiments.roche`): a moon drawn inwards until the
 * planet's tide pulls it to pieces, and the pieces spreading into a ring, from
 * the browser port (`simulate/roche.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RochePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.roche as RocheRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="roche"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.roche.at.rings")}</p>
          <p>{t("experiments.roche.at.page")}</p>
        </>
      }
      whatHappens={<RocheModel />}
      computed={<RocheComputed />}
      sweetSpot={<RocheTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RochePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The moon coming too close and drawn out into a ring, again and again, for the overview. */
export function RochePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.roche as RocheRequest | undefined;
  return start ? <RochePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the moon holds, and how far its pieces have spread. */
function useStatus(shown: RocheFigures, rounds: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.roche.play.status.${key}`, values);
  const places = { km: kmOf(shown.distance_km, locale), limit: kmOf(shown.loose_km, locale) };
  if (shown.state === "whole" && shown.axes) {
    return s("whole", { ...places, long: formatNumber(shown.axes[0] / shown.axes[2], 2, locale) });
  }
  if (shown.state === "firm") return s(shown.distance_km < shown.loose_km ? "firm_within" : "firm", places);
  if (shown.state === "lifting") {
    return s("lifting", { ...places, strength: strengthText(shown.strength_pa, locale) });
  }
  if (rounds === 0) return s("torn", places);
  const flight = {
    rounds: roughly(rounds, locale),
    days: roughly((rounds * shown.round_h) / 24, locale),
    share: formatNumber((100 * rounds) / shown.close_rounds, 0, locale),
  };
  return s(rounds < shown.close_rounds ? "flying" : "ring", { ...places, ...flight });
}

/** The planet, how the moon is made, and three that are there or were. */
function RocheChoices({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.roche.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("body")}
        labelPlacement="above"
        size="sm"
        value={setup.body}
        onChange={(body: Body) => onChange({ ...setup, body })}
        options={[
          { value: "loose", label: p("loose") },
          { value: "firm", label: p("firm") },
        ]}
      />
      <ToggleGroup
        label={p("planet")}
        labelPlacement="above"
        size="sm"
        value={setup.planet}
        onChange={(planet: Planet) => onChange({ ...setup, planet })}
        options={(["saturn", "jupiter", "earth"] as const).map((value) => ({ value, label: p(`planets.${value}`) }))}
      />
      {(["pan", "mimas", "comet"] as const).map((key) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(EXAMPLES[key])}>
          {p(`examples.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function RocheSliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.roche.play.${key}`);
  return (
    <>
      <SliderField
        label={p("distance")}
        unit={p("distance_unit")}
        value={setup.distance}
        min={DISTANCES[0]}
        max={DISTANCES[1]}
        step={0.01}
        digits={2}
        hint={p("distance_hint")}
        onChange={(v) => onChange({ ...setup, distance: clamp(v, DISTANCES[0], DISTANCES[1]) })}
      />
      <SliderField
        label={p("density")}
        unit="kg/m³"
        value={setup.density}
        min={DENSITIES[0]}
        max={DENSITIES[1]}
        step={1}
        digits={0}
        marks={[917, 3344]}
        hint={p("density_hint")}
        onChange={(v) => onChange({ ...setup, density: clamp(v, DENSITIES[0], DENSITIES[1]) })}
      />
      <SliderField
        label={p("radius")}
        unit="km"
        value={setup.radius_km}
        min={RADII_KM[0]}
        max={RADII_KM[1]}
        step={1}
        digits={0}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ ...setup, radius_km: clamp(v, RADII_KM[0], RADII_KM[1]) })}
      />
    </>
  );
}

function RocheTiles({ setup, shown }: { setup: Setup; shown: RocheFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.roche.play.${key}`);
  const km = (v: number) => 100 * Math.round(v / 100);
  const inside = shown.locked_km < RADIUS_KM[setup.planet];
  const firm = setup.body === "firm";
  return (
    <Figures
      tiles={[
        { key: "away", label: p("away_tile"), value: km(shown.distance_km), digits: 0, unit: "km" },
        { key: "loose", label: p("loose_tile"), value: km(shown.loose_km), digits: 0, unit: "km" },
        {
          key: "locked",
          label: p("locked_tile"),
          value: km(shown.locked_km),
          digits: 0,
          unit: "km",
          note: inside ? p("inside") : undefined,
        },
        { key: "needed", label: p("needed_tile"), value: shown.needed, digits: 0, unit: "kg/m³" },
        { key: "round", label: p("round_tile"), value: shown.round_h, digits: 1, unit: "h" },
        firm
          ? { key: "strength", label: p("strength_tile"), value: shown.strength_pa / 1000, digits: 2, unit: "kPa" }
          : { key: "close", label: p("close_tile"), value: shown.close_days, digits: 1, unit: p("days") },
      ]}
    />
  );
}

function RochePlay({ start, preview = false, paused = false }: { start: RocheRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is a moon that holds.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Play>(() => {
    const distance = preview ? PREVIEW.from : start.distance;
    return { setup: { ...start, distance }, home: distance, flown: 0 };
  });
  const { setup, home, flown } = now;
  const shown = useMemo(() => figures(setup), [setup]);
  const torn = shown.state === "torn";
  const rounds = torn ? roundsAfter(flown, shown.close_rounds) : 0;
  const done = torn ? flown >= RING_S : setup.distance <= DISTANCES[0];
  const status = useStatus(shown, rounds);
  const back: Play = { setup: { ...setup, distance: home }, home, flown: 0 };

  useFrameLoop(running, (dt) => {
    if (preview) {
      // The closed ring stands a while, then a moon comes again.
      if (flown >= RING_S + PREVIEW.rest) setNow(back);
      else setNow(further(now, dt, torn, PREVIEW.inwards, PREVIEW.faster));
    } else if (done) setRunning(false);
    else setNow(further(now, dt, torn, INWARDS, 1));
  });

  /** Another moon or planet: whole again, where it is set, and the clock stands. */
  const set = (next: Setup) => {
    setRunning(false);
    setNow({ setup: next, home: next.distance, flown: 0 });
  };
  /** Run after the end starts again from where the moon was set. */
  const run = (on: boolean) => {
    if (on && done) setNow(back);
    setRunning(on);
  };

  // A check case's "Set it up": its planet, moon and distance.
  useCheckSetting("roche", (setting) => {
    if (preview) return false;
    set(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} rounds={rounds} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.roche.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setNow(back)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <RocheChoices setup={setup} onChange={set} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DensityChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.roche.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RocheSliders setup={setup} onChange={set} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RocheTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
