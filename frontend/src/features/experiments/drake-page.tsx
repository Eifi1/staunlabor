import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, StaticLegend, ToggleGroup, splitPowerOfTen, superscriptNumber, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { DrakeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/drake";
import { DrakeComputed, DrakeModel, DrakeTrick } from "./drake-sections";
import { GREEN_BANK, GUESSED_HUE, MEASURED_HUE, ProductView, useNumbers } from "./drake-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BOUNDS,
  civilizations,
  COLUMNS,
  columnWidth,
  draw,
  expected,
  FACTORS,
  MOST_DRAWS,
  odds,
  SPREADS,
  tally,
  TOP_POWER,
  type Guess,
  type Odds,
} from "./simulate/drake";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Mode = "guess" | "draw";

/** Running, this many draws at a time, twice a second: slow enough to see each last one. */
const BATCH = 25;
const EVERY_S = 0.5;
/** The button that makes many at once. */
const MANY = 1000;
/** The preview starts over after as many draws. */
const PREVIEW_DRAWS = 1000;
/** The factors that are shares are set as "one in so many"; with how many decimals, and which marks. */
const SHARES = {
  planets: { digits: 1, marks: [5, 2, 1] },
  life: { digits: 0, marks: [1] },
  mind: { digits: 0, marks: [1] },
  signal: { digits: 0, marks: [10, 5] },
} as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const guessOf = ({ rate, planets, habitable, life, mind, signal, years }: DrakeRequest): Guess => ({
  rate,
  planets,
  habitable,
  life,
  mind,
  signal,
  years,
});
const powersOf = (guess: Guess) => FACTORS.map((name) => Math.log10(guess[name]));

/** The draws made so far, and what the drawing takes of them. */
function useDraws(seed: number, count: number, spread: number) {
  const shares = useMemo(() => expected(spread), [spread]);
  const columns = useMemo(() => tally(seed, count, spread), [seed, count, spread]);
  const powers = useMemo(() => (count ? draw(seed, count - 1, spread) : null), [seed, count, spread]);
  return { powers, draws: { spread, tally: columns, shares } };
}

/**
 * How many are calling out there (`experiments.drake`): Drake's seven factors multiplied, one guess
 * each or drawn from the ranges they could lie in, from the browser port (`simulate/drake.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DrakePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drake as DrakeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="drake"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.drake.at.seven")}</p>
          <p>{t("experiments.drake.at.nobody")}</p>
        </>
      }
      whatHappens={<DrakeModel />}
      computed={<DrakeComputed />}
      sweetSpot={<DrakeTrick spread={start?.spread ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DrakePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Draw after draw into the columns, for the overview. */
export function DrakePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drake as DrakeRequest | undefined;
  return start ? <PreviewPlay spread={start.spread} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ spread, paused }: { spread: number; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const batches = Math.floor(clock / EVERY_S) % (PREVIEW_DRAWS / BATCH);
  return <ProductView {...useDraws(1, (batches + 1) * BATCH, spread)} />;
}

/** One guess for each factor. */
function GuessSliders({ guess, onChange }: { guess: Guess; onChange: (change: Partial<Guess>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.drake.play.${key}`);
  const share = (name: keyof typeof SHARES) => {
    const { digits, marks } = SHARES[name];
    const [low, high] = BOUNDS[name];
    return (
      <SliderField
        label={p(name)}
        unit=""
        value={1 / guess[name]}
        min={1 / high}
        max={1 / low}
        step={1}
        digits={digits}
        log
        marks={marks}
        hint={p(`${name}_hint`)}
        onChange={(v) => onChange({ [name]: clamp(1 / Math.max(1, Number(v.toFixed(digits))), BOUNDS[name]) })}
      />
    );
  };
  return (
    <>
      <SliderField
        label={p("rate")}
        unit=""
        value={guess.rate}
        min={BOUNDS.rate[0]}
        max={BOUNDS.rate[1]}
        step={1}
        digits={1}
        log
        marks={[1, 3]}
        hint={p("rate_hint")}
        onChange={(v) => onChange({ rate: clamp(v, BOUNDS.rate) })}
      />
      {share("planets")}
      <SliderField
        label={p("habitable")}
        unit=""
        value={guess.habitable}
        min={BOUNDS.habitable[0]}
        max={BOUNDS.habitable[1]}
        step={0.1}
        digits={1}
        log
        marks={[0.4, 1, 5]}
        hint={p("habitable_hint")}
        onChange={(v) => onChange({ habitable: clamp(v, BOUNDS.habitable) })}
      />
      {share("life")}
      {share("mind")}
      {share("signal")}
      <SliderField
        label={p("years")}
        unit=""
        value={guess.years}
        min={BOUNDS.years[0]}
        max={BOUNDS.years[1]}
        step={1}
        digits={0}
        log
        marks={[1000, 1e8]}
        hint={p("years_hint")}
        readoutClassName="w-40"
        onChange={(v) => onChange({ years: clamp(Math.round(v), BOUNDS.years) })}
      />
    </>
  );
}

/** A count for a tile: as it is from a hundredth to ten thousand, else before a power of ten. */
function tileNumber(value: number): { value: number; digits: number; unit?: string } {
  if (value >= 0.01 && value < 1e4) return { value, digits: value < 10 ? 2 : 0 };
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  return { value: mantissa, digits: 1, unit: `·\u00a010${superscriptNumber(exponent)}` };
}

/** What the ranges say, without the chance of the draws. */
function DrakeTiles({ shown }: { shown: Odds }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.drake.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "one", label: p("one_tile"), value: 100 * shown.below_one, digits: 0, unit: "%" },
        { key: "universe", label: p("universe_tile"), value: 100 * shown.below_universe, digits: 0, unit: "%" },
        { key: "median", label: p("median_tile"), ...tileNumber(shown.median) },
        { key: "mean", label: p("mean_tile"), ...tileNumber(shown.mean) },
      ]}
    />
  );
}

/** The play's state: the guesses, the ranges' spread, the draws made; and what the buttons do to it. */
function useDrakePlay(start: DrakeRequest) {
  const { running, setRunning } = useRunning({ initially: false });
  const [mode, setMode] = useState<Mode>("guess");
  const [guess, setGuess] = useState<Guess>(() => guessOf(start));
  const [spread, setSpread] = useState(start.spread);
  const [seed, setSeed] = useState(1);
  const [count, setCount] = useState(0);
  const [waited, setWaited] = useState(0);

  const add = (more: number) => {
    const next = Math.min(MOST_DRAWS, count + more);
    setCount(next);
    if (next >= MOST_DRAWS) setRunning(false);
  };
  useFrameLoop(running && mode === "draw", (dt) => {
    if (waited + dt < EVERY_S) {
      setWaited(waited + dt);
      return;
    }
    setWaited(0);
    add(BATCH);
  });

  // A check case's "Set it up": its seven guesses, or its spread with its draws made at once.
  useCheckSetting("drake", (setting: CheckSetting) => {
    setRunning(false);
    if (setting.mode === "draw") {
      setMode("draw");
      setSpread(settingNumber(setting, "spread", spread));
      setCount(settingNumber(setting, "draws", count));
    } else {
      setMode("guess");
      setGuess((was) => {
        const next = { ...was };
        for (const name of FACTORS) next[name] = settingNumber(setting, name, was[name]);
        return next;
      });
    }
    return true;
  });

  return {
    running,
    mode,
    guess,
    spread,
    seed,
    count,
    add,
    run: setRunning,
    choose: (next: Mode) => {
      setMode(next);
      setRunning(next === "draw" && count === 0 && startsRunning());
    },
    change: (next: Partial<Guess>) => setGuess((was) => ({ ...was, ...next })),
    widen: setSpread,
    again: () => {
      setSeed((was) => was + 1);
      setCount(0);
      setWaited(0);
    },
  };
}

function DrakePlay({ start }: { start: DrakeRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const write = useNumbers();
  const play = useDrakePlay(start);
  const { mode, guess, spread, count } = play;
  const drawing = mode === "draw";
  const drawn = useDraws(play.seed, count, spread);
  const chances = useMemo(() => odds(spread), [spread]);
  const n = civilizations(guess);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.drake.play.${key}`, o);
  const whole = (value: number) => formatNumber(value, 0, locale);

  const status = () => {
    if (!drawing) return p(n < 1 ? "status.under" : "status.guess", { n: write(Math.log10(n)) });
    if (count === 0) return p("status.none");
    const below = drawn.draws.tally.slice(0, COLUMNS - TOP_POWER / columnWidth(spread)).reduce((sum, k) => sum + k, 0);
    return p("status.drawn", {
      draws: whole(count),
      below: whole(below),
      share: whole((100 * below) / count),
      exact: whole(100 * chances.below_one),
    });
  };
  const full = count >= MOST_DRAWS;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        drawing ? (
          <>
            <RunPauseButton running={play.running} started={count > 0} disabled={full} onRunningChange={play.run} />
            <Button
              variant="secondary"
              size="sm"
              disabled={full}
              aria-label={p("one_more")}
              onClick={() => play.add(1)}
            >
              +{whole(1)}
            </Button>
            <Button variant="secondary" size="sm" disabled={full} aria-label={p("many")} onClick={() => play.add(MANY)}>
              +{whole(MANY)}
            </Button>
            <RestartButton onClick={play.again} onRunningChange={play.run} />
          </>
        ) : (
          (["low", "high"] as const).map((which) => (
            <Button key={which} variant="secondary" size="sm" onClick={() => play.change(GREEN_BANK[which])}>
              {p(`bank_${which}`)}
            </Button>
          ))
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={mode}
            onChange={play.choose}
            options={[
              { value: "guess", label: p("mode_guess") },
              { value: "draw", label: p("mode_draw") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {drawing ? <ProductView {...drawn} /> : <ProductView powers={powersOf(guess)} />}
            <figcaption className="text-center text-caption text-muted">
              {p(drawing ? "caption_draw" : "caption_guess")}
            </figcaption>
          </figure>
          <StaticLegend
            entries={[
              { key: "measured", label: p("measured"), color: hue(MEASURED_HUE) },
              { key: "guessed", label: p("guessed"), color: hue(GUESSED_HUE) },
            ]}
          />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status()}
          </p>
          {drawing ? (
            <>
              <SliderField
                label={p("spread")}
                unit=""
                value={spread}
                min={SPREADS[0]}
                max={SPREADS[1]}
                step={1}
                digits={0}
                marks={[0, 10, 50]}
                hint={p("spread_hint")}
                onChange={(v) => play.widen(clamp(Math.round(v), SPREADS))}
              />
              <DrakeTiles shown={chances} />
            </>
          ) : (
            <GuessSliders guess={guess} onChange={play.change} />
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
