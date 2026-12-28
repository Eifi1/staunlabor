import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ExitcrowdRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/exitcrowd";
import { ExhibitFrame } from "./exhibit-frame";
import { ExitcrowdComputed, ExitcrowdModel, ExitcrowdTrick } from "./exitcrowd-sections";
import { OutChart, RoomView } from "./exitcrowd-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  figures,
  GAP_M,
  longestS,
  over,
  PACE_M_S,
  PEOPLE,
  PILLARS,
  start,
  STEP_S,
  type Crowd,
  type Pillar,
  type Setup,
} from "./simulate/exitcrowd";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 1 | 4 | 10;
const SPEEDS: readonly Speed[] = [1, 4, 10];
/** The most of the crowd's seconds in one frame, so that a page that comes back from the background does not stall. */
const MOST_S = 0.5;
/** From this long on the line says that nobody gets through, s. */
const STUCK_S = 2;
/** The preview: the crowd in a hurry, from 8 s on, twice as fast as real. */
const PREVIEW = { pace_m_s: 4, from_s: 8, speed: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const stepsIn = (seconds: number) => Math.round(seconds / STEP_S);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.exitcrowd.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The crowd at a door (`experiments.exitcrowd`): 120 people who all want out through one door, stepped in the browser
 * (`simulate/exitcrowd.ts`, held to the engine bit for bit by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ExitcrowdPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.exitcrowd as ExitcrowdRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="exitcrowd"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.exitcrowd.at.crowd")}</p>
          <p>{t("experiments.exitcrowd.at.try")}</p>
        </>
      }
      whatHappens={<ExitcrowdModel />}
      computed={<ExitcrowdComputed />}
      sweetSpot={<ExitcrowdTrick />}
    >
      {defaults.isPending || !first ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ExitcrowdPlay first={first} />
      )}
    </ExhibitFrame>
  );
}

/** A crowd in a hurry on its way out, again and again, for the overview. */
export function ExitcrowdPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.exitcrowd as ExitcrowdRequest | undefined;
  return first ? <PreviewPlay first={first} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ first, paused = false }: { first: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const setup = useMemo(() => ({ ...first, pace_m_s: PREVIEW.pace_m_s }), [first]);
  const begun = useMemo(() => advance(start(setup), setup, stepsIn(PREVIEW.from_s)), [setup]);
  const [crowd, setCrowd] = useState(begun);
  useFrameLoop(running, (dt) => {
    setCrowd(over(crowd) ? begun : advance(crowd, setup, stepsIn(Math.min(MOST_S, dt * PREVIEW.speed))));
  });
  return <RoomView crowd={crowd} setup={setup} />;
}

/** What the crowd is doing: waiting, on its way, held up, all out, or the door shut. */
function useStatus(crowd: Crowd, setup: Setup): string {
  const { p, n } = useWords();
  const now = crowd.steps * STEP_S;
  const out = n(crowd.out_s.length, 0);
  const end = over(crowd);
  if (crowd.steps === 0) return p("status.ready", { people: n(PEOPLE, 0), pace: n(setup.pace_m_s, 1) });
  if (end === "out") return p("status.out", { people: n(PEOPLE, 0), time: n(now, 1) });
  if (end === "shut") return p("status.shut", { out });
  const idle = now - (crowd.out_s.at(-1) ?? now);
  const so = p("status.going", { out, time: n(now, 1) });
  return idle >= STUCK_S ? `${so} ${p("status.stuck", { idle: n(idle, 1) })}` : so;
}

/** The pace, the pillar and where it stands. */
function ExitcrowdControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("pace")}
        hint={p("pace_hint")}
        unit="m/s"
        value={setup.pace_m_s}
        min={PACE_M_S[0]}
        max={PACE_M_S[1]}
        step={0.1}
        digits={1}
        marks={[2]}
        onChange={(v) => onChange({ pace_m_s: clamp(v, PACE_M_S) })}
      />
      <ToggleGroup
        label={p("pillar")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.pillar}
        onChange={(pillar: Pillar) => onChange({ pillar })}
        options={PILLARS.map((pillar) => ({ value: pillar, label: p(`pillars.${pillar}`) }))}
      />
      {setup.pillar !== "none" && (
        <SliderField
          label={p("gap")}
          hint={p("gap_hint")}
          unit="m"
          value={setup.gap_m}
          min={GAP_M[0]}
          max={GAP_M[1]}
          step={0.05}
          digits={2}
          onChange={(v) => onChange({ gap_m: clamp(v, GAP_M) })}
        />
      )}
    </>
  );
}

function ExitcrowdPlay({ first }: { first: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [speed, setSpeed] = useState<Speed>(4);
  const [setup, setSetup] = useState<Setup>(first);
  const [crowd, setCrowd] = useState<Crowd>(() => start(first));
  /** The last run that came to its end: drawn faint behind the next. */
  const [before, setBefore] = useState<Crowd | null>(null);
  const says = useStatus(crowd, setup);
  const ended = over(crowd) !== null;
  const pressed = figures(setup.pace_m_s);

  useFrameLoop(running, (dt) => {
    const next = advance(crowd, setup, stepsIn(Math.min(MOST_S, dt * speed)));
    setCrowd(next);
    if (over(next)) setRunning(false);
  });

  /** A crowd from its rows: the same people if only the pace or the pillar is another. */
  const restart = (next: Setup) => {
    if (ended) setBefore(crowd);
    setSetup(next);
    setCrowd(start(next));
  };
  /** Another setting is a new try from the rows; it sets off by itself only if one was under way. */
  const change = (next: Partial<Setup>) => restart({ ...setup, ...next });

  // A check case's "Set it up": its pace, no pillar.
  useCheckSetting("exitcrowd", (setting) => {
    change({ pace_m_s: settingNumber(setting, "pace_m_s", setup.pace_m_s), pillar: "none" });
    return true;
  });

  const run = (on: boolean) => {
    if (on && ended) restart(setup);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={crowd.steps > 0 && !ended} onRunningChange={run} />
          <RestartButton onClick={() => restart(setup)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ seed: Math.floor(Math.random() * 2 ** 32) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <RoomView crowd={crowd} setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.exitcrowd.room.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <OutChart crowd={crowd} before={before} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.exitcrowd.out.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* Three lines kept free: the sentence about the waiting comes and goes. */}
          <StatusLine
            className="min-h-[3lh] text-sm font-medium text-primary"
            aria-live="off"
            room={{
              at: "experiments.exitcrowd.play.status",
              widest: { going: { out: n(PEOPLE, 0), time: n(100, 1) }, stuck: { idle: n(10, 1) } },
            }}
          >
            {says}
          </StatusLine>
          <ExitcrowdControls setup={setup} onChange={change} />
          <Figures
            tiles={[
              { key: "out", label: p("out_tile"), value: crowd.out_s.length, digits: 0 },
              {
                key: "longest",
                label: p("longest_tile"),
                value: longestS(crowd.out_s, crowd.steps * STEP_S),
                digits: 1,
                unit: "s",
              },
              { key: "drive", label: p("drive_tile"), value: pressed.drive_n, digits: 0, unit: "N" },
              { key: "row", label: p("row_tile"), value: pressed.row, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
