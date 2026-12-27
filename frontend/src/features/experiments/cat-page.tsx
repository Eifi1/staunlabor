import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CatRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CatComputed, CatModel, CatTrick } from "./cat-sections";
import { SceneView } from "./cat-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cat";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ASTRONAUT_SLENDER,
  CAT_SLENDER,
  DROP_M,
  START_BEND_DEG,
  START_ROUND_S,
  advance,
  figures,
  heightM,
  onFeet,
  roundAngle,
  weightless,
  type Body,
  type CatFigures,
  type Fall,
  type State,
} from "./simulate/cat";
import { degrees } from "./simulate/python";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.cat",
  widest: {
    "scene.turn": { turn: "000.0" },
    "play.status.turning": { round: "000", turn: "000.0" },
  },
};

/** The sliders' ends: the bend, °; each half's length over its thickness; a round, s; the drop, m. */
const BEND = { lowest: 0, highest: 120 } as const;
const SLENDER = { lowest: 0.5, highest: 5 } as const;
const ROUND = { lowest: 0.1, highest: 2 } as const;
const DROP = { lowest: 0.1, highest: 2 } as const;
/** The astronaut's round on the page, s: no floor to reach, so a calm one (the page's own choice). */
const ASTRONAUT_ROUND_S = 2.0;
/** How fast the twin's clock runs: a twentieth, a tenth and real time (the shared set's labels). */
const SPEEDS = [0.05, 0.1, 1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview: a tenth of real time, and a rest on the floor before the next drop, s of the twin's clock. */
const PREVIEW_SPEED = 0.1;
const PREVIEW_REST_S = 0.15;
const START: State = { t_s: 0, phase: 0, turn_rad: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The fall a check case asks for, over the reader's. */
function setupFrom(current: Fall, setting: CheckSetting): Fall {
  const n = (key: keyof Fall, fallback: number) => settingNumber(setting, key, fallback);
  const body: Body = setting.body === "astronaut" ? "astronaut" : setting.body === "cat" ? "cat" : current.body;
  return {
    body,
    slender: n("slender", current.slender),
    bend_deg: n("bend_deg", current.bend_deg),
    round_s: n("round_s", current.round_s),
    drop_m: n("drop_m", current.drop_m),
  };
}

/** Where the run ends: the floor for the cat, the round's end for the astronaut. */
const endOf = (fall: Fall, shown: CatFigures) => shown.land_s ?? fall.round_s;

/**
 * The cat that turns as it falls (`experiments.cat`): Kane and Scher's two
 * cylinders, bent at the waist, the bend sent once round the body, the body
 * turning with no angular momentum, from the browser port (`simulate/cat.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function CatPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cat as CatRequest | undefined) ?? null;
  const [chosen, setFall] = useState<Fall | null>(null);
  const fall = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cat"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cat.at.cat")}</p>
          <p>{t("experiments.cat.at.model")}</p>
          <p>{t("experiments.cat.at.question")}</p>
        </>
      }
      whatHappens={<CatModel />}
      computed={<CatComputed />}
      sweetSpot={<CatTrick fall={fall} />}
    >
      {defaults.isPending || !fall ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CatPlay fall={fall} onFall={setFall} />
      )}
    </ExhibitFrame>
  );
}

/** The page's cat, dropped again and again, for the overview. */
export function CatPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cat as CatRequest | undefined;
  return start ? <CatPlay fall={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: ready, turning, falling on, landed on its feet or not; or floating. */
function statusOf(s: Say, fall: Fall, now: State, endS: number, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const turn = degrees(now.turn_rad);
  const float = weightless(fall);
  if (now.t_s <= 0) {
    return float
      ? s("ready_float", { bend: n(fall.bend_deg, 1) })
      : s("ready", { height: n(100 * fall.drop_m, 1), bend: n(fall.bend_deg, 1) });
  }
  if (now.phase < 1 && now.t_s < endS) {
    return s("turning", { round: n(degrees(roundAngle(now.phase)), 0), turn: n(turn, 1) });
  }
  if (float) return s("floated", { turn: n(turn, 1) });
  if (now.t_s < endS) return s("falling", { turn: n(turn, 1), height: n(100 * heightM(fall, now.t_s), 1) });
  const told = { time: n(endS, 3), turn: n(turn, 1) };
  if (onFeet(turn)) return s("feet", told);
  // Short of a half turn or past it, counted round the nearest one.
  const off = ((((turn - 180) % 360) + 540) % 360) - 180;
  return s(off < 0 ? "short" : "over", told);
}

/** The body, the bend for a half turn, and the clock's speed, above the views. */
function CatChoices({
  fall,
  shown,
  onFall,
  speed,
  onSpeed,
}: {
  fall: Fall;
  shown: CatFigures;
  onFall: (next: Fall, keep?: boolean) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cat.play.${key}`);
  const body = (b: Body) =>
    onFall(
      b === "cat"
        ? { ...fall, body: b, slender: CAT_SLENDER, round_s: START_ROUND_S }
        : { ...fall, body: b, slender: ASTRONAUT_SLENDER, round_s: ASTRONAUT_ROUND_S },
    );
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("body")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={fall.body}
        onChange={(v: string) => body(v === "astronaut" ? "astronaut" : "cat")}
        options={[
          { value: "cat", label: p("body_cat") },
          { value: "astronaut", label: p("body_astronaut") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
      <Button variant="secondary" size="sm" onClick={() => onFall({ ...fall, bend_deg: shown.flip_bend_deg })}>
        {p("flip")}
      </Button>
    </div>
  );
}

/** The four sliders, what is seen and the figures, in the column beside the views. */
function CatControls({
  fall,
  onFall,
  shown,
  status,
}: {
  fall: Fall;
  onFall: (next: Fall, keep?: boolean) => void;
  shown: CatFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cat.play.${key}`);
  const float = weightless(fall);
  const cat = [
    { key: "land", label: p("land_tile"), value: shown.land_s ?? 0, digits: 3, unit: "s" },
    { key: "drop", label: p("drop_tile"), value: 100 * shown.round_drop_m, digits: 1, unit: "cm" },
  ];
  return (
    <>
      <SliderField
        label={p("bend")}
        unit="°"
        value={fall.bend_deg}
        min={BEND.lowest}
        max={BEND.highest}
        step={0.5}
        digits={1}
        marks={[START_BEND_DEG]}
        hint={p("bend_hint")}
        onChange={(v) => onFall({ ...fall, bend_deg: clamp(v, BEND.lowest, BEND.highest) }, true)}
      />
      <SliderField
        label={p("slender")}
        unit=""
        value={fall.slender}
        min={SLENDER.lowest}
        max={SLENDER.highest}
        step={0.05}
        digits={2}
        marks={[CAT_SLENDER, ASTRONAUT_SLENDER]}
        hint={p("slender_hint")}
        onChange={(v) => onFall({ ...fall, slender: clamp(v, SLENDER.lowest, SLENDER.highest) })}
      />
      <SliderField
        label={p("round")}
        unit="s"
        value={fall.round_s}
        min={ROUND.lowest}
        max={ROUND.highest}
        step={0.01}
        digits={2}
        marks={[START_ROUND_S]}
        hint={p("round_hint")}
        onChange={(v) => onFall({ ...fall, round_s: clamp(v, ROUND.lowest, ROUND.highest) })}
      />
      {!float && (
        <SliderField
          label={p("drop")}
          unit="cm"
          value={100 * fall.drop_m}
          min={100 * DROP.lowest}
          max={100 * DROP.highest}
          step={1}
          digits={1}
          marks={[100 * DROP_M]}
          hint={p("drop_hint")}
          onChange={(v) => onFall({ ...fall, drop_m: clamp(v / 100, DROP.lowest, DROP.highest) })}
        />
      )}
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "turn", label: p("turn_tile"), value: shown.turn_deg, digits: 1, unit: "°" },
          { key: "flip", label: p("flip_tile"), value: shown.flip_bend_deg, digits: 1, unit: "°" },
          { key: "space", label: p("space_tile"), value: shown.space_deg, digits: 1, unit: "°" },
          {
            key: "landed",
            label: p(float ? "round_tile" : "landed_tile"),
            value: shown.landed_deg,
            digits: 1,
            unit: "°",
          },
          ...(float ? [] : cat),
          { key: "rounds", label: p("rounds_tile"), value: shown.rounds_to_flip ?? 0, digits: 2 },
          { key: "alpha", label: p("alpha_tile"), value: shown.alpha, digits: 3 },
          { key: "momentum", label: p("momentum_tile"), value: shown.peak_momentum, digits: 3, unit: "kg·m²/s" },
        ]}
      />
    </>
  );
}

function CatPlay({
  fall,
  onFall,
  preview = false,
  paused = false,
}: { fall: Fall; onFall?: (next: Fall) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<State>(START);
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(0.05);
  const shown = useMemo(() => figures(fall), [fall]);
  const endS = endOf(fall, shown);

  useFrameLoop(running, (dt) => {
    if (preview) {
      // The preview's own clock runs on past the landing, rests, and drops the cat again.
      const next = clock + dt * PREVIEW_SPEED;
      if (next >= endS + PREVIEW_REST_S) {
        setClock(0);
        setNow(START);
        return;
      }
      setClock(next);
      setNow(advance(fall, now, Math.max(0, Math.min(next, endS) - now.t_s)));
      return;
    }
    const next = advance(fall, now, Math.max(0, Math.min(dt * speed, endS - now.t_s)));
    setNow(next);
    if (next.t_s >= endS) setRunning(false);
  });

  // A check case's "Set it up": its fall, let go afresh.
  useCheckSetting("cat", (setting) => {
    if (preview || !onFall) return false;
    onFall(setupFrom(fall, setting));
    setNow(START);
    setRunning(true);
    return true;
  });

  const scene = <SceneView fall={fall} now={now} shown={shown} />;
  if (preview || !onFall) return scene;

  const p = (key: string) => t(`experiments.cat.play.${key}`);
  const say: Say = (key, o) => t(`experiments.cat.play.status.${key}`, o);
  /** Again where the run has ended: the cat from the top, the astronaut another round from where it turned to. */
  const go = (on: boolean) => {
    if (on && now.t_s >= endS) setNow(weightless(fall) ? { ...START, turn_rad: now.turn_rad } : START);
    setRunning(on);
  };
  /** A new bend is followed as it comes, even in a round; any other change starts afresh. */
  const change = (next: Fall, keep = false) => {
    onFall(next);
    if (keep) return;
    setNow(START);
    setRunning(false);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={now.t_s > 0} />
          <RestartButton onClick={() => setNow(START)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CatChoices fall={fall} shown={shown} onFall={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CatControls fall={fall} onFall={change} shown={shown} status={statusOf(say, fall, now, endS, locale)} />
        </div>
      </div>
    </WidgetCard>
  );
}
