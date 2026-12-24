import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, TextLink, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AvalancheRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { AvalancheComputed, AvalancheModel, AvalancheTrick } from "./avalanche-sections";
import { kmh, SlopeView, SpeedChart } from "./avalanche-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/avalanche";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CRACK,
  CRACK_LEAST,
  CRACK_MOST,
  figures,
  FLATTEST_DEG,
  run,
  stateAt,
  STEEPEST_DEG,
  THICKEST_M,
  THINNEST_M,
  type AvalancheFigures,
  type Snowpack,
} from "./simulate/avalanche";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film: the crack runs under the slab, then the whole run in eight seconds, however long it takes. */
const CRACK_S = 0.8;
const RUN_S = 8;
/** The preview's loop: the film and a moment at rest. */
const PREVIEW_LOOP_S = 10.5;
/** What the three buttons set: either side of thirty degrees, and a thick slab that runs as a large avalanche. */
const GENTLE_DEG = 29;
const STEEP_DEG = 31;
const LARGE = { slope_deg: 38, slab_m: 2, friction: CRACK, size: "large" } as const;
const SLF_URL = "https://www.slf.ch";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * When a slope lets go (`experiments.avalanche`): a slab of snow on a weak
 * layer, the pull along the slope against glue and friction; the reader lets
 * the layer crack, and above some thirty degrees the slab goes. From the
 * browser port (`simulate/avalanche.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AvalanchePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.avalanche as AvalancheRequest | undefined) ?? null;
  const [chosen, setSnow] = useState<Snowpack | null>(null);
  const snow = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="avalanche"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.avalanche.at.slab")}</p>
          <p>{t("experiments.avalanche.at.try")}</p>
          <p>
            {t("experiments.avalanche.at.sober")} <TextLink href={SLF_URL}>slf.ch</TextLink>
          </p>
        </>
      }
      whatHappens={<AvalancheModel />}
      computed={<AvalancheComputed />}
      sweetSpot={<AvalancheTrick snow={snow} />}
    >
      {defaults.isPending || !snow ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AvalanchePlay snow={snow} onSnow={setSnow} />
      )}
    </ExhibitFrame>
  );
}

/** The page's slab let go, again and again, for the overview. */
export function AvalanchePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.avalanche as AvalancheRequest | undefined;
  return start ? <AvalanchePlay snow={start} preview paused={paused} /> : <PreviewPending />;
}

const degrees = (deg: number, locale: string) => formatNumber(deg, Number.isInteger(deg) ? 0 : 1, locale);

/** What the reader is told: held, cracking, lying again, on its way, or at rest below. */
function statusOf(
  say: Say,
  snow: Snowpack,
  f: AvalancheFigures,
  at: { clock: number; crack: number; ms: number; done: boolean },
  locale: string,
): string {
  if (at.clock <= 0) return f.holds < 1 ? say("weak") : say("ready", { n: formatNumber(f.holds, 1, locale) });
  if (at.crack < 1) return say("cracking");
  // 31° against 30.96: one digit more where a tenth would say the same angle twice.
  const rest = formatNumber(f.rest_deg, Math.abs(f.rest_deg - snow.slope_deg) < 0.05 ? 2 : 1, locale);
  if (!f.slides) return say("stays", { slope: degrees(snow.slope_deg, locale), rest });
  if (!at.done) return say("slides", { v: kmh(at.ms, locale), rest });
  return say("landed", {
    t: formatNumber(f.run_s, 0, locale),
    m: formatNumber(f.beyond_m, 0, locale),
    v: kmh(f.top_ms, locale),
  });
}

/** The figures as tiles; the speeds only of a slab that slides. */
function tilesOf(p: (key: string) => string, f: AvalancheFigures): Tile[] {
  const tile = (key: string, value: number, digits: number, unit?: string): Tile => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  const layer = [tile("rest", f.rest_deg, 1, "°"), tile("holds", f.holds, 2)];
  if (!f.slides) return [...layer, tile("start", 0, 0, "m/s²"), tile("top", 0, 0, "km/h")];
  return [
    ...layer,
    tile("start", f.start_ms2, 2, "m/s²"),
    tile("top", f.top_ms * 3.6, 0, "km/h"),
    tile("end", f.end_ms * 3.6, 0, "km/h"),
    tile("beyond", f.beyond_m, 0, "m"),
  ];
}

/** The slope, the slab and the two frictions, what is seen and the figures, in the column beside the views. */
function AvalancheControls({
  snow,
  onSnow,
  f,
  status,
}: {
  snow: Snowpack;
  onSnow: (next: Snowpack) => void;
  f: AvalancheFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.avalanche.play.${key}`);
  return (
    <>
      <SliderField
        label={p("slope")}
        unit="°"
        value={snow.slope_deg}
        min={FLATTEST_DEG}
        max={STEEPEST_DEG}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("slope_hint")}
        onChange={(v) => onSnow({ ...snow, slope_deg: clamp(v, FLATTEST_DEG, STEEPEST_DEG) })}
      />
      <SliderField
        label={p("slab")}
        unit="m"
        value={snow.slab_m}
        min={THINNEST_M}
        max={THICKEST_M}
        step={0.1}
        digits={1}
        hint={p("slab_hint")}
        onChange={(v) => onSnow({ ...snow, slab_m: clamp(v, THINNEST_M, THICKEST_M) })}
      />
      <SliderField
        label={p("friction")}
        unit=""
        value={snow.friction}
        min={CRACK_LEAST}
        max={CRACK_MOST}
        step={0.01}
        digits={2}
        marks={[CRACK]}
        hint={p("friction_hint")}
        onChange={(v) => onSnow({ ...snow, friction: clamp(v, CRACK_LEAST, CRACK_MOST) })}
      />
      <ToggleGroup
        label={p("size")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={snow.size}
        onChange={(v: string) => onSnow({ ...snow, size: v === "large" ? "large" : "small" })}
        options={[
          { value: "small", label: p("small") },
          { value: "large", label: p("large") },
        ]}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, f)} />
    </>
  );
}

function AvalanchePlay({
  snow,
  onSnow,
  preview = false,
  paused = false,
}: { snow: Snowpack; onSnow?: (next: Snowpack) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const way = useMemo(() => run(snow), [snow]);
  const f = useMemo(() => figures(snow, way), [snow, way]);
  const ends = f.slides ? CRACK_S + RUN_S : CRACK_S;
  const crack = Math.min(1, clock / CRACK_S);
  const share = clamp((clock - CRACK_S) / RUN_S, 0, 1);
  // At the film's end exactly the run's own time, so that the snow stands.
  const seconds = share >= 1 ? f.run_s : share * f.run_s;
  const [metres, ms] = stateAt(way, seconds);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt) % PREVIEW_LOOP_S);
      return;
    }
    const next = clock + dt;
    setClock(Math.min(next, ends));
    if (next >= ends) setRunning(false);
  });

  /** A new slope or slab: snowed in again, and with `go` cracked at once. */
  const set = (next: Snowpack, go = false) => {
    onSnow?.(next);
    setClock(0);
    setRunning(go);
  };
  // A check case's "Set it up": its slope and slab, cracked.
  useCheckSetting("avalanche", (setting) => {
    if (preview || !onSnow) return false;
    const n = (key: "slope_deg" | "slab_m" | "friction") => settingNumber(setting, key, snow[key]);
    const size = setting.size === "large" ? "large" : "small";
    set({ slope_deg: n("slope_deg"), slab_m: n("slab_m"), friction: n("friction"), size }, true);
    return true;
  });

  const rate = f.run_s / RUN_S;
  const scene = (
    <SlopeView
      snow={snow}
      f={f}
      crack={crack}
      way={metres}
      speed={ms}
      film={
        f.slides
          ? t(`experiments.avalanche.film.${rate >= 1 ? "faster" : "slower"}`, {
              k: formatNumber(rate >= 1 ? rate : 1 / rate, 1, locale),
            })
          : ""
      }
    />
  );
  if (preview || !onSnow) return scene;

  const p = (key: string) => t(`experiments.avalanche.play.${key}`);
  /** Cracked again from the start where the film has ended. */
  const go = (on: boolean) => {
    if (on && clock >= ends) setClock(0);
    setRunning(on);
  };
  const say: Say = (key, o) => t(`experiments.avalanche.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0 && clock < ends} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set({ ...snow, slope_deg: GENTLE_DEG }, true)}>
            {p("gentle")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ ...snow, slope_deg: STEEP_DEG }, true)}>
            {p("steep")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set(LARGE, true)}>
            {p("big")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart way={way} f={f} seconds={seconds} started={clock > CRACK_S} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.avalanche.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AvalancheControls
            snow={snow}
            onSnow={(next) => set(next)}
            f={f}
            status={statusOf(say, snow, f, { clock, crack, ms, done: share >= 1 }, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
