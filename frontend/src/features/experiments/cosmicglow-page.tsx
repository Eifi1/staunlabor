import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CosmicglowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cosmicglow";
import { CosmicglowComputed, CosmicglowModel, CosmicglowTrick } from "./cosmicglow-sections";
import { FirasChart, GlowView, kelvinDigits, waveOf } from "./cosmicglow-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, LEAST_GUESS, MOST_GUESS, TODAY, type CosmicFigures, type Look } from "./simulate/cosmicglow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.cosmicglow.play.status",
  widest: {
    glowing: { temperature: "0'000" },
    infrared: { temperature: "00.0" },
  },
};

/** The run from the clearing to today, s: every second space grows by the same factor; the overview's rests at the end. */
const FILM_S = 14;
const REST_S = 3;
/** Nearer to today than this is today: a slider or a clock ends a rounding short of it. */
const NEARLY = 0.01;
/** Below this the curve hides its distance from the points, %: a tenth of the drawn line. */
const FITS_PERCENT = 0.1;

const clamp = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));

/** The stretch the page takes: within the bounds, and today where it is all but reached. */
const stretchFrom = (value: number) => (value > TODAY - NEARLY ? TODAY : Math.max(1, value));

/** Space, `dt` seconds of the run later. */
const grown = (stretch: number, dt: number) => stretchFrom(stretch * TODAY ** (dt / FILM_S));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.cosmicglow.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The oldest light (`experiments.cosmicglow`): the glow of the young universe, stretched with space until it was microwaves,
 * from the browser port (`simulate/cosmicglow.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function CosmicglowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cosmicglow as CosmicglowRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cosmicglow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cosmicglow.at.sky")}</p>
          <p>{t("experiments.cosmicglow.at.task")}</p>
        </>
      }
      whatHappens={<CosmicglowModel />}
      computed={<CosmicglowComputed />}
      sweetSpot={<CosmicglowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CosmicglowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Space growing from the clearing to today, over and over, for the overview. */
export function CosmicglowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cosmicglow as CosmicglowRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Look } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => (was + dt) % (FILM_S + REST_S)));
  return <GlowView shown={figures({ ...start, stretch: grown(1, Math.min(seconds, FILM_S)) })} />;
}

/** A count of a thousand million or a million and more in words' units, else plain. */
function countOf(photons: number): { value: number; digits: number; unit?: "milliard" | "million" } {
  if (photons >= 1e9) return { value: photons / 1e9, digits: photons >= 1e11 ? 0 : 1, unit: "milliard" };
  if (photons >= 1e6) return { value: photons / 1e6, digits: photons >= 1e8 ? 0 : 1, unit: "million" };
  return { value: photons, digits: 0 };
}

function GlowTiles({ shown }: { shown: CosmicFigures }) {
  const { p } = useWords();
  const wave = waveOf(shown.peak_m);
  const count = countOf(shown.photons_cm3);
  const age = shown.age_yr / 1e6;
  return (
    <Figures
      tiles={[
        {
          key: "temperature",
          label: p("temperature_tile"),
          value: shown.temperature_k,
          digits: kelvinDigits(shown.temperature_k),
          unit: "K",
        },
        {
          key: "age",
          label: p("age_tile"),
          value: age,
          digits: age < 10 ? 2 : age < 100 ? 1 : 0,
          unit: p("million_years"),
        },
        { key: "wave", label: p("wave_tile"), value: wave.value, digits: wave.digits, unit: wave.unit },
        {
          key: "photons",
          label: p("photons_tile"),
          value: count.value,
          digits: count.digits,
          unit: count.unit ? p(count.unit) : undefined,
        },
      ]}
    />
  );
}

/** The measured points, and the black body the reader lays over them. */
function MeasureCard({ look, misfit, onGuess }: { look: Look; misfit: number; onGuess: (kelvin: number) => void }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  return (
    <WidgetCard title={p("measure_title")} hint={p("measure_hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FirasChart guessK={look.guess_k} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cosmicglow.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("guess")}
            unit="K"
            value={look.guess_k}
            min={LEAST_GUESS}
            max={MOST_GUESS}
            step={0.005}
            digits={3}
            hint={p("guess_hint")}
            onChange={(v) => onGuess(clamp(v, LEAST_GUESS, MOST_GUESS))}
          />
          <p className="text-sm font-medium text-primary">
            {p(misfit < FITS_PERCENT ? "fits" : "misses", { kelvin: n(look.guess_k, 3), misfit: n(misfit, 1) })}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}

function CosmicglowPlay({ start }: { start: Look }) {
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [look, setLook] = useState<Look>(start);
  const shown = useMemo(() => figures(look), [look]);
  const setStretch = (stretch: number) => setLook((was) => ({ ...was, stretch }));

  useFrameLoop(running, (dt) => {
    const stretch = grown(look.stretch, dt);
    setStretch(stretch);
    if (stretch === TODAY) setRunning(false);
  });

  // A check case's "Set it up": how far space had grown, or the black body over the points.
  useCheckSetting("cosmicglow", (setting) => {
    setRunning(false);
    setLook({
      stretch: stretchFrom(settingNumber(setting, "stretch", look.stretch)),
      guess_k: settingNumber(setting, "guess", look.guess_k),
    });
    return true;
  });

  /** From the start again where the run has come to today. */
  const go = (on: boolean) => {
    if (on && look.stretch === TODAY) setStretch(1);
    setRunning(on);
  };
  return (
    <>
      <WidgetCard
        title={p("title")}
        hint={p("hint")}
        actions={
          <>
            <RunPauseButton running={running} started={look.stretch > 1 && look.stretch < TODAY} onRunningChange={go} />
            <RestartButton onClick={() => setStretch(1)} onRunningChange={setRunning} />
          </>
        }
      >
        <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
          <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
            <figure className="space-y-2">
              <GlowView shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
            </figure>
          </div>
          <div className={SIDE.column}>
            <StatusLine room={ROOM}>
              {p(`status.${shown.era}`, { temperature: n(shown.temperature_k, kelvinDigits(shown.temperature_k)) })}
            </StatusLine>
            <SliderField
              label={p("stretch")}
              unit="×"
              value={look.stretch}
              min={1}
              max={TODAY}
              step={1}
              digits={1}
              log
              marks={[10, 100]}
              hint={p("stretch_hint")}
              onChange={(v) => {
                setRunning(false);
                setStretch(stretchFrom(v));
              }}
            />
            <GlowTiles shown={shown} />
          </div>
        </div>
      </WidgetCard>
      <MeasureCard
        look={look}
        misfit={shown.misfit_percent}
        onGuess={(guess_k) => setLook((was) => ({ ...was, guess_k }))}
      />
    </>
  );
}
