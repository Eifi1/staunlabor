import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/eyesteps";
import { ExhibitFrame } from "./exhibit-frame";
import { EyestepsComputed, EyestepsModel, EyestepsTrick } from "./eyesteps-sections";
import { ClimbView, degreesOf, PairView } from "./eyesteps-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BEGUN,
  FLAT,
  generations,
  INTENSITY,
  LIGHT_LOG10,
  look,
  MOST_TRIES,
  PAPER_STEPS,
  response,
  settled,
  tried,
  type Eye,
  type Pair,
  type Setup,
} from "./simulate/eyesteps";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.eyesteps.play.status",
  widest: {
    climbing: { tries: "000", kept: "000", better: "000", any: "000" },
  },
};

/** Blind changes a second. */
const PACE = 60;
/** The run the page opens with; another one draws its seed. */
const FIRST_SEED = 1;
/** The preview starts after so many tries, holds the finished eye so long, s, and begins again. */
const PREVIEW = { from: 200, holds: 5 } as const;

/** A run: both eyes, how fine each saw after every try, and the part of a try the clock is ahead. */
interface Run {
  seed: number;
  pair: Pair;
  ahead: number;
  better: (number | null)[];
  any: (number | null)[];
}

const finest = (s: Setup, eye: Eye) => look(s, eye).finest_deg;

/** A run at its beginning: both strips flat, or both eyes as a check case sets the left one. */
function begun(s: Setup, seed: number, eye: Eye = FLAT): Run {
  return { seed, pair: { ...BEGUN, better: eye }, ahead: 0, better: [finest(s, eye)], any: [finest(s, FLAT)] };
}

const finished = (s: Setup, { pair }: Run) => pair.tries >= MOST_TRIES || settled(s, pair.better);

/** The run so many tries on, or to its end. */
function further(s: Setup, run: Run, tries: number): Run {
  const due = run.ahead + tries;
  let pair = run.pair;
  const [better, any] = [[...run.better], [...run.any]];
  for (let k = 1; k <= due && pair.tries < MOST_TRIES && !settled(s, pair.better); k += 1) {
    pair = tried(s, pair, run.seed);
    better.push(finest(s, pair.better));
    any.push(finest(s, pair.any));
  }
  return { seed: run.seed, pair, ahead: due % 1, better, any };
}

/**
 * How chance makes an eye (`experiments.eyesteps`): two flat strips of light-sensitive cells
 * meet the same blind changes, one keeps what lets it see more finely, the other keeps all.
 * From the browser port (`simulate/eyesteps.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function EyestepsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.eyesteps as Setup | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="eyesteps"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.eyesteps.at.strips")}</p>
          <p>{t("experiments.eyesteps.at.rule")}</p>
        </>
      }
      whatHappens={<EyestepsModel />}
      computed={<EyestepsComputed />}
      sweetSpot={<EyestepsTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EyestepsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two eyes side by side, one climbing, one astray, again and again, for the overview. */
export function EyestepsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  if (!defaults.data) return <PreviewPending />;
  return <EyestepsRound setup={defaults.data.eyesteps as Setup} paused={paused} />;
}

function EyestepsRound({ setup, paused }: PreviewProps & { setup: Setup }) {
  const { running } = useRunning({ preview: true, paused });
  const first = () => ({ run: further(setup, begun(setup, FIRST_SEED), PREVIEW.from), held: 0 });
  const [round, setRound] = useState(first);
  useFrameLoop(running, (dt) =>
    setRound(({ run, held }) => {
      if (!finished(setup, run)) return { run: further(setup, run, dt * PACE), held };
      return held < PREVIEW.holds ? { run, held: held + dt } : first();
    }),
  );
  return <PairView setup={setup} better={round.run.pair.better} any={round.run.pair.any} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how far both eyes are, and once the left one is done, whether a lens would help it on. */
function statusOf(p: Say, setup: Setup, run: Run, locale: string): string {
  const { better, any, tries, kept } = run.pair;
  const says = {
    tries: formatNumber(tries, 0, locale),
    kept: formatNumber(kept, 0, locale),
    better: degreesOf(finest(setup, better), locale),
    any: degreesOf(finest(setup, any), locale),
  };
  const done = settled(setup, better);
  if (tries === 0) {
    if (done) return p("status.set_done", says);
    return p(better.narrowed + better.lens > 0 ? "status.set" : "status.flat", says);
  }
  if (!done) return p(tries >= MOST_TRIES ? "status.spent" : "status.climbing", says);
  const helped = !setup.lens && !settled({ ...setup, lens: true }, better);
  return [p("status.done", says), ...(helped ? [p("status.helped")] : [])].join(" ");
}

function EyestepsReadings({ setup, pair }: { setup: Setup; pair: Pair }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eyesteps.play.${key}`);
  const better = look(setup, pair.better);
  const any = finest(setup, pair.any);
  const fine = (key: string, value: number | null): Tile => ({
    key,
    label: p(key),
    value,
    digits: value !== null && value < 10 ? 1 : 0,
    unit: "°",
  });
  return (
    <Figures
      tiles={[
        fine("finest_better", better.finest_deg),
        fine("finest_any", any),
        fine("angle", better.angle_deg),
        { key: "kept", label: p("kept"), value: pair.kept, digits: 0 },
        { key: "took", label: p("took"), value: generations(pair.kept, setup.intensity), digits: 0 },
        { key: "response", label: p("response"), value: 100 * response(setup.intensity), digits: 4, unit: "%" },
        { key: "paper", label: p("paper"), value: generations(PAPER_STEPS, setup.intensity), digits: 0 },
      ]}
    />
  );
}

/** What may change, how bright it is, and how strictly is chosen. */
function EyestepsSettings({
  setup,
  onLens,
  onLight,
  onIntensity,
}: {
  setup: Setup;
  onLens: (lens: boolean) => void;
  onLight: (log10: number) => void;
  onIntensity: (intensity: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.eyesteps.play.${key}`);
  const within = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
  return (
    <>
      <ToggleGroup<string>
        label={p("changes")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.lens ? "lens" : "opening"}
        onChange={(value) => onLens(value === "lens")}
        options={["lens", "opening"].map((value) => ({ value, label: p(`change.${value}`) }))}
      />
      <SliderField
        label={p("light")}
        unit={p("photons")}
        value={Math.round(10 ** setup.light_log10)}
        min={10 ** LIGHT_LOG10[0]}
        max={10 ** LIGHT_LOG10[1]}
        step={1}
        digits={0}
        log
        // Nine digits; from `md` up the calculator stands in the box as well.
        readoutClassName="w-48 md:w-56"
        hint={p("light_hint")}
        onChange={(v) => onLight(within(Math.log10(Math.max(v, 1)), LIGHT_LOG10))}
      />
      <SliderField
        label={p("intensity")}
        unit="%"
        value={100 * setup.intensity}
        min={100 * INTENSITY[0]}
        max={100 * INTENSITY[1]}
        step={0.1}
        digits={2}
        log
        hint={p("intensity_hint")}
        onChange={(v) => onIntensity(within(v / 100, INTENSITY))}
      />
    </>
  );
}

function EyestepsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState(start);
  const [run, setRun] = useState(() => begun(start, FIRST_SEED));
  const ended = finished(setup, run);
  const climbing = running && !ended;

  useFrameLoop(climbing, (dt) => setRun((r) => further(setup, r, dt * PACE)));

  /** Both strips flat again, under these conditions; the clock stays as it is. */
  const anew = (next: Setup, seed: number, eye?: Eye) => {
    setSetup(next);
    setRun(begun(next, seed, eye));
  };

  // A check case's "Set it up": the conditions, and the left eye as it is named.
  useCheckSetting("eyesteps", (setting) => {
    setRunning(false);
    const next = {
      light_log10: settingNumber(setting, "light_log10", setup.light_log10),
      lens: settingNumber(setting, "lens", 1) > 0,
      intensity: settingNumber(setting, "intensity", setup.intensity),
    };
    const eye = { narrowed: settingNumber(setting, "narrowed", 0), lens: settingNumber(setting, "strength", 0) };
    anew(next, FIRST_SEED, eye);
    return true;
  });

  const p: Say = (key, o) => t(`experiments.eyesteps.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={climbing}
            onRunningChange={(on) => {
              if (on && ended) anew(setup, run.seed);
              setRunning(on);
            }}
            started={run.pair.tries > 0 && !ended}
          />
          <RestartButton onClick={() => anew(setup, run.seed)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("shuffle")}
            variant="secondary"
            onClick={() => {
              anew(setup, Math.floor(Math.random() * 2 ** 32));
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <StatusLine room={ROOM} className="min-h-16 text-sm md:min-h-10 font-medium text-primary">
            {statusOf(p, setup, run, locale)}
          </StatusLine>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PairView setup={setup} better={run.pair.better} any={run.pair.any} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ClimbView better={run.better} any={run.any} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.eyesteps.climb.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EyestepsSettings
            setup={setup}
            // The eyes stay as they are: a lens may come to a finished pinhole.
            onLens={(lens) => setSetup({ ...setup, lens })}
            onLight={(light_log10) => anew({ ...setup, light_log10 }, run.seed)}
            onIntensity={(intensity) => setSetup({ ...setup, intensity })}
          />
          <EyestepsReadings setup={setup} pair={run.pair} />
        </div>
      </div>
    </WidgetCard>
  );
}
