import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KirkwoodRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/kirkwood";
import { ExhibitFrame } from "./exhibit-frame";
import { KirkwoodComputed, KirkwoodModel, KirkwoodTrick } from "./kirkwood-sections";
import { BeltView, PathView } from "./kirkwood-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  begin,
  figures,
  FIRST_HUNDREDTH,
  LAST_HUNDREDTH,
  LEAP_YEARS,
  leap,
  RUN_YEARS,
  type KirkwoodFigures,
  type Setup,
  type Side,
  type Swarm,
} from "./simulate/kirkwood";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Years a second, on the page and in the preview; the preview's rest at the end, s. */
const YEARS_S = 1000;
const PREVIEW_YEARS_S = 1500;
const PREVIEW_REST_S = 3;
/** The most leaps one picture works out: a slow machine runs slower instead of choking. */
const MOST_LEAPS = 4;
/** The button's jump, years. */
const JUMP_YEARS = 1000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A slider's value on its own grid: 2.4899999 is no body's place. */
const on = (v: number, parts: number, lo: number, hi: number) => clamp(Math.round(v * parts) / parts, lo, hi);

type Say = (key: string, o?: Record<string, string>) => string;

/** So many leaps further, not past the run's end. */
function carried(swarm: Swarm, mass: number, leaps: number): Swarm {
  let next = swarm;
  for (let k = 0; k < leaps && next.years < RUN_YEARS; k++) next = leap(next, mass);
  return next;
}

/**
 * Gaps that Jupiter sweeps (`experiments.kirkwood`): 121 test bodies between Mars and Jupiter under the real
 * asteroids counted by distance, carried on for ten thousand years by the browser port
 * (`simulate/kirkwood.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function KirkwoodPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.kirkwood as KirkwoodRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="kirkwood"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kirkwood.at.belt")}</p>
          <p>{t("experiments.kirkwood.at.play")}</p>
        </>
      }
      whatHappens={<KirkwoodModel />}
      computed={<KirkwoodComputed />}
      sweetSpot={<KirkwoodTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KirkwoodPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The run from its beginning to its end, again and again, for the overview. */
export function KirkwoodPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.kirkwood as KirkwoodRequest | undefined;
  return start ? <KirkwoodPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told; while it runs, without a number that runs. */
function statusOf(s: Say, setup: Setup, swarm: Swarm, shown: KirkwoodFigures, running: boolean, locale: string) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (running) return s(setup.mass === 0 ? "running_alone" : "running");
  if (swarm.years === 0) return s("start");
  const years = n(swarm.years);
  if (setup.mass === 0) return s("alone", { years });
  const all =
    shown.lost === 0
      ? s("none", { years })
      : s("lost", { years, lost: n(shown.lost), gap: n(shown.lost_gap), other: n(shown.lost - shown.lost_gap) });
  const place = n(setup.follow_au, 2);
  const one =
    shown.lost_year === null
      ? s("followed", { place, top: n(shown.top_e, 2) })
      : s("followed_out", { place, year: n(shown.lost_year) });
  return `${all} ${one}`;
}

/** The followed distance, the paths' shape, Jupiter's mass, the status and the figures. */
function KirkwoodControls({
  setup,
  onSetup,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  shown: KirkwoodFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kirkwood.play.${key}`);
  const years = p("years");
  return (
    <>
      <SliderField
        label={p("follow")}
        unit="au"
        value={setup.follow_au}
        min={FIRST_HUNDREDTH / 100}
        max={LAST_HUNDREDTH / 100}
        step={0.01}
        digits={2}
        marks={[2.5, 2.82, 2.96, 3.28]}
        hint={p("follow_hint")}
        onChange={(v) => onSetup({ follow_au: on(v, 100, FIRST_HUNDREDTH / 100, LAST_HUNDREDTH / 100) })}
      />
      <SliderField
        label={p("shape")}
        unit=""
        value={setup.start_e}
        min={0}
        max={0.2}
        step={0.01}
        digits={2}
        hint={p("shape_hint")}
        onChange={(v) => onSetup({ start_e: on(v, 100, 0, 0.2) })}
      />
      <SliderField
        label={p("mass")}
        unit=""
        value={setup.mass}
        min={0}
        max={2}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("mass_hint")}
        onChange={(v) => onSetup({ mass: on(v, 10, 0, 2) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "real", label: p("real_tile"), value: shown.real, digits: 0, note: p("real_note") },
          { key: "ratio", label: p("ratio_tile"), value: shown.ratio, digits: 2 },
          { key: "period", label: p("period_tile"), value: shown.period_years, digits: 2, unit: years },
          { key: "meeting", label: p("meeting_tile"), value: shown.meeting_deg, digits: 0, unit: "°" },
          { key: "e", label: p("e_tile"), value: shown.path.e, digits: 2 },
          { key: "near", label: p("near_tile"), value: shown.near_au, digits: 2, unit: "au" },
          { key: "lost", label: p("lost_tile"), value: shown.lost, digits: 0 },
        ]}
      />
    </>
  );
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    start_e: settingNumber(setting, "start_e", current.start_e),
    side: setting.side === "same" ? "same" : setting.side === "across" ? "across" : current.side,
    mass: settingNumber(setting, "mass", current.mass),
    follow_au: settingNumber(setting, "follow_au", current.follow_au),
  };
}

function KirkwoodPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  const [swarm, setSwarm] = useState(() => begin(start));
  const { running, setRunning } = useRunning({ preview, paused });
  /** Years of the clock not yet carried out, and the preview's rest at the run's end. */
  const owed = useRef(0);
  const rested = useRef(0);
  const done = swarm.years >= RUN_YEARS;

  const again = (next: Setup) => {
    owed.current = 0;
    rested.current = 0;
    setSetup(next);
    setSwarm(begin(next));
  };

  /** Leaps on, and the clock stops where the run ends. */
  const carry = (leaps: number) => {
    const next = carried(swarm, setup.mass, leaps);
    setSwarm(next);
    if (!preview && next.years >= RUN_YEARS) setRunning(false);
  };

  useFrameLoop(running, (dt) => {
    if (done) {
      if (!preview) return;
      rested.current += dt;
      if (rested.current >= PREVIEW_REST_S) again(setup);
      return;
    }
    owed.current += dt * (preview ? PREVIEW_YEARS_S : YEARS_S);
    const leaps = Math.floor(owed.current / LEAP_YEARS);
    if (leaps === 0) return;
    owed.current = leaps > MOST_LEAPS ? 0 : owed.current - leaps * LEAP_YEARS;
    carry(Math.min(leaps, MOST_LEAPS));
  });

  /** Another body to follow is only looked at; any other change begins the run again. */
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    if (next.start_e === setup.start_e && next.side === setup.side && next.mass === setup.mass) {
      setSetup(next);
      return;
    }
    again(next);
    setRunning(startsRunning());
  };

  // A check case's "Set it up": its paths, its Jupiter and its body, the run from the beginning.
  useCheckSetting("kirkwood", (setting) => {
    if (preview) return false;
    again(setupFrom(setup, setting));
    setRunning(startsRunning());
    return true;
  });

  const belt = <BeltView swarm={swarm} follow={setup.follow_au} />;
  if (preview) return belt;

  const p = (key: string) => t(`experiments.kirkwood.play.${key}`);
  const shown = figures(setup, swarm);
  const status = statusOf(
    (key, o) => t(`experiments.kirkwood.play.status.${key}`, o),
    setup,
    swarm,
    shown,
    running,
    locale,
  );
  const caption = "text-center text-caption text-muted";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={swarm.years > 0 && !done}
            onRunningChange={(next) => {
              if (next && done) again(setup);
              setRunning(next);
            }}
          />
          <RestartButton
            disabled={swarm.years === 0}
            onClick={() => {
              setRunning(false);
              again(setup);
            }}
          />
          <Button size="sm" variant="secondary" disabled={done} onClick={() => carry(JUMP_YEARS / LEAP_YEARS)}>
            {p("jump")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("side")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.side}
            onChange={(side: Side) => change({ side })}
            options={[
              { value: "across", label: p("across") },
              { value: "same", label: p("same") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {belt}
            <figcaption className={caption}>{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <PathView setup={setup} swarm={swarm} />
            <figcaption className={caption}>{p("path_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <KirkwoodControls setup={setup} onSetup={change} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
