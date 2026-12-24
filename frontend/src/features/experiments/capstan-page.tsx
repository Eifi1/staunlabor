import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { CapstanRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CapstanComputed, CapstanModel, CapstanTrick } from "./capstan-sections";
import { AlongChart, pullText, SceneView, turnsText } from "./capstan-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/capstan";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FIBRE_KINETIC,
  motion,
  MOST_TURNS,
  PAIRS,
  STEP_TURNS,
  type Bollard,
  type CapstanFigures,
  type Motion,
  type Pair,
} from "./simulate/capstan";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Choice = Pair | "custom";
const CHOICES: readonly Choice[] = ["euler", "climbing", "wire", "hmpe", "custom"];

/** Everything the reader sets: the bollard and its rope, and which pair of rope and post it is. */
interface Setup {
  bollard: Bollard;
  pair: Choice;
}

/** The sliders' ends: the coefficient, the boat's pull in kN, the hand's in N, the post's radius in cm. */
const MU = { lowest: 0.05, highest: 0.8 } as const;
const LOAD_KN = { lowest: 0.1, highest: 1000 } as const;
const HAND_N = { lowest: 1, highest: 1000 } as const;
const RADIUS_CM = { lowest: 2, highest: 50 } as const;
/** How fast the dashes run along a moving rope, in the scene's units a second. */
const RUN_SPEED = 40;
/** The preview: a quarter turn more every so many seconds, up to 13 quarters, then a rest. */
const PREVIEW = { every: 0.6, quarters: 13, loop: 17 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: CapstanRequest): Setup {
  const { pair, ...bollard } = start;
  return { bollard, pair };
}

const isChoice = (value: unknown): value is Choice => CHOICES.includes(value as Choice);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Bollard) => settingNumber(setting, key, current.bollard[key]);
  return {
    bollard: {
      turns: n("turns"),
      mu_static: n("mu_static"),
      mu_kinetic: n("mu_kinetic"),
      load_n: n("load_n"),
      hand_n: n("hand_n"),
      radius_m: n("radius_m"),
    },
    pair: isChoice(setting.pair) ? setting.pair : current.pair,
  };
}

/**
 * The rope round the bollard (`experiments.capstan`): a boat's line wound round
 * a post, a hand at its other end, from the browser port (`simulate/capstan.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function CapstanPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.capstan as CapstanRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="capstan"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.capstan.at.post")}</p>
          <p>{t("experiments.capstan.at.turns")}</p>
          <p>{t("experiments.capstan.at.ease")}</p>
        </>
      }
      whatHappens={<CapstanModel />}
      computed={<CapstanComputed />}
      sweetSpot={<CapstanTrick pair={setup?.pair ?? null} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CapstanPlay setup={setup} start={startOf(start)} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The rope wound on quarter by quarter until the boat holds, again and again, for the overview. */
export function CapstanPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.capstan as CapstanRequest | undefined;
  return start ? (
    <CapstanPlay setup={startOf(start)} start={startOf(start)} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: whether the rope holds, runs out or comes in, and what it would take. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  b: Bollard,
  shown: CapstanFigures,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.capstan.play.status.${key}`, o);
  const f = (n: number) => pullText(n, locale);
  if (shown.moving === "out") {
    const catching = f(shown.catch_n);
    if (shown.enough_turns === null) return s("out_never", { catch: catching });
    return s("out", { catch: catching, turns: turnsText(shown.enough_turns, locale) });
  }
  if (shown.moving === "in") return s("in", { hand: f(b.hand_n) });
  if (b.hand_n >= b.load_n) return s("holds_alone", { haul: f(shown.haul_n) });
  return s("holds", {
    turns: turnsText(b.turns, locale),
    hold: f(shown.hold_n),
    hand: f(b.hand_n),
    friction: f(shown.friction_n),
  });
}

/** A force's tile, in N or from 10 kN on in kN. */
function forceTile(key: string, label: string, n: number): Tile {
  if (n >= 10_000) return { key, label, value: n / 1000, digits: 1, unit: "kN" };
  return { key, label, value: n, digits: n >= 10 ? 0 : 2, unit: "N" };
}

/** The pair of rope and post, above the views. */
function CapstanChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.capstan.play.${key}`);
  const choose = (value: string) => {
    if (!isChoice(value)) return;
    if (value === "custom") return onSetup({ ...setup, pair: value });
    const [mu_static, mu_kinetic] = PAIRS[value];
    onSetup({ pair: value, bollard: { ...setup.bollard, mu_static, mu_kinetic } });
  };
  return (
    <Select label={p("pair")} value={setup.pair} onChange={(e) => choose(e.target.value)}>
      {CHOICES.map((c) => (
        <option key={c} value={c}>
          {p(`pairs.${c}`)}
        </option>
      ))}
    </Select>
  );
}

/** The turns, the coefficient, the two pulls and the post, the status and the figures, beside the views. */
function CapstanControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: CapstanFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.capstan.play.${key}`);
  const b = setup.bollard;
  const set = (next: Partial<Bollard>) => onSetup({ ...setup, bollard: { ...b, ...next } });
  return (
    <>
      <SliderField
        label={p("turns")}
        unit=""
        value={b.turns}
        min={0}
        max={MOST_TURNS}
        step={STEP_TURNS}
        digits={2}
        marks={[1, 3]}
        hint={p("turns_hint")}
        onChange={(v) => set({ turns: clamp(v, 0, MOST_TURNS) })}
      />
      <SliderField
        label={p("mu")}
        unit=""
        value={b.mu_static}
        min={MU.lowest}
        max={MU.highest}
        step={0.01}
        digits={2}
        marks={[0.1, 0.15, 0.25]}
        hint={p("mu_hint")}
        onChange={(v) => {
          const mu = clamp(v, MU.lowest, MU.highest);
          onSetup({ pair: "custom", bollard: { ...b, mu_static: mu, mu_kinetic: FIBRE_KINETIC * mu } });
        }}
      />
      <SliderField
        label={p("load")}
        unit="kN"
        value={b.load_n / 1000}
        min={LOAD_KN.lowest}
        max={LOAD_KN.highest}
        step={0.1}
        digits={1}
        log
        marks={[20]}
        hint={p("load_hint")}
        onChange={(v) => set({ load_n: 1000 * clamp(v, LOAD_KN.lowest, LOAD_KN.highest) })}
      />
      <SliderField
        label={p("hand")}
        unit="N"
        value={b.hand_n}
        min={HAND_N.lowest}
        max={HAND_N.highest}
        step={1}
        digits={0}
        marks={[200]}
        hint={p("hand_hint")}
        onChange={(v) => set({ hand_n: clamp(v, HAND_N.lowest, HAND_N.highest) })}
      />
      <SliderField
        label={p("radius")}
        unit="cm"
        value={b.radius_m * 100}
        min={RADIUS_CM.lowest}
        max={RADIUS_CM.highest}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("radius_hint")}
        onChange={(v) => set({ radius_m: clamp(v, RADIUS_CM.lowest, RADIUS_CM.highest) / 100 })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, b, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "per_turn", label: p("per_turn"), value: shown.per_turn, digits: 2, unit: "×" },
          { key: "factor", label: p("factor"), value: shown.factor, digits: shown.factor < 100 ? 2 : 0, unit: "×" },
          forceTile("hold", p("hold"), shown.hold_n),
          forceTile("catch", p("catch"), shown.catch_n),
          forceTile("haul", p("haul"), shown.haul_n),
          { key: "turns_hold", label: p("turns_hold"), value: shown.turns_hold, digits: 2 },
          forceTile("friction", p("friction"), shown.friction_n),
          { key: "press", label: p("press"), value: shown.press_n_cm, digits: 0, unit: "N/cm" },
        ]}
      />
    </>
  );
}

function CapstanPlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const [moving, setMoving] = useState<Motion>(() => motion(setup.bollard, "rest"));
  const [clock, setClock] = useState(0);
  const quarters = Math.min(PREVIEW.quarters, Math.floor(clock / PREVIEW.every) % PREVIEW.loop);
  const bollard = preview ? { ...setup.bollard, turns: STEP_TURNS * quarters } : setup.bollard;
  const shown = figures(bollard, preview ? "rest" : moving);
  const animate = preview ? !paused : shown.moving !== "rest" && startsRunning();

  useFrameLoop(animate, (dt) => setClock((c) => c + dt));

  /** Any change: the rope goes on from where it went. */
  const change = (next: Setup, from: Motion = moving) => {
    setMoving(motion(next.bollard, from));
    onSetup?.(next);
  };

  // A check case's "Set it up": its rope, post and pulls, the rope laid on at rest.
  useCheckSetting("capstan", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting), "rest");
    return true;
  });

  const scene = <SceneView bollard={bollard} shown={shown} runAt={(clock * RUN_SPEED) % 1200} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.capstan.play.${key}`);
  const wind = (quarter: number) =>
    change({ ...setup, bollard: { ...bollard, turns: clamp(bollard.turns + quarter, 0, MOST_TURNS) } });
  const enough = shown.enough_turns;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" aria-label={p("less")} onClick={() => wind(-STEP_TURNS)}>
            −¼
          </Button>
          <Button variant="secondary" size="sm" aria-label={p("more")} onClick={() => wind(STEP_TURNS)}>
            +¼
          </Button>
          <Button
            size="sm"
            disabled={enough === null || enough === bollard.turns}
            onClick={() => enough !== null && change({ ...setup, bollard: { ...bollard, turns: enough } })}
          >
            {p("enough")}
          </Button>
          <RestartButton onClick={() => change(start, "rest")} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} max-w-xs space-y-3`}>
          <CapstanChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <AlongChart bollard={bollard} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.capstan.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CapstanControls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
