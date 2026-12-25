import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/countercurrent";
import { CountercurrentComputed, CountercurrentModel, CountercurrentTrick } from "./countercurrent-sections";
import { LegView, ProfileChart, tenths, watts } from "./countercurrent-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ARRANGEMENTS,
  CONTACT_W_K,
  figures,
  FLOW_ML_MIN,
  GROUND_C,
  type Leg,
  type LegFigures,
} from "./simulate/countercurrent";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Warm feet would be costly (`experiments.countercurrent`): a duck's leg on ice, its artery and its
 * vein apart, side by side the same way, or against each other, where the blood coming back takes
 * the warmth before the foot gets it. From the browser port (`simulate/countercurrent.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CountercurrentPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.countercurrent ?? null;
  return (
    <ExhibitFrame
      exhibit="countercurrent"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.countercurrent.at.duck")}</p>
          <p>{t("experiments.countercurrent.at.vein")}</p>
        </>
      }
      whatHappens={<CountercurrentModel />}
      computed={<CountercurrentComputed />}
      sweetSpot={<CountercurrentTrick leg={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CountercurrentPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The leg with its vessels against each other, the blood under way, for the overview. */
export function CountercurrentPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const leg: Leg = { ...defaults.data.countercurrent, arrangement: "opposite" };
  return <LegView leg={leg} shown={figures(leg)} clock={clock} />;
}

/** What the reader is told: the frost first, then what the feet cost and why. */
function statusOf(p: Say, leg: Leg, shown: LegFigures, locale: string): string {
  const degrees = (c: number) => formatNumber(tenths(c), 1, locale);
  if (tenths(shown.leaves_c) < 0) return p("status.frost", { leaves: degrees(shown.leaves_c) });
  const loss = watts(shown.loss_w, locale);
  if (leg.arrangement === "apart") return p("status.apart", { loss });
  if (leg.contact_w_k === 0) return p("status.none", { loss });
  return p(`status.${leg.arrangement}`, {
    loss,
    apart: watts(shown.apart_w, locale),
    arrives: degrees(shown.arrives_c),
    returns: degrees(shown.returns_c),
  });
}

function CountercurrentReadings({ shown }: { shown: LegFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.countercurrent.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "loss", label: p("loss"), value: shown.loss_w, digits: 2, unit: "W" },
        { key: "saved", label: p("saved"), value: 100 * shown.saved, digits: 0, unit: "%" },
        { key: "exchanged", label: p("exchanged"), value: 100 * shown.exchanged, digits: 0, unit: "%" },
        { key: "arrives", label: p("arrives"), value: tenths(shown.arrives_c), digits: 1, unit: "°C" },
        { key: "leaves", label: p("leaves"), value: tenths(shown.leaves_c), digits: 1, unit: "°C" },
        { key: "returns", label: p("returns"), value: tenths(shown.returns_c), digits: 1, unit: "°C" },
      ]}
    />
  );
}

function CountercurrentSliders({ leg, onLeg }: { leg: Leg; onLeg: (next: Leg) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.countercurrent.play.${key}`);
  return (
    <>
      <SliderField
        label={p("contact")}
        unit="W/K"
        value={leg.contact_w_k}
        min={CONTACT_W_K[0]}
        max={CONTACT_W_K[1]}
        step={0.1}
        digits={1}
        hint={p("contact_hint")}
        onChange={(v) => onLeg({ ...leg, contact_w_k: clamp(v, CONTACT_W_K) })}
      />
      <SliderField
        label={p("flow")}
        unit="ml/min"
        value={leg.flow_ml_min}
        min={FLOW_ML_MIN[0]}
        max={FLOW_ML_MIN[1]}
        step={0.1}
        digits={1}
        log
        hint={p("flow_hint")}
        onChange={(v) => onLeg({ ...leg, flow_ml_min: clamp(v, FLOW_ML_MIN) })}
      />
      <SliderField
        label={p("ground")}
        unit="°C"
        value={leg.ground_c}
        min={GROUND_C[0]}
        max={GROUND_C[1]}
        step={1}
        digits={0}
        hint={p("ground_hint")}
        onChange={(v) => onLeg({ ...leg, ground_c: clamp(v, GROUND_C) })}
      />
    </>
  );
}

function CountercurrentPlay({ start }: { start: Leg }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [leg, setLeg] = useState(start);
  const [clock, setClock] = useState(0);
  const shown = figures(leg);

  useFrameLoop(running, (dt) => setClock((s) => s + dt));

  // A check case's "Set it up": how the vessels lie, their contact, the blood and the ground.
  useCheckSetting("countercurrent", (setting) => {
    setLeg({
      arrangement: ARRANGEMENTS.find((a) => a === setting.arrangement) ?? leg.arrangement,
      contact_w_k: settingNumber(setting, "contact_w_k", leg.contact_w_k),
      flow_ml_min: settingNumber(setting, "flow_ml_min", leg.flow_ml_min),
      ground_c: settingNumber(setting, "ground_c", leg.ground_c),
    });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.countercurrent.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton
            onClick={() => {
              setLeg(start);
              setClock(0);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("arrangement")}
            labelPlacement="above"
            size="sm"
            value={leg.arrangement}
            onChange={(arrangement: Leg["arrangement"]) => setLeg({ ...leg, arrangement })}
            options={ARRANGEMENTS.map((value) => ({ value, label: p(`arrangements.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LegView leg={leg} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ProfileChart leg={leg} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.countercurrent.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CountercurrentSliders leg={leg} onLeg={setLeg} />
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {statusOf(p, leg, shown, locale)}
          </p>
          <CountercurrentReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
