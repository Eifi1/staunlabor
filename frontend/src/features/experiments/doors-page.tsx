import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DoorOpen, Repeat, Shuffle, Undo2 } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DoorsComputed, DoorsModel, DoorsTrick, openedOf, type Setting } from "./doors-sections";
import { DoorsView, STAY_HUE, SWITCH_HUE } from "./doors-views";
import { CHECKS } from "./checks/doors";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { FEWEST_DOORS, MOST_DOORS, MOST_GAMES, chances, game, play, standardError, type Host } from "./simulate/doors";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";

/** What a press plays, each game scored for staying and for switching. */
const BATCHES = [100, 1000] as const;

/** The answer is out after the first press, or after this many games by hand:
 *  enough for the reader's own count to have said something first. */
const HAND_HELD = 10;

/** The chart: from the first game on, at this many points a decade. */
const CHART_PER_DECADE = 24;

/** The preview: a game's steps (the pick, the host's door, the switch, every
 *  door open) at these seconds, then the next game. Its first frame is the
 *  fourth game's question, the host's goat shown: the first of the exhibit's
 *  games that switching wins (the three before it, staying). */
const PREVIEW_STEPS_S = [0.7, 1.6, 2.6, 3.3] as const;
const PREVIEW_GAME_S = 4.8;
const PREVIEW_START_S = 3 * PREVIEW_GAME_S + 2;

/** What the reader's own games came to. */
interface Tally {
  stayed: number;
  stayWon: number;
  switched: number;
  switchWon: number;
  void: number;
}
const NO_TALLY: Tally = { stayed: 0, stayWon: 0, switched: 0, switchWon: 0, void: 0 };

const isHost = (value: unknown): value is Host => value === "knows" || value === "random";

/** The exhibit's setting from the defaults or a check case: all but one opened
 *  when the host opens that many of more than three doors. */
function settingOf(doors: number, opened: number, host: Host): Setting {
  return { doors, all: doors > FEWEST_DOORS && opened === doors - 2, host };
}

/**
 * The three doors (`experiments.doors`): the reader's own games, the doors
 * clicked, and many games played at a press, both from the seeded generator
 * of the browser port (`simulate/doors.ts`, held to the engine by
 * `simulate.test.ts`), the shares of staying and switching beside the chances
 * counted exactly. No route.
 */
export function DoorsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.doors;
  const [settingHere, setSetting] = useState<Setting | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  const [games, setGames] = useState(0);
  const held = useHeld();
  const setting = settingHere ?? (data ? settingOf(data.doors, data.opened, data.host) : null);
  const seed = seedHere ?? data?.seed ?? 0;
  const playTo = (next: number) => {
    setGames(next);
    if (next > 0) held.show();
  };
  // A check case's "Set it up": the doors, how many the host opens, who he
  // is, and for a run its games and seed. A case is an answer asked for, so
  // the held one comes out with it.
  useCheckSetting("doors", (asked) => {
    if (!data || !setting) return false;
    const doors = Math.round(settingNumber(asked, "doors", setting.doors));
    const opened = Math.round(settingNumber(asked, "opened", openedOf(setting)));
    setSetting(settingOf(doors, opened, isHost(asked.host) ? asked.host : setting.host));
    setSeed(Math.round(settingNumber(asked, "seed", seed)));
    setGames(Math.min(MOST_GAMES, Math.round(settingNumber(asked, "games", 0))));
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="doors"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.doors.at.doors")}</p>
          <p>{t("experiments.doors.at.host")}</p>
          <p>{t("experiments.doors.at.question")}</p>
        </>
      }
      whatHappens={<DoorsModel />}
      computed={<DoorsComputed />}
      sweetSpot={<DoorsTrick setting={setting ?? settingOf(3, 1, "knows")} />}
    >
      {defaults.isPending || !data || !setting ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <HandCard
            key={`${setting.doors} ${setting.all} ${setting.host}`}
            setting={setting}
            seed={data.seed}
            held={held}
            onSetting={(next) => {
              setSetting(next);
              setGames(0);
            }}
          />
          <ManyCard
            setting={setting}
            seed={seed}
            first={data.seed}
            games={games}
            held={held}
            onPlay={playTo}
            onNew={() => {
              setSeed((seed + 1) >>> 0);
              setGames(0);
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Game after game: the pick, the host's door, a switch, every door open. */
export function DoorsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.doors;
  return data ? <DoorsPreviewPlay seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function DoorsPreviewPlay({ seed, paused }: { seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const index = Math.floor(time / PREVIEW_GAME_S) % MOST_GAMES;
  const step = PREVIEW_STEPS_S.filter((at) => time - index * PREVIEW_GAME_S >= at).length;
  const g = useMemo(() => game(3, 1, "knows", seed, index), [seed, index]);
  const shown = step >= 2 ? g : step === 1 ? { ...g, opened: [] } : null;
  return <DoorsView doors={3} game={shown} reveal={step >= 4} final={step >= 3 ? g.switch : null} />;
}

/** The reader's game: what the status line says at each step. */
function statusOf(
  t: (key: string, values?: Record<string, unknown>) => string,
  list: Intl.ListFormat,
  g: ReturnType<typeof game> | null,
  final: number | null,
): string {
  const p = "experiments.doors.play";
  if (g === null) return t(`${p}.pick`);
  const opened = list.format(g.opened.map((d) => String(d + 1)));
  const which = g.opened.length === 1 ? "door" : "doors";
  if (g.void) return t(`${p}.void_${which}`, { pick: g.pick + 1, opened });
  if (final === null) return t(`${p}.shown_${which}`, { pick: g.pick + 1, opened });
  const way = final === g.pick ? "stay" : "switch";
  return t(`${p}.${final === g.car ? "won" : "lost"}_${way}`, { door: final + 1, car: g.car + 1 });
}

/** The reader's tally after the door `final` of game `g`. */
function scored(tally: Tally, g: ReturnType<typeof game>, final: number): Tally {
  const won = final === g.car ? 1 : 0;
  return final === g.pick
    ? { ...tally, stayed: tally.stayed + 1, stayWon: tally.stayWon + won }
    : { ...tally, switched: tally.switched + 1, switchWon: tally.switchWon + won };
}

/** The reader's own games: a door picked, the host's opened, stay or switch,
 *  every door open. A new setting builds the card anew (the page keys it). */
function HandCard({
  setting,
  seed,
  held,
  onSetting,
}: {
  setting: Setting;
  seed: number;
  held: Held;
  onSetting: (next: Setting) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [final, setFinal] = useState<number | null>(null);
  const [tally, setTally] = useState(NO_TALLY);
  const { doors, host } = setting;
  const opened = openedOf(setting);
  const g = useMemo(
    () => (pick === null ? null : game(doors, opened, host, seed, index % MOST_GAMES, pick)),
    [doors, opened, host, seed, index, pick],
  );
  const deciding = g !== null && !g.void && final === null;
  // Before the pick every door; then the pick (to stay) and the doors still
  // closed (to switch to); once the game is over, none.
  const choosable = (door: number) =>
    pick === null || (g !== null && deciding && (door === g.pick || g.closed.includes(door)));
  const finish = (door: number) => {
    if (!g) return;
    const next = scored(tally, g, door);
    setFinal(door);
    setTally(next);
    if (next.stayed + next.switched >= HAND_HELD) held.show();
  };
  const choose = (door: number) => {
    if (!choosable(door)) return;
    if (pick !== null) {
      finish(door);
      return;
    }
    setPick(door);
    if (game(doors, opened, host, seed, index % MOST_GAMES, door).void) setTally({ ...tally, void: tally.void + 1 });
  };
  const status = statusOf(t, new Intl.ListFormat(locale, { type: "conjunction" }), g, final);
  return (
    <WidgetCard
      title={t("experiments.doors.play.title")}
      hint={t("experiments.doors.play.hint")}
      actions={
        <>
          <Button size="sm" disabled={!deciding} onClick={() => g && finish(g.pick)}>
            <Undo2 className="size-4" aria-hidden />
            {t("experiments.doors.play.stay")}
          </Button>
          <Button size="sm" disabled={!deciding} onClick={() => g && finish(g.switch)}>
            <Repeat className="size-4" aria-hidden />
            {t("experiments.doors.play.switch")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={pick === null}
            onClick={() => {
              setIndex(index + 1);
              setPick(null);
              setFinal(null);
            }}
          >
            <DoorOpen className="size-4" aria-hidden />
            {t("experiments.doors.play.new")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SettingControls setting={setting} onSetting={onSetting} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <DoorsView
              doors={doors}
              game={g}
              reveal={final !== null || (g?.void ?? false)}
              final={final}
              onDoor={choose}
              choosable={choosable}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.doors.play.caption", { game: (index + 1).toLocaleString(locale) })}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              { key: "stayed", label: t("experiments.doors.tally.stayed"), value: tally.stayed, digits: 0 },
              { key: "stay_won", label: t("experiments.doors.tally.stay_won"), value: tally.stayWon, digits: 0 },
              { key: "switched", label: t("experiments.doors.tally.switched"), value: tally.switched, digits: 0 },
              { key: "switch_won", label: t("experiments.doors.tally.switch_won"), value: tally.switchWon, digits: 0 },
              ...(host === "random"
                ? [{ key: "void", label: t("experiments.doors.tally.void"), value: tally.void, digits: 0 }]
                : []),
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The doors, how many the host opens, and who he is. */
function SettingControls({ setting, onSetting }: { setting: Setting; onSetting: (next: Setting) => void }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.doors.setting.${key}`);
  return (
    <>
      <SliderField
        label={s("doors")}
        unit=""
        value={setting.doors}
        min={FEWEST_DOORS}
        max={MOST_DOORS}
        step={1}
        digits={0}
        onChange={(v) => onSetting({ ...setting, doors: Math.round(v) })}
      />
      <ToggleGroup
        label={s("opened")}
        labelPlacement="above"
        size="sm"
        value={setting.all ? "all" : "one"}
        onChange={(v: string) => onSetting({ ...setting, all: v === "all" })}
        options={[
          { value: "one", label: s("one") },
          { value: "all", label: s("all") },
        ]}
      />
      <ToggleGroup
        label={s("host")}
        labelPlacement="above"
        size="sm"
        value={setting.host}
        onChange={(v: string) => {
          if (isHost(v)) onSetting({ ...setting, host: v });
        }}
        options={[
          { value: "knows", label: s("knows") },
          { value: "random", label: s("random") },
        ]}
      />
    </>
  );
}

/** Many games at a press, each scored both ways: the shares of staying and of
 *  switching as the games went, and, once out, the chances counted exactly. */
function ManyCard({
  setting,
  seed,
  first,
  games,
  held,
  onPlay,
  onNew,
}: {
  setting: Setting;
  seed: number;
  /** The exhibit's first seed: the caption counts the runs from it. */
  first: number;
  games: number;
  held: Held;
  onPlay: (next: number) => void;
  onNew: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { doors, host } = setting;
  const opened = openedOf(setting);
  const run = useMemo(
    () => (games > 0 ? play(doors, opened, host, games, seed) : null),
    [doors, opened, host, games, seed],
  );
  const p = useMemo(() => chances(doors, opened, host), [doors, opened, host]);
  const counted = run ? run.counted[games - 1] : 0;
  const share = (won: number[] | undefined) => (run && counted > 0 && won ? (100 * won[games - 1]) / counted : null);
  const m = (key: string) => t(`experiments.doors.many.${key}`);
  const f = (key: string) => t(`experiments.doors.figures.${key}`);
  return (
    <WidgetCard
      title={m("title")}
      hint={m("hint")}
      actions={
        <>
          {BATCHES.map((batch) => (
            <Button
              key={batch}
              size="sm"
              variant={batch === BATCHES[0] ? undefined : "secondary"}
              disabled={games >= MOST_GAMES}
              aria-label={t("experiments.doors.many.play", { batch: formatNumber(batch, 0, locale) })}
              onClick={() => onPlay(Math.min(MOST_GAMES, games + batch))}
            >
              +{formatNumber(batch, 0, locale)}
            </Button>
          ))}
          <IconAction icon={Shuffle} label={m("new")} variant="secondary" onClick={onNew} />
        </>
      }
    >
      <Figures
        tiles={[
          { key: "games", label: f("games"), value: games, digits: 0 },
          ...(host === "random" ? [{ key: "counted", label: f("counted"), value: counted, digits: 0 }] : []),
          { key: "stay", label: f("stay"), value: share(run?.stay), digits: 1 },
          { key: "switch", label: f("switch"), value: share(run?.switch), digits: 1 },
          { key: "p_stay", label: f("p_stay"), value: 100 * p.stay, digits: 1, held: !held.shown },
          { key: "p_switch", label: f("p_switch"), value: 100 * p.switch, digits: 1, held: !held.shown },
          {
            key: "error",
            label: f("error"),
            value: counted > 0 ? 100 * standardError(p.switch, counted) : null,
            digits: 1,
            held: !held.shown,
          },
        ]}
      />
      <HeldAnswer held={held}>
        <p className="text-sm text-secondary">{host === "knows" ? m("expected") : m("expected_random")}</p>
      </HeldAnswer>
      <p className="text-sm text-secondary">
        {t("experiments.doors.chart.hint", { run: (((seed - first) >>> 0) + 1).toLocaleString(locale) })}
      </p>
      <SharesChart run={run} p={p} held={held} />
    </WidgetCard>
  );
}

/** The shares of staying and of switching after each game, on a logarithmic
 *  axis of the games, sampled evenly on it; once out, the chances dashed. */
function SharesChart({
  run,
  p,
  held,
}: {
  run: ReturnType<typeof play> | null;
  p: ReturnType<typeof chances>;
  held: Held;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    if (!run) return [];
    const at = new Set<number>();
    const top = Math.log10(run.counted.length);
    for (let k = 0; k <= top * CHART_PER_DECADE; k++) at.add(Math.round(10 ** (k / CHART_PER_DECADE)));
    at.add(run.counted.length);
    return [...at]
      .sort((a, b) => a - b)
      .filter((n) => run.counted[n - 1] > 0)
      .map((n) => ({
        x: Math.log10(n),
        stay: (100 * run.stay[n - 1]) / run.counted[n - 1],
        switch: (100 * run.switch[n - 1]) / run.counted[n - 1],
        p_stay: 100 * p.stay,
        p_switch: 100 * p.switch,
      }));
  }, [run, p]);
  const c = (key: string) => t(`experiments.doors.chart.${key}`);
  const series = [
    { key: "stay", label: c("stay"), color: hue(STAY_HUE), curve: "linear" as const },
    { key: "switch", label: c("switch"), color: hue(SWITCH_HUE), curve: "linear" as const },
    ...(held.shown
      ? [
          { key: "p_stay", label: c("p_stay"), color: hue(STAY_HUE), dashed: true },
          { key: "p_switch", label: c("p_switch"), color: hue(SWITCH_HUE), dashed: true },
        ]
      : []),
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("value"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={logX({ key: "x", title: c("games"), locale: locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
