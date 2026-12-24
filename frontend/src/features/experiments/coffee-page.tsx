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
import { CoffeeBuild, CoffeeComputed, CoffeeModel, CoffeeTrick, ROWS, grams } from "./coffee-sections";
import { MugsView, minutes } from "./coffee-views";
import { CHECKS } from "./checks/coffee";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MILKS, blackC, milkC, mugC, type Cups, type Milk } from "./simulate/coffee";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock against real time: ten minutes in a minute, in thirty seconds, in ten. */
const SPEEDS = [10, 20, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, a minute a second, and how long it holds the drinking
 *  moment before pouring again, s. */
const PREVIEW_SPEED = 60;
const PREVIEW_HOLD_S = 1.5;

/** The milk's place a setting names, if it is one of the three. */
function milkOf(setting: CheckSetting): Milk | null {
  const name = setting.milk;
  return typeof name === "string" && (MILKS as readonly string[]).includes(name) ? (name as Milk) : null;
}

/** The mugs a check case's setting asks for, the rest as `cups`. */
function cupsOf(cups: Cups, setting: CheckSetting): Cups {
  return {
    ...cups,
    coffee_kg: settingNumber(setting, "coffee_kg", cups.coffee_kg),
    milk_kg: settingNumber(setting, "milk_kg", cups.milk_kg),
    room_c: settingNumber(setting, "room_c", cups.room_c),
    wait_s: settingNumber(setting, "wait_s", cups.wait_s),
    milk_half_s: settingNumber(setting, "milk_half_s", cups.milk_half_s),
    milk: milkOf(setting) ?? cups.milk,
  };
}

/**
 * Milk now or later? (`experiments.coffee`): two mugs of coffee, the milk in
 * one at once and in the other when the reader says, both read off a
 * thermometer on the page's clock, from the browser port (`simulate/coffee.ts`,
 * held to the engine by `simulate.test.ts`). No route: the mugs come with the
 * defaults.
 */
export function CoffeePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.coffee;
  const [built, setBuilt] = useState<Cups | null>(null);
  const cups = built ?? data ?? null;
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="coffee"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coffee.at.mugs")}</p>
          <p>{t("experiments.coffee.at.question")}</p>
        </>
      }
      whatHappens={<CoffeeModel />}
      computed={<CoffeeComputed />}
      sweetSpot={cups ? <CoffeeTrick cups={cups} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !cups ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <CoffeePlay cups={cups} onCups={setBuilt} held={held} />
          <CoffeeBuild cups={cups} onCups={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The two mugs at a minute a second, the milk into the right one at the end, poured again after each drink. */
export function CoffeePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.coffee;
  return data ? <CoffeePlay cups={data} preview paused={paused} /> : <PreviewPending />;
}

function CoffeePlay({
  cups,
  onCups,
  held,
  preview = false,
  paused = false,
}: {
  cups: Cups;
  onCups?: (next: Cups) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wait = cups.wait_s;
  // When the right mug's milk goes in: `null` for the end, just before drinking,
  // which follows the wait when it is changed.
  const [pourHere, setPour] = useState<number | null>(null);
  const pourS = preview || pourHere === null ? wait : Math.min(pourHere, wait);
  const sim = useRef({ clock: 0, held: 0 });
  const [clockHere, setClock] = useState(0);
  const clock = Math.min(clockHere, wait);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(60);
  const speed = preview ? PREVIEW_SPEED : speedHere;

  const pourAgain = () => {
    sim.current = { clock: 0, held: 0 };
    setClock(0);
  };
  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (s.clock >= wait) {
      // Drinking time: the page stops; the preview pours again.
      if (!preview) {
        setRunning(false);
        return;
      }
      s.held += dt;
      if (s.held > PREVIEW_HOLD_S) pourAgain();
      return;
    }
    s.clock = Math.min(wait, s.clock + dt * speed);
    setClock(s.clock);
    if (s.clock >= wait) held?.show();
  });

  // A check case's "Set it up": the mugs, where the milk waits, when the right
  // mug's milk goes in, and the clock at the case's time, held there.
  useCheckSetting("coffee", (setting) => {
    if (preview) return false;
    const next = cupsOf(cups, setting);
    onCups?.(next);
    const pour = settingNumber(setting, "pour_s", next.wait_s);
    setPour(pour >= next.wait_s ? null : pour);
    const at = Math.min(next.wait_s, settingNumber(setting, "time_s", 0));
    sim.current = { clock: at, held: 0 };
    setClock(at);
    setRunning(false);
    if (at >= next.wait_s) held?.show();
    return true;
  });

  const rows = useMemo(() => {
    const out = Array.from({ length: ROWS + 1 }, (_, k) => {
      const s = (k / ROWS) * wait;
      return { t: minutes(s), left: mugC(cups, 0, s), right: mugC(cups, pourS, s) };
    });
    // The right mug's drop at the pour, drawn straight down.
    const before = { t: minutes(pourS), left: mugC(cups, 0, pourS), right: blackC(cups, pourS) };
    const after = { ...before, right: mugC(cups, pourS, pourS) };
    return [
      ...out.filter((row) => row.t < minutes(pourS)),
      before,
      after,
      ...out.filter((row) => row.t > minutes(pourS)),
    ];
  }, [cups, pourS, wait]);

  const view = <MugsView cups={cups} pourS={pourS} clock={clock} />;
  if (preview) return view;

  const left = mugC(cups, 0, clock);
  const right = mugC(cups, pourS, clock);
  const done = clock >= wait;
  const status =
    clock === 0
      ? t("experiments.coffee.play.ready")
      : done
        ? t("experiments.coffee.play.done", { wait: formatNumber(minutes(wait), 0, locale) })
        : t("experiments.coffee.play.running", { time: formatNumber(minutes(clock), 1, locale) });
  const endLeft = mugC(cups, 0, wait);
  const endRight = mugC(cups, pourS, wait);
  const gap = endLeft - endRight;
  const verdict = t(
    Math.abs(gap) < 0.05
      ? "experiments.coffee.play.verdict_same"
      : gap > 0
        ? "experiments.coffee.play.verdict_now"
        : "experiments.coffee.play.verdict_later",
    {
      wait: formatNumber(minutes(wait), 0, locale),
      left: formatNumber(endLeft, 1, locale),
      right: formatNumber(endRight, 1, locale),
      gap: formatNumber(Math.abs(gap), 1, locale),
    },
  );
  const series = [
    { key: "left", label: t("experiments.coffee.chart.left"), color: hue(0) },
    { key: "right", label: t("experiments.coffee.chart.right"), color: hue(4) },
  ];
  return (
    <WidgetCard
      title={t("experiments.coffee.play.title")}
      hint={t("experiments.coffee.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} disabled={done} onRunningChange={setRunning} />
          <RestartButton
            labels={{ restart: t("experiments.coffee.play.restart") }}
            onClick={() => {
              pourAgain();
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.coffee.play.pour")}
            unit="min"
            value={minutes(pourS)}
            min={0}
            max={minutes(wait)}
            step={0.5}
            digits={1}
            hint={t("experiments.coffee.play.pour_hint")}
            onChange={(v) => {
              const s = Math.min(wait, Math.max(0, v * 60));
              setPour(s >= wait ? null : s);
            }}
          />
          <ToggleGroup
            label={t("experiments.coffee.play.milk")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={cups.milk}
            onChange={(v: string) => onCups?.({ ...cups, milk: v as Milk })}
            options={MILKS.map((m) => ({ value: m, label: t(`experiments.coffee.play.milks.${m}`) }))}
          />
          <SpeedToggle
            speeds={SPEEDS}
            value={speedHere}
            onChange={setSpeed}
            labelOf={(s) =>
              s === 60 ? t("experiments.coffee.play.minute_a_second") : t(`experiments.play.speeds.${s}`)
            }
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.coffee.play.caption", {
                coffee: formatNumber(grams(cups.coffee_kg), 0, locale),
                hot: formatNumber(cups.coffee_c, 0, locale),
                milk: formatNumber(grams(cups.milk_kg), 0, locale),
                fridge: formatNumber(cups.fridge_c, 0, locale),
                room: formatNumber(cups.room_c, 0, locale),
                wait: formatNumber(minutes(wait), 0, locale),
              })}
            </figcaption>
          </figure>
          {held && (
            <HeldAnswer held={held}>
              <SeriesChart
                rows={rows}
                series={series}
                axes={[
                  {
                    id: "y",
                    title: `${t("experiments.coffee.chart.temperature")} (°C)`,
                    format: (v) => formatNumber(v, 0, locale),
                  },
                ]}
                x={{
                  key: "t",
                  title: `${t("experiments.coffee.chart.time")} (min)`,
                  format: (v) => formatNumber(v, 0, locale),
                }}
                references={[
                  {
                    axis: "x",
                    value: minutes(pourS),
                    // The label stands right of its line: a pour near the end
                    // would push it out of the plot on a phone, and the drop is
                    // plain there without it.
                    label: pourS <= 0.75 * wait ? t("experiments.coffee.chart.pour") : undefined,
                  },
                ]}
                animationMs={0}
              />
              <StaticLegend entries={seriesLegendEntries(series)} />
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
                label: t("experiments.coffee.figures.time"),
                value: minutes(clock),
                digits: 1,
                unit: "min",
              },
              { key: "left", label: t("experiments.coffee.figures.left"), value: left, digits: 1, unit: "°C" },
              { key: "right", label: t("experiments.coffee.figures.right"), value: right, digits: 1, unit: "°C" },
              {
                key: "black",
                label: t("experiments.coffee.figures.black"),
                value: blackC(cups, Math.min(clock, pourS)),
                digits: 1,
                unit: "°C",
              },
              {
                key: "milk",
                label: t("experiments.coffee.figures.milk"),
                value: milkC(cups, Math.min(clock, pourS)),
                digits: 1,
                unit: "°C",
              },
            ]}
          />
          {held?.shown && <p className="text-sm text-secondary">{verdict}</p>}
        </div>
      </div>
    </WidgetCard>
  );
}
