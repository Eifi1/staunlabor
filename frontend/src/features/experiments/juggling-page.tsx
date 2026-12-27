import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { JugglingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/juggling";
import { ExhibitFrame } from "./exhibit-frame";
import { JugglingComputed, JugglingModel, JugglingTrick } from "./juggling-sections";
import { LadderView, SceneView } from "./juggling-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MOST_THROWS, figures, type JugglingFigures, type Setup } from "./simulate/juggling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The rows on the buttons: equal throws, then mixed ones, the last of which crashes. */
const ROWS = ["3", "4", "5", "7", "441", "531", "51", "5551", "543"] as const;
/** The sliders' ends: throws a second out of each hand; the share of the time a ball is held, percent. */
const RATE = [1.5, 5] as const;
const DWELL_PCT = [30, 80] as const;
const SPEEDS = [1, 0.25] as const;
/** The moment a still picture shows, beats: every ball long since on its way. */
const STILL = 12.3;
/** The overview shows five balls, from full flow on; the way back to there is a whole number of the pattern's rounds. */
const PREVIEW = { pattern: "5", from: 20 } as const;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    pattern: typeof setting.pattern === "string" ? setting.pattern : current.pattern,
    rate: settingNumber(setting, "rate", current.rate),
    dwell: settingNumber(setting, "dwell", current.dwell),
  };
}

/**
 * More balls than hands (`experiments.juggling`): two hands that throw in turn, and a row of numbers that says which throws, from
 * the browser port (`simulate/juggling.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function JugglingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.juggling as JugglingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="juggling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.juggling.at.juggler")}</p>
          <p>{t("experiments.juggling.at.you")}</p>
          <p>{t("experiments.juggling.at.real")}</p>
        </>
      }
      whatHappens={<JugglingModel />}
      computed={<JugglingComputed />}
      sweetSpot={<JugglingTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <JugglingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Five balls in full flow, over and over, for the overview. */
export function JugglingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.juggling as JugglingRequest | undefined;
  return start ? (
    <JugglingPlay start={{ ...start, pattern: PREVIEW.pattern }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: whether the row works, with how many balls and how high, or where it crashes. */
function useStatus(shown: JugglingFigures, pattern: string): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.juggling.play.status.${key}`, values);
  const { crash, balls } = shown;
  if (crash) {
    const gap = crash.throws.some((beat) => pattern[beat % pattern.length] === "0");
    return s(gap ? "gap" : "crash", { beat: n(crash.beat), landing: n(crash.throws.length) });
  }
  if (!balls) return s("none");
  if (shown.top <= 2) return s("low", { balls: n(balls) });
  return s("works", { balls: n(balls), top: n(shown.top), height: n(100 * shown.height_m) });
}

/** The rule worked out for the row: every throw, its place and the place it lands on, a place taken twice in bold. */
function LandingTable({ pattern, landings }: { pattern: string; landings: number[] }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.juggling.table.${key}`);
  const lines = [
    { key: "throw", cells: Array.from(pattern) },
    { key: "place", cells: landings.map((_, place) => String(place)) },
    { key: "lands", cells: landings.map(String) },
  ];
  const twice = (place: string) => landings.filter((other) => String(other) === place).length > 1;
  return (
    <div className="space-y-1">
      <table className="w-full text-sm tabular-nums">
        <tbody>
          {lines.map(({ key, cells }) => (
            <tr key={key} className="border-b border-subtle">
              <th scope="row" className="py-1 pr-2 text-left font-normal text-muted">
                {c(key)}
              </th>
              {cells.map((cell, place) => (
                <td
                  key={place}
                  className={`px-1 py-1 text-center ${key === "lands" && twice(cell) ? "font-bold underline" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-caption text-muted">{c("caption")}</p>
    </div>
  );
}

function JugglingTiles({ shown }: { shown: JugglingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.juggling.play.tile.${key}`, o);
  const flies = shown.top > 2;
  return (
    <Figures
      tiles={[
        {
          key: "balls",
          label: p("balls"),
          value: shown.balls,
          digits: 0,
          note: p("mean", { mean: formatNumber(shown.mean, 1, locale) }),
        },
        { key: "height", label: p("height"), value: 100 * shown.height_m, digits: 0, unit: "cm" },
        {
          key: "times",
          label: p("times"),
          value: flies ? shown.height_m / shown.heights_m[3] : null,
          digits: 1,
          unit: "×",
          note: p("times_note"),
        },
        { key: "flight", label: p("flight"), value: shown.flight_s, digits: 2, unit: "s" },
        { key: "hold", label: p("hold"), value: shown.hold_s, digits: 2, unit: "s" },
        { key: "empty", label: p("empty"), value: shown.empty_s, digits: 2, unit: "s" },
        { key: "launch", label: p("launch"), value: shown.launch_ms, digits: 1, unit: "m/s" },
        { key: "aim", label: p("aim"), value: 100 * shown.aim_m, digits: 1, unit: "cm", note: p("aim_note") },
      ]}
    />
  );
}

/** The rows on buttons, and a field for one's own. */
function RowChoice({ pattern, onPattern }: { pattern: string; onPattern: (next: string) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.juggling.play.${key}`);
  // What stands in the field while it is no row yet: an empty field leaves the juggler at the last one.
  const [emptied, setEmptied] = useState(false);
  const choose = (next: string) => {
    setEmptied(next === "");
    if (next !== "") onPattern(next);
  };
  return (
    <div className="space-y-4">
      <ToggleGroup
        label={p("rows")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pattern}
        onChange={choose}
        options={ROWS.map((row) => ({ value: row as string, label: row }))}
      />
      <Input
        label={p("own")}
        hint={p("own_hint")}
        inputMode="numeric"
        autoComplete="off"
        value={emptied ? "" : pattern}
        onChange={(event) => choose(event.target.value.replace(/[^0-9]/g, "").slice(0, MOST_THROWS))}
      />
    </div>
  );
}

function JugglingPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // Whether the reader wants it to move: a run that ended by itself, at a crash say, goes on with the next row.
  const [wanted, setWanted] = useState(startsRunning);
  const [setup, setSetup] = useState<Setup>(start);
  // It begins with the first throw where it moves, and in full flow where it stands still.
  const [at, setAt] = useState(() => (preview ? PREVIEW.from : startsRunning() ? 0 : STILL));
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(setup, at), [setup, at]);
  const status = useStatus(shown, setup.pattern);
  const { end } = shown;
  const now = Math.min(at, end);
  const done = now >= end;

  useFrameLoop(running, (dt) => {
    const next = now + (dt * (preview ? 1 : speed)) / shown.beat_s;
    if (next < end) setAt(next);
    else if (preview) setAt(PREVIEW.from);
    else {
      setAt(end);
      setRunning(false);
    }
  });

  /** Another row: from its first throw where the balls move, in full flow or at its crash where they stand still. */
  const choose = (pattern: string) => {
    setSetup({ ...setup, pattern });
    setAt(wanted ? 0 : STILL);
    setRunning(wanted);
  };
  const move = (on: boolean) => {
    setWanted(on);
    setRunning(on);
  };
  const go = (on: boolean) => {
    if (on && done) setAt(0);
    move(on);
  };

  // A check case's "Set it up": its row, rate and hold, held still.
  useCheckSetting("juggling", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setAt(STILL);
    move(false);
    return true;
  });

  const scene = <SceneView shown={shown} pattern={setup.pattern} crashed={done} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.juggling.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={now > 0 && !done} onRunningChange={go} />
          <RestartButton onClick={() => setAt(0)} onRunningChange={move} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <RowChoice pattern={setup.pattern} onPattern={choose} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LadderView shown={shown} pattern={setup.pattern} at={now} />
            <figcaption className="text-center text-caption text-muted">{p("ladder.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("play.rate")}
            unit="/s"
            value={setup.rate}
            min={RATE[0]}
            max={RATE[1]}
            step={0.1}
            digits={1}
            marks={[2.5]}
            hint={p("play.rate_hint")}
            onChange={(v) => setSetup({ ...setup, rate: clamp(v, RATE) })}
          />
          <SliderField
            label={p("play.dwell")}
            unit="%"
            value={100 * setup.dwell}
            min={DWELL_PCT[0]}
            max={DWELL_PCT[1]}
            step={1}
            digits={0}
            marks={[50]}
            hint={p("play.dwell_hint")}
            onChange={(v) => setSetup({ ...setup, dwell: clamp(v, DWELL_PCT) / 100 })}
          />
          <SliderField
            label={p("play.at")}
            unit=""
            value={now}
            min={0}
            max={end}
            step={0.1}
            digits={1}
            hint={p("play.at_hint")}
            onChange={(v) => {
              move(false);
              // The track's last step counts as the end, however the browser rounds it.
              setAt(v > end - 0.05 ? end : Math.max(0, v));
            }}
          />
          <LandingTable pattern={setup.pattern} landings={shown.landings} />
          <JugglingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
