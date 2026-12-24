import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MisjudgeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/misjudge";
import { ExhibitFrame } from "./exhibit-frame";
import { MisjudgeRun } from "./misjudge-run";
import { MisjudgeComputed, MisjudgeModel, MisjudgeTrick } from "./misjudge-sections";
import { ArrowsView, WingChart, signed } from "./misjudge-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type MisjudgeFigures, type Setup } from "./simulate/misjudge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's own. */
const WING_PCT = { lowest: 0, highest: 35 } as const;
const ANGLE = { lowest: 20, highest: 340 } as const;
const SIGMA_PCT = { lowest: 3, highest: 15 } as const;
const WEIGHT = { lowest: 1, highest: 4 } as const;
const SCATTER_PCT = { lowest: 0, highest: 20 } as const;
const TRIES = { lowest: 2, highest: 10 } as const;
/** An error smaller than this is told as none: half of the last digit shown. */
const NONE = 0.0005;
/** The preview: the wings swing this far to either side of upright, there and back in so many seconds. */
const PREVIEW = { swing_deg: 90, period_s: 9 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * Equal by eye (`experiments.misjudge`): the visitor sets two lengths equal in four figures, lays the
 * ruler on and sees his errors gather on one side; beside it a model of the arrowheads, in which the
 * eye takes the centre of what lies round a line's end for the end. From the browser port
 * (`simulate/misjudge.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults; the visitor's settings stay on the page.
 */
export function MisjudgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.misjudge as MisjudgeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="misjudge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.misjudge.at.figures")}</p>
          <p>{t("experiments.misjudge.at.do")}</p>
          <p>{t("experiments.misjudge.at.private")}</p>
        </>
      }
      whatHappens={<MisjudgeModel />}
      computed={<MisjudgeComputed />}
      sweetSpot={start && <MisjudgeTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MisjudgeRun wings={start} />
          <ModelCard start={start} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Two equal lengths whose arrowheads swing over from one side to the other, for the overview. */
export function MisjudgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.misjudge as MisjudgeRequest | undefined;
  return start ? <PreviewSwing start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewSwing({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const angle = 180 - PREVIEW.swing_deg * Math.cos((2 * Math.PI * clock) / PREVIEW.period_s);
  return <ArrowsView setup={{ ...start, angle_deg: angle }} error={0} />;
}

/** What the reader is told of the model: which way the error goes, and what repeating makes of it. */
function useModelStatus(setup: Setup, shown: MisjudgeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.misjudge.play.status.${key}`, values);
  if (Math.abs(shown.error) < NONE) return s("none");
  const error = formatNumber(100 * Math.abs(shown.error), 1, locale);
  const way = s(shown.error > 0 ? "longer" : "shorter", { error });
  const clear = shown.low > 0 || shown.high < 0;
  const range = { n: String(setup.tries), low: signed(shown.low, locale), high: signed(shown.high, locale) };
  return `${way} ${s(clear ? "clear" : "open", range)}`;
}

/** The arrowheads, the eye's window and the settings' scatter. */
function ModelSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.misjudge.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE.lowest}
        max={ANGLE.highest}
        step={5}
        digits={0}
        marks={[90, 180, 270]}
        hint={p("angle_hint")}
        onChange={(v) => onSetup({ angle_deg: clamp(v, ANGLE) })}
      />
      <SliderField
        label={p("wing")}
        unit="%"
        value={100 * setup.wing}
        min={WING_PCT.lowest}
        max={WING_PCT.highest}
        step={1}
        digits={1}
        marks={[25]}
        hint={p("wing_hint")}
        onChange={(v) => onSetup({ wing: clamp(v, WING_PCT) / 100 })}
      />
      <SliderField
        label={p("sigma")}
        unit="%"
        value={100 * setup.sigma}
        min={SIGMA_PCT.lowest}
        max={SIGMA_PCT.highest}
        step={0.1}
        digits={2}
        marks={[9.14]}
        hint={p("sigma_hint")}
        onChange={(v) => onSetup({ sigma: clamp(v, SIGMA_PCT) / 100 })}
      />
      <SliderField
        label={p("weight")}
        unit=""
        value={setup.weight}
        min={WEIGHT.lowest}
        max={WEIGHT.highest}
        step={0.01}
        digits={2}
        marks={[2.83]}
        hint={p("weight_hint")}
        onChange={(v) => onSetup({ weight: clamp(v, WEIGHT) })}
      />
      <SliderField
        label={p("scatter")}
        unit="%"
        value={100 * setup.scatter}
        min={SCATTER_PCT.lowest}
        max={SCATTER_PCT.highest}
        step={0.5}
        digits={1}
        marks={[4]}
        hint={p("scatter_hint")}
        onChange={(v) => onSetup({ scatter: clamp(v, SCATTER_PCT) / 100 })}
      />
      <SliderField
        label={p("tries")}
        unit=""
        value={setup.tries}
        min={TRIES.lowest}
        max={TRIES.highest}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ tries: Math.round(clamp(v, TRIES)) })}
      />
    </>
  );
}

/** The model: the arrowheads with the right length as the model's eye would set it. */
function ModelCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.misjudge.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useModelStatus(setup, shown);

  // A check case's "Set it up": the arrowheads, the window, the scatter and the number of settings.
  useCheckSetting("misjudge", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({
      wing: n("wing"),
      angle_deg: n("angle_deg"),
      sigma: n("sigma"),
      weight: n("weight"),
      scatter: n("scatter"),
      tries: n("tries"),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ArrowsView setup={setup} error={shown.error} ends={{ shift: shown.shift }} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <WingChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.misjudge.chart.caption_wing")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ModelSliders setup={setup} onSetup={(next) => setSetup({ ...setup, ...next })} />
          <Figures
            tiles={[
              { key: "error", label: p("error_tile"), value: 100 * shown.error, digits: 1, unit: "%" },
              {
                key: "shift",
                label: p("shift_tile"),
                value: 100 * Math.abs(shown.shift),
                digits: 1,
                unit: "%",
                note: p("shift_note"),
              },
              { key: "reach", label: p("reach_tile"), value: 100 * Math.abs(shown.reach), digits: 1, unit: "%" },
              {
                key: "band",
                label: p("band_tile"),
                value: 100 * shown.band,
                digits: 1,
                unit: "%",
                note: p("band_note"),
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
