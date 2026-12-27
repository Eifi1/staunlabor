import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EarthbulgeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/earthbulge";
import { EarthbulgeComputed, EarthbulgeModel, EarthbulgeTrick } from "./earthbulge-sections";
import { BallView, TurnsChart } from "./earthbulge-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { coreFor, DAY_H, DENSITY, figures, PLANETS, type Ball, type BulgeFigures } from "./simulate/earthbulge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Planet = keyof typeof PLANETS;
const PLANET_KEYS = Object.keys(PLANETS) as Planet[];

/** How many times the flattening is drawn, and the flattest ball drawn so: beyond, the picture is true to scale. */
const MAGNIFIED = 20;
const MAGNIFIED_TO = 0.02;
/** How near the model's flattening is to the measured one to be called the same, as a share. */
const SAME = 0.005;
/** The clock: so many hours pass in a second. */
const HOURS_A_SECOND = 1;
/** The preview: from one turn a day to nine and back, seconds a round, begun when the ball is already flat. */
const PREVIEW = { fewest: 1, most: 9, round: 10, from: 3.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** `planet` as it turns, so much of its mass in the middle. */
function planetBall(planet: Planet, core: number): Ball {
  const { radius_km, density, day_h } = PLANETS[planet];
  return { radius_km, density, core, day_h };
}

/** The planet whose size this ball has. */
const planetOf = (ball: Ball): Planet =>
  PLANET_KEYS.find((key) => PLANETS[key].radius_km === ball.radius_km) ?? PLANET_KEYS[0];

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.earthbulge.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The Earth is not round (`experiments.earthbulge`): a spinning ball of fluid whose day, density and share of mass in
 * the middle the reader sets, from the browser port (`simulate/earthbulge.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function EarthbulgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.earthbulge as EarthbulgeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="earthbulge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.earthbulge.at.hoop")}</p>
          <p>{t("experiments.earthbulge.at.earth")}</p>
        </>
      }
      whatHappens={<EarthbulgeModel />}
      computed={<EarthbulgeComputed />}
      sweetSpot={<EarthbulgeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EarthbulgePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ball turning faster and faster and slower again, for the overview. */
export function EarthbulgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.earthbulge as EarthbulgeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The day in the preview at `clock` seconds. */
function previewDay(clock: number): number {
  const swing = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.round)) / 2;
  return 24 / (PREVIEW.fewest + (PREVIEW.most - PREVIEW.fewest) * swing);
}

function PreviewPlay({ start, paused = false }: { start: Ball } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [{ clock, turned }, setMoment] = useState<{ clock: number; turned: number }>({
    clock: PREVIEW.from,
    turned: 0,
  });
  useFrameLoop(running, (dt) =>
    setMoment((was) => ({
      clock: was.clock + dt,
      turned: (was.turned + (360 * dt * HOURS_A_SECOND) / previewDay(was.clock)) % 360,
    })),
  );
  const ball = { ...start, day_h: previewDay(clock) };
  return <BallView ball={ball} shown={figures(ball)} turned={turned} magnified={1} />;
}

/** What the reader is told: how the model's planet compares with the measured one, or how far the belly sticks out. */
function useStatus(ball: Ball, shown: BulgeFigures): string {
  const { p, n } = useWords();
  if (!shown.holds) return p("status.gone", { day: n(shown.limit_day_h, 2) });
  const key = planetOf(ball);
  const { density, day_h, flattening } = PLANETS[key];
  if (ball.density === density && ball.day_h === day_h) {
    const off = shown.flattening / flattening - 1;
    const verdict = Math.abs(off) < SAME ? "same" : off > 0 ? "flatter" : "rounder";
    const inverse = (flat: number) => n(1 / flat, flat < 0.01 ? 0 : 1);
    return p(`status.${verdict}`, { model: inverse(shown.flattening), measured: inverse(flattening) });
  }
  const bulge = p("status.bulge", { km: n(shown.bulge_km, 0), percent: n(100 * shown.flattening, 1) });
  return shown.stretches ? `${bulge} ${p("status.stretches")}` : bulge;
}

/** The length of the day, the share in the middle and the density. */
function EarthbulgeSliders({ ball, onChange }: { ball: Ball; onChange: (change: Partial<Ball>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("day")}
        unit="h"
        value={ball.day_h}
        min={DAY_H[0]}
        max={DAY_H[1]}
        step={0.1}
        digits={2}
        log
        hint={p("day_hint")}
        onChange={(v) => onChange({ day_h: clamp(v, DAY_H) })}
      />
      <SliderField
        label={p("core")}
        unit="%"
        value={100 * ball.core}
        min={0}
        max={100}
        step={1}
        digits={1}
        hint={p("core_hint")}
        onChange={(v) => onChange({ core: clamp(v / 100, [0, 1]) })}
      />
      <SliderField
        label={p("density")}
        readoutClassName="w-36"
        unit="kg/m³"
        value={ball.density}
        min={DENSITY[0]}
        max={DENSITY[1]}
        step={10}
        digits={0}
        hint={p("density_hint")}
        onChange={(v) => onChange({ density: clamp(v, DENSITY) })}
      />
    </>
  );
}

function EarthbulgeTiles({ shown }: { shown: BulgeFigures }) {
  const { p, n } = useWords();
  const flat = shown.flattening;
  return (
    <Figures
      tiles={[
        { key: "bulge", label: p("bulge_tile"), value: shown.bulge_km, digits: 1, unit: "km" },
        {
          key: "flattening",
          label: p("flattening_tile"),
          value: 100 * flat,
          digits: 2,
          unit: "%",
          note: `1/${n(1 / flat, flat < 0.01 ? 0 : 1)}`,
        },
        { key: "lighter", label: p("lighter_tile"), value: 100 * shown.lighter, digits: 2, unit: "%" },
        { key: "speed", label: p("speed_tile"), value: shown.speed_m_s, digits: 0, unit: "m/s" },
        { key: "limit", label: p("limit_tile"), value: shown.limit_day_h, digits: 2, unit: "h" },
      ]}
    />
  );
}

/** Which planet, the button that puts as much into its middle as the measurement asks for, and the drawing's scale. */
function EarthbulgeChoices({
  ball,
  onBall,
  large,
  onLarge,
}: {
  ball: Ball;
  onBall: (next: Ball) => void;
  /** Whether the flattening is drawn larger; `null` where it cannot be. */
  large: boolean | null;
  onLarge: (large: boolean) => void;
}) {
  const { p } = useWords();
  const planet = planetOf(ball);
  const fit = () => {
    const as = planetBall(planet, 0);
    onBall({ ...as, core: coreFor(as, PLANETS[planet].flattening) });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("planet")}
        labelPlacement="above"
        size="sm"
        value={planet}
        onChange={(v: Planet) => onBall(planetBall(v, 0))}
        options={PLANET_KEYS.map((key) => ({ value: key, label: p(`planets.${key}`) }))}
      />
      <ToggleGroup
        label={p("scale")}
        labelPlacement="above"
        size="sm"
        disabled={large === null}
        value={large ? "large" : "true"}
        onChange={(v: string) => onLarge(v === "large")}
        options={[
          { value: "true", label: "1×" },
          { value: "large", label: `${MAGNIFIED}×` },
        ]}
      />
      <Button variant="secondary" size="sm" onClick={fit}>
        {p("fit")}
      </Button>
    </div>
  );
}

function EarthbulgePlay({ start }: { start: Ball }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [ball, setBall] = useState<Ball>(start);
  const [turned, setTurned] = useState(0);
  const [large, setLarge] = useState(true);
  const shown = figures(ball);
  const status = useStatus(ball, shown);
  const magnifies = shown.flattening <= MAGNIFIED_TO;
  // Where no shape holds, the last one is drawn, turning as fast as it does.
  const day = shown.holds ? ball.day_h : shown.limit_day_h;

  useFrameLoop(running, (dt) => setTurned((was) => (was + (360 * dt * HOURS_A_SECOND) / day) % 360));

  // A check case's "Set it up": its size, density, share in the middle and day.
  useCheckSetting("earthbulge", (setting) => {
    setBall({
      radius_km: settingNumber(setting, "radius_km", ball.radius_km),
      density: settingNumber(setting, "density", ball.density),
      core: settingNumber(setting, "core", ball.core),
      day_h: settingNumber(setting, "day_h", ball.day_h),
    });
    return true;
  });

  const restart = () => {
    setBall(start);
    setTurned(0);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={turned > 0} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <EarthbulgeChoices ball={ball} onBall={setBall} large={magnifies ? large : null} onLarge={setLarge} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BallView ball={ball} shown={shown} turned={turned} magnified={large && magnifies ? MAGNIFIED : 1} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TurnsChart ball={ball} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.earthbulge.chart.turns_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EarthbulgeSliders ball={ball} onChange={(change) => setBall((was) => ({ ...was, ...change }))} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <EarthbulgeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
