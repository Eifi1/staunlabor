import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FootbridgeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/footbridge";
import { ExhibitFrame } from "./exhibit-frame";
import { FootbridgeComputed, FootbridgeModel, FootbridgeTrick } from "./footbridge-sections";
import { BridgeView, CrowdChart, type Moment } from "./footbridge-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  DAMPING,
  PEOPLE,
  SEED,
  SPREAD_HZ,
  advance,
  carried,
  crowd,
  figures,
  milliG,
  swayM,
  together,
  type BridgeFigures,
  type Setup,
  type State,
  type Walker,
} from "./simulate/footbridge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The crowd test: from how many to how many people, how many more at a time, and how often, s. */
const TEST = { from: 100, to: 200, more: 10, every_s: 60 } as const;
const TEST_S = ((TEST.to - TEST.from) / TEST.more + 1) * TEST.every_s;
/** Time run ahead: how much at the press of the button, and how much of it in one picture, s. */
const AHEAD_S = 60;
const PER_FRAME_S = 3;
/** How many seconds the chart remembers. */
const REMEMBERED = 1200;
/** From which sway on a bridge below the critical number is said to be calming down, m. */
const NOTABLE_M = 0.01;
/** The preview's crowd, well above the critical number, on a bridge that already sways. */
const PREVIEW_PEOPLE = 250;

/** What is on the page: the setup, the bridge and its crowd, the time gone, what was, and the time still to
 *  be run ahead, in a crowd test with ever more people. */
interface Play {
  setup: Setup;
  state: State;
  t: number;
  moments: readonly Moment[];
  ahead_s: number;
  testing: boolean;
}

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The crowd steps onto a bridge at rest. */
function begin(setup: Setup, walkers: readonly Walker[], sway_m = 0): Play {
  const state = advance(setup, walkers, { x_m: sway_m, v_m_s: 0, phases: [] }, 0);
  return { setup, state, t: 0, moments: [{ t: 0, people: setup.people, sway_m }], ahead_s: 0, testing: false };
}

/** `dt` seconds on; every full second is remembered. */
function later(play: Play, walkers: readonly Walker[], dt: number): Play {
  const state = advance(play.setup, walkers, play.state, dt);
  const t = play.t + dt;
  const now = { t, people: play.setup.people, sway_m: swayM(state) };
  const moments = Math.floor(t) > Math.floor(play.t) ? [...play.moments, now].slice(-REMEMBERED) : play.moments;
  return { ...play, state, t, moments };
}

/** Up to `seconds` of the time to be run ahead, second by second; a crowd test lets people on as it goes. */
function hurry(play: Play, walkers: readonly Walker[], seconds: number): Play {
  let now = play;
  for (let s = 0; s < seconds && now.ahead_s > 0; s += 1) {
    if (now.testing) {
      const people = Math.min(TEST.to, TEST.from + TEST.more * Math.floor(now.t / TEST.every_s));
      if (people !== now.setup.people) now = { ...now, setup: { ...now.setup, people } };
    }
    const ahead_s = now.ahead_s - 1;
    now = { ...later(now, walkers, 1), ahead_s, testing: now.testing && ahead_s > 0 };
  }
  return now;
}

/** Whoever wants no motion sees the time run ahead at once, without the pictures between. */
const aheadBy = (play: Play, walkers: readonly Walker[], seconds: number): Play => {
  const next = { ...play, ahead_s: seconds };
  return startsRunning() ? next : hurry(next, walkers, seconds);
};

/**
 * The bridge that began to sway (`experiments.footbridge`): a span of London's Millennium Bridge from above,
 * as many people on it as the reader likes, their steps on a dial, from the browser port
 * (`simulate/footbridge.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function FootbridgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.footbridge as FootbridgeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="footbridge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.footbridge.at.bridge")}</p>
          <p>{t("experiments.footbridge.at.page")}</p>
        </>
      }
      whatHappens={<FootbridgeModel />}
      computed={<FootbridgeComputed />}
      sweetSpot={<FootbridgeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FootbridgePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A crowd above the critical number on a bridge that already sways, for the overview. */
export function FootbridgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.footbridge as FootbridgeRequest | undefined;
  return start ? <FootbridgeShow start={start} paused={paused} /> : <PreviewPending />;
}

function FootbridgeShow({ start, paused }: { start: FootbridgeRequest } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [walkers] = useState(() => crowd(SEED));
  const [play, setPlay] = useState(() => {
    const setup = { ...start, people: PREVIEW_PEOPLE };
    return begin(setup, walkers, figures(setup).steady_m);
  });
  useFrameLoop(running, (dt) => setPlay(later(play, walkers, dt)));
  return <BridgeView state={play.state} clock={play.t} ahead={false} />;
}

/** What the reader is told: on which side of the critical number the crowd is, and what follows. */
function useStatus({ setup, state }: Play, shown: BridgeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) =>
    t(`experiments.footbridge.play.status.${key}`, { n: String(setup.people), least: String(shown.least), ...o });
  if (shown.growth_s === null) return s(swayM(state) >= NOTABLE_M ? "calming" : "quiet");
  return s("growing", {
    min: formatNumber(shown.growth_s / 60, 1, locale),
    mm: formatNumber(1000 * shown.steady_m, 0, locale),
  });
}

/** The figures: the bridge and its crowd now, and what holds for a large crowd. */
function FootbridgeTiles({ play, walkers, shown }: { play: Play; walkers: readonly Walker[]; shown: BridgeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.footbridge.play.${key}`);
  const sway = swayM(play.state);
  return (
    <Figures
      tiles={[
        { key: "sway", label: p("sway"), value: 1000 * sway, digits: 0, unit: "mm" },
        { key: "shake", label: p("shake"), value: milliG(sway), digits: 0, unit: "milli-g" },
        { key: "together", label: p("together"), value: 100 * together(play.state), digits: 0, unit: "%" },
        { key: "carried", label: p("carried"), value: 100 * carried(play.setup, walkers, sway), digits: 0, unit: "%" },
        { key: "least", label: p("least"), value: shown.least, digits: 0 },
        { key: "steady", label: p("steady"), value: 1000 * shown.steady_m, digits: 0, unit: "mm" },
        { key: "arup", label: p("arup"), value: shown.arup, digits: 0 },
      ]}
    />
  );
}

/** The three sliders and the crowd test. */
function FootbridgeControls({
  setup,
  onSetup,
  onTest,
  busy,
}: {
  setup: Setup;
  onSetup: (setup: Setup) => void;
  onTest: () => void;
  busy: boolean;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.footbridge.play.${key}`);
  return (
    <>
      <SliderField
        label={p("people")}
        unit=""
        value={setup.people}
        min={PEOPLE[0]}
        max={PEOPLE[1]}
        step={1}
        digits={0}
        hint={p("people_hint")}
        onChange={(v) => onSetup({ ...setup, people: Math.round(clamp(v, PEOPLE)) })}
      />
      <Button variant="secondary" size="sm" disabled={busy} onClick={onTest}>
        {p("test")}
      </Button>
      <SliderField
        label={p("damping")}
        unit="%"
        value={100 * setup.damping}
        min={100 * DAMPING[0]}
        max={100 * DAMPING[1]}
        step={0.01}
        digits={2}
        log
        marks={[0.75]}
        hint={p("damping_hint")}
        onChange={(v) => onSetup({ ...setup, damping: clamp(v / 100, DAMPING) })}
      />
      <SliderField
        label={p("spread")}
        unit="Hz"
        value={setup.spread_hz}
        min={SPREAD_HZ[0]}
        max={SPREAD_HZ[1]}
        step={0.01}
        digits={2}
        marks={[0.1]}
        hint={p("spread_hint")}
        onChange={(v) => onSetup({ ...setup, spread_hz: clamp(v, SPREAD_HZ) })}
      />
    </>
  );
}

function FootbridgePlay({ start }: { start: FootbridgeRequest }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [seed, setSeed] = useState(SEED);
  const walkers = useMemo(() => crowd(seed), [seed]);
  const [play, setPlay] = useState<Play>(() => begin(start, walkers));
  const { setup } = play;
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(play, shown);
  const ahead = play.ahead_s > 0;

  useFrameLoop(running || ahead, (dt) => setPlay(ahead ? hurry(play, walkers, PER_FRAME_S) : later(play, walkers, dt)));

  /** A slider moved: whoever walks keeps walking, and a crowd test under way ends. */
  const setSetup = (next: Setup) => {
    // No time passes, but whoever is let on or off is there at once, also on a bridge at a standstill.
    const state = advance(next, walkers, play.state, 0);
    setPlay({ ...play, setup: next, state, ahead_s: 0, testing: false });
  };
  const test = () => {
    const first = begin({ ...setup, people: TEST.from }, walkers);
    setPlay(aheadBy({ ...first, testing: true }, walkers, TEST_S));
  };
  const others = () => {
    setSeed(seed + 1);
    setPlay(begin(setup, crowd(seed + 1)));
  };

  useCheckSetting("footbridge", (setting) => {
    const next = {
      people: settingNumber(setting, "people", setup.people),
      damping: settingNumber(setting, "damping", setup.damping),
      spread_hz: settingNumber(setting, "spread_hz", setup.spread_hz),
    };
    setPlay(begin(next, walkers));
    return true;
  });

  const p = (key: string) => t(`experiments.footbridge.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={play.t > 0} />
          <Button size="sm" disabled={ahead} onClick={() => setPlay(aheadBy(play, walkers, AHEAD_S))}>
            {p("minute")}
          </Button>
          <IconAction icon={Shuffle} label={p("others")} variant="secondary" onClick={others} />
          <RestartButton onClick={() => setPlay(begin(start, walkers))} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BridgeView state={play.state} clock={play.t} ahead={ahead} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CrowdChart moments={play.moments} critical={shown.critical} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.footbridge.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FootbridgeControls setup={setup} onSetup={setSetup} onTest={test} busy={ahead} />
          <FootbridgeTiles play={play} walkers={walkers} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
