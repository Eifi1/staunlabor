import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ALTITUDE, EggBuild, EggComputed, EggModel, EggTrick, WISH_HUES } from "./egg-sections";
import { EggView, minutes } from "./egg-views";
import { CHECKS } from "./checks/egg";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FRIDGE_C,
  PLACES,
  ROOM_C,
  SIZES,
  SOFT_C,
  WISHES,
  YOLK_EDGE,
  YOLK_SET_C,
  cooking,
  radiusM,
  temperatureC,
  wishS,
  type Cooking,
  type Egg,
  type Place,
  type Wish,
} from "./simulate/egg";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock against real time: half a minute, a minute and two a second. */
const SPEEDS = [30, 60, 120] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, two minutes a second, and how long it holds the hard
 *  egg before the next goes in, s. */
const PREVIEW_SPEED = 120;
const PREVIEW_HOLD_S = 1.5;
/** A clock this short reads as naught: the series needs a few milliseconds. */
const SHORTEST_S = 0.01;
/** The chart's rows across the cooking. */
const ROWS = 240;

const STARTS = [
  ["fridge", FRIDGE_C],
  ["room", ROOM_C],
] as const;

const placeOf = (egg: Egg): Place | null => PLACES.find(([, h]) => h === egg.altitude_m)?.[0] ?? null;
const isWish = (name: unknown): name is Wish => WISHES.some(([w]) => w === name);

/** The egg a check case's setting asks for, the rest as `egg`. */
function eggOf(egg: Egg, setting: CheckSetting): Egg {
  return {
    mass_g: settingNumber(setting, "mass_g", egg.mass_g),
    start_c: settingNumber(setting, "start_c", egg.start_c),
    altitude_m: settingNumber(setting, "altitude_m", egg.altitude_m),
  };
}

/**
 * The breakfast egg (`experiments.egg`): an egg in boiling water, cut in half
 * as the clock runs, from the browser port (`simulate/egg.ts`, held to the
 * engine by `simulate.test.ts`). No route: the egg comes with the defaults.
 */
export function EggPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.egg;
  const [built, setBuilt] = useState<Egg | null>(null);
  const egg = built ?? data ?? null;
  const [wish, setWish] = useState<Wish>("soft");
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="egg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.egg.at.kitchen")}</p>
          <p>{t("experiments.egg.at.question")}</p>
        </>
      }
      whatHappens={<EggModel />}
      computed={<EggComputed />}
      sweetSpot={egg ? <EggTrick egg={egg} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !egg ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <EggPlay egg={egg} onEgg={setBuilt} wish={wish} onWish={setWish} held={held} />
          <EggBuild egg={egg} onEgg={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's egg boiled hard at two minutes a second, the next one in after each. */
export function EggPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.egg;
  return data ? <EggPlay egg={data} wish="hard" preview paused={paused} /> : <PreviewPending />;
}

/** The clock: runs until the egg is as wished, then stops (the preview holds
 *  and puts the next egg in). */
function useEggClock(doneS: number, preview: boolean, paused: boolean, held?: Held) {
  const sim = useRef({ clock: 0, held: 0 });
  const [clockHere, setClock] = useState(0);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(60);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const restart = () => {
    sim.current = { clock: 0, held: 0 };
    setClock(0);
  };
  const holdAt = (at: number) => {
    sim.current = { clock: at, held: 0 };
    setClock(at);
    setRunning(false);
  };
  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (s.clock >= doneS) {
      if (!preview) {
        setRunning(false);
        return;
      }
      s.held += dt;
      if (s.held > PREVIEW_HOLD_S) restart();
      return;
    }
    s.clock = Math.min(doneS, s.clock + dt * speed);
    setClock(s.clock);
    if (s.clock >= doneS) held?.show();
  });
  const clock = Math.min(clockHere, doneS);
  return {
    clock: clock < SHORTEST_S ? 0 : clock,
    running,
    setRunning,
    speed: speedHere,
    setSpeed,
    restart,
    holdAt,
  };
}

function EggPlay({
  egg,
  onEgg,
  wish,
  onWish,
  held,
  preview = false,
  paused = false,
}: {
  egg: Egg;
  onEgg?: (next: Egg) => void;
  wish: Wish;
  onWish?: (next: Wish) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cook = useMemo(() => cooking(egg), [egg]);
  const doneS = useMemo(() => wishS(egg, wish), [egg, wish]);
  const clock = useEggClock(doneS, preview, paused, held);

  // A check case's "Set it up": the egg, the pot, the wish, and the clock at
  // the case's time (naught if it names none), held there.
  useCheckSetting("egg", (setting) => {
    if (preview) return false;
    const next = eggOf(egg, setting);
    onEgg?.(next);
    const nextWish = isWish(setting.wish) ? setting.wish : wish;
    onWish?.(nextWish);
    const done = wishS(next, nextWish);
    const at = Math.min(done, settingNumber(setting, "time_s", 0));
    clock.holdAt(at);
    if (at >= done) held?.show();
    return true;
  });

  const view = <EggView cook={cook} clock={clock.clock} />;
  if (preview) return view;

  const done = clock.clock >= doneS;
  const centre = temperatureC(cook, 0, clock.clock);
  const status =
    clock.clock === 0
      ? t("experiments.egg.play.ready")
      : done
        ? t(`experiments.egg.play.done_${wish}`, {
            time: formatNumber(minutes(doneS), 1, locale),
            centre: formatNumber(centre, 1, locale),
          })
        : t("experiments.egg.play.running", { time: formatNumber(minutes(clock.clock), 1, locale) });
  return (
    <WidgetCard
      title={t("experiments.egg.play.title")}
      hint={t("experiments.egg.play.hint")}
      actions={
        <>
          <RunPauseButton running={clock.running} disabled={done} onRunningChange={clock.setRunning} />
          <RestartButton
            labels={{ restart: t("experiments.egg.play.restart") }}
            onClick={() => {
              clock.restart();
              clock.setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <EggChoices egg={egg} onEgg={onEgg} wish={wish} onWish={onWish} />
          <SpeedToggle
            speeds={SPEEDS}
            value={clock.speed}
            onChange={clock.setSpeed}
            labelOf={(s) => t(`experiments.egg.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.egg.play.caption", {
                mass: formatNumber(egg.mass_g, 0, locale),
                diameter: formatNumber(200 * radiusM(egg.mass_g), 2, locale),
                water: formatNumber(cook.water_c, 1, locale),
              })}
            </figcaption>
          </figure>
          {held && (
            <HeldAnswer held={held}>
              <EggChart cook={cook} doneS={doneS} wish={wish} />
            </HeldAnswer>
          )}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              {
                key: "time",
                label: t("experiments.egg.figures.time"),
                value: minutes(clock.clock),
                digits: 1,
                unit: "min",
              },
              { key: "centre", label: t("experiments.egg.figures.centre"), value: centre, digits: 1, unit: "°C" },
              {
                key: "edge",
                label: t("experiments.egg.figures.edge"),
                value: temperatureC(cook, YOLK_EDGE, clock.clock),
                digits: 1,
                unit: "°C",
              },
              { key: "water", label: t("experiments.egg.figures.water"), value: cook.water_c, digits: 1, unit: "°C" },
              {
                key: "wish",
                label: t(`experiments.egg.figures.wish_${wish}`),
                value: minutes(doneS),
                digits: 1,
                unit: "min",
                held: !held?.shown,
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The egg's size, where it comes from, where the pot stands (a height of
 *  the reader's own below them), and the wish. */
function EggChoices({
  egg,
  onEgg,
  wish,
  onWish,
}: {
  egg: Egg;
  onEgg?: (next: Egg) => void;
  wish: Wish;
  onWish?: (next: Wish) => void;
}) {
  const { t } = useTranslation();
  const [free, setFree] = useState(false);
  const place = placeOf(egg);
  const size = SIZES.find(([, m]) => m === egg.mass_g)?.[0] ?? "";
  const start = STARTS.find(([, c]) => c === egg.start_c)?.[0] ?? "";
  const set = (next: Partial<Egg>) => onEgg?.({ ...egg, ...next });
  return (
    <>
      <ToggleGroup
        label={t("experiments.egg.play.size")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={size}
        onChange={(v: string) => set({ mass_g: SIZES.find(([name]) => name === v)?.[1] ?? egg.mass_g })}
        options={SIZES.map(([name, m]) => ({
          value: name,
          label: t("experiments.egg.play.size_of", { size: name, mass: m }),
        }))}
      />
      <ToggleGroup
        label={t("experiments.egg.play.start")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={start}
        onChange={(v: string) => set({ start_c: STARTS.find(([name]) => name === v)?.[1] ?? egg.start_c })}
        options={STARTS.map(([name]) => ({ value: name, label: t(`experiments.egg.play.starts.${name}`) }))}
      />
      <ToggleGroup
        label={t("experiments.egg.play.place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={free || place === null ? "free" : place}
        onChange={(v: string) => {
          setFree(v === "free");
          const h = PLACES.find(([name]) => name === v)?.[1];
          if (h !== undefined) set({ altitude_m: h });
        }}
        options={[...PLACES.map(([name]) => name), "free"].map((name) => ({
          value: name,
          label: t(`experiments.egg.places.${name}`),
        }))}
      />
      {(free || place === null) && (
        <SliderField
          label={t("experiments.egg.change.altitude")}
          unit="m"
          value={egg.altitude_m}
          min={ALTITUDE.min}
          max={ALTITUDE.max}
          step={10}
          digits={0}
          hint={t("experiments.egg.change.altitude_hint")}
          onChange={(v) => set({ altitude_m: Math.min(ALTITUDE.max, Math.max(ALTITUDE.min, v)) })}
        />
      )}
      <ToggleGroup
        label={t("experiments.egg.play.wish")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={wish}
        onChange={(v: string) => onWish?.(isWish(v) ? v : wish)}
        options={WISHES.map(([name]) => ({ value: name, label: t(`experiments.egg.play.wishes.${name}`) }))}
      />
    </>
  );
}

/** The centre's and the yolk's edge's temperatures from the egg going in to a
 *  little past the wish, the setting temperatures and the water across. */
function EggChart({ cook, doneS, wish }: { cook: Cooking; doneS: number; wish: Wish }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const end = 1.25 * doneS;
    return Array.from({ length: ROWS + 1 }, (_, k) => {
      const s = (k / ROWS) * end;
      const at = s < SHORTEST_S ? 0 : s;
      return {
        t: minutes(s),
        centre: temperatureC(cook, 0, at),
        edge: temperatureC(cook, YOLK_EDGE, at),
      };
    });
  }, [cook, doneS]);
  const series = [
    { key: "centre", label: t("experiments.egg.chart.centre"), color: hue(WISH_HUES.hard) },
    { key: "edge", label: t("experiments.egg.chart.edge"), color: hue(WISH_HUES.soft) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.egg.chart.temperature")} (°C)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.egg.chart.time")} (min)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[
          { key: "soft", axis: "y", value: SOFT_C, label: `${formatNumber(SOFT_C, 0, locale)} °C` },
          { key: "set", axis: "y", value: YOLK_SET_C, label: `${formatNumber(YOLK_SET_C, 0, locale)} °C` },
          { key: "water", axis: "y", value: cook.water_c, label: t("experiments.egg.chart.water") },
          { key: "done", axis: "x", value: minutes(doneS), label: t(`experiments.egg.play.wishes.${wish}`) },
        ]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
