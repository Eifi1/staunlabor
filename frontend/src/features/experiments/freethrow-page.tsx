import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FreethrowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/freethrow";
import { ExhibitFrame } from "./exhibit-frame";
import { FreethrowComputed, FreethrowModel, FreethrowTrick } from "./freethrow-sections";
import { flightS, RingView, SceneView, WindowChart } from "./freethrow-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  basket,
  bestAim,
  bestAt,
  chance,
  figures,
  throws,
  type Aim,
  type Best,
  type Hand,
  type Place,
  type Throw,
  type ThrowFigures,
} from "./simulate/freethrow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: from where, how, and with how steady a hand. */
interface Setup {
  place: Place;
  aim: Aim;
  hand: Hand;
}

/** The sliders' ends. */
const ANGLE = [30, 80] as const;
const SPEED = [4, 14] as const;
const HEIGHT = [1.2, 2.6] as const;
const DISTANCE = [1.5, 8] as const;
const ERRORS = [0.1, 5] as const;
/** The buttons' distances, m: the free throw's line, and FIBA's three-point line. */
const FREE_THROW_M = 4.2;
const THREE_M = 6.75;
/** How many throws one press of "100 throws" makes. */
const SERIES = 100;
/** The flight is shown at half its pace. */
const SLOW = 2;
/** The preview: how long the ball rests in the net before the next throw, s of the page's clock. */
const PREVIEW_REST_S = 1.2;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** An aim as the sliders show it: a tenth of a degree, a hundredth of a metre a second. */
const rounded = ({ angle_deg, speed_m_s }: Aim): Aim => ({
  angle_deg: clamp(Math.round(10 * angle_deg) / 10, ANGLE),
  speed_m_s: clamp(Math.round(100 * speed_m_s) / 100, SPEED),
});

function startOf(start: FreethrowRequest): Setup {
  const { height_m, distance_m, angle_deg, speed_m_s, angle_error_deg, speed_error_pct } = start;
  return {
    place: { height_m, distance_m },
    aim: { angle_deg, speed_m_s },
    hand: { angle_error_deg, speed_error_pct },
  };
}

/**
 * The high throw into the basket (`experiments.freethrow`): the reader throws at an angle and a speed of his own, once as meant or a hundred
 * times with a hand that errs, from the browser port (`simulate/freethrow.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function FreethrowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.freethrow as FreethrowRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="freethrow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.freethrow.at.ring")}</p>
          <p>{t("experiments.freethrow.at.page")}</p>
        </>
      }
      whatHappens={<FreethrowModel />}
      computed={<FreethrowComputed />}
      sweetSpot={<FreethrowTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FreethrowPlay start={startOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The best throw, again and again, among a hundred of the same hand's, for the overview. */
export function FreethrowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.freethrow as FreethrowRequest | undefined;
  if (!start) return <PreviewPending />;
  const setup = startOf(start);
  return (
    <FreethrowPlay
      start={{ ...setup, aim: rounded(bestAim(basket(setup.place), setup.hand)) }}
      preview
      paused={paused}
    />
  );
}

/** What the reader is told: where the ball goes, thrown exactly as meant, and how many of a hundred go in with this hand. */
function useStatus(shown: ThrowFigures, share: number, series: readonly Throw[] | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.freethrow.play.status.${key}`, values);
  const mean = formatNumber(100 * share, 0, locale);
  const second = series
    ? say("series", { hits: formatNumber(series.filter((thrown) => thrown.scores).length, 0, locale), mean })
    : say("chance", { mean });
  return `${say(shown.outcome)} ${second}`;
}

function FreethrowSliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const { place, aim, hand } = setup;
  const field = (
    key: string,
    unit: string,
    [min, max]: readonly [number, number],
    [step, digits]: readonly [number, number],
    value: number,
    put: (v: number) => Partial<Setup>,
  ) => ({
    label: t(`experiments.freethrow.play.${key}`),
    hint: t(`experiments.freethrow.play.${key}_hint`),
    unit,
    min,
    max,
    step,
    digits,
    value,
    onChange: (v: number) => onChange({ ...setup, ...put(clamp(v, [min, max])) }),
  });
  return (
    <>
      <SliderField
        {...field("angle", "°", ANGLE, [0.5, 1], aim.angle_deg, (v) => ({ aim: { ...aim, angle_deg: v } }))}
      />
      <SliderField
        {...field("speed", "m/s", SPEED, [0.01, 2], aim.speed_m_s, (v) => ({ aim: { ...aim, speed_m_s: v } }))}
      />
      <SliderField
        {...field("height", "m", HEIGHT, [0.05, 2], place.height_m, (v) => ({ place: { ...place, height_m: v } }))}
      />
      <SliderField
        {...field("distance", "m", DISTANCE, [0.05, 2], place.distance_m, (v) => ({
          place: { ...place, distance_m: v },
        }))}
      />
      <SliderField
        {...field("angle_error", "°", ERRORS, [0.1, 1], hand.angle_error_deg, (v) => ({
          hand: { ...hand, angle_error_deg: v },
        }))}
      />
      <SliderField
        {...field("speed_error", "%", ERRORS, [0.1, 1], hand.speed_error_pct, (v) => ({
          hand: { ...hand, speed_error_pct: v },
        }))}
      />
    </>
  );
}

function FreethrowTiles({ shown, share, best }: { shown: ThrowFigures; share: number; best: Best }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freethrow.play.${key}`);
  const none = shown.slow_m_s === null ? p("no_speed") : undefined;
  return (
    <Figures
      tiles={[
        { key: "chance", label: p("chance_tile"), value: 100 * share, digits: 1, unit: "%" },
        { key: "best", label: p("best_tile"), value: best.angle_deg, digits: 1, unit: "°" },
        { key: "best_chance", label: p("best_chance_tile"), value: 100 * best.chance, digits: 1, unit: "%" },
        { key: "slow", label: p("slow_tile"), value: shown.slow_m_s, digits: 2, unit: "m/s", note: none },
        { key: "fast", label: p("fast_tile"), value: shown.fast_m_s, digits: 2, unit: "m/s", note: none },
        { key: "flattest", label: p("flattest_tile"), value: shown.flattest_deg, digits: 1, unit: "°" },
        { key: "slowest", label: p("slowest_tile"), value: shown.slowest_deg, digits: 1, unit: "°" },
      ]}
    />
  );
}

/** What stands above the views: the speed that suits the angle, and two distances with it. */
function FreethrowChoices({ setup, fits, onChange }: { setup: Setup; fits: boolean; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.freethrow.play.${key}`);
  /** The best throw from `distance`: another distance asks for another one. */
  const from = (distance_m: number) => {
    const place = { ...setup.place, distance_m };
    onChange({ ...setup, place, aim: rounded(bestAim(basket(place), setup.hand)) });
  };
  const fit = () => onChange({ ...setup, aim: rounded(bestAt(basket(setup.place), setup.aim.angle_deg, setup.hand)) });
  return (
    <div className={`${SIDE.top} flex flex-wrap items-end gap-2`}>
      <Button size="sm" variant="secondary" disabled={!fits} onClick={fit}>
        {p("fit")}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => from(FREE_THROW_M)}>
        {p("free_throw")}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => from(THREE_M)}>
        {p("three")}
      </Button>
    </div>
  );
}

function FreethrowPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  /** How many series were thrown: each is another draw, and the first is the same for everyone. */
  const [drawn, setDrawn] = useState(preview ? 1 : 0);
  const [series, setSeries] = useState<Throw[] | null>(() =>
    preview ? throws(start.place, start.aim, start.hand, SERIES, 1) : null,
  );
  const { place, aim, hand } = setup;
  const b = useMemo(() => basket(place), [place]);
  const best = useMemo(() => bestAim(b, hand), [b, hand]);
  const shown = figures(place, aim);
  const share = chance(b, aim, hand);
  const end = flightS(place, aim, shown);
  const status = useStatus(shown, share, series);

  useFrameLoop(running, (dt) => {
    const next = seconds + dt / SLOW;
    if (preview) setSeconds(next > end + PREVIEW_REST_S ? 0 : next);
    else {
      setSeconds(Math.min(next, end));
      if (next >= end) setRunning(false);
    }
  });

  /** Another throw: the ball back in the hand, the hundred forgotten. */
  const change = (next: Setup) => {
    setRunning(false);
    setSeconds(0);
    setSeries(null);
    setSetup(next);
  };
  /** One throw exactly as meant; for a reader who asked for reduced motion, straight to its end. */
  const throwOnce = () => {
    const moves = startsRunning();
    setSeconds(moves ? 0 : end);
    setRunning(moves);
  };
  const throwMany = () => {
    setSeries(throws(place, aim, hand, SERIES, drawn + 1));
    setDrawn(drawn + 1);
  };

  // A check case's "Set it up".
  useCheckSetting("freethrow", (setting) => {
    if (preview) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    change({
      place: { height_m: n("height_m", place.height_m), distance_m: n("distance_m", place.distance_m) },
      aim: { angle_deg: n("angle_deg", aim.angle_deg), speed_m_s: n("speed_m_s", aim.speed_m_s) },
      hand: {
        angle_error_deg: n("angle_error_deg", hand.angle_error_deg),
        speed_error_pct: n("speed_error_pct", hand.speed_error_pct),
      },
    });
    return true;
  });

  const scene = <SceneView place={place} aim={aim} shown={shown} seconds={seconds} series={series} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.freethrow.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={throwOnce}>
            {p("throw")}
          </Button>
          <Button size="sm" variant="secondary" onClick={throwMany}>
            {p("hundred")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => change({ ...setup, aim: rounded(best) })}>
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <FreethrowChoices setup={setup} fits={shown.slow_m_s !== null} onChange={change} />
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RingView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.freethrow.look.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WindowChart b={b} aim={aim} series={series} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.freethrow.chart.window_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FreethrowSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FreethrowTiles shown={shown} share={share} best={best} />
        </div>
      </div>
    </WidgetCard>
  );
}
