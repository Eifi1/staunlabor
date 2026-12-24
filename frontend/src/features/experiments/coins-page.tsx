import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CoinCard, CoinsComputed, CoinsModel, CoinsTrick, PerDensityChart } from "./coins-sections";
import { TrackView, type CoinState } from "./coins-views";
import { CHECKS } from "./checks/coins";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  METALS,
  SWEEP_MAX_M_S,
  SWEEP_MIN_M_S,
  makeSorter,
  throwCoin,
  type CoinName,
  type Sorter,
  type Throw,
} from "./simulate/coins";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time and two slow motions: the magnet is under the coins for 2 ms, the flights last a third of a second. */
const SPEEDS = [1, 0.25, 0.05] as const;
type Speed = (typeof SPEEDS)[number];
/** Where the magnet starts, m before the coins' middles: the track's start in the drawing. */
const LEAD_M = 0.11;
/** The preview sweeps at a quarter of real time, again this long after the last coin landed. */
const PREVIEW_SPEED = 0.25;
const HOLD_S = 0.6;

/** The sorter a check case asks for, over the reader's; and the coin it looks at. */
function sorterFrom(current: Sorter, setting: CheckSetting): Sorter {
  const v = settingNumber(setting, "sweep_m_s", current.sweep_m_s);
  return makeSorter({ sweep_m_s: Math.min(SWEEP_MAX_M_S, Math.max(SWEEP_MIN_M_S, v)) });
}

const coinFrom = (setting: CheckSetting): CoinName | null => METALS.find((m) => m.name === setting.coin)?.name ?? null;

/**
 * The coin sorter (`experiments.coins`): a magnet swept under coins of six
 * metals, each coin's run under it and its flight onto the tray from the
 * browser port (`simulate/coins.ts`, held to the engine by
 * `simulate.test.ts`). No route: the sweep's speed comes with the defaults.
 */
export function CoinsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<Sorter | null>(null);
  const [coin, setCoin] = useState<CoinName>("copper");
  const sorter = chosen ?? defaults.data?.coins ?? null;
  useCheckSetting("coins", (setting) => {
    if (!sorter) return false;
    setChosen(sorterFrom(sorter, setting));
    const asked = coinFrom(setting);
    if (asked) setCoin(asked);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="coins"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coins.at.track")}</p>
          <p>{t("experiments.coins.at.sweep")}</p>
          <p>{t("experiments.coins.at.why")}</p>
        </>
      }
      whatHappens={<CoinsModel />}
      computed={<CoinsComputed />}
      sweetSpot={sorter ? <CoinsTrick sorter={sorter} /> : null}
    >
      {defaults.isPending || !sorter ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <CoinsPlay sorter={sorter} onSorter={setChosen} />
          <CoinCard sorter={sorter} coin={coin} onCoin={setCoin} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's sweep, again and again, for the overview. */
export function CoinsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coins;
  return start ? <CoinsPlay sorter={start} preview paused={paused} /> : <PreviewPending />;
}

/** Every coin thrown at the sweep's speed; null for the steel coin, which is pulled. */
function throwsOf(sorter: Sorter): (Throw | null)[] {
  return METALS.map((m) => (m.magnetic ? null : throwCoin(m, sorter.sweep_m_s)));
}

/** The sweep's clock, seconds of the exhibit's time from the press; a new speed lays the coins back. */
function useSweep(sorter: Sorter, end: number, preview: boolean, paused: boolean) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(0.25);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const key = sorter.sweep_m_s;
  // The clock in a ref, stepped each frame, what it shows in state: a frame
  // reads the clock the last frame left, not the one the last render saw.
  const start = preview ? { key, clock: 0 } : null;
  const sim = useRef<{ key: number; clock: number } | null>(start);
  const [swept, setSwept] = useState(start);
  // Once a sweep has landed every coin, the figures stay: a new speed changes them at once.
  const [finished, setFinished] = useState(false);
  const held = useRef(0);
  const live = swept !== null && swept.key === key;
  const sweep = () => {
    sim.current = { key, clock: 0 };
    setSwept(sim.current);
    held.current = 0;
    setRunning(true);
  };
  useFrameLoop(running, (dt) => {
    const now = sim.current;
    if (now === null || now.key !== key) return;
    if (now.clock < end) {
      sim.current = { key, clock: Math.min(end, now.clock + dt * speed) };
      setSwept(sim.current);
      if (sim.current.clock >= end) setFinished(true);
    } else if (!preview) {
      setRunning(false);
    } else {
      held.current += dt;
      if (held.current > HOLD_S) sweep();
    }
  });
  return { running, setRunning, speedHere, setSpeed, live, finished, clock: live ? swept.clock : 0, sweep };
}

function SweepSlider({ sorter, onSorter }: { sorter: Sorter; onSorter: (next: Sorter) => void }) {
  const { t } = useTranslation();
  return (
    <SliderField
      label={t("experiments.coins.play.sweep")}
      unit="m/s"
      value={sorter.sweep_m_s}
      min={SWEEP_MIN_M_S}
      max={SWEEP_MAX_M_S}
      step={0.5}
      digits={1}
      marks={[10]}
      hint={t("experiments.coins.play.sweep_hint")}
      onChange={(v) => onSorter(makeSorter({ sweep_m_s: Math.min(SWEEP_MAX_M_S, Math.max(SWEEP_MIN_M_S, v)) }))}
    />
  );
}

/** Each coin's speed as it leaves and where it lands; the steel coin held. Empty until a sweep has thrown them. */
function playTiles(
  t: (key: string, values?: Record<string, string>) => string,
  throws: (Throw | null)[],
  done: boolean,
  n: (v: number, d: number) => string,
): Tile[] {
  return METALS.map((m, i) => {
    const thrown = throws[i];
    const label = t(`experiments.coins.metals.${m.name}`);
    if (!thrown)
      return {
        key: m.name,
        label,
        value: null,
        digits: 0,
        note: done ? t("experiments.coins.play.pulled") : undefined,
      };
    const cm = thrown.landing_m * 100;
    return {
      key: m.name,
      label,
      value: done ? thrown.speed_m_s : null,
      digits: thrown.speed_m_s < 0.1 ? 3 : 2,
      unit: "m/s",
      note: done ? t("experiments.coins.play.lands", { cm: n(cm, cm < 10 ? 1 : 0) }) : undefined,
    };
  });
}

function CoinsPlay({
  sorter,
  onSorter,
  preview = false,
  paused = false,
}: { sorter: Sorter; onSorter?: (next: Sorter) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = sorter.sweep_m_s;
  const throws = useMemo(() => throwsOf(sorter), [sorter]);
  const reach = LEAD_M / v;
  const end = reach + Math.max(...throws.map((th) => (th ? th.landing_m / th.speed_m_s : 0)));
  const play = useSweep(sorter, end, preview, paused);
  const flown = play.live && play.clock >= reach ? play.clock - reach : null;
  const coins: CoinState[] = METALS.map((m, i) => ({ name: m.name, thrown: throws[i], flown }));
  const names = METALS.map((m) => t(`experiments.coins.metals.${m.name}`));
  const view = (
    <TrackView
      coins={coins}
      ahead={play.live ? v * play.clock - LEAD_M : null}
      names={names}
      pulled={t("experiments.coins.play.pulled")}
      label={t("experiments.coins.play.view")}
    />
  );
  if (preview || !onSorter) return view;

  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const done = play.live && play.clock >= end;
  const farthest = throws.reduce(
    (best, th, i) => ((th?.landing_m ?? 0) > (throws[best]?.landing_m ?? 0) ? i : best),
    0,
  );
  const status = !play.live
    ? t("experiments.coins.play.phase.ready")
    : !done
      ? t("experiments.coins.play.phase.flying")
      : t("experiments.coins.play.phase.done", {
          coin: names[farthest],
          cm: n((throws[farthest]?.landing_m ?? 0) * 100, 0),
        });
  return (
    <WidgetCard
      title={t("experiments.coins.play.title")}
      hint={t("experiments.coins.play.hint")}
      actions={
        <>
          <RunPauseButton
            running={play.running}
            started={play.live && !done}
            onRunningChange={(on: boolean) => {
              if (on && (!play.live || done)) play.sweep();
              else play.setRunning(on);
            }}
          />
          <RestartButton labels={{ restart: t("experiments.coins.play.go") }} onClick={play.sweep} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.coins.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SweepSlider sorter={sorter} onSorter={onSorter} />
          <SpeedToggle speeds={SPEEDS} value={play.speedHere} onChange={play.setSpeed} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures tiles={playTiles(t, throws, play.finished, n)} />
        </div>
      </div>
      {play.finished && <PerDensityChart sorter={sorter} />}
    </WidgetCard>
  );
}
