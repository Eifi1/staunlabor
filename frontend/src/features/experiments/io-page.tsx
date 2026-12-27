import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/io";
import { ExhibitFrame } from "./exhibit-frame";
import { IoComputed, IoModel, IoTrick } from "./io-sections";
import { HeatChart, roundedYears, SceneView } from "./io-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DISTANCE_KM, ECCENTRICITY, figures, LIVES, LOSS, type IoFigures, type Moon } from "./simulate/io";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One lap takes so many seconds; without the neighbours a fading time goes by in so many. */
const LAP_S = 4;
const LIFE_S = 10;
/** Below this share of the Earth's heat the page says no figure. */
const LEAST = 1e-4;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** The digits after the point that leave two figures that count, four at most. */
const digitsOf = (v: number) => (v > 0 ? clamp(1 - Math.floor(Math.log10(v)), [0, 4]) : 0);

/** The page's words, and a number in the reader's language with two figures that count. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.io.play.${key}`, o),
    n: (value: number) => formatNumber(value, digitsOf(value), locale),
  };
}

/**
 * The moon that Jupiter kneads (`experiments.io`): Io's bulge growing and shrinking on an orbit the reader bends, the heat
 * it makes, and how the ellipse fades once the neighbours are taken away, from the browser port (`simulate/io.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function IoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.io as IoRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="io"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.io.at.moon")}</p>
          <p>{t("experiments.io.at.page")}</p>
        </>
      }
      whatHappens={<IoModel />}
      computed={<IoComputed />}
      sweetSpot={<IoTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IoPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Io on its ellipse, kneaded lap after lap, for the overview. */
export function IoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.io as IoRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Moon } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [laps, setLaps] = useState(0);
  useFrameLoop(running, (dt) => setLaps((was) => (was + dt / LAP_S) % 2));
  return <SceneView moon={start} now={figures(start)} laps={laps} held />;
}

/** What the reader is told: how strongly Io is kneaded, or how far its orbit has grown round. */
function useStatus(moon: Moon, now: IoFigures, held: boolean, lives: number): string {
  const { p, n } = useWords();
  if (moon.eccentricity === 0) return p("status.circle");
  if (!held) {
    const years = n(roundedYears(now.years));
    if (lives >= LIVES[1]) return p("status.over", { years });
    const left = Math.exp(-lives);
    return p("status.gone", { years, ellipse: n(100 * left), heat: n(100 * left ** 2) });
  }
  if (now.earths < LEAST) return p("status.least");
  if (now.earths < 1) return p("status.less", { percent: n(100 * now.earths) });
  return p("status.more", { tw: n(now.heat_tw), times: n(now.earths) });
}

/** How far from a circle, how far from Jupiter, and how much of the kneading becomes heat. */
function IoSliders({ moon, onMoon }: { moon: Moon; onMoon: (change: Partial<Moon>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("eccentricity")}
        unit="%"
        value={moon.eccentricity * 100}
        min={ECCENTRICITY[0] * 100}
        max={ECCENTRICITY[1] * 100}
        step={0.01}
        digits={2}
        hint={p("eccentricity_hint")}
        onChange={(v) => onMoon({ eccentricity: clamp(v / 100, ECCENTRICITY) })}
      />
      <SliderField
        label={p("distance")}
        unit="km"
        value={moon.distance_km}
        min={DISTANCE_KM[0]}
        max={DISTANCE_KM[1]}
        step={100}
        digits={0}
        hint={p("distance_hint")}
        readoutClassName="w-36"
        onChange={(v) => onMoon({ distance_km: clamp(v, DISTANCE_KM) })}
      />
      <SliderField
        label={p("loss")}
        unit=""
        value={moon.loss}
        min={LOSS[0]}
        max={LOSS[1]}
        step={0.0001}
        digits={4}
        hint={p("loss_hint")}
        onChange={(v) => onMoon({ loss: clamp(v, LOSS) })}
      />
    </>
  );
}

function IoTiles({ now }: { now: IoFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "heat", label: p("heat_tile"), value: now.heat_tw, digits: digitsOf(now.heat_tw), unit: "TW" },
        { key: "flux", label: p("flux_tile"), value: now.flux_w_m2, digits: digitsOf(now.flux_w_m2), unit: "W/m²" },
        { key: "rise", label: p("rise_tile"), value: now.rise_m, digits: digitsOf(now.rise_m), unit: "m" },
        { key: "swing", label: p("swing_tile"), value: now.swing_km, digits: 0, unit: "km" },
        { key: "lap", label: p("lap_tile"), value: now.lap_h, digits: 1, unit: "h" },
        {
          key: "fade",
          label: p("fade_tile"),
          value: roundedYears(now.fade_years),
          digits: 0,
          unit: p("years_unit"),
        },
      ]}
    />
  );
}

function IoPlay({ start }: { start: Moon }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [moon, setMoon] = useState<Moon>(start);
  const [held, setHeld] = useState(true);
  const [laps, setLaps] = useState(0);
  /** The fading times gone by since the neighbours were taken away. */
  const [lives, setLives] = useState(0);
  const now = figures(moon, lives);
  const status = useStatus(moon, now, held, lives);

  useFrameLoop(running, (dt) => {
    // Europa goes round once in two laps of Io.
    setLaps((was) => (was + dt / LAP_S) % 2);
    if (!held) setLives((was) => Math.min(LIVES[1], was + dt / LIFE_S));
  });

  // Another moon starts with its whole ellipse.
  const change = (part: Partial<Moon>) => {
    setMoon((was) => ({ ...was, ...part }));
    setLives(0);
  };
  // A check case's "Set it up": its orbit, with the neighbours, or without them so many fading times later.
  useCheckSetting("io", (setting) => {
    const after = settingNumber(setting, "lives", 0);
    setMoon({
      distance_km: settingNumber(setting, "distance_km", moon.distance_km),
      eccentricity: settingNumber(setting, "eccentricity", moon.eccentricity),
      loss: settingNumber(setting, "loss", moon.loss),
    });
    setHeld(after === 0);
    setLives(after);
    // The time looked for stands still, or it would be gone at once.
    if (after > 0) setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={laps > 0} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setLaps(0);
              setLives(0);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("neighbours")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={held ? "held" : "gone"}
            onChange={(v: string) => {
              setHeld(v === "held");
              setLives(0);
              if (v === "gone") setRunning(true);
            }}
            options={[
              { value: "held", label: p("held") },
              { value: "gone", label: p("gone") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView moon={moon} now={now} laps={laps} held={held} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HeatChart moon={moon} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.io.chart.heat_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <IoSliders moon={moon} onMoon={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <IoTiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
