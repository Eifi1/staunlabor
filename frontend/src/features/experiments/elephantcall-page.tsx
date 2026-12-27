import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ElephantcallRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/elephantcall";
import { ElephantcallComputed, ElephantcallModel, ElephantcallTrick } from "./elephantcall-sections";
import { AreaView, NIGHT_K, STRETCH, SavannaView, areaDigits, distanceText } from "./elephantcall-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  NEEDS_DB,
  NOON_K,
  PITCH_HZ,
  WARMER_K,
  figures,
  type Call,
  type ElephantcallFigures,
} from "./simulate/elephantcall";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: from noon to a clear night and back, so many seconds a round. */
const ROUND_S = 10;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The elephants' bass (`experiments.elephantcall`): how far a call of 15 Hz is heard by day and under the night's lid of warm air,
 * from the browser port (`simulate/elephantcall.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function ElephantcallPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.elephantcall as ElephantcallRequest | undefined;
  const [chosen, setChosen] = useState<Call | null>(null);
  const call = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="elephantcall"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.elephantcall.at.savanna")}</p>
          <p>{t("experiments.elephantcall.at.set")}</p>
        </>
      }
      whatHappens={<ElephantcallModel />}
      computed={<ElephantcallComputed />}
      sweetSpot={<ElephantcallTrick call={call} />}
    >
      {defaults.isPending || !call ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ElephantcallPlay call={call} onCall={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The savanna from the side, the lid of warm air laid on and taken off again, for the overview. */
export function ElephantcallPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.elephantcall as ElephantcallRequest | undefined;
  return start ? <ElephantcallLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ElephantcallLoop({ start, paused = false }: { start: Call } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const share = (1 - Math.cos((2 * Math.PI * clock) / ROUND_S)) / 2;
  const call = { ...start, warmer_k: NOON_K + (NIGHT_K - NOON_K) * share };
  return <SavannaView call={call} shown={figures(call)} />;
}

/** Which of the four airs this is: a shadow, even, a lid too weak to help so near, or a lid that holds. */
function airOf(call: Call, shown: ElephantcallFigures): "shadow" | "even" | "weak" | "lid" {
  if (call.warmer_k < 0) return "shadow";
  if (call.warmer_k === 0) return "even";
  return shown.held > 1 ? "lid" : "weak";
}

function useStatus(call: Call, shown: ElephantcallFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.elephantcall.play.status.${airOf(call, shown)}`, {
    way: distanceText(shown.range_m, locale),
    times: formatNumber(shown.times_noon, 1, locale),
    noon: distanceText(shown.range_m / shown.times_noon, locale),
  });
}

function ElephantcallSliders({ call, onChange }: { call: Call; onChange: (next: Partial<Call>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.elephantcall.play.${key}`);
  return (
    <>
      <SliderField
        label={p("warmer")}
        unit="K"
        value={call.warmer_k}
        min={WARMER_K[0]}
        max={WARMER_K[1]}
        step={0.1}
        digits={1}
        hint={p("warmer_hint")}
        onChange={(v) => onChange({ warmer_k: clamp(v, WARMER_K) })}
      />
      <SliderField
        label={p("needs")}
        unit="dB"
        value={call.needs_db}
        min={NEEDS_DB[0]}
        max={NEEDS_DB[1]}
        step={1}
        digits={0}
        hint={p("needs_hint")}
        onChange={(v) => onChange({ needs_db: clamp(v, NEEDS_DB) })}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={call.pitch_hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ pitch_hz: clamp(v, PITCH_HZ) })}
      />
    </>
  );
}

function ElephantcallTiles({ shown }: { shown: ElephantcallFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.elephantcall.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "range", label: p("range"), value: shown.range_m / 1000, digits: 1, unit: "km" },
        { key: "area", label: p("area"), value: shown.area_km2, digits: areaDigits(shown.area_km2), unit: "km²" },
        { key: "travel", label: p("travel"), value: shown.travel_s, digits: 1, unit: "s" },
        { key: "wave", label: p("wave"), value: shown.wave_m, digits: 1, unit: "m" },
        { key: "limit", label: p("limit"), value: shown.limit_deg, digits: 1, unit: "°" },
        { key: "fade", label: p("fade"), value: shown.fade_db_km, digits: 1, unit: "dB/km" },
      ]}
    />
  );
}

function ElephantcallPlay({ call, onCall }: { call: Call; onCall: (next: Call) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.elephantcall.play.${key}`);
  const shown = figures(call);
  const status = useStatus(call, shown);
  const change = (next: Partial<Call>) => onCall({ ...call, ...next });

  // A check case's "Set it up": the lid, what the listener needs and the pitch.
  useCheckSetting("elephantcall", (setting) => {
    onCall({
      warmer_k: settingNumber(setting, "warmer_k", call.warmer_k),
      needs_db: settingNumber(setting, "needs_db", call.needs_db),
      pitch_hz: settingNumber(setting, "pitch_hz", call.pitch_hz),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => change({ warmer_k: NOON_K })}>
            {p("noon")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ warmer_k: NIGHT_K })}>
            {p("night")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SavannaView call={call} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.elephantcall.play.caption", { stretch: formatNumber(STRETCH, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <AreaView call={call} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("area_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ElephantcallSliders call={call} onChange={change} />
          <ElephantcallTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
