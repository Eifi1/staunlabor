import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeatshieldRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heatshield";
import { ExhibitFrame } from "./exhibit-frame";
import { HeatshieldComputed, HeatshieldModel, HeatshieldTrick } from "./heatshield-sections";
import { EntryView, FlightChart, NOSES, celsius } from "./heatshield-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOUNDS,
  CREW_G,
  TUNGSTEN_K,
  figures,
  fly,
  hasCone,
  type Body,
  type HeatshieldFigures,
} from "./simulate/heatshield";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Every flight is shown in this time, s, however long it lasts. */
const SHOW_S = 16;
/** From this speed on, km/s, the hot air's own glow counts, which the model leaves out. */
const GLOW_KM_S = 9;

/** The buttons' ways home: from an orbit, and from the Moon too flat and too steep. */
const WAYS = [
  ["orbit", { speed_km_s: 7.8, path_deg: 1.5 }],
  ["flat", { speed_km_s: 11, path_deg: 5.5 }],
  ["steep", { speed_km_s: 11, path_deg: 8 }],
] as const;

/** The sliders: which setting, its unit, how many of the unit one of it is, its step and its digits. */
const SLIDERS = [
  { of: "nose_share", unit: "%", per: 100, step: 1, digits: 1, log: true },
  { of: "path_deg", unit: "°", per: 1, step: 0.1, digits: 1, log: true },
  { of: "speed_km_s", unit: "km/s", per: 1, step: 0.1, digits: 1, log: false },
  { of: "cone_deg", unit: "°", per: 1, step: 1, digits: 0, log: false },
  { of: "diameter_m", unit: "m", per: 1, step: 0.1, digits: 2, log: false },
  { of: "mass_kg", unit: "kg", per: 1, step: 10, digits: 0, log: true },
] as const;

/**
 * Blunt flies cooler (`experiments.heatshield`): a capsule falls out of space into the air, and its nose decides how
 * hot its front gets, from the browser port (`simulate/heatshield.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function HeatshieldPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.heatshield as HeatshieldRequest | undefined) ?? null;
  const [chosen, setBody] = useState<Body | null>(null);
  const body = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="heatshield"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heatshield.at.capsule")}</p>
          <p>{t("experiments.heatshield.at.you")}</p>
        </>
      }
      whatHappens={<HeatshieldModel />}
      computed={<HeatshieldComputed />}
      sweetSpot={<HeatshieldTrick start={start} />}
    >
      {defaults.isPending || !body ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeatshieldPlay body={body} onBody={setBody} />
      )}
    </ExhibitFrame>
  );
}

/** The page's capsule at its hottest moment, then its flight again and again, for the overview. */
export function HeatshieldPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heatshield as HeatshieldRequest | undefined;
  return start ? <HeatshieldPlay body={start} preview paused={paused} /> : <PreviewPending />;
}

/** The body the reader sets: its nose, its path, its speed, and what else it is. */
function BodyControls({ body, onBody }: { body: Body; onBody: (next: Partial<Body>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heatshield.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ of, unit, per, step, digits, log }) => {
        const [low, high] = BOUNDS[of];
        return (
          <SliderField
            key={of}
            label={p(of)}
            unit={unit}
            value={body[of] * per}
            min={low * per}
            max={high * per}
            step={step}
            digits={digits}
            log={log}
            hint={p(`${of}_hint`)}
            disabled={of === "cone_deg" && !hasCone(body)}
            onChange={(v) => onBody({ [of]: Math.min(high, Math.max(low, v / per)) })}
          />
        );
      })}
    </>
  );
}

/** How hot, how it ends and how hard it brakes, in words, and the numbers of this flight. */
function FlightReadout({ body, shown }: { body: Body; shown: HeatshieldFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.heatshield.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const heat = shown.peak_w_m2 / 1e6;
  const wall = n(celsius(shown.wall_k), 0);
  const ends: Record<string, string> = {
    slow: { km: n(shown.end_m / 1000, 0) },
    ground: { v: n(shown.end_m_s, 0) },
    out: { v: n(shown.end_m_s / 1000, 1) },
  }[shown.ending];
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(shown.wall_k > TUNGSTEN_K ? "status.melts" : "status.holds", { wall })} {p(`status.${shown.ending}`, ends)}{" "}
        {p(shown.most_g > CREW_G ? "status.hard" : "status.gentle", { g: n(shown.most_g, 1) })}
      </p>
      {body.speed_km_s >= GLOW_KM_S && <p className="text-sm">{p("glow")}</p>}
      <Figures
        tiles={[
          { key: "peak", label: p("peak"), value: heat, digits: heat < 10 ? 2 : 0, unit: "MW/m²" },
          { key: "wall", label: p("wall"), value: celsius(shown.wall_k), digits: 0, unit: "°C" },
          { key: "peak_at", label: p("peak_at"), value: shown.peak_m / 1000, digits: 0, unit: "km" },
          { key: "most_g", label: p("most_g"), value: shown.most_g, digits: 1, unit: "g" },
          { key: "heat", label: p("heat"), value: shown.heat_j_m2 / 1e6, digits: 0, unit: "MJ/m²" },
          { key: "nose", label: p("nose"), value: shown.nose_m, digits: 2, unit: "m" },
          { key: "shock", label: p("shock"), value: shown.shock_m * 100, digits: 1, unit: "cm" },
          { key: "drag", label: p("drag"), value: shown.drag, digits: 2 },
          { key: "load", label: p("load"), value: shown.load_kg_m2, digits: 0, unit: "kg/m²" },
          { key: "energy", label: p("energy"), value: shown.energy_j_kg / 1e6, digits: 1, unit: "MJ/kg" },
          { key: "lasts", label: p("lasts"), value: shown.lasts_s, digits: 0, unit: "s" },
        ]}
      />
    </>
  );
}

/** The buttons above the views: three noses on the body that is set, and three ways home. */
function Choices({ onBody }: { onBody: (next: Partial<Body>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heatshield.play.${key}`);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={p("noses")}>
        {NOSES.map(([key, nose_share]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onBody({ nose_share })}>
            {p(key)}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={p("ways")}>
        {WAYS.map(([key, way]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onBody(way)}>
            {p(key)}
          </Button>
        ))}
      </div>
    </>
  );
}

function HeatshieldPlay({
  body,
  onBody,
  preview = false,
  paused = false,
}: { body: Body; onBody?: (next: Body) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const { flight, shown } = useMemo(() => {
    const flown = fly(body);
    return { flight: flown, shown: figures(body, flown) };
  }, [body]);
  /** Seconds of the flight; `null` is its hottest moment, as the page opens. */
  const [clock, setClock] = useState<number | null>(null);
  const time = Math.min(clock ?? shown.peak_s, shown.lasts_s);
  const over = time >= shown.lasts_s;

  useFrameLoop(running, (dt) => {
    const next = time + (dt * shown.lasts_s) / SHOW_S;
    if (next < shown.lasts_s) setClock(next);
    else if (preview) setClock(0);
    else {
      setClock(shown.lasts_s);
      setRunning(false);
    }
  });

  /** Another body or another path: its hottest moment at once. */
  const show = (next: Body) => {
    setRunning(false);
    setClock(null);
    onBody?.(next);
  };

  // A check case's "Set it up": its body and its path.
  useCheckSetting("heatshield", (setting) => {
    if (preview || !onBody) return false;
    const n = (key: keyof Body) => settingNumber(setting, key, body[key]);
    show({
      nose_share: n("nose_share"),
      cone_deg: n("cone_deg"),
      diameter_m: n("diameter_m"),
      mass_kg: n("mass_kg"),
      speed_km_s: n("speed_km_s"),
      path_deg: n("path_deg"),
    });
    return true;
  });

  const scene = <EntryView body={body} flight={flight} time={time} />;
  if (preview || !onBody) return scene;

  const p = (key: string) => t(`experiments.heatshield.play.${key}`);
  const change = (next: Partial<Body>) => show({ ...body, ...next });
  /** From the edge of space where the page stands at the hottest moment or at the end. */
  const run = (on: boolean) => {
    if (on && (clock === null || over)) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock > 0 && !over} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <Choices onBody={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FlightChart flight={flight} shown={shown} time={time} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heatshield.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlightReadout body={body} shown={shown} />
          <BodyControls body={body} onBody={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
