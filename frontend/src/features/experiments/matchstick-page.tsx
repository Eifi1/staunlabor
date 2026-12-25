import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MatchstickRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/matchstick";
import { ExhibitFrame } from "./exhibit-frame";
import { MatchstickComputed, MatchstickModel, MatchstickTrick } from "./matchstick-sections";
import { SpeedChart, StrokeView } from "./matchstick-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FORCES_N,
  PAIRS,
  SPEEDS_M_S,
  SPOTS,
  STRIPS_C,
  figures,
  type Pair,
  type Stroke,
  type StrokeFigures,
} from "./simulate/matchstick";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Every stroke takes this long on the page, however fast it is; the caption says so. */
const STROKE_S = 2.4;
/** The preview rests this long on the finished stroke. */
const REST_S = 2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The stroke a check case asks for, over the reader's. */
function strokeFrom(current: Stroke, setting: CheckSetting): Stroke {
  const n = (key: Exclude<keyof Stroke, "pair">) => settingNumber(setting, key, current[key]);
  return {
    pair: PAIRS.find((pair) => pair === setting.pair) ?? current.pair,
    force_n: n("force_n"),
    speed_m_s: n("speed_m_s"),
    spots: n("spots"),
    strip_c: n("strip_c"),
  };
}

/**
 * One stroke and it burns (`experiments.matchstick`): a match struck on its strip and beside it, from the browser port
 * (`simulate/matchstick.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MatchstickPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.matchstick as MatchstickRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="matchstick"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.matchstick.at.match")}</p>
          <p>{t("experiments.matchstick.at.page")}</p>
        </>
      }
      whatHappens={<MatchstickModel />}
      computed={<MatchstickComputed />}
      sweetSpot={<MatchstickTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MatchstickPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The match struck again and again, for the overview. */
export function MatchstickPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.matchstick as MatchstickRequest | undefined;
  return start ? <MatchstickPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether it burns, how hot it got, how fast the stroke has to be. */
function Status({ stroke, shown }: { stroke: Stroke; shown: StrokeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // A digit more where the two would read the same.
  const near = Math.abs(shown.hottest_c - shown.needed_c) < 1;
  const close = shown.needed_m_s < 0.1 || Math.abs(shown.needed_m_s - stroke.speed_m_s) < 0.01;
  const values: Record<string, string> = {
    hot: formatNumber(shown.hottest_c, near ? 1 : 0, locale),
    need: formatNumber(shown.needed_c, 0, locale),
    speed: formatNumber(shown.needed_m_s, close ? 3 : 2, locale),
  };
  const s = (key: string) => t(`experiments.matchstick.play.status.${key}`, values);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {s(shown.lights ? "lights" : "none")}
      {stroke.pair === "strip" && ` ${s("assumed")}`}
    </p>
  );
}

type Slid = Exclude<keyof Stroke, "pair">;
const SLIDERS: {
  key: Slid;
  unit: string;
  bounds: readonly [number, number];
  step: number;
  digits: number;
  marks: number[];
}[] = [
  { key: "speed_m_s", unit: "m/s", bounds: SPEEDS_M_S, step: 0.05, digits: 2, marks: [1] },
  { key: "force_n", unit: "N", bounds: FORCES_N, step: 0.1, digits: 1, marks: [1] },
  { key: "spots", unit: "", bounds: SPOTS, step: 1, digits: 0, marks: [10] },
  { key: "strip_c", unit: "°C", bounds: STRIPS_C, step: 1, digits: 0, marks: [100] },
];

function StrokeSliders({ stroke, onStroke }: { stroke: Stroke; onStroke: (next: Stroke) => void }) {
  const { t } = useTranslation();
  // The strip's temperature plays a part only on the strip.
  const sliders = SLIDERS.filter(({ key }) => key !== "strip_c" || stroke.pair === "strip");
  return (
    <>
      {sliders.map(({ key, unit, bounds, step, digits, marks }) => (
        <SliderField
          key={key}
          label={t(`experiments.matchstick.play.${key}`)}
          unit={unit}
          value={stroke[key]}
          min={bounds[0]}
          max={bounds[1]}
          step={step}
          digits={digits}
          marks={marks}
          hint={t(`experiments.matchstick.play.${key}_hint`)}
          onChange={(v) => onStroke({ ...stroke, [key]: clamp(key === "spots" ? Math.round(v) : v, bounds) })}
        />
      ))}
    </>
  );
}

function StrokeTiles({ shown }: { shown: StrokeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.matchstick.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "hottest", label: p("hottest"), value: shown.hottest_c, digits: 0, unit: "°C" },
        { key: "needed", label: p("needed"), value: shown.needed_c, digits: 0, unit: "°C" },
        {
          key: "needed_speed",
          label: p("needed_speed"),
          value: shown.needed_m_s,
          digits: shown.needed_m_s < 0.1 ? 3 : 2,
          unit: "m/s",
        },
        {
          key: "radius",
          label: p("radius"),
          value: shown.radius_um,
          digits: 0,
          unit: "µm",
        },
        { key: "contact", label: p("contact"), value: shown.contact_us, digits: 0, unit: "µs" },
        { key: "heat", label: p("heat"), value: shown.heat_w_mm2, digits: 1, unit: "W/mm²" },
        { key: "work", label: p("work"), value: shown.work_mj, digits: 0, unit: "mJ" },
        { key: "warm", label: p("warm"), value: shown.warm_k, digits: 1, unit: "K" },
        { key: "more", label: p("more"), value: shown.more, digits: 0, unit: "×" },
      ]}
    />
  );
}

function MatchstickPlay({ start, preview = false, paused = false }: { start: Stroke } & PreviewMode) {
  const { t } = useTranslation();
  // The finished stroke stands there at first, so that a slider shows its effect at once; the run button strikes.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [stroke, setStroke] = useState<Stroke>(start);
  const [elapsed, setElapsed] = useState(preview ? 0 : STROKE_S);
  const shown = useMemo(() => figures(stroke), [stroke]);
  const over = elapsed >= STROKE_S;

  useFrameLoop(running && (preview || !over), (dt) =>
    setElapsed((was) => {
      if (preview) return was > STROKE_S + REST_S ? 0 : was + dt;
      return Math.min(STROKE_S, was + dt);
    }),
  );

  const show = (next: Stroke) => {
    setStroke(next);
    setElapsed(STROKE_S);
    setRunning(false);
  };
  /** Run: on from here, or a new stroke where the last one is over. */
  const run = (on: boolean) => {
    if (on && over) setElapsed(0);
    setRunning(on);
  };

  // A check case's "Set it up": its pair and its sliders.
  useCheckSetting("matchstick", (setting) => {
    if (preview) return false;
    show(strokeFrom(stroke, setting));
    return true;
  });

  const scene = <StrokeView stroke={stroke} shown={shown} along={Math.min(1, elapsed / STROKE_S)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.matchstick.play.${key}`);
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
            label={p("pair")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={stroke.pair}
            onChange={(pair: Pair) => show({ ...stroke, pair })}
            options={PAIRS.map((pair) => ({ value: pair, label: p(`pair_${pair}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart stroke={stroke} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.matchstick.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status stroke={stroke} shown={shown} />
          <StrokeSliders stroke={stroke} onStroke={show} />
          <StrokeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
