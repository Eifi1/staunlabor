import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GreenhouseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/greenhouse";
import { ExhibitFrame } from "./exhibit-frame";
import { GreenhouseComputed, GreenhouseModel, GreenhouseTrick } from "./greenhouse-sections";
import { SceneView, nowOf } from "./greenhouse-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ABSORBED,
  ALBEDO,
  CO2_REF_PPM,
  KELVIN,
  SOLAR_W_M2,
  START_RANGE,
  bareK,
  capped,
  course,
  figures,
  settled,
  surfaceK,
  type Course,
  type Planet,
} from "./simulate/greenhouse";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.greenhouse.play.status",
  widest: {
    warming: { year: "00.0", t: "−00.0" },
  },
};

/** The sliders' ends: the sun in W/m², the albedo and the air's share as fractions, the CO₂ in ppm. */
const SUN = { lowest: 900, highest: 1600 } as const;
const REFLECTED = { lowest: 0, highest: 0.9 } as const;
const SHARE = { lowest: 0, highest: 1 } as const;
const CO2 = { lowest: 140, highest: 1120 } as const;
/** The young sun's mark: 70 % of today's, early in the earth's history (Wikipedia, "Faint young Sun paradox"). */
const YOUNG_SUN_W_M2 = 953;
/** How fast the twin's clock runs: one, two and five years a second. */
const SPEEDS = [1, 2, 5] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, years a second: the page's earth warming from bare, again and again. */
const PREVIEW_RATE = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The earth a check case asks for, over the reader's. */
function setupFrom(current: Planet, setting: CheckSetting): Planet {
  const n = (key: "solar_w_m2" | "albedo" | "absorbed" | "co2_ppm") => settingNumber(setting, key, current[key]);
  const vapour = setting.vapour === undefined ? current.vapour : setting.vapour === "on";
  return { solar_w_m2: n("solar_w_m2"), albedo: n("albedo"), absorbed: n("absorbed"), co2_ppm: n("co2_ppm"), vapour };
}

/**
 * Why the earth does not freeze (`experiments.greenhouse`): the sunlight the
 * earth keeps against what it radiates, under one layer of air that absorbs a
 * share of the ground's infrared and sends half of it back; the CO₂ widens that
 * share, and the ocean's mixed layer takes years to follow. From the browser
 * port (`simulate/greenhouse.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function GreenhousePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.greenhouse as GreenhouseRequest | undefined) ?? null;
  const [chosen, setPlanet] = useState<Planet | null>(null);
  const planet = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="greenhouse"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.greenhouse.at.board")}</p>
          <p>{t("experiments.greenhouse.at.air")}</p>
          <p>{t("experiments.greenhouse.at.co2")}</p>
        </>
      }
      whatHappens={<GreenhouseModel />}
      computed={<GreenhouseComputed />}
      sweetSpot={<GreenhouseTrick planet={planet} />}
    >
      {defaults.isPending || !planet ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GreenhousePlay planet={planet} onPlanet={setPlanet} />
      )}
    </ExhibitFrame>
  );
}

/** The page's earth warming from bare to its balance, again and again, for the overview. */
export function GreenhousePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.greenhouse as GreenhouseRequest | undefined;
  return start ? <GreenhousePlay planet={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the ground now, against its balance. */
function statusOf(s: Say, planet: Planet, path: Course, year: number, locale: string) {
  const now = nowOf(path, year);
  const c = (k: number) => formatNumber(k - KELVIN, 1, locale);
  if (settled(planet, now)) return s("balance", { t: c(now) });
  const o = { t: c(now), target: c(path.target_k), year: formatNumber(year, 1, locale) };
  if (year <= 0) return s("ready", o);
  return s(path.target_k > now ? "warming" : "cooling", o);
}

/** The sun, the albedo, the air and the CO₂, what is seen and the figures, in the column beside the views. */
function GreenhouseControls({
  planet,
  onPlanet,
  path,
  year,
}: {
  planet: Planet;
  onPlanet: (next: Planet) => void;
  path: Course;
  year: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.greenhouse.play.${key}`);
  const f = figures(planet);
  const c = (k: number) => k - KELVIN;
  return (
    <>
      <SliderField
        label={p("sun")}
        unit="W/m²"
        value={planet.solar_w_m2}
        min={SUN.lowest}
        max={SUN.highest}
        step={1}
        digits={0}
        marks={[YOUNG_SUN_W_M2, SOLAR_W_M2]}
        hint={p("sun_hint")}
        onChange={(v) => onPlanet({ ...planet, solar_w_m2: clamp(v, SUN.lowest, SUN.highest) })}
      />
      <SliderField
        label={p("albedo")}
        unit=""
        value={planet.albedo}
        min={REFLECTED.lowest}
        max={REFLECTED.highest}
        step={0.01}
        digits={2}
        marks={[ALBEDO]}
        hint={p("albedo_hint")}
        onChange={(v) => onPlanet({ ...planet, albedo: clamp(v, REFLECTED.lowest, REFLECTED.highest) })}
      />
      <SliderField
        label={p("absorbed")}
        unit=""
        value={planet.absorbed}
        min={SHARE.lowest}
        max={SHARE.highest}
        step={0.01}
        digits={2}
        marks={[ABSORBED]}
        hint={p("absorbed_hint")}
        onChange={(v) => onPlanet({ ...planet, absorbed: clamp(v, SHARE.lowest, SHARE.highest) })}
      />
      <SliderField
        label={p("co2")}
        unit="ppm"
        value={planet.co2_ppm}
        min={CO2.lowest}
        max={CO2.highest}
        step={2}
        digits={0}
        marks={[CO2_REF_PPM, 2 * CO2_REF_PPM]}
        hint={p("co2_hint")}
        onChange={(v) => onPlanet({ ...planet, co2_ppm: clamp(v, CO2.lowest, CO2.highest) })}
      />
      <StatusLine room={ROOM}>
        {statusOf((key, o) => t(`experiments.greenhouse.play.status.${key}`, o), planet, path, year, locale)}
      </StatusLine>
      {capped(planet) && <p className="text-sm text-muted">{p("capped")}</p>}
      <Figures
        tiles={[
          { key: "absorbed", label: p("absorbed_tile"), value: f.absorbed_w_m2, digits: 1, unit: "W/m²" },
          { key: "bare", label: p("bare_tile"), value: c(f.bare_k), digits: 1, unit: "°C" },
          { key: "surface", label: p("surface_tile"), value: c(f.surface_k), digits: 1, unit: "°C" },
          { key: "greenhouse", label: p("greenhouse_tile"), value: f.greenhouse_k, digits: 1, unit: "K" },
          { key: "share", label: p("share_tile"), value: f.emissivity, digits: 3 },
          { key: "forcing", label: p("forcing_tile"), value: f.forcing_w_m2, digits: 2, unit: "W/m²" },
          { key: "warming", label: p("warming_tile"), value: f.warming_k, digits: 2, unit: "K" },
          { key: "tau", label: p("tau_tile"), value: f.time_constant_y, digits: 1, unit: p("years") },
        ]}
      />
    </>
  );
}

function GreenhousePlay({
  planet,
  onPlanet,
  preview = false,
  paused = false,
}: { planet: Planet; onPlanet?: (next: Planet) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The ground starts bare, as if the air had just begun to absorb.
  const [run, setRun] = useState(() => ({ startK: bareK(planet), year: 0 }));
  const [speed, setSpeed] = useState<Speed>(2);
  const path = useMemo(() => course(planet, run.startK), [planet, run.startK]);
  const span = path.year[path.year.length - 1];

  useFrameLoop(running, (dt) => {
    if (preview) {
      setRun((r) => ({ ...r, year: (r.year + dt * PREVIEW_RATE) % span }));
      return;
    }
    // The clock stops at the end of the course.
    const next = run.year + dt * speed;
    setRun({ ...run, year: Math.min(next, span) });
    if (next >= span) setRunning(false);
  });

  // A check case's "Set it up": its earth, the ground in its balance at 278 ppm, the clock running.
  useCheckSetting("greenhouse", (setting) => {
    if (preview || !onPlanet) return false;
    const next = setupFrom(planet, setting);
    onPlanet(next);
    setRun({ startK: surfaceK({ ...next, co2_ppm: CO2_REF_PPM, vapour: false }), year: 0 });
    setRunning(true);
    return true;
  });

  const scene = <SceneView planet={planet} course={path} year={run.year} />;
  if (preview || !onPlanet) return scene;

  const p = (key: string) => t(`experiments.greenhouse.play.${key}`);
  /** A new earth: the ground goes on from where it is now. */
  const change = (next: Planet) => {
    const now = clamp(nowOf(path, run.year), START_RANGE[0], START_RANGE[1]);
    setRun({ startK: now, year: 0 });
    onPlanet(next);
    if (!settled(next, now)) setRunning(true);
  };
  /** Run the course again from its start where it is over. */
  const go = (on: boolean) => {
    if (on && run.year >= span) setRun({ ...run, year: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={run.year > 0} />
          <RestartButton onClick={() => setRun({ ...run, year: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("vapour")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={planet.vapour ? "on" : "off"}
            onChange={(v: string) => change({ ...planet, vapour: v === "on" })}
            options={[
              { value: "off", label: p("vapour_off") },
              { value: "on", label: p("vapour_on") },
            ]}
          />
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.greenhouse.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GreenhouseControls planet={planet} onPlanet={change} path={path} year={run.year} />
        </div>
      </div>
    </WidgetCard>
  );
}
