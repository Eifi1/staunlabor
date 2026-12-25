import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MentalrotationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mentalrotation";
import { ExhibitFrame } from "./exhibit-frame";
import { MentalrotationRun } from "./mentalrotation-run";
import { MentalrotationComputed, MentalrotationModel, MentalrotationTrick } from "./mentalrotation-sections";
import { ModelChart, TurnView } from "./mentalrotation-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SHAPES, figures, turnedBack, type Pair, type PairFigures } from "./simulate/mentalrotation";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, within the engine's. */
const ANGLE = [0, 180] as const;
const RATE = [20, 300] as const;
const REST = [0.3, 3] as const;
/** The preview shows the fitted things this long before it begins again, s. */
const PREVIEW_REST_S = 1.5;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * Turning in the head (`experiments.mentalrotation`): two drawings of a thing of ten cubes, the same or mirrored, against
 * the clock, and the model that turns one of them back at a steady rate, from the browser port
 * (`simulate/mentalrotation.ts`, held to the engine by `simulate.test.ts`). No route: the model's start comes with the
 * defaults; the visitor's times stay on the page.
 */
export function MentalrotationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mentalrotation as MentalrotationRequest | undefined) ?? null;
  const [chosen, setPair] = useState<Pair | null>(null);
  const pair = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="mentalrotation"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mentalrotation.at.pair")}</p>
          <p>{t("experiments.mentalrotation.at.do")}</p>
          <p>{t("experiments.mentalrotation.at.private")}</p>
        </>
      }
      whatHappens={<MentalrotationModel />}
      computed={<MentalrotationComputed />}
      sweetSpot={<MentalrotationTrick />}
    >
      {defaults.isPending || !pair ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MentalrotationRun />
          <ModelCard pair={pair} onPair={setPair} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's pair turned back again and again, for the overview. */
export function MentalrotationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mentalrotation as MentalrotationRequest | undefined;
  return start ? <PreviewTurn pair={start} paused={paused} /> : <PreviewPending />;
}

function PreviewTurn({ pair, paused }: { pair: Pair; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const { turn_s } = useMemo(() => figures(pair), [pair]);
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (turn_s + PREVIEW_REST_S)));
  return <TurnView pair={pair} seconds={pair.start_s + clock} />;
}

/** What the reader is told: that the pair waits, what the model does, and what it found. */
function useModelStatus(pair: Pair, shown: PairFigures, clock: number | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) =>
    t(`experiments.mentalrotation.play.status.${key}`, values);
  if (clock === null) return s("ready");
  if (clock < shown.answer_s) {
    if (clock < pair.start_s) return s("looking");
    return s(turnedBack(pair, clock) < pair.angle_deg ? "turning" : "comparing");
  }
  const values = {
    all: formatNumber(shown.answer_s, 1, locale),
    turn: formatNumber(shown.turn_s, 1, locale),
    fit: String(shown.fitting),
  };
  return s(pair.mirrored ? "mirrored" : "same", values);
}

/** Which thing, the same or mirrored, turned in space or in the sheet. */
function PairChoices({ pair, onPair }: { pair: Pair; onPair: (next: Pair) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mentalrotation.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("play.shape")}
        labelPlacement="above"
        size="sm"
        value={String(pair.shape)}
        onChange={(v: string) => onPair({ ...pair, shape: Number(v) })}
        options={SHAPES.map((_, k) => ({ value: String(k), label: String(k + 1) }))}
      />
      <ToggleGroup
        label={p("play.kind")}
        labelPlacement="above"
        size="sm"
        value={pair.mirrored ? "mirrored" : "same"}
        onChange={(v: string) => onPair({ ...pair, mirrored: v === "mirrored" })}
        options={[
          { value: "same", label: p("run.same") },
          { value: "mirrored", label: p("run.mirrored") },
        ]}
      />
      <ToggleGroup
        label={p("play.axis")}
        labelPlacement="above"
        size="sm"
        value={pair.in_depth ? "depth" : "plane"}
        onChange={(v: string) => onPair({ ...pair, in_depth: v === "depth" })}
        options={[
          { value: "depth", label: p("run.depth") },
          { value: "plane", label: p("run.plane") },
        ]}
      />
    </div>
  );
}

/** The angle, the rate and everything else, and what follows. */
function ModelControls({ pair, shown, onPair }: { pair: Pair; shown: PairFigures; onPair: (next: Pair) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.mentalrotation.play.${key}`, values);
  const share = p("share", { pct: formatNumber(100 * shown.turn_share, 0, locale) });
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={pair.angle_deg}
        min={ANGLE[0]}
        max={ANGLE[1]}
        step={1}
        digits={0}
        marks={[60, 120]}
        hint={p("angle_hint")}
        onChange={(v) => onPair({ ...pair, angle_deg: clamp(v, ANGLE) })}
      />
      <SliderField
        label={p("rate")}
        unit="°/s"
        value={pair.rate_deg_s}
        min={RATE[0]}
        max={RATE[1]}
        step={1}
        digits={0}
        marks={[60, 105]}
        hint={p("rate_hint")}
        onChange={(v) => onPair({ ...pair, rate_deg_s: clamp(v, RATE) })}
      />
      <SliderField
        label={p("rest")}
        unit="s"
        value={pair.start_s}
        min={REST[0]}
        max={REST[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("rest_hint")}
        onChange={(v) => onPair({ ...pair, start_s: clamp(v, REST) })}
      />
      <Figures
        tiles={[
          { key: "answer", label: p("answer"), value: shown.answer_s, digits: 1, unit: "s" },
          { key: "turning", label: p("turning"), value: shown.turn_s, digits: 1, unit: "s", note: share },
          { key: "half", label: p("half"), value: shown.half_turn_s, digits: 1, unit: "s", note: p("half_note") },
          { key: "degree", label: p("degree"), value: shown.ms_a_degree, digits: 1, unit: "ms" },
          { key: "fitting", label: p("fitting"), value: shown.fitting, digits: 0, note: p("fitting_note") },
        ]}
      />
    </>
  );
}

/** The model: the right thing turned back, its time over the angle, and what that hangs on. */
function ModelCard({ pair, onPair }: { pair: Pair; onPair: (next: Pair) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mentalrotation.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  // The seconds since the pair appeared, none before the button.
  const [clock, setClock] = useState<number | null>(null);
  const shown = useMemo(() => figures(pair), [pair]);
  const over = clock !== null && clock >= shown.answer_s;
  const status = useModelStatus(pair, shown, clock);

  useFrameLoop(running && clock !== null && !over, (dt) =>
    setClock((c) => (c === null ? c : Math.min(shown.answer_s, c + dt))),
  );

  /** Any change puts the turned pair back. */
  const change = (next: Pair) => {
    setRunning(false);
    setClock(null);
    onPair(next);
  };
  /** The turning; for a reader who asked for reduced motion straight to its end. */
  const turn = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : shown.answer_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its pair, not yet turned back.
  useCheckSetting("mentalrotation", (setting) => {
    const n = (key: "shape" | "angle_deg" | "rate_deg_s" | "start_s") => settingNumber(setting, key, pair[key]);
    change({
      ...pair,
      shape: n("shape"),
      mirrored: settingNumber(setting, "mirrored", Number(pair.mirrored)) === 1,
      angle_deg: n("angle_deg"),
      rate_deg_s: n("rate_deg_s"),
      start_s: n("start_s"),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={turn}>
            {p("turn")}
          </Button>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={(clock ?? 0) > 0}
            disabled={clock === null || over}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <PairChoices pair={pair} onPair={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TurnView pair={pair} seconds={clock ?? 0} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ModelChart pair={pair} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mentalrotation.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" aria-live="polite">
            {status}
          </p>
          <ModelControls pair={pair} shown={shown} onPair={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
