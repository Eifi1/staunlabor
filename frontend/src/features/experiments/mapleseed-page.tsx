import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MapleseedRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mapleseed";
import { ExhibitFrame } from "./exhibit-frame";
import { MapleseedComputed, MapleseedModel, MapleseedTrick } from "./mapleseed-sections";
import { FallView, StartChart, WingView } from "./mapleseed-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AREA_CM2,
  figures as figuresOf,
  flatAt,
  LENGTH_CM,
  spinningAt,
  type MapleseedFigures,
  type Seed,
} from "./simulate/mapleseed";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends where the engine takes more. */
const MASSES = [50, 250] as const;
const HEIGHTS = [2, 30] as const;
const WINDS = [0, 8] as const;
/** Nave and others' 3D-printed Norway maple: 183.6 mg at 3.18 N/m², 5 cm long. */
const PRINTED = { mass_mg: 183.6, area_cm2: 5.66, length_cm: 5 } as const;
/** A fall is shown as it runs, but for at most so many seconds: a longer one is hurried. */
const SHOWN_S = 18;
/** How long the landed seeds lie before they fall again, seconds as shown. */
const REST_S = 2;
/** The preview starts here: soon after, the flat seed lands and the turning one is still up. */
const PREVIEW_FROM_S = 9;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * One wing, no engine (`experiments.mapleseed`): a maple seed that turns as it falls beside the same one lying flat, from
 * the browser port (`simulate/mapleseed.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function MapleseedPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mapleseed as MapleseedRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="mapleseed"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mapleseed.at.seed")}</p>
          <p>{t("experiments.mapleseed.at.you")}</p>
        </>
      }
      whatHappens={<MapleseedModel />}
      computed={<MapleseedComputed />}
      sweetSpot={<MapleseedTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MapleseedPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The page's seeds from the ninth second on, again and again, for the overview. */
export function MapleseedPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mapleseed as MapleseedRequest | undefined;
  return start ? <MapleseedPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence holds `now` seconds after the start. */
function statusKind(seed: Seed, figures: MapleseedFigures, now: number, total: number) {
  if (now >= total) return figures.settled_m > seed.height_m ? "too_low" : "landed";
  if (now >= figures.time_s) return "first_down";
  if (now < figures.settled_s) return "starting";
  return now >= figures.flat_time_s ? "flat_down" : "steady";
}

function MapleseedSliders({ seed, onChange }: { seed: Seed; onChange: (next: Partial<Seed>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mapleseed.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={seed.height_m}
        min={HEIGHTS[0]}
        max={HEIGHTS[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHTS) })}
      />
      <SliderField
        label={p("wind")}
        unit="m/s"
        value={seed.wind_m_s}
        min={WINDS[0]}
        max={WINDS[1]}
        step={0.5}
        digits={1}
        hint={p("wind_hint")}
        onChange={(v) => onChange({ wind_m_s: clamp(v, WINDS) })}
      />
      <SliderField
        label={p("mass")}
        unit="mg"
        value={seed.mass_mg}
        min={MASSES[0]}
        max={MASSES[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_mg: clamp(v, MASSES) })}
      />
      <SliderField
        label={p("area")}
        unit="cm²"
        value={seed.area_cm2}
        min={AREA_CM2[0]}
        max={AREA_CM2[1]}
        step={0.1}
        digits={1}
        hint={p("area_hint")}
        onChange={(v) => onChange({ area_cm2: clamp(v, AREA_CM2) })}
      />
      <SliderField
        label={p("length")}
        unit="cm"
        value={seed.length_cm}
        min={LENGTH_CM[0]}
        max={LENGTH_CM[1]}
        step={0.05}
        digits={2}
        hint={p("length_hint")}
        onChange={(v) => onChange({ length_cm: clamp(v, LENGTH_CM) })}
      />
    </>
  );
}

function MapleseedTiles({ figures }: { figures: MapleseedFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.mapleseed.play.${key}`, o);
  const flat = (value: number, digits: number, unit: string) =>
    p("flat_note", { v: formatNumber(value, digits, locale), unit });
  return (
    <Figures
      tiles={[
        { key: "sink", label: p("sink"), value: figures.sink_m_s, digits: 2, unit: "m/s" },
        { key: "flat", label: p("flat"), value: figures.flat_m_s, digits: 2, unit: "m/s" },
        { key: "turns", label: p("turns"), value: figures.turns_s, digits: 1 },
        { key: "tip", label: p("tip"), value: figures.tip_m_s, digits: 1, unit: "m/s" },
        {
          key: "settled",
          label: p("settled"),
          value: figures.settled_m,
          digits: 2,
          unit: "m",
          note: p("settled_note", { v: formatNumber(figures.peak_m_s, 2, locale) }),
        },
        {
          key: "air",
          label: p("air"),
          value: figures.time_s,
          digits: 1,
          unit: "s",
          note: flat(figures.flat_time_s, 1, "s"),
        },
        {
          key: "drift",
          label: p("drift"),
          value: figures.drift_m,
          digits: 0,
          unit: "m",
          note: flat(figures.flat_drift_m, 0, "m"),
        },
        { key: "circle", label: p("circle"), value: figures.of_circle * 100, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The two seeds that were measured, and the time by hand. */
function MapleseedChoices({
  start,
  onSeed,
  now,
  total,
  onTime,
}: {
  start: Seed;
  onSeed: (next: Partial<Seed>) => void;
  now: number;
  total: number;
  onTime: (t: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mapleseed.play.${key}`);
  const natural = { mass_mg: start.mass_mg, area_cm2: start.area_cm2, length_cm: start.length_cm };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onSeed(natural)}>
          {p("natural")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onSeed(PRINTED)}>
          {p("printed")}
        </Button>
      </div>
      <SliderField
        label={p("time")}
        unit="s"
        value={now}
        min={0}
        max={total}
        step={0.1}
        digits={1}
        hint={p("time_hint")}
        onChange={(v) => onTime(clamp(v, [0, total]))}
      />
    </div>
  );
}

function MapleseedPlay({ start, preview = false, paused = false }: { start: MapleseedRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seed, setSeed] = useState<Seed>(start);
  const figures = useMemo(() => figuresOf(seed), [seed]);
  const total = Math.max(figures.time_s, figures.flat_time_s);
  const pace = Math.max(1, total / SHOWN_S);
  const again = preview ? PREVIEW_FROM_S : 0;
  // Past the end both lie on the ground: so the fall stands for a reader who asked for reduced motion.
  const [clock, setClock] = useState(() => (preview ? again : startsRunning() ? 0 : Infinity));
  const now = Math.min(clock, total);
  const spinning = spinningAt(seed, now);
  const flat = flatAt(seed, now);

  useFrameLoop(running, (dt) =>
    setClock((was) => {
      const end = total + REST_S * pace;
      return was >= end ? again : Math.min(was, end) + dt * pace;
    }),
  );

  /** New seeds are seen from the start on; while nothing runs, they lie where they landed. */
  const change = (next: Partial<Seed>) => {
    setSeed({ ...seed, ...next });
    setClock(running ? 0 : Infinity);
  };

  // A check case's "Set it up": its seed, tree and wind.
  useCheckSetting("mapleseed", (setting) => {
    if (preview) return false;
    change({
      mass_mg: settingNumber(setting, "mass_mg", seed.mass_mg),
      area_cm2: settingNumber(setting, "area_cm2", seed.area_cm2),
      length_cm: settingNumber(setting, "length_cm", seed.length_cm),
      height_m: settingNumber(setting, "height_m", seed.height_m),
      wind_m_s: settingNumber(setting, "wind_m_s", seed.wind_m_s),
    });
    return true;
  });

  const scene = <FallView seed={seed} figures={figures} now={now} spinning={spinning} flat={flat} pace={pace} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.mapleseed.${key}`, o);
  const kind = statusKind(seed, figures, now, total);
  const done = kind === "landed" || kind === "too_low";
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <MapleseedChoices
            start={start}
            onSeed={change}
            now={now}
            total={total}
            onTime={(v) => {
              setRunning(false);
              setClock(v);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1">
              <WingView figures={figures} at={spinning} />
              <figcaption className="text-center text-caption text-muted">{p("wing.caption")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <StartChart seed={seed} figures={figures} now={now} />
              <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <StatusLine>
            {p(`play.status.${kind}`, {
              t: formatNumber(done ? figures.time_s : now, 1, locale),
              u: formatNumber(figures.flat_time_s, 1, locale),
              v: formatNumber(spinning.sink_m_s, 2, locale),
              n: formatNumber(spinning.turns_s, 1, locale),
              h: formatNumber(seed.height_m - spinning.fallen_m, 1, locale),
              m: formatNumber(figures.drift_m, 0, locale),
              w: formatNumber(figures.flat_drift_m, 0, locale),
            })}
          </StatusLine>
          <MapleseedSliders seed={seed} onChange={change} />
          <MapleseedTiles figures={figures} />
        </div>
      </div>
    </WidgetCard>
  );
}
