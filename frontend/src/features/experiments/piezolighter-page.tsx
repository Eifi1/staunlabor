import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PiezolighterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/piezolighter";
import { ExhibitFrame } from "./exhibit-frame";
import { PiezolighterComputed, PiezolighterModel, PiezolighterTrick } from "./piezolighter-sections";
import { IgniterView, VoltChart, kv, type Moment } from "./piezolighter-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DIAMETERS_MM,
  FORCES_N,
  GAPS_MM,
  IGNITION_MJ,
  LENGTHS_MM,
  STRAIGHT_MPA,
  figures,
  type IgniterFigures,
  type Strike,
} from "./simulate/piezolighter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The strike in seconds on the page: the spring is tensioned, the hammer flies, the force rises. The measured igniter's
 *  voltage rose for some 6 µs, so the rise is drawn half a million times slower. */
const WIND_S = 1.2;
const FLY_S = 0.12;
const RISE_S = 3;
/** How long a spark stays drawn; where sparks would follow faster than `STEADY_S`, one stands still (no flicker). */
const SPARK_S = 0.25;
const STEADY_S = 0.5;
/** The preview rests this long on the finished strike. */
const REST_S = 2;
/** The thumb's own push, and the hammer's the button goes back to. */
const [THUMB_N] = FORCES_N;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How long the whole strike takes on the page: a thumb needs no spring. */
const playS = (thumb: boolean) => (thumb ? RISE_S : WIND_S + FLY_S + RISE_S);

/** What the scene shows `elapsed` seconds into the strike. */
function momentAt(strike: Strike, shown: IgniterFigures, elapsed: number): Moment {
  const thumb = strike.force_n === THUMB_N;
  const before = playS(thumb) - RISE_S;
  const wound = elapsed < WIND_S ? elapsed / WIND_S : Math.max(0, 1 - (elapsed - WIND_S) / FLY_S);
  const force = strike.force_n * clamp((elapsed - before) / RISE_S, [0, 1]);
  const over = elapsed >= playS(thumb);
  const sparked = shown.sparks > 0 && force >= shown.spark_n;
  const between = (shown.spark_n / strike.force_n) * RISE_S;
  const since = ((force % shown.spark_n) / strike.force_n) * RISE_S;
  // A finished strike keeps its spark, paler, so that a slider shows at once whether there is one.
  const bright = over ? 0.6 : between < STEADY_S || since < SPARK_S ? 1 : 0;
  return {
    force,
    back: thumb ? 0 : wound,
    spark: sparked ? bright : 0,
    burning: sparked && shown.lights,
  };
}

/** The strike a check case asks for, over the reader's. */
function strikeFrom(current: Strike, setting: CheckSetting): Strike {
  const n = (key: keyof Strike) => settingNumber(setting, key, current[key]);
  return { force_n: n("force_n"), length_mm: n("length_mm"), diameter_mm: n("diameter_mm"), gap_mm: n("gap_mm") };
}

/**
 * A spark from a crystal (`experiments.piezolighter`): the igniter of a gas lighter, struck by its hammer or pressed by a
 * thumb, from the browser port (`simulate/piezolighter.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function PiezolighterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.piezolighter as PiezolighterRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="piezolighter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.piezolighter.at.lighter")}</p>
          <p>{t("experiments.piezolighter.at.page")}</p>
        </>
      }
      whatHappens={<PiezolighterModel />}
      computed={<PiezolighterComputed />}
      sweetSpot={<PiezolighterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PiezolighterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The hammer striking again and again, for the overview. */
export function PiezolighterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.piezolighter as PiezolighterRequest | undefined;
  return start ? <PiezolighterPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: no spark and what it would take, a spark too weak, or one that lights the gas. */
function Status({ strike, shown }: { strike: Strike; shown: IgniterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const values: Record<string, string> = {
    volts: kv(shown.open_v, locale),
    need: n(shown.breakdown_v / 1000, 1),
    newton: n(shown.spark_n, 0),
    // A third digit where two would read as the least energy itself.
    energy: n(shown.spark_mj, Math.abs(shown.spark_mj - IGNITION_MJ) < 0.01 ? 3 : 2),
    least: n(IGNITION_MJ, 2),
    stress: n(shown.stress_mpa, 0),
    straight: n(STRAIGHT_MPA, 0),
  };
  const s = (key: string) => t(`experiments.piezolighter.play.status.${key}`, values);
  const kind = shown.sparks === 0 ? "none" : shown.lights ? "lights" : "weak";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {s(kind)}
      {strike.force_n !== THUMB_N && !shown.straight && ` ${s("beyond")}`}
    </p>
  );
}

const SLIDERS: { key: keyof Strike; unit: string; bounds: readonly [number, number]; step: number; marks: number[] }[] =
  [
    { key: "force_n", unit: "N", bounds: FORCES_N, step: 10, marks: [1000] },
    { key: "gap_mm", unit: "mm", bounds: GAPS_MM, step: 0.1, marks: [3] },
    { key: "length_mm", unit: "mm", bounds: LENGTHS_MM, step: 0.5, marks: [8, 16] },
    { key: "diameter_mm", unit: "mm", bounds: DIAMETERS_MM, step: 0.1, marks: [6.5] },
  ];

function StrikeSliders({ strike, onStrike }: { strike: Strike; onStrike: (next: Strike) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SLIDERS.map(({ key, unit, bounds, step, marks }) => (
        <SliderField
          key={key}
          label={t(`experiments.piezolighter.play.${key}`)}
          unit={unit}
          value={strike[key]}
          min={bounds[0]}
          max={bounds[1]}
          step={step}
          digits={key === "force_n" ? 0 : 1}
          marks={marks}
          hint={t(`experiments.piezolighter.play.${key}_hint`)}
          onChange={(v) => onStrike({ ...strike, [key]: clamp(v, bounds) })}
        />
      ))}
    </>
  );
}

function StrikeFigures({ shown }: { shown: IgniterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.piezolighter.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <Figures
      tiles={[
        {
          key: "open",
          label: p("open"),
          value: shown.open_v / 1000,
          digits: shown.open_v < 1000 ? 2 : 1,
          unit: "kV",
        },
        { key: "breakdown", label: p("breakdown"), value: shown.breakdown_v / 1000, digits: 1, unit: "kV" },
        { key: "spark_n", label: p("spark_n"), value: shown.spark_n, digits: 0, unit: "N" },
        { key: "sparks", label: p("sparks"), value: shown.sparks, digits: 0, unit: "" },
        { key: "spark_mj", label: p("spark_mj"), value: shown.spark_mj, digits: 2, unit: "mJ" },
        { key: "stress", label: p("stress"), value: shown.stress_mpa, digits: 1, unit: "MPa" },
        { key: "charge", label: p("charge"), value: shown.charge_nc, digits: 0, unit: "nC" },
        { key: "capacitance", label: p("capacitance"), value: shown.capacitance_pf, digits: 0, unit: "pF" },
        {
          key: "squeeze",
          label: p("squeeze"),
          value: shown.squeeze_um,
          digits: shown.squeeze_um < 1 ? 2 : 1,
          unit: "µm",
          note: p("work_note", { work: n(shown.work_mj, 1), spring: n(shown.spring_mj, 0) }),
        },
      ]}
    />
  );
}

function PiezolighterPlay({ start, preview = false, paused = false }: { start: Strike } & PreviewMode) {
  const { t } = useTranslation();
  // The finished strike stands there at first, so that a slider shows its effect at once; the run button strikes.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [strike, setStrike] = useState<Strike>(start);
  /** The force the hammer had before the thumb took over. */
  const [hammer, setHammer] = useState(start.force_n);
  const thumb = strike.force_n === THUMB_N;
  const total = playS(thumb);
  const [elapsed, setElapsed] = useState(preview ? 0 : total);
  const shown = useMemo(() => figures(strike), [strike]);
  const moment = momentAt(strike, shown, elapsed);
  const over = elapsed >= total;

  useFrameLoop(running && (preview || !over), (dt) =>
    setElapsed((was) => {
      if (preview) return was > total + REST_S ? 0 : was + dt;
      return Math.min(total, was + dt);
    }),
  );

  const show = (next: Strike) => {
    setStrike(next);
    if (next.force_n !== THUMB_N) setHammer(next.force_n);
    setElapsed(playS(next.force_n === THUMB_N));
    setRunning(false);
  };
  /** Run: on from here, or a new strike where the last one is over. */
  const run = (on: boolean) => {
    if (on && over) setElapsed(0);
    setRunning(on);
  };

  // A check case's "Set it up": its force, rod and gap.
  useCheckSetting("piezolighter", (setting) => {
    if (preview) return false;
    show(strikeFrom(strike, setting));
    return true;
  });

  const scene = <IgniterView strike={strike} shown={shown} moment={moment} thumb={thumb} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.piezolighter.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={run} started={elapsed > 0 && !over} />
          <RestartButton onClick={() => setElapsed(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("by")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={thumb ? "thumb" : "hammer"}
            onChange={(by: string) => show({ ...strike, force_n: by === "thumb" ? THUMB_N : hammer })}
            options={["thumb", "hammer"].map((by) => ({ value: by, label: p(`by_${by}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <VoltChart strike={strike} shown={shown} force={moment.force} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.piezolighter.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status strike={strike} shown={shown} />
          <StrikeSliders strike={strike} onStrike={show} />
          <StrikeFigures shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
