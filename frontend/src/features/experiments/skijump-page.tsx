import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SkijumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/skijump";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FLYERS,
  GROUND_DEG,
  SPEED_M_S,
  SURFACES,
  track,
  type Flyer,
  type Jump,
  type JumpFigures,
  type Moment,
  type Surface,
} from "./simulate/skijump";
import { SkijumpComputed, SkijumpModel, SkijumpTrick } from "./skijump-sections";
import { CloseView, SceneView } from "./skijump-views";
import { momentAt } from "./skijump-way";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];

/** The preview: the page's jump in real time, then the landing stands for this long, s. */
const PREVIEW_REST_S = 1.5;
/** From m/s to km/h, and the speed slider's ends, whole km/h within the port's. */
const KMH = 3.6;
const SPEED_KMH = { lowest: Math.ceil(SPEED_M_S[0] * KMH), highest: Math.floor(SPEED_M_S[1] * KMH) } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The jump a check case asks for, over the reader's. */
function setupFrom(j: Jump, setting: CheckSetting): Jump {
  return {
    speed_m_s: settingNumber(setting, "speed_m_s", j.speed_m_s),
    flyer: FLYERS.find((flyer) => flyer === setting.flyer) ?? j.flyer,
    surface: SURFACES.find((surface) => surface === setting.surface) ?? j.surface,
    ground_deg: settingNumber(setting, "ground_deg", j.ground_deg),
  };
}

/** The sentence's key once he is down: where on the hill, or on what other ground. */
function landedKey(j: Jump, shown: JumpFigures): string {
  if (j.surface === "hill") return shown.zone;
  return j.ground_deg === 0 ? "level" : "own";
}

/** What is happening: on the table, in the air and down again. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  j: Jump,
  way: readonly Moment[],
  shown: JumpFigures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.skijump.play.status.${key}`, values);
  if (clock === null) return say("ready", { v: n(KMH * j.speed_m_s, 1) });
  if (clock >= shown.flight_s) {
    return say(landedKey(j, shown), {
      w: n(shown.length_m, 0),
      into: n(shown.into_m_s, 1),
      h: n(shown.height_m, shown.height_m < 10 ? 2 : 1),
      slope: n(shown.slope_deg, 0),
    });
  }
  const now = momentAt(way, clock);
  return say("air", { t: n(clock, 1), v: n(KMH * now.speed_m_s, 0), over: n(now.over_m, 1) });
}

/**
 * A ski jump (`experiments.skijump`): a jumper flies down a large hill, and the reader sees how small a part of his speed goes into the
 * slope, and how large it would be on another ground; from the browser port (`simulate/skijump.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SkijumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.skijump as SkijumpRequest | undefined) ?? null;
  const [chosen, setJump] = useState<Jump | null>(null);
  const jump = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="skijump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.skijump.at.hill")}</p>
          <p>{t("experiments.skijump.at.swap")}</p>
          <p>{t("experiments.skijump.at.scope")}</p>
        </>
      }
      whatHappens={<SkijumpModel />}
      computed={<SkijumpComputed />}
      sweetSpot={<SkijumpTrick />}
    >
      {defaults.isPending || !jump ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SkijumpPlay jump={jump} onJump={setJump} />
      )}
    </ExhibitFrame>
  );
}

/** The page's jump, again and again, for the overview. */
export function SkijumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.skijump as SkijumpRequest | undefined;
  if (!start) return <PreviewPending />;
  return <SkijumpPlay jump={start} preview paused={paused} />;
}

/** What is seen, the sliders and the figures, in the column beside the views. */
function SkijumpControls({
  jump,
  onJump,
  way,
  shown,
  clock,
}: {
  jump: Jump;
  onJump: (next: Jump) => void;
  way: readonly Moment[];
  shown: JumpFigures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.skijump.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <StatusLine
        className="min-h-[4lh] text-sm font-medium text-primary"
        widest={[0, 0.9999].map((share) => statusOf(t, jump, way, shown, share * shown.flight_s, locale))}
      >
        {statusOf(t, jump, way, shown, clock, locale)}
      </StatusLine>
      <SliderField
        label={p("speed_m_s")}
        hint={p("speed_m_s_hint")}
        unit="km/h"
        min={SPEED_KMH.lowest}
        max={SPEED_KMH.highest}
        step={0.1}
        digits={1}
        value={KMH * jump.speed_m_s}
        onChange={(v) => onJump({ ...jump, speed_m_s: clamp(v, SPEED_KMH.lowest, SPEED_KMH.highest) / KMH })}
      />
      {jump.surface === "own" && (
        <SliderField
          label={p("ground_deg")}
          hint={p("ground_deg_hint")}
          unit="°"
          min={GROUND_DEG[0]}
          max={GROUND_DEG[1]}
          step={1}
          digits={0}
          value={jump.ground_deg}
          onChange={(v) => onJump({ ...jump, ground_deg: clamp(v, GROUND_DEG[0], GROUND_DEG[1]) })}
        />
      )}
      <Figures
        tiles={[
          tile("length", shown.length_m, 0, "m"),
          tile("flight", shown.flight_s, 1, "s"),
          tile("landing", shown.speed_m_s, 1, "m/s"),
          tile("into", shown.into_m_s, 1, "m/s"),
          tile("height", shown.height_m, shown.height_m < 10 ? 2 : 1, "m"),
          tile("highest", shown.highest_m, 1, "m"),
        ]}
      />
    </>
  );
}

/** Whose air carries the jumper, and what he comes down on. */
function SkijumpChoices({ jump, onJump }: { jump: Jump; onJump: (next: Jump) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.skijump.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("flyer")}
        labelPlacement="above"
        size="sm"
        value={jump.flyer}
        onChange={(flyer: Flyer) => onJump({ ...jump, flyer })}
        options={FLYERS.map((flyer) => ({ value: flyer, label: p(`flyers.${flyer}`) }))}
      />
      <ToggleGroup
        label={p("surface")}
        labelPlacement="above"
        size="sm"
        value={jump.surface}
        onChange={(surface: Surface) => onJump({ ...jump, surface })}
        options={SURFACES.map((surface) => ({ value: surface, label: p(`surfaces.${surface}`) }))}
      />
    </>
  );
}

function SkijumpPlay({
  jump,
  onJump,
  preview = false,
  paused = false,
}: { jump: Jump; onJump?: (next: Jump) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(1);
  const way = useMemo(() => track(jump), [jump]);
  const shown = useMemo(() => figures(jump), [jump]);
  const end = shown.flight_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt) % (end + PREVIEW_REST_S));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** From the table's edge; for a reader who asked for reduced motion, straight to the landing. */
  const leap = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) leap();
    else setRunning(next);
  };
  /** Another flight has not begun yet. Another ground leaves the flight as it is, so a jumper who is down stays down and shows it. */
  const change = (next: Jump) => {
    if (next.speed_m_s !== jump.speed_m_s || next.flyer !== jump.flyer) {
      setRunning(false);
      setClock(null);
    }
    onJump?.(next);
  };

  // A check case's "Set it up": its jump, not begun yet.
  useCheckSetting("skijump", (setting) => {
    if (preview || !onJump) return false;
    setRunning(false);
    setClock(null);
    onJump(setupFrom(jump, setting));
    return true;
  });

  const scene = <SceneView jump={jump} way={way} shown={shown} clock={Math.min(clock ?? 0, end)} />;
  if (preview || !onJump) return scene;

  const p = (key: string) => t(`experiments.skijump.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={leap}>
            {p("leap")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SkijumpChoices jump={jump} onJump={change} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <CloseView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.skijump.close.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SkijumpControls jump={jump} onJump={change} way={way} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
