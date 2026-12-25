import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlashlagRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flashlag";
import { ExhibitFrame } from "./exhibit-frame";
import { FlashlagRun, NEW_RUN, type Found, type Run } from "./flashlag-run";
import { FlashlagComputed, FlashlagModel, FlashlagTrick } from "./flashlag-sections";
import { ExpectedView, SceneView } from "./flashlag-views";
import type { PreviewProps } from "./preview-mode";
import {
  AFTERS,
  LAGS_MS,
  LEAD_IN_MS,
  SCATTERS_MS,
  SEEN_LAGS_MS,
  figures,
  type After,
  type FlashlagFigures,
  type Pass,
} from "./simulate/flashlag";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: a pass takes so long, its flash shines longer than on the page, so that a held picture shows it, and
 *  the bar goes so fast, percent of the width a second. It starts with the flash. */
const PREVIEW = { pass_ms: 2400, flash_ms: 300, speed: 40 } as const;
/** Expectations this near to each other are one, ms. */
const SAME_MS = 0.5;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The flash that lags (`experiments.flashlag`): a bar goes by, a flash shines beside it, and the reader finds by a
 * staircase of answers how far the flash must stand ahead to seem level; then what three explanations expect of a bar
 * that goes on, stops, turns or only starts, from the browser port (`simulate/flashlag.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults; the reader's answers stay on the page.
 */
export function FlashlagPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.flashlag as FlashlagRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="flashlag"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flashlag.at.look")}</p>
          <p>{t("experiments.flashlag.at.find")}</p>
          <p>{t("experiments.flashlag.at.own")}</p>
        </>
      }
      whatHappens={<FlashlagModel />}
      computed={<FlashlagComputed />}
      sweetSpot={<FlashlagTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlashlagPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bar going by and the flash level with it, for the overview. */
export function FlashlagPreview({ paused }: PreviewProps) {
  const [into_ms, setInto] = useState<number>(LEAD_IN_MS);
  useFrameLoop(!paused, (dt) => setInto((ms) => (ms + 1000 * dt) % PREVIEW.pass_ms));
  const since = into_ms - LEAD_IN_MS;
  const bar = 50 + (PREVIEW.speed * since) / 1000;
  return <SceneView bar={bar < 100 ? bar : null} flash={since >= 0 && since < PREVIEW.flash_ms ? 50 : null} />;
}

/** The lag the explanations share and the scatter of an impression. */
function ModelSliders({ pass, onChange }: { pass: Pass; onChange: (next: Partial<Pass>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flashlag.play.${key}`);
  return (
    <>
      <SliderField
        label={p("lag")}
        unit="ms"
        value={pass.lag_ms}
        min={LAGS_MS[0]}
        max={LAGS_MS[1]}
        step={1}
        digits={0}
        marks={[...SEEN_LAGS_MS]}
        hint={p("lag_hint")}
        onChange={(v) => onChange({ lag_ms: clamp(v, LAGS_MS) })}
      />
      <SliderField
        label={p("scatter")}
        unit="ms"
        value={pass.scatter_ms}
        min={SCATTERS_MS[0]}
        max={SCATTERS_MS[1]}
        step={1}
        digits={0}
        marks={[40]}
        hint={p("scatter_hint")}
        onChange={(v) => onChange({ scatter_ms: clamp(v, SCATTERS_MS) })}
      />
    </>
  );
}

function ModelTiles({ shown }: { shown: FlashlagFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flashlag.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "foreseen", label: p("foreseen_tile"), value: shown.foreseen_pct, digits: 1, unit: "%" },
        { key: "sooner", label: p("sooner_tile"), value: shown.sooner_pct, digits: 1, unit: "%" },
        { key: "averaged", label: p("averaged_tile"), value: shown.averaged_pct, digits: 1, unit: "%" },
        { key: "window", label: p("window_tile"), value: shown.window_ms, digits: 0, unit: "ms" },
        { key: "level", label: p("level_tile"), value: shown.level_ms, digits: 0, unit: "ms" },
        { key: "behind", label: p("behind_tile"), value: 100 * shown.behind_level, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The card with the three explanations, for the bar the first card shows. */
function ModelCard({
  pass,
  own,
  onChange,
}: {
  pass: Pass;
  own: Found | null;
  onChange: (next: Partial<Pass>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.flashlag.play.${key}`, values);
  const shown = figures(pass);
  const { foreseen, sooner, averaged } = shown.expected;
  const apart = Math.max(foreseen, sooner, averaged) - Math.min(foreseen, sooner, averaged);
  const ms = formatNumber(apart < SAME_MS ? averaged : apart, 0, locale);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ExpectedView pass={pass} expected={shown.expected} own={own} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.flashlag.expected.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {`${p(`afters.${pass.after}`)} ${p(apart < SAME_MS ? "status.same" : "status.apart", { ms })}`}
          </p>
          <ModelSliders pass={pass} onChange={onChange} />
          <ModelTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

type Kept = Partial<Record<After, Found>>;

function FlashlagPlay({ start }: { start: Pass }) {
  const [pass, setPass] = useState<Pass>(start);
  const [run, setRun] = useState<Run>(NEW_RUN);
  const [kept, setKept] = useState<Kept>({});

  /** Another bar: the run under way was for the old one, and so was what a run found for a changed way. */
  const changeBar = (next: Partial<Pass>) => {
    setPass({ ...pass, ...next });
    setRun(NEW_RUN);
    if (next.speed_pct_s !== undefined) setKept({});
    else if (next.change_ms !== undefined) setKept(({ on, starts }) => ({ on, starts }));
  };
  /** Another model: what it answered itself goes, what the reader answered stays. */
  const changeModel = (next: Partial<Pass>) => {
    setPass({ ...pass, ...next });
    if (run.by === "model") setRun(NEW_RUN);
    setKept((all) => {
      const mine: Kept = {};
      for (const after of AFTERS) if (all[after]?.by === "you") mine[after] = all[after];
      return mine;
    });
  };

  // A check case's "Set it up": the whole pass, the bar's and the model's part.
  useCheckSetting("flashlag", (setting) => {
    setPass({
      speed_pct_s: settingNumber(setting, "speed_pct_s", pass.speed_pct_s),
      after: AFTERS.find((after) => after === setting.after) ?? pass.after,
      change_ms: settingNumber(setting, "change_ms", pass.change_ms),
      lag_ms: settingNumber(setting, "lag_ms", pass.lag_ms),
      scatter_ms: settingNumber(setting, "scatter_ms", pass.scatter_ms),
    });
    setRun(NEW_RUN);
    setKept({});
    return true;
  });

  return (
    <>
      <FlashlagRun
        pass={pass}
        run={run}
        onPass={changeBar}
        onRun={setRun}
        onFound={(found) => setKept((all) => ({ ...all, [pass.after]: found }))}
      />
      <ModelCard pass={pass} own={kept[pass.after] ?? null} onChange={changeModel} />
    </>
  );
}
