import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BallisticRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BallisticComputed, BallisticModel, BallisticTrick } from "./ballistic-sections";
import { APPROACH_S, SceneView, SwingChart, type Face, type Kind, type Moment } from "./ballistic-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ballistic";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ROBINS,
  ROBINS_BALL_KG,
  ROBINS_SPEED_M_S,
  angleDeg,
  box,
  figures,
  type BallisticFigures,
  type Pendulum,
  type Shot,
} from "./simulate/ballistic";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = BallisticRequest;

/** The sliders' ends: the ball in g, its speed in m/s, the box in kg, its rods in m. */
const BALL_G = { lowest: 5, highest: 2000 } as const;
const SPEED = { lowest: 1, highest: 1000 } as const;
const MASS_KG = { lowest: 0.2, highest: 50 } as const;
const LENGTH_M = { lowest: 0.25, highest: 3 } as const;
/** The preview's loop: thrown on the soft face, then on the hard one, s each. */
const PREVIEW_S = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const pendulumOf = (setup: Setup): Pendulum =>
  setup.pendulum === "robins" ? ROBINS : box(setup.mass_kg, setup.length_m);
const shotOf = (setup: Setup): Shot => ({
  ball_kg: setup.ball_kg,
  speed_m_s: setup.speed_m_s,
  restitution: setup.face === "hard" ? setup.restitution : 0,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key] as number);
  return {
    pendulum: setting.pendulum === "robins" ? "robins" : setting.pendulum === "box" ? "box" : current.pendulum,
    mass_kg: n("mass_kg"),
    length_m: n("length_m"),
    ball_kg: n("ball_kg"),
    speed_m_s: n("speed_m_s"),
    face: setting.face === "hard" ? "hard" : setting.face === "soft" ? "soft" : current.face,
    restitution: n("restitution"),
  };
}

/** Where everything is `clock` seconds after the throw (null: not thrown): the ball on its
 *  way, then the swing exactly, the drag pointer at the highest angle reached so far. */
function momentOf(setup: Setup, shown: BallisticFigures, clock: number | null): Moment {
  const still: Moment = { angle: 0, pointer: null, ball: "ready", progress: 0, back: 0 };
  if (clock === null) return still;
  if (clock < APPROACH_S) return { ...still, ball: "flying", progress: clock / APPROACH_S };
  const since = clock - APPROACH_S;
  const angle = angleDeg(pendulumOf(setup), shotOf(setup), since);
  const quarter = shown.period_s === null ? Infinity : shown.over ? shown.period_s / 2 : shown.period_s / 4;
  const pointer = since >= quarter ? (shown.top_deg ?? 180) : Math.max(0, angle);
  const stays = setup.face === "soft" || setup.restitution === 0;
  const ball = stays ? "in" : shown.ball_m_s < 0 ? "back" : "drop";
  return { angle, pointer, ball, progress: since, back: Math.abs(shown.ball_m_s) / setup.speed_m_s };
}

/**
 * The ballistic pendulum (`experiments.ballistic`): a ball thrown into a box of
 * sand, or off its hard side, or Robins' musket ball into his iron pendulum;
 * the swing and the speed read back from it, from the browser port
 * (`simulate/ballistic.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function BallisticPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ballistic as BallisticRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const held = useHeld();
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ballistic"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ballistic.at.box")}</p>
          <p>{t("experiments.ballistic.at.turn")}</p>
          <p>{t("experiments.ballistic.at.robins")}</p>
        </>
      }
      whatHappens={<BallisticModel />}
      computed={<BallisticComputed />}
      sweetSpot={<BallisticTrick start={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BallisticPlay setup={setup} start={start} onSetup={setSetup} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The ball thrown into the sand and off the hard face in turn, for the overview. */
export function BallisticPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ballistic as BallisticRequest | undefined;
  return start ? <BallisticPlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: ready to throw, the ball in the sand or the wood, bounced back, or over the top. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: BallisticFigures,
  hit: boolean,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.ballistic.play.status.${key}`, values);
  const robins = setup.pendulum === "robins";
  if (!hit) return s(robins ? "ready_robins" : "ready", { v: n(setup.speed_m_s, 1) });
  const top = n(shown.top_deg ?? 0, 1);
  const swing = shown.over
    ? s("over", {})
    : robins
      ? s("swing_robins", { top, chord: n((shown.chord_m ?? 0) * 100, 1) })
      : s("swing", { top, rise: n((shown.rise_m ?? 0) * 100, 2) });
  const V = n(shown.point_m_s, 2);
  const stays = setup.face === "soft" || setup.restitution === 0;
  let first: string;
  if (stays) first = s(robins ? "wood" : "sand", { V });
  else if (shown.ball_m_s < 0) first = s("bounced", { back: n(-shown.ball_m_s, 2), V });
  else first = s("follows", { fwd: n(shown.ball_m_s, 2), V });
  return `${first} ${swing}`;
}

/** The pendulum and the face the ball strikes, above the views. */
function BallisticChoices({ setup, start, onSetup }: { setup: Setup; start: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ballistic.play.${key}`);
  const robins = setup.pendulum === "robins";
  const choose = (kind: Kind) =>
    onSetup(
      kind === "robins"
        ? { ...setup, pendulum: kind, ball_kg: ROBINS_BALL_KG, speed_m_s: ROBINS_SPEED_M_S }
        : { ...setup, pendulum: kind, ball_kg: start.ball_kg, speed_m_s: start.speed_m_s },
    );
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("pendulums")}
        labelPlacement="above"
        size="sm"
        value={setup.pendulum}
        onChange={(v: Kind) => choose(v)}
        options={[
          { value: "box", label: p("pendulum_box") },
          { value: "robins", label: p("pendulum_robins") },
        ]}
      />
      <ToggleGroup
        label={p("faces")}
        labelPlacement="above"
        size="sm"
        value={setup.face}
        onChange={(v: Face) => onSetup({ ...setup, face: v })}
        options={[
          { value: "soft", label: p(robins ? "face_wood" : "face_sand") },
          { value: "hard", label: p(robins ? "face_iron" : "face_board") },
        ]}
      />
    </div>
  );
}

/** The ball, the box and the hard face's bounce, the status and the figures, in the column beside the views. */
function BallisticControls({
  setup,
  onSetup,
  shown,
  status,
  held,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: BallisticFigures;
  status: string;
  held: Held;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ballistic.play.${key}`);
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const hidden = !held.shown;
  const flies = setup.face === "hard" && setup.restitution > 0;
  return (
    <>
      <SliderField
        label={p("ball")}
        unit="g"
        value={setup.ball_kg * 1000}
        min={BALL_G.lowest}
        max={BALL_G.highest}
        step={1}
        digits={1}
        log
        marks={[37.8, 57.7]}
        hint={p("ball_hint")}
        onChange={(v) => set({ ball_kg: clamp(v, BALL_G.lowest, BALL_G.highest) / 1000 })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={0.1}
        digits={1}
        log
        marks={[15, 510]}
        hint={p("speed_hint")}
        onChange={(v) => set({ speed_m_s: clamp(v, SPEED.lowest, SPEED.highest) })}
      />
      {setup.pendulum === "box" ? (
        <>
          <SliderField
            label={p("mass")}
            unit="kg"
            value={setup.mass_kg}
            min={MASS_KG.lowest}
            max={MASS_KG.highest}
            step={0.1}
            digits={2}
            log
            marks={[1]}
            hint={p("mass_hint")}
            onChange={(v) => set({ mass_kg: clamp(v, MASS_KG.lowest, MASS_KG.highest) })}
          />
          <SliderField
            label={p("length")}
            unit="m"
            value={setup.length_m}
            min={LENGTH_M.lowest}
            max={LENGTH_M.highest}
            step={0.05}
            digits={2}
            marks={[1]}
            hint={p("length_hint")}
            onChange={(v) => set({ length_m: clamp(v, LENGTH_M.lowest, LENGTH_M.highest) })}
          />
        </>
      ) : (
        <p className="text-sm text-secondary">{p("robins_note")}</p>
      )}
      <SliderField
        label={p("restitution")}
        unit=""
        value={setup.restitution}
        min={0}
        max={1}
        step={0.01}
        digits={2}
        marks={[0.75]}
        disabled={setup.face !== "hard"}
        hint={p("restitution_hint")}
        onChange={(v) => set({ restitution: clamp(v, 0, 1) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "point", label: p("point"), value: shown.point_m_s, digits: 2, unit: "m/s", held: hidden },
          {
            key: "top",
            label: p("top"),
            value: shown.top_deg,
            digits: 1,
            unit: "°",
            note: shown.over ? p("over") : undefined,
            held: hidden,
          },
          {
            key: "rise",
            label: p("rise"),
            value: shown.rise_m === null ? null : shown.rise_m * 100,
            digits: 2,
            unit: "cm",
            held: hidden,
          },
          {
            key: "ribbon",
            label: p("ribbon"),
            value: shown.chord_m === null ? null : shown.chord_m * 100,
            digits: 1,
            unit: "cm",
            held: hidden,
          },
          {
            key: "read",
            label: p("read"),
            value: shown.read_m_s,
            digits: 1,
            unit: "m/s",
            note: p("as_if"),
            held: hidden,
          },
          { key: "higher", label: p("higher"), value: shown.higher, digits: 2, unit: "×", held: hidden },
          {
            key: "back",
            label: p("back"),
            value: flies ? -shown.ball_m_s : null,
            digits: 2,
            unit: "m/s",
            note: flies ? undefined : p("in"),
          },
          { key: "lost", label: p("lost"), value: 100 * shown.lost, digits: 1, unit: "%" },
          { key: "period", label: p("period"), value: shown.period_s, digits: 3, unit: "s" },
        ]}
      />
    </>
  );
}

function BallisticPlay({
  setup,
  start,
  onSetup,
  held,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const face: Face = preview ? (Math.floor((clock ?? 0) / PREVIEW_S) % 2 ? "hard" : "soft") : setup.face;
  const played = { ...setup, face };
  const pendulum = pendulumOf(played);
  const shot = shotOf(played);
  const f = figures(pendulum, shot);
  const since = preview ? (clock ?? 0) % PREVIEW_S : clock;
  useFrameLoop(running, (dt) => setClock((c) => (preview ? ((c ?? 0) + dt) % (2 * PREVIEW_S) : (c ?? 0) + dt)));
  const moment = momentOf(played, f, since);

  /** Back to the ball in the hand, the pendulum at rest. */
  const change = (next: Setup) => {
    setClock(null);
    setRunning(false);
    onSetup?.(next);
  };
  const runOrPause = (on: boolean) => {
    if (on) held?.show();
    setRunning(on);
  };

  // A check case's "Set it up": its pendulum and ball, thrown at once.
  useCheckSetting("ballistic", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    runOrPause(true);
    return true;
  });

  const scene = (
    <SceneView
      kind={setup.pendulum}
      face={face}
      ballKg={setup.ball_kg}
      moment={moment}
      chordM={f.chord_m}
      ribbonM={pendulum.ribbon_m}
    />
  );
  if (preview || !onSetup || !held) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.ballistic.play.${key}`, o);
  const hit = clock !== null && clock >= APPROACH_S;
  // The answer, the port's: how much higher a ball bouncing back off the hard face swings it.
  const bounced = figures(pendulum, { ...shot, restitution: setup.restitution });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={runOrPause} started={clock !== null} />
          <RestartButton onClick={() => setClock(null)} onRunningChange={runOrPause} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BallisticChoices setup={setup} start={start} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(setup.pendulum === "robins" ? "caption_robins" : "caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SwingChart p={pendulum} s={shot} shown={f} since={hit && clock !== null ? clock - APPROACH_S : null} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ballistic.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BallisticControls
            setup={setup}
            onSetup={change}
            shown={f}
            status={statusOf(t, setup, f, hit, locale)}
            held={held}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm text-secondary">
          {p("answer", {
            higher: formatNumber(bounced.higher, 2, locale),
            e: formatNumber(setup.restitution, 2, locale),
          })}
        </p>
      </HeldAnswer>
    </WidgetCard>
  );
}
