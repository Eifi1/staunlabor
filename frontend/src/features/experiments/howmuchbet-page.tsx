import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { StaticLegend, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { HowmuchbetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/howmuchbet";
import { ExhibitFrame } from "./exhibit-frame";
import { HowmuchbetComputed, HowmuchbetModel, HowmuchbetTrick } from "./howmuchbet-sections";
import { AVERAGE_HUE, MIDDLE_HUE, PLAYERS_HUE, PlayersView } from "./howmuchbet-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CHANCE_HIGH,
  CHANCE_LOW,
  MOST_TOSSES,
  PLAYERS,
  figures,
  table,
  tossesWon,
  type Table,
} from "./simulate/howmuchbet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The tosses run three at a time, ten times a second: all of them in ten seconds. */
const PACE = { tosses: 3, every_s: 0.1 } as const;
/** The preview, in tosses: it opens at a third of them, stands a while at the last and begins again with other luck. */
const PREVIEW = { from: 99, rest: 120 } as const;

const whole = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value)));
const other = (seed: number) => (seed + 1) >>> 0;

/**
 * Good odds, too much staked (`experiments.howmuchbet`): a hundred players with a coin that favours them, each staking the same share
 * of his money at every toss. The reader sets the share and the coin and watches the hundred, the middle one and the average over all
 * the players there could be part. Everything from the browser port (`simulate/howmuchbet.ts`, held to the engine by
 * `simulate.test.ts`). No route. No money is played for, and the page gives no advice.
 */
export function HowmuchbetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [here, setHere] = useState<HowmuchbetRequest | null>(null);
  const { running, setRunning } = useRunning({ initially: false });
  const setup = here ?? defaults.data?.howmuchbet ?? null;
  const seed = setup?.seed;
  const chance = setup?.chance_pct;
  const players = useMemo(
    () => (seed === undefined || chance === undefined ? null : tossesWon(seed, chance)),
    [seed, chance],
  );
  useCheckSetting("howmuchbet", (asked) => {
    if (!setup) return false;
    setRunning(false);
    setHere({
      ...setup,
      chance_pct: settingNumber(asked, "chance_pct", setup.chance_pct),
      share_pct: settingNumber(asked, "share_pct", setup.share_pct),
      tosses: settingNumber(asked, "tosses", setup.tosses),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="howmuchbet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.howmuchbet.at.game")}</p>
          <p>{t("experiments.howmuchbet.at.question")}</p>
        </>
      }
      whatHappens={<HowmuchbetModel chance={chance} />}
      computed={<HowmuchbetComputed />}
      sweetSpot={setup ? <HowmuchbetTrick setup={setup} /> : null}
    >
      {!setup || !players ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PlayersCard setup={setup} players={players} running={running} onRunning={setRunning} onSetup={setHere} />
      )}
    </ExhibitFrame>
  );
}

/** The play: the coin, the share, and what becomes of a hundred players. */
function PlayersCard({
  setup,
  players,
  running,
  onRunning,
  onSetup,
}: {
  setup: HowmuchbetRequest;
  players: readonly (readonly number[])[];
  running: boolean;
  onRunning: (running: boolean) => void;
  onSetup: (next: HowmuchbetRequest) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.howmuchbet.play.${key}`);
  const over = setup.tosses >= MOST_TOSSES;
  const waited = useRef(0);
  useFrameLoop(running && !over, (dt) => {
    waited.current += dt;
    if (waited.current < PACE.every_s) return;
    waited.current = 0;
    const tosses = Math.min(MOST_TOSSES, setup.tosses + PACE.tosses);
    onSetup({ ...setup, tosses });
    if (tosses >= MOST_TOSSES) onRunning(false);
  });
  const now = table(setup, players);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={onRunning}
            started={setup.tosses > 0}
            disabled={over && !running}
          />
          <RestartButton onClick={() => onSetup({ ...setup, tosses: 0 })} onRunningChange={onRunning} />
          <IconAction
            icon={Shuffle}
            label={p("other")}
            variant="secondary"
            onClick={() => onSetup({ ...setup, seed: other(setup.seed) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <PlayersView setup={setup} players={players} />
            <PlayersLegend />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <PlayersStatus setup={setup} now={now} running={running} />
          <Verdict setup={setup} />
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("share")}
            unit="%"
            value={setup.share_pct}
            min={0}
            max={100}
            step={1}
            digits={0}
            onChange={(v) => onSetup({ ...setup, share_pct: whole(v, 0, 100) })}
          />
          <SliderField
            label={p("chance")}
            unit="%"
            value={setup.chance_pct}
            min={CHANCE_LOW}
            max={CHANCE_HIGH}
            step={1}
            digits={0}
            onChange={(v) => onSetup({ ...setup, chance_pct: whole(v, CHANCE_LOW, CHANCE_HIGH) })}
          />
          {/* Whoever is in this field stops the tosses, or the next step would write over what he types. */}
          <div onFocusCapture={() => onRunning(false)}>
            <SliderField
              label={p("tosses")}
              unit=""
              value={setup.tosses}
              min={0}
              max={MOST_TOSSES}
              step={1}
              digits={0}
              onChange={(v) => {
                onRunning(false);
                onSetup({ ...setup, tosses: whole(v, 0, MOST_TOSSES) });
              }}
            />
          </div>
          <PlayersFigures now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the lines of the chart are. */
function PlayersLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entry = (key: string, colour: number, dash?: string) => ({
    key,
    label: t(`experiments.howmuchbet.legend.${key}`),
    color: hue(colour),
    marker: "stroke" as const,
    dash,
  });
  return (
    <StaticLegend
      entries={[entry("players", PLAYERS_HUE), entry("middle", MIDDLE_HUE), entry("average", AVERAGE_HUE, "6 4")]}
    />
  );
}

/** The line under the drawing: how the hundred stand; while they toss it only says that they do, since the figures change too
 *  often for a screen reader. */
function PlayersStatus({ setup, now, running }: { setup: HowmuchbetRequest; now: Table; running: boolean }) {
  const { t } = useTranslation();
  const key = running ? "running" : setup.tosses === 0 ? "start" : "after";
  const values: Record<string, string> = {
    tosses: String(setup.tosses),
    players: String(PLAYERS),
    ahead: String(now.ahead),
    broke: String(now.broke),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.howmuchbet.play.status.${key}`, values)}
    </p>
  );
}

/** Under so many per cent a toss the middle's money is said to stand still: the figure would read naught. */
const STILL_PCT = 0.005;

/** What the share staked does to the middle player in the long run. */
function Verdict({ setup }: { setup: HowmuchbetRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { chance_pct, share_pct } = setup;
  const { best_pct, growth_pct } = figures({ ...setup, tosses: 0 });
  const key = () => {
    if (share_pct === 0) return "nothing";
    if (share_pct === 100) return "all";
    if (share_pct === best_pct) return "best";
    if (Math.abs(growth_pct) < STILL_PCT) return "still";
    if (growth_pct < 0) return "shrinks";
    return share_pct < best_pct ? "less" : "more";
  };
  const values: Record<string, string> = {
    share: String(share_pct),
    chance: String(chance_pct),
    growth: formatNumber(Math.abs(growth_pct), 2, locale),
  };
  return <p className="text-sm text-primary">{t(`experiments.howmuchbet.play.verdict.${key()}`, values)}</p>;
}

function PlayersFigures({ now }: { now: Table }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.howmuchbet.figures.${key}`);
  return (
    <Figures
      tiles={[
        { key: "middle", label: f("middle"), value: now.middle, digits: now.middle < 1000 ? 2 : 0 },
        { key: "ahead", label: f("ahead"), value: now.ahead, digits: 0 },
        { key: "broke", label: f("broke"), value: now.broke, digits: 0 },
        { key: "richest", label: f("richest"), value: now.richest_pct, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The tosses running on, then other luck. */
export function HowmuchbetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.howmuchbet;
  const [{ at, turn }, setPlace] = useState<{ at: number; turn: number }>({ at: PREVIEW.from, turn: 0 });
  const waited = useRef(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    waited.current += dt;
    if (waited.current < PACE.every_s) return;
    waited.current = 0;
    setPlace(at >= MOST_TOSSES + PREVIEW.rest ? { at: PREVIEW.from, turn: turn + 1 } : { at: at + PACE.tosses, turn });
  });
  const seed = start ? (start.seed + turn) >>> 0 : undefined;
  const chance = start?.chance_pct;
  const players = useMemo(
    () => (seed === undefined || chance === undefined ? null : tossesWon(seed, chance)),
    [seed, chance],
  );
  if (!start || !players || seed === undefined) return <PreviewPending />;
  return <PlayersView setup={{ ...start, seed, tosses: Math.min(at, MOST_TOSSES) }} players={players} />;
}
