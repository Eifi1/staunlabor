import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OvershootdotRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/overshootdot";
import { ExhibitFrame } from "./exhibit-frame";
import { NEW_RUN, OvershootdotRun, bySpeed, type Run } from "./overshootdot-run";
import { OvershootdotComputed, OvershootdotModel, OvershootdotTrick } from "./overshootdot-sections";
import { PlacesView, SceneView, ShiftChart, type BySpeed } from "./overshootdot-views";
import type { PreviewProps } from "./preview-mode";
import {
  RUN_ON_MS,
  RUN_SPEEDS,
  SCATTER_PCT,
  SPEED_PCT_S,
  WIDTHS_AWAY,
  figures,
  type OvershootdotFigures,
  type Setup,
} from "./simulate/overshootdot";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the dot goes from `from` to `gone`, percent of the width, in `way_ms`, then a cross stands `ahead` of that,
 *  about as far as the laboratory's people pointed at this speed: 25 minutes of arc of 23 degrees, 2.5 widths away. */
const PREVIEW = { from: 12, gone: 66, way_ms: 1300, dark_ms: 400, pass_ms: 3300, ahead: 2 } as const;
/** Within this share of the laboratory's shift the rule is said to fit. */
const FITS = 0.1;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The dot that runs on (`experiments.overshootdot`): a dot goes by and goes out, the reader points at the place and learns
 * after twelve passes how far ahead he pointed; then the rule "a fixed time later" beside what a laboratory measured, from
 * the browser port (`simulate/overshootdot.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults; the reader's answers stay on the page.
 */
export function OvershootdotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.overshootdot as OvershootdotRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="overshootdot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.overshootdot.at.look")}</p>
          <p>{t("experiments.overshootdot.at.point")}</p>
          <p>{t("experiments.overshootdot.at.own")}</p>
        </>
      }
      whatHappens={<OvershootdotModel />}
      computed={<OvershootdotComputed />}
      sweetSpot={<OvershootdotTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <Play start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The dot going by, out, and the cross ahead of where it was, for the overview. */
export function OvershootdotPreview({ paused }: PreviewProps) {
  const [into_ms, setInto] = useState(0);
  useFrameLoop(!paused, (dt) => setInto((ms) => (ms + 1000 * dt) % PREVIEW.pass_ms));
  const share = into_ms / PREVIEW.way_ms;
  const told = into_ms >= PREVIEW.way_ms + PREVIEW.dark_ms;
  return (
    <SceneView
      dot={share < 1 ? PREVIEW.from + share * (PREVIEW.gone - PREVIEW.from) : null}
      gone={told ? PREVIEW.gone : null}
      cross={told ? PREVIEW.gone + PREVIEW.ahead : null}
    />
  );
}

/** Both cards: the reader's run, and the rule beside the laboratory. */
function Play({ start }: { start: Setup }) {
  const [setup, setSetup] = useState<Setup>(start);
  const [run, setRun] = useState<Run>(NEW_RUN);
  const means = useMemo(() => bySpeed(run), [run]);

  /** Another time or scatter is another model: what the old one answered goes, what the reader answered stays. */
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, ...next });
    if (run.by === "model" && (next.run_on_ms !== undefined || next.scatter_pct !== undefined)) setRun(NEW_RUN);
  };

  // A check case's "Set it up": the seat, the speed, the time and the scatter.
  useCheckSetting("overshootdot", (setting) => {
    change({
      widths_away: settingNumber(setting, "widths_away", setup.widths_away),
      speed_pct_s: settingNumber(setting, "speed_pct_s", setup.speed_pct_s),
      run_on_ms: settingNumber(setting, "run_on_ms", setup.run_on_ms),
      scatter_pct: settingNumber(setting, "scatter_pct", setup.scatter_pct),
    });
    return true;
  });

  return (
    <>
      <OvershootdotRun setup={setup} run={run} onRun={setRun} />
      <RuleCard setup={setup} means={means} onChange={change} />
    </>
  );
}

/** What the reader is told of the rule at this speed. */
function useRuleStatus(setup: Setup, shown: OvershootdotFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const lab = shown.laboratory_arcmin;
  const off = lab === null ? 0 : shown.ahead_arcmin / lab - 1;
  const key =
    lab === null
      ? "silent"
      : setup.run_on_ms === 0
        ? "none"
        : Math.abs(off) <= FITS
          ? "same"
          : off > 0
            ? "more"
            : "less";
  return t(`experiments.overshootdot.play.status.${key}`, {
    speed: formatNumber(shown.speed_deg_s, 1, locale),
    rule: formatNumber(shown.ahead_arcmin, 1, locale),
    lab: lab === null ? "" : formatNumber(lab, 1, locale),
  });
}

function RuleSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.overshootdot.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="%/s"
        value={setup.speed_pct_s}
        min={SPEED_PCT_S[0]}
        max={SPEED_PCT_S[1]}
        step={1}
        digits={0}
        marks={[...RUN_SPEEDS]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_pct_s: clamp(v, SPEED_PCT_S) })}
      />
      <SliderField
        label={p("run_on")}
        unit="ms"
        value={setup.run_on_ms}
        min={RUN_ON_MS[0]}
        max={RUN_ON_MS[1]}
        step={1}
        digits={0}
        marks={[15, 50]}
        hint={p("run_on_hint")}
        onChange={(v) => onChange({ run_on_ms: clamp(v, RUN_ON_MS) })}
      />
      <SliderField
        label={p("seat")}
        unit=""
        value={setup.widths_away}
        min={WIDTHS_AWAY[0]}
        max={WIDTHS_AWAY[1]}
        step={0.1}
        digits={1}
        hint={p("seat_hint")}
        onChange={(v) => onChange({ widths_away: clamp(v, WIDTHS_AWAY) })}
      />
      <SliderField
        label={p("scatter")}
        unit="%"
        value={setup.scatter_pct}
        min={SCATTER_PCT[0]}
        max={SCATTER_PCT[1]}
        step={0.1}
        digits={1}
        hint={p("scatter_hint")}
        onChange={(v) => onChange({ scatter_pct: clamp(v, SCATTER_PCT) })}
      />
    </>
  );
}

/** The rule of a fixed time: the dot's place close up, and the shift over the speed beside the laboratory's. */
function RuleCard({
  setup,
  means,
  onChange,
}: {
  setup: Setup;
  means: readonly BySpeed[];
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.overshootdot.play.${key}`);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useRuleStatus(setup, shown);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PlacesView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ShiftChart setup={setup} shown={shown} means={means} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.overshootdot.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RuleSliders setup={setup} onChange={onChange} />
          <Figures
            tiles={[
              { key: "ahead", label: p("ahead_tile"), value: shown.ahead_pct, digits: 2, unit: "%" },
              { key: "angle", label: p("angle_tile"), value: shown.ahead_arcmin, digits: 1, unit: "′" },
              { key: "lab", label: p("lab_tile"), value: shown.laboratory_arcmin, digits: 1, unit: "′" },
              { key: "time", label: p("time_tile"), value: shown.laboratory_ms, digits: 1, unit: "ms" },
              { key: "width", label: p("width_tile"), value: shown.width_deg, digits: 2, unit: "°" },
              { key: "speed", label: p("speed_tile"), value: shown.speed_deg_s, digits: 2, unit: "°/s" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
