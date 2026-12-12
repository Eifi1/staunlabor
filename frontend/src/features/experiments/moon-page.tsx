import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp } from "lucide-react";
import { Button, LoadingState, RunPauseButton, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { GRAVITY, MoonBuild, MoonComputed, MoonModel, MoonTrick, clamp } from "./moon-sections";
import { CHOICES, type Choice, type Motion, WalkerView } from "./moon-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOON_G,
  RUN_PUSH_M_S,
  WORLDS,
  figures,
  flight,
  hipSpeedMS,
  makeWalker,
  stride,
  type Gait,
  type Stride,
  type Walker,
  type World,
} from "./simulate/moon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How much of the hip's path stays drawn behind it, m; footprints kept. */
const TRAIL_M = 3.2;
const PRINTS = 12;
/** The drawing's running stance: how far the hip dips over the foot, in legs. */
const DIP = 0.05;
const SPEED = { min: 0.2, max: 2.5 };

/** The world a gravity is, or the reader's own. */
function worldOf(gravity: number): Choice {
  return (Object.keys(WORLDS) as World[]).find((w) => WORLDS[w] === gravity) ?? "own";
}

/**
 * The moon walk (`experiments.moon`): a walker vaulting over its leg on Earth,
 * Mars, the Moon or a gravity of the reader's, running past the change and
 * unable to walk past the limit, and jumping; its figures and both charts from
 * the browser port (`simulate/moon.ts`, held to the engine by
 * `simulate.test.ts`). No route: the walker comes with the defaults.
 */
export function MoonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Walker | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const w = built ?? defaults.data?.moon ?? null;
  const held = useHeld();
  const build = (next: Walker, world?: Choice) => {
    setBuilt(makeWalker(next));
    if (world) setChoice(world);
  };
  // A check case's "Set it up": the case's world, leg, speed and push.
  useCheckSetting("moon", (setting) => {
    if (!w) return false;
    const gravity = settingNumber(setting, "gravity_m_s2", w.gravity_m_s2);
    build(
      {
        gravity_m_s2: gravity,
        leg_m: settingNumber(setting, "leg_m", w.leg_m),
        speed_m_s: settingNumber(setting, "speed_m_s", w.speed_m_s),
        jump_m_s: settingNumber(setting, "jump_m_s", w.jump_m_s),
      },
      worldOf(gravity),
    );
    held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="moon"
      atTheExhibit={
        <>
          <p>{t("experiments.moon.at.harness")}</p>
          <p>{t("experiments.moon.at.walk")}</p>
          <p>{t("experiments.moon.at.here")}</p>
        </>
      }
      whatHappens={<MoonModel />}
      computed={<MoonComputed />}
      sweetSpot={w ? <MoonTrick w={w} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !w ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MoonPlay w={w} choice={choice ?? worldOf(w.gravity_m_s2)} onBuild={build} held={held} />
          <MoonBuild w={w} onBuild={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The walker on the Moon at a usual Earth pace: past the limit, hopping. */
export function MoonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.moon;
  return data ? (
    <MoonPlay w={{ ...data, gravity_m_s2: MOON_G }} choice="moon" preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function startMotion(w: Walker, s: Stride): Motion {
  const m: Motion = {
    gait: s.gait,
    jumping: false,
    foot: 0,
    angle: 0,
    t: s.gait === "run" ? s.contact_s / 2 : 0,
    right: true,
    x: 0,
    y: w.leg_m,
    trail: [],
    prints: [0],
  };
  return place(m, w, s);
}

/** The hip where the motion's clock puts it, on the arc walking, over the
 *  foot or in its flight running. */
function place(m: Motion, w: Walker, s: Stride): Motion {
  const leg = w.leg_m;
  if (s.gait === "walk") {
    return { ...m, x: m.foot + leg * Math.sin(m.angle), y: leg * Math.cos(m.angle) };
  }
  const reach = leg * Math.sin(s.sweep_rad);
  const touch = leg * Math.cos(s.sweep_rad);
  if (m.t < s.contact_s) {
    const share = m.t / s.contact_s;
    return { ...m, x: m.foot - reach + 2 * reach * share, y: touch - DIP * leg * Math.sin(Math.PI * share) };
  }
  const tau = m.t - s.contact_s;
  return {
    ...m,
    x: m.foot + reach + w.speed_m_s * tau,
    y: touch + RUN_PUSH_M_S * tau - (w.gravity_m_s2 * tau * tau) / 2,
  };
}

/** One frame of the drawing: the hip on along the engine's arc at its own
 *  speed (a midpoint step in the angle), or on through its stride, or up and
 *  down in a jump; then its path and footprints. */
function advance(m: Motion, w: Walker, s: Stride, dt: number): Motion {
  let next: Motion = { ...m };
  if (next.jumping) {
    const [, airborne] = flight(w.jump_m_s, w.gravity_m_s2);
    next.t += dt;
    if (next.t < airborne) {
      next.y = w.leg_m + w.jump_m_s * next.t - (w.gravity_m_s2 * next.t * next.t) / 2;
    } else {
      // Landed upright over its feet: on at the top of a step, or mid-stance.
      next = place(
        { ...next, jumping: false, gait: s.gait, foot: next.x, angle: 0, t: s.gait === "run" ? s.contact_s / 2 : 0 },
        w,
        s,
      );
    }
  } else if (next.gait !== s.gait) {
    // A new gait from where the hip is: over its foot.
    next = place({ ...next, gait: s.gait, foot: next.x, angle: 0, t: s.gait === "run" ? s.contact_s / 2 : 0 }, w, s);
  } else if (s.gait === "walk") {
    const half = next.angle + (dt / 2) * (hipSpeedMS(w, next.angle) / w.leg_m);
    next.angle += dt * (hipSpeedMS(w, half) / w.leg_m);
    while (next.angle > s.sweep_rad) {
      next.angle -= 2 * s.sweep_rad;
      next.foot += s.length_m;
      next.right = !next.right;
      next.prints = [...next.prints, next.foot].slice(-PRINTS);
    }
    next = place(next, w, s);
  } else {
    const period = s.contact_s + s.flight_s;
    next.t += dt;
    while (next.t >= period) {
      next.t -= period;
      next.foot += s.length_m;
      next.right = !next.right;
      next.prints = [...next.prints, next.foot].slice(-PRINTS);
    }
    next = place(next, w, s);
  }
  const trail: [number, number][] = [...next.trail, [next.x, next.y]];
  next.trail = trail.filter(([x]) => x >= next.x - TRAIL_M);
  return next;
}

function MoonPlay({
  w,
  choice,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  w: Walker;
  choice: Choice;
  onBuild?: (next: Walker, world?: Choice) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const s = useMemo(() => stride(w), [w]);
  const [motion, setMotion] = useState<Motion>(() => startMotion(w, s));
  useFrameLoop(running, (dt) => setMotion((m) => advance(m, w, s, dt)));
  const shown = figures(w);

  const view = (
    <figure className="space-y-1">
      <WalkerView w={w} m={motion} s={s} choice={choice} />
      {!preview && (
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.moon.play.caption", { leg: formatNumber(w.leg_m, 2, locale) })}
        </figcaption>
      )}
    </figure>
  );
  if (preview) return view;

  const tried = () => held?.show();
  const jump = () => {
    setMotion((m) => (m.jumping ? m : { ...m, jumping: true, t: 0, y: w.leg_m }));
    setRunning(true);
    tried();
  };
  const answer = !(held?.shown ?? true);
  const tiles: Tile[] = [
    { key: "froude", label: t("experiments.moon.figures.froude"), value: shown.froude, digits: 2 },
    {
      key: "change_froude",
      label: t("experiments.moon.figures.change_froude"),
      value: shown.change_froude,
      digits: 2,
      held: answer,
    },
    {
      key: "change",
      label: t("experiments.moon.figures.change"),
      value: shown.change_speed_m_s,
      digits: 2,
      unit: "m/s",
      held: answer,
    },
    {
      key: "limit",
      label: t("experiments.moon.figures.limit"),
      value: shown.limit_speed_m_s,
      digits: 2,
      unit: "m/s",
      held: answer,
    },
    {
      key: "jump_height",
      label: t("experiments.moon.figures.jump_height"),
      value: shown.jump_height_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "jump_time",
      label: t("experiments.moon.figures.jump_time"),
      value: shown.jump_time_s,
      digits: 2,
      unit: "s",
    },
  ];
  return (
    <WidgetCard
      title={t("experiments.moon.play.title")}
      hint={t("experiments.moon.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button size="sm" onClick={jump} disabled={motion.jumping}>
            <ArrowUp className="size-4" aria-hidden />
            {t("experiments.moon.play.jump")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.moon.play.world")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={choice}
            onChange={(v: string) => {
              const next = CHOICES.find((c) => c === v) ?? "own";
              onBuild?.(next === "own" ? w : { ...w, gravity_m_s2: WORLDS[next] }, next);
              setRunning(true);
              tried();
            }}
            options={CHOICES.map((c) => ({ value: c, label: t(`experiments.moon.worlds.${c}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>{view}</div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.moon.play.gravity")}
            unit="m/s²"
            value={w.gravity_m_s2}
            min={GRAVITY.min}
            max={GRAVITY.max}
            step={0.01}
            digits={2}
            hint={t("experiments.moon.play.gravity_hint")}
            onChange={(v) => {
              onBuild?.({ ...w, gravity_m_s2: clamp(v, GRAVITY) }, "own");
              tried();
            }}
          />
          <SliderField
            label={t("experiments.moon.play.speed")}
            unit="m/s"
            value={w.speed_m_s}
            min={SPEED.min}
            max={SPEED.max}
            step={0.05}
            digits={2}
            hint={t("experiments.moon.play.speed_hint")}
            onChange={(v) => {
              onBuild?.({ ...w, speed_m_s: clamp(v, SPEED) });
              setRunning(true);
              tried();
            }}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.moon.status.${shown.gait as Gait}`, {
                  fr: formatNumber(shown.froude, 2, locale),
                  change: formatNumber(shown.change_froude, 2, locale),
                })}
              </p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}
