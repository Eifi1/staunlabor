import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CricketRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CricketComputed, CricketModel, CricketTrick } from "./cricket-sections";
import { useCricketSound } from "./cricket-sound";
import { CricketView, RateChart } from "./cricket-views";
import { CHECKS } from "./checks/cricket";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  chirps,
  figures,
  LINES,
  RECIPES,
  TEMP_C,
  type CricketFigures,
  type Recipe,
  type Setup,
  type Singer,
} from "./simulate/cricket";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SINGERS = Object.keys(LINES) as Singer[];
const RECIPE_KEYS = Object.keys(RECIPES) as Recipe[];
/** An unknown evening's temperature, whole degrees Celsius: the cricket sings at every one; under 18 the status says that no recording
 *  was so cool. */
const UNKNOWN_C = { lowest: 12, highest: 30 } as const;
/** From this error on, °C, the status says the recipe does not suit the cricket: above the right recipes' own. */
const WRONG_C = 1.5;
/** The preview holds the finished count this long, seconds, before it begins anew; it starts this far in. */
const PREVIEW = { rest: 2, from: 3 } as const;

const isSinger = (v: unknown): v is Singer => typeof v === "string" && Object.hasOwn(LINES, v);
const isRecipe = (v: unknown): v is Recipe => typeof v === "string" && Object.hasOwn(RECIPES, v);

/** The evening, cricket and recipe a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    temp_c: settingNumber(setting, "temp_c", current.temp_c),
    singer: isSinger(setting.singer) ? setting.singer : current.singer,
    recipe: isRecipe(setting.recipe) ? setting.recipe : current.recipe,
  };
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.cricket.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** A recipe's counting time, with a decimal only where it has one. */
const timeDigits = (seconds: number) => (Number.isInteger(seconds) ? 0 : 1);

/**
 * The cricket thermometer (`experiments.cricket`): the reader counts a cricket's chirps, adds the recipe's
 * number and compares with the thermometer, from the browser port (`simulate/cricket.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CricketPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cricket as CricketRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cricket"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cricket.at.sings")}</p>
          <p>{t("experiments.cricket.at.count")}</p>
        </>
      }
      whatHappens={<CricketModel />}
      computed={<CricketComputed />}
      sweetSpot={<CricketTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CricketPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cricket counted for its seven seconds, again and again, for the overview. */
export function CricketPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cricket as CricketRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  const [long] = RECIPES[start.recipe];
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (long + PREVIEW.rest)));
  return <CricketView setup={start} shown={figures(start)} seconds={Math.min(clock, long)} />;
}

/** What the reader is told: how long to count, then what the count reads and what the thermometer shows. */
function useStatus(setup: Setup, shown: CricketFigures, seconds: number, hidden: boolean): string {
  const { p, n } = useWords();
  const [long, add, scale] = RECIPES[setup.recipe];
  const temp = n(setup.temp_c, 1);
  if (shown.reading_c === null || shown.reading_f === null || shown.error_c === null) {
    return p("status.silent", { temp });
  }
  if (hidden || seconds < long) {
    return p(seconds > 0 ? "status.counting" : "status.ready", { s: n(long, timeDigits(long)) });
  }
  const reading =
    scale === "C" ? `${n(shown.reading_c, 0)} °C` : p("in_f", { f: n(shown.reading_f, 0), c: n(shown.reading_c, 1) });
  return [
    p("status.done", { count: String(shown.count), add: String(add), reading, temp }),
    Math.abs(shown.error_c) >= WRONG_C ? p("status.wrong") : "",
    shown.below ? p("status.below") : "",
    shown.beyond ? p("status.beyond") : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Who sings, and by which recipe the count is read, with a word on where that recipe comes from. */
function CricketChoices({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p, n } = useWords();
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("singer")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.singer}
        onChange={(singer: Singer) => onChange({ singer })}
        options={SINGERS.map((value) => ({ value, label: p(`singers.${value}`) }))}
      />
      <ToggleGroup
        label={p("recipe")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.recipe}
        onChange={(recipe: Recipe) => onChange({ recipe })}
        options={RECIPE_KEYS.map((value) => {
          const [seconds, add, scale] = RECIPES[value];
          const s = n(seconds, timeDigits(seconds));
          return { value, label: p("option", { s, add: String(add), scale: `°${scale}` }) };
        })}
      />
      <p className="text-caption text-muted">{p(`who.${setup.recipe}`)}</p>
    </div>
  );
}

/** `hidden`: an unknown evening still being counted, whose figures would give the temperature away; `done`: the
 *  counting time is up. */
function CricketTiles({
  singer,
  shown,
  seconds,
  hidden,
  done,
}: {
  singer: Singer;
  shown: CricketFigures;
  seconds: number;
  hidden: boolean;
  done: boolean;
}) {
  const { p } = useWords();
  const unread = !shown.sings ? p("silent") : done ? undefined : p("later");
  const secret = hidden ? p("self") : undefined;
  return (
    <Figures
      tiles={[
        {
          key: "count",
          label: p("count_tile"),
          value: hidden ? null : chirps(shown.rate_min, seconds),
          digits: 0,
          note: secret,
        },
        {
          key: "reading",
          label: p("reading_tile"),
          value: done ? shown.reading_c : null,
          digits: 1,
          unit: "°C",
          note: unread,
        },
        {
          key: "error",
          label: p("error_tile"),
          value: done ? shown.error_c : null,
          digits: 1,
          unit: "°C",
          note: unread,
        },
        {
          key: "rate",
          label: p("rate_tile"),
          value: hidden ? null : shown.rate_min,
          digits: 0,
          note: hidden ? p("later") : undefined,
        },
        {
          key: "steady",
          label: p("steady_tile"),
          value: hidden ? null : shown.steady_min,
          digits: 0,
          note: hidden ? p("later") : undefined,
        },
        { key: "worth", label: p("worth_tile"), value: shown.worth_c, digits: 2, unit: "°C" },
        // The spread is of Walker's crickets from Ohio, the eastern ones.
        ...(singer === "east"
          ? [{ key: "spread", label: p("spread_tile"), value: shown.spread_c, digits: 1, unit: "°C" }]
          : []),
      ]}
    />
  );
}

function CricketPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The cricket waits, so that the reader is ready to count.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const [unknown, setUnknown] = useState(false);
  const [soundOn, setSound] = useState(false);
  const sound = useCricketSound(soundOn);
  const shown = figures(setup);
  const [long] = RECIPES[setup.recipe];
  const done = seconds >= long;
  const hidden = unknown && !done;
  const status = useStatus(setup, shown, seconds, hidden);

  useFrameLoop(running, (dt) => {
    const next = Math.min(seconds + dt, long);
    if (chirps(shown.rate_min, next) > chirps(shown.rate_min, seconds)) sound.chirp(shown.pulses, shown.pulse_rate_s);
    setSeconds(next);
    if (next < long) return;
    setRunning(false);
    setUnknown(false);
  });

  /** Another evening, cricket or recipe: the count begins anew; a running one goes on from its start. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  // A check case's "Set it up": counted at once, or, for a reader who asked for reduced motion, already counted.
  useCheckSetting("cricket", (setting) => {
    const next = setupFrom(setup, setting);
    const moves = startsRunning();
    setSetup(next);
    setUnknown(false);
    setSeconds(moves ? 0 : RECIPES[next.recipe][0]);
    setRunning(moves);
    return true;
  });

  /** An evening the reader does not know; it starts for a reduced-motion reader too, who asked to count it. */
  const draw = () => {
    const { lowest, highest } = UNKNOWN_C;
    change({ temp_c: lowest + Math.floor(Math.random() * (highest - lowest + 1)) });
    setUnknown(true);
    setRunning(true);
  };

  const run = (on: boolean) => {
    if (on && done) setSeconds(0);
    setRunning(on);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={seconds > 0 && !done} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <IconAction icon={Dices} label={p("dice")} onClick={draw} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <CricketChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CricketView setup={setup} shown={shown} seconds={Math.min(seconds, long)} hidden={hidden} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RateChart setup={setup} shown={shown} hidden={hidden} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cricket.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {hidden ? (
            <div className="space-y-2">
              <p className="text-sm text-muted">{p("hidden")}</p>
              <Button variant="secondary" size="sm" onClick={() => setUnknown(false)}>
                {p("show")}
              </Button>
            </div>
          ) : (
            <SliderField
              label={p("temp")}
              unit="°C"
              value={setup.temp_c}
              min={TEMP_C[0]}
              max={TEMP_C[1]}
              step={0.5}
              digits={1}
              hint={p("temp_hint")}
              onChange={(v) => change({ temp_c: Math.min(TEMP_C[1], Math.max(TEMP_C[0], v)) })}
            />
          )}
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SoundSwitch checked={soundOn} onChange={setSound} available={sound.available} hint={p("sound_hint")} />
          <CricketTiles singer={setup.singer} shown={shown} seconds={seconds} hidden={hidden} done={done} />
        </div>
      </div>
    </WidgetCard>
  );
}
