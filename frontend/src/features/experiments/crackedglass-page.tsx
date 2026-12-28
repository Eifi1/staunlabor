import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CrackedglassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/crackedglass";
import { CrackedglassComputed, CrackedglassModel, CrackedglassTrick } from "./crackedglass-sections";
import { ThicknessChart, WallView } from "./crackedglass-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  byThickness,
  DEGREES,
  figures,
  KIND_NAMES,
  moment,
  shock,
  STRENGTH,
  tension,
  TRANSFER,
  WALL,
  type GlassFigures,
  type Moment,
  type Setup,
  type Shock,
} from "./simulate/crackedglass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Every pour passes in so many seconds on the page, whatever it takes in truth: to the crack, or until the wall has calmed down. */
const POUR_S = 8;
/** The preview, seconds: the pour, and then the cracked wall until it starts again. */
const PREVIEW = { pour: 5, again: 8 } as const;
/** Earlier than this, s, the cut series is not good enough to name the moment of a cold shock; under hot water it is, since the outside lags. */
const AT_ONCE_S = 0.1;
/** The walls of the chart, mm. */
const WALLS = Array.from({ length: 23 }, (_, i) => WALL[0] + i / 2);
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.crackedglass.play.status",
  widest: {
    hot: { seconds: "000.0", inner: "000", outer: "000", pull: "00.0" },
    cold: { seconds: "00.0", inner: "000", outer: "000", pull: "00.0" },
  },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "wall_mm" | "glass_c" | "water_c" | "transfer" | "strength_mpa") =>
    settingNumber(setting, key, current[key]);
  return {
    wall_mm: n("wall_mm"),
    glass_c: n("glass_c"),
    water_c: n("water_c"),
    transfer: n("transfer"),
    strength_mpa: n("strength_mpa"),
    kind: KIND_NAMES.find((kind) => kind === setting.kind) ?? current.kind,
    spoon: setting.spoon === "in",
  };
}

/**
 * The glass that hot water cracks (`experiments.crackedglass`): a piece of a glass's wall with hot or cold water at it, from the browser port
 * (`simulate/crackedglass.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CrackedglassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crackedglass as CrackedglassRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="crackedglass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.crackedglass.at.glass")}</p>
          <p>{t("experiments.crackedglass.at.page")}</p>
        </>
      }
      whatHappens={<CrackedglassModel />}
      computed={<CrackedglassComputed />}
      sweetSpot={<CrackedglassTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CrackedglassPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The thick glass is filled and cracks, again and again, for the overview. */
export function CrackedglassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crackedglass as CrackedglassRequest | undefined;
  return start ? <CrackedglassLoop start={start} paused={paused} /> : <PreviewPending />;
}

/** The wall's reckoning, its figures, and it now: `clock` runs from 0, the pour, to 1, the crack or the end. */
function useWall(setup: Setup, clock: number) {
  const struck = useMemo(() => shock(setup), [setup]);
  const shown = useMemo(() => figures(setup, struck), [setup, struck]);
  const seconds = clock * (shown.crack_s ?? shown.end_s);
  const now = useMemo(() => moment(setup, struck, seconds), [setup, struck, seconds]);
  return { struck, shown, seconds, now };
}

function CrackedglassLoop({ start, paused = false }: { start: Setup; paused?: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  useFrameLoop(!paused, (dt) => setElapsed((elapsed + dt) % PREVIEW.again));
  const clock = Math.min(1, elapsed / PREVIEW.pour);
  const { struck, shown, now } = useWall(start, clock);
  return (
    <WallView setup={start} waterC={struck.water_c} moment={now} cracked={clock === 1 && shown.crack_s !== null} />
  );
}

/** Which of the page's sentences fits the wall just now. */
function phaseOf(setup: Setup, struck: Shock, shown: GlassFigures, clock: number): string {
  if (struck.water_c === setup.glass_c) return "same";
  if (clock === 0) return "ready";
  const way = struck.water_c > setup.glass_c ? "hot" : "cold";
  if (clock < 1) return way;
  if (shown.crack_s === null) return `held_${way}`;
  return way === "cold" && shown.crack_s < AT_ONCE_S ? "at_once" : `cracked_${way}`;
}

/** As many digits, one or more, as tell the greatest pull from what the glass bears. */
function digitsApart(a: number, b: number): number {
  let digits = 1;
  while (digits < 4 && a !== b && a.toFixed(digits) === b.toFixed(digits)) digits += 1;
  return digits;
}

interface Now {
  struck: Shock;
  shown: GlassFigures;
  seconds: number;
  now: Moment;
}

function useStatus(setup: Setup, { struck, shown, seconds, now }: Now, clock: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const phase = phaseOf(setup, struck, shown, clock);
  const apart = phase.startsWith("held") ? digitsApart(shown.peak_mpa, setup.strength_mpa) : 1;
  const words: Record<string, string> = {
    seconds: n(seconds, 1),
    inner: n(now.temps_c[0]),
    outer: n(now.temps_c[now.temps_c.length - 1]),
    pull: n(tension(struck, seconds), 1),
    bears: n(setup.strength_mpa, apart),
    most: n(shown.peak_mpa, apart),
    when: n(shown.peak_s, 1),
    water: n(struck.water_c),
    glass: n(setup.glass_c),
  };
  return t(`experiments.crackedglass.play.status.${phase}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The sliders: each one's bounds are the engine's. */
const SLIDERS = [
  { key: "wall_mm", unit: "mm", ends: WALL, step: 0.5, digits: 1, log: false, hint: false },
  { key: "water_c", unit: "°C", ends: DEGREES, step: 1, digits: 0, log: false, hint: false },
  { key: "glass_c", unit: "°C", ends: DEGREES, step: 1, digits: 0, log: false, hint: false },
  { key: "strength_mpa", unit: "MPa", ends: STRENGTH, step: 1, digits: 0, log: false, hint: true },
  // Its unit is long: a wider field, or four digits do not fit beside it.
  { key: "transfer", unit: "W/(m²·K)", ends: TRANSFER, step: 10, digits: 0, log: true, hint: true },
] as const;

function Controls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crackedglass.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ key, unit, ends, step, digits, log, hint }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          log={log}
          readoutClassName={key === "transfer" ? "w-44" : undefined}
          hint={hint ? p(`${key}_hint`) : undefined}
          onChange={(v) => onChange({ [key]: clamp(Number(v.toFixed(digits)), ends) })}
        />
      ))}
    </>
  );
}

/** Which glass it is, and whether a spoon stands in it. */
function Choices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crackedglass.play.${key}`);
  return (
    <div className={`${SIDE.top} flex flex-wrap gap-2`}>
      {KIND_NAMES.map((kind) => (
        <Button
          key={kind}
          variant={setup.kind === kind ? "default" : "secondary"}
          size="sm"
          aria-pressed={setup.kind === kind}
          onClick={() => onChange({ kind })}
        >
          {p(`kinds.${kind}`)}
        </Button>
      ))}
      <Button
        variant={setup.spoon ? "default" : "secondary"}
        size="sm"
        aria-pressed={setup.spoon}
        onClick={() => onChange({ spoon: !setup.spoon })}
      >
        {p("spoon")}
      </Button>
    </div>
  );
}

/** What this wall comes to, whatever the clock shows. */
function CrackedglassTiles({ shown }: { shown: GlassFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.crackedglass.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "peak", label: w("peak"), value: shown.peak_mpa, digits: 1, unit: "MPa" },
        { key: "when", label: w("when"), value: shown.peak_s, digits: 1, unit: "s" },
        { key: "bears", label: w("bears"), value: shown.bears_k, digits: 0, unit: "K" },
        { key: "biot", label: w("biot"), value: shown.biot, digits: 1, unit: "" },
        { key: "spoon", label: w("spoon"), value: shown.spoon_k, digits: 1, unit: "K" },
      ]}
    />
  );
}

function CrackedglassPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  const wall = useWall(setup, clock);
  const { struck, shown, now } = wall;
  const status = useStatus(setup, wall, clock);
  // Both curves, whatever the wall and the glass of the moment: they change with the other sliders only.
  const { glass_c, water_c, transfer, spoon } = setup;
  const pulls = useMemo(() => {
    const rest = { wall_mm: WALL[0], strength_mpa: STRENGTH[0], glass_c, water_c, transfer, spoon };
    return {
      soda: byThickness({ ...rest, kind: "soda" }, WALLS),
      boro: byThickness({ ...rest, kind: "boro" }, WALLS),
    };
  }, [glass_c, water_c, transfer, spoon]);

  useFrameLoop(running, (dt) => {
    const next = clock + dt / POUR_S;
    // A hair short of the end is the end.
    const over = next > 1 - 1e-9;
    setClock(over ? 1 : next);
    if (over) setRunning(false);
  });

  /** Starts or stops the pour; once it is over, a new glass is filled. */
  const run = (on: boolean) => {
    if (on && clock >= 1) setClock(0);
    setRunning(on);
  };
  /** The clock is a share of the pour, so once that is over a slider shows at once what becomes of the new wall. */
  const change: Change = (next) => setSetup((current) => ({ ...current, ...next }));

  // A check case's "Set it up": its wall at the end of the pour.
  useCheckSetting("crackedglass", (setting) => {
    setRunning(false);
    setClock(1);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.crackedglass.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < 1} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <Choices setup={setup} onChange={change} />
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <WallView
              setup={setup}
              waterC={struck.water_c}
              moment={now}
              cracked={clock === 1 && shown.crack_s !== null}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ThicknessChart setup={setup} shown={shown} walls={WALLS} pulls={pulls} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <CrackedglassTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
