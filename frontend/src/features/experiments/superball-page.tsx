import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SuperballRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/superball";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  figures,
  GRIP,
  LIFT,
  place,
  SPEED_M_S,
  SPIN_S,
  type SuperballFigures,
  type Throw,
} from "./simulate/superball";
import { SIDE } from "./stage";
import { SuperballComputed, SuperballModel, SuperballTrick } from "./superball-sections";
import { BounceChart, TableView } from "./superball-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, a quarter and a tenth of it: the whole throw takes less than half a second. */
const SPEEDS = [1, 0.25, 0.1] as const;
/** The preview: slowed down like the page, with a rest at the end, in seconds of the throw's own time. */
const PREVIEW = { speed: 0.1, rest: 0.12 } as const;

/** The three balls to choose from: how much each reverses along the surface and across it. */
type Kind = "real" | "ideal" | "smooth";
const KINDS: Record<Kind, Pick<Throw, "grip" | "lift">> = {
  real: { grip: 0.76, lift: 0.96 },
  ideal: { grip: 1, lift: 1 },
  smooth: { grip: -1, lift: 0.96 },
};
const KIND_NAMES = Object.keys(KINDS) as Kind[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.superball.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The ball that turns back (`experiments.superball`): a super ball thrown under a table comes out again on the thrower's side,
 * from the browser port (`simulate/superball.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function SuperballPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.superball as SuperballRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="superball"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.superball.at.table")}</p>
          <p>{t("experiments.superball.at.guess")}</p>
        </>
      }
      whatHappens={<SuperballModel />}
      computed={<SuperballComputed />}
      sweetSpot={<SuperballTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SuperballPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The throw again and again, for the overview. */
export function SuperballPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.superball as SuperballRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Throw } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt * PREVIEW.speed));
  return <TableView ball={start} seconds={clock % (figures(start).end_s + PREVIEW.rest)} />;
}

/** The throw a check case asks for, over the reader's. */
function throwFrom(was: Throw, setting: CheckSetting): Throw {
  const n = (key: keyof Throw) => settingNumber(setting, key, was[key]);
  return {
    speed_m_s: n("speed_m_s"),
    angle_deg: n("angle_deg"),
    spin_s: n("spin_s"),
    grip: n("grip"),
    lift: n("lift"),
  };
}

/** The ball's grip and bounce, and how it is thrown. */
function SuperballSliders({ ball, onChange }: { ball: Throw; onChange: (change: Partial<Throw>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("grip")}
        unit=""
        value={ball.grip}
        min={GRIP[0]}
        max={GRIP[1]}
        step={0.01}
        digits={2}
        marks={[0, 0.76]}
        hint={p("grip_hint")}
        onChange={(v) => onChange({ grip: clamp(v, GRIP) })}
      />
      <SliderField
        label={p("lift")}
        unit=""
        value={ball.lift}
        min={LIFT[0]}
        max={LIFT[1]}
        step={0.01}
        digits={2}
        marks={[0.96]}
        hint={p("lift_hint")}
        onChange={(v) => onChange({ lift: clamp(v, LIFT) })}
      />
      <SliderField
        label={p("spin")}
        unit="1/s"
        value={ball.spin_s}
        min={SPIN_S[0]}
        max={SPIN_S[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("spin_hint")}
        onChange={(v) => onChange({ spin_s: clamp(v, SPIN_S) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={ball.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={ball.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED_M_S) })}
      />
    </>
  );
}

/** What the throw came to, once it is over: before, the figures would give it away. */
function SuperballTiles({ shown }: { shown: SuperballFigures | null }) {
  const { p } = useWords();
  const of = (value: number | undefined) => value ?? null;
  return (
    <Figures
      tiles={[
        { key: "along", label: p("along_tile"), value: shown && 100 * shown.along, digits: 0, unit: "%" },
        { key: "bounces", label: p("bounces_tile"), value: of(shown?.bounces), digits: 0 },
        { key: "deepest", label: p("deepest_tile"), value: of(shown?.deepest_m), digits: 2, unit: "m" },
        { key: "end_spin", label: p("end_spin_tile"), value: of(shown?.end_spin_s), digits: 1, unit: "1/s" },
        { key: "kept", label: p("kept_tile"), value: shown && 100 * shown.kept, digits: 0, unit: "%" },
        { key: "friction", label: p("friction_tile"), value: of(shown?.friction), digits: 2 },
      ]}
    />
  );
}

function SuperballPlay({ start }: { start: Throw }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // The ball waits in the hand, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [ball, setBall] = useState<Throw>(start);
  const [seconds, setSeconds] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.1);
  const shown = useMemo(() => figures(ball), [ball]);
  const done = seconds >= shown.end_s;

  useFrameLoop(running, (dt) => {
    const next = seconds + dt * speed;
    setSeconds(Math.min(next, shown.end_s));
    if (next >= shown.end_s) setRunning(false);
  });

  /** Another ball or throw begins in the hand; a running one starts over. */
  const change = (next: Partial<Throw>) => {
    setBall((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  /** Throws; for a reader who asked for reduced motion the ball is at the end of its way at once. */
  const go = (next: Throw) => {
    const moves = startsRunning();
    setBall(next);
    setSeconds(moves ? 0 : figures(next).end_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its ball and throw, and off it goes.
  useCheckSetting("superball", (setting) => {
    go(throwFrom(ball, setting));
    return true;
  });

  const run = (on: boolean) => {
    if (on && (done || !startsRunning())) go(ball);
    else setRunning(on);
  };
  const says = done
    ? p(`status.${shown.outcome}`, {
        bounces: n(shown.bounces, 0),
        speed: n(Math.abs(shown.along) * ball.speed_m_s * Math.cos((ball.angle_deg * Math.PI) / 180), 1),
        height: n(100 * shown.end_height_m, 0),
      })
    : p(seconds > 0 ? "status.running" : "status.guess");
  const kind = KIND_NAMES.find((name) => KINDS[name].grip === ball.grip && KINDS[name].lift === ball.lift);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={kind ?? ""}
            onChange={(v: string) => {
              const next = KIND_NAMES.find((name) => name === v);
              if (next) change(KINDS[next]);
            }}
            options={KIND_NAMES.map((name) => ({ value: name as string, label: p(`kinds.${name}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <TableView ball={ball} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BounceChart ball={ball} bounces={place(ball, seconds).bounces} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.superball.bars.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <SuperballSliders ball={ball} onChange={change} />
          <SuperballTiles shown={done ? shown : null} />
        </div>
      </div>
    </WidgetCard>
  );
}
