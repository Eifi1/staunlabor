import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PapertowelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/papertowel";
import { ExhibitFrame } from "./exhibit-frame";
import { PapertowelComputed, PapertowelModel, PapertowelTrick } from "./papertowel-sections";
import { HeightChart, RiseView } from "./papertowel-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ANGLE_DEG, DRYING_G, TIME_MIN, WIDTH_MM, figures, type Race, type RaceFigures } from "./simulate/papertowel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many minutes pass in a second of the run, and after how many the preview begins again. */
const RATE = 4;
const PREVIEW_MIN = 60;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The play's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, values?: Record<string, string>) => t(`experiments.papertowel.play.${key}`, values),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Water that climbs by itself (`experiments.papertowel`): a thin glass tube and a strip of paper in one dish, from the browser port
 * (`simulate/papertowel.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PapertowelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.papertowel as PapertowelRequest | undefined;
  const [chosen, setChosen] = useState<Race | null>(null);
  const race = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="papertowel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.papertowel.at.dish")}</p>
          <p>{t("experiments.papertowel.at.play")}</p>
        </>
      }
      whatHappens={<PapertowelModel />}
      computed={<PapertowelComputed />}
      sweetSpot={<PapertowelTrick />}
    >
      {defaults.isPending || !race ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PapertowelPlay race={race} onRace={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The first hour of the climb, over and over, for the overview. */
export function PapertowelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.papertowel as PapertowelRequest | undefined;
  return start ? <PapertowelLoop start={start} paused={paused} /> : <PreviewPending />;
}

function PapertowelLoop({ start, paused = false }: { start: Race } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const race = { ...start, time_min: (clock * RATE) % PREVIEW_MIN };
  return <RiseView race={race} shown={figures(race)} />;
}

/** No wetting, the first touch, or both heights and whether the paper still climbs by a tenth of a millimetre a minute. */
function useStatus(race: Race, shown: RaceFigures): string {
  const { p, n } = useWords();
  if (shown.speed_mm_min === null) return p(race.time_min === 0 ? "status.touch" : "status.never");
  const stands = p("status.stands", {
    time: n(race.time_min, 1),
    tube: n(shown.tube_cm, 1),
    paper: n(shown.paper_cm, 1),
  });
  const speed = n(shown.speed_mm_min, 1);
  return `${stands} ${speed === n(0, 1) ? p("status.stops") : p("status.climbs", { speed })}`;
}

interface Controls {
  race: Race;
  onChange: (change: Partial<Race>) => void;
}

/** The time since both touched the water. Whoever is in its field stops the clock, or the next frame would write over it. */
function TimeSlider({ race, onChange, onHold }: Controls & { onHold: () => void }) {
  const { p } = useWords();
  return (
    <div onFocusCapture={onHold}>
      <SliderField
        label={p("time")}
        unit="min"
        value={race.time_min}
        min={TIME_MIN[0]}
        max={TIME_MIN[1]}
        step={0.1}
        digits={1}
        hint={p("time_hint")}
        onChange={(v) => onChange({ time_min: clamp(v, TIME_MIN) })}
      />
    </div>
  );
}

function RaceSliders({ race, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("width")}
        unit="mm"
        value={race.width_mm}
        min={WIDTH_MM[0]}
        max={WIDTH_MM[1]}
        step={0.01}
        digits={2}
        log
        hint={p("width_hint")}
        onChange={(v) => onChange({ width_mm: clamp(v, WIDTH_MM) })}
      />
      <SliderField
        label={p("drying")}
        unit="g/(m²·h)"
        value={race.drying_g}
        min={DRYING_G[0]}
        max={DRYING_G[1]}
        step={5}
        digits={0}
        hint={p("drying_hint")}
        onChange={(v) => onChange({ drying_g: clamp(v, DRYING_G) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={race.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
    </>
  );
}

function PapertowelTiles({ shown }: { shown: RaceFigures }) {
  const { p, n } = useWords();
  const most = shown.tube_most_min;
  const quick = most !== null && most < 1;
  const cm = (value: number) => ({ value, digits: 1, unit: "cm" });
  return (
    <Figures
      tiles={[
        { key: "tube_end", label: p("tube_end"), ...cm(shown.tube_end_cm) },
        {
          key: "tube_most",
          label: p("tube_most"),
          value: quick ? 60 * most : most,
          digits: 1,
          unit: quick ? "s" : "min",
        },
        { key: "paper_end", label: p("paper_end"), ...cm(shown.paper_end_cm) },
        { key: "paper_lift", label: p("paper_lift"), ...cm(shown.paper_lift_cm) },
        { key: "speed", label: p("speed"), value: shown.speed_mm_min, digits: 1, unit: "mm/min" },
        {
          key: "best",
          label: p("best"),
          value: shown.best_mm,
          digits: 3,
          unit: "mm",
          note: shown.best_cm === null ? undefined : p("best_note", { height: n(shown.best_cm, 0) }),
        },
      ]}
    />
  );
}

function PapertowelPlay({ race, onRace }: { race: Race; onRace: (next: Race) => void }) {
  const { p } = useWords();
  // Ten minutes in, both stand still until the reader lets the time run.
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(race);
  const says = useStatus(race, shown);
  const over = race.time_min >= TIME_MIN[1];

  useFrameLoop(running && !over, (dt) => {
    const next = Math.min(TIME_MIN[1], race.time_min + dt * RATE);
    onRace({ ...race, time_min: next });
    if (next >= TIME_MIN[1]) setRunning(false);
  });

  /** Back to the first touch; the clock runs unless the reader asked for reduced motion. */
  const again = () => {
    onRace({ ...race, time_min: 0 });
    setRunning(startsRunning());
  };
  const run = (on: boolean) => {
    if (on && over) onRace({ ...race, time_min: 0 });
    setRunning(on);
  };
  const change = (next: Partial<Race>) => onRace({ ...race, ...next });

  // A check case's "Set it up": its race, the clock stopped.
  useCheckSetting("papertowel", (setting) => {
    const number = (key: keyof Race) => settingNumber(setting, key, race[key]);
    setRunning(false);
    change({
      width_mm: number("width_mm"),
      angle_deg: number("angle_deg"),
      drying_g: number("drying_g"),
      time_min: number("time_min"),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={race.time_min > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={again} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RiseView race={race} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <HeightChart race={race} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <TimeSlider race={race} onChange={change} onHold={() => setRunning(false)} />
          <RaceSliders race={race} onChange={change} />
          <PapertowelTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
