import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, numberWidth } from "@/shared/lib/format";
import type { BackspinhoopRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BackspinhoopComputed, BackspinhoopModel, BackspinhoopTrick } from "./backspinhoop-sections";
import { HoopView, SpeedChart } from "./backspinhoop-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/backspinhoop";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { moment, outcome, type Outcome, type Throw } from "./simulate/backspinhoop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];
/** The bodies, by their moment of inertia over `m·R²`. */
const BODIES = { hoop: 1, disc: 0.5, ball: 0.4 } as const;
type BodyName = keyof typeof BODIES;
const BODY_NAMES: readonly BodyName[] = ["hoop", "disc", "ball"];
/** The picture runs until it is home; if it never is, this long after it began to roll, s; a slow return is watched so long. */
const AFTER_S = 1.2;
const WATCHED_S = 8;
/** A rolling speed below this is standing still, m/s: it would read 0.00. */
const STILL_M_S = 0.005;
/** The preview: half of real time, and how long it rests at its end, s of its clock. */
const PREVIEW = { speed: 0.5, rest: 0.4 };

/** When the picture stops. */
const endOf = (shown: Outcome) =>
  shown.home_s === null ? shown.grips_s + AFTER_S : Math.min(shown.home_s, shown.grips_s + WATCHED_S);

/** The throw a check case asks for, over the reader's. */
function throwFrom(current: Throw, setting: CheckSetting): Throw {
  const n = (key: keyof Throw) => settingNumber(setting, key, current[key]);
  return {
    speed_m_s: n("speed_m_s"),
    spin_per_s: n("spin_per_s"),
    friction: n("friction"),
    inertia: n("inertia"),
  };
}

/** Which sentence says what is happening, and its numbers with their digits. */
function sentenceOf(thrown: Throw, shown: Outcome, clock: number | null): [string, Record<string, [number, number]>] {
  const { speed_m_s: v0, spin_per_s: n } = thrown;
  if (v0 === 0 && n === 0) return ["nothing", {}];
  if (clock === null) return v0 === 0 ? ["ready_down", { n: [n, 1] }] : ["ready", { v: [v0, 1], n: [n, 1] }];
  if (shown.home_s !== null && shown.home_s <= clock && shown.home_s < shown.grips_s) {
    return ["home_slipping", { time: [shown.home_s, 2], v: [v0, 1] }];
  }
  const roll = Math.abs(shown.roll_m_s);
  if (clock < shown.grips_s) {
    const now = moment(thrown, clock);
    const [v, w]: [number, number][] = [
      [Math.abs(now.speed_m_s), 1],
      [Math.abs(now.rim_m_s), 1],
    ];
    if (now.speed_m_s <= 0) return ["back", { v, w }];
    return now.rim_m_s > 0 ? ["out", { v, w }] : ["turned", { v, w }];
  }
  if (v0 === 0) return ["behind", { v: [roll, 2] }];
  if (roll < STILL_M_S) return ["stands", {}];
  if (shown.home_s === null) return ["on", { v: [roll, 2], n: [shown.needed_per_s, 2] }];
  if (shown.home_s > endOf(shown)) return ["slow", { v: [roll, 2], time: [shown.home_s, 0] }];
  if (clock < shown.home_s) return ["rolls_back", { v: [roll, 2] }];
  return ["home", { time: [shown.home_s, 2], out: [shown.out_m ?? 0, 2], v: [roll, 2] }];
}

/** The widest numbers of the sentences that run with the clock: the speeds as thrown, or the one it comes back at. */
function roomOf(thrown: Throw, shown: Outcome, locale: string): Room {
  const wider = (a: number, b: number) => {
    const [one, two] = [formatNumber(a, 1, locale), formatNumber(b, 1, locale)];
    return numberWidth(one) > numberWidth(two) ? one : two;
  };
  const widest = {
    v: wider(thrown.speed_m_s, Math.abs(shown.roll_m_s)),
    w: wider(shown.rim_m_s, Math.abs(shown.roll_m_s)),
  };
  return { at: "experiments.backspinhoop.play.status", widest: { out: widest, turned: widest, back: widest } };
}

/**
 * The hoop that comes back (`experiments.backspinhoop`): thrown forwards with backspin, it slides out, stops and rolls home, from the
 * browser port (`simulate/backspinhoop.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BackspinhoopPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.backspinhoop as BackspinhoopRequest | undefined) ?? null;
  const [chosen, setThrown] = useState<Throw | null>(null);
  const thrown = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="backspinhoop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.backspinhoop.at.throw")}</p>
          <p>{t("experiments.backspinhoop.at.page")}</p>
        </>
      }
      whatHappens={<BackspinhoopModel />}
      computed={<BackspinhoopComputed />}
      sweetSpot={<BackspinhoopTrick thrown={start} />}
    >
      {defaults.isPending || !thrown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BackspinhoopPlay thrown={thrown} onThrown={setThrown} />
      )}
    </ExhibitFrame>
  );
}

/** The hoop thrown again and again, in slow motion, for the overview. */
export function BackspinhoopPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.backspinhoop as BackspinhoopRequest | undefined;
  return start ? <BackspinhoopPlay thrown={start} preview paused={paused} /> : <PreviewPending />;
}

/** The throw's sliders, what is happening and the figures, in the column beside the views. */
function ThrowControls({
  thrown,
  onThrown,
  shown,
  clock,
}: {
  thrown: Throw;
  onThrown: (next: Throw) => void;
  shown: Outcome;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.backspinhoop.play.${key}`);
  const slider = (
    key: "speed_m_s" | "spin_per_s" | "friction",
    unit: string,
    min: number,
    max: number,
    digits: number,
  ) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min,
    max,
    digits,
    step: 10 ** -digits,
    value: thrown[key],
    onChange: (v: number) =>
      onThrown({ ...thrown, [key]: Math.round(Math.min(max, Math.max(min, v)) * 10 ** digits) / 10 ** digits }),
  });
  const tile = (key: string, value: number | null, unit: string) => ({
    key,
    label: p(key),
    // A nought without a minus.
    value: value !== null && Math.abs(value) < STILL_M_S ? 0 : value,
    digits: 2,
    unit,
  });
  const [key, numbers] = sentenceOf(thrown, shown, clock);
  const values = Object.fromEntries(
    Object.entries(numbers).map(([name, [value, digits]]) => [name, formatNumber(value, digits, locale)]),
  );
  return (
    <>
      <SliderField {...slider("speed_m_s", "m/s", 0, 5, 1)} />
      <SliderField {...slider("spin_per_s", "1/s", 0, 5, 1)} />
      <SliderField {...slider("friction", "", 0.1, 0.6, 2)} marks={[0.3]} />
      {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={roomOf(thrown, shown, locale)}>
        {t(`experiments.backspinhoop.play.status.${key}`, values)}
      </StatusLine>
      <Figures
        tiles={[
          tile("needed", thrown.speed_m_s > 0 ? shown.needed_per_s : null, "1/s"),
          tile("out", shown.out_m, "m"),
          tile("grips", shown.grips_s, "s"),
          tile("roll", shown.roll_m_s, "m/s"),
          tile("home", shown.home_s, "s"),
          tile("home_speed", shown.home_m_s, "m/s"),
        ]}
      />
    </>
  );
}

function BackspinhoopPlay({
  thrown,
  onThrown,
  preview = false,
  paused = false,
}: { thrown: Throw; onThrown?: (next: Throw) => void } & PreviewMode) {
  const { t } = useTranslation();
  const shown = outcome(thrown);
  const end = endOf(shown);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.25);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * (preview ? PREVIEW.speed : speed);
    if (preview) {
      setClock(next >= end + PREVIEW.rest ? 0 : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** Thrown, from the start; for a reader who asked for reduced motion, straight to the end. */
  const launch = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) launch();
    else setRunning(next);
  };
  /** Any change to the throw: back in the hand. */
  const change = (next: Throw) => {
    setRunning(false);
    setClock(null);
    onThrown?.(next);
  };

  // A check case's "Set it up": its throw.
  useCheckSetting("backspinhoop", (setting) => {
    if (preview || !onThrown) return false;
    change(throwFrom(thrown, setting));
    return true;
  });

  const at = clock === null ? null : Math.min(clock, end);
  const scene = <HoopView thrown={thrown} shown={shown} clock={at} end={end} />;
  if (preview || !onThrown) return scene;

  const p = (key: string) => t(`experiments.backspinhoop.play.${key}`);
  const body = BODY_NAMES.find((name) => BODIES[name] === thrown.inertia);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={launch}>
            {p("throw")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("body")}
            labelPlacement="above"
            size="sm"
            value={body ?? ""}
            onChange={(v: string) => change({ ...thrown, inertia: BODIES[v as BodyName] })}
            options={BODY_NAMES.map((name) => ({ value: name, label: p(name) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart thrown={thrown} shown={shown} clock={at} end={end} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.backspinhoop.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ThrowControls thrown={thrown} onThrown={change} shown={shown} clock={at} />
        </div>
      </div>
    </WidgetCard>
  );
}
