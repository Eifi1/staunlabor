import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RaindropRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/raindrop";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RaindropComputed, RaindropModel, RaindropTrick } from "./raindrop-sections";
import { digitsFor, kmh, SceneView, SpeedChart, type Lane } from "./raindrop-views";
import { fall, figures, NEARLY, stateAt, type Drop, type RaindropFigures } from "./simulate/raindrop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: across in mm, from a cloud droplet to where drops break up; the height in m. */
const SIZE_MM = { lowest: 0.02, highest: 6 } as const;
const HEIGHT_M = { lowest: 1, highest: 5000 } as const;
/** The two heights the buttons set: a house's eaves and a cloud. */
const EAVES_M = 10;
const CLOUD_M = 2000;
/** The two drops that fall beside the reader's: a cloudburst's and drizzle, in mm. */
const BESIDE_MM = [5, 0.5] as const;
/** The film: however long the reader's drop takes, its fall is shown in six seconds. */
const FILM_S = 6;
/** The preview's loop: the film and a moment on the ground. */
const PREVIEW_LOOP_S = 7.5;
/** "At its end speed": 99 % of it. */
const THERE = 0.99;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Decimals a size needs, two at most: 2 mm, 0.5 mm, 0.02 mm. */
const sizeDigits = (mm: number) => [0, 1].find((k) => Math.abs(mm - Number(mm.toFixed(k))) < 1e-6) ?? 2;

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * How fast rain falls (`experiments.raindrop`): a drop let go from any height
 * beside a larger and a smaller one and one without any air, the weight and the
 * drag on it, and the speed that levels out after a few metres. From the browser
 * port (`simulate/raindrop.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function RaindropPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.raindrop as RaindropRequest | undefined) ?? null;
  const [chosen, setDrop] = useState<Drop | null>(null);
  const drop = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="raindrop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.raindrop.at.drops")}</p>
          <p>{t("experiments.raindrop.at.try")}</p>
          <p>{t("experiments.raindrop.at.shape")}</p>
        </>
      }
      whatHappens={<RaindropModel />}
      computed={<RaindropComputed />}
      sweetSpot={<RaindropTrick drop={drop} />}
    >
      {defaults.isPending || !drop ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RaindropPlay drop={drop} onDrop={setDrop} />
      )}
    </ExhibitFrame>
  );
}

/** The page's drop falling from its cloud, again and again, for the overview. */
export function RaindropPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.raindrop as RaindropRequest | undefined;
  return start ? <RaindropPlay drop={start} preview paused={paused} /> : <PreviewPending />;
}

/** A time as a reader says it: seconds, minutes from two of them on, hours from two of them on. */
function span(s: number): { value: number; unit: "s" | "min" | "h" } {
  if (s < 120) return { value: s, unit: "s" };
  return s < 7200 ? { value: s / 60, unit: "min" } : { value: s / 3600, unit: "h" };
}

const spanText = (s: number, locale: string) => {
  const { value, unit } = span(s);
  return `${formatNumber(value, Math.min(2, digitsFor(value)), locale)} ${unit}`;
};

/** How the film's clock runs against the real one. */
function filmText(say: Say, fallS: number, locale: string): string {
  const rate = fallS / FILM_S;
  if (rate > 1.05) return say("faster", { k: formatNumber(rate, rate < 10 ? 1 : 0, locale) });
  if (rate < 1 / 1.05) return say("slower", { k: formatNumber(1 / rate, 1 / rate < 10 ? 1 : 0, locale) });
  return say("real");
}

/** What the reader is told: waiting, still gaining speed, carried by the air, or on the ground. */
function statusOf(say: Say, drop: Drop, f: RaindropFigures, way: Lane["way"], seconds: number, locale: string): string {
  const speed = (v: number) => kmh(v, locale);
  if (seconds <= 0) {
    return say("ready", {
      d: formatNumber(drop.diameter_m * 1000, sizeDigits(drop.diameter_m * 1000), locale),
      h: formatNumber(drop.height_m, Math.min(1, digitsFor(drop.height_m)), locale),
    });
  }
  const bare = { bare: speed(f.bare_ms), bare_t: spanText(f.bare_s, locale) };
  if (seconds >= f.fall_s) {
    const landed = { t: spanText(f.fall_s, locale), v: speed(f.ground_ms), end: speed(f.end_ms), ...bare };
    return say(f.ground_ms < NEARLY * f.end_ms ? "landed_short" : "landed", landed);
  }
  const [ms] = stateAt(way, seconds);
  return say(ms < THERE * f.end_ms ? "gaining" : "carried", { v: speed(ms) });
}

/** The figures as tiles, each in the unit its size asks for. */
function tilesOf(p: (key: string) => string, f: RaindropFigures): Tile[] {
  const lands = span(f.fall_s);
  const short = f.nearly_m < 0.01;
  const nearly = short ? f.nearly_m * 1000 : f.nearly_m;
  const speed = (key: string, ms: number): Tile => ({
    key,
    label: p(`${key}_tile`),
    value: ms * 3.6,
    digits: digitsFor(ms * 3.6),
    unit: "km/h",
  });
  return [
    speed("ground", f.ground_ms),
    speed("bare", f.bare_ms),
    speed("end", f.end_ms),
    {
      key: "nearly",
      label: p("nearly_tile"),
      value: nearly,
      digits: Math.min(2, digitsFor(nearly)),
      unit: short ? "mm" : "m",
    },
    {
      key: "time",
      label: p("time_tile"),
      value: lands.value,
      digits: Math.min(2, digitsFor(lands.value)),
      unit: lands.unit,
    },
    { key: "shape", label: p("shape_tile"), value: 100 * f.axis_ratio, digits: 0, unit: "%" },
    { key: "droplets", label: p("droplets_tile"), value: f.droplets, digits: 0 },
    {
      key: "mass",
      label: p("mass_tile"),
      value: f.mass_kg * 1e6,
      digits: f.mass_kg < 1e-9 ? 6 : digitsFor(f.mass_kg * 1e6),
      unit: "mg",
    },
  ];
}

/** The drop's size and its height, what is seen and the figures, in the column beside the views. */
function RaindropControls({
  drop,
  onDrop,
  f,
  status,
}: {
  drop: Drop;
  onDrop: (next: Drop) => void;
  f: RaindropFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.raindrop.play.${key}`);
  return (
    <>
      <SliderField
        label={p("size")}
        unit="mm"
        value={drop.diameter_m * 1000}
        min={SIZE_MM.lowest}
        max={SIZE_MM.highest}
        step={0.02}
        digits={2}
        marks={[0.5, 2, 5]}
        hint={p("size_hint")}
        onChange={(v) => onDrop({ ...drop, diameter_m: clamp(v, SIZE_MM.lowest, SIZE_MM.highest) / 1000 })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={drop.height_m}
        min={HEIGHT_M.lowest}
        max={HEIGHT_M.highest}
        step={1}
        digits={0}
        log
        marks={[EAVES_M, CLOUD_M]}
        hint={p("height_hint")}
        onChange={(v) => onDrop({ ...drop, height_m: clamp(v, HEIGHT_M.lowest, HEIGHT_M.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, f)} />
    </>
  );
}

function RaindropPlay({
  drop,
  onDrop,
  preview = false,
  paused = false,
}: { drop: Drop; onDrop?: (next: Drop) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The film's clock, naught to six seconds, whatever the real fall takes.
  const [clock, setClock] = useState(0);
  const own = useMemo(() => fall(drop.diameter_m), [drop.diameter_m]);
  const beside = useMemo(() => BESIDE_MM.map((mm) => fall(mm / 1000)), []);
  const f = useMemo(() => figures(drop, own), [drop, own]);
  const film = Math.min(clock, FILM_S);
  // At the film's end exactly the fall's own time, so that the drop has landed.
  const seconds = film >= FILM_S ? f.fall_s : (film / FILM_S) * f.fall_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt) % PREVIEW_LOOP_S);
      return;
    }
    const next = clock + dt;
    setClock(Math.min(next, FILM_S));
    if (next >= FILM_S) setRunning(false);
  });

  /** A new drop or height: back up, and with `go` let go at once. */
  const set = (next: Drop, go = false) => {
    onDrop?.(next);
    setClock(0);
    setRunning(go);
  };
  // A check case's "Set it up": its drop from its height, let go.
  useCheckSetting("raindrop", (setting) => {
    if (preview || !onDrop) return false;
    const n = (key: keyof Drop) => settingNumber(setting, key, drop[key]);
    set({ diameter_m: n("diameter_m"), height_m: n("height_m") }, true);
    return true;
  });

  const mm = (value: number) => `${formatNumber(value, sizeDigits(value), locale)} mm`;
  const lanes: Lane[] = [
    { key: "own", label: mm(drop.diameter_m * 1000), diameter_m: drop.diameter_m, way: own },
    ...beside.map((way, k) => ({
      key: `beside-${k}`,
      label: mm(BESIDE_MM[k]),
      diameter_m: BESIDE_MM[k] / 1000,
      way,
    })),
  ];
  const p = (key: string) => t(`experiments.raindrop.play.${key}`);
  const scene = (
    <SceneView
      drop={drop}
      lanes={lanes}
      ratio={f.axis_ratio}
      seconds={seconds}
      film={filmText((key, o) => t(`experiments.raindrop.film.${key}`, o), f.fall_s, locale)}
    />
  );
  if (preview || !onDrop) return scene;

  /** Let go again from the top where it has landed. */
  const go = (on: boolean) => {
    if (on && clock >= FILM_S) setClock(0);
    setRunning(on);
  };
  const say: Say = (key, o) => t(`experiments.raindrop.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0 && clock < FILM_S} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set({ ...drop, height_m: EAVES_M }, true)}>
            {p("eaves")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ ...drop, height_m: CLOUD_M }, true)}>
            {p("cloud")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart drop={drop} lanes={lanes} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.raindrop.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RaindropControls
            drop={drop}
            onDrop={(next) => set(next)}
            f={f}
            status={statusOf(say, drop, f, own, seconds, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
