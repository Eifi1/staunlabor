import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { QuakeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/quake";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { QuakeComputed, QuakeModel, QuakeTrick } from "./quake-sections";
import { arrived, MapView, micrometres, RecordsView } from "./quake-views";
import {
  DEEPEST_KM,
  MAP_EAST_KM,
  MAP_NORTH_KM,
  VP_KM_S,
  VS_KM_S,
  figures,
  type Quake,
  type QuakeFigures,
} from "./simulate/quake";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The quake's seconds that pass in one of the reader's: five, so the S wave reaches Davos in some 8 s. */
const SPEED = 5;
/** The preview's rest at the end, in the quake's seconds, before the waves run again. */
const REST_S = 15;
/** The sliders' ends: the magnitude, the P and the S wave's speeds in km/s. */
const MAGNITUDE = { lowest: 0, highest: 6.5 } as const;
const VP = { lowest: 5.5, highest: 7 } as const;
const VS = { lowest: 2.8, highest: 4.2 } as const;
/** How the lags are read: exactly, or to the nearest second. */
const READINGS = [0, 1] as const;
/** Where a random quake may strike: within the map, clear of its edges. */
const RANDOM = { east: 150, north: 95, deepest: 25, least: 2, most: 5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The seismograms' span: ten seconds past the last S wave, rounded up to ten. */
function endOf(shown: QuakeFigures): number {
  return 10 * Math.ceil((shown.last_s_s + 4) / 10);
}

function quakeOf(start: QuakeRequest): Quake {
  return { ...start };
}

/** The quake a check case asks for, over the reader's. */
function quakeFrom(current: Quake, setting: CheckSetting): Quake {
  const n = (key: keyof Quake) => settingNumber(setting, key, current[key]);
  return {
    east_km: n("east_km"),
    north_km: n("north_km"),
    depth_km: n("depth_km"),
    magnitude: n("magnitude"),
    vp_km_s: n("vp_km_s"),
    vs_km_s: n("vs_km_s"),
    reading_s: n("reading_s"),
  };
}

/**
 * Where did the earth shake? (`experiments.quake`): a quake under the map of
 * Switzerland, its P and S waves running to three stations of the Swiss
 * network, their seismograms, and the circles their lags give, from the
 * browser port (`simulate/quake.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function QuakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.quake as QuakeRequest | undefined) ?? null;
  const [chosen, setQuake] = useState<Quake | null>(null);
  const quake = chosen ?? (start ? quakeOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="quake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.quake.at.quake")}</p>
          <p>{t("experiments.quake.at.record")}</p>
          <p>{t("experiments.quake.at.page")}</p>
        </>
      }
      whatHappens={<QuakeModel />}
      computed={<QuakeComputed />}
      sweetSpot={<QuakeTrick quake={start ? quakeOf(start) : null} />}
    >
      {defaults.isPending || !quake ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QuakePlay quake={quake} onQuake={setQuake} />
      )}
    </ExhibitFrame>
  );
}

/** The waves of the page's quake running to the three stations, again and again, for the overview. */
export function QuakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quake as QuakeRequest | undefined;
  return start ? <QuakePlay quake={quakeOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the waves are, and what the stations have found so far. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  quake: Quake,
  shown: QuakeFigures,
  clock: number,
  locale: string,
): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.quake.play.status.${key}`, o);
  const n = (v: number, d: number) => formatNumber(v, d, locale);
  const place = (code: string) => t(`experiments.quake.stations.${code}`);
  const circles = arrived(shown, clock);
  if (circles.length === 0) {
    const felt = shown.readings.filter((r) => r.p_s <= clock).sort((a, b) => a.p_s - b.p_s);
    return felt.length === 0 ? s("waiting") : s("p", { station: place(felt[0].code) });
  }
  if (circles.length === 1) {
    const [r] = circles;
    return s("one", { station: place(r.code), lag: n(r.read_lag_s, 1), km: n(r.distance_km, 1) });
  }
  if (circles.length === 2) return s("two");
  const values = { depth: n(shown.located.depth_km, 1), ml: n(shown.magnitude, 1), miss: n(shown.miss_km, 1) };
  return quake.reading_s > 0 ? s("read", values) : s("found", values);
}

/** How the lags are read, above the views. */
function QuakeChoices({ quake, onQuake }: { quake: Quake; onQuake: (next: Quake) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.quake.play.${key}`);
  return (
    <ToggleGroup
      label={p("reading")}
      labelPlacement="above"
      size="sm"
      value={String(quake.reading_s)}
      onChange={(v: string) => onQuake({ ...quake, reading_s: Number(v) })}
      options={READINGS.map((r) => ({ value: String(r), label: p(r === 0 ? "exact" : "seconds") }))}
    />
  );
}

/** The depth, the magnitude and the speeds, the status and the figures, in the column beside the views. */
function QuakeControls({
  quake,
  onQuake,
  shown,
  clock,
}: {
  quake: Quake;
  onQuake: (next: Quake) => void;
  shown: QuakeFigures;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.quake.play.${key}`, o);
  const n = (v: number, d: number) => formatNumber(v, d, locale);
  const set = (next: Partial<Quake>) => onQuake({ ...quake, ...next });
  return (
    <>
      <SliderField
        label={p("depth")}
        unit="km"
        value={quake.depth_km}
        min={0}
        max={DEEPEST_KM}
        step={0.5}
        digits={1}
        marks={[8, 33]}
        hint={p("depth_hint")}
        onChange={(v) => set({ depth_km: clamp(v, 0, DEEPEST_KM) })}
      />
      <SliderField
        label={p("magnitude")}
        unit=""
        value={quake.magnitude}
        min={MAGNITUDE.lowest}
        max={MAGNITUDE.highest}
        step={0.1}
        digits={1}
        marks={[2.5, 4]}
        hint={p("magnitude_hint")}
        onChange={(v) => set({ magnitude: clamp(v, MAGNITUDE.lowest, MAGNITUDE.highest) })}
      />
      <SliderField
        label={p("vp")}
        unit="km/s"
        value={quake.vp_km_s}
        min={VP.lowest}
        max={VP.highest}
        step={0.01}
        digits={2}
        marks={[VP_KM_S]}
        hint={p("vp_hint")}
        onChange={(v) => set({ vp_km_s: clamp(v, VP.lowest, VP.highest) })}
      />
      <SliderField
        label={p("vs")}
        unit="km/s"
        value={quake.vs_km_s}
        min={VS.lowest}
        max={VS.highest}
        step={0.01}
        digits={2}
        marks={[VS_KM_S]}
        hint={p("vs_hint")}
        onChange={(v) => set({ vs_km_s: clamp(v, VS.lowest, VS.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, quake, shown, clock, locale)}
      </p>
      <Figures
        tiles={[
          ...shown.readings.map((r) => ({
            key: r.code,
            label: t(`experiments.quake.stations.${r.code}`),
            value: r.read_lag_s,
            digits: 2,
            unit: "s",
            note: p("station_note", { km: n(r.distance_km, 1), swing: micrometres(r.amplitude_nm, locale) }),
          })),
          { key: "factor", label: p("factor_tile"), value: shown.factor_km_s, digits: 2, unit: "km/s" },
          { key: "miss", label: p("miss_tile"), value: shown.miss_km, digits: 1, unit: "km" },
          { key: "depth", label: p("depth_tile"), value: shown.located.depth_km, digits: 1, unit: "km" },
          { key: "magnitude", label: p("magnitude_tile"), value: shown.magnitude, digits: 1 },
        ]}
      />
    </>
  );
}

/** A quake somewhere on the map, at a depth and of a size Switzerland knows. */
function randomQuake(current: Quake): Quake {
  const pick = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
  return {
    ...current,
    east_km: Math.round(pick(-RANDOM.east, RANDOM.east)),
    north_km: Math.round(pick(-RANDOM.north, RANDOM.north)),
    depth_km: Math.round(2 * pick(1, RANDOM.deepest)) / 2,
    magnitude: Math.round(10 * pick(RANDOM.least, RANDOM.most)) / 10,
  };
}

function QuakePlay({
  quake,
  onQuake,
  preview = false,
  paused = false,
}: { quake: Quake; onQuake?: (next: Quake) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const shown = figures(quake);
  const end = endOf(shown);
  // The page opens on the whole record; a tap, a random quake or Run plays it from the quake on.
  const [clock, setClock] = useState(preview ? 0 : end);
  // A random quake's place is kept back until the third circle finds it.
  const [hidden, setHidden] = useState(false);
  const now = Math.min(clock, end);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * SPEED) % (end + REST_S));
      return;
    }
    const next = clock + dt * SPEED;
    setClock(Math.min(end, next));
    if (next >= end) setRunning(false);
  });

  /** A new quake, played from its first moment, or at once to its end for a reader who asked for reduced motion. */
  const strike = (next: Quake, keep: boolean) => {
    setHidden(keep);
    onQuake?.(next);
    const moves = startsRunning();
    setClock(moves ? 0 : endOf(figures(next)));
    setRunning(moves);
  };
  /** A change that is no new quake: the clock stays, within the new record. */
  const change = (next: Quake) => {
    setHidden(false);
    onQuake?.(next);
  };

  // A check case's "Set it up": its quake, the whole record shown.
  useCheckSetting("quake", (setting) => {
    if (preview || !onQuake) return false;
    const next = quakeFrom(quake, setting);
    change(next);
    setRunning(false);
    setClock(endOf(figures(next)));
    return true;
  });

  const star = !hidden || arrived(shown, now).length === 3;
  if (preview || !onQuake) return <MapView quake={quake} shown={shown} clock={now} end={end} star />;

  const p = (key: string) => t(`experiments.quake.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={now > 0 && now < end}
            onRunningChange={(next) => {
              if (next && now >= end) setClock(0);
              setRunning(next);
            }}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("random")}
            variant="secondary"
            onClick={() => strike(randomQuake(quake), true)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <QuakeChoices quake={quake} onQuake={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <MapView
              quake={quake}
              shown={shown}
              clock={now}
              end={end}
              star={star}
              onPlace={(east, north) =>
                strike(
                  {
                    ...quake,
                    east_km: clamp(east, -MAP_EAST_KM, MAP_EAST_KM),
                    north_km: clamp(north, -MAP_NORTH_KM, MAP_NORTH_KM),
                  },
                  false,
                )
              }
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <RecordsView shown={shown} clock={now} end={end} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.quake.records.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <QuakeControls quake={quake} onQuake={change} shown={shown} clock={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
