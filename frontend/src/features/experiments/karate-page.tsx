import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KarateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/karate";
import { ExhibitFrame } from "./exhibit-frame";
import { KarateComputed, KarateModel, KarateTrick } from "./karate-sections";
import { below, EnergyChart, SceneView } from "./karate-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HAND_KG,
  motion,
  PUSH_N,
  SPAN_CM,
  SPEED_M_S,
  THICK_MM,
  type Blow,
  type Grain,
  type KarateFigures,
} from "./simulate/karate";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const GRAINS: readonly Grain[] = ["wide", "narrow", "along"];
/** The film's milliseconds in a second of the reader's: 400 times slower than the blow. */
const FILM_MS = 2.5;
/** The preview's hand, fast enough, and how long the broken board stands before the next blow, in the film's milliseconds. */
const PREVIEW_M_S = 5;
const PREVIEW_REST_MS = 3;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The blow a check case asks for, over the reader's. */
function blowFrom(current: Blow, setting: CheckSetting): Blow {
  const n = (key: Exclude<keyof Blow, "grain">) => settingNumber(setting, key, current[key]);
  return {
    grain: GRAINS.find((grain) => grain === setting.grain) ?? current.grain,
    span_cm: n("span_cm"),
    thick_mm: n("thick_mm"),
    hand_kg: n("hand_kg"),
    speed_m_s: n("speed_m_s"),
    push_n: n("push_n"),
  };
}

/**
 * The hand through the board (`experiments.karate`): a pine board on two supports and the edge of a hand that comes down on it,
 * from the browser port (`simulate/karate.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function KaratePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.karate as KarateRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="karate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.karate.at.board")}</p>
          <p>{t("experiments.karate.at.you")}</p>
          <p>{t("experiments.karate.at.no_guide")}</p>
        </>
      }
      whatHappens={<KarateModel />}
      computed={<KarateComputed />}
      sweetSpot={<KarateTrick blow={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KaratePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A hand that is fast enough, again and again, for the overview. */
export function KaratePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.karate as KarateRequest | undefined;
  return start ? (
    <KaratePlay start={{ ...start, speed_m_s: PREVIEW_M_S }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: whether the board breaks and when, and the energy that is there against what it takes. */
function useStatus(blow: Blow, shown: KarateFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.karate.play.status.${key}`, values);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  if (blow.speed_m_s === 0 && blow.push_n === 0) return s("still");
  const what = shown.breaks
    ? s("breaks", { ms: n(shown.bend_ms, 1), mm: n(shown.break_mm, 1) })
    : s("holds", { peak: n(below(shown.peak_mm, shown.break_mm), 2), limit: n(shown.break_mm, 2) });
  const there = blow.push_n === 0 ? "kept" : blow.speed_m_s === 0 ? "pushed" : "both";
  const sum = shown.kept_j + shown.push_j;
  const energy = s(there, {
    there: shown.breaks ? n(sum, 2) : n(below(sum, shown.stored_j), 2),
    push: n(shown.push_j, 2),
    need: n(shown.stored_j, 2),
  });
  return `${what} ${energy}`;
}

function KarateSliders({ blow, onBlow }: { blow: Blow; onBlow: (next: Blow) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.karate.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={blow.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.01}
        digits={2}
        hint={p("speed_hint")}
        onChange={(v) => onBlow({ ...blow, speed_m_s: clamp(v, SPEED_M_S) })}
      />
      <SliderField
        label={p("push")}
        unit="N"
        value={blow.push_n}
        min={PUSH_N[0]}
        max={PUSH_N[1]}
        step={10}
        digits={0}
        hint={p("push_hint")}
        onChange={(v) => onBlow({ ...blow, push_n: clamp(v, PUSH_N) })}
      />
      <SliderField
        label={p("hand")}
        unit="kg"
        value={blow.hand_kg}
        min={HAND_KG[0]}
        max={HAND_KG[1]}
        step={0.01}
        digits={2}
        hint={p("hand_hint")}
        onChange={(v) => onBlow({ ...blow, hand_kg: clamp(v, HAND_KG) })}
      />
      <SliderField
        label={p("thick")}
        unit="mm"
        value={blow.thick_mm}
        min={THICK_MM[0]}
        max={THICK_MM[1]}
        step={1}
        digits={0}
        hint={p("thick_hint")}
        onChange={(v) => onBlow({ ...blow, thick_mm: clamp(v, THICK_MM) })}
      />
      <SliderField
        label={p("span")}
        unit="cm"
        value={blow.span_cm}
        min={SPAN_CM[0]}
        max={SPAN_CM[1]}
        step={1}
        digits={0}
        hint={p("span_hint")}
        onChange={(v) => onBlow({ ...blow, span_cm: clamp(v, SPAN_CM) })}
      />
    </>
  );
}

function KarateTiles({ shown }: { shown: KarateFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.karate.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "least", label: p("least_tile"), value: shown.least_m_s, digits: 2, unit: "m/s", note: p("least_note") },
        {
          key: "push",
          label: p("least_push_tile"),
          value: shown.least_push_n,
          digits: 0,
          unit: "N",
          note: p("least_push_note"),
        },
        { key: "force", label: p("force_tile"), value: shown.force_n, digits: 0, unit: "N", note: p("force_note") },
        { key: "stiff", label: p("stiff_tile"), value: shown.stiffness_n_mm, digits: 0, unit: "N/mm" },
        { key: "board", label: p("board_tile"), value: shown.board_kg, digits: 2, unit: "kg", note: p("board_note") },
        { key: "kept", label: p("kept_tile"), value: 100 * shown.kept, digits: 0, unit: "%", note: p("kept_note") },
        {
          key: "after",
          label: p("after_tile"),
          value: shown.breaks ? shown.after_m_s : null,
          digits: 1,
          unit: "m/s",
          note: shown.breaks ? undefined : p("after_note"),
        },
      ]}
    />
  );
}

function KaratePlay({ start, preview = false, paused = false }: { start: KarateRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [blow, setBlow] = useState<Blow>(start);
  const shown = useMemo(() => figures(blow), [blow]);
  // Until the reader runs the film or picks a moment, the picture stands at the furthest bend, or at the break.
  const [picked, setPicked] = useState<number | null>(preview ? shown.start_ms : null);
  const now = clamp(picked ?? shown.bend_ms, [shown.start_ms, shown.end_ms]);
  const done = now >= shown.end_ms;
  const status = useStatus(blow, shown);

  useFrameLoop(running, (dt) => {
    const next = (picked ?? now) + dt * FILM_MS;
    if (next < shown.end_ms) setPicked(next);
    else if (preview) setPicked(next < shown.end_ms + PREVIEW_REST_MS ? next : shown.start_ms);
    else {
      setPicked(shown.end_ms);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && (done || picked === null)) setPicked(shown.start_ms);
    setRunning(on);
  };
  /** Another blow: the film stops and the picture stands at its furthest bend. */
  const change = (next: Blow) => {
    setRunning(false);
    setPicked(null);
    setBlow(next);
  };

  useCheckSetting("karate", (setting) => {
    if (preview) return false;
    change(blowFrom(blow, setting));
    return true;
  });

  const scene = <SceneView blow={blow} moment={motion(blow, now)} at={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.karate.${key}`);
  // Rounded up to the slider's step: the slowest hand it can set that breaks the board.
  const enough = Math.ceil(100 * shown.least_m_s - 1e-9) / 100;
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={picked !== null && !done} onRunningChange={go} />
          <RestartButton onClick={() => setPicked(shown.start_ms)} onRunningChange={setRunning} />
          <Button size="sm" disabled={enough > SPEED_M_S[1]} onClick={() => change({ ...blow, speed_m_s: enough })}>
            {p("play.enough")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.grain")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={blow.grain}
            onChange={(grain: Grain) => change({ ...blow, grain })}
            options={GRAINS.map((grain) => ({ value: grain, label: p(`play.grains.${grain}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EnergyChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("energy.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A reader who types a moment is not overtaken by the film. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.at")}
              unit="ms"
              value={now}
              min={shown.start_ms}
              max={shown.end_ms}
              step={0.01}
              digits={1}
              hint={p("play.at_hint")}
              onChange={(v) => {
                setRunning(false);
                // The track's last step counts as the end, however the browser rounds it.
                setPicked(v > shown.end_ms - 0.01 ? shown.end_ms : Math.max(shown.start_ms, v));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <KarateSliders blow={blow} onBlow={change} />
          <KarateTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
