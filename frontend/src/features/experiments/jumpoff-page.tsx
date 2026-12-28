import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { JumpoffRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/jumpoff";
import { ExhibitFrame } from "./exhibit-frame";
import { JumpoffComputed, JumpoffModel, JumpoffTrick } from "./jumpoff-sections";
import { EscapeChart, lengthText, roundUnder, SceneView, speedText, timeText } from "./jumpoff-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DENSITY,
  DIAMETER_M,
  figures,
  heightM,
  JUMP_M,
  WORLD_NAMES,
  WORLDS,
  type Leap,
  type LeapFigures,
} from "./simulate/jumpoff";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A flight is shown in about this many seconds, by a round factor faster than in truth; a short one as it is. */
const SHOWN_S = 6;
/** How long the preview stays at the flight's end, in seconds, before it begins anew. */
const PREVIEW_REST_S = 1.5;
/** "To the limit" sets a world this much smaller than the largest one can leave. */
const JUST_UNDER = 0.99;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** How long the flight is followed: until it is over, or until a jumper who is gone is far away. */
const spanOf = (shown: LeapFigures) => shown.air_s ?? shown.far_s ?? 0;
const paceOf = (shown: LeapFigures) => Math.max(1, roundUnder(spanOf(shown) / SHOWN_S));

/**
 * One jump and gone (`experiments.jumpoff`): the reader jumps off a world of any size and comes back or does not, from the browser port
 * (`simulate/jumpoff.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function JumpoffPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.jumpoff as JumpoffRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="jumpoff"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.jumpoff.at.jump")}</p>
          <p>{t("experiments.jumpoff.at.page")}</p>
        </>
      }
      whatHappens={<JumpoffModel />}
      computed={<JumpoffComputed />}
      sweetSpot={<JumpoffTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <JumpoffPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Somebody jumps off Bennu and does not come back, again and again, for the overview. */
export function JumpoffPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.jumpoff as JumpoffRequest | undefined;
  if (!start) return <PreviewPending />;
  const [diameter_m, density] = WORLDS.bennu;
  return <JumpoffPlay start={{ ...start, diameter_m, density }} preview paused={paused} />;
}

/** What the reader is told before the jump, on the way up and down, and at its end. */
function useStatus(shown: LeapFigures, seconds: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.jumpoff.play.status.${key}`, values);
  const speed = speedText(shown.speed_m_s, locale);
  const escape = speedText(shown.escape_m_s, locale);
  const { top_m, air_s, left_m_s, far_s } = shown;
  if (top_m === null || air_s === null) {
    const left = speedText(left_m_s ?? 0, locale);
    if (seconds >= (far_s ?? 0)) return say("gone", { far: timeText(far_s ?? 0, t, locale) });
    if (seconds > 0) return say("leaving", { left });
    return speed === escape ? say("edge", { speed }) : say("off", { speed, escape });
  }
  const top = lengthText(top_m, locale);
  const air = timeText(air_s, t, locale);
  if (seconds >= air_s) return say("landed", { air });
  if (seconds > air_s / 2) return say("down", { top });
  if (seconds > 0) return say("up", { top });
  return speed === escape ? say("edge", { speed }) : say("back", { speed, escape, top, air });
}

function JumpoffSliders({ leap, onChange }: { leap: Leap; onChange: (next: Leap) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.jumpoff.play.${key}`);
  return (
    <>
      <SliderField
        label={p("jump")}
        unit="cm"
        value={100 * leap.jump_m}
        min={5}
        max={130}
        step={1}
        digits={0}
        hint={p("jump_hint")}
        onChange={(v) => onChange({ ...leap, jump_m: clamp(v / 100, JUMP_M) })}
      />
      <SliderField
        label={p("diameter")}
        unit="km"
        value={leap.diameter_m / 1000}
        min={0.1}
        max={20_000}
        step={0.01}
        digits={2}
        log
        hint={p("diameter_hint")}
        readoutClassName="w-36"
        onChange={(v) => onChange({ ...leap, diameter_m: clamp(1000 * v, DIAMETER_M) })}
      />
      <SliderField
        label={p("density")}
        unit="kg/m³"
        value={leap.density}
        min={500}
        max={6000}
        step={10}
        digits={0}
        hint={p("density_hint")}
        readoutClassName="w-36"
        onChange={(v) => onChange({ ...leap, density: clamp(v, DENSITY) })}
      />
    </>
  );
}

/** A tile's value and unit, metres or kilometres. */
const inMetres = (m: number | null, per: string) =>
  m !== null && m >= 1000
    ? { value: m / 1000, digits: m < 1e5 ? 1 : 0, unit: `km${per}` }
    : { value: m, digits: m !== null && m >= 10 ? 0 : 2, unit: `m${per}` };

function JumpoffTiles({ shown }: { shown: LeapFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.jumpoff.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "speed", label: p("speed_tile"), ...inMetres(shown.speed_m_s, "/s") },
        { key: "escape", label: p("escape_tile"), ...inMetres(shown.escape_m_s, "/s") },
        { key: "widest", label: p("widest_tile"), ...inMetres(shown.widest_m, "") },
        { key: "top", label: p("top_tile"), ...inMetres(shown.top_m, "") },
        {
          key: "gravity",
          label: p("gravity_tile"),
          value: shown.gravity,
          digits: shown.gravity < 0.1 ? 5 : 2,
          unit: "m/s²",
        },
      ]}
    />
  );
}

function JumpoffPlay({ start, preview = false, paused = false }: { start: JumpoffRequest } & PreviewMode) {
  const { t } = useTranslation();
  // It waits for the reader: the jump is his.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [leap, setLeap] = useState<Leap>(() => ({ ...start }));
  const [elapsed, setElapsed] = useState(0);
  const shown = figures(leap);
  const span = spanOf(shown);
  const pace = paceOf(shown);
  const seconds = Math.min(span, elapsed);
  const ended = seconds >= span;
  const status = useStatus(shown, seconds);

  useFrameLoop(running && (preview || !ended), (dt) =>
    setElapsed((before) => {
      const next = before + dt * pace;
      return preview && next > span + PREVIEW_REST_S * pace ? 0 : next;
    }),
  );

  /** Another world or another jump: the jumper stands on the ground again. */
  const change = (next: Leap) => {
    setRunning(false);
    setElapsed(0);
    setLeap(next);
  };

  // A check case's "Set it up".
  useCheckSetting("jumpoff", (setting) => {
    if (preview) return false;
    change({
      diameter_m: settingNumber(setting, "diameter_m", leap.diameter_m),
      density: settingNumber(setting, "density", leap.density),
      jump_m: settingNumber(setting, "jump_m", leap.jump_m),
    });
    return true;
  });

  const scene = <SceneView leap={leap} height={heightM(leap, seconds)} seconds={seconds} pace={pace} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.jumpoff.play.${key}`);
  const here = WORLD_NAMES.find((name) => WORLDS[name][0] === leap.diameter_m && WORLDS[name][1] === leap.density);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            started={seconds > 0}
            disabled={ended}
            onRunningChange={setRunning}
          />
          <RestartButton onClick={() => setElapsed(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ ...leap, diameter_m: clamp(JUST_UNDER * shown.widest_m, DIAMETER_M) })}
          >
            {p("limit")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("world")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={here ?? ""}
            onChange={(chosen: string) => {
              const name = WORLD_NAMES.find((world) => world === chosen);
              if (name) change({ ...leap, diameter_m: WORLDS[name][0], density: WORLDS[name][1] });
            }}
            options={WORLD_NAMES.map((name) => ({ value: name, label: t(`experiments.jumpoff.worlds.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EscapeChart leap={leap} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.jumpoff.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <JumpoffSliders leap={leap} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <JumpoffTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
