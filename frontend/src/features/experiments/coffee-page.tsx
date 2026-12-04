import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LoadingState,
  RestartButton,
  RunPauseButton,
  StaticLegend,
  ToggleGroup,
  seriesLegendEntries,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MILKS, blackC, figures, lostJ, milkC, mugC, type Cups, type Milk } from "./simulate/coffee";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock against real time: ten minutes in a minute, in thirty seconds, in ten. */
const SPEEDS = [10, 20, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, a minute a second, and how long it holds the drinking
 *  moment before pouring again, s. */
const PREVIEW_SPEED = 60;
const PREVIEW_HOLD_S = 1.5;
/** The charts' rows across the wait. */
const ROWS = 240;

const MUG_FILL = "#f4f1ea";
const MUG_LINE = "#8a7f72";
const BLACK = [59, 36, 22] as const;
const MILK = [244, 234, 216] as const;
const MERCURY = "#d64541";
const STEAM = "#b9c3cc";

const minutes = (s: number) => s / 60;
const grams = (kg: number) => kg * 1000;
const kilojoules = (j: number) => j / 1000;

/** The coffee's colour, black to milky as the milk's share of the mass grows. */
function coffeeColour(milkShare: number): string {
  const f = Math.min(1, 1.6 * milkShare);
  const mix = (i: 0 | 1 | 2) => Math.round(BLACK[i] + (MILK[i] - BLACK[i]) * f);
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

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

/** The two mugs on the table, a thermometer in each, the milk jug between them. */
const VIEW = {
  width: 400,
  height: 236,
  table: 200,
  mugW: 92,
  mugH: 92,
  left: 34,
  right: 274,
  /** The thermometers' tubes and their scale, °C. */
  tubeTop: 30,
  tubeBottom: 178,
  scale: [0, 100] as const,
} as const;

function MugsView({
  cups,
  pourS,
  clock,
}: {
  cups: Cups;
  /** When the right mug's milk goes in, s. */
  pourS: number;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const left = mugC(cups, 0, clock);
  const right = mugC(cups, pourS, clock);
  const poured = clock >= pourS;
  const waiting = milkC(cups, Math.min(clock, pourS));
  const share = cups.milk_kg / (cups.coffee_kg + cups.milk_kg);
  const [low, high] = VIEW.scale;
  const level = (c: number) =>
    VIEW.tubeBottom - ((Math.min(high, Math.max(low, c)) - low) / (high - low)) * (VIEW.tubeBottom - VIEW.tubeTop);
  // How high the liquid stands: a quarter of a kilogram fills two thirds of the mug.
  const fill = (kg: number) => Math.min(VIEW.mugH - 8, 240 * kg);
  const reading = (c: number) => `${formatNumber(c, 1, locale)} °C`;
  const mug = (x: number, temperature: number, withMilk: boolean, handle: "left" | "right", label: string) => {
    const body = VIEW.table - VIEW.mugH;
    const height = fill(cups.coffee_kg + (withMilk ? cups.milk_kg : 0));
    const tube = x + VIEW.mugW / 2 + 16;
    const steam = Math.min(1, Math.max(0, (temperature - 35) / 50));
    const hx = handle === "left" ? x : x + VIEW.mugW;
    const out = handle === "left" ? -18 : 18;
    return (
      <g>
        <text x={x + VIEW.mugW / 2} y={16} fontSize={13} fill="currentColor" textAnchor="middle">
          {label}
        </text>
        {/* Steam, the more the hotter. */}
        {[-1, 0, 1].map((k) => (
          <path
            key={k}
            d={`M ${x + VIEW.mugW / 2 - 14 + 14 * k} ${body - 6} q 6 -10 0 -20 q -6 -10 0 -20`}
            fill="none"
            stroke={STEAM}
            strokeWidth={2}
            opacity={0.8 * steam}
          />
        ))}
        <path
          d={`M ${hx} ${body + 22} c ${out} 0 ${out} 40 0 40`}
          fill="none"
          stroke={MUG_LINE}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <rect x={x} y={body} width={VIEW.mugW} height={VIEW.mugH} rx={10} fill={MUG_FILL} stroke={MUG_LINE} />
        <rect
          x={x + 5}
          y={VIEW.table - 5 - height}
          width={VIEW.mugW - 10}
          height={height}
          rx={6}
          fill={coffeeColour(withMilk ? share : 0)}
        />
        {/* The thermometer, its bulb in the coffee. */}
        <rect
          x={tube - 4}
          y={VIEW.tubeTop}
          width={8}
          height={VIEW.tubeBottom - VIEW.tubeTop + 4}
          rx={4}
          fill="#ffffff"
          fillOpacity={0.85}
          stroke="currentColor"
        />
        <rect
          x={tube - 2}
          y={level(temperature)}
          width={4}
          height={VIEW.tubeBottom + 2 - level(temperature)}
          fill={MERCURY}
        />
        <circle cx={tube} cy={VIEW.tubeBottom + 8} r={6} fill={MERCURY} stroke="currentColor" />
        <text
          x={x + VIEW.mugW / 2}
          y={VIEW.table + 26}
          fontSize={16}
          fontWeight={600}
          fill="currentColor"
          textAnchor="middle"
        >
          {reading(temperature)}
        </text>
      </g>
    );
  };
  // The jug between the mugs: full until the right mug's milk is in.
  const jug = { x: 182, w: 36, h: 40 };
  const jugTop = VIEW.table - jug.h;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.coffee.play.view", {
        left: formatNumber(left, 1, locale),
        right: formatNumber(right, 1, locale),
        time: formatNumber(minutes(clock), 1, locale),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <rect
        x={0}
        y={VIEW.table}
        width={VIEW.width}
        height={VIEW.height - VIEW.table}
        fill="currentColor"
        opacity={0.12}
      />
      {mug(VIEW.left, left, true, "left", t("experiments.coffee.play.left"))}
      {mug(
        VIEW.right,
        right,
        poured,
        "right",
        pourS >= cups.wait_s
          ? t("experiments.coffee.play.right_end")
          : t("experiments.coffee.play.right", { pour: formatNumber(minutes(pourS), 1, locale) }),
      )}
      <path
        d={`M ${jug.x} ${jugTop} l ${jug.w} 0 l -3 ${jug.h} l ${-(jug.w - 6)} 0 z M ${jug.x} ${jugTop} l -6 -4`}
        fill={MUG_FILL}
        stroke={MUG_LINE}
      />
      {!poured && (
        <path
          d={`M ${jug.x + 2} ${jugTop + 10} l ${jug.w - 4} 0 l -2 ${jug.h - 12} l ${-(jug.w - 8)} 0 z`}
          fill="#fbf8f2"
        />
      )}
      <text x={jug.x + jug.w / 2} y={jugTop - 26} fontSize={12} fill="currentColor" textAnchor="middle">
        {t(`experiments.coffee.play.jug.${cups.milk}`)}
      </text>
      <text x={jug.x + jug.w / 2} y={jugTop - 10} fontSize={13} fill="currentColor" textAnchor="middle">
        {poured ? "–" : reading(waiting)}
      </text>
    </svg>
  );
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

function CoffeeBuild({ cups, onCups }: { cups: Cups; onCups: (next: Cups) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(cups);
  const set = (key: keyof Cups, value: number, low: number, high: number) =>
    onCups({ ...cups, [key]: Math.min(high, Math.max(low, value)) });
  return (
    <WidgetCard title={t("experiments.coffee.change.title")} hint={t("experiments.coffee.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.coffee.change.coffee")}
          unit="g"
          value={grams(cups.coffee_kg)}
          min={100}
          max={400}
          step={10}
          digits={0}
          hint={t("experiments.coffee.change.coffee_hint")}
          onChange={(v) => set("coffee_kg", v / 1000, 0.1, 0.4)}
        />
        <SliderField
          label={t("experiments.coffee.change.milk")}
          unit="g"
          value={grams(cups.milk_kg)}
          min={10}
          max={150}
          step={5}
          digits={0}
          hint={t("experiments.coffee.change.milk_hint")}
          onChange={(v) => set("milk_kg", v / 1000, 0.01, 0.15)}
        />
        <SliderField
          label={t("experiments.coffee.change.room")}
          unit="°C"
          value={cups.room_c}
          min={10}
          max={30}
          step={1}
          digits={0}
          hint={t("experiments.coffee.change.room_hint")}
          onChange={(v) => set("room_c", v, 10, 30)}
        />
        <SliderField
          label={t("experiments.coffee.change.wait")}
          unit="min"
          value={minutes(cups.wait_s)}
          min={2}
          max={30}
          step={1}
          digits={0}
          hint={t("experiments.coffee.change.wait_hint")}
          onChange={(v) => set("wait_s", v * 60, 120, 1800)}
        />
        <SliderField
          label={t("experiments.coffee.change.half")}
          unit="min"
          value={minutes(cups.milk_half_s)}
          min={1}
          max={60}
          step={0.5}
          digits={1}
          hint={t("experiments.coffee.change.half_hint")}
          onChange={(v) => set("milk_half_s", v * 60, 60, 3600)}
        />
      </div>
      <Figures
        title={t("experiments.coffee.change.after", {
          wait: formatNumber(minutes(cups.wait_s), 0, locale),
          milk: t(`experiments.coffee.play.milks.${cups.milk}`),
        })}
        tiles={[
          { key: "now", label: t("experiments.coffee.change.now"), value: f.now_c, digits: 1, unit: "°C" },
          { key: "later", label: t("experiments.coffee.change.later"), value: f.later_c, digits: 1, unit: "°C" },
          { key: "warmer", label: t("experiments.coffee.change.warmer"), value: f.warmer_k, digits: 1, unit: "K" },
          { key: "mass", label: t("experiments.coffee.change.mass"), value: f.mass_k, digits: 1, unit: "K" },
        ]}
      />
      <p className="text-sm text-secondary">
        {f.turning_half_s === null
          ? t("experiments.coffee.change.no_turning", { mass: formatNumber(f.mass_k, 1, locale) })
          : t("experiments.coffee.change.turning", {
              half: formatNumber(minutes(f.turning_half_s), 1, locale),
              black: formatNumber(minutes(f.black_half_s), 1, locale),
            })}
      </p>
    </WidgetCard>
  );
}

function CoffeeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.coffee.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.coffee.model.intro")}</p>
      <Equation
        tex={String.raw`\frac{dT}{dt} = -k\,(T - T_R), \qquad k = \frac{hA}{m\,c}`}
        reads={t("experiments.coffee.model.newton")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T_R", meaning: s("TR"), unit: "°C" },
          { tex: "k", meaning: s("k"), unit: "1/s" },
          { tex: "hA", meaning: s("hA"), unit: "W/K" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <Equation
        tex={String.raw`T(t) = T_R + (T_0 - T_R)\,e^{-k t}`}
        reads={t("experiments.coffee.model.solution")}
        symbols={[{ tex: "T_0", meaning: s("T0"), unit: "°C" }]}
      />
      <Equation
        tex={String.raw`T_{mix} = \frac{m_K c_K\,T_K + m_M c_M\,T_M}{m_K c_K + m_M c_M}`}
        reads={t("experiments.coffee.model.mix")}
        symbols={[
          { tex: "T_{mix}", meaning: s("Tmix"), unit: "°C" },
          { tex: "m_K, c_K, T_K", meaning: s("coffee"), unit: "kg, J/(kg·K), °C" },
          { tex: "m_M, c_M, T_M", meaning: s("milk"), unit: "kg, J/(kg·K), °C" },
        ]}
      />
      <Equation
        tex={String.raw`(C_K + C_M)\,(T_E - T_R) = C_K\,(T_K - T_R) + C_M\,(T_M - T_R) - Q, \qquad Q = hA \int_0^{t_E} (T - T_R)\,dt`}
        reads={t("experiments.coffee.model.budget")}
        symbols={[
          { tex: "C_K, C_M", meaning: s("C"), unit: "J/K" },
          { tex: "T_E", meaning: s("TE"), unit: "°C" },
          { tex: "Q", meaning: s("Q"), unit: "J" },
          { tex: "t_E", meaning: s("tE"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`T_M(t) = T_R + (T_F - T_R)\cdot 2^{-t/t_{1/2}}`}
        reads={t("experiments.coffee.model.table")}
        symbols={[
          { tex: "T_F", meaning: s("TF"), unit: "°C" },
          { tex: "t_{1/2}", meaning: s("half"), unit: "s" },
        ]}
      />
    </>
  );
}

/** The heat each mug has given off since the coffee was poured: the black
 *  one's line steeper until its milk goes in. */
function CoffeeTrick({ cups }: { cups: Cups }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wait = cups.wait_s;
  const rows = useMemo(
    () =>
      Array.from({ length: ROWS + 1 }, (_, k) => {
        const s = (k / ROWS) * wait;
        return { t: minutes(s), now: kilojoules(lostJ(cups, 0, s)), later: kilojoules(lostJ(cups, wait, s)) };
      }),
    [cups, wait],
  );
  const series = [
    { key: "now", label: t("experiments.coffee.chart.left"), color: hue(0) },
    { key: "later", label: t("experiments.coffee.chart.later"), color: hue(4) },
  ];
  return (
    <>
      <p>{t("experiments.coffee.sweet.heat")}</p>
      <p>{t("experiments.coffee.sweet.mass")}</p>
      <p>{t("experiments.coffee.sweet.table")}</p>
      <p className="text-sm text-secondary">{t("experiments.coffee.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.coffee.chart.heat")} (kJ)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.coffee.chart.time")} (min)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

function CoffeeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.coffee.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
