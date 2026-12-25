import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PistolshrimpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pistolshrimp";
import { ExhibitFrame } from "./exhibit-frame";
import { digitsOf } from "./pistolshrimp-film";
import { PistolshrimpComputed, PistolshrimpModel, PistolshrimpTrick } from "./pistolshrimp-sections";
import { SnapView, StripsChart } from "./pistolshrimp-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEPTHS_M,
  figures,
  run,
  SPEEDS_M_S,
  VAPOUR_PA,
  WIDTHS_US,
  type PistolshrimpFigures,
  type Snap,
} from "./simulate/pistolshrimp";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A snap's film lasts this long, whatever the snap takes, s; the preview begins later in it and rests at its end. */
const FILM_S = 6;
const PREVIEW_FROM_S = 2.1;
const PREVIEW_REST_S = 2;

/** The buttons' snaps: the page's, changed in one thing. */
const SNAPS = [
  ["page", {}],
  ["slow", { speed_m_s: 12 }],
  ["fast", { speed_m_s: 25 }],
  ["deep", { depth_m: 15 }],
] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The shrimp with the bang (`experiments.pistolshrimp`): a snapping shrimp's claw shuts, its jet pulls a bubble into the
 * water and the bubble bangs as it falls in, from the browser port (`simulate/pistolshrimp.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PistolshrimpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pistolshrimp as PistolshrimpRequest | undefined) ?? null;
  const [chosen, setSnap] = useState<Snap | null>(null);
  const snap = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="pistolshrimp"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pistolshrimp.at.shrimp")}</p>
          <p>{t("experiments.pistolshrimp.at.page")}</p>
        </>
      }
      whatHappens={<PistolshrimpModel />}
      computed={<PistolshrimpComputed />}
      sweetSpot={<PistolshrimpTrick />}
    >
      {defaults.isPending || !snap || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PistolshrimpPlay start={start} snap={snap} onSnap={setSnap} />
      )}
    </ExhibitFrame>
  );
}

/** The page's snap, again and again, for the overview. */
export function PistolshrimpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pistolshrimp as PistolshrimpRequest | undefined;
  return start ? <PistolshrimpPlay start={start} snap={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told once the snap is over: a bang or none, and why. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  snap: Snap,
  shown: PistolshrimpFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pistolshrimp.play.status.${key}`, values);
  const largest = n((shown.largest_m ?? 0) * 1000, 2);
  if (shown.ending === "bang") {
    const us = (seconds: number | null) => n((seconds ?? 0) * 1e6, 0);
    return s("bang", { largest, fall: us(shown.fall_s), lasts: us(shown.lasts_s) });
  }
  if (shown.ending === "gentle") return s("gentle", { largest });
  const quiet = s("none", { lowest: n(shown.lowest_pa / 1000, 1), vapour: n(VAPOUR_PA / 1000, 0) });
  if (snap.depth_m === 0 || shown.deepest_m === null) return quiet;
  return `${quiet} ${s("too_deep", { deepest: n(shown.deepest_m, 2) })}`;
}

/** The snap's sliders, what is heard and the figures, in the column beside the views. */
function PistolshrimpControls({
  snap,
  onSnap,
  shown,
  status,
}: {
  snap: Snap;
  onSnap: (next: Snap) => void;
  shown: PistolshrimpFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pistolshrimp.play.${key}`);
  const sliders = [
    { key: "speed", of: "speed_m_s", unit: "m/s", ends: SPEEDS_M_S, step: 0.5, digits: 1 },
    { key: "width", of: "width_us", unit: "µs", ends: WIDTHS_US, step: 10, digits: 0 },
    { key: "depth", of: "depth_m", unit: "m", ends: DEPTHS_M, step: 0.5, digits: 1 },
  ] as const;
  /** A figure in its unit with as many digits as it needs, or none where there is no bubble. */
  const tile = (key: string, value: number | null, per: number, unit: string) => {
    const scaled = value === null ? null : value * per;
    return { key, label: p(key), value: scaled, digits: digitsOf(scaled), unit };
  };
  return (
    <>
      {sliders.map(({ key, of, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={snap[of]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onSnap({ ...snap, [of]: clamp(v, ends) })}
        />
      ))}
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          tile("lowest", shown.lowest_pa, 1e-3, "kPa"),
          tile("largest", shown.largest_m, 1e3, "mm"),
          tile("fall", shown.fall_s, 1e6, "µs"),
          tile("rayleigh", shown.rayleigh_s, 1e6, "µs"),
          tile("wall", shown.wall_m_s, 1, "m/s"),
          tile("energy", shown.energy_j, 1e3, "mJ"),
          tile("ship", shown.ship_s, 1e3, "ms"),
          tile("deepest", shown.deepest_m, 1, "m"),
        ]}
      />
    </>
  );
}

function PistolshrimpPlay({
  start,
  snap,
  onSnap,
  preview = false,
  paused = false,
}: { start: Snap; snap: Snap; onSnap?: (next: Snap) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const { moments, shown } = useMemo(() => {
    const seen = run(snap);
    return { moments: seen, shown: figures(snap, seen) };
  }, [snap]);
  // For a reader who asked for reduced motion the snap is over at once; its Run button plays it.
  const [clock, setClock] = useState(() => (preview ? PREVIEW_FROM_S : startsRunning() ? 0 : FILM_S));
  const over = clock >= FILM_S;
  useFrameLoop(running && (preview || !over), (dt) =>
    setClock(preview && clock > FILM_S + PREVIEW_REST_S ? 0 : clock + dt),
  );
  const done = Math.min(1, clock / FILM_S);

  /** A new snap, played from the start. */
  const change = (next: Snap) => {
    onSnap?.(next);
    const plays = startsRunning();
    setClock(plays ? 0 : FILM_S);
    setRunning(plays);
  };

  // A check case's "Set it up": its snap.
  useCheckSetting("pistolshrimp", (setting) => {
    if (preview || !onSnap) return false;
    const n = (key: keyof Snap) => settingNumber(setting, key, snap[key]);
    change({ speed_m_s: n("speed_m_s"), width_us: n("width_us"), depth_m: n("depth_m") });
    return true;
  });

  const scene = <SnapView snap={snap} moments={moments} shown={shown} done={done} />;
  if (preview || !onSnap) return scene;

  const p = (key: string) => t(`experiments.pistolshrimp.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) setClock(0);
              setRunning(on);
            }}
            started={clock > 0 && !over}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {SNAPS.map(([key, changed]) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => change({ ...start, ...changed })}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <StripsChart moments={moments} shown={shown} done={done} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pistolshrimp.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PistolshrimpControls
            snap={snap}
            onSnap={change}
            shown={shown}
            status={over ? statusOf(t, snap, shown, locale) : p("status.running")}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
