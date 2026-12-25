import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import type { CicadasRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cicadas";
import { CicadasComputed, CicadasModel, CicadasTrick } from "./cicadas-sections";
import { lastYear, LuckChart, SceneKey, SceneView } from "./cicadas-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CYCLES, figures, RIVALS, type Cicadas, type CicadasFigures } from "./simulate/cicadas";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So many years pass in a second: slowly enough to see the rival walk across the sheet. */
const PACE = 16;
/** The preview shows the full sheet for so many years of its clock before it fills again. */
const PREVIEW_HOLD = 80;
/** The two broods of 2024. */
const BROODS: Cicadas = { cycle: 17, rival: 13, start: 0 };

const whole = (value: number, [least, most]: readonly [number, number]) =>
  Math.round(Math.min(most, Math.max(least, value)));

/** Whole years within the bounds, and a start within the rival's first cycle, whatever was typed. */
function within({ cycle, rival, start }: Cicadas): Cicadas {
  const shorter = whole(rival, RIVALS);
  return { cycle: whole(cycle, CYCLES), rival: shorter, start: whole(start, [0, shorter - 1]) };
}

function useWords() {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.cicadas.play.${key}`, o);
}

/**
 * Why some cicadas come every 17 years (`experiments.cicadas`): a swarm's cycle and a rival's on a sheet of years, from
 * the browser port (`simulate/cicadas.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function CicadasPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cicadas as CicadasRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cicadas"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cicadas.at.swarm")}</p>
          <p>{t("experiments.cicadas.at.try")}</p>
        </>
      }
      whatHappens={<CicadasModel />}
      computed={<CicadasComputed />}
      sweetSpot={<CicadasTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CicadasPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The sheet full, then filling again year by year, for the overview. */
export function CicadasPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cicadas as CicadasRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Cicadas } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const last = lastYear(start);
  const [clock, setClock] = useState(last);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt * PACE) % (last + PREVIEW_HOLD)));
  return <SceneView cicadas={start} year={clock} />;
}

/** Which sentence says how the two meet: by whether they do, at every swarm or at some, and whether the start matters. */
function verdictOf({ divisor, every, first_year }: CicadasFigures): string {
  if (first_year === null) return every === 1 ? "never_all" : "never_some";
  if (every === 1) return "always";
  return divisor === 1 ? "any_start" : "this_start";
}

function useStatus({ cycle, rival }: Cicadas, shown: CicadasFigures, running: boolean): string {
  const p = useWords();
  if (running) return p("status.running");
  const pair = p("status.pair", { cycle: String(cycle), rival: String(rival) });
  const verdict = p(`status.${verdictOf(shown)}`, { every: String(shown.every), gap: String(shown.multiple) });
  return `${pair} ${verdict}`;
}

function CicadasTiles({ shown }: { shown: CicadasFigures }) {
  const p = useWords();
  return (
    <Figures
      tiles={[
        { key: "multiple", label: p("multiple_tile"), value: shown.multiple, digits: 0, unit: "a" },
        { key: "share", label: p("share_tile"), value: shown.share_percent, digits: 1, unit: "%" },
        { key: "worst", label: p("worst_tile"), value: shown.worst_percent, digits: 1, unit: "%" },
        { key: "average", label: p("average_tile"), value: shown.average_percent, digits: 1, unit: "%" },
      ]}
    />
  );
}

function CicadasSliders({ cicadas, onChange }: { cicadas: Cicadas; onChange: (next: Cicadas) => void }) {
  const p = useWords();
  const { cycle, rival, start } = cicadas;
  return (
    <>
      <SliderField
        label={p("cycle")}
        unit={p("years")}
        value={cycle}
        min={CYCLES[0]}
        max={CYCLES[1]}
        step={1}
        digits={0}
        hint={p("cycle_hint")}
        onChange={(next) => onChange({ ...cicadas, cycle: next })}
      />
      <SliderField
        label={p("rival")}
        unit={p("years")}
        value={rival}
        min={RIVALS[0]}
        max={RIVALS[1]}
        step={1}
        digits={0}
        hint={p("rival_hint")}
        onChange={(next) => onChange({ ...cicadas, rival: next })}
      />
      <SliderField
        label={p("start")}
        unit=""
        value={start}
        min={0}
        max={rival - 1}
        step={1}
        digits={0}
        hint={p("start_hint")}
        onChange={(next) => onChange({ ...cicadas, start: next })}
      />
    </>
  );
}

function CicadasPlay({ start }: { start: Cicadas }) {
  const { t } = useTranslation();
  const p = useWords();
  const { running: wanted, setRunning } = useRunning({ initially: false });
  const [cicadas, setCicadas] = useState<Cicadas>(start);
  // The sheet stands full from the start; running fills it anew from the year 0.
  const [clock, setClock] = useState(lastYear(start));
  const last = lastYear(cicadas);
  const over = clock >= last;
  const running = wanted && !over;
  const shown = figures(cicadas);
  const status = useStatus(cicadas, shown, running);

  useFrameLoop(running, (dt) => setClock((was) => Math.min(last, was + dt * PACE)));

  /** Two cycles chosen are shown at once, on the full sheet. */
  const choose = (next: Cicadas) => {
    const kept = within(next);
    setCicadas(kept);
    setClock(lastYear(kept));
    setRunning(false);
  };
  useCheckSetting("cicadas", (setting) => {
    choose({
      cycle: settingNumber(setting, "cycle", cicadas.cycle),
      rival: settingNumber(setting, "rival", cicadas.rival),
      start: settingNumber(setting, "start", cicadas.start),
    });
    return true;
  });

  const run = (next: boolean) => {
    if (next && over) setClock(0);
    setRunning(next);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView cicadas={cicadas} year={clock} />
            <figcaption className="space-y-2">
              <SceneKey />
              <p className="text-center text-caption text-muted">{p("caption")}</p>
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <LuckChart cycle={cicadas.cycle} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cicadas.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CicadasSliders cicadas={cicadas} onChange={choose} />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={cicadas.cycle <= CYCLES[0]}
              onClick={() => choose({ ...cicadas, cycle: cicadas.cycle - 1 })}
            >
              {p("shorter")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => choose(BROODS)}>
              {p("broods")}
            </Button>
          </div>
          <CicadasTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
