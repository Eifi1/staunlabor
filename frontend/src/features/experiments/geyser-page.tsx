import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GeyserRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/geyser";
import { ExhibitFrame } from "./exhibit-frame";
import { FILM_S, JUMP_S, momentAt, type Moment } from "./geyser-film";
import { GeyserComputed, GeyserModel, GeyserTrick } from "./geyser-sections";
import { ShaftView, WaitChart } from "./geyser-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  cycle,
  DEEPEST_M,
  FASTEST_M3_S,
  figures,
  LEAST_W,
  MOST_W,
  readyC,
  SHALLOWEST_M,
  SLOWEST_M3_S,
  thresholdW,
  type Eruption,
  type GeyserFigures,
  type Shaft,
} from "./simulate/geyser";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page opens half-way through a wait: the shaft two thirds full, the eruption twelve seconds off. */
const OPENS_S = 12;
/** The preview's loop begins just before the splash. */
const PREVIEW_FROM_S = 23;
/** "Heated too weakly": the top boils, and it stays at that. */
const WEAK_W = 150_000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * Why a geyser takes breaks (`experiments.geyser`): a shaft filling with hot
 * water and heated from below, each depth's temperature against its boiling
 * point; the first splash, which takes the weight off; the eruption; and the
 * wait. From the browser port (`simulate/geyser.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GeyserPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.geyser as GeyserRequest | undefined) ?? null;
  const [chosen, setShaft] = useState<Shaft | null>(null);
  const shaft = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="geyser"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.geyser.at.shaft")}</p>
          <p>{t("experiments.geyser.at.try")}</p>
          <p>{t("experiments.geyser.at.weak")}</p>
        </>
      }
      whatHappens={<GeyserModel />}
      computed={<GeyserComputed />}
      sweetSpot={<GeyserTrick shaft={shaft} />}
    >
      {defaults.isPending || !shaft || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GeyserPlay shaft={shaft} start={start} onShaft={setShaft} />
      )}
    </ExhibitFrame>
  );
}

/** The page's shaft erupting, again and again, for the overview. */
export function GeyserPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.geyser as GeyserRequest | undefined;
  return start ? <GeyserPlay shaft={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: filling, heating up, boiling at the top alone, the splash, the eruption. */
function statusOf(say: Say, shaft: Shaft, f: GeyserFigures, m: Moment, locale: string): string {
  const one = (v: number) => formatNumber(v, 1, locale);
  const { phase } = m;
  if (phase === "filling") return say(phase, { level: one(m.state.level_m), depth: one(shaft.depth_m) });
  if (phase === "spring")
    return say(phase, { kw: formatNumber(Math.ceil(thresholdW(shaft.depth_m) / 1000), 0, locale) });
  if (phase === "splash") return say(phase, { hot: one(m.state.temps_c[1]), boils: one(readyC(shaft.depth_m)) });
  if (phase === "erupting") return say(phase, { h: formatNumber(f.height_m ?? 0, 0, locale) });
  return say(phase, { k: one(m.missing_c) });
}

/** The figures as tiles; a spring has neither a wait nor a jet. */
function tilesOf(p: (key: string) => string, f: GeyserFigures): Tile[] {
  const tile = (key: string, value: number | null, digits: number, unit: string): Tile => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  const water = [tile("bottom", f.bottom_c, 1, "°C"), tile("floor", f.bottom_boils_c, 1, "°C")];
  if (f.interval_s === null || f.steam_share === null || f.speed_ms === null) return water;
  return [
    tile("interval", f.interval_s / 60, 0, "min"),
    ...water,
    tile("height", f.height_m, 0, "m"),
    tile("speed", f.speed_ms * 3.6, 0, "km/h"),
    tile("thrown", f.thrown_m3, 1, "m³"),
    tile("lasts", f.lasts_s / 60, 1, "min"),
    tile("steam", 100 * f.steam_share, 1, "%"),
  ];
}

/** The shaft's depth, its heat, its inflow and its eruptions, what is seen and the figures, in the column beside the views. */
function GeyserControls({
  shaft,
  onShaft,
  f,
  status,
}: {
  shaft: Shaft;
  onShaft: (next: Shaft) => void;
  f: GeyserFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.geyser.play.${key}`);
  return (
    <>
      <SliderField
        label={p("depth")}
        unit="m"
        value={shaft.depth_m}
        min={SHALLOWEST_M}
        max={DEEPEST_M}
        step={0.5}
        digits={1}
        marks={[15]}
        hint={p("depth_hint")}
        onChange={(v) => onShaft({ ...shaft, depth_m: clamp(v, SHALLOWEST_M, DEEPEST_M) })}
      />
      <SliderField
        label={p("power")}
        unit="kW"
        value={shaft.power_w / 1000}
        min={LEAST_W / 1000}
        max={MOST_W / 1000}
        step={10}
        digits={0}
        marks={[470]}
        hint={p("power_hint")}
        onChange={(v) => onShaft({ ...shaft, power_w: clamp(v * 1000, LEAST_W, MOST_W) })}
      />
      <SliderField
        label={p("inflow")}
        unit="l/s"
        value={shaft.inflow_m3_s * 1000}
        min={SLOWEST_M3_S * 1000}
        max={FASTEST_M3_S * 1000}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("inflow_hint")}
        onChange={(v) => onShaft({ ...shaft, inflow_m3_s: clamp(v / 1000, SLOWEST_M3_S, FASTEST_M3_S) })}
      />
      <ToggleGroup
        label={p("eruption")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={shaft.eruption}
        onChange={(v: string) => onShaft({ ...shaft, eruption: v === "short" ? "short" : "long" })}
        options={[
          { value: "long", label: p("long") },
          { value: "short", label: p("short") },
        ]}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, f)} />
    </>
  );
}

function GeyserPlay({
  shaft,
  start,
  onShaft,
  preview = false,
  paused = false,
}: { shaft: Shaft; start: Shaft; onShaft?: (next: Shaft) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: startsRunning });
  // The film's clock: a wait, the splash, the eruption, and round again.
  const [clock, setClock] = useState(preview ? PREVIEW_FROM_S : OPENS_S);
  const way = useMemo(() => cycle(shaft), [shaft]);
  const f = useMemo(() => figures(shaft, way), [shaft, way]);
  const erupts = way.erupts_s !== null;
  const moment = momentAt(shaft, way, clock);

  useFrameLoop(running, (dt) => setClock((c) => (erupts ? (c + dt) % FILM_S : c + dt)));

  /** Another shaft: from the end of its last eruption on. */
  const set = (next: Shaft) => {
    onShaft?.(next);
    setClock(0);
    setRunning(true);
  };
  // A check case's "Set it up": its shaft, up to the eruption.
  useCheckSetting("geyser", (setting) => {
    if (preview || !onShaft) return false;
    const n = (key: "depth_m" | "power_w" | "inflow_m3_s") => settingNumber(setting, key, shaft[key]);
    const eruption: Eruption = setting.eruption === "short" ? "short" : "long";
    set({ depth_m: n("depth_m"), power_w: n("power_w"), inflow_m3_s: n("inflow_m3_s"), eruption });
    setClock(JUMP_S);
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.geyser.play.${key}`, o);
  const minutes = formatNumber(Math.floor((moment.seconds + way.lasts_s) / 60), 0, locale);
  const scene = (
    <ShaftView
      shaft={shaft}
      moment={moment}
      clock={clock}
      height={f.height_m}
      minutes={p("since", { min: minutes })}
      film={
        moment.rate === null
          ? t("experiments.geyser.film.still")
          : t("experiments.geyser.film.faster", { k: formatNumber(moment.rate, 0, locale) })
      }
    />
  );
  if (preview || !onShaft) return scene;

  const say: Say = (key, o) => t(`experiments.geyser.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button
            size="sm"
            disabled={!erupts}
            onClick={() => {
              setClock(JUMP_S);
              setRunning(true);
            }}
          >
            {p("jump")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set(start)}>
            {p("faithful")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ ...start, power_w: WEAK_W })}>
            {p("weak")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WaitChart shaft={shaft} way={way} seconds={moment.seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.geyser.wait.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GeyserControls shaft={shaft} onShaft={set} f={f} status={statusOf(say, shaft, f, moment, locale)} />
        </div>
      </div>
    </WidgetCard>
  );
}
