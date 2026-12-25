import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DamperRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DamperComputed, DamperModel, DamperTrick } from "./damper-sections";
import { ResponseChart, SceneView, TRACE_S, TraceChart, WIND, type Moment } from "./damper-views";
import { CHECKS } from "./checks/damper";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, HOUSE_HZ, REST, steady, step, type DamperFigures, type Setup, type State } from "./simulate/damper";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the reader sets, and whether the ball hangs in the tower (taken out, its mass is kept). */
interface Play {
  setup: Setup;
  hung: boolean;
}

/** The sliders' ends: the ball in tonnes, the ropes in metres, the dampings in per cent. */
const BALL_T = { lowest: 60, highest: 3300 } as const;
const ROPE_M = { lowest: 6, highest: 20 } as const;
const PISTONS = { lowest: 0, highest: 60 } as const;
const OWN = { lowest: 0, highest: 3 } as const;
const SPEEDS = [1, 5] as const;
type Speed = (typeof SPEEDS)[number];
const START_SPEED: Speed = 5;
/** The preview hangs the ball after this many seconds on the screen, and starts over after the loop. */
const PREVIEW = { hang: 2, loop: 24 } as const;
/** The trace keeps a point every so many seconds of the tower's time. */
const TRACE_STEP_S = 0.2;
/** The tower's own time for one sway, where the wind's slider has its mark. */
const TOWER_S = 1 / HOUSE_HZ;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The setup the model runs: without the ball where it is taken out. */
const shownOf = ({ setup, hung }: Play): Setup => (hung ? setup : { ...setup, ball_t: 0 });

/** The setup a check case asks for, over the reader's; a ball of naught tonnes is one taken out. */
function playFrom({ setup, hung }: Play, setting: CheckSetting): Play {
  const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
  const ball = n("ball_t");
  return {
    setup: {
      ball_t: ball > 0 ? ball : setup.ball_t,
      rope_m: n("rope_m"),
      damping: n("damping"),
      own: n("own"),
      wind_s: n("wind_s"),
    },
    hung: "ball_t" in setting ? ball > 0 : hung,
  };
}

/** The live swing: where it stands, its time in seconds and its last minute. */
interface Swing {
  y: State;
  seconds: number;
  trace: readonly Moment[];
}

/** A swing begun `y`, its trace begun with it. */
const begun = (y: State): Swing => ({ y, seconds: 0, trace: [[0, y[0], y[0] + y[1]]] });
/** The settled swing with the minute before it; from rest where there is none to settle to. */
function settled(s: Setup): Swing {
  const start = steady(s);
  if (start === null) return begun(REST);
  return onward(s, begun(start), Math.ceil(TRACE_S / s.wind_s) * s.wind_s);
}

/** `seconds` on, a point of the trace every `TRACE_STEP_S`. */
function onward(s: Setup, from: Swing, seconds: number): Swing {
  let { y } = from;
  const trace = [...from.trace];
  const pieces = Math.max(1, Math.round(seconds / TRACE_STEP_S));
  for (let i = 1; i <= pieces; i++) {
    y = step(s, y, seconds / pieces);
    // The newest point moves along until it is a whole step from the one before it.
    const { length } = trace;
    if (length > 1 && trace[length - 1][0] - trace[length - 2][0] < TRACE_STEP_S) trace.pop();
    trace.push([from.seconds + (i * seconds) / pieces, y[0], y[0] + y[1]]);
  }
  const now = from.seconds + seconds;
  return { y, seconds: now, trace: trace.filter(([at]) => at >= now - TRACE_S) };
}

/**
 * The ball in the tower (`experiments.damper`): a tall house that the wind sways in its own beat,
 * and a ball of 660 tonnes the reader hangs in its top, from the browser port
 * (`simulate/damper.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function DamperPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.damper as DamperRequest | undefined) ?? null;
  const [chosen, setPlay] = useState<Play | null>(null);
  const play = chosen ?? (start ? { setup: start, hung: false } : null);
  return (
    <ExhibitFrame
      exhibit="damper"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.damper.at.tower")}</p>
          <p>{t("experiments.damper.at.ball")}</p>
          <p>{t("experiments.damper.at.you")}</p>
        </>
      }
      whatHappens={<DamperModel />}
      computed={<DamperComputed />}
      sweetSpot={<DamperTrick start={start} />}
    >
      {defaults.isPending || !play ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DamperPlay play={play} onPlay={setPlay} />
      )}
    </ExhibitFrame>
  );
}

/** The tower swaying, then the ball hung in it, for the overview. */
export function DamperPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.damper as DamperRequest | undefined;
  return start ? <DamperPlay play={{ setup: start, hung: false }} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far the tower sways in the end, with the ball and without. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  hung: boolean,
  shown: DamperFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.damper.play.status.${key}`, values);
  const n = (v: number) => formatNumber(v, 1, locale);
  const { house_cm: house, bare_cm: bare } = shown;
  if (house === null) return s("endless");
  if (!hung) return s("bare", { bare: n(house) });
  if (bare === null) return s("saved", { house: n(house) });
  return s(house < 0.98 * bare ? "less" : "no_help", { house: n(house), bare: n(bare) });
}

/** The tuning and the wind at one press, above the views. */
function DamperChoices({ play, onPlay, shown }: { play: Play; onPlay: (next: Play) => void; shown: DamperFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.damper.play.${key}`);
  const { setup, hung } = play;
  const { best_rope_m: rope, best_damping: damping, worst_s: worst } = shown;
  const withWind = (wind_s: number) =>
    onPlay({ ...play, setup: { ...setup, wind_s: clamp(wind_s, WIND.lowest, WIND.highest) } });
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={!hung || rope === null || damping === null}
        onClick={() => onPlay({ setup: { ...setup, rope_m: rope ?? setup.rope_m, damping: damping ?? 0 }, hung })}
      >
        {p("tune")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => withWind(TOWER_S)}>
        {p("in_beat")}
      </Button>
      <Button variant="secondary" size="sm" disabled={worst === null} onClick={() => withWind(worst ?? TOWER_S)}>
        {p("worst_wind")}
      </Button>
    </div>
  );
}

/** The ball, its ropes and pistons, the wind and the tower's own damping. */
function DamperSliders({ play, onPlay }: { play: Play; onPlay: (next: Play) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.damper.play.${key}`);
  const { setup, hung } = play;
  const change = (next: Partial<Setup>) => onPlay({ hung, setup: { ...setup, ...next } });
  return (
    <>
      <SliderField
        label={p("rope")}
        unit="m"
        value={setup.rope_m}
        min={ROPE_M.lowest}
        max={ROPE_M.highest}
        step={0.02}
        digits={2}
        hint={p("rope_hint")}
        disabled={!hung}
        onChange={(v) => change({ rope_m: clamp(v, ROPE_M.lowest, ROPE_M.highest) })}
      />
      <SliderField
        label={p("pistons")}
        unit="%"
        value={setup.damping * 100}
        min={PISTONS.lowest}
        max={PISTONS.highest}
        step={1}
        digits={0}
        hint={p("pistons_hint")}
        disabled={!hung}
        onChange={(v) => change({ damping: clamp(v, PISTONS.lowest, PISTONS.highest) / 100 })}
      />
      <SliderField
        label={p("mass")}
        unit="t"
        value={setup.ball_t}
        min={BALL_T.lowest}
        max={BALL_T.highest}
        step={60}
        digits={0}
        marks={[660]}
        hint={p("mass_hint")}
        disabled={!hung}
        onChange={(v) => change({ ball_t: clamp(v, BALL_T.lowest, BALL_T.highest) })}
      />
      <SliderField
        label={p("wind")}
        unit="s"
        value={setup.wind_s}
        min={WIND.lowest}
        max={WIND.highest}
        step={0.05}
        digits={2}
        marks={[TOWER_S]}
        hint={p("wind_hint")}
        onChange={(v) => change({ wind_s: clamp(v, WIND.lowest, WIND.highest) })}
      />
      <SliderField
        label={p("own")}
        unit="%"
        value={setup.own * 100}
        min={OWN.lowest}
        max={OWN.highest}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("own_hint")}
        onChange={(v) => change({ own: clamp(v, OWN.lowest, OWN.highest) / 100 })}
      />
    </>
  );
}

/** What is seen, and the figures of the settled swing. */
function DamperReadout({ hung, shown }: { hung: boolean; shown: DamperFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.damper.play.${key}`, o);
  const percent = (share: number | null) => (share === null ? null : 100 * share);
  const endless = p("endless");
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, hung, shown, locale)}
      </p>
      <Figures
        tiles={[
          {
            key: "worst",
            label: p("worst"),
            value: shown.worst_cm,
            digits: 1,
            unit: "cm",
            note: shown.worst_s === null ? endless : p("worst_note", { s: formatNumber(shown.worst_s, 2, locale) }),
          },
          { key: "ball", label: p("ball"), value: hung ? shown.ball_s : null, digits: 2, unit: "s" },
          { key: "swing", label: p("swing"), value: shown.swing_cm, digits: 0, unit: "cm" },
          {
            key: "behind",
            label: p("behind"),
            value: shown.behind_deg === null ? null : shown.behind_deg / 360,
            digits: 2,
            note: hung ? p("behind_note") : undefined,
          },
          { key: "taken", label: p("taken"), value: percent(shown.taken), digits: 0, unit: "%" },
          { key: "gusts", label: p("gusts"), value: hung ? percent(shown.gusts) : null, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function DamperPlay({
  play,
  onPlay,
  preview = false,
  paused = false,
}: { play: Play; onPlay?: (next: Play) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(START_SPEED);
  const [swing, setSwing] = useState<Swing>(() => settled(shownOf(play)));
  const [clock, setClock] = useState(0);
  const hung = preview ? clock >= PREVIEW.hang : play.hung;
  const setup = useMemo(() => shownOf({ setup: play.setup, hung }), [play.setup, hung]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    if (preview && clock + dt >= PREVIEW.loop) {
      setClock(0);
      setSwing(settled(shownOf({ ...play, hung: false })));
      return;
    }
    if (preview) setClock(clock + dt);
    setSwing(onward(setup, swing, dt * speed));
  });

  /** Another tuning or wind: a moving tower takes it up as it goes, one that is paused is shown settled. */
  const change = (next: Play) => {
    if (!running) setSwing(settled(shownOf(next)));
    onPlay?.(next);
  };
  /** The ball hung in or taken out: hung in, it starts at rest in the swaying tower. */
  const hang = () => {
    const [x, , v, , phase] = swing.y;
    setSwing({ ...swing, y: [x, 0, v, 0, phase] });
    onPlay?.({ ...play, hung: !play.hung });
    setRunning(true);
  };

  // A check case's "Set it up": its ball, ropes, pistons, tower and wind, already settled.
  useCheckSetting("damper", (setting) => {
    if (preview || !onPlay) return false;
    const next = playFrom(play, setting);
    onPlay(next);
    setSwing(settled(shownOf(next)));
    return true;
  });

  const scene = <SceneView setup={setup} now={swing.y} />;
  if (preview || !onPlay) return scene;

  const p = (key: string) => t(`experiments.damper.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={hang}>
            {p(hung ? "take_out" : "hang")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSwing(begun(REST))} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <DamperChoices play={play} onPlay={change} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TraceChart trace={swing.trace} hung={hung} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.damper.chart.trace_caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ResponseChart setup={play.setup} hung={hung} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.damper.chart.response_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <DamperSliders play={play} onPlay={change} />
          <DamperReadout hung={hung} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
