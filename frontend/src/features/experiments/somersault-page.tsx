import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SomersaultRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/somersault";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  flightS,
  HEIGHTS_M,
  MOMENTA,
  OPENS_S,
  type Diver,
  type Posture,
  type SomersaultFigures,
} from "./simulate/somersault";
import { SomersaultComputed, SomersaultModel, SomersaultTrick } from "./somersault-sections";
import { DiveView, TurnChart } from "./somersault-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock against real time: the choices, the page's start and the preview's. */
const TEMPOS = [0.1, 0.25, 1] as const;
type Tempo = (typeof TEMPOS)[number];
const OPENS_AT: Tempo = 0.25;
const PREVIEW_TEMPO = 0.15;
/** Where a still dive opens, folded and turning, and the preview too, s; how long the preview rests at the water. */
const STILL_S = 0.5;
const PREVIEW_REST_S = 1;
/** Within this many degrees of head first, or feet first, the body counts as straight up and down. */
const UPRIGHT_DEG = 10;
const POSTURES: readonly Posture[] = ["tuck", "pike", "straight"];

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The dive a check case asks for, over the reader's. */
function diverFrom(current: Diver, setting: CheckSetting): Diver {
  return {
    posture: POSTURES.find((posture) => posture === setting.posture) ?? current.posture,
    momentum: settingNumber(setting, "momentum", current.momentum),
    height_m: settingNumber(setting, "height_m", current.height_m),
    open_s: settingNumber(setting, "open_s", current.open_s),
  };
}

/** How the diver meets the water, as the status line's key. */
function endOf(f: SomersaultFigures): "folded" | "head" | "feet" | "short" | "over" {
  if (!f.opened) return "folded";
  const off = Math.abs(f.off_deg);
  if (off <= UPRIGHT_DEG) return "head";
  if (off >= 180 - UPRIGHT_DEG) return "feet";
  return f.off_deg < 0 ? "short" : "over";
}

/**
 * Small means fast (`experiments.somersault`): a diver folds up after the take-off, turns faster and opens out before
 * the water, beside the same diver stretched, from the browser port (`simulate/somersault.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SomersaultPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.somersault as SomersaultRequest | undefined) ?? null;
  const [chosen, setDiver] = useState<Diver | null>(null);
  const diver = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="somersault"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.somersault.at.dive")}</p>
          <p>{t("experiments.somersault.at.you")}</p>
        </>
      }
      whatHappens={<SomersaultModel />}
      computed={<SomersaultComputed />}
      sweetSpot={<SomersaultTrick start={start} />}
    >
      {defaults.isPending || !diver ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SomersaultPlay diver={diver} onDiver={setDiver} />
      )}
    </ExhibitFrame>
  );
}

/** The page's dive again and again, for the overview. */
export function SomersaultPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.somersault as SomersaultRequest | undefined;
  return start ? <SomersaultPlay diver={start} preview paused={paused} /> : <PreviewPending />;
}

/** The posture, and the button that opens at the right moment, above the views. */
function SomersaultChoices({
  diver,
  onDiver,
  best,
}: {
  diver: Diver;
  onDiver: (next: Partial<Diver>) => void;
  best: number | null;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={t("experiments.somersault.play.posture")}
        labelPlacement="above"
        size="sm"
        value={diver.posture}
        onChange={(posture: Posture) => onDiver({ posture })}
        options={POSTURES.map((value) => ({ value, label: t(`experiments.somersault.drawing.${value}`) }))}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={best === null}
        onClick={() => best !== null && onDiver({ open_s: best })}
      >
        {t("experiments.somersault.play.aim")}
      </Button>
    </div>
  );
}

/** When the diver opens out, the angular momentum and the tower. */
function SomersaultControls({ diver, onDiver }: { diver: Diver; onDiver: (next: Partial<Diver>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.somersault.play.${key}`);
  return (
    <>
      <SliderField
        label={p("open")}
        unit="s"
        value={diver.open_s}
        min={OPENS_S[0]}
        max={OPENS_S[1]}
        step={0.005}
        digits={3}
        hint={p(diver.posture === "straight" ? "open_straight" : "open_hint")}
        onChange={(v) => onDiver({ open_s: clamp(v, OPENS_S) })}
      />
      <SliderField
        label={p("momentum")}
        unit="kg·m²/s"
        readoutClassName="w-40"
        value={diver.momentum}
        min={MOMENTA[0]}
        max={MOMENTA[1]}
        step={1}
        digits={0}
        marks={[75, 123]}
        hint={p("momentum_hint")}
        onChange={(v) => onDiver({ momentum: clamp(v, MOMENTA) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={diver.height_m}
        min={HEIGHTS_M[0]}
        max={HEIGHTS_M[1]}
        step={0.5}
        digits={1}
        marks={[5, 7.5]}
        hint={p("height_hint")}
        onChange={(v) => onDiver({ height_m: clamp(v, HEIGHTS_M) })}
      />
    </>
  );
}

/** How the diver meets the water in words, and the dive's numbers. */
function SomersaultReadout({ shown }: { shown: SomersaultFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.somersault.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${endOf(shown)}`, { turns: n(shown.turns, 2), degrees: n(Math.abs(shown.off_deg), 0) })}
      </p>
      <Figures
        tiles={[
          { key: "folded", label: p("rate_folded"), value: shown.folded_per_s, digits: 2, unit: "1/s" },
          { key: "straight", label: p("rate_straight"), value: shown.straight_per_s, digits: 2, unit: "1/s" },
          { key: "inertia", label: p("inertia"), value: shown.folded_kg_m2, digits: 1, unit: "kg·m²" },
          { key: "straight_turns", label: p("straight_turns"), value: shown.straight_turns, digits: 2 },
          { key: "work", label: p("work"), value: shown.work_j, digits: 0, unit: "J" },
          { key: "flight", label: p("flight"), value: shown.flight_s, digits: 2, unit: "s" },
        ]}
      />
    </>
  );
}

function SomersaultPlay({
  diver,
  onDiver,
  preview = false,
  paused = false,
}: { diver: Diver; onDiver?: (next: Diver) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tempo, setTempo] = useState<Tempo>(OPENS_AT);
  /** Seconds since the take-off; at the end the dive stands at the water. */
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? STILL_S : 0));
  const [rested, setRested] = useState(0);
  const shown = useMemo(() => figures(diver), [diver]);
  const flight = shown.flight_s;
  // A lower tower's flight may end before the clock of the dive before.
  const time = Math.min(clock, flight);

  useFrameLoop(running, (dt) => {
    if (clock >= flight) {
      // Only the preview rests here: the page's clock stops at the water.
      const pause = rested + dt;
      setRested(pause < PREVIEW_REST_S ? pause : 0);
      if (pause >= PREVIEW_REST_S) setClock(0);
      return;
    }
    const next = Math.min(flight, clock + dt * (preview ? PREVIEW_TEMPO : tempo));
    setClock(next);
    if (next >= flight && !preview) setRunning(false);
  });

  /** Another dive, from the platform; for a reader who asked for reduced motion the clock stays where it is. */
  const show = (next: Diver) => {
    onDiver?.(next);
    if (!startsRunning()) return;
    setClock(0);
    setRunning(true);
  };

  // A check case's "Set it up": its dive, at the water, where its numbers stand.
  useCheckSetting("somersault", (setting) => {
    if (preview || !onDiver) return false;
    const next = diverFrom(diver, setting);
    onDiver(next);
    setClock(flightS(next.height_m));
    setRunning(false);
    return true;
  });

  const scene = <DiveView diver={diver} time={time} />;
  if (preview || !onDiver) return scene;

  const p = (key: string) => t(`experiments.somersault.play.${key}`);
  /** From the platform again where the dive is over. */
  const run = (on: boolean) => {
    if (on && clock >= flight) setClock(0);
    setRunning(on);
  };
  const change = (next: Partial<Diver>) => show({ ...diver, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0 && clock < flight} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SomersaultChoices diver={diver} onDiver={change} best={shown.best_open_s} />
          <SpeedToggle speeds={TEMPOS} value={tempo} onChange={setTempo} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TurnChart diver={diver} time={time} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SomersaultReadout shown={shown} />
          <SomersaultControls diver={diver} onDiver={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
