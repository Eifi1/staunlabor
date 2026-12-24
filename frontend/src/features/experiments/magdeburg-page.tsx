import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MagdeburgRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/magdeburg";
import { ExhibitFrame } from "./exhibit-frame";
import { MagdeburgComputed, MagdeburgModel, MagdeburgTrick } from "./magdeburg-sections";
import { ForceChart, SceneView, STILL, type Motion } from "./magdeburg-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Hemispheres, type MagdeburgFigures } from "./simulate/magdeburg";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Teams = "two" | "tree";

/** Everything the reader sets: the hemispheres and pump, the strokes pumped, the horses in a team, the teams. */
interface Setup {
  ball: Hemispheres;
  strokes: number;
  horses: number;
  teams: Teams;
}

/** The last pull: whether the halves held, and the force and pull it was between. */
interface Outcome {
  parted: boolean;
  force_n: number;
  pull_n: number;
  horses: number;
}

/** What is moving: a stroke of the pump or a pull, and for how long already. */
interface Animation {
  kind: "stroke" | "pull";
  t: number;
  outcome: Outcome | null;
}

/** The sliders' ends: horses in a team, across in cm, a stroke in litres, the dead space in mL, the height in m. */
const HORSES = { lowest: 1, highest: 100 } as const;
const DIAMETER_CM = { lowest: 10, highest: 100 } as const;
const STROKE_L = { lowest: 0.5, highest: 5 } as const;
const DEAD_ML = { lowest: 0, highest: 200 } as const;
const ALTITUDE_M = { lowest: 0, highest: 4500 } as const;
/** How long a stroke and a pull are drawn, in seconds; how far the halves fly and the horses lean. */
const STROKE_S = 0.4;
const PULL_S = 1.4;
const TAKE_S = 0.5;
const FLY = 22;
const LEAN = 7;
/** The preview's loop: strokes a second up to a tenth, then a rest. */
const PREVIEW = { rate: 25, loop: 5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: MagdeburgRequest): Setup {
  const { diameter_m, stroke_l, dead_l, altitude_m } = start;
  return {
    ball: { diameter_m, stroke_l, dead_l, altitude_m },
    strokes: start.strokes,
    horses: start.horses,
    teams: start.teams,
  };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const { ball } = current;
  return {
    ball: {
      diameter_m: n("diameter_m", ball.diameter_m),
      stroke_l: n("stroke_l", ball.stroke_l),
      dead_l: n("dead_l", ball.dead_l),
      altitude_m: n("altitude_m", ball.altitude_m),
    },
    strokes: Math.round(n("strokes", current.strokes)),
    horses: Math.round(n("horses", current.horses)),
    teams: setting.teams === "tree" ? "tree" : setting.teams === "two" ? "two" : current.teams,
  };
}

/** The drawing's motion at this moment of an animation, over whether the halves lie apart
 *  (after a won pull, with its bang still written beside them). */
function motionOf(animation: Animation | null, apart: boolean): Motion {
  if (!animation) return { ...STILL, apart: apart ? FLY : 0, bang: apart };
  if (animation.kind === "stroke") return { ...STILL, piston: Math.sin((Math.PI * animation.t) / STROKE_S) };
  const lean = LEAN * Math.min(1, animation.t / TAKE_S);
  if (!animation.outcome?.parted) {
    const shake = animation.t > TAKE_S ? Math.sin(animation.t * 40) * 1.2 : 0;
    return { ...STILL, lean: lean + shake };
  }
  const fly = FLY * clamp((animation.t - TAKE_S) / 0.3, 0, 1);
  return { ...STILL, lean, apart: fly, bang: animation.t > TAKE_S };
}

/**
 * The Magdeburg hemispheres (`experiments.magdeburg`): two halves of a ball, a
 * pump that draws the air out stroke by stroke, and teams of horses that try
 * to part them, from the browser port (`simulate/magdeburg.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MagdeburgPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.magdeburg as MagdeburgRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="magdeburg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.magdeburg.at.halves")}</p>
          <p>{t("experiments.magdeburg.at.valve")}</p>
          <p>{t("experiments.magdeburg.at.guericke")}</p>
        </>
      }
      whatHappens={<MagdeburgModel />}
      computed={<MagdeburgComputed />}
      sweetSpot={<MagdeburgTrick ball={start ? startOf(start).ball : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MagdeburgPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The pump drawing the air out to a tenth, again and again, for the overview. */
export function MagdeburgPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magdeburg as MagdeburgRequest | undefined;
  return start ? <MagdeburgPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the air inside and its force, then how the last pull went. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: MagdeburgFigures,
  outcome: Outcome | null,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.magdeburg.play.status.${key}`, values);
  if (outcome?.parted) {
    return s("parted", {
      horses: String(outcome.horses),
      pull: n(outcome.pull_n / 1000, 1),
      force: n(outcome.force_n / 1000, 1),
    });
  }
  const air =
    setup.strokes === 0
      ? s("full", { outside: n(shown.outside_pa / 1000, 1) })
      : s("pumped", {
          n: String(setup.strokes),
          left: n(100 * shown.left, 1),
          force: n(shown.force_n / 1000, 1),
          kg: n(shown.weight_kg, 0),
        });
  if (!outcome) return air;
  return `${air} ${s("held", { horses: String(outcome.horses), pull: n(outcome.pull_n / 1000, 1) })}`;
}

/** The teams and the button that brings as many horses as it takes, above the views. */
function MagdeburgChoices({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: MagdeburgFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magdeburg.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("teams")}
        labelPlacement="above"
        size="sm"
        value={setup.teams}
        onChange={(v: Teams) => onSetup({ ...setup, teams: v })}
        options={[
          { value: "two", label: p("team_two") },
          { value: "tree", label: p("team_tree") },
        ]}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={shown.horses_needed === 0}
        onClick={() => onSetup({ ...setup, horses: clamp(shown.horses_needed, HORSES.lowest, HORSES.highest) })}
      >
        {p("needed")}
      </Button>
    </div>
  );
}

/** The horses, the hemispheres and the pump, what is seen and the figures, in the column beside the views. */
function MagdeburgControls({
  setup,
  onSetup,
  shown,
  outcome,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: MagdeburgFigures;
  outcome: Outcome | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.magdeburg.play.${key}`, o);
  const { ball } = setup;
  const withBall = (next: Partial<Hemispheres>) => onSetup({ ...setup, ball: { ...ball, ...next } });
  const all = setup.teams === "two" ? 2 * setup.horses : setup.horses;
  return (
    <>
      <SliderField
        label={p("horses")}
        unit=""
        value={setup.horses}
        min={HORSES.lowest}
        max={HORSES.highest}
        step={1}
        digits={0}
        marks={[8, 23]}
        hint={p("horses_hint")}
        onChange={(v) => onSetup({ ...setup, horses: Math.round(clamp(v, HORSES.lowest, HORSES.highest)) })}
      />
      <SliderField
        label={p("diameter")}
        unit="cm"
        value={ball.diameter_m * 100}
        min={DIAMETER_CM.lowest}
        max={DIAMETER_CM.highest}
        step={1}
        digits={0}
        marks={[42, 50]}
        hint={p("diameter_hint")}
        onChange={(v) => withBall({ diameter_m: clamp(v, DIAMETER_CM.lowest, DIAMETER_CM.highest) / 100 })}
      />
      <SliderField
        label={p("stroke")}
        unit="L"
        value={ball.stroke_l}
        min={STROKE_L.lowest}
        max={STROKE_L.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("stroke_hint")}
        onChange={(v) => withBall({ stroke_l: clamp(v, STROKE_L.lowest, STROKE_L.highest) })}
      />
      <SliderField
        label={p("dead")}
        unit="mL"
        value={ball.dead_l * 1000}
        min={DEAD_ML.lowest}
        max={DEAD_ML.highest}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("dead_hint")}
        onChange={(v) => withBall({ dead_l: clamp(v, DEAD_ML.lowest, DEAD_ML.highest) / 1000 })}
      />
      <SliderField
        label={p("altitude")}
        unit="m"
        value={ball.altitude_m}
        min={ALTITUDE_M.lowest}
        max={ALTITUDE_M.highest}
        step={10}
        digits={0}
        marks={[2502]}
        hint={p("altitude_hint")}
        onChange={(v) => withBall({ altitude_m: clamp(v, ALTITUDE_M.lowest, ALTITUDE_M.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, outcome, locale)}
      </p>
      <Figures
        tiles={[
          { key: "inside", label: p("inside"), value: shown.inside_pa / 1000, digits: 1, unit: "kPa" },
          { key: "force", label: p("force"), value: shown.force_n / 1000, digits: 1, unit: "kN" },
          {
            key: "pull",
            label: p("pull_tile"),
            value: shown.pull_n / 1000,
            digits: 1,
            unit: "kN",
            note: setup.teams === "two" ? p("pull_note", { all: String(all) }) : undefined,
          },
          { key: "needed", label: p("needed_tile"), value: shown.horses_needed, digits: 0 },
          {
            key: "tenth",
            label: p("tenth_tile"),
            value: shown.tenth_strokes,
            digits: 0,
            note: shown.tenth_strokes === null ? p("never") : undefined,
          },
          { key: "limit", label: p("limit"), value: shown.limit_force_n / 1000, digits: 1, unit: "kN" },
          { key: "outside", label: p("outside"), value: shown.outside_pa / 1000, digits: 1, unit: "kPa" },
          { key: "chill", label: p("chill"), value: shown.chill_k, digits: 1, unit: "K" },
        ]}
      />
    </>
  );
}

function MagdeburgPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [animation, setAnimation] = useState<Animation | null>(null);
  const [apart, setApart] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const strokes = preview ? Math.min(79, Math.floor((clock % PREVIEW.loop) * PREVIEW.rate)) : setup.strokes;
  const shown = figures(setup.ball, apart ? 0 : strokes, setup.horses);

  /** An animation's end: after a pull the halves either held or lie apart, the air rushed in. */
  const finish = (done: Animation) => {
    setAnimation(null);
    if (done.kind !== "pull" || !done.outcome) return;
    setOutcome(done.outcome);
    if (done.outcome.parted) {
      setApart(true);
      onSetup?.({ ...setup, strokes: 0 });
    }
  };

  useFrameLoop(preview ? running : animation !== null, (dt) => {
    if (preview) {
      setClock((c) => c + dt);
      return;
    }
    const next = animation ? { ...animation, t: animation.t + dt } : null;
    if (next && next.t >= (next.kind === "stroke" ? STROKE_S : PULL_S)) finish(next);
    else setAnimation(next);
  });

  /** Plays `kind`, or for a reader who asked for reduced motion goes straight to its end. */
  const play = (kind: Animation["kind"], result: Outcome | null) => {
    const start: Animation = { kind, t: 0, outcome: result };
    if (startsRunning()) setAnimation(start);
    else finish({ ...start, t: kind === "stroke" ? STROKE_S : PULL_S });
  };

  /** Any change but a pull: the halves back together, the last pull forgotten. */
  const change = (next: Setup) => {
    setApart(false);
    setOutcome(null);
    onSetup?.(next);
  };
  const pump = (more: number) => {
    change({ ...setup, strokes: Math.min(100_000, (apart ? 0 : setup.strokes) + more) });
    play("stroke", null);
  };
  const pull = () => {
    setOutcome(null);
    const result = { parted: !shown.holds, force_n: shown.force_n, pull_n: shown.pull_n, horses: setup.horses };
    play("pull", result);
  };

  // A check case's "Set it up": its hemispheres, pump, strokes and teams.
  useCheckSetting("magdeburg", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = (
    <SceneView
      ball={setup.ball}
      shown={shown}
      horses={setup.horses}
      tree={setup.teams === "tree"}
      motion={motionOf(animation, apart)}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.magdeburg.play.${key}`);
  const tenth = shown.tenth_strokes;
  const busy = animation?.kind === "pull";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {/* The strokes as numbers, as the other pages' "+1" and "+10" (their words the
              name): with the tenth, venting and the pull the row is one line on a phone. */}
          <Button variant="secondary" size="sm" disabled={busy} aria-label={p("pump")} onClick={() => pump(1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button variant="secondary" size="sm" disabled={busy} aria-label={p("pump10")} onClick={() => pump(10)}>
            +{formatNumber(10, 0, locale)}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || tenth === null || (!apart && setup.strokes >= tenth)}
            onClick={() => tenth !== null && pump(tenth - (apart ? 0 : setup.strokes))}
          >
            {p("tenth")}
          </Button>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => change({ ...setup, strokes: 0 })}>
            {p("vent")}
          </Button>
          <Button size="sm" disabled={busy || apart} onClick={pull}>
            {p("pull")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MagdeburgChoices setup={setup} onSetup={change} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ForceChart ball={setup.ball} strokes={apart ? 0 : setup.strokes} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.magdeburg.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MagdeburgControls setup={setup} onSetup={change} shown={shown} outcome={outcome} />
        </div>
      </div>
    </WidgetCard>
  );
}
