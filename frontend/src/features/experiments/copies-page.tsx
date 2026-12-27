import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CopiesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { formatCopies } from "./copies-format";
import { CopiesComputed, CopiesModel, CopiesTrick } from "./copies-sections";
import { CurveView, TubeView } from "./copies-views";
import { CHECKS } from "./checks/copies";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_EFFICIENCY,
  LEAST_START,
  LIGHT_COPIES,
  MEASURED_EFFICIENCY,
  MOST_EFFICIENCY,
  MOST_ROUNDS,
  MOST_START,
  run,
  type CopiesFigures,
  type Tube,
} from "./simulate/copies";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a round takes in the picture, seconds; in the machine it is a minute and more. */
const ROUND_S = 4;
const SPEEDS = [1, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** From this share of the starters used on, the status says that they are as good as gone. */
const SPENT = 0.95;
/** The preview goes from the end of the first round to this one, over and over. */
const PREVIEW = { from: 1, to: 8 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * From one to billions (`experiments.copies`): a piece of DNA copied round after
 * round, its strands parted, started and built, until the tube shines and the
 * starters are used up. From the browser port (`simulate/copies.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CopiesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.copies as CopiesRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="copies"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.copies.at.tube")}</p>
          <p>{t("experiments.copies.at.play")}</p>
          <p>{t("experiments.copies.at.real")}</p>
        </>
      }
      whatHappens={<CopiesModel />}
      computed={<CopiesComputed />}
      sweetSpot={<CopiesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CopiesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The first rounds from one piece, over and over, for the overview. */
export function CopiesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.copies as CopiesRequest | undefined;
  if (!start) return <PreviewPending />;
  return <CopiesPlay start={{ ...start, rounds: PREVIEW.from }} preview paused={paused} />;
}

/** What the reader is told: the copies so far, and whether the machine can tell them. */
function statusKey(n: number, shown: CopiesFigures) {
  if (shown.used >= SPENT) return "spent";
  if (shown.copies >= LIGHT_COPIES) return "lit";
  return n === 0 ? "begin" : "dark";
}

/** The tube's sliders, what is seen and the figures, beside the views. */
function CopiesControls({
  tube,
  onTube,
  n,
  onRounds,
}: {
  tube: Tube;
  onTube: (next: Tube) => void;
  n: number;
  onRounds: (n: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.copies.play.${key}`, o);
  const shown = figures(tube, n);
  return (
    <>
      <SliderField
        label={p("start")}
        unit=""
        value={tube.start}
        min={LEAST_START}
        max={MOST_START}
        step={1}
        digits={0}
        log
        marks={[10, 100, 1e3, 1e4, 1e5]}
        hint={p("start_hint")}
        onChange={(v) => onTube({ ...tube, start: Math.round(clamp(v, LEAST_START, MOST_START)) })}
      />
      <SliderField
        label={p("efficiency")}
        unit="%"
        value={100 * tube.efficiency}
        min={100 * LEAST_EFFICIENCY}
        max={100 * MOST_EFFICIENCY}
        step={0.1}
        digits={1}
        marks={[100 * MEASURED_EFFICIENCY]}
        hint={p("efficiency_hint")}
        onChange={(v) => onTube({ ...tube, efficiency: clamp(v / 100, LEAST_EFFICIENCY, MOST_EFFICIENCY) })}
      />
      <SliderField
        label={p("rounds")}
        unit=""
        value={n}
        min={0}
        max={MOST_ROUNDS}
        step={1}
        digits={0}
        hint={p("rounds_hint")}
        onChange={(v) => onRounds(Math.round(v))}
      />
      <StatusLine>
        {p(`status.${statusKey(n, shown)}`, {
          n: formatNumber(n, 0, locale),
          copies: formatCopies(shown.copies, locale),
          light: formatNumber(Math.ceil(shown.light), 0, locale),
        })}
      </StatusLine>
      <Figures
        tiles={[
          { key: "growth", label: p("growth_tile"), value: shown.growth, digits: 2, unit: "×" },
          { key: "short", label: p("short_tile"), value: 100 * shown.short_share, digits: 1, unit: "%" },
          { key: "light", label: p("light_tile"), value: shown.light, digits: 1 },
          { key: "tenfold", label: p("tenfold_tile"), value: shown.tenfold, digits: 2 },
          { key: "used", label: p("used_tile"), value: 100 * shown.used, digits: 1, unit: "%" },
          { key: "minutes", label: p("minutes_tile"), value: shown.minutes, digits: 0, unit: "min" },
        ]}
      />
    </>
  );
}

function CopiesPlay({ start, preview = false, paused = false }: { start: CopiesRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The tube waits for Start: a round run while the text above is read would be missed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [tube, setTube] = useState<Tube>({ start: start.start, efficiency: start.efficiency });
  const [clock, setClock] = useState(start.rounds);
  const [speed, setSpeed] = useState<Speed>(1);
  const rounds = useMemo(() => run(tube, MOST_ROUNDS), [tube]);
  const n = Math.min(MOST_ROUNDS, Math.floor(clock));

  /** To the end of round `to`, as if the rounds before it had run. */
  const goTo = (to: number) => {
    setClock(clamp(to, 0, MOST_ROUNDS));
    if (to >= MOST_ROUNDS) setRunning(false);
  };

  useFrameLoop(running, (dt) => {
    const next = clock + (dt * speed) / ROUND_S;
    if (preview) setClock(next < PREVIEW.to ? next : PREVIEW.from);
    else goTo(next);
  });

  // A check case's "Set it up": its tube, after its rounds.
  useCheckSetting("copies", (setting) => {
    if (preview) return false;
    setRunning(false);
    setTube({
      start: settingNumber(setting, "start", tube.start),
      efficiency: settingNumber(setting, "efficiency", tube.efficiency),
    });
    setClock(settingNumber(setting, "rounds", n));
    return true;
  });

  const scene = <TubeView tube={tube} rounds={rounds} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.copies.play.${key}`);
  const done = clock >= MOST_ROUNDS;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} disabled={done} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={done} onClick={() => goTo(n + 1)}>
            {p("one")}
          </Button>
          <Button size="sm" disabled={done} onClick={() => goTo(n + 10)}>
            {p("ten")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.${s}`)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveView tube={tube} rounds={rounds} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.copies.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CopiesControls tube={tube} onTube={setTube} n={n} onRounds={goTo} />
        </div>
      </div>
    </WidgetCard>
  );
}
