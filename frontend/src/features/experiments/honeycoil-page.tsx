import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HoneycoilRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/honeycoil";
import { ExhibitFrame } from "./exhibit-frame";
import { HoneycoilComputed, HoneycoilModel, HoneycoilTrick } from "./honeycoil-sections";
import { FallView, TurnsChart } from "./honeycoil-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  FLOW_ML_S,
  HEIGHT_CM,
  OPENING_MM,
  VISCOSITY_CM2_S,
  type HoneycoilFigures,
  type Setup,
} from "./simulate/honeycoil";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Two honeys of the thesis the model stands on, cm²/s. */
const HONEYS = { thick: 350, runny: 60 } as const;
/** The drawing turns at most so often a second, whatever the honey does. */
const DRAWN_TURNS_S = 0.8;
/** Where the first turn stands as the page opens: in front, the thread to the right. */
const FIRST_TURN = 0.1;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** By how much the drawing is slowed: 1, 2, 5, 10, …, the smallest that keeps it to `DRAWN_TURNS_S`. */
function slowed(turns_s: number | null): number {
  if (turns_s === null || turns_s <= DRAWN_TURNS_S) return 1;
  const decade = 10 ** Math.floor(Math.log10(turns_s / DRAWN_TURNS_S));
  return [1, 2, 5, 10].map((n) => n * decade).find((n) => turns_s / n <= DRAWN_TURNS_S) ?? 10 * decade;
}

/** Three figures or so, for quantities over many powers of ten. */
function digitsOf(value: number): number {
  if (value >= 100) return 0;
  return value >= 10 ? 1 : 2;
}

/**
 * Honey that coils itself up (`experiments.honeycoil`): how thick the honey is, how much flows and how far it falls decide how fast its
 * thread lies down in circles; from the browser port (`simulate/honeycoil.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function HoneycoilPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.honeycoil as HoneycoilRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="honeycoil"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.honeycoil.at.spoon")}</p>
          <p>{t("experiments.honeycoil.at.here")}</p>
        </>
      }
      whatHappens={<HoneycoilModel />}
      computed={<HoneycoilComputed />}
      sweetSpot={<HoneycoilTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HoneycoilCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The honey coiling as on the page, for the overview. */
export function HoneycoilPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [turned, setTurned] = useState(FIRST_TURN);
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.honeycoil as HoneycoilRequest | undefined) ?? null;
  const shown = useMemo(() => (start ? figures(start) : null), [start]);
  const rate = (shown?.turns_s ?? 0) / slowed(shown?.turns_s ?? null);
  useFrameLoop(running, (dt) => setTurned((before) => before + rate * dt));
  if (!start || !shown) return <PreviewPending />;
  return <FallView setup={start} shown={shown} turned={turned} />;
}

/** What the honey does now, and the figures. */
function Outcome({ setup, shown }: { setup: Setup; shown: HoneycoilFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.honeycoil.play.${key}`);
  const turns = shown.turns_s ?? 0;
  const values: Record<string, string> = {
    height: formatNumber(setup.height_cm, setup.height_cm < 10 ? 2 : 1, locale),
    turns: formatNumber(turns, digitsOf(turns), locale),
  };
  const tile = (key: string, value: number | null, unit: string) => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits: digitsOf(value ?? 0),
    unit,
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.honeycoil.play.status.${shown.kind}`, values)}
      </p>
      <Figures
        tiles={[
          tile("turns", shown.turns_s, ""),
          tile("coil", shown.coil_mm, "mm"),
          tile("thread", shown.thread_mm, "mm"),
          tile("hanging", shown.hanging_mm, "mm"),
          tile("landing", shown.landing_cm_s, "cm/s"),
          tile("start", shown.start_cm_s, "cm/s"),
        ]}
      />
    </>
  );
}

/** The fall, the honey, the flow and the opening. */
function Sliders({ setup, onSetup }: { setup: Setup; onSetup: (change: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.honeycoil.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="cm"
        value={setup.height_cm}
        min={HEIGHT_CM[0]}
        max={HEIGHT_CM[1]}
        step={0.1}
        digits={2}
        log
        marks={[1, 10]}
        hint={p("height_hint")}
        onChange={(v) => onSetup({ height_cm: clamp(v, HEIGHT_CM) })}
      />
      <SliderField
        label={p("viscosity")}
        unit="cm²/s"
        value={setup.viscosity_cm2_s}
        min={VISCOSITY_CM2_S[0]}
        max={VISCOSITY_CM2_S[1]}
        step={1}
        digits={0}
        log
        marks={[HONEYS.runny, HONEYS.thick]}
        hint={p("viscosity_hint")}
        onChange={(v) => onSetup({ viscosity_cm2_s: clamp(v, VISCOSITY_CM2_S) })}
      />
      <SliderField
        label={p("flow")}
        unit="mL/s"
        value={setup.flow_ml_s}
        min={FLOW_ML_S[0]}
        max={FLOW_ML_S[1]}
        step={0.001}
        digits={4}
        log
        hint={p("flow_hint")}
        onChange={(v) => onSetup({ flow_ml_s: clamp(v, FLOW_ML_S) })}
      />
      <SliderField
        label={p("opening")}
        unit="mm"
        value={setup.opening_mm}
        min={OPENING_MM[0]}
        max={OPENING_MM[1]}
        step={0.1}
        digits={2}
        log
        hint={p("opening_hint")}
        onChange={(v) => onSetup({ opening_mm: clamp(v, OPENING_MM) })}
      />
    </>
  );
}

function HoneycoilCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.honeycoil.play.${key}`, values);
  const [setup, setSetup] = useState<Setup>(start);
  const [turned, setTurned] = useState(FIRST_TURN);
  const { running, setRunning } = useRunning({});
  const shown = useMemo(() => figures(setup), [setup]);
  const slower = slowed(shown.turns_s);
  const coils = shown.turns_s !== null;

  useFrameLoop(running && coils, (dt) => setTurned((before) => before + (dt * (shown.turns_s ?? 0)) / slower));

  const change = (part: Partial<Setup>) => setSetup((before) => ({ ...before, ...part }));

  useCheckSetting("honeycoil", (setting) => {
    change({
      viscosity_cm2_s: settingNumber(setting, "viscosity_cm2_s", start.viscosity_cm2_s),
      flow_ml_s: settingNumber(setting, "flow_ml_s", start.flow_ml_s),
      opening_mm: settingNumber(setting, "opening_mm", start.opening_mm),
      height_cm: settingNumber(setting, "height_cm", start.height_cm),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton
          running={running && coils}
          onRunningChange={setRunning}
          started={turned !== FIRST_TURN}
          disabled={!coils}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button size="sm" variant="secondary" onClick={() => change({ viscosity_cm2_s: HONEYS.thick })}>
            {p("thick")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => change({ viscosity_cm2_s: HONEYS.runny })}>
            {p("runny")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FallView setup={setup} shown={shown} turned={turned} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption_fall")}{" "}
              <span data-testid="pace">
                {coils && (slower > 1 ? p("slower", { times: formatNumber(slower, 0, locale) }) : p("real_time"))}
              </span>
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <TurnsChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_chart")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Outcome setup={setup} shown={shown} />
          <Sliders setup={setup} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
